import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

export interface ScreenToday {
  earned: number
  used: number
  balance: number
  running: boolean
}

/** « Écran aujourd'hui : 35 min gagnées · 15 utilisées · 20 restantes · en cours ». */
export function ScreenTodayLine({ screen, className }: { screen: ScreenToday; className?: string }) {
  const nothing = screen.earned === 0 && screen.used === 0 && !screen.running
  return (
    <p className={cn('flex items-start gap-3', className)}>
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-lagon-soft text-lg"
      >
        📺
      </span>
      <span className="min-w-0 self-center">
        <span className="font-semibold">{m.screen_parent_label()} : </span>
        <span className={cn(nothing && 'text-muted-foreground')}>
          {nothing
            ? m.screen_parent_none()
            : m.screen_parent_line({ earned: screen.earned, used: screen.used, balance: screen.balance })}
        </span>
        {screen.running && (
          <span className="font-semibold text-lagon-deep">
            {' · '}
            <span
              aria-hidden="true"
              className="mr-1 inline-block size-2 rounded-full bg-lagon align-middle motion-safe:animate-pulse"
            />
            {m.screen_parent_running()}
          </span>
        )}
      </span>
    </p>
  )
}
