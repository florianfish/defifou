import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { authClient } from '#/lib/auth-client'

/** Déconnexion : ferme la session, vide le cache des requêtes puis revient à l'accueil (ou recharge la route). */
export function useSignOut() {
  const queryClient = useQueryClient()
  const router = useRouter()
  return async (options?: { stay?: boolean }) => {
    await authClient.signOut()
    queryClient.clear()
    if (options?.stay) await router.invalidate()
    else await router.navigate({ to: '/' })
  }
}
