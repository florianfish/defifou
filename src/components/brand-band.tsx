import type * as React from 'react'
import { cn } from '#/lib/utils'

type Tone = 'lagon' | 'lilas' | 'corail' | 'ciel'

const TONES: Record<Tone, string> = {
  lagon: '[--band:var(--lagon)]',
  lilas: '[--band:var(--lilas)]',
  corail: '[--band:var(--corail)]',
  ciel: '[--band:var(--ciel)]',
}

/**
 * Bandeau de marque à anneaux concentriques : l'élément fort de chaque écran.
 * Le contenu qui suit utilise `sheet` pour remonter dessus en feuille arrondie.
 */
export function BrandBand({
  tone = 'lagon',
  className,
  children,
}: {
  tone?: Tone
  className?: string
  children: React.ReactNode
}) {
  return <div className={cn('band px-6 pt-6 pb-12', TONES[tone], className)}>{children}</div>
}
