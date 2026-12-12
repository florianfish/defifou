import { describe, expect, it } from 'vitest'
import {
  checkInvitation,
  INVITATION_TTL_MS,
  invitationExpiresAt,
  invitationStatus,
  normalizeEmail,
} from './invitation'

const now = new Date('2026-12-12T10:00:00Z')
const pending = { email: 'coparent@test.dev', expiresAt: invitationExpiresAt(now), acceptedAt: null }

describe('invitationExpiresAt', () => {
  it('expire 7 jours plus tard', () => {
    expect(invitationExpiresAt(now).getTime() - now.getTime()).toBe(INVITATION_TTL_MS)
    expect(invitationExpiresAt(now).toISOString()).toBe('2026-12-19T10:00:00.000Z')
  })
})

describe('normalizeEmail', () => {
  it('met en minuscules et retire les espaces', () => {
    expect(normalizeEmail('  CoParent@Test.DEV ')).toBe('coparent@test.dev')
  })
})

describe('invitationStatus', () => {
  it('distingue en cours, acceptée et expirée', () => {
    expect(invitationStatus(pending, now)).toBe('pending')
    expect(invitationStatus({ ...pending, acceptedAt: now }, now)).toBe('accepted')
    expect(invitationStatus({ ...pending, expiresAt: now }, now)).toBe('expired')
  })
})

describe('checkInvitation', () => {
  const base = { invitation: pending, userEmail: 'coparent@test.dev', userHasHousehold: false, now }

  it('accepte le bon e-mail, sans tenir compte de la casse', () => {
    expect(checkInvitation(base)).toBeNull()
    expect(checkInvitation({ ...base, userEmail: 'CoParent@Test.dev' })).toBeNull()
  })

  it("refuse une invitation expirée, même d'une milliseconde", () => {
    const expiresAt = new Date(now.getTime() - 1)
    expect(checkInvitation({ ...base, invitation: { ...pending, expiresAt } })).toBe('expired')
  })

  it('refuse une invitation déjà acceptée (usage unique)', () => {
    expect(checkInvitation({ ...base, invitation: { ...pending, acceptedAt: now } })).toBe('accepted')
  })

  it("refuse si l'e-mail ne correspond pas", () => {
    expect(checkInvitation({ ...base, userEmail: 'autre@test.dev' })).toBe('email_mismatch')
  })

  it("refuse si l'invité a déjà un foyer", () => {
    expect(checkInvitation({ ...base, userHasHousehold: true })).toBe('already_member')
  })

  it("vérifie l'expiration avant l'e-mail", () => {
    const expired = { ...pending, expiresAt: new Date(0) }
    expect(checkInvitation({ ...base, invitation: expired, userEmail: 'autre@test.dev' })).toBe('expired')
  })
})
