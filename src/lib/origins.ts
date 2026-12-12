/**
 * Origines de confiance pour Better Auth.
 * En développement (BETTER_AUTH_URL sur localhost), toute origine localhost / 127.0.0.1 est acceptée,
 * quel que soit le port : un serveur de dev qui démarre sur 3001 parce que 3000 est occupé reste utilisable.
 * En production, seule l'origine de BETTER_AUTH_URL est acceptée (comportement par défaut de Better Auth).
 */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

function hostnameOf(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

export function isLocalDev(baseURL: string | undefined): boolean {
  const host = hostnameOf(baseURL)
  return host !== null && LOCAL_HOSTS.has(host)
}

export function extraTrustedOrigins(
  baseURL: string | undefined,
  requestOrigin: string | null | undefined,
): string[] {
  if (!isLocalDev(baseURL) || !requestOrigin) return []
  const host = hostnameOf(requestOrigin)
  return host !== null && LOCAL_HOSTS.has(host) ? [requestOrigin] : []
}
