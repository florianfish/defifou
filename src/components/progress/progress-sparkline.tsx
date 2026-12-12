import { useId } from 'react'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

export interface SparklinePoint {
  day: string
  level: number
}

interface Props {
  points: readonly SparklinePoint[]
  /** Hauteur en pixels (la largeur suit le conteneur). */
  height?: number
  className?: string
}

const WIDTH = 300

/**
 * Courbe des cercles (SVG maison, sans bibliothèque de graphiques).
 * L'échelle verticale part de 0 et monte jusqu'au maximum de la période.
 */
export function ProgressSparkline({ points, height = 96, className }: Props) {
  const gradientId = useId()
  const levels = points.map((p) => p.level)
  const max = Math.max(1, ...levels)
  const first = levels[0] ?? 0
  const last = levels.at(-1) ?? 0
  const pad = 4
  const n = Math.max(1, points.length - 1)

  const coords = levels.map((level, i) => {
    const x = (i / n) * WIDTH
    const y = pad + (1 - level / max) * (height - 2 * pad)
    return [Number(x.toFixed(2)), Number(y.toFixed(2))] as const
  })
  const line = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ')
  const area = coords.length > 0 ? `${line} L${WIDTH},${height} L0,${height} Z` : ''
  const end = coords.at(-1)

  return (
    <figure className={cn('flex flex-col gap-1', className)}>
      <div className="relative">
        <svg
          role="img"
          aria-label={m.progress_chart_label({ from: first, to: last, max: Math.max(0, ...levels) })}
          viewBox={`0 0 ${WIDTH} ${height}`}
          preserveAspectRatio="none"
          className="w-full overflow-visible"
          style={{ height }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: 'var(--circle)', stopOpacity: 0.45 }} />
              <stop offset="100%" style={{ stopColor: 'var(--circle)', stopOpacity: 0.05 }} />
            </linearGradient>
          </defs>
          <line
            x1="0"
            x2={WIDTH}
            y1={height - 0.5}
            y2={height - 0.5}
            className="stroke-border"
            vectorEffect="non-scaling-stroke"
          />
          {area && <path d={area} fill={`url(#${gradientId})`} />}
          {line && (
            <path
              d={line}
              fill="none"
              className="stroke-primary"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {end && (
          // Point final en HTML : le SVG est étiré (preserveAspectRatio="none"), un cercle y serait ovale.
          <span
            aria-hidden="true"
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-primary"
            style={{ left: `${(end[0] / WIDTH) * 100}%`, top: `${(end[1] / height) * 100}%` }}
          />
        )}
      </div>
      <figcaption className="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
        <span>{m.progress_chart_start()}</span>
        <span>{m.progress_chart_end()}</span>
      </figcaption>
    </figure>
  )
}
