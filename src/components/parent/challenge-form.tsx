import { useForm } from '@tanstack/react-form'
import { type ReactNode, useState } from 'react'
import { FormError, FormField, fieldClass, firstError } from '#/components/form-field'
import {
  DIFFICULTIES,
  dayLetters,
  dayNames,
  difficultyLabel,
  pointsLabel,
  recurrenceTypeLabel,
} from '#/components/parent/challenge-labels'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Switch } from '#/components/ui/switch'
import {
  normalizeRecurrence,
  RECURRENCES,
  TIMER_MINUTES_MAX,
  TIMES_PER_WEEK_MAX,
  toggleDay,
  WEEK_DAY_INDEXES,
} from '#/core/recurrence'
import { type Recurrence, WEEKDAYS_MASK } from '#/core/schedule'
import type { Difficulty } from '#/core/settings'
import { errorMessage } from '#/lib/app-errors'
import { type ChallengeInput, challengeFormSchema } from '#/lib/schemas'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** Emojis fréquents proposés en un tap (saisie libre possible en plus). */
const FREQUENT_EMOJIS = [
  '⭐',
  '👕',
  '🪥',
  '🛏️',
  '🎒',
  '📚',
  '✏️',
  '🍽️',
  '🧹',
  '🧸',
  '🚿',
  '⏰',
  '🐶',
  '💪',
  '😊',
  '🎨',
]

const DEFAULT_TIMER = 10

/** Valeurs du formulaire : tous les champs de récurrence restent en mémoire quand on change de type. */
interface FormValues {
  title: string
  emoji: string
  difficulty: Difficulty
  recurrence: Recurrence
  daysMask: number
  timesPerWeek: number
  date: string
  timerEnabled: boolean
  timerMinutes: number
}

/** Valeurs initiales (défi existant ou défi type de la bibliothèque). */
export type ChallengeFormInitial = Omit<ChallengeInput, 'libraryKey'>

function toFormValues(initial: ChallengeFormInitial | undefined, today: string): FormValues {
  return {
    title: initial?.title ?? '',
    emoji: initial?.emoji ?? '⭐',
    difficulty: initial?.difficulty ?? 1,
    recurrence: initial?.recurrence ?? 'daily',
    daysMask: initial?.daysMask ?? WEEKDAYS_MASK,
    timesPerWeek: initial?.timesPerWeek ?? 3,
    date: initial?.date ?? today,
    timerEnabled: initial?.timerMinutes != null,
    timerMinutes: initial?.timerMinutes ?? DEFAULT_TIMER,
  }
}

/** Données envoyées au serveur : seuls les champs utiles au type de récurrence sont gardés. */
function toPayload(values: FormValues, libraryKey: string | null) {
  return {
    title: values.title,
    emoji: values.emoji,
    difficulty: values.difficulty,
    ...normalizeRecurrence({
      recurrence: values.recurrence,
      daysMask: values.daysMask,
      timesPerWeek: values.timesPerWeek,
      date: values.date || null,
    }),
    timerMinutes: values.timerEnabled ? values.timerMinutes : null,
    libraryKey,
  }
}

const segmentClass = (selected: boolean) =>
  cn(
    'flex min-h-12 flex-col items-center justify-center rounded-lg border-2 px-2 py-2 text-center transition-colors',
    selected
      ? 'border-primary bg-secondary text-secondary-foreground'
      : 'border-border bg-card hover:bg-muted',
  )

