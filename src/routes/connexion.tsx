import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, redirect, useRouter } from '@tanstack/react-router'
import { z } from 'zod'
import { SignInForm } from '#/components/auth-forms'
import { AuthShell } from '#/components/auth-shell'
import { safeRedirect, viewerQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/connexion')({
  validateSearch: z.object({ redirect: z.string().optional() }),
  beforeLoad: async ({ context, search }) => {
    const viewer = await context.queryClient.fetchQuery(viewerQuery)
    if (viewer.user) throw redirect({ href: safeRedirect(search.redirect) ?? '/parent' })
  },
  head: () => ({ meta: [{ title: `${m.auth_signin_title()} · ${m.app_name()}` }] }),
  component: SignInPage,
})

function SignInPage() {
  const { redirect: target } = Route.useSearch()
  const queryClient = useQueryClient()
  const router = useRouter()

  return (
    <AuthShell title={m.auth_signin_title()} subtitle={m.auth_signin_subtitle()}>
      <SignInForm
        onSuccess={async () => {
          queryClient.clear()
          // `/parent` redirige vers `/parent/bienvenue` si le parent n'a pas encore de foyer.
          await router.navigate({ href: safeRedirect(target) ?? '/parent' })
        }}
      />
      <p className="text-center text-muted-foreground">
        {m.auth_no_account()}{' '}
        <Link to="/inscription" className="font-semibold text-primary underline-offset-4 hover:underline">
          {m.auth_signup_link()}
        </Link>
      </p>
    </AuthShell>
  )
}
