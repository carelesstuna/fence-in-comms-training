import { describe, expect, it } from 'vitest'
import { Attempts, startTransmission } from './transmit'

describe('Sendung beginnen', () => {
  it('hält erst den laufenden Funk an, dann Aufnahme und Squelch-Klick', () => {
    const calls: string[] = []
    startTransmission({
      stopRadio: () => calls.push('radio'),
      startCapture: () => calls.push('capture'),
      squelch: () => calls.push('squelch'),
    })
    expect(calls).toEqual(['radio', 'capture', 'squelch'])
  })

  it('ohne Squelch-Klick hält er den Funk trotzdem an', () => {
    const calls: string[] = []
    startTransmission({
      stopRadio: () => calls.push('radio'),
      startCapture: () => calls.push('capture'),
    })
    expect(calls).toEqual(['radio', 'capture'])
  })
})

describe('Versuche eines Sprechfelds', () => {
  it('nur der jüngste Versuch gilt', () => {
    const a = new Attempts()
    const first = a.next()
    expect(first()).toBe(true)
    const second = a.next()
    expect(first()).toBe(false)
    expect(second()).toBe(true)
  })

  it('abbrechen macht den laufenden Versuch ungültig', () => {
    const a = new Attempts()
    const current = a.next()
    a.cancel()
    expect(current()).toBe(false)
    expect(a.next()()).toBe(true)
  })
})
