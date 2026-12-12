/**
 * Récurrence d'un défi (PRD §4.1) : conversions jours ↔ bitmask, contrôle de cohérence
 * et résumé lisible (« Tous les jours », « Lun, Mar, Jeu », « 3 fois par semaine », « Le 14/12 »).
 * Code pur : les libellés sont fournis par l'appelant (i18n).
 */
import { ALL_DAYS_MASK, type Recurrence, WEEKDAYS_MASK } from './schedule'

export const RECURRENCES = ['daily', 'weekdays', 'weekly', 'once'] as const satisfies readonly Recurrence[]

/** Index des jours de la semaine : lundi = 0 … dimanche = 6 (bit `1 << index`). */
export const WEEK_DAY_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const

export const TIMES_PER_WEEK_MAX = 7
export const TIMER_MINUTES_MAX = 60

export interface RecurrenceFields {
  recurrence: Recurrence
  daysMask: number | null
  timesPerWeek: number | null
  date: string | null
}

/** Jours (index lun = 0 … dim = 6) → bitmask (lun = 1 … dim = 64). Doublons et hors bornes ignorés. */
export function daysToMask(days: readonly number[]): number {
  let mask = 0
  for (const d of days) {
    if (Number.isInteger(d) && d >= 0 && d <= 6) mask |= 1 << d
  }
  return mask
}

/** Bitmask → jours triés (index lun = 0 … dim = 6). */
export function maskToDays(mask: number): number[] {
  return WEEK_DAY_INDEXES.filter((d) => (mask & (1 << d)) !== 0)
}

/** Ajoute ou retire un jour du masque. */
export function toggleDay(mask: number, day: number): number {
  return mask ^ (1 << day)
}

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Jour `YYYY-MM-DD` existant dans le calendrier (refuse 2026-02-30). */
export function isCalendarDay(value: string): boolean {
  const match = DAY_RE.exec(value)
  if (!match) return false
  const [y, mo, d] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
}

export type RecurrenceIssue =
  /** `weekdays` sans aucun jour, ou masque hors 1–127. */
  | 'days'
  /** `weekly` sans nombre de fois valide (1 à 7). */
  | 'times'
  /** `once` sans date valide. */
  | 'date'
  /** `once` dans le passé. */
  | 'date_past'
  /** Champ renseigné qui n'a pas de sens pour ce type (ex. une date sur un défi quotidien). */
  | 'extra'

/**
 * Problèmes de cohérence d'une récurrence, avec le champ concerné.
 * `minDate` (jour local `YYYY-MM-DD`) : date minimale pour un défi ponctuel, en général aujourd'hui.
 */
export function recurrenceIssues(
  fields: RecurrenceFields,
  minDate?: string,
): { field: 'daysMask' | 'timesPerWeek' | 'date'; issue: RecurrenceIssue }[] {
  const issues: { field: 'daysMask' | 'timesPerWeek' | 'date'; issue: RecurrenceIssue }[] = []
  const { recurrence, daysMask, timesPerWeek, date } = fields

  if (recurrence === 'weekdays') {
    if (daysMask === null || !Number.isInteger(daysMask) || daysMask < 1 || daysMask > ALL_DAYS_MASK) {
      issues.push({ field: 'daysMask', issue: 'days' })
    }
  } else if (daysMask !== null) {
    issues.push({ field: 'daysMask', issue: 'extra' })
  }

  if (recurrence === 'weekly') {
    if (
      timesPerWeek === null ||
      !Number.isInteger(timesPerWeek) ||
      timesPerWeek < 1 ||
      timesPerWeek > TIMES_PER_WEEK_MAX
    ) {
      issues.push({ field: 'timesPerWeek', issue: 'times' })
    }
  } else if (timesPerWeek !== null) {
    issues.push({ field: 'timesPerWeek', issue: 'extra' })
  }

  if (recurrence === 'once') {
    if (date === null || !isCalendarDay(date)) issues.push({ field: 'date', issue: 'date' })
    else if (minDate !== undefined && date < minDate) issues.push({ field: 'date', issue: 'date_past' })
  } else if (date !== null) {
    issues.push({ field: 'date', issue: 'extra' })
  }

  return issues
}

/** Ne garde que les champs utiles au type de récurrence (les autres passent à `null`). */
export function normalizeRecurrence(fields: RecurrenceFields): RecurrenceFields {
  const { recurrence } = fields
  return {
    recurrence,
    daysMask: recurrence === 'weekdays' ? fields.daysMask : null,
    timesPerWeek: recurrence === 'weekly' ? fields.timesPerWeek : null,
    date: recurrence === 'once' ? fields.date : null,
  }
}

/** Résumé structuré, traduit ensuite par l'UI. */
export type RecurrenceSummary =
  | { kind: 'daily' }
  | { kind: 'days'; days: number[] }
  | { kind: 'weekly'; times: number }
  | { kind: 'once'; day: number; month: number; year: number }

export function summarizeRecurrence(fields: RecurrenceFields): RecurrenceSummary {
  switch (fields.recurrence) {
    case 'daily':
      return { kind: 'daily' }
    case 'weekdays': {
      // Sans masque : du lundi au vendredi, comme `challengesForDay`.
      const mask = fields.daysMask ?? WEEKDAYS_MASK
      // Les 7 jours cochés : c'est un défi quotidien.
      if ((mask & ALL_DAYS_MASK) === ALL_DAYS_MASK) return { kind: 'daily' }
      return { kind: 'days', days: maskToDays(mask) }
    }
    case 'weekly':
      return { kind: 'weekly', times: Math.max(1, fields.timesPerWeek ?? 1) }
    case 'once': {
      const match = DAY_RE.exec(fields.date ?? '')
      if (!match) return { kind: 'once', day: 0, month: 0, year: 0 }
      return { kind: 'once', year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
    }
  }
}

export interface RecurrenceLabels {
  daily: string
  /** Noms courts des jours, lundi en premier (7 entrées). */
  dayNames: readonly string[]
  /** Séparateur de liste de jours, ex. « , ». */
  separator?: string
  weekly: (times: number) => string
  /** Jour et mois sur 2 chiffres (« 14 », « 12 »). */
  once: (parts: { day: string; month: string; year: string }) => string
}

/** Résumé lisible : « Tous les jours », « Lun, Mar, Jeu », « 3 fois par semaine », « Le 14/12 ». */
export function describeRecurrence(fields: RecurrenceFields, labels: RecurrenceLabels): string {
  const summary = summarizeRecurrence(fields)
  switch (summary.kind) {
    case 'daily':
      return labels.daily
    case 'days':
      return summary.days.map((d) => labels.dayNames[d]).join(labels.separator ?? ', ')
    case 'weekly':
      return labels.weekly(summary.times)
    case 'once': {
      const pad = (n: number) => String(n).padStart(2, '0')
      return labels.once({ day: pad(summary.day), month: pad(summary.month), year: String(summary.year) })
    }
  }
}
