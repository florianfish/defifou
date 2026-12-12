/**
 * Guards d'autorisation : **chaque** server function de données passe par l'un d'eux.
 * Le foyer est toujours déduit de la session, jamais fourni par le client : un foyer
 * ne peut ni lire ni écrire les données d'un autre.
 * De même, l'enfant d'un appareil est déduit de son cookie, jamais fourni par le client.
 */
import { getCookie, getRequestHeaders } from '@tanstack/react-start/server'
import { and, eq, isNull } from 'drizzle-orm'
import { shouldTouchLastSeen } from '#/core/pairing'
import { getDb } from '#/db'
import { child, childDevice, householdMember } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { getAuth } from '#/lib/auth'
import { hashToken } from '#/lib/tokens'

/** Cookie de session d'appareil enfant (séparée de Better Auth : l'enfant n'a pas de compte). */
export const DEVICE_COOKIE = 'df_device'

export interface SessionUser {
  id: string
  email: string
  name: string
}

/** Utilisateur de la session courante, ou `null`. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getAuth().api.getSession({ headers: getRequestHeaders() })
  if (!session) return null
  const { id, email, name } = session.user
  return { id, email, name }
}

/** Foyer d'un parent (MVP : un parent appartient à un seul foyer), ou `null`. */
export async function findHouseholdId(userId: string): Promise<string | null> {
  const row = await getDb()
    .select({ householdId: householdMember.householdId })
    .from(householdMember)
    .where(eq(householdMember.userId, userId))
    .get()
  return row?.householdId ?? null
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) throw new Error(AppError.unauthenticated)
  return user
}

export async function requireParent(): Promise<{ user: SessionUser; householdId: string }> {
  const user = await requireUser()
  const householdId = await findHouseholdId(user.id)
  if (!householdId) throw new Error(AppError.noHousehold)
  return { user, householdId }
}

/**
 * Le parent connecté et l'enfant, si celui-ci appartient à son foyer (archivé ou non).
 * Sinon : `NOT_FOUND`. Utile quand la fonction doit aussi savoir **qui** agit.
 */
export async function requireParentOfChild(childId: string) {
  const { user, householdId } = await requireParent()
  const row = await getDb()
    .select()
    .from(child)
    .where(and(eq(child.id, childId), eq(child.householdId, householdId)))
    .get()
  if (!row) throw new Error(AppError.notFound)
  return { user, child: row }
}

/** L'enfant, s'il appartient au foyer du parent connecté (archivé ou non). Sinon : `NOT_FOUND`. */
export async function requireChildOfHousehold(childId: string) {
  return (await requireParentOfChild(childId)).child
}

export interface DeviceSession {
  device: { id: string; label: string }
  child: { id: string; name: string; avatar: string }
  householdId: string
}

/**
 * Appareil enfant de la requête (cookie `df_device`), ou `null` : cookie absent, jeton inconnu,
 * appareil révoqué ou enfant archivé. Met à jour `lastSeenAt` au plus une fois par heure.
 */
export async function findDevice(): Promise<DeviceSession | null> {
  const token = getCookie(DEVICE_COOKIE)
  if (!token) return null
  const db = getDb()
  const row = await db
    .select({
      deviceId: childDevice.id,
      label: childDevice.label,
      lastSeenAt: childDevice.lastSeenAt,
      childId: child.id,
      name: child.name,
      avatar: child.avatar,
      householdId: child.householdId,
    })
    .from(childDevice)
    .innerJoin(child, eq(child.id, childDevice.childId))
    .where(
      and(
        eq(childDevice.tokenHash, await hashToken(token)),
        isNull(childDevice.revokedAt),
        isNull(child.archivedAt),
      ),
    )
    .get()
  if (!row) return null

  const now = new Date()
  if (shouldTouchLastSeen(row.lastSeenAt, now)) {
    await db.update(childDevice).set({ lastSeenAt: now }).where(eq(childDevice.id, row.deviceId))
  }
  return {
    device: { id: row.deviceId, label: row.label },
    child: { id: row.childId, name: row.name, avatar: row.avatar },
    householdId: row.householdId,
  }
}

/**
 * Appareil enfant valide, sinon `DEVICE_REQUIRED`. Les server functions côté enfant n'utilisent
 * que `child.id` renvoyé ici : un appareil ne lit et n'écrit que les données de **son** enfant.
 */
export async function requireDevice(): Promise<DeviceSession> {
  const session = await findDevice()
  if (!session) throw new Error(AppError.deviceRequired)
  return session
}
