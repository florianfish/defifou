import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { FormError } from '#/components/form-field'
import { Illustration } from '#/components/illustration'
import {
  difficultyLabel,
  pointsLabel,
  recurrenceSummary,
  timerLabel,
} from '#/components/parent/challenge-labels'
import { ChallengeNotFound } from '#/components/parent/challenge-not-found'
import { SoftLimitNotice } from '#/components/parent/soft-limit-notice'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { Switch } from '#/components/ui/switch'
import { errorMessage } from '#/lib/app-errors'
import { loadChallenges } from '#/lib/challenges-loader'
import { challengesQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { setChallengeActive } from '#/server/challenges'

export const Route = createFileRoute('/parent/enfants/$childId_/defis/')({
  loader: ({ context, params }) => loadChallenges(context.queryClient, params.childId),
  head: () => ({ meta: [{ title: `${m.challenge_list_title()} · ${m.app_name()}` }] }),
  notFoundComponent: ChallengeNotFound,
  component: ChallengesPage,
})

type ChallengeRow = Awaited<ReturnType<typeof loadChallenges>>['challenges'][number]

function ChallengesPage() {
  const { childId } = Route.useParams()
  const { data } = useSuspenseQuery(challengesQuery(childId))
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<number | null>(null)

  const active = data.challenges.filter((c) => c.active)
  const inactive = data.challenges.filter((c) => !c.active)

  const toggle = useMutation({
    mutationFn: (vars: { challengeId: string; active: boolean }) =>
      setChallengeActive({ data: { childId, ...vars } }),
    onSuccess: async (result, vars) => {
      setNotice(vars.active && result.overSoftLimit ? result.activeCount : null)
      await queryClient.invalidateQueries({ queryKey: challengesQuery(childId).queryKey })
    },
  })

  const card = (c: ChallengeRow) => (
    <li key={c.id}>
      <Card className={cn('flex-row items-center gap-3 px-4 py-3', !c.active && 'bg-muted/60')}>
        <Link
          to="/parent/enfants/$childId/defis/$challengeId"
          params={{ childId, challengeId: c.id }}
          className="flex min-h-12 flex-1 items-center gap-3 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className={cn('text-3xl', !c.active && 'opacity-50')} aria-hidden="true">
            {c.emoji}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={cn('font-semibold leading-snug', !c.active && 'text-muted-foreground')}>
              {c.title}
            </span>
            <span className="text-sm text-muted-foreground">
              {difficultyLabel(c.difficulty)} · {pointsLabel(data.gains[c.difficulty])}
            </span>
            <span className="text-sm text-muted-foreground">
              {recurrenceSummary(c)}
              {c.timerMinutes !== null && ` · ⏱ ${timerLabel(c.timerMinutes)}`}
            </span>
          </span>
        </Link>
        <Switch
          checked={c.active}
          disabled={toggle.isPending}
          aria-label={m.challenge_active_toggle({ title: c.title })}
          onCheckedChange={(checked) => toggle.mutate({ challengeId: c.id, active: checked })}
          size="lg"
        />
      </Card>
    </li>
  )

  return (
    <>
      <Link
        to="/parent/enfants/$childId"
        params={{ childId }}
        className="min-h-12 self-start py-3 text-muted-foreground"
      >
        ← {data.child.name}
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
          <span aria-hidden="true">{data.child.avatar}</span>
          {m.challenge_list_heading({ name: data.child.name })}
        </h1>
        <p className="text-sm text-muted-foreground">
          {m.challenge_list_hint({ limit: data.softActiveLimit })}
        </p>
      </header>

      {notice !== null && (
        <SoftLimitNotice count={notice} limit={data.softActiveLimit} name={data.child.name} />
      )}
      <FormError message={toggle.error ? errorMessage(toggle.error) : null} />

      <div className="flex flex-col gap-3">
        <Button asChild size="xl">
          <Link to="/parent/enfants/$childId/defis/bibliotheque" params={{ childId }}>
            📚 {m.challenge_add_from_library()}
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link to="/parent/enfants/$childId/defis/nouveau" params={{ childId }}>
            ＋ {m.challenge_create_custom()}
          </Link>
        </Button>
      </div>

      {data.challenges.length === 0 ? (
        <Card className="items-center gap-3 px-6 py-8 text-center">
          <Illustration name="empty" className="w-40" />
          <p className="text-muted-foreground">{m.challenge_list_empty({ name: data.child.name })}</p>
        </Card>
      ) : (
        <>
          <section aria-labelledby="active-title" className="flex flex-col gap-3">
            <h2 id="active-title" className="text-xl font-semibold">
              {m.challenge_section_active({ count: active.length })}
            </h2>
            {active.length === 0 ? (
              <p className="text-sm text-muted-foreground">{m.challenge_section_active_empty()}</p>
            ) : (
              <ul className="flex flex-col gap-3">{active.map(card)}</ul>
            )}
          </section>
          {inactive.length > 0 && (
            <section aria-labelledby="inactive-title" className="flex flex-col gap-3">
              <h2 id="inactive-title" className="text-xl font-semibold">
                {m.challenge_section_inactive({ count: inactive.length })}
              </h2>
              <ul className="flex flex-col gap-3">{inactive.map(card)}</ul>
            </section>
          )}
        </>
      )}
    </>
  )
}
