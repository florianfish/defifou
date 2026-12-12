import { describe, expect, it } from 'vitest'
import { bonusCircles, bonusPoints, levelAfterBonus, recentGifts } from './circle-bonus'

describe('conversion cercles ↔ points', () => {
  it('utilise pointsPerCircle du foyer', () => {
    expect(bonusPoints(5, 10)).toBe(50)
    expect(bonusPoints(3, 4)).toBe(12)
    expect(bonusCircles(50, 10)).toBe(5)
    expect(bonusCircles(12, 4)).toBe(3)
  })

  it('un bonus vaut au moins un cercle à l’affichage', () => {
    expect(bonusCircles(3, 10)).toBe(1)
  })
})

describe('levelAfterBonus', () => {
  it('annonce le cercle d’arrivée', () => {
    expect(levelAfterBonus(425, 5, 10)).toBe(47) // 42 → 47
    expect(levelAfterBonus(0, 1, 10)).toBe(1)
  })

  it('plafonne à 1000', () => {
    expect(levelAfterBonus(9_950, 100, 10)).toBe(1000)
  })
})

describe('recentGifts', () => {
  it('garde aujourd’hui et hier, du plus récent au plus ancien', () => {
    const gifts = [
      { id: 'a', day: '2026-12-10', createdAt: 1 },
      { id: 'b', day: '2026-12-11', createdAt: 2 },
      { id: 'c', day: '2026-12-12', createdAt: 3 },
      { id: 'd', day: '2026-12-13', createdAt: 4 },
    ]
    expect(recentGifts(gifts, '2026-12-12').map((g) => g.id)).toEqual(['c', 'b'])
  })
})
