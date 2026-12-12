import { describe, expect, it } from 'vitest'
import { computeProgress, diffProgress, type ValidatedCompletion } from './circles'
import { addDays, weekdayIndex } from './days'
import { DEFAULT_SETTINGS, type Difficulty, MAX_CIRCLE } from './settings'

// Rappel du calibrage par défaut (en points, 10 points = 1 cercle) :
// gains 5 / 8 / 12 ; séries 3 j → 10, 7 j → 30, 30 j → 100 (puis tous les 30 j) ; décroissance 10.

const D0 = '2026-01-01'
const day = (n: number) => addDays(D0, n)

/** `count` défis de difficulté `difficulty` validés le jour `n`. */
function on(n: number, count = 1, difficulty: Difficulty = 1): ValidatedCompletion[] {
  return Array.from({ length: count }, () => ({ day: day(n), difficulty }))
}

/** Un défi facile (5 points) par jour, pour chaque jour listé. */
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

/**
 * Simule un an de défis à partir d'un lundi : `perDay` défis de difficulté `difficulty`
 * les jours de la semaine d'index < `daysPerWeek` (lundi = 0).
 */
function simulateYear(perDay: number, difficulty: Difficulty, daysPerWeek: number) {
  const start = '2026-01-05' // un lundi
  const completions: ValidatedCompletion[] = []
  for (let i = 0; i < 365; i++) {
    const d = addDays(start, i)
    if (weekdayIndex(d) >= daysPerWeek) continue
    for (let k = 0; k < perDay; k++) completions.push({ day: d, difficulty })
  }
  return computeProgress({
    settings: DEFAULT_SETTINGS,
    completions,
    milestoneCircles: [],
    today: addDays(start, 364),
  })
}

describe('computeProgress — base', () => {
  it('sans completion : niveau 0 et timeline vide', () => {
    const p = progress([], 10)
    expect(p).toMatchObject({ level: 0, points: 0, circleProgress: 0, streak: 0, maxReached: 0, floor: 0 })
    expect(p.timeline).toEqual([])
    expect(p.rank.name).toBe('Apprenti Fou')
    expect(p.unlockedMilestones).toEqual([])
  })

  it('additionne les gains en points et dérive le niveau en cercles', () => {
    const p = progress([...on(0, 1, 1), ...on(0, 1, 2), ...on(0, 1, 3)], 0) // 5 + 8 + 12
    expect(p.points).toBe(25)
    expect(p.level).toBe(2)
    expect(p.circleProgress).toBe(0.5)
    expect(p.timeline).toEqual([
      { day: D0, level: 2, points: 25, gained: 25, bonus: 0, gifted: 0, decay: 0, streak: 1 },
    ])
  })

  it('ignore les completions postérieures à aujourd’hui', () => {
    expect(progress([...on(0), ...on(5, 10)], 2).points).toBe(5)
  })
})

describe('computeProgress — grâce et décroissance', () => {
  it('2 jours sans perte, −10 points le 3e jour, puis −10 par jour', () => {
    const p = progress(on(0, 10, 3), 6) // 120 points le jour 0
    expect(p.timeline.map((t) => t.points)).toEqual([120, 120, 120, 110, 100, 90, 90])
    expect(p.timeline.map((t) => t.level)).toEqual([12, 12, 12, 11, 10, 9, 9])
    expect(p.timeline.map((t) => t.decay)).toEqual([0, 0, 0, 10, 10, 10, 0])
    // Aujourd'hui (jour 6) n'est pas fini : pas encore compté comme inactif.
    expect(p.daysIdle).toBe(5)
  })

  it('un défi validé arrête la décroissance et remet la grâce à zéro', () => {
    const p = progress([...on(0, 10, 3), ...on(5)], 9)
    expect(p.timeline.map((t) => t.points)).toEqual([120, 120, 120, 110, 100, 105, 105, 105, 95, 95])
  })
})

