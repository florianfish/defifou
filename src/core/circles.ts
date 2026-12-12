import { eachDay } from './days'
import { progressToNextRank, type Rank, rankFor } from './ranks'
import { type Difficulty, type HouseholdSettings, MAX_CIRCLE } from './settings'

/**
 * Moteur de cercles (PRD §4.3 à §4.6). Le niveau n'est jamais stocké : il est recalculé
 * à partir de l'historique des défis validés, jour par jour, dans le fuseau du foyer.
 */

export interface ValidatedCompletion {
  /** Jour de la déclaration (pas de la validation), `YYYY-MM-DD`. */
  day: string
  difficulty: Difficulty
}

export interface ProgressInput {
  settings: HouseholdSettings
  /** Uniquement les completions validées. */
  completions: ValidatedCompletion[]
  /** Cercles auxquels le parent a associé une récompense (paliers). */
  milestoneCircles: number[]
  /** Jour local du foyer, `YYYY-MM-DD`. */
  today: string
}

export interface TimelineEntry {
  day: string
  /** Niveau en fin de journée (après bornage). */
  level: number
  /** Cercles gagnés par les défis validés ce jour-là. */
  gained: number
  /** Bonus de série gagné ce jour-là. */
  bonus: number
  /** Cercles réellement perdus ce jour-là (après plancher). */
  decay: number
  /** Série en fin de journée. */
  streak: number
}

export interface Progress {
  level: number
  rank: Rank
  progressToNextRank: number
  /** Série en cours (jours consécutifs avec au moins un défi validé). */
  streak: number
  maxReached: number
  /** Plancher courant : plus grand palier atteint (0 sinon). */
  floor: number
  /** Paliers atteints, triés par ordre croissant. */
  unlockedMilestones: number[]
  /** Une entrée par jour, du premier jour validé à aujourd'hui. */
  timeline: TimelineEntry[]
  /** Jours consécutifs sans défi validé (aujourd'hui exclu tant qu'il n'est pas fini). */
  daysIdle: number
}

/** Bonus de série gagné le jour où la série atteint `streak` jours. */
export function streakBonusFor(streak: number, settings: HouseholdSettings): number {
  let bonus = 0
  for (const tier of settings.streakBonuses) {
    if (tier.days === streak) bonus += tier.bonus
  }
  // Au-delà du dernier palier, on répète son bonus tous les `streakRepeatEvery` jours.
  const last = settings.streakBonuses.reduce<{ days: number; bonus: number } | null>(
    (acc, tier) => (acc === null || tier.days > acc.days ? tier : acc),
    null,
  )
  const every = settings.streakRepeatEvery
  if (last && every > 0 && streak > last.days && (streak - last.days) % every === 0) {
    bonus += last.bonus
  }
  return bonus
}

function floorFor(maxReached: number, milestones: number[]): number {
  let floor = 0
  for (const m of milestones) {
    if (m <= maxReached && m > floor) floor = m
  }
  return floor
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function computeProgress(input: ProgressInput): Progress {
  const { settings, milestoneCircles, today } = input

  // Gains par jour ; les completions postérieures à aujourd'hui sont ignorées.
  const gainsByDay = new Map<string, number>()
  for (const c of input.completions) {
    if (c.day > today) continue
    gainsByDay.set(c.day, (gainsByDay.get(c.day) ?? 0) + settings.gains[c.difficulty])
  }

  let level = 0
  let streak = 0
  let idle = 0
  let maxReached = 0
  let floor = 0
  const timeline: TimelineEntry[] = []

  const firstDay = [...gainsByDay.keys()].sort()[0]
  if (firstDay !== undefined) {
    for (const day of eachDay(firstDay, today)) {
      const before = level
      const gained = gainsByDay.get(day) ?? 0
      let bonus = 0
      let decaying = false

      if (gainsByDay.has(day)) {
        streak++
        bonus = streakBonusFor(streak, settings)
        level += gained + bonus
        idle = 0
      } else if (day < today) {
        // Aujourd'hui n'est pas fini : on ne casse pas la série et on ne pénalise pas.
        streak = 0
        idle++
        if (idle > settings.graceDays) {
          level -= settings.decayPerDay
          decaying = true
        }
      }

      maxReached = Math.min(MAX_CIRCLE, Math.max(maxReached, level))
      floor = floorFor(maxReached, milestoneCircles)
      level = clamp(level, floor, MAX_CIRCLE)

      timeline.push({
        day,
        level,
        gained,
        bonus,
        decay: decaying ? before - level : 0,
        streak,
      })
    }
  }

  return {
    level,
    rank: rankFor(level),
    progressToNextRank: progressToNextRank(level),
    streak,
    maxReached,
    floor,
    unlockedMilestones: [...new Set(milestoneCircles)].filter((m) => m <= maxReached).sort((a, b) => a - b),
    timeline,
    daysIdle: idle,
  }
}

export type ProgressEvent =
  | { type: 'gain'; delta: number }
  | { type: 'streak_bonus'; day: string; streak: number; bonus: number }
  | { type: 'rank_up'; rank: Rank }
  | { type: 'milestone'; circle: number }

/**
 * Événements à célébrer entre deux états.
 *
 * Usage : l'appelant calcule `before` avec les validations antérieures à `lastCelebratedAt`
 * (même `today`, mêmes paliers), et `after` avec toutes les validations. Les événements
 * retournés sont ceux à montrer à l'enfant, puis l'appelant met à jour `lastCelebratedAt`.
 *
 * - `gain` : hausse nette du niveau (absent si le niveau n'a pas monté) ;
 * - `streak_bonus` : bonus de série présents dans `after` mais pas dans `before`, jour par jour ;
 * - `rank_up` : un événement par rang franchi vers le haut, dans l'ordre ;
 * - `milestone` : paliers nouvellement débloqués, dans l'ordre croissant.
 */
export function diffProgress(before: Progress, after: Progress): ProgressEvent[] {
  const events: ProgressEvent[] = []

  const delta = after.level - before.level
  if (delta > 0) events.push({ type: 'gain', delta })

  const bonusBefore = new Map(before.timeline.map((t) => [t.day, t.bonus]))
  for (const t of after.timeline) {
    if (t.bonus > 0 && (bonusBefore.get(t.day) ?? 0) === 0) {
      events.push({ type: 'streak_bonus', day: t.day, streak: t.streak, bonus: t.bonus })
    }
  }

  for (let i = before.rank.index + 1; i <= after.rank.index; i++) {
    events.push({ type: 'rank_up', rank: rankFor(i * 100) })
  }

  const unlockedBefore = new Set(before.unlockedMilestones)
  for (const circle of after.unlockedMilestones) {
    if (!unlockedBefore.has(circle)) events.push({ type: 'milestone', circle })
  }

  return events
}
