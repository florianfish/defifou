import { useQuery } from '@tanstack/react-query'
import { type Activity, groupActivityByDay } from '#/core/activity'
import { relativeDay } from '#/core/validation'
import { childActivityQuery } from '#/lib/progress-queries'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

function dayHeading(day: string, today: string): string {
  const relative = relativeDay(day, today)
  if (relative === 'today') return m.validation_today()
  if (relative === 'yesterday') return m.validation_yesterday()
  const label = new Intl.DateTimeFormat(getLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`))
  return label.charAt(0).toUpperCase() + label.slice(1)
}

const STATUS = {
  pending: { icon: '⏳', tone: 'bg-soleil-soft', text: 'text-encre' },
  validated: { icon: '✓', tone: 'bg-lagon-soft', text: 'text-lagon-deep' },
  refused: { icon: '↻', tone: 'bg-ciel-soft', text: 'text-muted-foreground' },
} as const

function ActivityRow({ item }: { item: Activity }) {
  let icon: string
  let tone: string
  let title: string
  let detail: string
  let amount: string | null = null
  let amountTone = 'text-lagon-deep'

  if (item.kind === 'completion') {
    icon = item.emoji
    tone = STATUS[item.status].tone
    title = item.title
    const status =
      item.status === 'pending'
        ? m.activity_pending()
        : item.status === 'validated'
          ? m.activity_validated()
          : m.activity_refused()
    detail = item.improvised ? `${status}, ${m.activity_improvised().toLowerCase()}` : status
    if (item.points !== null) amount = m.activity_points({ count: item.points })
  } else if (item.kind === 'bonus') {
    icon = '🎁'
    tone = 'bg-lilas-soft'
    title = item.parentName ? m.activity_bonus_by({ name: item.parentName }) : m.activity_bonus()
    detail = item.reason ?? ''
    amount = m.activity_points({ count: item.points })
    amountTone = 'text-lilas'
  } else {
    icon = '📺'
    tone = 'bg-ciel-soft'
    title = item.running ? m.activity_screen_running() : m.activity_screen()
    detail = ''
    amount = m.activity_screen_minutes({ minutes: item.minutes })
    amountTone = 'text-encre'
  }

  return (
    <li className="flex items-center gap-3 py-3">
      <span
        aria-hidden="true"
        className={cn('grid size-11 shrink-0 place-items-center rounded-full text-xl', tone)}
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold">{title}</span>
        {detail && (
          <span
            className={cn(
              'truncate text-sm',
              item.kind === 'completion' ? STATUS[item.status].text : 'text-muted-foreground',
            )}
          >
            {item.kind === 'completion' && <span aria-hidden="true">{STATUS[item.status].icon} </span>}
            {detail}
          </span>
        )}
      </span>
      {amount && <span className={cn('shrink-0 font-display text-lg font-bold', amountTone)}>{amount}</span>}
    </li>
  )
}

/** Fil des dernières activités d'un enfant, regroupées par jour. */
export function ChildActivity({ childId, childName }: { childId: string; childName: string }) {
  const { data, isError } = useQuery(childActivityQuery(childId))

  return (
    <section aria-labelledby="activity-title" className="flex min-w-0 flex-col gap-3">
      <h2 id="activity-title" className="text-2xl font-bold">
        {m.activity_title()}
      </h2>
      <div className="toy-shadow rounded-2xl bg-card px-4 py-2">
        {!data ? (
          <p className="py-4 text-sm text-muted-foreground" aria-live="polite">
            {isError ? m.activity_error() : m.progress_summary_loading()}
          </p>
        ) : data.items.length === 0 ? (
          <p className="py-4 text-muted-foreground">{m.activity_empty({ name: childName })}</p>
        ) : (
          groupActivityByDay(data.items).map((group) => (
            <div key={group.day} className="border-b-2 border-brume last:border-b-0">
              <h3 className="pt-3 text-sm font-bold text-muted-foreground">
                {dayHeading(group.day, data.today)}
              </h3>
              <ul>
                {group.items.map((item) => (
                  <ActivityRow key={`${item.kind}-${item.id}`} item={item} />
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </section>
  )
}