describe('computeProgress — bornes', () => {
  it('plafonne à 1000 cercles, soit 10 000 points', () => {
    const p = progress(
      range(0, 399).flatMap((n) => on(n, 4, 3)),
      399,
    )
    expect(p.points).toBe(MAX_CIRCLE * DEFAULT_SETTINGS.pointsPerCircle)
    expect(p.points).toBe(10_000)
    expect(p.level).toBe(MAX_CIRCLE)
    expect(p.maxReached).toBe(MAX_CIRCLE)
    expect(Math.max(...p.timeline.map((t) => t.points))).toBe(10_000)
    expect(p.rank.name).toBe('Légende Fou')
    expect(p.progressToNextRank).toBe(1)
    expect(p.circleProgress).toBe(1)
  })

  it('ne descend pas sous 0', () => {
    const p = progress(on(0, 4, 3), 30) // 48 points
    expect(p.points).toBe(0)
    expect(p.level).toBe(0)
    expect(p.maxReached).toBe(4)
    expect(p.timeline.every((t) => t.points >= 0)).toBe(true)
  })

  it('plancher de palier : 50 cercles atteints avec un palier à 50, puis 30 jours d’inactivité → reste à 500 points', () => {
    const completions = on(0, 100, 1) // 500 points = 50 cercles le jour 0
    const withMilestone = progress(completions, 31, [50, 100])
    expect(withMilestone.points).toBe(500)
    expect(withMilestone.level).toBe(50)
    expect(withMilestone.floor).toBe(50)
    expect(withMilestone.unlockedMilestones).toEqual([50])
    expect(withMilestone.daysIdle).toBe(30)
    // Sans palier, la décroissance s'applique (30 jours inactifs − 2 de grâce = 28 × 10 points).
    expect(progress(completions, 31).points).toBe(220)
  })

  it('le plancher est le plus grand palier atteint', () => {
    const p = progress(on(0, 63, 3), 40, [10, 60, 70, 200]) // 756 points = 75 cercles
    expect(p.maxReached).toBe(75)
    expect(p.floor).toBe(70)
    expect(p.points).toBe(700)
    expect(p.unlockedMilestones).toEqual([10, 60, 70])
  })

  it('un palier n’est atteint qu’avec le cercle complet', () => {
    const p = progress(on(0, 99, 1), 31, [50]) // 495 points = 49 cercles
    expect(p.maxReached).toBe(49)
    expect(p.unlockedMilestones).toEqual([])
    expect(p.floor).toBe(0)
  })
})

describe('computeProgress — séries', () => {
  it('bonus à 3, 7, 30 et 60 jours (puis tous les 30 jours)', () => {
    const p = progress(onDays(range(0, 89)), 89)
    const bonuses = p.timeline.flatMap((t, i) => (t.bonus > 0 ? [[i + 1, t.bonus]] : []))
    expect(bonuses).toEqual([
      [3, 10],
      [7, 30],
      [30, 100],
      [60, 100],
      [90, 100],
    ])
    expect(p.streak).toBe(90)
    expect(p.points).toBe(90 * 5 + 10 + 30 + 100 + 100 + 100)
  })

  it('une série cassée retombe à 0 sans pénalité', () => {
    const p = progress(onDays([0, 1, 3]), 3)
    expect(p.timeline.map((t) => t.streak)).toEqual([1, 2, 0, 1])
    expect(p.timeline.map((t) => t.points)).toEqual([5, 10, 10, 15])
    expect(p.timeline.every((t) => t.decay === 0)).toBe(true)
  })

  it('aujourd’hui sans validation ne casse pas la série', () => {
    const p = progress(onDays(range(0, 4)), 5)
    expect(p.streak).toBe(5)
    expect(p.daysIdle).toBe(0)
    expect(p.points).toBe(25 + 10)
    expect(p.timeline.at(-1)).toMatchObject({ day: day(5), gained: 0, decay: 0, streak: 5 })
  })
})

describe('computeProgress — rétroactivité', () => {
  it('une validation tardive est rattachée à son jour et réécrit le passé', () => {
    const before = progress(onDays([0, 1, 3, 4]), 5)
    expect(before.timeline.map((t) => t.streak)).toEqual([1, 2, 0, 1, 2, 2])
    expect(before.points).toBe(20)

    // Le parent valide le jour 5 un défi déclaré le jour 2.
    const after = progress(onDays([0, 1, 3, 4, 2]), 5)
    expect(after.timeline.map((t) => t.streak)).toEqual([1, 2, 3, 4, 5, 5])
    expect(after.timeline[2]).toMatchObject({ day: day(2), gained: 5, bonus: 10 })
    expect(after.points).toBe(25 + 10)
  })

  it('une validation tardive annule une décroissance passée', () => {
    const before = progress([...on(0, 10, 2), ...on(6)], 6)
    expect(before.timeline.map((t) => t.decay)).toEqual([0, 0, 0, 10, 10, 10, 0])
    const after = progress([...on(0, 10, 2), ...on(3), ...on(6)], 6)
    expect(after.timeline.every((t) => t.decay === 0)).toBe(true)
    expect(after.points).toBe(90)
  })
})

