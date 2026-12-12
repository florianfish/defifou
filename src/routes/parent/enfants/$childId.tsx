import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { ChildActivity } from '#/components/parent/child-activity'
import { CircleBonusSection } from '#/components/parent/circle-bonus'
import { MilestoneRewards } from '#/components/parent/milestone-rewards'
import { CircleGauge, ProgressSparkline, RankBadge, RankProgress } from '#/components/progress'
import { Button } from '#/components/ui/button'
import { AppError } from '#/lib/app-errors'
import { childActivityQuery, childProgressQuery } from '#/lib/progress-queries'
import { challengesQuery, childQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'

/**
 * Page d'un enfant dans l'espace parent : ses points, ses chiffres et ses dernières activités,
 * avec un accès direct à ses défis. Les réglages (prénom, avatar, appareils) sont derrière
 * l'engrenage.
 */
export const Route = createFileRoute('/parent/enfants/$childId')({
  loader: async ({ context, params }) => {
    try {
      const [child] = await Promise.all([
        context.queryClient.ensureQueryData(childQuery(params.childId)),
        context.queryClient.ensureQueryData(childProgressQuery(params.childId)),
        context.queryClient.ensureQueryData(childActivityQuery(params.childId)),
        context.queryClient.ensureQueryData(challengesQuery(params.childId)),
      ])
      return { childName: child.name }
    } catch (e) {
      // Enfant inconnu, d'un autre foyer ou identifiant invalide : même réponse, 404.
      if (e instanceof Error && e.message !== AppError.unauthenticated) throw notFound()
      throw e
    }
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.childName ?? m.progress_title()} · ${m.app_name()}` }],
  }),
  notFoundComponent: ChildNotFound,
  component: ChildPage,
})

function ChildNotFound() {
  return (
    <>
      <p className="text-lg">{m.parent_error_not_found()}</p>
      <Button asChild size="lg" variant="outline">
        <Link to="/parent">{m.parent_back()}</Link>
      </Button>
    </>
  )
}

/** Engrenage discret des réglages de l'enfant. */
function GearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse gap-1 rounded-2xl bg-card px-4 py-3 toy-shadow">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-display text-2xl font-bold tabular-nums">{value}</dd>
    </div>
  )
}

function ChallengesButton({ childId }: { childId: string }) {
  const { data } = useQuery(challengesQuery(childId))
  const active = data?.challenges.filter((c) => c.active).length
  return (
    <Button asChild size="xl" variant="sun">
      <Link to="/parent/enfants/$childId/defis" params={{ childId }}>
        <span aria-hidden="true">🎯</span>
        {active === undefined ? m.child_home_challenges_plain() : m.child_home_challenges({ count: active })}
      </Link>
    </Button>
  )
}

function ChildPage() {
  const { childId } = Route.useParams()
  const { data: child } = useSuspenseQuery(childQuery(childId))
  const { data: progress } = useSuspenseQuery(childProgressQuery(childId))
  const started = progress.validatedCount > 0 || progress.maxReached > 0

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Link to="/parent" className="min-h-12 py-3 text-muted-foreground">
          ← {m.child_home_back()}
        </Link>
        <Button asChild variant="ghost" size="icon-lg" className="rounded-full text-muted-foreground">
          <Link
            to="/parent/enfants/$childId/reglages"
            params={{ childId }}
            aria-label={m.child_home_settings({ name: child.name })}
            title={m.child_home_settings({ name: child.name })}
          >
            <GearIcon />
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <section
            aria-labelledby="child-title"
            className="toy-shadow flex flex-col gap-5 rounded-3xl bg-card px-5 py-6"
          >
            <div className="flex items-center gap-4">
              <span aria-hidden="true" className="text-5xl">
                {child.avatar}
              </span>
              <div className="flex min-w-0 flex-col">
                <h1 id="child-title" className="truncate text-4xl font-extrabold">
                  {child.name}
                </h1>
                <p className="flex items-baseline gap-2">
                  <span className="font-display text-3xl font-bold tabular-nums text-lagon-deep">
                    {progress.points}
                  </span>
                  <span className="font-semibold text-muted-foreground">
                    {m.child_home_points({ count: progress.points })}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center justify-around gap-4">
              <CircleGauge level={progress.level} progress={progress.circleProgress} size="md" />
              <RankBadge rank={progress.rank} size="md" />
            </div>
            <RankProgress
              rank={progress.rank}
              progress={progress.progressToNextRank}
              remaining={progress.circlesToNextRank}
            />
            {progress.daysIdle > progress.graceDays && (
              <p className="rounded-xl bg-soleil-soft px-4 py-3 text-sm">
                {m.progress_idle_hint({ count: progress.daysIdle })}
              </p>
            )}
          </section>

          <ChallengesButton childId={childId} />

          <section aria-labelledby="stats-title" className="flex flex-col gap-3">
            <h2 id="stats-title" className="text-2xl font-bold">
              {m.child_home_stats_title()}
            </h2>
            <dl className="grid grid-cols-2 gap-3">
              <Stat
                label={m.child_home_stat_streak()}
                value={m.child_home_stat_streak_value({ count: progress.streak })}
              />
              <Stat label={m.child_home_stat_validated()} value={String(progress.validatedCount)} />
              <Stat
                label={m.child_home_stat_screen()}
                value={m.child_home_stat_screen_value({ minutes: progress.screen.balance })}
              />
              <Stat
                label={m.child_home_stat_record()}
                value={m.child_home_stat_record_value({ max: progress.maxReached })}
              />
            </dl>
          </section>
        </div>

        <ChildActivity childId={childId} childName={child.name} />
      </div>

      {started && (
        <section aria-labelledby="chart-title" className="flex flex-col gap-3">
          <h2 id="chart-title" className="text-2xl font-bold">
            {m.progress_chart_title()}
          </h2>
          <div className="toy-shadow rounded-2xl bg-card px-4 py-4">
            <ProgressSparkline points={progress.timeline} />
          </div>
        </section>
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
