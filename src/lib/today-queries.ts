/** `queryOptions` de l'espace enfant : écran « Mes défis du jour ». */
import { queryOptions } from '@tanstack/react-query'
import type { ChildDayTab } from '#/lib/schemas'
import { getChildToday } from '#/server/today'

/** Rafraîchissement simple (pas de temps réel en v1) : au retour au premier plan et toutes les 60 s. */
export const TODAY_REFETCH_MS = 60_000

export const childTodayKey = ['child-today'] as const

export const childTodayQuery = (day: ChildDayTab) =>
  queryOptions({
    queryKey: [...childTodayKey, day],
    queryFn: () => getChildToday({ data: { day } }),
    refetchOnWindowFocus: true,
    refetchInterval: TODAY_REFETCH_MS,
  })

export type ChildToday = Awaited<ReturnType<typeof getChildToday>>
export type ChildTodayChallenge = ChildToday['challenges'][number]
export type ChildTodayImprovised = ChildToday['improvised'][number]
