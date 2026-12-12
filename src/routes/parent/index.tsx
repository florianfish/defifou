import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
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

/** Une couleur douce par enfant, pour les distinguer d'un coup d'œil. */
const CHILD_TINTS = ['bg-soleil-soft', 'bg-lilas-soft', 'bg-ciel-soft', 'bg-corail-soft', 'bg-lagon-soft']

function Dashboard() {
  const { data: household } = useSuspenseQuery(householdQuery)
  const { data: children } = useSuspenseQuery(childrenQuery)

  return (
    <>
      <h1 className="text-4xl font-extrabold">{household.name}</h1>

      {/* Phase 7 : les défis à valider s'afficheront ici, en tête de page. */}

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
              <li key={c.id}>
                <Link
                  to="/parent/enfants/$childId"
                  params={{ childId: c.id }}
                  className="toy-shadow flex items-center gap-4 rounded-2xl bg-nuage px-4 py-3 transition-transform active:translate-y-[3px] active:shadow-none"
                >
                  <span
                    className={`grid size-14 shrink-0 place-items-center rounded-full text-3xl ${CHILD_TINTS[i % CHILD_TINTS.length]}`}
                    aria-hidden="true"
                  >
                    {c.avatar}
                  </span>
                  <span className="flex-1 font-display text-xl font-bold">{c.name}</span>
                  <span className="text-sm font-semibold text-lagon-deep">{m.parent_child_edit()}</span>
                </Link>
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

      <section
        aria-labelledby="soon-title"
        className="flex items-center gap-4 rounded-2xl bg-soleil-soft px-4 py-4"
      >
        <Illustration name="validate" className="w-20 shrink-0" />
        <div>
          <h2 id="soon-title" className="text-lg font-bold">
            {m.parent_soon_title()}
          </h2>
          <p className="text-sm text-encre/75">{m.parent_soon_text()}</p>
        </div>
      </section>
    </>
  )
}