export function ChallengeForm({
  initial,
  libraryKey = null,
  today,
  gains,
  submitLabel,
  notice,
  onSubmit,
}: {
  initial?: ChallengeFormInitial
  libraryKey?: string | null
  /** Jour local du foyer : date minimale d'un défi ponctuel. */
  today: string
  /** Points gagnés par difficulté (réglages résolus du foyer). */
  gains: Record<Difficulty, number>
  submitLabel: string
  /** Avertissement souple affiché au-dessus du bouton (ne bloque pas). */
  notice?: ReactNode
  onSubmit: (values: ChallengeInput) => Promise<void>
}) {
  const [formError, setFormError] = useState<string | null>(null)
  // Un défi ponctuel déjà passé reste modifiable sans changer sa date.
  const minDate = initial?.date && initial.date < today ? initial.date : today
  const schema = challengeFormSchema(minDate)

  const form = useForm({
    defaultValues: toFormValues(initial, today),
    validators: {
      onChange: ({ value }) => {
        const result = schema.safeParse(toPayload(value, libraryKey))
        if (result.success) return undefined
        const fields: Record<string, string> = {}
        for (const issue of result.error.issues) {
          const key = String(issue.path[0] ?? '')
          fields[key] ??= issue.message
        }
        return { fields }
      },
    },
    onSubmit: async ({ value }) => {
      setFormError(null)
      const result = schema.safeParse(toPayload(value, libraryKey))
      if (!result.success) return
      try {
        await onSubmit(result.data)
      } catch (e) {
        setFormError(errorMessage(e))
      }
    },
  })

  const fieldError = (meta: { isTouched: boolean; errors: readonly unknown[] }, submitted: boolean) =>
    meta.isTouched || submitted ? firstError(meta.errors) : undefined

  return (
    <form
      noValidate
      className="flex flex-col gap-7"
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <form.Subscribe selector={(s) => s.submissionAttempts > 0}>
        {(submitted) => (
          <>
            <form.Field name="title">
              {(field) => {
                const error = fieldError(field.state.meta, submitted)
                return (
                  <FormField
                    id="challenge-title"
                    label={m.challenge_title_label()}
                    hint={m.challenge_title_hint()}
                    error={error}
                  >
                    <Input
                      id="challenge-title"
                      autoComplete="off"
                      maxLength={60}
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

            <form.Field name="emoji">
              {(field) => {
                const error = fieldError(field.state.meta, submitted)
                return (
                  <fieldset className="flex flex-col gap-3">
                    <legend className="mb-3 text-base font-medium">{m.challenge_emoji_label()}</legend>
                    <div
                      role="radiogroup"
                      aria-label={m.challenge_emoji_label()}
                      className="grid grid-cols-6 gap-1.5 min-[400px]:grid-cols-8"
                    >
                      {FREQUENT_EMOJIS.map((emoji) => {
                        const selected = emoji === field.state.value
                        return (
                          // biome-ignore lint/a11y/useSemanticElements: grille d'emojis plus lisible qu'une liste de boutons radio natifs
                          <button
                            key={emoji}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => field.handleChange(emoji)}
                            className={cn(
                              'flex aspect-square min-h-11 items-center justify-center rounded-lg border-2 bg-card text-2xl transition-colors',
                              selected
                                ? 'border-primary bg-secondary'
                                : 'border-transparent hover:border-border',
                            )}
                          >
                            {emoji}
                          </button>
                        )
                      })}
                    </div>
                    <FormField id="challenge-emoji" label={m.challenge_emoji_custom_label()} error={error}>
                      <Input
                        id="challenge-emoji"
                        autoComplete="off"
                        maxLength={16}
                        className={cn(fieldClass, 'w-24 text-center text-2xl md:text-2xl')}
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                        aria-invalid={Boolean(error)}
                      />
                    </FormField>
                  </fieldset>
                )
              }}
            </form.Field>

            <form.Field name="difficulty">
              {(field) => (
                <fieldset className="flex flex-col gap-3">
                  <legend className="mb-3 text-base font-medium">{m.challenge_difficulty_label()}</legend>
                  <div
                    role="radiogroup"
                    aria-label={m.challenge_difficulty_label()}
                    className="grid grid-cols-3 gap-2"
                  >
                    {DIFFICULTIES.map((d) => (
                      // biome-ignore lint/a11y/useSemanticElements: contrôle segmenté, plus lisible que des radios natifs
                      <button
                        key={d}
                        type="button"
                        role="radio"
                        aria-checked={field.state.value === d}
                        onClick={() => field.handleChange(d)}
                        className={segmentClass(field.state.value === d)}
                      >
                        <span className="font-semibold">{difficultyLabel(d)}</span>
                        <span className="text-sm text-muted-foreground">{pointsLabel(gains[d])}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
            </form.Field>

            <fieldset className="flex flex-col gap-4">
              <legend className="mb-3 text-base font-medium">{m.challenge_recurrence_label()}</legend>
              <form.Field name="recurrence">
                {(field) => (
                  <div
                    role="radiogroup"
                    aria-label={m.challenge_recurrence_label()}
                    className="grid grid-cols-2 gap-2"
                  >
                    {RECURRENCES.map((r) => (
                      // biome-ignore lint/a11y/useSemanticElements: contrôle segmenté, plus lisible que des radios natifs
                      <button
                        key={r}
                        type="button"
                        role="radio"
                        aria-checked={field.state.value === r}
                        onClick={() => field.handleChange(r)}
                        className={cn(segmentClass(field.state.value === r), 'font-medium')}
                      >
                        {recurrenceTypeLabel(r)}
                      </button>
                    ))}
                  </div>
                )}
              </form.Field>

              <form.Subscribe selector={(s) => s.values.recurrence}>
                {(recurrence) => (
                  <>
                    {recurrence === 'weekdays' && (
                      <form.Field name="daysMask">
                        {(field) => {
                          const error = firstError(field.state.meta.errors)
                          const names = dayNames()
                          const letters = dayLetters()
                          return (
                            <div className="flex flex-col gap-2">
                              <div className="flex justify-between gap-1">
                                {WEEK_DAY_INDEXES.map((d) => {
                                  const on = (field.state.value & (1 << d)) !== 0
                                  return (
                                    <button
                                      key={d}
                                      type="button"
                                      aria-pressed={on}
                                      aria-label={names[d]}
                                      onClick={() => field.handleChange(toggleDay(field.state.value, d))}
                                      className={cn(
                                        'flex size-11 items-center justify-center rounded-full border-2 font-semibold transition-colors',
                                        on
                                          ? 'border-primary bg-primary text-primary-foreground'
                                          : 'border-border bg-card hover:bg-muted',
                                      )}
                                    >
                                      {letters[d]}
                                    </button>
                                  )
                                })}
                              </div>
                              {error && (
                                <p role="alert" className="text-sm font-medium text-destructive">
                                  {error}
                                </p>
                              )}
                            </div>
                          )
                        }}
                      </form.Field>
                    )}

                    {recurrence === 'weekly' && (
                      <form.Field name="timesPerWeek">
                        {(field) => (
                          <div className="flex items-center gap-3">
                            <Button
                              type="button"
                              variant="outline"
                              size="lg"
                              className="w-12 px-0 text-xl"
                              aria-label={m.challenge_times_less()}
                              disabled={field.state.value <= 1}
                              onClick={() => field.handleChange(Math.max(1, field.state.value - 1))}
                            >
                              −
                            </Button>
                            <output aria-live="polite" className="min-w-8 text-center text-2xl font-bold">
                              {field.state.value}
                            </output>
                            <Button
                              type="button"
                              variant="outline"
                              size="lg"
                              className="w-12 px-0 text-xl"
                              aria-label={m.challenge_times_more()}
                              disabled={field.state.value >= TIMES_PER_WEEK_MAX}
                              onClick={() =>
                                field.handleChange(Math.min(TIMES_PER_WEEK_MAX, field.state.value + 1))
                              }
                            >
                              +
                            </Button>
                            <span className="text-muted-foreground">{m.challenge_times_suffix()}</span>
                          </div>
                        )}
                      </form.Field>
                    )}

                    {recurrence === 'once' && (
                      <form.Field name="date">
                        {(field) => {
                          const error = firstError(field.state.meta.errors)
                          return (
                            <FormField id="challenge-date" label={m.challenge_date_label()} error={error}>
                              <Input
                                id="challenge-date"
                                type="date"
                                min={minDate}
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
                    )}
                  </>
                )}
              </form.Subscribe>
            </fieldset>

            <div className="flex flex-col gap-3">
              <form.Field name="timerEnabled">
                {(field) => (
                  <label
                    htmlFor="challenge-timer-enabled"
                    className="flex min-h-12 items-center justify-between gap-4"
                  >
                    <span className="flex flex-col">
                      <span className="text-base font-medium">{m.challenge_timer_label()}</span>
                      <span className="text-sm text-muted-foreground">{m.challenge_timer_hint()}</span>
                    </span>
                    <Switch
                      id="challenge-timer-enabled"
                      size="lg"
                      checked={field.state.value}
                      onCheckedChange={field.handleChange}
                    />
                  </label>
                )}
              </form.Field>
              <form.Subscribe selector={(s) => s.values.timerEnabled}>
                {(enabled) =>
                  enabled && (
                    <form.Field name="timerMinutes">
                      {(field) => {
                        const error = firstError(field.state.meta.errors)
                        return (
                          <FormField
                            id="challenge-timer"
                            label={m.challenge_timer_minutes_label()}
                            error={error}
                          >
                            <Input
                              id="challenge-timer"
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={TIMER_MINUTES_MAX}
                              className={cn(fieldClass, 'w-28')}
                              value={Number.isNaN(field.state.value) ? '' : field.state.value}
                              onChange={(e) => field.handleChange(e.target.valueAsNumber)}
                              onBlur={field.handleBlur}
                              aria-invalid={Boolean(error)}
                            />
                          </FormField>
                        )
                      }}
                    </form.Field>
                  )
                }
              </form.Subscribe>
            </div>
          </>
        )}
      </form.Subscribe>

      {notice}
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
