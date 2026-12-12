import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, resolveSettings } from './settings'
import { applyCalibration, computeOverrides, toCalibration } from './settings-overrides'

const D = DEFAULT_SETTINGS

describe('computeOverrides', () => {
  it('ne stocke rien quand tout vaut les défauts', () => {
    expect(computeOverrides(D)).toEqual({})
    expect(computeOverrides(structuredClone(D))).toEqual({})
  })

  it('ne stocke que les valeurs différentes des défauts', () => {
    expect(computeOverrides({ ...D, graceDays: D.graceDays + 1 })).toEqual({ graceDays: D.graceDays + 1 })
  })

  it('stocke une clé composée en entier dès qu’une sous-valeur change', () => {
    const gains = { ...D.gains, 2: D.gains[2] + 1 }
    const s = { ...D, gains }
    expect(computeOverrides(s)).toEqual({ gains })
    expect(resolveSettings(computeOverrides(s))).toEqual(s)
  })

  it('retire une surcharge revenue à la valeur par défaut', () => {
    const current = resolveSettings({ screenDailyCap: D.screenDailyCap + 30, decayPerDay: D.decayPerDay + 1 })
    const next = { ...current, screenDailyCap: D.screenDailyCap }
    expect(computeOverrides(next)).toEqual({ decayPerDay: D.decayPerDay + 1 })
  })

  it('compare les tableaux de paliers en profondeur', () => {
    const streakBonuses = D.streakBonuses.map((b, i) => (i === 0 ? { ...b, bonus: b.bonus + 1 } : { ...b }))
    expect(computeOverrides({ ...D, streakBonuses })).toEqual({ streakBonuses })
    expect(computeOverrides({ ...D, streakBonuses: D.streakBonuses.map((b) => ({ ...b })) })).toEqual({})
  })
})

describe('toCalibration / applyCalibration', () => {
  it('fait un aller-retour sans perte', () => {
    const s = resolveSettings({ graceDays: D.graceDays + 2, softActiveLimit: D.softActiveLimit + 2 })
    expect(applyCalibration(s, toCalibration(s))).toEqual(s)
  })

  it('conserve les réglages non éditables (séries, limite souple…)', () => {
    const s = resolveSettings({ softActiveLimit: D.softActiveLimit + 2 })
    const c = toCalibration(s)
    const next = applyCalibration(s, { ...c, gain3: c.gain3 + 1, screen1: c.screen1 + 5 })
    expect(next.softActiveLimit).toBe(D.softActiveLimit + 2)
    expect(computeOverrides(next)).toEqual({
      softActiveLimit: D.softActiveLimit + 2,
      gains: { ...D.gains, 3: D.gains[3] + 1 },
      screenMinutes: { ...D.screenMinutes, 1: D.screenMinutes[1] + 5 },
    })
  })
})
