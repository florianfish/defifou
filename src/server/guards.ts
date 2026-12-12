/**
 * Guards d'autorisation : **chaque** server function de données passe par l'un d'eux.
 * Le foyer est toujours déduit de la session, jamais fourni par le client : un foyer
 * ne peut ni lire ni écrire les données d'un autre.
 */
import { getRequestHeaders } from '@tanstack/react-start/server'
import { and, eq } from 'drizzle-orm'
import { getDb } from '#/db'
import { child, householdMember } from '#/db/schema'
import { AppError } from '#/lib/app-errors'
import { getAuth } from '#/lib/auth'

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

/** L'enfant, s'il appartient au foyer du parent connecté (archivé ou non). Sinon : `NOT_FOUND`. */
export async function requireChildOfHousehold(childId: string) {
  const { householdId } = await requireParent()
  const row = await getDb()
    .select()
    .from(child)
    .where(and(eq(child.id, childId), eq(child.householdId, householdId)))
    .get()
  if (!row) throw new Error(AppError.notFound)
  return row
}
