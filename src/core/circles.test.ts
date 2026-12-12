import { describe, expect, it } from 'vitest'
import { computeProgress, diffProgress, type ValidatedCompletion } from './circles'
import { addDays, weekdayIndex } from './days'
import { DEFAULT_SETTINGS, type Difficulty, MAX_CIRCLE } from './settings'

const D0 = '2026-01-01'
const day = (n: number) => addDays(D0, n)

/** `count` défis de difficulté `difficulty` validés le jour `n`. */
function on(n: number, count = 1, difficulty: Difficulty = 1): ValidatedCompletion[] {
  return Array.from({ length: count }, () => ({ day: day(n), difficulty }))
}

/** Un défi facile par jour, pour chaque jour listé. */
function onDays(days: number[], difficulty: Difficulty = 1): ValidatedCompletion[] {
  return days.flatMap((n) => on(n, 1, difficulty))
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

function progress(completions: ValidatedCompletion[], todayIndex: number, milestoneCircles: number[] = []) {
  return computeProgress({
    settings: DEFAULT_SETTINGS,
    completions,
    milestoneCircles,
    today: day(todayIndex),
  })
}

describe('computeProgress — base', () => {
  it('sans completion : niveau 0 et timeline vide', () => {
    const p = progress([], 10)
    expect(p).toMatchObject({ level: 0, streak: 0, maxReached: 0, floor: 0, daysIdle: 0, timeline: [] })
    expect(p.rank.name).toBe('Apprenti Fou')
    expect(p.unlockedMilestones).toEqual([])
  })

  it('additionne les gains selon la difficulté', () => {
    const p = progress([...on(0, 1, 1), ...on(0, 1, 2), ...on(0, 1, 3)], 0)
    expect(p.level).toBe(6)
    expect(p.timeline).toEqual([{ day: D0, level: 6, gained: 6, bonus: 0, decay: 0, streak: 1 }])
  })

  it('ignore les completions postérieures à aujourd’hui', () => {
    expect(progress([...on(0), ...on(5, 10)], 2).level).toBe(1)
  })
})

describe('computeProgress — grâce et décroissance', () => {
  it('2 jours sans perte, −1 le 3e jour, puis −1 par jour', () => {
    const p = progress(on(0, 4, 3), 6) // 12 cercles le jour 0
    expect(p.timeline.map((t) => t.level)).toEqual([12, 12, 12, 11, 10, 9, 9])
    expect(p.timeline.map((t) => t.decay)).toEqual([0, 0, 0, 1, 1, 1, 0])
    // Aujourd'hui (jour 6) n'est pas fini : pas encore compté comme inactif.
    expect(p.daysIdle).toBe(5)
    expect(p.level).toBe(9)
  })

  it('un défi validé arrête la décroissance et remet la grâce à zéro', () => {
    const p = progress([...on(0, 4, 3), ...on(5)], 9)
    expect(p.timeline.map((t) => t.level)).toEqual([12, 12, 12, 11, 10, 11, 11, 11, 10, 10])
  })
})

describe('computeProgress — bornes', () => {
  it('plafonne à 1000', () => {
    const p = progress(
      range(0, 399).flatMap((n) => on(n, 4, 3)),
      399,
    )
    expect(p.level).toBe(MAX_CIRCLE)
    expect(p.maxReached).toBe(MAX_CIRCLE)
    expect(Math.max(...p.timeline.map((t) => t.level))).toBe(MAX_CIRCLE)
    expect(p.rank.name).toBe('Légende Fou')
    expect(p.progressToNextRank).toBe(1)
  })

  it('ne descend pas sous 0', () => {
    const p = progress(on(0), 30)
    expect(p.level).toBe(0)
    expect(p.maxReached).toBe(1)
    expect(p.timeline.every((t) => t.level >= 0)).toBe(true)
  })

  it('plancher de palier : 50 atteint avec un palier à 50, puis 30 jours d’inactivité → reste à 50', () => {
    const completions = on(0, 25, 2) // 50 cercles le jour 0
    const withMilestone = progress(completions, 31, [50, 100])
    expect(withMilestone.level).toBe(50)
    expect(withMilestone.floor).toBe(50)
    expect(withMilestone.unlockedMilestones).toEqual([50])
    expect(withMilestone.daysIdle).toBe(30)
    // Sans palier, la décroissance s'applique (30 jours inactifs − 2 de grâce).
    expect(progress(completions, 31).level).toBe(22)
  })

  it('le plancher est le plus grand palier atteint', () => {
    const p = progress([...on(0, 25, 3)], 40, [10, 60, 70, 200]) // 75 cercles
    expect(p.floor).toBe(70)
    expect(p.level).toBe(70)
    expect(p.unlockedMilestones).toEqual([10, 60, 70])
  })
})

describe('computeProgress — séries', () => {
  it('bonus à 3, 7, 30 et 60 jours (puis tous les 30 jours)', () => {
    const p = progress(onDays(range(0, 89)), 89)
    const bonuses = p.timeline.flatMap((t, i) => (t.bonus > 0 ? [[i + 1, t.bonus]] : []))
    expect(bonuses).toEqual([
      [3, 2],
      [7, 5],
      [30, 15],
      [60, 15],
      [90, 15],
    ])
    expect(p.streak).toBe(90)
    expect(p.level).toBe(90 + 2 + 5 + 15 + 15 + 15)
  })

  it('une série cassée retombe à 0 sans pénalité', () => {
    const p = progress(onDays([0, 1, 3]), 3)
    expect(p.timeline.map((t) => t.streak)).toEqual([1, 2, 0, 1])
    expect(p.timeline.map((t) => t.level)).toEqual([1, 2, 2, 3])
    expect(p.timeline.every((t) => t.decay === 0)).toBe(true)
  })

  it('aujourd’hui sans validation ne casse pas la série', () => {
    const p = progress(onDays(range(0, 4)), 5)
    expect(p.streak).toBe(5)
    expect(p.daysIdle).toBe(0)
    expect(p.level).toBe(5 + 2)
    expect(p.timeline.at(-1)).toMatchObject({ day: day(5), gained: 0, decay: 0, streak: 5 })
  })
})

describe('computeProgress — rétroactivité', () => {
  it('une validation tardive est rattachée à son jour et réécrit le passé', () => {
    const before = progress(onDays([0, 1, 3, 4]), 5)
    expect(before.timeline.map((t) => t.streak)).toEqual([1, 2, 0, 1, 2, 2])
    expect(before.level).toBe(4)

    // Le parent valide le jour 5 un défi déclaré le jour 2.
    const after = progress(onDays([0, 1, 3, 4, 2]), 5)
    expect(after.timeline.map((t) => t.streak)).toEqual([1, 2, 3, 4, 5, 5])
    expect(after.timeline[2]).toMatchObject({ day: day(2), gained: 1, bonus: 2 })
    expect(after.level).toBe(5 + 2)
  })

  it('une validation tardive annule une décroissance passée', () => {
    const before = progress([...on(0, 10, 2), ...on(6)], 6)
    expect(before.timeline.map((t) => t.decay)).toEqual([0, 0, 0, 1, 1, 1, 0])
    const after = progress([...on(0, 10, 2), ...on(3), ...on(6)], 6)
    expect(after.timeline.every((t) => t.decay === 0)).toBe(true)
    expect(after.level).toBe(22)
  })
})

describe('diffProgress', () => {
  it('détecte gain, rank_up et milestone', () => {
    const before = progress(on(0, 49, 2), 1, [100]) // 98
    const after = progress([...on(0, 49, 2), ...on(1, 2, 2)], 1, [100]) // 102
    expect(diffProgress(before, after)).toEqual([
      { type: 'gain', delta: 4 },
      { type: 'rank_up', rank: expect.objectContaining({ index: 1, name: 'Explorateur' }) },
      { type: 'milestone', circle: 100 },
    ])
  })

  it('détecte un bonus de série', () => {
    const before = progress(onDays([0, 1]), 2)
    const after = progress(onDays([0, 1, 2]), 2)
    expect(diffProgress(before, after)).toEqual([
      { type: 'gain', delta: 3 },
      { type: 'streak_bonus', day: day(2), streak: 3, bonus: 2 },
    ])
  })

  it('émet un rank_up par rang franchi', () => {
    const before = progress([], 0)
    const after = progress(on(0, 70, 3), 0) // 210
    const ranks = diffProgress(before, after).filter((e) => e.type === 'rank_up')
    expect(ranks.map((e) => e.type === 'rank_up' && e.rank.name)).toEqual(['Explorateur', 'Aventurier'])
  })

  it('aucun événement sans changement', () => {
    const p = progress(onDays([0, 1, 2]), 2)
    expect(diffProgress(p, p)).toEqual([])
  })
})

describe('simulation sur un an', () => {
  it('4 défis moyens par jour, 6 jours sur 7 : entre 800 et 1000, jamais au-delà de 1000', () => {
    const start = '2026-01-05' // un lundi
    const completions: ValidatedCompletion[] = []
    for (let i = 0; i < 365; i++) {
      const d = addDays(start, i)
      if (weekdayIndex(d) === 6) continue // repos le dimanche
      for (let k = 0; k < 4; k++) completions.push({ day: d, difficulty: 2 })
    }
    const p = computeProgress({
      settings: DEFAULT_SETTINGS,
      completions,
      milestoneCircles: [],
      today: addDays(start, 364),
    })
    expect(p.timeline).toHaveLength(365)
    expect(p.level).toBeGreaterThanOrEqual(800)
    expect(p.level).toBeLessThanOrEqual(MAX_CIRCLE)
    expect(p.timeline.every((t) => t.level <= MAX_CIRCLE)).toBe(true)
  })
})
