/**
 * Tests für die Pegelprüfung vor der Erkennung: Ein Tastenklick in Stille wird verworfen, leises Sprechen bleibt.
 * Alles mit künstlichen Signalen bei 16 kHz – so, wie die Aufnahme nach dem Umrechnen aussieht.
 */
import { describe, expect, it } from 'vitest'
import { ASR_RATE, dbfs, levelStats, VOICE_FRAME_MS } from './speech/pcm'
import { checkRecording, MIN_PEAK, MIN_VOICED_MS } from './speech/transcript'
import { createRng } from './random/rng'

const RATE = ASR_RATE
const level = (db: number) => 10 ** (db / 20)
const rmsOf = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length)

/** Grundrauschen eines ruhigen Mikrofons: gleichverteilt, Effektivwert `db`. */
function noise(seconds: number, db = -60, seed = 'rauschen'): Float32Array {
  const rng = createRng(seed)
  // Gleichverteilung in [-a, a] hat den Effektivwert a/√3
  const a = level(db) * Math.sqrt(3)
  return Float32Array.from({ length: Math.round(RATE * seconds) }, () => (rng.next() * 2 - 1) * a)
}

/** `signal` ab Sekunde `at` auf `base` addieren. */
function mix(base: Float32Array, signal: Float32Array, at: number): Float32Array {
  const out = base.slice()
  const start = Math.round(at * RATE)
  for (let i = 0; i < signal.length && start + i < out.length; i++) out[start + i] += signal[i]
  return out
}

/** Klick der Taste: kurz angeschlagene Schwingung, die schnell abklingt. */
function click(peak: number, decayMs = 2): Float32Array {
  return Float32Array.from({ length: Math.round(RATE * 0.05) }, (_, i) => {
    const t = i / RATE
    return peak * Math.exp(-t / (decayMs / 1000)) * Math.cos(2 * Math.PI * 2500 * t)
  })
}

/**
 * Wie Sprechen: Grundton mit Obertönen, im Silbentakt (4 Hz) auf- und abschwellend, mit kurzen Lücken zwischen den
 * Silben. Effektivwert über die ganze Dauer: `db`.
 */
function speech(seconds: number, db: number): Float32Array {
  const x = Float32Array.from({ length: Math.round(RATE * seconds) }, (_, i) => {
    const t = i / RATE
    const syllable = Math.max(0, Math.sin(2 * Math.PI * 4 * t)) ** 0.7
    const f0 = 140 + 20 * Math.sin(2 * Math.PI * 1.3 * t)
    const voice =
      Math.sin(2 * Math.PI * f0 * t) +
      0.5 * Math.sin(4 * Math.PI * f0 * t) +
      0.25 * Math.sin(6 * Math.PI * f0 * t)
    return syllable * voice
  })
  const k = level(db) / rmsOf(x)
  return x.map((v) => v * k)
}

/** Ein einzelnes kurzes Wort („Two“): Ton mit Hann-Hüllkurve. */
function word(ms: number, db: number): Float32Array {
  const n = Math.round((RATE * ms) / 1000)
  const x = Float32Array.from(
    { length: n },
    (_, i) =>
      (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)) * Math.sin((2 * Math.PI * 180 * i) / RATE),
  )
  const k = level(db) / rmsOf(x)
  return x.map((v) => v * k)
}

/** Wie in der App: Pegel der ganzen Aufnahme (mit Vor- und Nachlauf), Dauer = gehaltene Sprechtaste. */
const check = (pcm: Float32Array, heldMs = 1500) =>
  checkRecording({ ...levelStats(pcm, RATE), durationMs: heldMs })

describe('Pegel: hörbarer Anteil', () => {
  it('Ton durchgehend: ganz hörbar, Stille: gar nicht', () => {
    const tone = Float32Array.from(
      { length: RATE / 2 },
      (_, i) => 0.25 * Math.sin((2 * Math.PI * 200 * i) / RATE),
    )
    expect(levelStats(tone, RATE).voicedMs).toBe(500)
    expect(levelStats(new Float32Array(RATE), RATE).voicedMs).toBe(0)
    expect(levelStats(noise(1), RATE).voicedMs).toBe(0)
    expect(levelStats(new Float32Array(0), RATE)).toEqual({
      durationMs: 0,
      peak: 0,
      rms: 0,
      voicedMs: 0,
    })
  })

  it('ein Klick füllt höchstens zwei Rahmen', () => {
    for (const at of [0.5, 0.5 + VOICE_FRAME_MS / 2000]) {
      const s = levelStats(mix(noise(2), click(0.05), at), RATE)
      expect(s.peak).toBeGreaterThan(MIN_PEAK)
      expect(s.voicedMs).toBeLessThanOrEqual(2 * VOICE_FRAME_MS)
    }
  })
})

describe('Pegelprüfung vor der Erkennung', () => {
  it('Tastenklick in Stille: verworfen, obwohl die Spitze reicht', () => {
    // Wie in der Messung: Spitze 0,05, Effektivwert um -56 dBFS
    const pcm = mix(noise(2), click(0.05), 0.4)
    const s = levelStats(pcm, RATE)
    expect(s.peak).toBeGreaterThan(MIN_PEAK)
    expect(dbfs(s.rms)).toBeLessThan(-50)
    expect(check(pcm, 2000)).toBe('too-quiet')
  })

  it('laute Klicks beim Drücken und Loslassen: verworfen', () => {
    const pcm = mix(mix(noise(2), click(0.6, 6), 0.3), click(0.4, 6), 1.8)
    expect(levelStats(pcm, RATE).voicedMs).toBeLessThan(MIN_VOICED_MS)
    expect(check(pcm)).toBe('too-quiet')
  })

  it.each([-20, -30, -40])('Sprechen mit %i dBFS über 1 s: bleibt', (db) => {
    const pcm = mix(noise(1.6), speech(1, db), 0.3)
    expect(check(pcm)).toBeUndefined()
  })

  it('ein kurzes Wort (250 ms, -30 dBFS) bleibt', () => {
    const pcm = mix(noise(0.8), word(250, -30), 0.3)
    const s = levelStats(pcm, RATE)
    expect(s.voicedMs).toBeGreaterThanOrEqual(MIN_VOICED_MS)
    expect(check(pcm, 500)).toBeUndefined()
  })

  it('Sprechen, aber zu leise für den Spitzenpegel: verworfen wie bisher', () => {
    expect(check(mix(noise(1.6), speech(1, -55), 0.3))).toBe('too-quiet')
  })

  it('Messwerte ohne hörbaren Anteil (ältere Aufnahmen): nur der Spitzenpegel zählt', () => {
    expect(checkRecording({ durationMs: 2000, peak: 0.05, rms: 0.0015 })).toBeUndefined()
    expect(checkRecording({ durationMs: 2000, peak: 0.005, rms: 0.001 })).toBe('too-quiet')
  })
})
