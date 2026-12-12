import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, redirect, useRouter } from '@tanstack/react-router'
import { SignUpForm } from '#/components/auth-forms'
import { AuthShell } from '#/components/auth-shell'
import { viewerQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/inscription')({
  beforeLoad: async ({ context }) => {
    const viewer = await context.queryClient.fetchQuery(viewerQuery)
    if (viewer.user) throw redirect({ to: '/parent' })
  },
  head: () => ({ meta: [{ title: `${m.auth_signup_title()} · ${m.app_name()}` }] }),
  component: SignUpPage,
})

function SignUpPage() {
  const queryClient = useQueryClient()
  const router = useRouter()

  return (
    <AuthShell title={m.auth_signup_title()} subtitle={m.auth_signup_subtitle()}>
      <SignUpForm
        onSuccess={async () => {
          queryClient.clear()
          await router.navigate({ to: '/parent/bienvenue' })
        }}
      />
      <p className="text-center text-muted-foreground">
        {m.auth_has_account()}{' '}
        <Link to="/connexion" className="font-semibold text-primary underline-offset-4 hover:underline">
          {m.auth_signin_link()}
        </Link>
      </p>
    </AuthShell>
  )
}
