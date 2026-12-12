import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
import { deviceSessionQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'
import { unpairCurrentDevice } from '#/server/devices'

export const Route = createFileRoute('/enfant/')({
  head: () => ({ meta: [{ title: m.app_name() }] }),
  component: ChildHome,
})

/** Bouton discret : efface le cookie et révoque l'appareil courant, après confirmation. */
function NotMyDevice({ name }: { name: string }) {
  const [confirming, setConfirming] = useState(false)
  const queryClient = useQueryClient()
  const router = useRouter()
  const unpair = useMutation({
    mutationFn: () => unpairCurrentDevice(),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: deviceSessionQuery.queryKey })
      await router.navigate({ to: '/appairer' })
    },
  })

  if (!confirming) {
    return (
      <Button variant="ghost" size="lg" className="text-muted-foreground" onClick={() => setConfirming(true)}>
        {m.device_not_mine()}
      </Button>
    )
  }
  return (
    <div className="flex w-full flex-col gap-3 rounded-xl border bg-card p-4">
      <p>{m.device_not_mine_text({ name })}</p>
      <Button variant="destructive" size="lg" disabled={unpair.isPending} onClick={() => unpair.mutate()}>
        {m.device_not_mine_confirm()}
      </Button>
      <Button variant="ghost" size="lg" onClick={() => setConfirming(false)}>
        {m.device_not_mine_cancel()}
      </Button>
    </div>
  )
}

function ChildHome() {
  const { child } = Route.useRouteContext()

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-between gap-8 px-6 py-10 text-center">
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <Illustration name="wave" priority className="w-52" />
        <h1 className="flex items-center gap-3 text-4xl font-extrabold tracking-tight">
          <span aria-hidden="true">{child.avatar}</span>
          {m.device_greeting({ name: child.name })}
        </h1>
        <p className="text-lg text-muted-foreground">{m.device_home_soon()}</p>
      </div>
      <NotMyDevice name={child.name} />
    </main>
  )
}
