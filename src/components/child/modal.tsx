import { type ReactNode, useEffect, useRef } from 'react'
import { cn } from '#/lib/utils'

/**
 * Fenêtre modale native (`<dialog>` + `showModal`) : focus piégé, fermeture par Échap,
 * fond assombri. Le contenu n'est monté que lorsqu'elle est ouverte.
 */
export function Modal({
  open,
  onClose,
  labelledBy,
  label,
  className,
  children,
}: {
  open: boolean
  onClose: () => void
  labelledBy?: string
  label?: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-label={label}
      onClose={onClose}
      className={cn('bg-transparent p-0 text-foreground outline-none backdrop:bg-encre/50', className)}
    >
      {open && children}
    </dialog>
  )
}
