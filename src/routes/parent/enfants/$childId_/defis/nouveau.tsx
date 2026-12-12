import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { ChallengeForm, type ChallengeFormInitial } from '#/components/parent/challenge-form'
import { ChallengeNotFound } from '#/components/parent/challenge-not-found'
import { SoftLimitNotice } from '#/components/parent/soft-limit-notice'
import { loadChallenges } from '#/lib/challenges-loader'
import { challengesQuery } from '#/lib/queries'
import { findByKey } from '#/library'
import { m } from '#/paraglide/messages'
import { createChallenge } from '#/server/challenges'

export const Route = createFileRoute('/parent/enfants/$childId_/defis/nouveau')({
  validateSearch: (search: Record<string, unknown>): { modele?: string } =>
    typeof search.modele === 'string' ? { modele: search.modele } : {},
  loader: ({ context, params }) => loadChallenges(context.queryClient, params.childId),
  head: () => ({ meta: [{ title: `${m.challenge_new_title()} · ${m.app_name()}` }] }),
  notFoundComponent: ChallengeNotFound,
  component: NewChallengePage,
})

function NewChallengePage() {
  const { childId } = Route.useParams()
  const { modele } = Route.useSearch()
  const { data } = useSuspenseQuery(challengesQuery(childId))
  const queryClient = useQueryClient()
  const router = useRouter()

  // Défi type de la bibliothèque : le formulaire est pré-rempli, tout reste modifiable.
  const template = modele ? findByKey(modele) : undefined
  const initial: ChallengeFormInitial | undefined = template && {
    title: template.title,
    emoji: template.emoji,
    difficulty: template.difficulty,
    recurrence: template.recurrence,
    daysMask: template.daysMask,
    timesPerWeek: template.timesPerWeek,
    date: null,
    timerMinutes: template.timerMinutes,
  }
  const activeAfter = data.challenges.filter((c) => c.active).length + 1
  const alreadyAdded = template && data.challenges.some((c) => c.libraryKey === template.key)

  return (
    <>
      <Link
        to={template ? '/parent/enfants/$childId/defis/bibliotheque' : '/parent/enfants/$childId/defis'}
        params={{ childId }}
        search={template ? { theme: template.theme } : undefined}
        className="min-h-12 self-start py-3 text-muted-foreground"
      >
        ← {template ? m.challenge_back_to_library() : m.challenge_back_to_list()}
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {template ? m.challenge_customize_title() : m.challenge_new_title()}
        </h1>
        <p className="text-sm text-muted-foreground">{m.challenge_for_child({ name: data.child.name })}</p>
        {template && (
          <p className="rounded-xl bg-secondary px-4 py-3 text-sm text-secondary-foreground">
            💡 {template.tip}
          </p>
        )}
        {alreadyAdded && (
          <p className="text-sm text-muted-foreground">✓ {m.challenge_library_added_hint()}</p>
        )}
      </header>
      <ChallengeForm
        key={modele ?? 'new'}
        initial={initial}
        libraryKey={template?.key ?? null}
        today={data.today}
        gains={data.gains}
        submitLabel={m.challenge_add_submit()}
        notice={
          activeAfter > data.softActiveLimit ? (
            <SoftLimitNotice count={activeAfter} limit={data.softActiveLimit} name={data.child.name} />
          ) : null
        }
        onSubmit={async (values) => {
          await createChallenge({ data: { ...values, childId } })
          await queryClient.invalidateQueries({ queryKey: challengesQuery(childId).queryKey })
          await router.navigate({ to: '/parent/enfants/$childId/defis', params: { childId } })
        }}
      />
    </>
  )
}
