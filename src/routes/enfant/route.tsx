import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { deviceSessionQuery } from '#/lib/queries'

/** Layout de l'espace enfant : un appareil relié (cookie `df_device` valide) est obligatoire. */
export const Route = createFileRoute('/enfant')({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.fetchQuery(deviceSessionQuery)
    if (!session) throw redirect({ to: '/appairer' })
    return { child: session.child }
  },
  component: Outlet,
})
