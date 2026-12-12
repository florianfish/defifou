/**
 * Règles d'appairage d'un appareil enfant (logique pure).
 * Le parent génère un code court, valable 10 minutes et à usage unique ; l'enfant le saisit
 * (ou scanne le QR code qui le contient) et son appareil reçoit en échange un jeton long.
 */

/** Alphabet sans caractères ambigus : ni 0/O, ni 1/I/L. */
export const PAIRING_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const PAIRING_CODE_LENGTH = 6
export const PAIRING_TTL_MS = 10 * 60 * 1000

/** Durée de vie du cookie d'appareil : un an (en secondes, format `Max-Age`). */
export const DEVICE_COOKIE_MAX_AGE_S = 365 * 24 * 60 * 60
/** `lastSeenAt` n'est rafraîchi qu'une fois par heure au plus (une écriture de moins par requête). */
export const DEVICE_SEEN_INTERVAL_MS = 60 * 60 * 1000

export type PairingRefusal = 'expired' | 'used'

/** Octets aléatoires : injectables pour les tests. */
export type RandomBytes = (length: number) => Uint8Array

const cryptoRandom: RandomBytes = (length) => crypto.getRandomValues(new Uint8Array(length))

/**
 * Code de 6 caractères tirés uniformément dans l'alphabet.
 * Tirage avec rejet : les octets ≥ 248 (8 × 31) sont écartés pour éviter tout biais.
 */
export function generatePairingCode(random: RandomBytes = cryptoRandom): string {
  const n = PAIRING_ALPHABET.length
  const limit = 256 - (256 % n)
  let code = ''
  while (code.length < PAIRING_CODE_LENGTH) {
    for (const byte of random(PAIRING_CODE_LENGTH * 2)) {
      if (byte >= limit) continue
      code += PAIRING_ALPHABET[byte % n]
      if (code.length === PAIRING_CODE_LENGTH) break
    }
  }
  return code
}

/** Majuscules, sans espaces ni tirets : « ab3 4kz » → « AB34KZ ». */
export function normalizePairingCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]+/g, '')
}

const CODE_PATTERN = new RegExp(`^[${PAIRING_ALPHABET}]{${PAIRING_CODE_LENGTH}}$`)

/** Le code (déjà normalisé) a-t-il la bonne forme ? */
export function isPairingCode(code: string): boolean {
  return CODE_PATTERN.test(code)
}

export function pairingExpiresAt(now: Date): Date {
  return new Date(now.getTime() + PAIRING_TTL_MS)
}

/** Peut-on utiliser ce code ? `null` si oui, sinon la raison du refus. */
export function checkPairingCode(
  code: { expiresAt: Date; usedAt: Date | null },
  now: Date,
): PairingRefusal | null {
  if (code.usedAt) return 'used'
  if (code.expiresAt.getTime() <= now.getTime()) return 'expired'
  return null
}

/** Faut-il mettre à jour `lastSeenAt` ? */
export function shouldTouchLastSeen(lastSeenAt: Date | null, now: Date): boolean {
  return !lastSeenAt || now.getTime() - lastSeenAt.getTime() >= DEVICE_SEEN_INTERVAL_MS
}

/** Secondes restantes avant expiration (jamais négatif). */
export function secondsLeft(expiresAt: Date, now: Date): number {
  return Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / 1000))
}

/**
 * Nom d'appareil déduit du user-agent (nom de marque), ou `null` si inconnu.
 * iPadOS se présente comme un Mac : on le reconnaît à son écran tactile (`maxTouchPoints`).
 */
export function deviceNameFromUserAgent(ua: string, maxTouchPoints = 0): string | null {
  if (/iPad/.test(ua)) return 'iPad'
  if (/Macintosh/.test(ua) && maxTouchPoints > 1) return 'iPad'
  if (/iPhone/.test(ua)) return 'iPhone'
  if (/iPod/.test(ua)) return 'iPod'
  if (/CrOS/.test(ua)) return 'Chromebook'
  if (/Kindle|Silk|KF[A-Z]{2,4}\b/.test(ua)) return 'Fire'
  if (/Android/.test(ua)) return 'Android'
  if (/Windows/.test(ua)) return 'Windows'
  if (/Macintosh|Mac OS X/.test(ua)) return 'Mac'
  if (/Linux/.test(ua)) return 'Linux'
  return null
}
