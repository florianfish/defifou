import { describe, expect, it } from 'vitest'
import {
  daysToMask,
  describeRecurrence,
  isCalendarDay,
  maskToDays,
  normalizeRecurrence,
  type RecurrenceFields,
  type RecurrenceLabels,
  recurrenceIssues,
  summarizeRecurrence,
  toggleDay,
} from './recurrence'
import { ALL_DAYS_MASK, WEEKDAYS_MASK } from './schedule'

const base: RecurrenceFields = { recurrence: 'daily', daysMask: null, timesPerWeek: null, date: null }

const labels: RecurrenceLabels = {
  daily: 'Tous les jours',
  dayNames: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
  weekly: (n) => `${n} fois par semaine`,
  once: ({ day, month }) => `Le ${day}/${month}`,
}

describe('jours ↔ bitmask', () => {
  it('convertit dans les deux sens (lun = 1 … dim = 64)', () => {
    expect(daysToMask([0, 1, 3])).toBe(1 | 2 | 8)
    expect(daysToMask([6])).toBe(64)
    expect(daysToMask([0, 1, 2, 3, 4])).toBe(WEEKDAYS_MASK)
    expect(maskToDays(1 | 2 | 8)).toEqual([0, 1, 3])
    expect(maskToDays(ALL_DAYS_MASK)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(maskToDays(0)).toEqual([])
  })

  it('ignore doublons et valeurs hors bornes', () => {
    expect(daysToMask([2, 2, 7, -1, 1.5])).toBe(4)
  })

  it('aller-retour stable pour tous les masques', () => {
    for (let mask = 0; mask <= ALL_DAYS_MASK; mask++) expect(daysToMask(maskToDays(mask))).toBe(mask)
  })

  it('bascule un jour', () => {
    expect(toggleDay(0, 3)).toBe(8)
    expect(toggleDay(8, 3)).toBe(0)
  })
})

describe('isCalendarDay', () => {
  it('accepte les vrais jours et refuse le reste', () => {
    expect(isCalendarDay('2026-12-14')).toBe(true)
    expect(isCalendarDay('2028-02-29')).toBe(true)
    expect(isCalendarDay('2026-02-29')).toBe(false)
    expect(isCalendarDay('2026-13-01')).toBe(false)
    expect(isCalendarDay('14/12/2026')).toBe(false)
  })
})

describe('recurrenceIssues', () => {
  const issues = (f: Partial<RecurrenceFields>, minDate?: string) =>
    recurrenceIssues({ ...base, ...f }, minDate).map((i) => `${i.field}:${i.issue}`)

  it('accepte les 4 types bien formés', () => {
    expect(issues({})).toEqual([])
    expect(issues({ recurrence: 'weekdays', daysMask: 1 | 4 })).toEqual([])
    expect(issues({ recurrence: 'weekly', timesPerWeek: 3 })).toEqual([])
    expect(issues({ recurrence: 'once', date: '2026-12-14' }, '2026-12-12')).toEqual([])
    expect(issues({ recurrence: 'once', date: '2026-12-12' }, '2026-12-12')).toEqual([])
  })

  it('certains jours : au moins un jour, masque ≤ 127', () => {
    expect(issues({ recurrence: 'weekdays', daysMask: null })).toEqual(['daysMask:days'])
    expect(issues({ recurrence: 'weekdays', daysMask: 0 })).toEqual(['daysMask:days'])
    expect(issues({ recurrence: 'weekdays', daysMask: 128 })).toEqual(['daysMask:days'])
  })

  it('hebdomadaire : de 1 à 7 fois', () => {
    expect(issues({ recurrence: 'weekly', timesPerWeek: null })).toEqual(['timesPerWeek:times'])
    expect(issues({ recurrence: 'weekly', timesPerWeek: 0 })).toEqual(['timesPerWeek:times'])
    expect(issues({ recurrence: 'weekly', timesPerWeek: 8 })).toEqual(['timesPerWeek:times'])
    expect(issues({ recurrence: 'weekly', timesPerWeek: 2.5 })).toEqual(['timesPerWeek:times'])
  })

  it('ponctuel : date valide, pas dans le passé', () => {
    expect(issues({ recurrence: 'once' })).toEqual(['date:date'])
    expect(issues({ recurrence: 'once', date: '2026-02-30' })).toEqual(['date:date'])
    expect(issues({ recurrence: 'once', date: '2026-12-11' }, '2026-12-12')).toEqual(['date:date_past'])
    // Sans date minimale, pas de contrôle du passé.
    expect(issues({ recurrence: 'once', date: '2020-01-01' })).toEqual([])
  })

  it('refuse les champs incohérents avec le type', () => {
    expect(issues({ recurrence: 'daily', daysMask: 3 })).toEqual(['daysMask:extra'])
    expect(issues({ recurrence: 'daily', timesPerWeek: 3, date: '2026-12-14' })).toEqual([
      'timesPerWeek:extra',
      'date:extra',
    ])
    expect(issues({ recurrence: 'weekly', timesPerWeek: 2, daysMask: 31 })).toEqual(['daysMask:extra'])
    expect(issues({ recurrence: 'once', date: '2026-12-14', timesPerWeek: 1 })).toEqual([
      'timesPerWeek:extra',
    ])
  })
})

describe('normalizeRecurrence', () => {
  it('vide les champs inutiles', () => {
    const all = { daysMask: 3, timesPerWeek: 2, date: '2026-12-14' }
    expect(normalizeRecurrence({ recurrence: 'daily', ...all })).toEqual(base)
    expect(normalizeRecurrence({ recurrence: 'weekdays', ...all })).toEqual({
      ...base,
      recurrence: 'weekdays',
      daysMask: 3,
    })
    expect(normalizeRecurrence({ recurrence: 'weekly', ...all })).toEqual({
      ...base,
      recurrence: 'weekly',
      timesPerWeek: 2,
    })
    expect(normalizeRecurrence({ recurrence: 'once', ...all })).toEqual({
      ...base,
      recurrence: 'once',
      date: '2026-12-14',
    })
  })
})

describe('describeRecurrence', () => {
  it('résume les 4 types', () => {
    expect(describeRecurrence(base, labels)).toBe('Tous les jours')
    expect(describeRecurrence({ ...base, recurrence: 'weekdays', daysMask: 1 | 2 | 8 }, labels)).toBe(
      'Lun, Mar, Jeu',
    )
    expect(describeRecurrence({ ...base, recurrence: 'weekly', timesPerWeek: 3 }, labels)).toBe(
      '3 fois par semaine',
    )
    expect(describeRecurrence({ ...base, recurrence: 'once', date: '2026-12-14' }, labels)).toBe('Le 14/12')
    expect(describeRecurrence({ ...base, recurrence: 'once', date: '2027-01-05' }, labels)).toBe('Le 05/01')
  })

  it('7 jours cochés = tous les jours ; masque absent = lun–ven', () => {
    expect(describeRecurrence({ ...base, recurrence: 'weekdays', daysMask: ALL_DAYS_MASK }, labels)).toBe(
      'Tous les jours',
    )
    expect(summarizeRecurrence({ ...base, recurrence: 'weekdays', daysMask: null })).toEqual({
      kind: 'days',
      days: [0, 1, 2, 3, 4],
    })
  })

  it('séparateur personnalisable', () => {
    expect(
      describeRecurrence(
        { ...base, recurrence: 'weekdays', daysMask: 64 | 32 },
        { ...labels, separator: ' · ' },
      ),
    ).toBe('Sam · Dim')
  })
})
