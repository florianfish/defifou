import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { childrenQuery, householdQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/parent/')({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(householdQuery),
      context.queryClient.ensureQueryData(childrenQuery),
    ]),
  head: () => ({ meta: [{ title: `${m.parent_space()} · ${m.app_name()}` }] }),
  component: Dashboard,
})

function Dashboard() {
  const { data: household } = useSuspenseQuery(householdQuery)
  const { data: children } = useSuspenseQuery(childrenQuery)

  return (
    <>
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">{m.parent_space()}</p>
        <h1 className="text-3xl font-bold tracking-tight">{household.name}</h1>
      </header>

      {/* Phase 7 : les défis à valider s'afficheront ici, en tête de page. */}

      <section aria-labelledby="children-title" className="flex flex-col gap-3">
        <h2 id="children-title" className="text-xl font-semibold">
          {m.parent_children_title()}
        </h2>
        {children.length === 0 ? (
          <Card className="items-center gap-3 px-6 py-8 text-center">
            <span className="text-5xl" aria-hidden="true">
              🐣
            </span>
            <p className="text-muted-foreground">{m.parent_children_empty()}</p>
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {children.map((c) => (
              <li key={c.id}>
                <Link
                  to="/parent/enfants/$childId"
                  params={{ childId: c.id }}
                  className="block rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <Card className="flex-row items-center gap-4 px-4 py-3 transition-colors hover:bg-muted">
                    <span className="text-4xl" aria-hidden="true">
                      {c.avatar}
                    </span>
                    <CardContent className="flex-1 px-0 text-lg font-semibold">{c.name}</CardContent>
                    <span className="text-sm text-muted-foreground">{m.parent_child_edit()}</span>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Button asChild size="xl" variant={children.length === 0 ? 'default' : 'secondary'}>
          <Link to="/parent/enfants/nouveau">＋ {m.child_add()}</Link>
        </Button>
      </section>

      <section aria-labelledby="soon-title" className="rounded-xl border border-dashed px-4 py-5">
        <h2 id="soon-title" className="font-semibold">
          {m.parent_soon_title()}
        </h2>
        <p className="text-sm text-muted-foreground">{m.parent_soon_text()}</p>
      </section>
    </>
  )
}
