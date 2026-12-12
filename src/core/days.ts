/**
 * Utilitaires de jours locaux. Un jour est une chaîne `YYYY-MM-DD` dans le fuseau du foyer.
 * Tous les calculs se font en UTC pur (minuit UTC) pour éviter les décalages d'heure d'été.
 */

const MS_PER_DAY = 86_400_000
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Convertit un jour `YYYY-MM-DD` en timestamp UTC (minuit). */
function toUtc(day: string): number {
  const match = DAY_RE.exec(day)
  if (!match) throw new Error(`Jour invalide : ${day}`)
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

/** Convertit un timestamp UTC en jour `YYYY-MM-DD`. */
function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

/** Ajoute `n` jours (négatif pour reculer). */
export function addDays(day: string, n: number): string {
  return fromUtc(toUtc(day) + n * MS_PER_DAY)
}

/** Nombre de jours de `b` à `a` (`a - b`) : `diffDays('2026-01-03', '2026-01-01') === 2`. */
export function diffDays(a: string, b: string): number {
  return Math.round((toUtc(a) - toUtc(b)) / MS_PER_DAY)
}

/** Jour de la semaine : lundi = 0 … dimanche = 6. */
export function weekdayIndex(day: string): number {
  // getUTCDay : dimanche = 0 … samedi = 6.
  return (new Date(toUtc(day)).getUTCDay() + 6) % 7
}

/** Lundi de la semaine (lun–dim) contenant `day`. */
export function weekStart(day: string): string {
  return addDays(day, -weekdayIndex(day))
}

/** Tous les jours de `from` à `to` inclus (vide si `from > to`). */
export function eachDay(from: string, to: string): string[] {
  const days: string[] = []
  const count = diffDays(to, from)
  for (let i = 0; i <= count; i++) days.push(addDays(from, i))
  return days
}

/** Jour local (`YYYY-MM-DD`) d'un instant dans un fuseau IANA, heure d'été comprise. */
export function localDay(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}
