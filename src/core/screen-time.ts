import type { Difficulty, HouseholdSettings } from './settings'

/**
 * Temps d'écran gagné sur une journée (PRD §4.6) : somme des minutes par difficulté
 * des défis validés ce jour-là, plafonnée par `screenDailyCap`. Non cumulable d'un jour à l'autre.
 */
export function screenTimeForDay(validatedDifficulties: Difficulty[], settings: HouseholdSettings): number {
  const total = validatedDifficulties.reduce((sum, d) => sum + settings.screenMinutes[d], 0)
  return Math.min(total, settings.screenDailyCap)
}
