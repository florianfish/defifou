import { describe, expect, it } from 'vitest'
import { canRedeclare, declareRefusal } from './declare'
import type { ScheduleCompletion, ScheduledChallenge } from './schedule'

// Semaine du lundi 7 au dimanche 13 décembre 2026.
const TODAY = '2026-12-12' // samedi
const YESTERDAY = '2026-12-11'

const daily: ScheduledChallenge = { id: 'daily', recurrence: 'daily', active: true }
const school: ScheduledChallenge = { id: 'school', recurrence: 'weekdays', active: true } // lun–ven
const weekly: ScheduledChallenge = { id: 'weekly', recurrence: 'weekly', timesPerWeek: 2, active: true }

const done = (
  challengeId: string,
  day: string,
  status: ScheduleCompletion['status'],
): ScheduleCompletion => ({
  challengeId,
  day,
  status,
})

describe('canRedeclare', () => {
  it('sans completion : oui', () => {
    expect(canRedeclare([])).toBe(true)
  })

  it('en attente ou validée : non', () => {
    expect(canRedeclare([{ status: 'pending' }])).toBe(false)
    expect(canRedeclare([{ status: 'validated' }])).toBe(false)
    expect(canRedeclare([{ status: 'refused' }, { status: 'pending' }])).toBe(false)
  })

  it('refusée seulement : oui (refus sans pénalité)', () => {
    expect(canRedeclare([{ status: 'refused' }])).toBe(true)
    expect(canRedeclare([{ status: 'refused' }, { status: 'refused' }])).toBe(true)
  })
})

describe('declareRefusal', () => {
  it("aujourd'hui et hier : possible", () => {
    expect(declareRefusal({ challenge: daily, completions: [], day: TODAY, today: TODAY })).toBeNull()
    expect(declareRefusal({ challenge: daily, completions: [], day: YESTERDAY, today: TODAY })).toBeNull()
  })

  it('J-2 et demain : refusé', () => {
    expect(declareRefusal({ challenge: daily, completions: [], day: '2026-12-10', today: TODAY })).toBe(
      'day_closed',
    )
    expect(declareRefusal({ challenge: daily, completions: [], day: '2026-12-13', today: TODAY })).toBe(
      'day_closed',
    )
  })

  it('doublon le même jour : refusé', () => {
    const completions = [done('daily', TODAY, 'pending')]
    expect(declareRefusal({ challenge: daily, completions, day: TODAY, today: TODAY })).toBe(
      'already_declared',
    )
    // La veille reste libre.
    expect(declareRefusal({ challenge: daily, completions, day: YESTERDAY, today: TODAY })).toBeNull()
  })

  it("une completion d'un autre défi ne bloque pas", () => {
    const completions = [done('other', TODAY, 'validated')]
    expect(declareRefusal({ challenge: daily, completions, day: TODAY, today: TODAY })).toBeNull()
  })

  it('redéclaration après un refus : possible', () => {
    const completions = [done('daily', TODAY, 'refused')]
    expect(declareRefusal({ challenge: daily, completions, day: TODAY, today: TODAY })).toBeNull()
  })

  it('défi non prévu ce jour-là : refusé', () => {
    // Samedi : pas de défi « jours d'école ».
    expect(declareRefusal({ challenge: school, completions: [], day: TODAY, today: TODAY })).toBe('not_due')
    // Vendredi (hier) : prévu.
    expect(declareRefusal({ challenge: school, completions: [], day: YESTERDAY, today: TODAY })).toBeNull()
    const inactive = { ...daily, active: false }
    expect(declareRefusal({ challenge: inactive, completions: [], day: TODAY, today: TODAY })).toBe('not_due')
  })

  it('hebdomadaire : refusé une fois l’objectif de la semaine atteint', () => {
    const completions = [done('weekly', '2026-12-08', 'validated'), done('weekly', '2026-12-09', 'pending')]
    expect(declareRefusal({ challenge: weekly, completions, day: TODAY, today: TODAY })).toBe('not_due')
    // Une completion refusée ne compte pas dans l'objectif.
    const withRefusal = [done('weekly', '2026-12-08', 'validated'), done('weekly', '2026-12-09', 'refused')]
    expect(
      declareRefusal({ challenge: weekly, completions: withRefusal, day: TODAY, today: TODAY }),
    ).toBeNull()
  })
})
