import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ScreenTodayLine } from '#/components/parent/screen-today'
import { CircleGauge, RankBadge } from '#/components/progress'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { childProgressQuery } from '#/lib/progress-queries'
import { m } from '#/paraglide/messages'

/** Résumé compact de la progression d'un enfant (fiche enfant) : cercle, rang, écran du jour et lien. */
export function ChildProgressSummary({ childId }: { childId: string }) {
  const { data, isError } = useQuery(childProgressQuery(childId))

  return (
    <section aria-labelledby="progress-summary-title">
      <Card className="gap-4 px-4 py-4">
        <h2 id="progress-summary-title" className="text-lg font-semibold">
          {m.progress_summary_title()}
        </h2>
        {data ? (
          <>
            <div className="flex items-center justify-around gap-4">
              <CircleGauge level={data.level} progress={data.circleProgress} size="sm" />
              <RankBadge rank={data.rank} size="sm" />
            </div>
            <ScreenTodayLine screen={data.screen} />
          </>
        ) : (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {isError ? m.progress_summary_error() : m.progress_summary_loading()}
          </p>
        )}
        <Button asChild variant="secondary" size="lg">
          <Link to="/parent/enfants/$childId/progression" params={{ childId }}>
            {m.progress_view_link()} →
          </Link>
        </Button>
      </Card>
    </section>
  )
}
