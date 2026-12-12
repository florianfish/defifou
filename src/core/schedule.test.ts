import { describe, expect, it } from 'vitest'
import { canDeclare, challengesForDay, type ScheduleCompletion, type ScheduledChallenge } from './schedule'

// Semaine du lundi 7 au dimanche 13 décembre 2026.
const MON = '2026-12-07'
const WED = '2026-12-09'
const SAT = '2026-12-12'
const SUN = '2026-12-13'

const daily: ScheduledChallenge = { id: 'daily', recurrence: 'daily', active: true }
const school: ScheduledChallenge = {
  id: 'school',
  recurrence: 'weekdays',
  daysMask: 1 | 2 | 8 | 16,
  active: true,
} // lun, mar, jeu, ven
const weekly: ScheduledChallenge = { id: 'weekly', recurrence: 'weekly', timesPerWeek: 3, active: true }
const once: ScheduledChallenge = { id: 'once', recurrence: 'once', date: WED, active: true }
const inactive: ScheduledChallenge = { id: 'off', recurrence: 'daily', active: false }
const all = [daily, school, weekly, once, inactive]

const ids = (items: { challenge: ScheduledChallenge }[]) => items.map((i) => i.challenge.id)

describe('challengesForDay — récurrences', () => {
  it('quotidien tous les jours, inactifs exclus', () => {
    expect(ids(challengesForDay(all, [], SUN))).toEqual(['daily', 'weekly'])
  })

  it('certains jours selon le masque', () => {
    expect(ids(challengesForDay(all, [], MON))).toContain('school')
    expect(ids(challengesForDay(all, [], WED))).not.toContain('school')
    expect(ids(challengesForDay(all, [], SAT))).not.toContain('school')
  })

  it('certains jours sans masque : lundi à vendredi', () => {
    const c: ScheduledChallenge = { id: 'wd', recurrence: 'weekdays', active: true }
    expect(ids(challengesForDay([c], [], '2026-12-11'))).toEqual(['wd'])
    expect(ids(challengesForDay([c], [], SAT))).toEqual([])
  })

  it('quotidien avec masque : respecte le masque', () => {
    const c: ScheduledChallenge = { id: 'we', recurrence: 'daily', daysMask: 32 | 64, active: true }
    expect(ids(challengesForDay([c], [], SAT))).toEqual(['we'])
    expect(ids(challengesForDay([c], [], MON))).toEqual([])
  })

  it('ponctuel uniquement à sa date', () => {
    expect(ids(challengesForDay(all, [], WED))).toContain('once')
    expect(ids(challengesForDay(all, [], MON))).not.toContain('once')
  })
})

describe('challengesForDay — statuts', () => {
  it('todo, pending, validated, refused', () => {
    const completions: ScheduleCompletion[] = [
      { challengeId: 'school', day: MON, status: 'pending' },
      { challengeId: 'weekly', day: MON, status: 'refused' },
      { challengeId: 'daily', day: MON, status: 'validated' },
    ]
    const items = challengesForDay(all, completions, MON)
    const status = Object.fromEntries(items.map((i) => [i.challenge.id, i.status]))
    expect(status).toEqual({ daily: 'validated', school: 'pending', weekly: 'refused' })
    expect(challengesForDay(all, completions, '2026-12-08').every((i) => i.status === 'todo')).toBe(true)
  })

  it('la completion la plus avancée l’emporte : validated > pending > refused', () => {
    const at = (...statuses: ScheduleCompletion['status'][]) =>
      challengesForDay(
        [daily],
        statuses.map((status) => ({ challengeId: 'daily', day: MON, status })),
        MON,
      )[0]?.status
    expect(at('refused', 'pending')).toBe('pending')
    expect(at('pending', 'validated', 'refused')).toBe('validated')
    expect(at('refused', 'refused')).toBe('refused')
  })

  it('ignore les défis improvisés (challengeId null)', () => {
    const items = challengesForDay([daily], [{ challengeId: null, day: MON, status: 'validated' }], MON)
    expect(items[0]?.status).toBe('todo')
  })
})

describe('challengesForDay — hebdomadaire', () => {
  const done = (day: string, status: ScheduleCompletion['status'] = 'validated'): ScheduleCompletion => ({
    challengeId: 'weekly',
    day,
    status,
  })

  it('compte validés + en attente sur la semaine lun–dim', () => {
    const completions = [
      done(MON),
      done('2026-12-08', 'pending'),
      done('2026-12-10', 'refused'),
      done('2026-12-06'),
    ]
    const item = challengesForDay([weekly], completions, SAT)[0]
    expect(item).toMatchObject({ status: 'todo', weekCount: 2, weekTarget: 3 })
  })

  it('un défi 3/semaine disparaît après 3', () => {
    const completions = [done(MON), done('2026-12-08', 'pending'), done(WED)]
    // Le jour de la 3e completion, il reste visible avec son statut.
    expect(challengesForDay([weekly], completions, WED)[0]).toMatchObject({
      status: 'validated',
      weekCount: 3,
    })
    // Les jours suivants de la semaine, il est masqué.
    expect(challengesForDay([weekly], completions, '2026-12-10')).toEqual([])
    expect(challengesForDay([weekly], completions, SUN)).toEqual([])
    // La semaine suivante, il réapparaît.
    expect(challengesForDay([weekly], completions, '2026-12-14')[0]).toMatchObject({ weekCount: 0 })
  })
})

describe('canDeclare', () => {
  it('accepte aujourd’hui et J-1, refuse J-2 et le futur', () => {
    expect(canDeclare(SAT, SAT)).toBe(true)
    expect(canDeclare('2026-12-11', SAT)).toBe(true)
    expect(canDeclare('2026-12-10', SAT)).toBe(false)
    expect(canDeclare(SUN, SAT)).toBe(false)
  })

  it('fonctionne à cheval sur deux mois', () => {
    expect(canDeclare('2026-02-28', '2026-03-01')).toBe(true)
  })
})
