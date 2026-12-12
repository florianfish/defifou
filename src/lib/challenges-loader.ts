import type { QueryClient } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { AppError } from '#/lib/app-errors'
import { challengesQuery } from '#/lib/queries'

/** Loader commun aux pages de défis : enfant inconnu, d'un autre foyer ou identifiant invalide → 404. */
export async function loadChallenges(queryClient: QueryClient, childId: string) {
  try {
    return await queryClient.ensureQueryData(challengesQuery(childId))
  } catch (e) {
    if (e instanceof Error && e.message !== AppError.unauthenticated) throw notFound()
    throw e
  }
}
