import { describe, expect, it } from 'vitest'
import { ASR_RATE, atAsrRate } from './pcm'

/** Ein AudioContext zum Zählen: welche Rate verlangt wurde und ob er geschlossen ist. */
class FakeContext {
  closed = false
  constructor(readonly rate: number | undefined) {}
  close(): Promise<void> {
    this.closed = true
    return Promise.resolve()
  }
}

describe('Aufnahme-Graph mit 16 kHz', () => {
  it('zuerst mit 16 kHz – klappt das, rechnet der Browser selbst um', async () => {
    const made: FakeContext[] = []
    const rate = await atAsrRate(
      (r) => {
        const c = new FakeContext(r)
        made.push(c)
        return c
      },
      (c) => Promise.resolve(c.rate),
    )
    expect(rate).toBe(ASR_RATE)
    expect(made).toHaveLength(1)
    expect(made[0].closed).toBe(false)
  })

  it('scheitert der Graph mit 16 kHz (Firefox), mit der Rate des Geräts; der erste Kontext wird geschlossen', async () => {
    const made: FakeContext[] = []
    const rate = await atAsrRate(
      (r) => {
        const c = new FakeContext(r)
        made.push(c)
        return c
      },
      (c) =>
        c.rate === ASR_RATE
          ? Promise.reject(new DOMException('sample rate mismatch', 'NotSupportedError'))
          : Promise.resolve(c.rate),
    )
    expect(rate).toBeUndefined()
    expect(made.map((c) => [c.rate, c.closed])).toEqual([
      [ASR_RATE, true],
      [undefined, false],
    ])
  })

  it('lehnt schon der Kontext 16 kHz ab, ebenso', async () => {
    const rates: (number | undefined)[] = []
    const rate = await atAsrRate(
      (r) => {
        rates.push(r)
        if (r) throw new RangeError('sampleRate not supported')
        return new FakeContext(r)
      },
      (c) => Promise.resolve(c.rate),
    )
    expect(rates).toEqual([ASR_RATE, undefined])
    expect(rate).toBeUndefined()
  })

  it('scheitert es auch mit der Rate des Geräts, kommt dieser Fehler', async () => {
    const made: FakeContext[] = []
    const fail = atAsrRate(
      (r) => {
        const c = new FakeContext(r)
        made.push(c)
        return c
      },
      (c) => Promise.reject(new Error(c.rate ? 'mit 16 kHz' : 'mit Geräterate')),
    )
    await expect(fail).rejects.toThrow('mit Geräterate')
    expect(made.every((c) => c.closed)).toBe(true)
  })
})
