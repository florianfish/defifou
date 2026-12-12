import { addDays, diffDays, weekdayIndex, weekStart } from './days'

/**
 * Planification des défis (PRD §4.1) : quels défis sont dus un jour donné, avec leur statut.
 */

export type Recurrence = 'daily' | 'weekdays' | 'weekly' | 'once'
export type CompletionStatus = 'pending' | 'validated' | 'refused'
export type DayStatus = 'todo' | CompletionStatus

export interface ScheduledChallenge {
  id: string
  recurrence: Recurrence
  /** Jours de la semaine : lun = 1, mar = 2, mer = 4 … dim = 64. */
  daysMask?: number | null
  /** Objectif hebdomadaire (récurrence `weekly`). */
  timesPerWeek?: number | null
  /** Date unique (récurrence `once`). */
  date?: string | null
  active: boolean
}

export interface ScheduleCompletion {
  /** `null` pour un défi improvisé, ignoré ici. */
  challengeId: string | null
  day: string
  status: CompletionStatus
}

export interface DayItem<C extends ScheduledChallenge = ScheduledChallenge> {
  challenge: C
  status: DayStatus
  /** Défis hebdomadaires : validés + en attente sur la semaine lun–dim. */
  weekCount?: number
  weekTarget?: number
}

/** Tous les jours. */
export const ALL_DAYS_MASK = 127
/** Lundi à vendredi. */
export const WEEKDAYS_MASK = 31

const STATUS_RANK: Record<CompletionStatus, number> = { refused: 0, pending: 1, validated: 2 }

/** Le masque contient-il ce jour de la semaine ? */
export function maskIncludes(mask: number, day: string): boolean {
  return (mask & (1 << weekdayIndex(day))) !== 0
}

/** Statut le plus « avancé » parmi plusieurs completions : validated > pending > refused. */
function bestStatus(statuses: CompletionStatus[]): DayStatus {
  let best: CompletionStatus | null = null
  for (const s of statuses) {
    if (best === null || STATUS_RANK[s] > STATUS_RANK[best]) best = s
  }
  return best ?? 'todo'
}

export function challengesForDay<C extends ScheduledChallenge>(
  challenges: C[],
  completions: ScheduleCompletion[],
  day: string,
): DayItem<C>[] {
  const monday = weekStart(day)
  const sunday = addDays(monday, 6)
  const items: DayItem<C>[] = []

  for (const challenge of challenges) {
    if (!challenge.active) continue
    const own = completions.filter((c) => c.challengeId === challenge.id)
    const today = own.filter((c) => c.day === day).map((c) => c.status)
    const status = bestStatus(today)

    switch (challenge.recurrence) {
      case 'daily':
        // Sans masque : tous les jours.
        if (maskIncludes(challenge.daysMask ?? ALL_DAYS_MASK, day)) items.push({ challenge, status })
        break
      case 'weekdays':
        // Sans masque : du lundi au vendredi.
        if (maskIncludes(challenge.daysMask ?? WEEKDAYS_MASK, day)) items.push({ challenge, status })
        break
      case 'once':
        if (challenge.date === day) items.push({ challenge, status })
        break
      case 'weekly': {
        const weekTarget = Math.max(1, challenge.timesPerWeek ?? 1)
        // Une seule occurrence comptée par jour (la plus avancée), hors refusées.
        const days = new Set(
          own.filter((c) => c.day >= monday && c.day <= sunday && c.status !== 'refused').map((c) => c.day),
        )
        const weekCount = days.size
        if (weekCount < weekTarget || today.length > 0) {
          items.push({ challenge, status, weekCount, weekTarget })
        }
        break
      }
    }
  }

  return items
}

/** Déclaration possible pour aujourd'hui et la veille uniquement (rattrapage J-1). */
export function canDeclare(day: string, today: string): boolean {
  const diff = diffDays(today, day)
  return diff === 0 || diff === 1
}
