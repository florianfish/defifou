import { useForm } from '@tanstack/react-form'
import { useState } from 'react'
import { FormError, FormField, fieldClass, firstError } from '#/components/form-field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import type { Calibration } from '#/core/settings-overrides'
import { errorMessage } from '#/lib/app-errors'
import { calibrationSchema } from '#/lib/schemas'
import { m } from '#/paraglide/messages'

type Key = keyof Calibration

const groups: { title: () => string; hint: () => string; fields: { key: Key; label: () => string }[] }[] = [
  {
    title: m.settings_gains_title,
    hint: m.settings_gains_hint,
    fields: [
      { key: 'gain1', label: m.settings_difficulty_easy },
      { key: 'gain2', label: m.settings_difficulty_medium },
      { key: 'gain3', label: m.settings_difficulty_hard },
    ],
  },
  {
    title: m.settings_decay_title,
    hint: m.settings_decay_hint,
    fields: [
      { key: 'graceDays', label: m.settings_grace_label },
      { key: 'decayPerDay', label: m.settings_decay_label },
    ],
  },
  {
    title: m.settings_screen_title,
    hint: m.settings_screen_hint,
    fields: [
      { key: 'screen1', label: m.settings_difficulty_easy },
      { key: 'screen2', label: m.settings_difficulty_medium },
      { key: 'screen3', label: m.settings_difficulty_hard },
      { key: 'screenDailyCap', label: m.settings_screen_cap_label },
    ],
  },
]

/** Calibrage du foyer. Seules les valeurs différentes des défauts sont enregistrées (côté serveur). */
export function CalibrationForm({
  initial,
  onSubmit,
}: {
  initial: Calibration
  onSubmit: (values: Calibration) => Promise<void>
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const form = useForm({
    defaultValues: initial,
    validators: { onChange: calibrationSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      try {
        await onSubmit(calibrationSchema.parse(value))
        setSaved(true)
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
      {groups.map((group) => (
        <fieldset key={group.fields[0]?.key} className="flex flex-col gap-3">
          <legend className="text-base font-semibold">{group.title()}</legend>
          <p className="-mt-1 text-sm text-muted-foreground">{group.hint()}</p>
          <div className="grid grid-cols-2 gap-3">
            {group.fields.map(({ key, label }) => (
              <form.Field key={key} name={key}>
                {(field) => {
                  const error = firstError(field.state.meta.errors)
                  const id = `calibration-${key}`
                  return (
                    <FormField id={id} label={label()} error={error}>
                      <Input
                        id={id}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        className={fieldClass}
                        value={Number.isNaN(field.state.value) ? '' : field.state.value}
                        onChange={(e) => {
                          setSaved(false)
                          field.handleChange(e.target.valueAsNumber)
                        }}
                        onBlur={field.handleBlur}
                        aria-invalid={Boolean(error)}
                      />
                    </FormField>
                  )
                }}
              </form.Field>
            ))}
          </div>
        </fieldset>
      ))}
      <FormError message={formError} />
      {saved && (
        <p role="status" className="text-sm font-medium text-success">
          {m.settings_saved()}
        </p>
      )}
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {m.settings_calibration_submit()}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
