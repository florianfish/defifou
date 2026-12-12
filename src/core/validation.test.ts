import { describe, expect, it } from 'vitest'
import {
  declarationPayload,
  effectiveDifficulty,
  isCatchUp,
  isDifficulty,
  isGoneSubscription,
  localTime,
  relativeDay,
  validationPath,
} from './validation'

describe('effectiveDifficulty', () => {
  it('prend la difficulté du défi, même si le parent en choisit une autre', () => {
    expect(effectiveDifficulty(2, undefined)).toEqual({ ok: true, difficulty: 2 })
    expect(effectiveDifficulty(3, 1)).toEqual({ ok: true, difficulty: 3 })
  })

  it('exige le choix du parent pour un défi improvisé', () => {
    expect(effectiveDifficulty(null, 1)).toEqual({ ok: true, difficulty: 1 })
    expect(effectiveDifficulty(null, undefined)).toEqual({ ok: false, reason: 'required' })
    expect(effectiveDifficulty(undefined, null)).toEqual({ ok: false, reason: 'required' })
  })

  it('ignore une difficulté de défi hors bornes', () => {
    expect(effectiveDifficulty(7, 2)).toEqual({ ok: true, difficulty: 2 })
    expect(effectiveDifficulty(0, undefined)).toEqual({ ok: false, reason: 'required' })
  })
})

describe('isDifficulty', () => {
  it('accepte 1, 2 et 3 uniquement', () => {
    expect([1, 2, 3].every(isDifficulty)).toBe(true)
    expect([0, 4, '1', null, 1.5].some(isDifficulty)).toBe(false)
  })
})

describe('jours et heures', () => {
  it('repère un rattrapage J-1', () => {
    expect(isCatchUp('2026-12-11', '2026-12-12')).toBe(true)
    expect(isCatchUp('2026-12-12', '2026-12-12')).toBe(false)
  })

  it('situe le jour par rapport à aujourd’hui', () => {
    expect(relativeDay('2026-12-12', '2026-12-12')).toBe('today')
    expect(relativeDay('2026-12-11', '2026-12-12')).toBe('yesterday')
    expect(relativeDay('2026-11-30', '2026-12-01')).toBe('yesterday')
    expect(relativeDay('2026-12-09', '2026-12-12')).toBe('older')
  })

  it('donne l’heure locale du foyer, heure d’été comprise', () => {
    expect(localTime(new Date('2026-12-12T16:42:00Z'), 'Europe/Paris')).toBe('17:42')
    expect(localTime(new Date('2026-07-01T22:05:00Z'), 'Europe/Paris')).toBe('00:05')
    expect(localTime(new Date('2026-07-01T22:05:00Z'), 'America/Montreal')).toBe('18:05')
  })
})

describe('notification de déclaration', () => {
  it('pointe vers l’écran de validation, avec l’id de la completion en tag', () => {
    expect(declarationPayload({ completionId: 'abc', title: 'Léo a fait : 🛏️ Ranger', body: '…' })).toEqual({
      title: 'Léo a fait : 🛏️ Ranger',
      body: '…',
      tag: 'abc',
      url: '/parent/valider/abc',
    })
  })

  it('encode l’id dans le chemin', () => {
    expect(validationPath('a/b')).toBe('/parent/valider/a%2Fb')
  })

  it('supprime les abonnements 404 et 410 seulement', () => {
    expect(isGoneSubscription(404)).toBe(true)
    expect(isGoneSubscription(410)).toBe(true)
    expect(isGoneSubscription(201)).toBe(false)
    expect(isGoneSubscription(429)).toBe(false)
    expect(isGoneSubscription(500)).toBe(false)
  })
})
