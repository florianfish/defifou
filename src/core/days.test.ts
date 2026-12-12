import { describe, expect, it } from 'vitest'
import { addDays, diffDays, eachDay, localDay, weekdayIndex, weekStart } from './days'

describe('addDays / diffDays', () => {
  it('franchit les mois, les années et les années bissextiles', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('compte les jours a - b, sans effet de l’heure d’été', () => {
    expect(diffDays('2026-01-03', '2026-01-01')).toBe(2)
    expect(diffDays('2026-01-01', '2026-01-03')).toBe(-2)
    expect(diffDays('2026-03-30', '2026-03-28')).toBe(2)
    expect(diffDays('2026-10-26', '2026-10-24')).toBe(2)
  })

  it('refuse un jour mal formé', () => {
    expect(() => addDays('2026-1-1', 1)).toThrow()
  })
})

describe('semaine lun–dim', () => {
  it('numérote lundi = 0 … dimanche = 6', () => {
    expect(weekdayIndex('2026-12-07')).toBe(0) // lundi
    expect(weekdayIndex('2026-12-12')).toBe(5) // samedi
    expect(weekdayIndex('2026-12-13')).toBe(6) // dimanche
  })

  it('weekStart renvoie le lundi, y compris le dimanche', () => {
    expect(weekStart('2026-12-07')).toBe('2026-12-07')
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
    expect(weekStart('2026-12-14')).toBe('2026-12-14')
    expect(weekStart('2027-01-01')).toBe('2026-12-28')
  })
})

describe('eachDay', () => {
  it('liste les jours bornes incluses', () => {
    expect(eachDay('2026-02-27', '2026-03-02')).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ])
    expect(eachDay('2026-01-01', '2026-01-01')).toEqual(['2026-01-01'])
    expect(eachDay('2026-01-02', '2026-01-01')).toEqual([])
  })
})

describe('localDay', () => {
  const tz = 'Europe/Paris'

  it('passage à l’heure d’été (29 mars 2026, UTC+1 → UTC+2)', () => {
    expect(localDay(new Date('2026-03-28T22:59:59Z'), tz)).toBe('2026-03-28') // 23:59:59 CET
    expect(localDay(new Date('2026-03-28T23:00:00Z'), tz)).toBe('2026-03-29') // minuit CET
    expect(localDay(new Date('2026-03-29T21:59:59Z'), tz)).toBe('2026-03-29') // 23:59:59 CEST
    expect(localDay(new Date('2026-03-29T22:00:00Z'), tz)).toBe('2026-03-30') // minuit CEST
  })

  it('passage à l’heure d’hiver (25 octobre 2026, UTC+2 → UTC+1)', () => {
    expect(localDay(new Date('2026-10-24T21:59:59Z'), tz)).toBe('2026-10-24') // 23:59:59 CEST
    expect(localDay(new Date('2026-10-24T22:00:00Z'), tz)).toBe('2026-10-25') // minuit CEST
    expect(localDay(new Date('2026-10-25T22:59:59Z'), tz)).toBe('2026-10-25') // 23:59:59 CET
    expect(localDay(new Date('2026-10-25T23:00:00Z'), tz)).toBe('2026-10-26') // minuit CET
  })

  it('dépend du fuseau du foyer', () => {
    const instant = new Date('2026-06-15T23:30:00Z')
    expect(localDay(instant, 'UTC')).toBe('2026-06-15')
    expect(localDay(instant, 'Europe/Paris')).toBe('2026-06-16')
    expect(localDay(instant, 'America/Montreal')).toBe('2026-06-15')
  })
})
