/**
 * Calibrage d'un foyer (PRD §4). Valeurs par défaut réglables par foyer :
 * `household.settings` ne stocke que les surcharges, fusionnées via `resolveSettings`.
 */
export type Difficulty = 1 | 2 | 3

export interface HouseholdSettings {
  /** Cercles gagnés par défi validé, selon la difficulté. */
  gains: Record<Difficulty, number>
  /** Bonus de série : jours consécutifs → cercles. `streakRepeatEvery` répète le dernier palier. */
  streakBonuses: { days: number; bonus: number }[]
  streakRepeatEvery: number
  /** Jours sans défi validé sans aucune perte. */
  graceDays: number
  /** Cercles perdus par jour au-delà de la grâce. */
  decayPerDay: number
  /** Minutes d'écran gagnées par défi validé, selon la difficulté. */
  screenMinutes: Record<Difficulty, number>
  /** Plafond journalier de temps d'écran (minutes). */
  screenDailyCap: number
  /** Limite souple de défis actifs par enfant. */
  softActiveLimit: number
}

export const MAX_CIRCLE = 1000

export const DEFAULT_SETTINGS: HouseholdSettings = {
  gains: { 1: 1, 2: 2, 3: 3 },
  streakBonuses: [
    { days: 3, bonus: 2 },
    { days: 7, bonus: 5 },
    { days: 30, bonus: 15 },
  ],
  streakRepeatEvery: 30,
  graceDays: 2,
  decayPerDay: 1,
  screenMinutes: { 1: 10, 2: 15, 3: 20 },
  screenDailyCap: 60,
  softActiveLimit: 5,
}

export function resolveSettings(overrides: Partial<HouseholdSettings> | null | undefined): HouseholdSettings {
  return { ...DEFAULT_SETTINGS, ...(overrides ?? {}) }
}
