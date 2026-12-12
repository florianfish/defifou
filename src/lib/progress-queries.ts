/** `queryOptions` de la progression d'un enfant (page progression, fiche, plus tard écran enfant). */
import { queryOptions } from '@tanstack/react-query'
import { getChildActivity } from '#/server/activity'
import { getChildProgress } from '#/server/progress'

export const childProgressQuery = (childId: string) =>
  queryOptions({
    queryKey: ['children', childId, 'progress'],
    queryFn: () => getChildProgress({ data: { childId } }),
  })

/** Dernières activités d'un enfant (page enfant de l'espace parent). */
export const childActivityQuery = (childId: string) =>
  queryOptions({
    queryKey: ['children', childId, 'activity'],
    queryFn: () => getChildActivity({ data: { childId } }),
  })
