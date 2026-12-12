/**
 * Calibrage d'un foyer (PRD §4). Valeurs par défaut réglables par foyer :
 * `household.settings` ne stocke que les surcharges, fusionnées via `resolveSettings`.
 *
 * Unités : le moteur calcule en **points** internes, l'enfant ne voit que des **cercles**.
 * Un cercle vaut `pointsPerCircle` points. Les gains, bonus et la décroissance sont en points ;
 * les paliers (`milestoneCircles`), les rangs et `MAX_CIRCLE` sont en cercles.
 */
export type Difficulty = 1 | 2 | 3

export interface HouseholdSettings {
  /** Nombre de points internes dans un cercle. */
  pointsPerCircle: number
  /** Points gagnés par défi validé, selon la difficulté. */
  gains: Record<Difficulty, number>
  /** Bonus de série : jours consécutifs → points. `streakRepeatEvery` (en jours) répète le dernier palier. */
  streakBonuses: { days: number; bonus: number }[]
  streakRepeatEvery: number
  /** Jours sans défi validé sans aucune perte. */
  graceDays: number
  /** Points perdus par jour au-delà de la grâce. */
  decayPerDay: number
  /** Minutes d'écran gagnées par défi validé, selon la difficulté. */
  screenMinutes: Record<Difficulty, number>
  /** Plafond journalier de temps d'écran (minutes). */
  screenDailyCap: number
  /** Limite souple de défis actifs par enfant. */
  softActiveLimit: number
}

/** Niveau maximal, en cercles. */
export const MAX_CIRCLE = 1000

export const DEFAULT_SETTINGS: HouseholdSettings = {
  pointsPerCircle: 10,
  // Points : facile 0,5 cercle, moyen 0,8, difficile 1,2.
  gains: { 1: 5, 2: 8, 3: 12 },
  // Points : 1, 3 puis 10 cercles.
  streakBonuses: [
    { days: 3, bonus: 10 },
    { days: 7, bonus: 30 },
    { days: 30, bonus: 100 },
  ],
  streakRepeatEvery: 30,
  graceDays: 2,
  // Points : 1 cercle par jour.
  decayPerDay: 10,
  screenMinutes: { 1: 10, 2: 15, 3: 20 },
  screenDailyCap: 60,
  softActiveLimit: 5,
}

export function resolveSettings(overrides: Partial<HouseholdSettings> | null | undefined): HouseholdSettings {
  return { ...DEFAULT_SETTINGS, ...(overrides ?? {}) }
}
