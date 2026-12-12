import { describe, expect, it } from 'vitest'
import { isValidTimeZone } from './timezone'

describe('isValidTimeZone', () => {
  it('accepte les fuseaux IANA', () => {
    expect(isValidTimeZone('Europe/Paris')).toBe(true)
    expect(isValidTimeZone('America/Montreal')).toBe(true)
    expect(isValidTimeZone('UTC')).toBe(true)
  })

  it('refuse les valeurs inconnues', () => {
    expect(isValidTimeZone('')).toBe(false)
    expect(isValidTimeZone('Mars/Olympus')).toBe(false)
  })
})
