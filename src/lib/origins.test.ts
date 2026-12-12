import { describe, expect, it } from 'vitest'
import { extraTrustedOrigins, isLocalDev } from './origins'

describe('origines de confiance', () => {
  it('détecte le développement local', () => {
    expect(isLocalDev('http://localhost:3000')).toBe(true)
    expect(isLocalDev('https://defifou.example.workers.dev')).toBe(false)
    expect(isLocalDev(undefined)).toBe(false)
  })

  it('accepte localhost sur un autre port en développement', () => {
    expect(extraTrustedOrigins('http://localhost:3000', 'http://localhost:3001')).toEqual([
      'http://localhost:3001',
    ])
    expect(extraTrustedOrigins('http://localhost:3000', 'http://127.0.0.1:5173')).toEqual([
      'http://127.0.0.1:5173',
    ])
  })

  it('refuse toute origine étrangère, et tout ajout en production', () => {
    expect(extraTrustedOrigins('http://localhost:3000', 'https://evil.example')).toEqual([])
    expect(extraTrustedOrigins('https://defifou.example.workers.dev', 'http://localhost:3001')).toEqual([])
    expect(extraTrustedOrigins('http://localhost:3000', null)).toEqual([])
  })
})
