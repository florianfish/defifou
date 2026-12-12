/**
 * Bibliothèque de défis types (PRD §4.2) : catalogue classé par thème, ajouté en un tap par le parent.
 * Code pur : aucune dépendance au framework ni à la base de données.
 */
import type { Difficulty } from '#/core/settings'
import data from './challenges.fr.json'

export type LibraryTheme =
  | 'matin'
  | 'soir'
  | 'chambre'
  | 'ecole'
  | 'hygiene'
  | 'famille'
  | 'autonomie'
  | 'emotions'

/** Récurrences proposées par la bibliothèque (pas de défi ponctuel). */
export type LibraryRecurrence = 'daily' | 'weekdays' | 'weekly'

export interface LibraryChallenge {
  /** Identifiant stable, en snake_case. */
  key: string
  theme: LibraryTheme
  /** Action concrète à la 1re personne, ≤ 60 caractères. */
  title: string
  emoji: string
  difficulty: Difficulty
  recurrence: LibraryRecurrence
  /** Bitmask des jours (lun = 1 … dim = 64), uniquement pour `weekdays`. */
  daysMask: number | null
  /** Nombre de fois par semaine, uniquement pour `weekly`. */
  timesPerWeek: number | null
  /** Durée de minuteur suggérée, en minutes. */
  timerMinutes: number | null
  /** Conseil court pour le parent, ≤ 120 caractères. */
  tip: string
}

export const THEMES: readonly { id: LibraryTheme; label: string; emoji: string }[] = [
  { id: 'matin', label: 'Matin', emoji: '🌅' },
  { id: 'soir', label: 'Soir', emoji: '🌙' },
  { id: 'chambre', label: 'Chambre', emoji: '🛏️' },
  { id: 'ecole', label: 'École', emoji: '🎒' },
  { id: 'hygiene', label: 'Hygiène', emoji: '🪥' },
  { id: 'famille', label: 'Famille', emoji: '🏠' },
  { id: 'autonomie', label: 'Autonomie', emoji: '🦸' },
  { id: 'emotions', label: 'Émotions', emoji: '💛' },
]

export const LIBRARY: readonly LibraryChallenge[] = data as LibraryChallenge[]

/** Défis regroupés par thème, dans l'ordre de `THEMES`. */
export function byTheme(): Record<LibraryTheme, LibraryChallenge[]> {
  const groups = Object.fromEntries(THEMES.map((t) => [t.id, [] as LibraryChallenge[]])) as Record<
    LibraryTheme,
    LibraryChallenge[]
  >
  for (const challenge of LIBRARY) groups[challenge.theme].push(challenge)
  return groups
}

export function findByKey(key: string): LibraryChallenge | undefined {
  return LIBRARY.find((c) => c.key === key)
}
