import { RANKS } from '#/core/ranks'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { type RankLike, rankName } from './rank-name'

interface Props {
  rank: RankLike
  /** Progression vers le rang suivant, entre 0 et 1. */
  progress: number
  /** Cercles restant avant le rang suivant. */
  remaining: number
  className?: string
}

/** Barre de progression vers le rang suivant, avec « encore N cercles ». */
export function RankProgress({ rank, progress, remaining, className }: Props) {
  const next = RANKS[rank.index + 1]
  const percent = Math.round(Math.min(1, Math.max(0, progress)) * 100)

  if (!next) {
    return <p className={cn('font-semibold text-primary', className)}>{m.progress_rank_max()}</p>
  }

  const nextName = rankName(next.key)
  const text =
    remaining === 1
      ? m.progress_rank_remaining_one({ rank: nextName })
      : m.progress_rank_remaining_many({ count: remaining, rank: nextName })

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div
        role="progressbar"
        aria-label={m.progress_rank_bar_label({ rank: nextName })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={text}
        className="h-3 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-700"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  )
}
