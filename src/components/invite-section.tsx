import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { FormError, FormField, fieldClass, firstError } from '#/components/form-field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { errorMessage } from '#/lib/app-errors'
import { invitationsQuery } from '#/lib/queries'
import { inviteSchema } from '#/lib/schemas'
import { m } from '#/paraglide/messages'
import { createInvitation, revokeInvitation } from '#/server/invitations'

/** Lien d'invitation : affiché une seule fois (seul le hash du jeton est stocké). */
function InviteLink({ url, email }: { url: string; email: string }) {
  const [canShare, setCanShare] = useState(false)
  const [copied, setCopied] = useState(false)
  useEffect(() => setCanShare(typeof navigator.share === 'function'), [])

  async function share() {
    if (canShare) {
      try {
        await navigator.share({ title: m.invite_share_title(), text: m.invite_share_text(), url })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    await navigator.clipboard.writeText(url)
    setCopied(true)
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-secondary p-4 text-secondary-foreground">
      <p className="font-medium">{m.invite_link_ready({ email })}</p>
      <Input
        readOnly
        value={url}
        aria-label={m.invite_link_label()}
        className={fieldClass}
        onFocus={(e) => e.currentTarget.select()}
      />
      <Button size="lg" onClick={() => void share()}>
        {canShare ? m.invite_share() : copied ? m.invite_copied() : m.invite_copy()}
      </Button>
      <p className="text-sm">{m.invite_link_once()}</p>
    </div>
  )
}

export function InviteSection() {
  const queryClient = useQueryClient()
  const { data: invitations } = useSuspenseQuery(invitationsQuery)
  const [created, setCreated] = useState<{ url: string; email: string } | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: { email: '' },
    validators: { onChange: inviteSchema },
    onSubmit: async ({ value, formApi }) => {
      setFormError(null)
      try {
        const data = inviteSchema.parse(value)
        const { token } = await createInvitation({ data })
        setCreated({ url: `${window.location.origin}/invitation/${token}`, email: data.email })
        formApi.reset()
        await queryClient.invalidateQueries({ queryKey: invitationsQuery.queryKey })
      } catch (e) {
        setFormError(errorMessage(e))
      }
    },
  })

  const revoke = useMutation({
    mutationFn: (invitationId: string) => revokeInvitation({ data: { invitationId } }),
    onSuccess: () => {
      setCreated(null)
      return queryClient.invalidateQueries({ queryKey: invitationsQuery.queryKey })
    },
  })

  return (
    <div className="flex flex-col gap-5">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Field name="email">
          {(field) => {
            const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
            return (
              <FormField
                id="invite-email"
                label={m.invite_email_label()}
                hint={m.invite_email_hint()}
                error={error}
              >
                <Input
                  id="invite-email"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  className={fieldClass}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  aria-invalid={Boolean(error)}
                />
              </FormField>
            )
          }}
        </form.Field>
        <FormError message={formError} />
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {m.invite_submit()}
            </Button>
          )}
        </form.Subscribe>
      </form>

      {created && <InviteLink url={created.url} email={created.email} />}

      {invitations.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">{m.invite_pending_title()}</h3>
          <FormError message={revoke.error ? errorMessage(revoke.error) : null} />
          <ul className="flex flex-col gap-2">
            {invitations.map((inv) => (
              <li
                key={inv.id}
                className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-2"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{inv.email}</span>
                  <span className="text-sm text-muted-foreground">
                    {inv.expired
                      ? m.invite_status_expired()
                      : m.invite_status_until({ date: inv.expiresAt.toLocaleDateString('fr-FR') })}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="lg"
                  className="shrink-0 px-3 text-destructive"
                  disabled={revoke.isPending}
                  onClick={() => revoke.mutate(inv.id)}
                >
                  {m.invite_revoke()}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
