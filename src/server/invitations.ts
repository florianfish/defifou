import { createServerFn } from '@tanstack/react-start'
import { and, count, desc, eq, isNull } from 'drizzle-orm'
import { checkInvitation, invitationExpiresAt, invitationStatus } from '#/core/invitation'
import { getDb } from '#/db'
import { child, household, householdMember, invitation, user } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { invitationIdSchema, inviteSchema, tokenSchema } from '#/lib/schemas'
import { generateToken, hashToken } from '#/lib/tokens'
import { findHouseholdId, getSessionUser, requireParent, requireUser } from '#/server/guards'

/** Invitations non acceptées du foyer (les expirées restent visibles pour pouvoir les supprimer). */
export const listInvitations = createServerFn({ method: 'GET' }).handler(async () => {
  const { householdId } = await requireParent()
  const rows = await getDb()
    .select({ id: invitation.id, email: invitation.email, expiresAt: invitation.expiresAt })
    .from(invitation)
    .where(and(eq(invitation.householdId, householdId), isNull(invitation.acceptedAt)))
    .orderBy(desc(invitation.createdAt))
    .all()
  const now = new Date()
  return rows.map((r) => ({ ...r, expired: r.expiresAt.getTime() <= now.getTime() }))
})

/**
 * Crée une invitation et renvoie le jeton **en clair, une seule fois** : seul son hash est stocké.
 * Une invitation en cours pour le même e-mail est remplacée.
 */
export const createInvitation = createServerFn({ method: 'POST' })
  .validator(inviteSchema)
  .handler(async ({ data }) => {
    const { user: me, householdId } = await requireParent()
    const email = data.email
    if (email === me.email.toLowerCase()) throw new Error(AppError.inviteSelf)

    const db = getDb()
    const member = await db
      .select({ userId: householdMember.userId })
      .from(householdMember)
      .innerJoin(user, eq(user.id, householdMember.userId))
      .where(and(eq(householdMember.householdId, householdId), eq(user.email, email)))
      .get()
    if (member) throw new Error(AppError.inviteAlreadyMember)

    const token = generateToken()
    const now = new Date()
    await db.batch([
      db
        .delete(invitation)
        .where(
          and(
            eq(invitation.householdId, householdId),
            eq(invitation.email, email),
            isNull(invitation.acceptedAt),
          ),
        ),
      db.insert(invitation).values({
        householdId,
        email,
        tokenHash: await hashToken(token),
        invitedBy: me.id,
        expiresAt: invitationExpiresAt(now),
      }),
    ])
    return { token }
  })

/** Révocation : suppression pure et simple (le lien devient invalide). */
export const revokeInvitation = createServerFn({ method: 'POST' })
  .validator(invitationIdSchema)
  .handler(async ({ data }) => {
    const { householdId } = await requireParent()
    await getDb()
      .delete(invitation)
      .where(and(eq(invitation.id, data.invitationId), eq(invitation.householdId, householdId)))
    return { ok: true }
  })

async function findByToken(token: string) {
  return getDb()
    .select({
      id: invitation.id,
      householdId: invitation.householdId,
      householdName: household.name,
      email: invitation.email,
      expiresAt: invitation.expiresAt,
      acceptedAt: invitation.acceptedAt,
    })
    .from(invitation)
    .innerJoin(household, eq(household.id, invitation.householdId))
    .where(eq(invitation.tokenHash, await hashToken(token)))
    .get()
}

/**
 * Page publique d'invitation. Pas de guard de session (l'invité n'a souvent pas encore de compte) :
 * c'est la possession du jeton qui autorise la lecture, limitée au nom du foyer et à l'e-mail invité.
 */
export const getInvitation = createServerFn({ method: 'GET' })
  .validator(tokenSchema)
  .handler(async ({ data }) => {
    const inv = await findByToken(data.token)
    if (!inv) return { status: 'not_found' as const }
    const now = new Date()
    const viewer = await getSessionUser()
    const refusal = viewer
      ? checkInvitation({
          invitation: inv,
          userEmail: viewer.email,
          userHasHousehold: await blocksInvitation(viewer.id, inv.householdId),
          now,
        })
      : null
    return {
      status: invitationStatus(inv, now),
      householdName: inv.householdName,
      email: inv.email,
      viewerEmail: viewer?.email ?? null,
      refusal,
    }
  })

/**
 * Foyer actuel de l'utilisateur, et s'il peut être abandonné sans rien perdre : aucun enfant
 * (même archivé) et l'utilisateur seul membre. C'est le cas d'un parent qui s'est inscrit
 * et a créé son foyer avant d'ouvrir l'invitation de son coparent.
 */
async function currentHousehold(userId: string): Promise<{ id: string; disposable: boolean } | null> {
  const householdId = await findHouseholdId(userId)
  if (!householdId) return null
  const db = getDb()
  const [children, members] = await Promise.all([
    db.select({ n: count() }).from(child).where(eq(child.householdId, householdId)).get(),
    db.select({ n: count() }).from(householdMember).where(eq(householdMember.householdId, householdId)).get(),
  ])
  return { id: householdId, disposable: (children?.n ?? 0) === 0 && (members?.n ?? 0) <= 1 }
}

/** Un foyer vide n'empêche pas d'accepter une invitation : il sera remplacé. */
async function blocksInvitation(userId: string, invitedHouseholdId: string): Promise<boolean> {
  const current = await currentHousehold(userId)
  return current !== null && current.id !== invitedHouseholdId && !current.disposable
}

export const acceptInvitation = createServerFn({ method: 'POST' })
  .validator(tokenSchema)
  .handler(async ({ data }) => {
    const me = await requireUser()
    const inv = await findByToken(data.token)
    if (!inv) throw new Error(AppError.notFound)
    const refusal = checkInvitation({
      invitation: inv,
      userEmail: me.email,
      userHasHousehold: await blocksInvitation(me.id, inv.householdId),
      now: new Date(),
    })
    switch (refusal) {
      case 'expired':
        throw new Error(AppError.inviteExpired)
      case 'accepted':
        throw new Error(AppError.inviteAccepted)
      case 'email_mismatch':
        throw new Error(AppError.inviteEmailMismatch)
      case 'already_member':
        throw new Error(AppError.alreadyInHousehold)
    }
    const db = getDb()
    const previous = await currentHousehold(me.id)
    if (previous?.id === inv.householdId) throw new Error(AppError.alreadyInHousehold)
    // Usage unique : l'UPDATE conditionnel passe en premier ; la clé primaire du membre bloque tout doublon.
    const accept = db
      .update(invitation)
      .set({ acceptedAt: new Date() })
      .where(and(eq(invitation.id, inv.id), isNull(invitation.acceptedAt)))
    const join = db.insert(householdMember).values({ householdId: inv.householdId, userId: me.id })
    if (previous?.disposable) {
      // Foyer vide créé par erreur : supprimé dans le même lot (cascade sur le membre et ses invitations).
      await db.batch([db.delete(household).where(eq(household.id, previous.id)), accept, join])
    } else {
      await db.batch([accept, join])
    }
    return { householdId: inv.householdId }
  })
