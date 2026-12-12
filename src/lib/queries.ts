/** `queryOptions` réutilisables (loaders de routes et composants). */
import { queryOptions } from '@tanstack/react-query'
import { tokenSchema } from '#/lib/schemas'
import { listChallenges } from '#/server/challenges'
import { getChild, listChildren } from '#/server/children'
import { getDeviceSession, listDevices } from '#/server/devices'
import { getHousehold, getViewer } from '#/server/household'
import { getInvitation, listInvitations } from '#/server/invitations'

export const viewerQuery = queryOptions({ queryKey: ['viewer'], queryFn: () => getViewer() })

export const householdQuery = queryOptions({ queryKey: ['household'], queryFn: () => getHousehold() })

export const childrenQuery = queryOptions({ queryKey: ['children'], queryFn: () => listChildren() })

export const childQuery = (childId: string) =>
  queryOptions({ queryKey: ['children', childId], queryFn: () => getChild({ data: { childId } }) })

export const devicesQuery = (childId: string) =>
  queryOptions({ queryKey: ['devices', childId], queryFn: () => listDevices({ data: { childId } }) })

/** Session de l'appareil enfant (cookie `df_device`) : vérifiée à chaque navigation dans `/enfant`. */
export const deviceSessionQuery = queryOptions({
  queryKey: ['device-session'],
  queryFn: () => getDeviceSession(),
  staleTime: 0,
})

export const invitationsQuery = queryOptions({ queryKey: ['invitations'], queryFn: () => listInvitations() })

export const invitationQuery = (token: string) =>
  queryOptions({
    queryKey: ['invitation', token],
    queryFn: async () =>
      tokenSchema.safeParse({ token }).success
        ? getInvitation({ data: { token } })
        : ({ status: 'not_found' } as const),
    staleTime: 0,
  })

/** Chemin interne sûr pour une redirection après connexion (pas d'URL externe). */
export function safeRedirect(path: string | undefined): string | undefined {
  return path?.startsWith('/') && !path.startsWith('//') ? path : undefined
}

export const challengesQuery = (childId: string) =>
  queryOptions({
    queryKey: ['children', childId, 'challenges'],
    queryFn: () => listChallenges({ data: { childId } }),
  })
