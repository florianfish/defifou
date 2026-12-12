import { describe, expect, it } from 'vitest'
import { screenTimeForDay } from './screen-time'
import { DEFAULT_SETTINGS } from './settings'

describe('screenTimeForDay', () => {
  it('additionne les minutes par difficulté', () => {
    expect(screenTimeForDay([], DEFAULT_SETTINGS)).toBe(0)
    expect(screenTimeForDay([1, 2], DEFAULT_SETTINGS)).toBe(25)
    expect(screenTimeForDay([3, 3], DEFAULT_SETTINGS)).toBe(40)
  })

  it('plafonne au maximum journalier', () => {
    expect(screenTimeForDay([3, 3, 3, 2], DEFAULT_SETTINGS)).toBe(60)
    expect(screenTimeForDay([3, 3, 3], { ...DEFAULT_SETTINGS, screenDailyCap: 45 })).toBe(45)
  })
})
