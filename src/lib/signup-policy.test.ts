import { describe, expect, it } from 'vitest'
import { isEmailAllowed, parseAllowlist } from './signup-policy'

describe('politique d’inscription', () => {
  it('est fermée par défaut', () => {
    expect(isEmailAllowed('parent@test.dev', parseAllowlist(undefined))).toBe(false)
    expect(isEmailAllowed('parent@test.dev', parseAllowlist(''))).toBe(false)
  })

  it('autorise uniquement les adresses listées, sans tenir compte de la casse', () => {
    const list = parseAllowlist(' Papa@Famille.fr, maman@famille.fr ')
    expect(isEmailAllowed('papa@famille.fr', list)).toBe(true)
    expect(isEmailAllowed('MAMAN@famille.fr', list)).toBe(true)
    expect(isEmailAllowed('inconnu@famille.fr', list)).toBe(false)
  })

  it('accepte « * » pour une instance ouverte', () => {
    expect(isEmailAllowed('qui@que.ce.soit', parseAllowlist('*'))).toBe(true)
  })
})
