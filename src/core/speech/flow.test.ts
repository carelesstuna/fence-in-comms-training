import { describe, expect, it } from 'vitest'
import { initialSpeech, speechReducer, type SpeechEvent, type SpeechState } from './flow'

const run = (events: SpeechEvent[], from: SpeechState = initialSpeech) =>
  events.reduce(speechReducer, from)
const loud = {
  type: 'recorded',
  stats: { durationMs: 1800, peak: 0.4, rms: 0.08, voicedMs: 1500 },
} as const

describe('Sprechablauf: Erkennung abbrechen', () => {
  it('während der Erkennung: zurück auf bereit, ohne Verwurf', () => {
    const s = run([
      { type: 'press', at: 0 },
      { type: 'release', at: 1800 },
      loud,
      { type: 'cancel' },
    ])
    expect(s).toEqual({ phase: 'ready', rejected: 0 })
  })

  it('frühere Verwürfe bleiben gezählt, danach geht ein neuer Versuch', () => {
    const before = run([
      { type: 'press', at: 0 },
      { type: 'release', at: 1800 },
      loud,
      { type: 'recognized', raw: 'Darkstar, Viper.' },
      { type: 'reject' },
    ])
    expect(before.rejected).toBe(1)
    const s = run(
      [{ type: 'press', at: 0 }, { type: 'release', at: 1800 }, loud, { type: 'cancel' }],
      before,
    )
    expect(s).toEqual({ phase: 'ready', rejected: 1 })
    expect(speechReducer(s, { type: 'press', at: 5000 }).phase).toBe('sending')
  })

  it('ein spätes Ergebnis nach dem Abbrechen ändert nichts', () => {
    const s = run([
      { type: 'press', at: 0 },
      { type: 'release', at: 1800 },
      loud,
      { type: 'cancel' },
      { type: 'recognized', raw: 'tower' },
      { type: 'failed', error: 'Erkennung abgebrochen.' },
    ])
    expect(s).toEqual({ phase: 'ready', rejected: 0 })
  })

  it('außerhalb der Erkennung wirkungslos', () => {
    const sending = run([{ type: 'press', at: 0 }])
    expect(speechReducer(sending, { type: 'cancel' })).toBe(sending)
    const review = run([
      { type: 'press', at: 0 },
      { type: 'release', at: 1800 },
      loud,
      { type: 'recognized', raw: 'Darkstar, Viper.' },
    ])
    expect(speechReducer(review, { type: 'cancel' })).toBe(review)
  })
})