describe('diffProgress', () => {
  it('détecte gain, rank_up et milestone', () => {
    const before = progress(on(0, 196, 1), 1, [100]) // 980 points = 98 cercles
    const after = progress([...on(0, 196, 1), ...on(1, 4, 1)], 1, [100]) // 1000 points = 100 cercles
    expect(diffProgress(before, after)).toEqual([
      { type: 'gain', delta: 2, pointsDelta: 20 },
      { type: 'rank_up', rank: expect.objectContaining({ index: 1, name: 'Explorateur' }) },
      { type: 'milestone', circle: 100 },
    ])
  })

  it('détecte un bonus de série', () => {
    const before = progress(onDays([0, 1]), 2) // 10 points
    const after = progress(onDays([0, 1, 2]), 2) // 25 points
    expect(diffProgress(before, after)).toEqual([
      { type: 'gain', delta: 1, pointsDelta: 15 },
      { type: 'streak_bonus', day: day(2), streak: 3, bonus: 10 },
    ])
  })

  it('signale un gain de points même sans nouveau cercle complet', () => {
    const before = progress(on(0, 2, 1), 0) // 10 points
    const after = progress(on(0, 3, 1), 0) // 15 points
    expect(diffProgress(before, after)).toEqual([{ type: 'gain', delta: 0, pointsDelta: 5 }])
  })

  it('émet un rank_up par rang franchi', () => {
    const before = progress([], 0)
    const after = progress(on(0, 175, 3), 0) // 2100 points = 210 cercles
    const ranks = diffProgress(before, after).filter((e) => e.type === 'rank_up')
    expect(ranks.map((e) => e.type === 'rank_up' && e.rank.name)).toEqual(['Explorateur', 'Aventurier'])
  })

  it('aucun événement sans changement', () => {
    const p = progress(onDays([0, 1, 2]), 2)
    expect(diffProgress(p, p)).toEqual([])
  })
})

describe('simulation sur un an', () => {
  it('4 défis moyens par jour, 6 jours sur 7 : 1000 atteint en fin d’année, jamais au-delà', () => {
    const p = simulateYear(4, 2, 6)
    expect(p.timeline).toHaveLength(365)
    expect(p.timeline.every((t) => t.level <= MAX_CIRCLE)).toBe(true)
    // Pas de Légende Fou avant la fin d'année.
    expect(p.timeline[299]?.level).toBeLessThan(MAX_CIRCLE)
    const reachedDay = p.timeline.findIndex((t) => t.level >= MAX_CIRCLE) + 1
    if (reachedDay > 0) {
      expect(reachedDay).toBeGreaterThanOrEqual(320)
      expect(reachedDay).toBeLessThanOrEqual(365)
    } else {
      expect(p.level).toBeGreaterThanOrEqual(950)
    }
  })

  it('2 défis faciles par jour, 5 jours sur 7 : progression modeste', () => {
    const p = simulateYear(2, 1, 5)
    expect(p.timeline.every((t) => t.decay === 0)).toBe(true) // le week-end reste dans la grâce
    expect(p.level).toBeGreaterThan(250)
    expect(p.level).toBeLessThan(400)
  })
})

