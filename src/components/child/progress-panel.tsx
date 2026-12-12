import type { ReactNode } from 'react'
import { CircleGauge, RankBadge, RankProgress, rankName } from '#/components/progress'
import type { ChildToday } from '#/lib/today-queries'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/**
 * Carte « Ma progression » posée sur le bandeau : cercle actuel, rang, progression vers
 * le rang suivant, série et temps d'écran du jour.
 * Horizontale sur téléphone et tablette portrait, verticale dans la colonne latérale (lg).
 *
 * `screenBalance` : minutes d'écran encore à utiliser (sinon, minutes gagnées aujourd'hui) ;
 * `children` : actions sous les chiffres (temps d'écran).
 */
export function ProgressPanel({
  progress,
  screenBalance,
  className,
  children,
}: {
  progress: ChildToday['progress']
  screenBalance?: number
  className?: string
  children?: ReactNode
}) {
  return (
    <section
      aria-label={m.today_progress_title()}
      className={cn('rounded-3xl bg-nuage p-4 text-encre toy-shadow md:p-6 lg:p-6', className)}
    >
      <div className="flex items-center gap-4 md:gap-8 lg:flex-col lg:gap-5">
        <CircleGauge
          level={progress.level}
          progress={progress.circleProgress}
          size="md"
          className="size-28 sm:size-36 lg:size-44"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3 lg:w-full lg:flex-none">
          <div className="flex items-center gap-3 lg:justify-center">
            <RankBadge
              rank={progress.rank}
              size="md"
              showName={false}
              className="shrink-0 max-sm:[&_img]:size-12"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-muted-foreground">{m.today_rank_label()}</p>
              <p className="font-display text-xl leading-tight font-extrabold md:text-2xl">
                {rankName(progress.rank.key)}
              </p>
            </div>
          </div>
          <RankProgress
            rank={progress.rank}
            progress={progress.progressToNextRank}
            remaining={progress.circlesToNextRank}
          />
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-2 border-t-2 border-encre/8 pt-4 text-center">
        <Stat
          icon="🔥"
          value={progress.streak}
          label={
            progress.streak === 0
              ? m.today_stat_streak_start()
              : progress.streak === 1
                ? m.today_stat_streak_one()
                : m.today_stat_streak_many()
          }
          tone="text-corail"
        />
        <Stat
          icon="📺"
          value={screenBalance ?? progress.screenMinutesToday}
          label={screenBalance === undefined ? m.today_stat_screen() : m.screen_stat_balance()}
          tone="text-lagon-deep"
          className="border-l-2 border-encre/8"
        />
      </dl>
      {children}
    </section>
  )
}

/** Un chiffre clé de la journée : grand nombre, petite légende. */
function Stat({
  icon,
  value,
  label,
  tone,
  className,
}: {
  icon: string
  value: number
  label: string
  tone: string
  className?: string
}) {
  return (
    <div className={cn('flex flex-col-reverse items-center gap-0.5 px-2', className)}>
      <dt className="text-sm leading-tight text-muted-foreground">{label}</dt>
      <dd className={cn('flex items-center gap-1.5 font-display text-3xl font-extrabold', tone)}>
        <span aria-hidden="true" className="text-2xl">
          {icon}
        </span>
        {value}
      </dd>
    </div>
  )
}
