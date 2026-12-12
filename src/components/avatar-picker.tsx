import { CHILD_AVATARS, type ChildAvatar } from '#/lib/avatars'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** Grille d'avatars (4 colonnes, cases de 64 px). */
export function AvatarPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (avatar: ChildAvatar) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label={m.child_avatar_label()}
      className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8"
    >
      {CHILD_AVATARS.map((avatar) => {
        const selected = avatar === value
        return (
          // biome-ignore lint/a11y/useSemanticElements: grille d'emojis plus lisible qu'une liste de boutons radio natifs
          <button
            key={avatar}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(avatar)}
            className={cn(
              'flex aspect-square min-h-16 items-center justify-center rounded-xl border-2 bg-card text-4xl transition-colors',
              selected ? 'border-primary bg-secondary' : 'border-transparent hover:border-border',
            )}
          >
            {avatar}
          </button>
        )
      })}
    </div>
  )
}
