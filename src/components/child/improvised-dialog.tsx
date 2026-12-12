import { useId, useState } from 'react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { IMPROV_TITLE_MAX, improvFields } from '#/lib/schemas'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { Modal } from './modal'

/** Une vingtaine d'emojis d'actions du quotidien : de quoi choisir vite, sans clavier. */
export const IMPROV_EMOJIS = [
  '🌟',
  '🤝',
  '🍽️',
  '🧹',
  '🛏️',
  '🧺',
  '🗑️',
  '🌱',
  '🐶',
  '👶',
  '📚',
  '✏️',
  '🎨',
  '🎵',
  '⚽',
  '🚲',
  '🦷',
  '🚿',
  '👕',
  '🥕',
  '🧩',
  '💛',
  '😊',
  '🎁',
] as const

interface Props {
  open: boolean
  yesterday: boolean
  pending: boolean
  error: string | null
  onSubmit: (values: { title: string; emoji: string }) => void
  onClose: () => void
}

/** « J'ai fait autre chose ! » : titre court et emoji (le parent fixera la difficulté). */
export function ImprovisedDialog(props: Props) {
  const titleId = useId()
  return (
    <Modal
      open={props.open}
      onClose={props.onClose}
      labelledBy={titleId}
      className="mx-auto mt-auto mb-0 w-full max-w-xl md:my-auto"
    >
      <ImprovisedForm {...props} titleId={titleId} />
    </Modal>
  )
}

function ImprovisedForm({
  yesterday,
  pending,
  error,
  onSubmit,
  onClose,
  titleId,
}: Props & { titleId: string }) {
  const [title, setTitle] = useState('')
  const [emoji, setEmoji] = useState<string>(IMPROV_EMOJIS[0])
  const [submitted, setSubmitted] = useState(false)
  const inputId = useId()
  const errorId = useId()
  const countId = useId()

  const parsed = improvFields.title.safeParse(title)
  const titleError = submitted && !parsed.success ? (parsed.error.issues[0]?.message ?? null) : null
  const shownError = titleError ?? error

  return (
    <form
      className="flex max-h-[90dvh] flex-col gap-5 overflow-y-auto rounded-t-[2rem] bg-background p-6 md:rounded-[2rem] md:p-8"
      onSubmit={(e) => {
        e.preventDefault()
        setSubmitted(true)
        if (parsed.success) onSubmit({ title: parsed.data, emoji })
      }}
    >
      <div className="flex items-start gap-4">
        <span
          className="grid size-16 shrink-0 place-items-center rounded-2xl bg-soleil-soft text-4xl"
          aria-hidden="true"
        >
          {emoji}
        </span>
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-2xl font-extrabold">
            {m.improv_dialog_title()}
          </h2>
          <p className="text-muted-foreground">
            {yesterday ? m.improv_dialog_text_yesterday() : m.improv_dialog_text()}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={inputId} className="font-display text-lg font-bold">
          {m.improv_title_label()}
        </label>
        <Input
          id={inputId}
          value={title}
          maxLength={IMPROV_TITLE_MAX}
          autoComplete="off"
          enterKeyHint="done"
          placeholder={m.improv_title_placeholder()}
          className="h-14 rounded-2xl text-lg md:text-lg"
          aria-invalid={Boolean(titleError)}
          aria-describedby={cn(countId, shownError && errorId)}
          onChange={(e) => setTitle(e.target.value)}
        />
        <p id={countId} className="text-right text-sm text-muted-foreground">
          {m.improv_title_count({ count: title.length, max: IMPROV_TITLE_MAX })}
        </p>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-display text-lg font-bold">{m.improv_emoji_label()}</legend>
        <div
          role="radiogroup"
          aria-label={m.improv_emoji_label()}
          className="grid grid-cols-6 gap-2 sm:grid-cols-8"
        >
          {IMPROV_EMOJIS.map((item) => {
            const selected = item === emoji
            return (
              // biome-ignore lint/a11y/useSemanticElements: grille d'emojis plus lisible qu'une liste de boutons radio natifs
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setEmoji(item)}
                className={cn(
                  'flex aspect-square min-h-12 items-center justify-center rounded-xl border-2 text-2xl transition-colors',
                  selected ? 'border-lilas bg-lilas-soft' : 'border-transparent bg-nuage hover:border-border',
                )}
              >
                {item}
              </button>
            )
          })}
        </div>
      </fieldset>

      {shownError && (
        <p
          id={errorId}
          role="alert"
          className="rounded-2xl bg-corail-soft px-4 py-3 font-semibold text-encre"
        >
          {shownError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" size="lg" onClick={onClose}>
          {m.improv_cancel()}
        </Button>
        <Button type="submit" variant="sun" size="xl" disabled={pending}>
          {pending ? m.declare_sending() : m.improv_submit()}
        </Button>
      </div>
    </form>
  )
}
