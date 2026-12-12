import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, MAX_CIRCLE, resolveSettings } from './settings'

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

  it('exprime gains, bonus et décroissance en points cohérents avec pointsPerCircle', () => {
    const { pointsPerCircle, gains, streakBonuses, decayPerDay } = DEFAULT_SETTINGS
    expect(pointsPerCircle).toBe(10)
    // Les gains croissent avec la difficulté et restent sous 2 cercles par défi.
    expect(gains[1]).toBeLessThan(gains[2])
    expect(gains[2]).toBeLessThan(gains[3])
    expect(gains[3]).toBeLessThan(2 * pointsPerCircle)
    // Bonus de série en points entiers de cercles, croissants.
    expect(streakBonuses.map((b) => b.bonus / pointsPerCircle)).toEqual([1, 3, 10])
    // Décroissance : exactement 1 cercle par jour.
    expect(decayPerDay).toBe(pointsPerCircle)
    // Plafond en points.
    expect(MAX_CIRCLE * pointsPerCircle).toBe(10_000)
  })
})
