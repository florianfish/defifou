import { describe, expect, it } from 'vitest'
import { computeProgress } from './circles'
import { addDays } from './days'
import {
  buildProgressInput,
  type CompletionRow,
  type RewardRow,
  recentTimeline,
  rewardViews,
  summarizeProgress,
  TIMELINE_DAYS,
  toValidatedCompletions,
} from './progress-input'
import { DEFAULT_SETTINGS } from './settings'

const D0 = '2026-01-01'
const day = (n: number) => addDays(D0, n)
const validated = (n: number, difficulty: number | null = 2): CompletionRow => ({
  day: day(n),
  status: 'validated',
  difficulty,
})

describe('toValidatedCompletions', () => {
  it('ne garde que les completions validées avec une difficulté valide', () => {
    const rows: CompletionRow[] = [
      validated(0, 1),
      { day: day(0), status: 'pending', difficulty: 2 },
      { day: day(0), status: 'refused', difficulty: 3 },
      validated(1, null),
      validated(1, 7),
      validated(2, 3),
    ]
    expect(toValidatedCompletions(rows)).toEqual([
      { day: day(0), difficulty: 1 },
      { day: day(2), difficulty: 3 },
    ])
  })
})

describe('buildProgressInput', () => {
  it('transmet les cercles des récompenses comme paliers', () => {
    const input = buildProgressInput({
      settings: DEFAULT_SETTINGS,
      completions: [validated(0)],
      rewards: [{ circle: 50 }, { circle: 100 }],
      today: day(3),
    })
    expect(input.milestoneCircles).toEqual([50, 100])
    expect(input.completions).toHaveLength(1)
    expect(input.today).toBe(day(3))
  })
})

describe('rewardViews', () => {
  const rewards: RewardRow[] = [
    { id: 'c', circle: 100, label: 'Cinéma', deliveredAt: null },
    { id: 'a', circle: 5, label: 'Dessert', deliveredAt: new Date(1_000) },
    { id: 'b', circle: 10, label: 'Parc', deliveredAt: null },
  ]

  it('trie par cercle et déduit le statut', () => {
    const views = rewardViews(rewards, [5, 10])
    expect(views.map((v) => [v.id, v.status, v.deliveredAt])).toEqual([
      ['a', 'delivered', 1_000],
      ['b', 'unlocked', null],
      ['c', 'locked', null],
    ])
  })

  it('une récompense remise reste remise même si le palier est verrouillé', () => {
    expect(rewardViews([rewards[1] as RewardRow], [])[0]?.status).toBe('delivered')
  })
})

describe('recentTimeline', () => {
  it('complète au cercle 0 avant le premier défi et couvre exactement la fenêtre', () => {
    const today = day(10)
    const progress = computeProgress({
      settings: DEFAULT_SETTINGS,
      completions: [{ day: day(9), difficulty: 3 }],
      milestoneCircles: [],
      today,
    })
    const timeline = recentTimeline(progress, today)
    expect(timeline).toHaveLength(TIMELINE_DAYS)
    expect(timeline[0]?.day).toBe(addDays(today, -(TIMELINE_DAYS - 1)))
    expect(timeline.at(-1)?.day).toBe(today)
    expect(timeline.at(-3)?.level).toBe(0)
    expect(timeline.at(-2)?.level).toBe(1)
  })
})

describe('summarizeProgress', () => {
  it('est cohérent avec computeProgress, débloque le palier et montre la décroissance', () => {
    // 30 jours à 2 défis moyens, puis 6 jours sans rien, puis un défi aujourd'hui.
    const rows: CompletionRow[] = []
    for (let i = 0; i < 30; i++) rows.push(validated(i), validated(i))
    rows.push({ day: day(31), status: 'pending', difficulty: 2 })
    rows.push(validated(36, 1), validated(36, 3))
    const rewards: RewardRow[] = [
      { id: 'r1', circle: 20, label: 'Dessert', deliveredAt: null },
      { id: 'r2', circle: 500, label: 'Parc', deliveredAt: null },
    ]
    const today = day(36)

    const summary = summarizeProgress({ settingsOverrides: {}, completions: rows, rewards, today })
    const expected = computeProgress({
      settings: DEFAULT_SETTINGS,
      completions: toValidatedCompletions(rows),
      milestoneCircles: [20, 500],
      today,
    })

    expect(summary.level).toBe(expected.level)
    expect(summary.points).toBe(expected.points)
    expect(summary.maxReached).toBe(expected.maxReached)
    expect(summary.floor).toBe(20)
    expect(summary.rewards.map((r) => r.status)).toEqual(['unlocked', 'locked'])
    expect(summary.timeline.some((t) => t.decay > 0)).toBe(true)
    // Aujourd'hui : facile (10 min) + difficile (20 min).
    expect(summary.screenMinutesToday).toBe(30)
    expect(summary.validatedCount).toBe(62)
    expect(summary.rank.key).toBe('crazy_apprentice')
    expect(summary.nextRank?.key).toBe('explorer')
    expect(summary.circlesToNextRank).toBe(100 - summary.level)
  })

  it('applique les surcharges du foyer (plafond de temps d’écran)', () => {
    const rows = [validated(0, 3), validated(0, 3), validated(0, 3), validated(0, 3)]
    const summary = summarizeProgress({
      settingsOverrides: { screenDailyCap: 45 },
      completions: rows,
      rewards: [],
      today: day(0),
    })
    expect(summary.screenMinutesToday).toBe(45)
  })

  it('renvoie un état vide sans défi validé', () => {
    const summary = summarizeProgress({
      settingsOverrides: null,
      completions: [],
      rewards: [],
      today: day(0),
    })
    expect(summary).toMatchObject({
      level: 0,
      points: 0,
      streak: 0,
      validatedCount: 0,
      screenMinutesToday: 0,
    })
    expect(summary.timeline.every((t) => t.level === 0)).toBe(true)
  })

  it('compte les coups de pouce des parents dans le niveau, pas dans le temps d’écran', () => {
    const rows = [validated(0, 1), validated(1, 1)]
    const without = summarizeProgress({
      settingsOverrides: null,
      completions: rows,
      rewards: [],
      today: day(1),
    })
    const withBonus = summarizeProgress({
      settingsOverrides: null,
      completions: rows,
      rewards: [{ id: 'r1', circle: 5, label: 'Glace', deliveredAt: null }],
      today: day(1),
      bonuses: [{ day: day(1), points: 50 }],
    })
    expect(without.level).toBe(1)
    expect(withBonus.level).toBe(without.level + 5)
    expect(withBonus.streak).toBe(without.streak)
    expect(withBonus.screenMinutesToday).toBe(without.screenMinutesToday)
    expect(withBonus.validatedCount).toBe(2)
    expect(withBonus.rewards[0]?.status).toBe('unlocked')
  })

  it('au rang maximal, il ne reste aucun cercle', () => {
    const rows: CompletionRow[] = []
    for (let i = 0; i < 1000; i++) rows.push(validated(0, 3))
    const summary = summarizeProgress({
      settingsOverrides: null,
      completions: rows,
      rewards: [],
      today: day(0),
    })
    expect(summary.level).toBe(1000)
    expect(summary.nextRank).toBeNull()
    expect(summary.circlesToNextRank).toBe(0)
  })
})
