import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { difficultyLabel, pointsLabel, recurrenceSummary } from '#/components/parent/challenge-labels'
import { ChallengeNotFound } from '#/components/parent/challenge-not-found'
import { Card } from '#/components/ui/card'
import { loadChallenges } from '#/lib/challenges-loader'
import { challengesQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'
import { byTheme, type LibraryTheme, THEMES } from '#/library'
import { m } from '#/paraglide/messages'

const THEME_IDS = new Set<string>(THEMES.map((t) => t.id))
const GROUPS = byTheme()

export const Route = createFileRoute('/parent/enfants/$childId_/defis/bibliotheque')({
  validateSearch: (search: Record<string, unknown>): { theme?: LibraryTheme } =>
    typeof search.theme === 'string' && THEME_IDS.has(search.theme)
      ? { theme: search.theme as LibraryTheme }
      : {},
  loader: ({ context, params }) => loadChallenges(context.queryClient, params.childId),
  head: () => ({ meta: [{ title: `${m.challenge_library_title()} · ${m.app_name()}` }] }),
  notFoundComponent: ChallengeNotFound,
  component: LibraryPage,
})

function LibraryPage() {
  const { childId } = Route.useParams()
  const { theme = THEMES[0]?.id ?? 'matin' } = Route.useSearch()
  const { data } = useSuspenseQuery(challengesQuery(childId))
  const added = new Set(data.challenges.map((c) => c.libraryKey).filter((k) => k !== null))

  return (
    <>
      <Link
        to="/parent/enfants/$childId/defis"
        params={{ childId }}
        className="min-h-12 self-start py-3 text-muted-foreground"
      >
        ← {m.challenge_back_to_list()}
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">{m.challenge_library_title()}</h1>
        <p className="text-sm text-muted-foreground">{m.challenge_library_hint({ name: data.child.name })}</p>
      </header>

      <nav aria-label={m.challenge_library_themes()} className="-mx-4 overflow-x-auto px-4 pb-1">
        <ul className="flex w-max gap-2">
          {THEMES.map((t) => {
            const selected = t.id === theme
            return (
              <li key={t.id}>
                <Link
                  to="/parent/enfants/$childId/defis/bibliotheque"
                  params={{ childId }}
                  search={{ theme: t.id }}
                  replace
                  resetScroll={false}
                  aria-current={selected ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-1.5 rounded-full border-2 px-4 text-sm font-medium whitespace-nowrap transition-colors',
                    selected
                      ? 'border-primary bg-secondary text-secondary-foreground'
                      : 'border-border bg-card hover:bg-muted',
                  )}
                >
                  <span aria-hidden="true">{t.emoji}</span>
                  {t.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <ul className="flex flex-col gap-3">
        {GROUPS[theme].map((c) => {
          const isAdded = added.has(c.key)
          return (
            <li key={c.key}>
              <Link
                to="/parent/enfants/$childId/defis/nouveau"
                params={{ childId }}
                search={{ modele: c.key }}
                className="block rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Card className="flex-row items-start gap-3 px-4 py-4 transition-colors hover:bg-muted">
                  <span className="text-3xl" aria-hidden="true">
                    {c.emoji}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-semibold leading-snug">{c.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {difficultyLabel(c.difficulty)} · {pointsLabel(data.gains[c.difficulty])} ·{' '}
                      {recurrenceSummary({ ...c, date: null })}
                    </span>
                    <span className="text-sm text-secondary-foreground">💡 {c.tip}</span>
                    {isAdded && (
                      <span className="mt-1 self-start rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success">
                        ✓ {m.challenge_library_added()}
                      </span>
                    )}
                  </span>
                </Card>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
