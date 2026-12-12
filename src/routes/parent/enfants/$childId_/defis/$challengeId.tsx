import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, notFound, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { FormError } from '#/components/form-field'
import { ChallengeForm } from '#/components/parent/challenge-form'
import { ChallengeNotFound } from '#/components/parent/challenge-not-found'
import { Button } from '#/components/ui/button'
import { errorMessage } from '#/lib/app-errors'
import { loadChallenges } from '#/lib/challenges-loader'
import { challengesQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'
import { deleteChallenge, setChallengeActive, updateChallenge } from '#/server/challenges'

export const Route = createFileRoute('/parent/enfants/$childId_/defis/$challengeId')({
  loader: async ({ context, params }) => {
    const data = await loadChallenges(context.queryClient, params.childId)
    if (!data.challenges.some((c) => c.id === params.challengeId)) throw notFound()
    return null
  },
  head: () => ({ meta: [{ title: `${m.challenge_edit_title()} · ${m.app_name()}` }] }),
  notFoundComponent: ChallengeNotFound,
  component: EditChallengePage,
})

function EditChallengePage() {
  const { childId, challengeId } = Route.useParams()
  const { data } = useSuspenseQuery(challengesQuery(childId))
  const queryClient = useQueryClient()
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const current = data.challenges.find((c) => c.id === challengeId)

  const backToList = async () => {
    await queryClient.invalidateQueries({ queryKey: challengesQuery(childId).queryKey })
    await router.navigate({ to: '/parent/enfants/$childId/defis', params: { childId } })
  }

  const remove = useMutation({
    mutationFn: () => deleteChallenge({ data: { childId, challengeId } }),
    onSuccess: backToList,
    // Historique apparu entre-temps : on recharge pour proposer « Désactiver ».
    onError: () => queryClient.invalidateQueries({ queryKey: challengesQuery(childId).queryKey }),
  })
  const deactivate = useMutation({
    mutationFn: () => setChallengeActive({ data: { childId, challengeId, active: false } }),
    onSuccess: backToList,
  })

  // Supprimé entre-temps (autre parent) : la page n'a plus d'objet.
  if (!current) return <ChallengeNotFound />
  const hasHistory = current.completions > 0
  const error = remove.error ?? deactivate.error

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
        <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
          <span aria-hidden="true">{current.emoji}</span>
          {m.challenge_edit_title()}
        </h1>
        <p className="text-sm text-muted-foreground">{m.challenge_for_child({ name: data.child.name })}</p>
      </header>
      <ChallengeForm
        initial={current}
        libraryKey={current.libraryKey}
        today={data.today}
        gains={data.gains}
        submitLabel={m.challenge_save_submit()}
        onSubmit={async (values) => {
          await updateChallenge({ data: { ...values, childId, challengeId } })
          await backToList()
        }}
      />

      <section aria-labelledby="delete-title" className="mt-4 flex flex-col gap-3 border-t pt-6">
        <h2 id="delete-title" className="text-lg font-semibold">
          {hasHistory ? m.challenge_keep_title() : m.challenge_delete_title()}
        </h2>
        <FormError message={error ? errorMessage(error) : null} />
        {hasHistory ? (
          <>
            <p className="text-sm text-muted-foreground">
              {current.active ? m.challenge_keep_text() : m.challenge_keep_text_inactive()}
            </p>
            {current.active && (
              <Button
                variant="outline"
                size="lg"
                disabled={deactivate.isPending}
                onClick={() => deactivate.mutate()}
              >
                {m.challenge_deactivate()}
              </Button>
            )}
          </>
        ) : confirming ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{m.challenge_delete_text()}</p>
            <Button
              variant="destructive"
              size="lg"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              {m.challenge_delete_confirm()}
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setConfirming(false)}>
              {m.parent_cancel()}
            </Button>
          </div>
        ) : (
          <Button variant="outline" size="lg" onClick={() => setConfirming(true)}>
            {m.challenge_delete_submit()}
          </Button>
        )}
      </section>
    </>
  )
}
