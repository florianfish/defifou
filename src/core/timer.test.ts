import { describe, expect, it } from 'vitest'
import {
  createTimer,
  formatClock,
  pauseTimer,
  resetTimer,
  startTimer,
  timerElapsed,
  timerFraction,
  timerPhase,
  timerRemaining,
} from './timer'

const T0 = 1_000_000

describe('minuteur', () => {
  it('à la création : plein et au repos', () => {
    const t = createTimer(10)
    expect(t.durationMs).toBe(600_000)
    expect(timerPhase(t, T0)).toBe('idle')
    expect(timerFraction(t, T0)).toBe(1)
    expect(timerRemaining(t, T0 + 50_000)).toBe(600_000)
  })

  it('se vide avec le temps une fois démarré', () => {
    const t = startTimer(createTimer(10), T0)
    expect(timerPhase(t, T0 + 1)).toBe('running')
    expect(timerElapsed(t, T0 + 150_000)).toBe(150_000)
    expect(timerFraction(t, T0 + 150_000)).toBe(0.75)
  })

  it('la pause fige le temps, la reprise repart de là', () => {
    let t = startTimer(createTimer(1), T0)
    t = pauseTimer(t, T0 + 20_000)
    expect(timerPhase(t, T0 + 90_000)).toBe('paused')
    expect(timerRemaining(t, T0 + 90_000)).toBe(40_000)
    t = startTimer(t, T0 + 100_000)
    expect(timerRemaining(t, T0 + 110_000)).toBe(30_000)
  })

  it('fini : temps restant nul, plus de démarrage possible', () => {
    const t = startTimer(createTimer(1), T0)
    expect(timerPhase(t, T0 + 60_000)).toBe('done')
    expect(timerRemaining(t, T0 + 999_999)).toBe(0)
    expect(timerFraction(t, T0 + 999_999)).toBe(0)
    const paused = pauseTimer(t, T0 + 70_000)
    expect(startTimer(paused, T0 + 80_000)).toBe(paused)
  })

  it('démarrer deux fois ne relance pas le chrono', () => {
    const t = startTimer(createTimer(1), T0)
    expect(startTimer(t, T0 + 5_000)).toBe(t)
  })

  it('arrêter remet à zéro', () => {
    const t = resetTimer(pauseTimer(startTimer(createTimer(2), T0), T0 + 30_000))
    expect(timerPhase(t, T0 + 40_000)).toBe('idle')
    expect(timerFraction(t, T0 + 40_000)).toBe(1)
  })

  it('durée nulle : fini tout de suite', () => {
    expect(timerPhase(createTimer(0), T0)).toBe('done')
    expect(timerFraction(createTimer(0), T0)).toBe(0)
  })
})

describe('formatClock', () => {
  it('m:ss arrondi à la seconde supérieure', () => {
    expect(formatClock(600_000)).toBe('10:00')
    expect(formatClock(59_001)).toBe('1:00')
    expect(formatClock(59_000)).toBe('0:59')
    expect(formatClock(1)).toBe('0:01')
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(-5)).toBe('0:00')
  })
})
