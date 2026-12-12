import { createFileRoute, Link } from '@tanstack/react-router'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-10 px-6 py-12 text-center">
      <div className="flex flex-col items-center gap-4">
        <Illustration name="wave" priority className="w-52 motion-safe:animate-[bounce_2.4s_ease-in-out_2]" />
        <h1 className="text-4xl font-extrabold tracking-tight">{m.app_name()}</h1>
        <p className="text-lg text-muted-foreground">{m.home_tagline()}</p>
      </div>
      <div className="flex w-full flex-col gap-4">
        <Button asChild size="xl">
          <Link to="/parent">👨‍👩‍👧 {m.home_parent()}</Link>
        </Button>
        <Button asChild size="xl" variant="secondary">
          <Link to="/enfant">🚀 {m.home_child()}</Link>
        </Button>
      </div>
    </main>
  )
}
