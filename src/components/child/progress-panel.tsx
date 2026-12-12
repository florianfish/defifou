import {
  CircleGauge,
  RankBadge,
  RankProgress,
  rankName,
  ScreenTimeChip,
  StreakChip,
} from '#/components/progress'
import type { ChildToday } from '#/lib/today-queries'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/**
 * Carte « Ma progression » posée sur le bandeau : cercle actuel, rang, progression vers
 * le rang suivant, série et temps d'écran gagné aujourd'hui.
 * Horizontale sur téléphone et tablette portrait, verticale dans la colonne latérale (lg).
 */
export function ProgressPanel({
  progress,
  className,
}: {
  progress: ChildToday['progress']
  className?: string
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
              <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                {m.today_rank_label()}
              </p>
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
      <div className="mt-4 flex flex-wrap gap-2 lg:justify-center">
        <StreakChip
          streak={progress.streak}
          className={progress.streak > 0 ? 'bg-corail-soft text-encre' : undefined}
        />
        <ScreenTimeChip
          minutes={progress.screenMinutesToday}
          className={progress.screenMinutesToday > 0 ? 'bg-soleil-soft text-encre' : undefined}
        />
      </div>
    </section>
  )
}
