/**
 * Minuteur visuel (PRD §5.2) : état pur, piloté par des horodatages (ms).
 * Rien ne « décompte » : le temps restant est recalculé à partir de l'horloge,
 * ce qui reste juste même si l'onglet a été mis en veille.
 */

export interface TimerState {
  /** Durée totale (ms). */
  durationMs: number
  /** Début de la phase en cours, ou `null` si le minuteur est arrêté ou en pause. */
  startedAt: number | null
  /** Temps écoulé avant la phase en cours (pauses précédentes), en ms. */
  elapsedMs: number
}

export type TimerPhase = 'idle' | 'running' | 'paused' | 'done'

export function createTimer(minutes: number): TimerState {
  return { durationMs: Math.max(0, minutes) * 60_000, startedAt: null, elapsedMs: 0 }
}

/** Temps écoulé (ms), plafonné à la durée. */
export function timerElapsed(state: TimerState, now: number): number {
  const running = state.startedAt === null ? 0 : Math.max(0, now - state.startedAt)
  return Math.min(state.durationMs, state.elapsedMs + running)
}

/** Temps restant (ms). */
export function timerRemaining(state: TimerState, now: number): number {
  return state.durationMs - timerElapsed(state, now)
}

/** Part restante, de 1 (plein) à 0 (vide) : le disque qui se vide. */
export function timerFraction(state: TimerState, now: number): number {
  if (state.durationMs <= 0) return 0
  return timerRemaining(state, now) / state.durationMs
}

export function timerPhase(state: TimerState, now: number): TimerPhase {
  if (timerRemaining(state, now) <= 0) return 'done'
  if (state.startedAt !== null) return 'running'
  return state.elapsedMs > 0 ? 'paused' : 'idle'
}

/** Démarre ou reprend (sans effet s'il tourne déjà ou s'il est fini). */
export function startTimer(state: TimerState, now: number): TimerState {
  if (state.startedAt !== null || timerRemaining(state, now) <= 0) return state
  return { ...state, startedAt: now }
}

/** Met en pause en conservant le temps écoulé. */
export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.startedAt === null) return state
  return { ...state, startedAt: null, elapsedMs: timerElapsed(state, now) }
}

/** Arrête et remet à zéro. */
export function resetTimer(state: TimerState): TimerState {
  return { ...state, startedAt: null, elapsedMs: 0 }
}

/** Affichage `m:ss`, arrondi à la seconde supérieure (on ne voit jamais 0:00 avant la fin). */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
