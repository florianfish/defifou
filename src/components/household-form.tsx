import { useForm } from '@tanstack/react-form'
import { useEffect, useState } from 'react'
import { FormError, FormField, fieldClass, firstError } from '#/components/form-field'
import { detectTimeZone, TimezoneSelect } from '#/components/timezone-select'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { errorMessage } from '#/lib/app-errors'
import { householdSchema } from '#/lib/schemas'
import { m } from '#/paraglide/messages'

type HouseholdValues = { name: string; timezone: string }

/**
 * Nom et fuseau du foyer. Sans `initial`, le fuseau est détecté dans le navigateur au montage.
 */
export function HouseholdForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: HouseholdValues
  submitLabel: string
  onSubmit: (values: HouseholdValues) => Promise<void>
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const form = useForm({
    defaultValues: initial ?? { name: '', timezone: 'Europe/Paris' },
    validators: { onChange: householdSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      setSaved(false)
      try {
        await onSubmit(householdSchema.parse(value))
        setSaved(true)
      } catch (e) {
        setFormError(errorMessage(e))
      }
    },
  })

  useEffect(() => {
    if (!initial) form.setFieldValue('timezone', detectTimeZone())
  }, [initial, form])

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
            <FormField id="household-name" label={m.household_name_label()} error={error}>
              <Input
                id="household-name"
                placeholder={m.household_name_placeholder()}
                className={fieldClass}
                value={field.state.value}
                onChange={(e) => {
                  setSaved(false)
                  field.handleChange(e.target.value)
                }}
                onBlur={field.handleBlur}
                aria-invalid={Boolean(error)}
              />
            </FormField>
          )
        }}
      </form.Field>
      <form.Field name="timezone">
        {(field) => (
          <FormField
            id="household-timezone"
            label={m.household_timezone_label()}
            hint={m.household_timezone_hint()}
            error={firstError(field.state.meta.errors)}
          >
            <TimezoneSelect
              id="household-timezone"
              value={field.state.value}
              onChange={(tz) => {
                setSaved(false)
                field.handleChange(tz)
              }}
              onBlur={field.handleBlur}
            />
          </FormField>
        )}
      </form.Field>
      <FormError message={formError} />
      {saved && initial && (
        <p role="status" className="text-sm font-medium text-success">
          {m.settings_saved()}
        </p>
      )}
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" size={initial ? 'lg' : 'xl'} disabled={isSubmitting}>
            {submitLabel}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
