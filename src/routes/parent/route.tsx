import { createFileRoute, Link, Outlet, redirect } from '@tanstack/react-router'
import { CircleLogo } from '#/components/circle-logo'
import { Button } from '#/components/ui/button'
import { viewerQuery } from '#/lib/queries'
import { useSignOut } from '#/lib/use-sign-out'
import { m } from '#/paraglide/messages'

const WELCOME_PATH = '/parent/bienvenue'

/** Layout de l'espace parent : session obligatoire, et foyer obligatoire hors onboarding. */
export const Route = createFileRoute('/parent')({
  beforeLoad: async ({ context, location }) => {
    const viewer = await context.queryClient.fetchQuery(viewerQuery)
    if (!viewer.user) throw redirect({ to: '/connexion', search: { redirect: location.href } })
    if (!viewer.householdId && location.pathname !== WELCOME_PATH) throw redirect({ to: WELCOME_PATH })
    return { user: viewer.user, householdId: viewer.householdId }
  },
  component: ParentLayout,
})

function ParentLayout() {
  const { householdId } = Route.useRouteContext()
  const signOut = useSignOut()

  return (
    <div className="flex min-h-dvh w-full flex-col">
      <header className="band px-4 pt-3 pb-10 md:px-8">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2">
          <Link to="/parent" className="flex min-h-12 items-center gap-2">
            <CircleLogo className="size-9" />
            <span className="font-display text-xl font-extrabold">{m.app_name()}</span>
          </Link>
          <nav className="flex items-center gap-1">
            {householdId && (
              <Button asChild variant="onBand" size="lg" className="px-3">
                <Link to="/parent/reglages" activeProps={{ className: 'bg-nuage/30' }}>
                  <span aria-hidden="true">⚙️</span>
                  <span className="sr-only sm:not-sr-only">{m.settings_nav()}</span>
                </Link>
              </Button>
            )}
            <Button variant="onBand" size="lg" className="px-3" onClick={() => void signOut()}>
              {m.auth_signout()}
            </Button>
          </nav>
        </div>
      </header>
      <main className="sheet flex flex-1 flex-col px-4 pt-7 pb-12 md:px-8">
        <div className="mx-auto flex w-full max-w-md flex-col gap-7 md:max-w-2xl lg:max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
