import { addDays } from './days'
import { MAX_CIRCLE } from './settings'

/**
 * Coups de pouce des parents : des cercles offerts à la main. Le niveau n'étant jamais stocké,
 * le parent n'écrit pas un niveau mais un bonus en **points**, compté par le moteur
 * (`computeProgress`) le jour où il a été donné.
 */

/** Cercles offerts en une fois : de 1 à 100. */
export const BONUS_CIRCLES_MIN = 1
export const BONUS_CIRCLES_MAX = 100
/** Motif facultatif, court. */
export const BONUS_REASON_MAX = 80
/** Choix rapides proposés au parent. */
export const BONUS_QUICK_CHOICES = [1, 5, 10] as const

/** Points correspondant à `circles` cercles. */
export function bonusPoints(circles: number, pointsPerCircle: number): number {
  return circles * Math.max(1, pointsPerCircle)
}

/** Cercles d'un bonus stocké en points (arrondi, au moins 1). */
export function bonusCircles(points: number, pointsPerCircle: number): number {
  return Math.max(1, Math.round(points / Math.max(1, pointsPerCircle)))
}

/**
 * Niveau après un bonus donné aujourd'hui : le bonus s'ajoute aux points du jour, et le niveau
 * reste plafonné à `MAX_CIRCLE`.
 */
export function levelAfterBonus(points: number, circles: number, pointsPerCircle: number): number {
  const ppc = Math.max(1, pointsPerCircle)
  return Math.min(MAX_CIRCLE, Math.floor((points + bonusPoints(circles, ppc)) / ppc))
}

/** Bonus à montrer à l'enfant : ceux d'aujourd'hui et d'hier, du plus récent au plus ancien. */
export function recentGifts<T extends { day: string; createdAt: number }>(
  bonuses: readonly T[],
  today: string,
): T[] {
  const yesterday = addDays(today, -1)
  return bonuses.filter((b) => b.day >= yesterday && b.day <= today).sort((a, b) => b.createdAt - a.createdAt)
}
