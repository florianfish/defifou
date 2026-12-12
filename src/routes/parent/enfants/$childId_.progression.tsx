import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { Illustration } from '#/components/illustration'
import { CircleBonusSection } from '#/components/parent/circle-bonus'
import { MilestoneRewards } from '#/components/parent/milestone-rewards'
import { ScreenTodayLine } from '#/components/parent/screen-today'
import { CircleGauge, ProgressSparkline, RankBadge, RankProgress, StreakChip } from '#/components/progress'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { AppError } from '#/lib/app-errors'
import { childProgressQuery } from '#/lib/progress-queries'
import { childQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'

// `$childId_` : route sœur de la fiche enfant (pas imbriquée dans sa mise en page).
export const Route = createFileRoute('/parent/enfants/$childId_/progression')({
  loader: async ({ context, params }) => {
    try {
      const [child] = await Promise.all([
        context.queryClient.ensureQueryData(childQuery(params.childId)),
        context.queryClient.ensureQueryData(childProgressQuery(params.childId)),
      ])
      return { childName: child.name }
    } catch (e) {
      // Enfant inconnu, d'un autre foyer ou identifiant invalide : même réponse, 404.
      if (e instanceof Error && e.message !== AppError.unauthenticated) throw notFound()
      throw e
    }
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `${loaderData ? m.progress_page_title({ name: loaderData.childName }) : m.progress_title()} · ${m.app_name()}`,
      },
    ],
  }),
  notFoundComponent: ProgressNotFound,
  component: ProgressPage,
})

function ProgressNotFound() {
  return (
    <>
      <p className="text-lg">{m.parent_error_not_found()}</p>
      <Button asChild size="lg" variant="outline">
        <Link to="/parent">{m.parent_back()}</Link>
      </Button>
    </>
  )
}

function ProgressPage() {
  const { childId } = Route.useParams()
  const { data: child } = useSuspenseQuery(childQuery(childId))
  const { data: progress } = useSuspenseQuery(childProgressQuery(childId))
  // Vide : ni défi validé ni coup de pouce (un coup de pouce seul suffit à afficher la progression).
  const isEmpty = progress.validatedCount === 0 && progress.maxReached === 0

  return (
    <>
      <Link
        to="/parent/enfants/$childId"
        params={{ childId }}
        className="min-h-12 self-start py-3 text-muted-foreground"
      >
        ← {m.progress_back_child({ name: child.name })}
      </Link>
      <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
        <span aria-hidden="true">{child.avatar}</span>
        {m.progress_page_title({ name: child.name })}
      </h1>

      {isEmpty ? (
        <Card className="items-center gap-3 px-6 py-8 text-center">
          <Illustration name="empty" className="w-40" priority />
          <h2 className="text-lg font-semibold">{m.progress_empty_title()}</h2>
          <p className="text-muted-foreground">{m.progress_empty_text({ name: child.name })}</p>
        </Card>
      ) : (
        <>
          <Card className="gap-5 px-4 py-6">
            <div className="flex items-center justify-around gap-4">
              <CircleGauge level={progress.level} progress={progress.circleProgress} size="lg" />
              <RankBadge rank={progress.rank} size="md" />
            </div>
            <RankProgress
              rank={progress.rank}
              progress={progress.progressToNextRank}
              remaining={progress.circlesToNextRank}
            />
            <div className="flex flex-wrap gap-2">
              <StreakChip streak={progress.streak} />
            </div>
            <ScreenTodayLine screen={progress.screen} />
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>{m.progress_record({ max: progress.maxReached })}</span>
              {progress.floor > 0 && <span>{m.progress_floor({ floor: progress.floor })}</span>}
            </p>
            {progress.daysIdle > progress.graceDays && (
              <p className="rounded-lg bg-muted px-4 py-3 text-sm">
                {m.progress_idle_hint({ count: progress.daysIdle })}
              </p>
            )}
          </Card>

          <section aria-labelledby="chart-title" className="flex flex-col gap-3">
            <h2 id="chart-title" className="text-xl font-semibold">
              {m.progress_chart_title()}
            </h2>
            <Card className="px-4 py-4">
              <ProgressSparkline points={progress.timeline} />
            </Card>
          </section>
        </>
      )}

      <CircleBonusSection
        childId={childId}
        childName={child.name}
        level={progress.level}
        points={progress.points}
        pointsPerCircle={progress.pointsPerCircle}
        today={progress.today}
        bonuses={progress.bonuses}
      />

      <MilestoneRewards childId={childId} childName={child.name} rewards={progress.rewards} />
    </>
  )
}
