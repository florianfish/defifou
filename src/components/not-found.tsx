import { Link } from '@tanstack/react-router'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
import { m } from '#/paraglide/messages'

export function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <Illustration name="empty" className="w-44" />
      <h1 className="text-3xl font-bold">{m.not_found_title()}</h1>
      <p className="text-muted-foreground">{m.not_found_text()}</p>
      <Button asChild size="lg">
        <Link to="/">{m.back_home()}</Link>
      </Button>
    </main>
  )
}
