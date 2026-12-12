/** `queryOptions` de la progression d'un enfant (page progression, fiche, plus tard écran enfant). */
import { queryOptions } from '@tanstack/react-query'
import { getChildProgress } from '#/server/progress'

export const childProgressQuery = (childId: string) =>
  queryOptions({
    queryKey: ['children', childId, 'progress'],
    queryFn: () => getChildProgress({ data: { childId } }),
  })
