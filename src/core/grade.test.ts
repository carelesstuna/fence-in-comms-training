/**
 * Tests für die Bewertung ohne Oberfläche: Platzrunden-Schema antippen (`pattern-tap`).
 */
import { describe, expect, it } from 'vitest'
import { gradePatternTap } from './drills/grade'

describe('pattern-tap: Bewertung', () => {
  it('Einzelziel: richtig nur mit genau der gesuchten Stelle', () => {
    expect(gradePatternTap(['downwind'], ['downwind'])).toEqual({
      correct: true,
      wrong: [],
      missed: [],
    })
    expect(gradePatternTap(['downwind'], ['base'])).toEqual({
      correct: false,
      wrong: ['base'],
      missed: ['downwind'],
    })
    expect(gradePatternTap(['downwind'], [])).toEqual({
      correct: false,
      wrong: [],
      missed: ['downwind'],
    })
  })

  it('Mehrfachauswahl: alle Ziele, in beliebiger Reihenfolge', () => {
    expect(gradePatternTap(['downwind', 'base'], ['base', 'downwind'])).toEqual({
      correct: true,
      wrong: [],
      missed: [],
    })
    // doppelt Gewähltes zählt einmal
    expect(gradePatternTap(['downwind', 'base'], ['base', 'downwind', 'base']).correct).toBe(true)
  })

  it('Mehrfachauswahl: Teilauswahl ist falsch und nennt, was fehlt', () => {
    expect(gradePatternTap(['downwind', 'base', 'final'], ['downwind', 'final'])).toEqual({
      correct: false,
      wrong: [],
      missed: ['base'],
    })
  })

  it('Mehrfachauswahl: zu viel gewählt ist falsch und nennt das Überzählige', () => {
    expect(gradePatternTap(['downwind', 'base'], ['downwind', 'base', 'final'])).toEqual({
      correct: false,
      wrong: ['final'],
      missed: [],
    })
    // Gleich viele, aber eine falsch: weder „richtig“ noch still
    expect(gradePatternTap(['downwind', 'base'], ['downwind', 'final'])).toEqual({
      correct: false,
      wrong: ['final'],
      missed: ['base'],
    })
  })
})
