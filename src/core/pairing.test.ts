import { describe, expect, it } from 'vitest'
import {
  checkPairingCode,
  deviceNameFromUserAgent,
  generatePairingCode,
  isPairingCode,
  normalizePairingCode,
  PAIRING_ALPHABET,
  PAIRING_CODE_LENGTH,
  PAIRING_TTL_MS,
  pairingExpiresAt,
  secondsLeft,
  shouldTouchLastSeen,
} from './pairing'

const now = new Date('2026-12-12T10:00:00Z')

describe('PAIRING_ALPHABET', () => {
  it('ne contient aucun caractère ambigu', () => {
    for (const c of '0O1IL') expect(PAIRING_ALPHABET).not.toContain(c)
  })
  it('ne contient pas de doublon', () => {
    expect(new Set(PAIRING_ALPHABET).size).toBe(PAIRING_ALPHABET.length)
  })
})

describe('generatePairingCode', () => {
  it('génère 6 caractères de l’alphabet', () => {
    for (let i = 0; i < 200; i++) {
      const code = generatePairingCode()
      expect(code).toHaveLength(PAIRING_CODE_LENGTH)
      expect(isPairingCode(code)).toBe(true)
    }
  })

  it('écarte les octets qui biaiseraient le tirage', () => {
    // 248 et plus sont rejetés ; 0 → A, 31 → A (31 % 31), 30 → dernier caractère.
    const bytes = [255, 248, 0, 31, 30, 1, 2, 3, 250, 4]
    const random = (n: number) => new Uint8Array(bytes.splice(0, n))
    expect(generatePairingCode(random)).toBe('AA9BCD')
  })

  it('relance le tirage si trop d’octets sont rejetés', () => {
    let call = 0
    const random = (n: number) => new Uint8Array(n).fill(call++ === 0 ? 255 : 2)
    expect(generatePairingCode(random)).toBe('CCCCCC')
  })
})

describe('normalizePairingCode', () => {
  it('passe en majuscules et retire espaces et tirets', () => {
    expect(normalizePairingCode(' ab3 4kz ')).toBe('AB34KZ')
    expect(normalizePairingCode('ab3-4kz')).toBe('AB34KZ')
  })
})

describe('isPairingCode', () => {
  it('refuse les mauvaises longueurs et les caractères ambigus', () => {
    expect(isPairingCode('AB34KZ')).toBe(true)
    expect(isPairingCode('AB34K')).toBe(false)
    expect(isPairingCode('AB34KZZ')).toBe(false)
    expect(isPairingCode('AB34K0')).toBe(false)
    expect(isPairingCode('ab34kz')).toBe(false)
  })
})

describe('checkPairingCode', () => {
  const fresh = { expiresAt: pairingExpiresAt(now), usedAt: null }

  it('expire 10 minutes plus tard', () => {
    expect(fresh.expiresAt.getTime() - now.getTime()).toBe(PAIRING_TTL_MS)
  })
  it('accepte un code neuf', () => {
    expect(checkPairingCode(fresh, now)).toBeNull()
  })
  it('refuse un code expiré', () => {
    expect(checkPairingCode(fresh, fresh.expiresAt)).toBe('expired')
  })
  it('refuse un code déjà utilisé, même encore valide', () => {
    expect(checkPairingCode({ ...fresh, usedAt: now }, now)).toBe('used')
  })
})

describe('shouldTouchLastSeen', () => {
  it('écrit au plus une fois par heure', () => {
    expect(shouldTouchLastSeen(null, now)).toBe(true)
    expect(shouldTouchLastSeen(new Date(now.getTime() - 59 * 60 * 1000), now)).toBe(false)
    expect(shouldTouchLastSeen(new Date(now.getTime() - 60 * 60 * 1000), now)).toBe(true)
  })
})

describe('secondsLeft', () => {
  it('arrondit au-dessus et ne descend pas sous zéro', () => {
    expect(secondsLeft(new Date(now.getTime() + 1500), now)).toBe(2)
    expect(secondsLeft(new Date(now.getTime() - 1000), now)).toBe(0)
  })
})

describe('deviceNameFromUserAgent', () => {
  it('reconnaît les appareils courants', () => {
    expect(deviceNameFromUserAgent('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toBe('iPad')
    expect(deviceNameFromUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe('iPhone')
    expect(deviceNameFromUserAgent('Mozilla/5.0 (Linux; Android 14; SM-X200)')).toBe('Android')
    expect(deviceNameFromUserAgent('Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)')).toBe('Chromebook')
    expect(deviceNameFromUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Windows')
    expect(deviceNameFromUserAgent('curl/8.0')).toBeNull()
  })
  it('distingue un iPad (iPadOS) d’un Mac grâce à l’écran tactile', () => {
    const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
    expect(deviceNameFromUserAgent(ua, 5)).toBe('iPad')
    expect(deviceNameFromUserAgent(ua, 0)).toBe('Mac')
  })
})

describe('secondsLeft avec pairingExpiresAt', () => {
  it('donne 600 secondes pour un code neuf', () => {
    expect(secondsLeft(pairingExpiresAt(now), now)).toBe(600)
  })
})
