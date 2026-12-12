import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { HouseholdForm } from '#/components/household-form'
import { viewerQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'
import { createHousehold } from '#/server/household'

/** Onboarding : création du foyer (MVP : un parent appartient à un seul foyer). */
export const Route = createFileRoute('/parent/bienvenue')({
  beforeLoad: ({ context }) => {
    if (context.householdId) throw redirect({ to: '/parent' })
  },
  head: () => ({ meta: [{ title: `${m.household_welcome_title()} · ${m.app_name()}` }] }),
  component: WelcomePage,
})

function WelcomePage() {
  const { user } = Route.useRouteContext()
  const queryClient = useQueryClient()
  const router = useRouter()

  return (
    <>
      <header className="flex flex-col gap-2">
        <span className="text-5xl" aria-hidden="true">
          🏡
        </span>
        <h1 className="text-3xl font-bold tracking-tight">{m.household_welcome_title()}</h1>
        <p className="text-lg text-muted-foreground">{m.household_welcome_subtitle({ name: user.name })}</p>
      </header>
      <HouseholdForm
        submitLabel={m.household_create_submit()}
        onSubmit={async (data) => {
          await createHousehold({ data })
          await queryClient.invalidateQueries({ queryKey: viewerQuery.queryKey })
          await router.navigate({ to: '/parent' })
        }}
      />
      <p className="text-sm text-muted-foreground">{m.household_welcome_invited_hint()}</p>
    </>
  )
}