describe('computeProgress — coups de pouce des parents', () => {
  const withBonuses = (
    completions: ValidatedCompletion[],
    todayIndex: number,
    bonuses: { day: number; points: number }[],
    milestoneCircles: number[] = [],
  ) =>
    computeProgress({
      settings: DEFAULT_SETTINGS,
      completions,
      milestoneCircles,
      today: day(todayIndex),
      bonuses: bonuses.map((b) => ({ day: day(b.day), points: b.points })),
    })

  it('sans bonus (liste vide ou absente) : résultat identique', () => {
    const completions = [...on(0, 10, 3), ...on(5)]
    expect(withBonuses(completions, 9, [])).toEqual(progress(completions, 9))
  })

  it('un bonus seul suffit à monter de niveau, sans démarrer de série', () => {
    const p = withBonuses([], 0, [{ day: 0, points: 50 }])
    expect(p).toMatchObject({ level: 5, points: 50, streak: 0, maxReached: 5 })
    expect(p.timeline).toEqual([
      { day: D0, level: 5, points: 50, gained: 0, bonus: 0, gifted: 50, decay: 0, streak: 0 },
    ])
  })

  it('les points s’ajoutent le jour indiqué, sans toucher à la série ni à ses bonus', () => {
    const p = withBonuses(onDays([0, 1]), 1, [{ day: 1, points: 50 }])
    expect(p.timeline.map((t) => t.points)).toEqual([5, 60])
    expect(p.streak).toBe(2)
    expect(p.timeline.every((t) => t.bonus === 0)).toBe(true)
  })

  it('plusieurs bonus le même jour se cumulent ; bonus futurs et non positifs ignorés', () => {
    const p = withBonuses([], 1, [
      { day: 0, points: 10 },
      { day: 0, points: 20 },
      { day: 1, points: 0 },
      { day: 1, points: -30 },
      { day: 2, points: 100 },
    ])
    expect(p.timeline.map((t) => t.gifted)).toEqual([30, 0])
    expect(p.points).toBe(30)
  })

  it('pendant une décroissance : le bonus s’ajoute mais l’inactivité continue', () => {
    const p = withBonuses(on(0, 10, 3), 6, [{ day: 4, points: 50 }]) // 120 points le jour 0
    expect(p.timeline.map((t) => t.points)).toEqual([120, 120, 120, 110, 150, 140, 140])
    expect(p.timeline.map((t) => t.decay)).toEqual([0, 0, 0, 10, 10, 10, 0])
    expect(p.daysIdle).toBe(5)
    expect(p.streak).toBe(0)
    expect(p.maxReached).toBe(15)
  })

  it('un jour avec seulement un bonus compte comme un jour inactif', () => {
    const p = withBonuses(on(0, 10, 3), 4, [
      { day: 1, points: 10 },
      { day: 2, points: 10 },
      { day: 3, points: 10 },
    ])
    // Jours 1 et 2 dans la grâce, décroissance dès le jour 3 malgré les bonus.
    expect(p.timeline.map((t) => t.points)).toEqual([120, 130, 140, 140, 140])
    expect(p.timeline.map((t) => t.decay)).toEqual([0, 0, 0, 10, 0])
    expect(p.daysIdle).toBe(3)
  })

  it('un bonus qui franchit un palier relève le plancher et le record', () => {
    // 45 points de défis + 460 points offerts = 505 points = 50 cercles, palier à 50.
    const p = withBonuses(on(0, 9, 1), 31, [{ day: 0, points: 460 }], [50, 100])
    expect(p.maxReached).toBe(50)
    expect(p.floor).toBe(50)
    expect(p.unlockedMilestones).toEqual([50])
    expect(p.points).toBe(500) // la décroissance s'arrête au plancher
  })

  it('plafonne à 1000 cercles', () => {
    const p = withBonuses(on(0, 1, 1), 0, [{ day: 0, points: 20_000 }])
    expect(p.points).toBe(10_000)
    expect(p.level).toBe(MAX_CIRCLE)
  })

  it('diffProgress : un bonus qui franchit un rang et un palier', () => {
    const completions = on(0, 196, 1) // 980 points = 98 cercles
    const before = withBonuses(completions, 1, [], [100])
    const after = withBonuses(completions, 1, [{ day: 1, points: 50 }], [100])
    expect(after.level).toBe(103)
    expect(diffProgress(before, after)).toEqual([
      { type: 'gain', delta: 5, pointsDelta: 50 },
      { type: 'bonus', points: 50 },
      { type: 'rank_up', rank: expect.objectContaining({ index: 1, name: 'Explorateur' }) },
      { type: 'milestone', circle: 100 },
    ])
  })

  it('diffProgress : pas d’événement bonus quand un bonus est annulé', () => {
    const before = withBonuses(onDays([0]), 0, [{ day: 0, points: 50 }])
    const after = withBonuses(onDays([0]), 0, [])
    expect(diffProgress(before, after)).toEqual([])
  })
})
