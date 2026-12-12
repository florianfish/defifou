import { cn } from '#/lib/utils'

/** Logo Défi Fou : des cercles concentriques. */
export function CircleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn('size-16', className)}>
      <circle cx="32" cy="32" r="30" className="fill-primary" />
      <circle cx="32" cy="32" r="21" className="fill-none stroke-white" strokeWidth="6" />
      <circle cx="32" cy="32" r="8" className="fill-circle" />
    </svg>
  )
}
