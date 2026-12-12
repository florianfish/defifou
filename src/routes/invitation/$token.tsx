import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { SignUpForm } from '#/components/auth-forms'
import { AuthShell } from '#/components/auth-shell'
import { FormError } from '#/components/form-field'
import { Button } from '#/components/ui/button'
import type { InvitationRefusal } from '#/core/invitation'
import { errorMessage } from '#/lib/app-errors'
import { invitationQuery } from '#/lib/queries'
import { useSignOut } from '#/lib/use-sign-out'
import { m } from '#/paraglide/messages'
import { acceptInvitation } from '#/server/invitations'

export const Route = createFileRoute('/invitation/$token')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(invitationQuery(params.token)),
  head: () => ({
    meta: [
      { title: `${m.invite_page_title()} · ${m.app_name()}` },
      // Le jeton est dans l'URL : ni indexation ni fuite via le Referer.
      { name: 'robots', content: 'noindex' },
      { name: 'referrer', content: 'no-referrer' },
    ],
  }),
  component: InvitationPage,
})

function refusalMessage(refusal: InvitationRefusal, email: string): string {
  switch (refusal) {
    case 'expired':
      return m.invite_error_expired()
    case 'accepted':
      return m.invite_error_accepted()
    case 'email_mismatch':
      return m.invite_wrong_account({ email })
    case 'already_member':
      return m.household_error_already()
  }
}

function InvitationPage() {
  const { token } = Route.useParams()
  const { data: inv } = useSuspenseQuery(invitationQuery(token))
  const queryClient = useQueryClient()
  const router = useRouter()
  const signOut = useSignOut()

  const accept = useMutation({
    mutationFn: () => acceptInvitation({ data: { token } }),
    onSuccess: async () => {
      queryClient.clear()
      await router.navigate({ to: '/parent' })
    },
  })

  if (inv.status === 'not_found') {
    return (
      <AuthShell title={m.invite_page_title()} subtitle={m.invite_error_not_found()}>
        <Button asChild size="lg" variant="outline">
          <Link to="/">{m.back_home()}</Link>
        </Button>
      </AuthShell>
    )
  }

  const title = m.invite_page_heading({ household: inv.householdName })

  if (inv.status !== 'pending') {
    return (
      <AuthShell title={title} subtitle={refusalMessage(inv.status, inv.email)}>
        <Button asChild size="lg" variant="outline">
          <Link to="/parent">{m.parent_space()}</Link>
        </Button>
      </AuthShell>
    )
  }

  // Pas connecté : création du compte avec l'e-mail invité (autorisée par l'invitation en cours).
  if (!inv.viewerEmail) {
    return (
      <AuthShell title={title} subtitle={m.invite_page_signup_intro({ email: inv.email })}>
        <SignUpForm
          lockedEmail={inv.email}
          onSuccess={async () => {
            queryClient.clear()
            await router.invalidate()
          }}
        />
        <p className="text-center text-muted-foreground">
          {m.auth_has_account()}{' '}
          <Link
            to="/connexion"
            search={{ redirect: `/invitation/${token}` }}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            {m.auth_signin_link()}
          </Link>
        </p>
      </AuthShell>
    )
  }

  if (inv.refusal) {
    return (
      <AuthShell title={title} subtitle={refusalMessage(inv.refusal, inv.email)}>
        {inv.refusal === 'email_mismatch' ? (
          <Button size="lg" variant="outline" onClick={() => void signOut({ stay: true })}>
            {m.auth_signout()}
          </Button>
        ) : (
          <Button asChild size="lg" variant="outline">
            <Link to="/parent">{m.parent_space()}</Link>
          </Button>
        )}
      </AuthShell>
    )
  }

  return (
    <AuthShell title={title} subtitle={m.invite_page_accept_intro({ household: inv.householdName })}>
      <FormError message={accept.error ? errorMessage(accept.error) : null} />
      <Button size="xl" disabled={accept.isPending} onClick={() => accept.mutate()}>
        {m.invite_accept()}
      </Button>
    </AuthShell>
  )
}
