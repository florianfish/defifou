import { Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { m } from '#/paraglide/messages'

export function Placeholder({ emoji, title, phase }: { emoji: string; title: string; phase: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="text-6xl" aria-hidden="true">
        {emoji}
      </span>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-muted-foreground">{m.coming_soon({ phase })}</p>
      <Button asChild variant="outline" size="lg">
        <Link to="/">{m.back_home()}</Link>
      </Button>
    </main>
  )
}
