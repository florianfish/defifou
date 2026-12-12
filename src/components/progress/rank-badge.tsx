import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { type RankLike, rankBadgeSrc, rankName } from './rank-name'

const SIZES = {
  sm: { img: 'size-10', text: 'text-sm' },
  md: { img: 'size-16', text: 'text-base' },
  lg: { img: 'size-28', text: 'text-xl' },
} as const

export type RankBadgeSize = keyof typeof SIZES

interface Props {
  rank: RankLike
  size?: RankBadgeSize
  /** Affiche le nom du rang sous le badge (par défaut). */
  showName?: boolean
  className?: string
}

/** Badge du rang (illustration statique) et son nom traduit. */
export function RankBadge({ rank, size = 'md', showName = true, className }: Props) {
  const name = rankName(rank.key)
  const s = SIZES[size]
  return (
    <figure className={cn('flex flex-col items-center gap-1', className)}>
      <img
        src={rankBadgeSrc(rank.index)}
        alt={showName ? '' : m.rank_badge_alt({ rank: name })}
        aria-hidden={showName ? true : undefined}
        width={160}
        height={160}
        decoding="async"
        draggable={false}
        className={cn('select-none object-contain', s.img)}
      />
      {showName && (
        <figcaption className={cn('text-center font-bold leading-tight', s.text)}>{name}</figcaption>
      )}
    </figure>
  )
}
