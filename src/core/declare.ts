import { canDeclare, challengesForDay, type ScheduleCompletion, type ScheduledChallenge } from './schedule'

/**
 * Règles de déclaration d'un défi par l'enfant (PRD §4.1, §5.2, §5.3) :
 * - aujourd'hui ou la veille uniquement (rattrapage J-1) ;
 * - pas de doublon : une completion `pending` ou `validated` le même jour bloque la déclaration ;
 * - un refus est sans pénalité : le défi redevient « à faire » et peut être redéclaré ;
 * - le défi doit être prévu ce jour-là (jours du masque, date unique, objectif hebdomadaire non atteint).
 */

export type DeclareRefusal = 'day_closed' | 'already_declared' | 'not_due'

/** Statuts qui « occupent » une journée : on ne peut pas redéclarer par-dessus. */
const BLOCKING = new Set<ScheduleCompletion['status']>(['pending', 'validated'])

/** Peut-on (re)déclarer ce défi ce jour-là, au vu de ses completions du jour ? */
export function canRedeclare(completions: readonly Pick<ScheduleCompletion, 'status'>[]): boolean {
  return !completions.some((c) => BLOCKING.has(c.status))
}

/**
 * Motif de refus d'une déclaration, ou `null` si elle est possible.
 * `completions` : completions du défi, au moins sur la semaine (lun–dim) de `day`.
 */
export function declareRefusal<C extends ScheduledChallenge>(params: {
  challenge: C
  completions: readonly ScheduleCompletion[]
  day: string
  today: string
}): DeclareRefusal | null {
  const { challenge, day, today } = params
  if (!canDeclare(day, today)) return 'day_closed'
  const own = params.completions.filter((c) => c.challengeId === challenge.id)
  if (!canRedeclare(own.filter((c) => c.day === day))) return 'already_declared'
  if (challengesForDay([challenge], own, day).length === 0) return 'not_due'
  return null
}
