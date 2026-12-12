import { cn } from '#/lib/utils'

/**
 * Illustrations de la mascotte « Fou » (SVG statiques dans public/illustrations,
 * générés avec Nano Banana 3 puis vectorisés avec la palette de l'app).
 * Servis en <img> : mis en cache par le navigateur, hors du bundle JS.
 */
export const ILLUSTRATIONS = {
  wave: 'mascot-wave',
  celebrate: 'mascot-celebrate',
  rest: 'mascot-rest',
  timer: 'mascot-timer',
  validate: 'mascot-validate',
  offline: 'mascot-offline',
  pair: 'mascot-pair',
  gift: 'mascot-gift',
  empty: 'mascot-empty',
} as const

export type IllustrationName = keyof typeof ILLUSTRATIONS

interface Props {
  name: IllustrationName
  /** Texte alternatif ; vide = décoratif (par défaut). */
  alt?: string
  className?: string
  /** Chargement prioritaire (illustration au-dessus de la ligne de flottaison). */
  priority?: boolean
}

export function Illustration({ name, alt = '', className, priority }: Props) {
  return (
    <img
      src={`/illustrations/${ILLUSTRATIONS[name]}.svg`}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      width={320}
      height={320}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('h-auto w-48 select-none', className)}
      draggable={false}
    />
  )
}
