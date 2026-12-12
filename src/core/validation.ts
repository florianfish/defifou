/**
 * Validation des défis déclarés par l'enfant (PRD §5.3) et notifications aux parents.
 * Logique pure : ni base de données, ni framework.
 */
import { addDays } from '#/core/days'
import type { Difficulty } from '#/core/settings'

export const DIFFICULTY_VALUES: readonly Difficulty[] = [1, 2, 3]

export function isDifficulty(value: unknown): value is Difficulty {
  return value === 1 || value === 2 || value === 3
}

export type EffectiveDifficulty = { ok: true; difficulty: Difficulty } | { ok: false; reason: 'required' }

/**
 * Difficulté figée à la validation.
 * - Défi du catalogue de l'enfant : celle du défi, le choix du parent est ignoré.
 * - Défi improvisé (pas de défi rattaché) : le parent doit la choisir.
 */
export function effectiveDifficulty(
  challengeDifficulty: number | null | undefined,
  chosen: Difficulty | null | undefined,
): EffectiveDifficulty {
  if (isDifficulty(challengeDifficulty)) return { ok: true, difficulty: challengeDifficulty }
  if (isDifficulty(chosen)) return { ok: true, difficulty: chosen }
  return { ok: false, reason: 'required' }
}

/**
 * Rattrapage J-1 : le défi est rattaché à un jour antérieur à celui de sa déclaration
 * (`declaredDay` est le jour local de `declaredAt`, dans le fuseau du foyer).
 */
export function isCatchUp(day: string, declaredDay: string): boolean {
  return day < declaredDay
}

export type RelativeDay = 'today' | 'yesterday' | 'older'

/** Position d'un jour par rapport à aujourd'hui (jours locaux du foyer). */
export function relativeDay(day: string, today: string): RelativeDay {
  if (day >= today) return 'today'
  if (day === addDays(today, -1)) return 'yesterday'
  return 'older'
}

/** Heure locale « HH:MM » d'un instant dans un fuseau IANA. */
export function localTime(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return `${get('hour')}:${get('minute')}`
}

/** Écran de validation d'une completion : cible du tap sur la notification. */
export function validationPath(completionId: string): string {
  return `/parent/valider/${encodeURIComponent(completionId)}`
}

/** Contenu d'une notification push, tel que lu par `public/sw.js`. */
export interface PushPayload {
  title: string
  body: string
  /** Une notification par tag : une nouvelle notification de même tag remplace l'ancienne. */
  tag?: string
  /** Chemin ouvert au tap sur la notification. */
  url?: string
}

/** Notification « nouvelle déclaration » : tag = id de la completion, url = écran de validation. */
export function declarationPayload(input: {
  completionId: string
  title: string
  body: string
}): PushPayload {
  return {
    title: input.title,
    body: input.body,
    tag: input.completionId,
    url: validationPath(input.completionId),
  }
}

/** Le service push signale un abonnement expiré ou révoqué : il faut le supprimer. */
export function isGoneSubscription(status: number): boolean {
  return status === 404 || status === 410
}
