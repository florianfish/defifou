import { useForm } from '@tanstack/react-form'
import { useState } from 'react'
import { FormError, FormField, fieldClass, firstError } from '#/components/form-field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { authClient } from '#/lib/auth-client'
import { signInSchema, signUpSchema } from '#/lib/schemas'
import { m } from '#/paraglide/messages'

type AuthError = { status?: number; code?: string } | null | undefined

function signUpErrorMessage(error: AuthError): string {
  // Le hook `user.create.before` de `auth.ts` renvoie 403 hors liste autorisée et hors invitation.
  if (error?.code === 'SIGNUP_CLOSED') return m.auth_signup_closed()
  if (error?.code === 'USER_ALREADY_EXISTS' || error?.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL')
    return m.auth_error_email_taken()
  if (error?.status === 429) return m.auth_error_rate_limited()
  return m.auth_error_generic()
}

function signInErrorMessage(error: AuthError): string {
  if (error?.status === 401 || error?.code === 'INVALID_EMAIL_OR_PASSWORD') return m.auth_error_credentials()
  if (error?.status === 429) return m.auth_error_rate_limited()
  return m.auth_error_generic()
}

export function SignInForm({ onSuccess }: { onSuccess: () => Promise<void> | void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onChange: signInSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      const { email, password } = signInSchema.parse(value)
      const { error } = await authClient.signIn.email({ email, password })
      if (error) return setFormError(signInErrorMessage(error))
      await onSuccess()
    },
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <form.Field name="email">
        {(field) => {
          const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
          return (
            <FormField id="signin-email" label={m.auth_email_label()} error={error}>
              <Input
                id="signin-email"
                type="email"
                autoComplete="email"
                inputMode="email"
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
      <form.Field name="password">
        {(field) => {
          const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
          return (
            <FormField id="signin-password" label={m.auth_password_label()} error={error}>
              <Input
                id="signin-password"
                type="password"
                autoComplete="current-password"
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
          <Button type="submit" size="xl" disabled={isSubmitting}>
            {isSubmitting ? m.auth_signin_pending() : m.auth_signin_submit()}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}

/**
 * Création de compte parent. `lockedEmail` : e-mail imposé (invitation du co-parent), non modifiable.
 */
export function SignUpForm({
  lockedEmail,
  onSuccess,
}: {
  lockedEmail?: string
  onSuccess: () => Promise<void> | void
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm({
    defaultValues: { name: '', email: lockedEmail ?? '', password: '' },
    validators: { onChange: signUpSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      const data = signUpSchema.parse({ ...value, email: lockedEmail ?? value.email })
      const { error } = await authClient.signUp.email(data)
      if (error) return setFormError(signUpErrorMessage(error))
      await onSuccess()
    },
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <form.Field name="name">
        {(field) => {
          const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
          return (
            <FormField id="signup-name" label={m.auth_name_label()} error={error}>
              <Input
                id="signup-name"
                autoComplete="given-name"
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
      <form.Field name="email">
        {(field) => {
          const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
          return (
            <FormField
              id="signup-email"
              label={m.auth_email_label()}
              hint={lockedEmail ? m.auth_email_locked_hint() : undefined}
              error={error}
            >
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                className={fieldClass}
                value={field.state.value}
                readOnly={Boolean(lockedEmail)}
                aria-readonly={Boolean(lockedEmail)}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                aria-invalid={Boolean(error)}
              />
            </FormField>
          )
        }}
      </form.Field>
      <form.Field name="password">
        {(field) => {
          const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
          return (
            <FormField
              id="signup-password"
              label={m.auth_password_label()}
              hint={m.auth_password_hint()}
              error={error}
            >
              <Input
                id="signup-password"
                type="password"
                autoComplete="new-password"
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
          <Button type="submit" size="xl" disabled={isSubmitting}>
            {isSubmitting ? m.auth_signup_pending() : m.auth_signup_submit()}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
