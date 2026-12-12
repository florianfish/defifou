import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Illustration } from '#/components/illustration'
import { childTint } from '#/components/parent/child-tint'
import { PushPromptCard } from '#/components/parent/push-notifications'
import { ValidationQueue } from '#/components/parent/validation-queue'
import { CircleGauge } from '#/components/progress'
import { Button } from '#/components/ui/button'
import { childProgressQuery } from '#/lib/progress-queries'
import { childrenQuery, householdQuery, pendingCompletionsQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/parent/')({
  loader: async ({ context }) => {
    const [, children] = await Promise.all([
      context.queryClient.ensureQueryData(householdQuery),
      context.queryClient.ensureQueryData(childrenQuery),
      context.queryClient.ensureQueryData(pendingCompletionsQuery),
    ])
    // Points de chaque carte : chargés avant le rendu pour que serveur et client affichent la même chose.
    await Promise.all(children.map((c) => context.queryClient.ensureQueryData(childProgressQuery(c.id))))
  },
  head: () => ({ meta: [{ title: `${m.parent_space()} · ${m.app_name()}` }] }),
  component: Dashboard,
})

function Dashboard() {
  const { data: household } = useSuspenseQuery(householdQuery)
  const { data: children } = useSuspenseQuery(childrenQuery)

  return (
    <>
      <h1 className="text-4xl font-extrabold">{household.name}</h1>

      <ValidationQueue />

      <PushPromptCard />

      <section aria-labelledby="children-title" className="flex flex-col gap-3">
        <h2 id="children-title" className="text-2xl font-bold">
          {m.parent_children_title()}
        </h2>
        {children.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-nuage px-6 py-8 text-center">
            <Illustration name="empty" className="w-32" />
            <p className="text-muted-foreground">{m.parent_children_empty()}</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {children.map((c, i) => (
              <ChildCard key={c.id} child={c} index={i} />
            ))}
          </ul>
        )}
        <Button
          asChild
          size="xl"
          variant={children.length === 0 ? 'default' : 'outline'}
          className="md:self-start"
        >
          <Link to="/parent/enfants/nouveau">＋ {m.child_add()}</Link>
        </Button>
      </section>
    </>
  )
}

interface ChildSummary {
  id: string
  name: string
  avatar: string
}

/**
 * Carte d'un enfant : toute la carte mène à sa page (points, chiffres, activités). Le bouton
 * « Défis » passe au-dessus du lien étiré pour rester un raccourci direct.
 */
function ChildCard({ child, index }: { child: ChildSummary; index: number }) {
  const { data: progress } = useQuery(childProgressQuery(child.id))

  return (
    <li className="toy-shadow relative flex flex-col gap-4 rounded-2xl bg-nuage p-4 transition-transform focus-within:ring-[3px] focus-within:ring-ring/50 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0">
      <div className="flex items-center gap-4">
        <span
          className={`grid size-14 shrink-0 place-items-center rounded-full text-3xl ${childTint(index)}`}
          aria-hidden="true"
        >
          {child.avatar}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            to="/parent/enfants/$childId"
            params={{ childId: child.id }}
            className="truncate font-display text-xl font-bold outline-none after:absolute after:inset-0 after:rounded-2xl"
            aria-label={m.parent_card_open({ name: child.name })}
          >
            {child.name}
          </Link>
          <p className="flex items-baseline gap-1.5" aria-live="polite">
            {progress ? (
              <>
                <span className="font-display text-3xl font-bold tabular-nums text-lagon-deep">
                  {progress.points}
                </span>
                <span className="text-sm font-semibold text-muted-foreground">
                  {m.parent_card_points({ count: progress.points })}
                </span>
              </>
            ) : (
              <span className="h-9 w-20 rounded-lg bg-brume motion-safe:animate-pulse" />
            )}
          </p>
        </div>
        {progress && <CircleGauge level={progress.level} progress={progress.circleProgress} size="sm" />}
      </div>
      <Button asChild size="lg" variant="secondary" className="relative z-10">
        <Link to="/parent/enfants/$childId/defis" params={{ childId: child.id }}>
          <span aria-hidden="true">🎯</span>
          {m.parent_child_challenges()}
        </Link>
      </Button>
    </li>
  )
}
