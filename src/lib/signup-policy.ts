/**
 * Politique d'inscription des parents : **fermée par défaut**.
 *
 * `SIGNUP_ALLOWED_EMAILS` (variable d'environnement) :
 * - vide ou absente → personne ne peut créer de compte (hors invitation) ;
 * - `a@x.fr, b@y.fr` → seules ces adresses peuvent s'inscrire ;
 * - `*` → inscription ouverte (à réserver à une instance publique assumée).
 *
 * Un co-parent invité (invitation en cours) peut toujours s'inscrire : voir `auth.ts`.
 */
export function parseAllowlist(raw: string | undefined | null): Set<string> {
  return new Set(
    (raw ?? '')
      .split(/[,;\s]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  )
}

export function isEmailAllowed(email: string, allowlist: Set<string>): boolean {
  if (allowlist.has('*')) return true
  return allowlist.has(email.trim().toLowerCase())
}
