import type * as React from 'react'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

function Chip({
  icon,
  className,
  children,
}: {
  icon: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <p className={cn('inline-flex items-center gap-2 font-semibold text-encre', className)}>
      <span aria-hidden="true" className="text-base">
        {icon}
      </span>
      {children}
    </p>
  )
}

/** Série en cours. À 0, un message neutre et encourageant (jamais culpabilisant). */
export function StreakChip({ streak, className }: { streak: number; className?: string }) {
  if (streak <= 0) {
    return (
      <Chip icon="⭐" className={cn('text-muted-foreground', className)}>
        {m.progress_streak_none()}
      </Chip>
    )
  }
  return (
    <Chip icon="🔥" className={className}>
      {streak === 1 ? m.progress_streak_one() : m.progress_streak_many({ count: streak })}
    </Chip>
  )
}

/** Minutes d'écran gagnées aujourd'hui. */
export function ScreenTimeChip({ minutes, className }: { minutes: number; className?: string }) {
  if (minutes <= 0) {
    return (
      <Chip icon="📺" className={cn('text-muted-foreground', className)}>
        {m.progress_screen_time_none()}
      </Chip>
    )
  }
  return (
    <Chip icon="📺" className={className}>
      {m.progress_screen_time({ minutes })}
    </Chip>
  )
}
