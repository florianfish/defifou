import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Card } from '#/components/ui/card'
import { challengesQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'

/** Lien « Défis (N actifs) » de la fiche enfant vers la gestion de ses défis. */
export function ChildChallengesLink({ childId }: { childId: string }) {
  const { data } = useQuery(challengesQuery(childId))
  const active = data?.challenges.filter((c) => c.active).length

  return (
    <Link
      to="/parent/enfants/$childId/defis"
      params={{ childId }}
      className="block rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Card className="flex-row items-center gap-4 px-4 py-4 transition-colors hover:bg-muted">
        <span className="text-3xl" aria-hidden="true">
          🎯
        </span>
        <span className="flex-1 text-lg font-semibold">
          {active === undefined ? m.challenge_link_title() : m.challenge_link_title_count({ count: active })}
        </span>
        <span aria-hidden="true" className="text-muted-foreground">
          →
        </span>
      </Card>
    </Link>
  )
}
