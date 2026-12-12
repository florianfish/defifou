import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { FormError, FormField, fieldClass } from '#/components/form-field'
import { Button } from '#/components/ui/button'
import { Card } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import type { RewardStatus, RewardView } from '#/core/progress-input'
import { MAX_CIRCLE } from '#/core/settings'
import { errorMessage } from '#/lib/app-errors'
import { childProgressQuery } from '#/lib/progress-queries'
import { REWARD_CIRCLE_TAKEN, REWARD_LABEL_MAX, rewardSchema } from '#/lib/reward-schemas'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { createReward, deleteReward, setRewardDelivered, updateReward } from '#/server/rewards'

type RewardValues = { circle: number; label: string }

/** Suggestions de paliers (cercle → libellé), proposées tant que le cercle est libre. */
const SUGGESTIONS: { circle: number; label: () => string }[] = [
  { circle: 50, label: m.reward_suggestion_dessert },
  { circle: 100, label: m.reward_suggestion_cinema },
  { circle: 250, label: m.reward_suggestion_weekend },
  { circle: 500, label: m.reward_suggestion_gift },
  { circle: 1000, label: m.reward_suggestion_trip },
]

function rewardError(e: unknown): string {
  return e instanceof Error && e.message === REWARD_CIRCLE_TAKEN
    ? m.reward_error_circle_taken()
    : errorMessage(e)
}

export function RewardStatusChip({ status, circle }: { status: RewardStatus; circle: number }) {
  const styles: Record<RewardStatus, string> = {
    locked: 'bg-muted text-muted-foreground',
    unlocked: 'bg-celebrate/15 text-foreground',
    delivered: 'bg-success/15 text-foreground',
  }
  const text = {
    locked: m.reward_status_locked({ circle }),
    unlocked: m.reward_status_unlocked(),
    delivered: m.reward_status_delivered(),
  }[status]
  return (
    <span className={cn('inline-flex rounded-full px-3 py-1 text-sm font-semibold', styles[status])}>
      {text}
    </span>
  )
}

function RewardForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  resetOnSuccess = false,
}: {
  initial?: RewardValues
  submitLabel: string
  /** Vide le formulaire après succès (ajout). */
  resetOnSuccess?: boolean
  onSubmit: (values: RewardValues) => Promise<void>
  onCancel?: () => void
}) {
  const uid = useId()
  const [circle, setCircle] = useState(initial ? String(initial.circle) : '')
  const [label, setLabel] = useState(initial?.label ?? '')
  const [errors, setErrors] = useState<{ circle?: string; label?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        setFormError(null)
        const parsed = rewardSchema.safeParse({ circle: circle === '' ? Number.NaN : Number(circle), label })
        if (!parsed.success) {
          const next: { circle?: string; label?: string } = {}
          for (const issue of parsed.error.issues) {
            const key = issue.path[0]
            if ((key === 'circle' || key === 'label') && !next[key]) next[key] = issue.message
          }
          setErrors(next)
          return
        }
        setErrors({})
        setPending(true)
        try {
          await onSubmit(parsed.data)
          if (resetOnSuccess) {
            setCircle('')
            setLabel('')
          }
        } catch (err) {
          setFormError(rewardError(err))
        } finally {
          setPending(false)
        }
      }}
    >
      <div className="grid grid-cols-[6.5rem_1fr] gap-3">
        <FormField id={`${uid}-circle`} label={m.reward_circle_label()} error={errors.circle}>
          <Input
            id={`${uid}-circle`}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_CIRCLE}
            className={fieldClass}
            value={circle}
            onChange={(e) => setCircle(e.target.value)}
            aria-invalid={Boolean(errors.circle)}
          />
        </FormField>
        <FormField id={`${uid}-label`} label={m.reward_label_label()} error={errors.label}>
          <Input
            id={`${uid}-label`}
            autoComplete="off"
            maxLength={REWARD_LABEL_MAX}
            placeholder={m.reward_label_placeholder()}
            className={fieldClass}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            aria-invalid={Boolean(errors.label)}
          />
        </FormField>
      </div>
      <FormError message={formError} />
      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" disabled={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" size="lg" onClick={onCancel}>
            {m.reward_cancel()}
          </Button>
        )}
      </div>
    </form>
  )
}

