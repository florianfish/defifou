import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type * as React from 'react'
import { cn } from '#/lib/utils'

/**
 * Boutons « jouet » : épais, ombre pleine décalée, qui s'enfoncent au toucher.
 * La police d'affichage leur donne la voix de la marque.
 */
const buttonVariants = cva(
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl font-display font-bold whitespace-nowrap transition-[transform,box-shadow,background-color] duration-100 outline-none select-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_4px_0_0_var(--lagon-deep)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--lagon-deep)]',
        sun: 'bg-soleil text-encre shadow-[0_4px_0_0_#d99a0b] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_0_#d99a0b]',
        destructive:
          'bg-destructive text-destructive-foreground shadow-[0_4px_0_0_#b5282d] active:translate-y-[3px] active:shadow-[0_1px_0_0_#b5282d]',
        outline:
          'border-2 border-encre/15 bg-nuage text-encre shadow-[0_3px_0_0_rgb(27_42_74/0.15)] hover:border-encre/30 active:translate-y-[2px] active:shadow-none',
        secondary:
          'bg-secondary text-secondary-foreground shadow-[0_3px_0_0_rgb(11_118_109/0.25)] hover:brightness-[1.02] active:translate-y-[2px] active:shadow-none',
        ghost: 'text-encre hover:bg-encre/5 active:bg-encre/10',
        onBand: 'bg-nuage/15 text-nuage hover:bg-nuage/25 active:bg-nuage/30',
        link: 'font-sans font-semibold text-lagon-deep underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-5 text-base',
        xs: 'h-7 gap-1 rounded-lg px-2 text-xs',
        sm: 'h-9 gap-1.5 rounded-lg px-3 text-sm',
        lg: 'h-12 px-6 text-base',
        /** Bouton principal enfant : grande zone tactile (≥ 56 px). */
        xl: 'h-15 rounded-2xl px-8 text-lg',
        icon: 'size-11',
        'icon-xs': 'size-7 rounded-lg',
        'icon-sm': 'size-9',
        'icon-lg': 'size-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
