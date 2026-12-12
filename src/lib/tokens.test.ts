import { describe, expect, it } from 'vitest'
import { generateToken, hashToken, toBase64Url } from './tokens'

describe('generateToken', () => {
  it('produit 32 octets en base64url (43 caractères, sans + / =)', () => {
    const token = generateToken()
    expect(token).toHaveLength(43)
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('ne produit jamais deux fois le même jeton', () => {
    const tokens = new Set(Array.from({ length: 100 }, () => generateToken()))
    expect(tokens.size).toBe(100)
  })
})

describe('toBase64Url', () => {
  it('remplace + et / et retire le remplissage', () => {
    expect(toBase64Url(new Uint8Array([251, 255, 191]))).toBe('-_-_')
    expect(toBase64Url(new Uint8Array([1]))).toBe('AQ')
  })
})

describe('hashToken', () => {
  it('calcule le SHA-256 hexadécimal attendu', async () => {
    expect(await hashToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  it('est déterministe et ne contient pas le jeton', async () => {
    const token = generateToken()
    const hash = await hashToken(token)
    expect(hash).toHaveLength(64)
    expect(await hashToken(token)).toBe(hash)
    expect(hash).not.toContain(token)
  })
})
