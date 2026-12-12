/**
 * Consommation du temps d'écran (PRD §4.6). Le temps est gagné par les défis validés du jour
 * (`screenTimeForDay`) et n'est pas cumulable : le solde repart de zéro chaque jour, dans le
 * fuseau du foyer. L'enfant « dépense » ce temps par sessions ; l'app ne bloque rien, tout
 * repose sur l'honneur.
 *
 * Les instants sont des timestamps en millisecondes.
 */

const MS_PER_MINUTE = 60_000

/** Durées proposées à l'enfant (minutes), filtrées selon son solde. */
export const SCREEN_DURATION_CHOICES = [5, 10, 15, 20, 30] as const

export interface ScreenSessionLike {
  startedAt: number
  plannedMinutes: number
  /** Fin réelle, ou `null` si la session est encore ouverte. */
  endedAt: number | null
  /** Minutes réellement utilisées (session terminée), ou `null`. */
  usedMinutes: number | null
}

/** Fin prévue d'une session (ms). */
export function sessionPlannedEnd(session: Pick<ScreenSessionLike, 'startedAt' | 'plannedMinutes'>): number {
  return session.startedAt + session.plannedMinutes * MS_PER_MINUTE
}

/** Session ouverte et pas encore arrivée à son terme. */
export function isSessionRunning(session: ScreenSessionLike, now: number): boolean {
  return session.endedAt === null && now < sessionPlannedEnd(session)
}

/**
 * Minutes consommées par une session : `usedMinutes` si elle est terminée, sinon la durée
 * prévue (réservée tant qu'elle tourne, et entièrement due si elle a dépassé son terme).
 */
export function sessionConsumedMinutes(session: ScreenSessionLike): number {
  if (session.endedAt !== null) return Math.max(0, session.usedMinutes ?? session.plannedMinutes)
  return Math.max(0, session.plannedMinutes)
}

/** Total des minutes consommées sur un ensemble de sessions (celles du jour). */
export function consumedMinutes(sessions: readonly ScreenSessionLike[]): number {
  return sessions.reduce((sum, s) => sum + sessionConsumedMinutes(s), 0)
}

/** Solde : gagné − consommé, jamais négatif. */
export function screenBalance(earned: number, consumed: number): number {
  return Math.max(0, earned - consumed)
}

/**
 * Minutes réellement utilisées quand l'enfant s'arrête : arrondies à la minute supérieure,
 * au moins 1, au plus la durée prévue.
 */
export function usedMinutesAtStop(
  session: Pick<ScreenSessionLike, 'startedAt' | 'plannedMinutes'>,
  now: number,
): number {
  const elapsed = Math.ceil(Math.max(0, now - session.startedAt) / MS_PER_MINUTE)
  return Math.min(session.plannedMinutes, Math.max(1, elapsed))
}

/** Durées proposées (≤ solde), sans doublon avec « Tout ». */
export function screenDurationChoices(balance: number): number[] {
  return SCREEN_DURATION_CHOICES.filter((m) => m < balance)
}

/** Raison d'un refus de démarrage, ou `null` si la session peut commencer. */
export type ScreenStartRefusal = 'invalid' | 'not_enough' | 'already_running'

export function screenStartRefusal(params: {
  minutes: number
  balance: number
  sessions: readonly ScreenSessionLike[]
  now: number
}): ScreenStartRefusal | null {
  const { minutes, balance, sessions, now } = params
  if (!Number.isInteger(minutes) || minutes <= 0) return 'invalid'
  if (sessions.some((s) => isSessionRunning(s, now))) return 'already_running'
  if (minutes > balance) return 'not_enough'
  return null
}

export interface ScreenTimeView {
  /** Minutes gagnées aujourd'hui (plafonnées). */
  earned: number
  /** Minutes consommées aujourd'hui (session en cours comprise). */
  used: number
  /** Minutes encore disponibles. */
  balance: number
  /** Session en cours, ou `null`. */
  active: { startedAt: number; endsAt: number; plannedMinutes: number } | null
}

/**
 * État du temps d'écran du jour. `sessions` : celles du jour et celles encore ouvertes (une
 * session commencée la veille peut déborder sur aujourd'hui). Seules les sessions commencées
 * aujourd'hui entament le solde du jour ; la session en cours est cherchée parmi toutes.
 */
export function summarizeScreenTime(params: {
  earned: number
  sessions: readonly (ScreenSessionLike & { day: string })[]
  today: string
  now: number
}): ScreenTimeView {
  const { earned, sessions, today, now } = params
  const used = consumedMinutes(sessions.filter((s) => s.day === today))
  const running = sessions
    .filter((s) => isSessionRunning(s, now))
    .sort((a, b) => b.startedAt - a.startedAt)[0]
  return {
    earned,
    used,
    balance: screenBalance(earned, used),
    active: running
      ? {
          startedAt: running.startedAt,
          endsAt: sessionPlannedEnd(running),
          plannedMinutes: running.plannedMinutes,
        }
      : null,
  }
}
