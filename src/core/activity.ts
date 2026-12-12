/**
 * Fil des dernières activités d'un enfant, vu par le parent : défis déclarés (et leur issue),
 * coups de pouce et sessions de temps d'écran, du plus récent au plus ancien.
 *
 * Les instants sont des timestamps en millisecondes.
 */

export type CompletionStatus = 'pending' | 'validated' | 'refused'

export interface CompletionActivity {
  kind: 'completion'
  id: string
  /** Instant de référence : la validation (ou le refus) si elle a eu lieu, sinon la déclaration. */
  at: number
  day: string
  title: string
  emoji: string
  improvised: boolean
  status: CompletionStatus
  /** Points gagnés (défi validé uniquement), sinon `null`. */
  points: number | null
}

export interface BonusActivity {
  kind: 'bonus'
  id: string
  at: number
  day: string
  points: number
  reason: string | null
  parentName: string | null
}

export interface ScreenActivity {
  kind: 'screen'
  id: string
  at: number
  day: string
  minutes: number
  running: boolean
}

export type Activity = CompletionActivity | BonusActivity | ScreenActivity

export interface ActivityDay {
  day: string
  items: Activity[]
}

/** Fusionne les activités, garde les `limit` plus récentes (tri stable par instant décroissant). */
export function buildActivityFeed(sources: Activity[][], limit: number): Activity[] {
  return sources
    .flat()
    .sort((a, b) => b.at - a.at)
    .slice(0, Math.max(0, limit))
}

/** Regroupe un fil déjà trié par jour, dans l'ordre d'apparition. */
export function groupActivityByDay(feed: Activity[]): ActivityDay[] {
  const groups: ActivityDay[] = []
  for (const item of feed) {
    const last = groups.at(-1)
    if (last && last.day === item.day) last.items.push(item)
    else groups.push({ day: item.day, items: [item] })
  }
  return groups
}
