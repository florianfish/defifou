/** `queryOptions` du temps d'écran de l'enfant (solde du jour et session en cours). */
import { queryOptions } from '@tanstack/react-query'
import { TODAY_REFETCH_MS } from '#/lib/today-queries'
import { getScreenTime } from '#/server/screen-time'

export const screenTimeQuery = queryOptions({
  queryKey: ['child-screen-time'],
  queryFn: () => getScreenTime(),
  refetchOnWindowFocus: true,
  // Un défi validé par le parent fait monter le solde : même rythme que l'écran du jour.
  refetchInterval: TODAY_REFETCH_MS,
})

export type ScreenTime = Awaited<ReturnType<typeof getScreenTime>>
export type ScreenSession = NonNullable<ScreenTime['active']>
