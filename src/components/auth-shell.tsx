import { Link } from '@tanstack/react-router'
import type * as React from 'react'
import { BrandBand } from '#/components/brand-band'
import { CircleLogo } from '#/components/circle-logo'
import { Illustration } from '#/components/illustration'
import { m } from '#/paraglide/messages'

/** Mise en page des écrans d'authentification et d'invitation : bandeau de marque, puis le formulaire. */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <BrandBand className="flex items-end justify-between gap-4 pb-14">
        <div className="flex flex-col gap-6">
          <Link to="/" className="flex min-h-12 items-center gap-2" aria-label={m.back_home()}>
            <CircleLogo className="size-9" />
            <span className="font-display text-xl font-extrabold">{m.app_name()}</span>
          </Link>
          <h1 className="text-4xl font-extrabold">{title}</h1>
        </div>
        <Illustration name="wave" priority className="-mb-6 w-28 shrink-0" />
      </BrandBand>
      <div className="sheet flex flex-1 flex-col gap-6 px-6 pt-8 pb-10">
        {subtitle && <p className="text-lg text-muted-foreground">{subtitle}</p>}
        {children}
      </div>
    </main>
  )
}
