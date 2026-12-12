import { describe, expect, it } from 'vitest'
import {
  consumedMinutes,
  isSessionRunning,
  type ScreenSessionLike,
  screenBalance,
  screenDurationChoices,
  screenStartRefusal,
  sessionConsumedMinutes,
  summarizeScreenTime,
  usedMinutesAtStop,
} from './screen-sessions'

const T0 = Date.UTC(2026, 11, 12, 15, 0, 0)
const TODAY = '2026-12-12'
const YESTERDAY = '2026-12-11'
const min = (n: number) => n * 60_000

const open = (startedAt: number, plannedMinutes: number): ScreenSessionLike => ({
  startedAt,
  plannedMinutes,
  endedAt: null,
  usedMinutes: null,
})
const ended = (plannedMinutes: number, usedMinutes: number): ScreenSessionLike => ({
  startedAt: T0,
  plannedMinutes,
  endedAt: T0 + min(usedMinutes),
  usedMinutes,
})

describe('minutes consommées', () => {
  it('session terminée : les minutes réellement utilisées', () => {
    expect(sessionConsumedMinutes(ended(20, 7))).toBe(7)
  })

  it('session en cours : la durée prévue est réservée', () => {
    expect(sessionConsumedMinutes(open(T0, 15))).toBe(15)
  })

  it('session ouverte dont la durée est dépassée : la durée prévue', () => {
    const s = open(T0 - min(60), 15)
    expect(isSessionRunning(s, T0)).toBe(false)
    expect(sessionConsumedMinutes(s)).toBe(15)
  })

  it('somme sur la journée', () => {
    expect(consumedMinutes([ended(10, 4), ended(5, 5), open(T0, 10)])).toBe(19)
    expect(consumedMinutes([])).toBe(0)
  })
})

describe('solde', () => {
  it('gagné − consommé, jamais négatif', () => {
    expect(screenBalance(35, 15)).toBe(20)
    expect(screenBalance(10, 15)).toBe(0)
    expect(screenBalance(0, 0)).toBe(0)
  })
})

describe('minutes utilisées à l’arrêt', () => {
  it('arrondies à la minute supérieure', () => {
    expect(usedMinutesAtStop(open(T0, 10), T0 + 55_000)).toBe(1)
    expect(usedMinutesAtStop(open(T0, 10), T0 + 61_000)).toBe(2)
    expect(usedMinutesAtStop(open(T0, 10), T0 + min(3))).toBe(3)
  })

  it('au moins 1 minute', () => {
    expect(usedMinutesAtStop(open(T0, 10), T0)).toBe(1)
    expect(usedMinutesAtStop(open(T0, 10), T0 - 5_000)).toBe(1)
  })

  it('au plus la durée prévue', () => {
    expect(usedMinutesAtStop(open(T0, 10), T0 + min(45))).toBe(10)
  })
})

describe('durées proposées', () => {
  it('seulement celles strictement sous le solde (« Tout » couvre le solde)', () => {
    expect(screenDurationChoices(20)).toEqual([5, 10, 15])
    expect(screenDurationChoices(60)).toEqual([5, 10, 15, 20, 30])
    expect(screenDurationChoices(4)).toEqual([])
    expect(screenDurationChoices(0)).toEqual([])
  })
})

describe('démarrage', () => {
  it('accepté dans la limite du solde', () => {
    expect(screenStartRefusal({ minutes: 10, balance: 15, sessions: [], now: T0 })).toBeNull()
    expect(screenStartRefusal({ minutes: 15, balance: 15, sessions: [], now: T0 })).toBeNull()
  })

  it('refusé au-delà du solde, ou pour une durée invalide', () => {
    expect(screenStartRefusal({ minutes: 16, balance: 15, sessions: [], now: T0 })).toBe('not_enough')
    expect(screenStartRefusal({ minutes: 0, balance: 15, sessions: [], now: T0 })).toBe('invalid')
    expect(screenStartRefusal({ minutes: 1.5, balance: 15, sessions: [], now: T0 })).toBe('invalid')
  })

  it('une seule session ouverte à la fois, une session échue ne bloque pas', () => {
    expect(screenStartRefusal({ minutes: 5, balance: 15, sessions: [open(T0, 10)], now: T0 + min(2) })).toBe(
      'already_running',
    )
    expect(
      screenStartRefusal({ minutes: 5, balance: 15, sessions: [open(T0, 10)], now: T0 + min(10) }),
    ).toBeNull()
  })
})

describe('summarizeScreenTime', () => {
  it('sans session', () => {
    expect(summarizeScreenTime({ earned: 35, sessions: [], today: TODAY, now: T0 })).toEqual({
      earned: 35,
      used: 0,
      balance: 35,
      active: null,
    })
  })

  it('avec une session en cours : réservée et exposée', () => {
    const sessions = [ended(10, 5), open(T0, 10)].map((x) => ({ ...x, day: TODAY }))
    const s = summarizeScreenTime({ earned: 35, sessions, today: TODAY, now: T0 + min(1) })
    expect(s).toEqual({
      earned: 35,
      used: 15,
      balance: 20,
      active: { startedAt: T0, endsAt: T0 + min(10), plannedMinutes: 10 },
    })
  })

  it('une session échue n’est plus « en cours » mais reste due', () => {
    const s = summarizeScreenTime({
      earned: 15,
      sessions: [{ ...open(T0, 10), day: TODAY }],
      today: TODAY,
      now: T0 + min(11),
    })
    expect(s).toMatchObject({ used: 10, balance: 5, active: null })
  })

  it('scénario : 15 min gagnées, 10 lancées, arrêt après 55 s → solde 14', () => {
    const session = open(T0, 10)
    const used = usedMinutesAtStop(session, T0 + 55_000)
    const stopped = { ...session, day: TODAY, endedAt: T0 + 55_000, usedMinutes: used }
    const s = summarizeScreenTime({ earned: 15, sessions: [stopped], today: TODAY, now: T0 + min(1) })
    expect(s).toMatchObject({ used: 1, balance: 14, active: null })
  })

  it('non cumulable : les sessions de la veille n’entament pas le solde, mais une session qui déborde reste en cours', () => {
    const lateNight = { ...open(T0 - min(5), 30), day: YESTERDAY }
    const s = summarizeScreenTime({
      earned: 20,
      sessions: [{ ...ended(10, 10), day: YESTERDAY }, lateNight],
      today: TODAY,
      now: T0,
    })
    expect(s).toMatchObject({ used: 0, balance: 20 })
    expect(s.active?.plannedMinutes).toBe(30)
  })
})
