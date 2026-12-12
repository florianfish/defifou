import { MAX_CIRCLE } from './settings'

/** Rang nommé (PRD §4.3) : un tous les 100 cercles, « Légende Fou » à 1000. */
export interface Rank {
  index: number
  /** Clé stable en anglais (snake_case) pour l'i18n. */
  key: string
  /** Nom affiché en français (provisoire, sera remplacé par l'i18n). */
  name: string
  min: number
  max: number
}

const RANK_STEP = 100

const RANK_NAMES: { key: string; name: string }[] = [
  { key: 'crazy_apprentice', name: 'Apprenti Fou' },
  { key: 'explorer', name: 'Explorateur' },
  { key: 'adventurer', name: 'Aventurier' },
  { key: 'resourceful', name: 'Débrouillard' },
  { key: 'acrobat', name: 'Acrobate' },
  { key: 'champion', name: 'Champion' },
  { key: 'challenge_ace', name: 'As du Défi' },
  { key: 'hero', name: 'Héros' },
  { key: 'superhero', name: 'Super-Héros' },
  { key: 'crazy_master', name: 'Maître Fou' },
  { key: 'crazy_legend', name: 'Légende Fou' },
]

/** Liste complète des rangs, du plus bas au plus haut. */
export const RANKS: readonly Rank[] = RANK_NAMES.map(({ key, name }, index) => {
  const min = index * RANK_STEP
  const max = index === RANK_NAMES.length - 1 ? MAX_CIRCLE : min + RANK_STEP - 1
  return { index, key, name, min, max }
})

function clampLevel(level: number): number {
  return Math.min(MAX_CIRCLE, Math.max(0, Math.floor(level)))
}

/** Rang correspondant à un niveau (borné à 0..1000). */
export function rankFor(level: number): Rank {
  const index = Math.min(RANKS.length - 1, Math.floor(clampLevel(level) / RANK_STEP))
  return RANKS[index] as Rank
}

/** Progression vers le rang suivant, entre 0 et 1 (1 au cercle 1000). */
export function progressToNextRank(level: number): number {
  const clamped = clampLevel(level)
  if (clamped >= MAX_CIRCLE) return 1
  const rank = rankFor(clamped)
  return (clamped - rank.min) / RANK_STEP
}
