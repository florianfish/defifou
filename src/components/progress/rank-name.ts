import { m } from '#/paraglide/messages'

/** Nom traduit d'un rang, à partir de sa clé (`core/ranks`). */
const RANK_MESSAGES: Record<string, () => string> = {
  crazy_apprentice: m.rank_crazy_apprentice,
  explorer: m.rank_explorer,
  adventurer: m.rank_adventurer,
  resourceful: m.rank_resourceful,
  acrobat: m.rank_acrobat,
  champion: m.rank_champion,
  challenge_ace: m.rank_challenge_ace,
  hero: m.rank_hero,
  superhero: m.rank_superhero,
  crazy_master: m.rank_crazy_master,
  crazy_legend: m.rank_crazy_legend,
}

export function rankName(key: string): string {
  return RANK_MESSAGES[key]?.() ?? key
}

/** Badges dans public/illustrations/ranks, indexés par `rank.index`. */
const RANK_BADGES = [
  '00-apprenti',
  '01-explorateur',
  '02-aventurier',
  '03-debrouillard',
  '04-acrobate',
  '05-champion',
  '06-as-du-defi',
  '07-heros',
  '08-super-heros',
  '09-maitre-fou',
  '10-legende-fou',
] as const

export function rankBadgeSrc(index: number): string {
  const file = RANK_BADGES[Math.min(RANK_BADGES.length - 1, Math.max(0, Math.floor(index)))]
  return `/illustrations/ranks/${file}.svg`
}

/** Rang minimal attendu par les composants (compatible avec `Rank` et `RankView`). */
export interface RankLike {
  index: number
  key: string
}
