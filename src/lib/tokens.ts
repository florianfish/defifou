/**
 * Jetons secrets (invitation du co-parent, plus tard appairage) : on ne stocke que leur hash.
 * Web Crypto uniquement, disponible dans Workers comme dans Node : aucune dépendance framework.
 */

/** Encode des octets en base64url, sans remplissage. */
export function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Jeton aléatoire de `byteLength` octets (32 par défaut), encodé en base64url. */
export function generateToken(byteLength = 32): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(byteLength)))
}

/** Hash SHA-256 du jeton, en hexadécimal : c'est cette valeur qui est stockée en base. */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
