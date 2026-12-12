import { useEffect, useId, useState } from 'react'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

const SIZES = {
  sm: { box: 'size-20', number: 'text-2xl', word: 'text-[0.6rem]', stroke: 10 },
  md: { box: 'size-36', number: 'text-4xl', word: 'text-xs', stroke: 10 },
  lg: { box: 'size-48', number: 'text-6xl', word: 'text-sm', stroke: 9 },
} as const

export type CircleGaugeSize = keyof typeof SIZES

interface Props {
  /** Cercle actuel, affiché au centre. */
  level: number
  /** Remplissage vers le cercle suivant, entre 0 et 1. */
  progress: number
  size?: CircleGaugeSize
  className?: string
}

const RADIUS = 42
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function clamp01(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

/**
 * Anneau qui se remplit vers le cercle suivant, avec le numéro du cercle au centre.
 * Le remplissage s'anime en douceur (désactivé si `prefers-reduced-motion`).
 */
export function CircleGauge({ level, progress, size = 'md', className }: Props) {
  const gradientId = useId()
  const target = clamp01(progress)
  // Premier rendu vide puis remplissage : la transition CSS anime l'anneau.
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(target))
    return () => cancelAnimationFrame(frame)
  }, [target])

  const s = SIZES[size]
  const percent = Math.round(target * 100)

  return (
    <div
      role="progressbar"
      aria-label={m.progress_gauge_label({ level })}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={m.progress_gauge_value({ level, percent })}
      className={cn('relative shrink-0', s.box, className)}
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--primary)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--circle)' }} />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth={s.stroke} className="stroke-muted" />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={s.stroke}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - shown)}
          className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-1000 motion-safe:ease-out"
          // Un anneau vide ne doit pas laisser de point (extrémité arrondie).
          opacity={shown > 0 ? 1 : 0}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn('font-extrabold leading-none tabular-nums tracking-tight', s.number)}>
          {level}
        </span>
        <span className={cn('font-semibold uppercase tracking-wide text-muted-foreground', s.word)}>
          {m.progress_circle_word()}
        </span>
      </div>
    </div>
  )
}
