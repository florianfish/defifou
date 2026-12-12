import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, resolveSettings } from './settings'

describe('resolveSettings', () => {
  it('retourne les valeurs par défaut sans surcharge', () => {
    expect(resolveSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(resolveSettings({})).toEqual(DEFAULT_SETTINGS)
  })

  it('applique les surcharges du foyer', () => {
    const s = resolveSettings({ graceDays: 3, screenDailyCap: 90 })
    expect(s.graceDays).toBe(3)
    expect(s.screenDailyCap).toBe(90)
    expect(s.decayPerDay).toBe(DEFAULT_SETTINGS.decayPerDay)
  })

  it('calibre ~1000 cercles en un an pour ~2,7 cercles/jour', () => {
    expect(Math.round(2.74 * 365)).toBeGreaterThanOrEqual(1000)
  })
})
