import { describe, expect, it } from 'vitest'
import { byTheme, findByKey, LIBRARY, THEMES } from './index'

const themeIds = new Set<string>(THEMES.map((t) => t.id))
const length = (s: string) => [...s].length

describe('bibliothèque de défis', () => {
  it('contient au moins 35 défis', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(35)
  })

  it('a des clés uniques en snake_case', () => {
    const keys = LIBRARY.map((c) => c.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const key of keys) expect(key).toMatch(/^[a-z0-9]+(_[a-z0-9]+)*$/)
  })

  it('renseigne tous les champs requis avec un thème connu', () => {
    for (const c of LIBRARY) {
      expect(c.title.trim(), c.key).not.toBe('')
      expect(c.emoji.trim(), c.key).not.toBe('')
      expect(c.tip.trim(), c.key).not.toBe('')
      expect(themeIds.has(c.theme), c.key).toBe(true)
      for (const field of ['daysMask', 'timesPerWeek', 'timerMinutes'] as const) {
        expect(field in c, `${c.key}.${field}`).toBe(true)
      }
    }
  })

  it('limite le titre à 60 caractères et le conseil à 120', () => {
    for (const c of LIBRARY) {
      expect(length(c.title), c.key).toBeLessThanOrEqual(60)
      expect(length(c.tip), c.key).toBeLessThanOrEqual(120)
    }
  })

  it('utilise une difficulté de 1 à 3', () => {
    for (const c of LIBRARY) expect([1, 2, 3], c.key).toContain(c.difficulty)
  })

  it('a des récurrences cohérentes', () => {
    for (const c of LIBRARY) {
      switch (c.recurrence) {
        case 'daily':
          expect(c.daysMask, c.key).toBeNull()
          expect(c.timesPerWeek, c.key).toBeNull()
          break
        case 'weekdays':
          expect(Number.isInteger(c.daysMask), c.key).toBe(true)
          expect(c.daysMask, c.key).toBeGreaterThanOrEqual(1)
          expect(c.daysMask, c.key).toBeLessThanOrEqual(127)
          expect(c.timesPerWeek, c.key).toBeNull()
          break
        case 'weekly':
          expect(Number.isInteger(c.timesPerWeek), c.key).toBe(true)
          expect(c.timesPerWeek, c.key).toBeGreaterThanOrEqual(1)
          expect(c.timesPerWeek, c.key).toBeLessThanOrEqual(7)
          expect(c.daysMask, c.key).toBeNull()
          break
        default:
          throw new Error(`Récurrence inattendue pour ${c.key} : ${c.recurrence}`)
      }
    }
  })

  it('propose un minuteur nul ou entre 1 et 60 min', () => {
    for (const c of LIBRARY) {
      if (c.timerMinutes === null) continue
      expect(Number.isInteger(c.timerMinutes), c.key).toBe(true)
      expect(c.timerMinutes, c.key).toBeGreaterThanOrEqual(1)
      expect(c.timerMinutes, c.key).toBeLessThanOrEqual(60)
    }
  })

  it('propose au moins 3 défis par thème', () => {
    const groups = byTheme()
    for (const t of THEMES) expect(groups[t.id].length, t.id).toBeGreaterThanOrEqual(3)
  })

  it('a une majorité de défis faciles ou moyens', () => {
    const hard = LIBRARY.filter((c) => c.difficulty === 3).length
    expect(hard).toBeGreaterThan(0)
    expect(hard).toBeLessThan(LIBRARY.length / 2)
  })
})

describe('findByKey', () => {
  it('retrouve un défi par sa clé', () => {
    expect(findByKey('chambre_rangement_10min')?.timerMinutes).toBe(10)
  })

  it('renvoie undefined pour une clé inconnue', () => {
    expect(findByKey('inconnu')).toBeUndefined()
  })
})
