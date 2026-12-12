import { describe, expect, it } from 'vitest'
import { progressToNextRank, RANKS, rankFor } from './ranks'

describe('rankFor', () => {
  it('définit 11 rangs avec des clés uniques', () => {
    expect(RANKS).toHaveLength(11)
    expect(new Set(RANKS.map((r) => r.key)).size).toBe(11)
  })

  it('commence à Apprenti Fou', () => {
    expect(rankFor(0)).toMatchObject({
      index: 0,
      key: 'crazy_apprentice',
      name: 'Apprenti Fou',
      min: 0,
      max: 99,
    })
  })

  it('change de rang entre 99 et 100', () => {
    expect(rankFor(99).name).toBe('Apprenti Fou')
    expect(rankFor(100)).toMatchObject({ index: 1, name: 'Explorateur', min: 100, max: 199 })
  })

  it('Maître Fou à 999, Légende Fou à exactement 1000', () => {
    expect(rankFor(999)).toMatchObject({ index: 9, name: 'Maître Fou', min: 900, max: 999 })
    expect(rankFor(1000)).toMatchObject({
      index: 10,
      key: 'crazy_legend',
      name: 'Légende Fou',
      min: 1000,
      max: 1000,
    })
  })

  it('borne les niveaux hors intervalle', () => {
    expect(rankFor(-5).index).toBe(0)
    expect(rankFor(5000).index).toBe(10)
  })
})

describe('progressToNextRank', () => {
  it('va de 0 à 1 dans un rang', () => {
    expect(progressToNextRank(0)).toBe(0)
    expect(progressToNextRank(150)).toBe(0.5)
    expect(progressToNextRank(199)).toBeCloseTo(0.99)
    expect(progressToNextRank(999)).toBeCloseTo(0.99)
  })

  it('vaut 1 au cercle 1000', () => {
    expect(progressToNextRank(1000)).toBe(1)
  })
})
