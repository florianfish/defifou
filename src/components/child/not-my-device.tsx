import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Button } from '#/components/ui/button'
import { deviceSessionQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'
import { unpairCurrentDevice } from '#/server/devices'

/**
 * « Ce n'est pas mon appareil ? » : lien discret en bas de l'écran enfant.
 * Après confirmation, efface le cookie et révoque l'appareil courant.
 */
export function NotMyDevice({ name }: { name: string }) {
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
      <button
        type="button"
        className="min-h-12 rounded-lg px-3 text-sm text-muted-foreground underline-offset-4 hover:underline"
        onClick={() => setConfirming(true)}
      >
        {m.device_not_mine()}
      </button>
    )
  }
  return (
    <div className="flex w-full max-w-md flex-col gap-3 rounded-2xl bg-nuage p-4 text-center toy-shadow">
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
