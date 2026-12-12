import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Illustration } from '#/components/illustration'
import { childTint } from '#/components/parent/child-tint'
import { PushPromptCard } from '#/components/parent/push-notifications'
import { ValidationQueue } from '#/components/parent/validation-queue'
import { Button } from '#/components/ui/button'
import { childrenQuery, householdQuery, pendingCompletionsQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/parent/')({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(householdQuery),
      context.queryClient.ensureQueryData(childrenQuery),
      context.queryClient.ensureQueryData(pendingCompletionsQuery),
    ]),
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
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {children.map((c, i) => (
              <li key={c.id} className="toy-shadow flex flex-col gap-4 rounded-2xl bg-nuage p-4">
                <div className="flex items-center gap-4">
                  <span
                    className={`grid size-14 shrink-0 place-items-center rounded-full text-3xl ${childTint(i)}`}
                    aria-hidden="true"
                  >
                    {c.avatar}
                  </span>
                  <span className="flex-1 font-display text-xl font-bold">{c.name}</span>
                  <Link
                    to="/parent/enfants/$childId"
                    params={{ childId: c.id }}
                    className="rounded-lg px-2 py-3 text-sm font-semibold text-lagon-deep hover:underline"
                    aria-label={`${m.parent_child_profile()} ${c.name}`}
                  >
                    {m.parent_child_profile()}
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild size="lg" variant="secondary">
                    <Link to="/parent/enfants/$childId/defis" params={{ childId: c.id }}>
                      <span aria-hidden="true">🎯</span>
                      {m.parent_child_challenges()}
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link to="/parent/enfants/$childId/progression" params={{ childId: c.id }}>
                      <span aria-hidden="true">📈</span>
                      {m.parent_child_progress()}
                    </Link>
                  </Button>
                </div>
              </li>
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
