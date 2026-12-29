/**
 * Zeitgeber der Abzeichen-Meldung: verschwindet von selbst, aber nicht, solange Maus oder Fokus darauf liegen.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { holdTimer } from './hold-timer'

describe('Zeitgeber mit Festhalten', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('läuft nach der Zeit ab', () => {
    const done = vi.fn()
    holdTimer(6000, done).start()
    vi.advanceTimersByTime(5999)
    expect(done).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(done).toHaveBeenCalledTimes(1)
  })

  it('hält an, solange die Maus darauf steht, und läuft danach die volle Zeit', () => {
    const done = vi.fn()
    const t = holdTimer(6000, done)
    t.start()
    vi.advanceTimersByTime(5000)
    t.hold('hover')
    vi.advanceTimersByTime(60_000)
    expect(done).not.toHaveBeenCalled()
    t.release('hover')
    vi.advanceTimersByTime(5999)
    expect(done).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(done).toHaveBeenCalledTimes(1)
  })

  it('Maus weg reicht nicht, solange der Fokus noch darin liegt', () => {
    const done = vi.fn()
    const t = holdTimer(6000, done)
    t.start()
    t.hold('hover')
    t.hold('focus')
    t.release('hover')
    vi.advanceTimersByTime(60_000)
    expect(done).not.toHaveBeenCalled()
    t.release('focus')
    vi.advanceTimersByTime(6000)
    expect(done).toHaveBeenCalledTimes(1)
  })

  it('ein neuer Start während des Festhaltens wartet weiter; reset vergisst das Festhalten', () => {
    const done = vi.fn()
    const t = holdTimer(6000, done)
    t.hold('hover')
    t.start()
    vi.advanceTimersByTime(60_000)
    expect(done).not.toHaveBeenCalled()
    t.reset()
    t.start()
    vi.advanceTimersByTime(6000)
    expect(done).toHaveBeenCalledTimes(1)
  })

  it('Loslassen ohne Festhalten startet nichts', () => {
    const done = vi.fn()
    const t = holdTimer(6000, done)
    t.release('hover')
    vi.advanceTimersByTime(60_000)
    expect(done).not.toHaveBeenCalled()
  })
})
