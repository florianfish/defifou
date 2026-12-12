import { Link } from '@tanstack/react-router'
import type * as React from 'react'
import { CircleLogo } from '#/components/circle-logo'
import { m } from '#/paraglide/messages'

/** Mise en page des écrans d'authentification et d'invitation : une colonne, centrée. */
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
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-8 px-6 py-10">
      <Link to="/" className="flex items-center gap-3 self-start" aria-label={m.back_home()}>
        <CircleLogo className="size-10" />
        <span className="text-xl font-extrabold tracking-tight">{m.app_name()}</span>
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-lg text-muted-foreground">{subtitle}</p>}
      </header>
      {children}
    </main>
  )
}