function RewardItem({ childId, reward }: { childId: string; reward: RewardView }) {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const refresh = () => queryClient.invalidateQueries({ queryKey: childProgressQuery(childId).queryKey })

  const deliver = useMutation({
    mutationFn: (delivered: boolean) =>
      setRewardDelivered({ data: { childId, rewardId: reward.id, delivered } }),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: () => deleteReward({ data: { childId, rewardId: reward.id } }),
    onSuccess: refresh,
  })

  if (mode === 'edit') {
    return (
      <Card className="gap-3 px-4 py-4">
        <h3 className="font-semibold">{m.reward_edit_title()}</h3>
        <RewardForm
          initial={{ circle: reward.circle, label: reward.label }}
          submitLabel={m.reward_save_submit()}
          onCancel={() => setMode('view')}
          onSubmit={async (values) => {
            await updateReward({ data: { ...values, childId, rewardId: reward.id } })
            await refresh()
            setMode('view')
          }}
        />
      </Card>
    )
  }

  const error = deliver.error ?? remove.error
  return (
    <Card className="gap-3 px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-muted-foreground">
            {m.reward_circle_title({ circle: reward.circle })}
          </p>
          <p className="text-lg font-semibold leading-snug">{reward.label}</p>
        </div>
        <RewardStatusChip status={reward.status} circle={reward.circle} />
      </div>
      <FormError message={error ? errorMessage(error) : null} />
      {mode === 'delete' ? (
        <div className="flex flex-col gap-2">
          <Button variant="destructive" size="lg" disabled={remove.isPending} onClick={() => remove.mutate()}>
            {m.reward_delete_confirm({ label: reward.label })}
          </Button>
          <Button variant="ghost" size="lg" onClick={() => setMode('view')}>
            {m.reward_cancel()}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {reward.status === 'unlocked' && (
            <Button size="lg" disabled={deliver.isPending} onClick={() => deliver.mutate(true)}>
              {m.reward_mark_delivered()}
            </Button>
          )}
          {reward.status === 'delivered' && (
            <Button
              variant="outline"
              size="lg"
              disabled={deliver.isPending}
              onClick={() => deliver.mutate(false)}
            >
              {m.reward_unmark_delivered()}
            </Button>
          )}
          <Button variant="ghost" size="lg" onClick={() => setMode('edit')}>
            {m.reward_edit()}
          </Button>
          <Button variant="ghost" size="lg" className="text-destructive" onClick={() => setMode('delete')}>
            {m.reward_delete()}
          </Button>
        </div>
      )}
    </Card>
  )
}

/** Section « récompenses de palier » de la page progression : liste, ajout, modification, remise. */
export function MilestoneRewards({
  childId,
  childName,
  rewards,
}: {
  childId: string
  childName: string
  rewards: readonly RewardView[]
}) {
  const queryClient = useQueryClient()
  const [prefill, setPrefill] = useState<{ key: number; values: RewardValues } | null>(null)
  const taken = new Set(rewards.map((r) => r.circle))
  const suggestions = SUGGESTIONS.filter((s) => !taken.has(s.circle))

  return (
    <section aria-labelledby="rewards-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="rewards-title" className="text-xl font-semibold">
          {m.reward_section_title()}
        </h2>
        <p className="text-sm text-muted-foreground">{m.reward_floor_hint({ name: childName })}</p>
      </div>

      {rewards.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-5 text-muted-foreground">{m.reward_empty()}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rewards.map((r) => (
            <li key={r.id}>
              <RewardItem childId={childId} reward={r} />
            </li>
          ))}
        </ul>
      )}

      <Card className="gap-4 px-4 py-5">
        <h3 className="text-lg font-semibold">{m.reward_add_title()}</h3>
        {suggestions.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-muted-foreground">{m.reward_suggestions_title()}</p>
            <ul className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <li key={s.circle}>
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    className="h-auto min-h-12 whitespace-normal py-2 text-left"
                    onClick={() =>
                      setPrefill({ key: Date.now(), values: { circle: s.circle, label: s.label() } })
                    }
                  >
                    {m.reward_suggestion_item({ circle: s.circle, label: s.label() })}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <RewardForm
          // Une suggestion choisie réinitialise le formulaire avec ses valeurs.
          key={prefill?.key ?? 0}
          initial={prefill?.values}
          resetOnSuccess
          submitLabel={m.reward_add_submit()}
          onSubmit={async (values) => {
            await createReward({ data: { ...values, childId } })
            await queryClient.invalidateQueries({ queryKey: childProgressQuery(childId).queryKey })
            setPrefill(null)
          }}
        />
      </Card>
    </section>
  )
}
