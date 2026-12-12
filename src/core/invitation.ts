/**
 * Règles d'acceptation d'une invitation de co-parent (logique pure).
 * Une invitation est valable 7 jours, à usage unique, et liée à un e-mail.
 */
export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000

export type InvitationRefusal = 'accepted' | 'expired' | 'email_mismatch' | 'already_member'

export interface InvitationState {
  email: string
  expiresAt: Date
  acceptedAt: Date | null
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function invitationExpiresAt(now: Date): Date {
  return new Date(now.getTime() + INVITATION_TTL_MS)
}

/** Statut d'une invitation, indépendamment de la personne qui l'ouvre. */
export function invitationStatus(inv: InvitationState, now: Date): 'pending' | 'accepted' | 'expired' {
  if (inv.acceptedAt) return 'accepted'
  if (inv.expiresAt.getTime() <= now.getTime()) return 'expired'
  return 'pending'
}

/**
 * Peut-on accepter l'invitation ? Renvoie `null` si oui, sinon la raison du refus.
 * MVP : un parent n'appartient qu'à un seul foyer.
 */
export function checkInvitation(input: {
  invitation: InvitationState
  userEmail: string
  userHasHousehold: boolean
  now: Date
}): InvitationRefusal | null {
  const status = invitationStatus(input.invitation, input.now)
  if (status !== 'pending') return status
  if (normalizeEmail(input.userEmail) !== normalizeEmail(input.invitation.email)) return 'email_mismatch'
  if (input.userHasHousehold) return 'already_member'
  return null
}
