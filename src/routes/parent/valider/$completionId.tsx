import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { useState } from 'react'
import { Illustration } from '#/components/illustration'
import { ChallengeNotFound } from '#/components/parent/challenge-not-found'
import { childTint } from '#/components/parent/child-tint'
import { type Outcome, ValidationCard } from '#/components/parent/validation-card'
import { type Settled, SettledPanel } from '#/components/parent/validation-queue'
import { Button } from '#/components/ui/button'
import { childrenQuery, completionQuery, pendingCompletionsQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'

/**
 * Écran d'une déclaration, cible du tap sur la notification (iOS n'affiche pas de boutons
 * d'action) : un tap pour ouvrir, un tap pour valider.
 */
export const Route = createFileRoute('/parent/valider/$completionId')({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(childrenQuery)
    try {
      await context.queryClient.ensureQueryData(completionQuery(params.completionId))
    } catch {
      // Autre foyer, identifiant invalide ou completion supprimée.
      throw notFound()
    }
  },
  head: () => ({ meta: [{ title: `${m.validation_page_title()} · ${m.app_name()}` }] }),
  notFoundComponent: ChallengeNotFound,
  component: ValidatePage,
})

function ValidatePage() {
  const { completionId } = Route.useParams()
  // Une instance par completion : « Défi suivant » repart d'un état vierge.
  return <ValidateCompletion key={completionId} completionId={completionId} />
}

function ValidateCompletion({ completionId }: { completionId: string }) {
  const queryClient = useQueryClient()
  const { data: item } = useSuspenseQuery(completionQuery(completionId))
  const { data: children } = useSuspenseQuery(childrenQuery)
  const [outcome, setOutcome] = useState<Settled | null>(null)
  // Après la décision : la file à jour, pour proposer le défi suivant.
  const { data: pending } = useQuery({ ...pendingCompletionsQuery, enabled: outcome !== null })
  const next = pending?.items.find((p) => p.id !== completionId)

  const finish = (value: Settled) => {
    setOutcome(value)
    void queryClient.invalidateQueries({ queryKey: ['completions'] })
  }

  const handledMessage =
    item.status === 'validated'
      ? m.validation_already_validated({ name: item.handledBy ?? m.validation_someone() })
      : m.validation_already_refused({ name: item.handledBy ?? m.validation_someone() })
  const settled: Settled | null =
    outcome ?? (item.status === 'pending' ? null : { kind: 'handled', message: handledMessage })

  return (
    <>
      <Link to="/parent" className="min-h-12 self-start py-3 text-muted-foreground">
        ← {m.parent_back()}
      </Link>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center lg:gap-12">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
          <h1 className="text-3xl font-extrabold">{m.validation_page_title()}</h1>
          {settled ? (
            <>
              <SettledPanel item={item} settled={settled} className="md:p-7" />
              {item.status !== 'pending' && item.parentNote && (
                <p className="rounded-xl bg-nuage px-4 py-3 italic">
                  💬 {m.validation_note_quote({ note: item.parentNote })}
                </p>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                {next && (
                  <Button asChild size="xl" className="sm:flex-1">
                    <Link to="/parent/valider/$completionId" params={{ completionId: next.id }}>
                      {m.validation_next()} →
                    </Link>
                  </Button>
                )}
                <Button asChild size="xl" variant={next ? 'outline' : 'default'} className="sm:flex-1">
                  <Link to="/parent">{m.validation_back_dashboard()}</Link>
                </Button>
              </div>
            </>
          ) : (
            <ValidationCard
              large
              item={item}
              gains={item.gains}
              tint={childTint(children.findIndex((c) => c.id === item.child.id))}
              onSettled={(kind: Outcome) =>
                finish(kind === 'validated' ? { kind: 'validated' } : { kind: 'refused' })
              }
              onAlreadyHandled={(message) => finish({ kind: 'handled', message })}
            />
          )}
        </div>
        <Illustration
          name={settled?.kind === 'validated' ? 'celebrate' : 'validate'}
          className="hidden w-full lg:block"
        />
      </div>
    </>
  )
}
