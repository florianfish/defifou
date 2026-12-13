import { describe, expect, it } from 'vitest'
import { type Activity, buildActivityFeed, groupActivityByDay } from './activity'

const completion = (id: string, at: number, day: string): Activity => ({
  kind: 'completion',
  id,
  at,
  day,
  title: 'Ranger',
  emoji: '🧹',
  improvised: false,
  status: 'validated',
  points: 5,
})
const bonus = (id: string, at: number, day: string): Activity => ({
  kind: 'bonus',
  id,
  at,
  day,
  points: 10,
  reason: null,
  parentName: 'Claire',
})
const screen = (id: string, at: number, day: string): Activity => ({
  kind: 'screen',
  id,
  at,
  day,
  minutes: 15,
  running: false,
})

describe('buildActivityFeed', () => {
  it('fusionne et trie du plus récent au plus ancien', () => {
    const feed = buildActivityFeed(
      [
        [completion('c1', 100, '2026-12-11'), completion('c2', 300, '2026-12-12')],
        [bonus('b1', 200, '2026-12-11')],
        [screen('s1', 400, '2026-12-12')],
      ],
      10,
    )
    expect(feed.map((a) => a.id)).toEqual(['s1', 'c2', 'b1', 'c1'])
  })

  it('limite le nombre d’activités', () => {
    const feed = buildActivityFeed([[completion('c1', 1, 'd'), completion('c2', 2, 'd')]], 1)
    expect(feed.map((a) => a.id)).toEqual(['c2'])
  })

  it('accepte des sources vides et une limite négative', () => {
    expect(buildActivityFeed([[], []], 5)).toEqual([])
    expect(buildActivityFeed([[completion('c1', 1, 'd')]], -1)).toEqual([])
  })
})

describe('groupActivityByDay', () => {
  it('regroupe les activités consécutives d’un même jour', () => {
    const groups = groupActivityByDay([
      screen('s1', 4, '2026-12-12'),
      completion('c2', 3, '2026-12-12'),
      bonus('b1', 2, '2026-12-11'),
    ])
    expect(groups.map((g) => [g.day, g.items.map((i) => i.id)])).toEqual([
      ['2026-12-12', ['s1', 'c2']],
      ['2026-12-11', ['b1']],
    ])
  })
})
