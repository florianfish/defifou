import { useForm } from '@tanstack/react-form'
import { useState } from 'react'
import { AvatarPicker } from '#/components/avatar-picker'
import { FormError, FormField, fieldClass, firstError } from '#/components/form-field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { errorMessage } from '#/lib/app-errors'
import type { ChildAvatar } from '#/lib/avatars'
import { childSchema } from '#/lib/schemas'
import { m } from '#/paraglide/messages'

type ChildValues = { name: string; avatar: ChildAvatar }

export function ChildForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: ChildValues
  submitLabel: string
  onSubmit: (values: ChildValues) => Promise<void>
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm({
    defaultValues: initial ?? ({ name: '', avatar: '🦊' } as ChildValues),
    validators: { onChange: childSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      try {
        await onSubmit(childSchema.parse(value))
      } catch (e) {
        setFormError(errorMessage(e))
      }
    },
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <form.Field name="name">
        {(field) => {
          const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
          return (
            <FormField id="child-name" label={m.child_name_label()} hint={m.child_name_hint()} error={error}>
              <Input
                id="child-name"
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
      <form.Field name="avatar">
        {(field) => (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-base font-medium">{m.child_avatar_label()}</legend>
            <AvatarPicker value={field.state.value} onChange={field.handleChange} />
          </fieldset>
        )}
      </form.Field>
      <FormError message={formError} />
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" size="xl" disabled={isSubmitting}>
            {submitLabel}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
