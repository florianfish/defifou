import type * as React from 'react'
import { Label } from '#/components/ui/label'
import { cn } from '#/lib/utils'

/** Premier message d'erreur lisible (TanStack Form + Zod renvoie des « issues » Standard Schema). */
export function firstError(errors: readonly unknown[]): string | undefined {
  for (const e of errors) {
    if (typeof e === 'string') return e
    if (e && typeof e === 'object' && 'message' in e) return String(e.message)
  }
  return undefined
}

export function FormField({
  id,
  label,
  hint,
  error,
  className,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label htmlFor={id} className="text-base">
        {label}
      </Label>
      {children}
      {hint && !error && <p className="text-sm text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/** Message d'erreur de formulaire (niveau global). */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
      {message}
    </p>
  )
}

/** Classes communes aux champs de saisie : grandes zones tactiles. */
export const fieldClass = 'h-12 rounded-lg bg-card px-4 text-base md:text-base'
