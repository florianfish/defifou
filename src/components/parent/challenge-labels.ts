/** Libellés traduits des défis (difficulté, jours, récurrence, minuteur). */
import { describeRecurrence, type RecurrenceFields } from '#/core/recurrence'
import type { Recurrence } from '#/core/schedule'
import type { Difficulty } from '#/core/settings'
import { m } from '#/paraglide/messages'

export const DIFFICULTIES: readonly Difficulty[] = [1, 2, 3]

export function difficultyLabel(difficulty: Difficulty): string {
  switch (difficulty) {
    case 1:
      return m.challenge_difficulty_easy()
    case 2:
      return m.challenge_difficulty_medium()
    case 3:
      return m.challenge_difficulty_hard()
  }
}

export function pointsLabel(points: number): string {
  return m.challenge_points({ points })
}

/** Noms courts (lundi en premier) : « Lun », « Mar »… */
export function dayShortNames(): string[] {
  return [
    m.challenge_day_short_mon(),
    m.challenge_day_short_tue(),
    m.challenge_day_short_wed(),
    m.challenge_day_short_thu(),
    m.challenge_day_short_fri(),
    m.challenge_day_short_sat(),
    m.challenge_day_short_sun(),
  ]
}

/** Initiales (lundi en premier) : « L », « M »… */
export function dayLetters(): string[] {
  return [
    m.challenge_day_letter_mon(),
    m.challenge_day_letter_tue(),
    m.challenge_day_letter_wed(),
    m.challenge_day_letter_thu(),
    m.challenge_day_letter_fri(),
    m.challenge_day_letter_sat(),
    m.challenge_day_letter_sun(),
  ]
}

/** Noms complets (lecteurs d'écran). */
export function dayNames(): string[] {
  return [
    m.challenge_day_mon(),
    m.challenge_day_tue(),
    m.challenge_day_wed(),
    m.challenge_day_thu(),
    m.challenge_day_fri(),
    m.challenge_day_sat(),
    m.challenge_day_sun(),
  ]
}

export function recurrenceTypeLabel(recurrence: Recurrence): string {
  switch (recurrence) {
    case 'daily':
      return m.challenge_recurrence_daily()
    case 'weekdays':
      return m.challenge_recurrence_weekdays()
    case 'weekly':
      return m.challenge_recurrence_weekly()
    case 'once':
      return m.challenge_recurrence_once()
  }
}

/** Résumé : « Tous les jours », « Lun, Mar, Jeu », « 3 fois par semaine », « Le 14/12 ». */
export function recurrenceSummary(fields: RecurrenceFields): string {
  return describeRecurrence(fields, {
    daily: m.challenge_summary_daily(),
    dayNames: dayShortNames(),
    weekly: (count) => m.challenge_summary_weekly({ count }),
    once: ({ day, month }) => m.challenge_summary_once({ day, month }),
  })
}

export function timerLabel(minutes: number): string {
  return m.challenge_timer_minutes({ minutes })
}
