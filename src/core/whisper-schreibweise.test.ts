/**
 * Generierter Test: Jede Musterlösung, so geschrieben, wie Whisper sie liefert (Ziffern statt Zahlwörter, „17,000“,
 * „251.25“, zusammengezogene Ziffernblöcke), muss nach `cleanTranscript` gesprochen richtig sein – mit Pausen-Kommas
 * zwischen den Teilen und ohne. Der Round-Trip in speech.test.ts prüft den Wortlaut; hier geht es um die Schreibweise.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { createRng } from './random/rng'
import { scoreCall, type ScoreSegment } from './scoring/score'
import { knownNames } from './speech/hints'
import { cleanTranscript } from './speech/transcript'
import { speakableCalls, type SpeakableCall } from './speech/variants'

const index = contentResult.index!
const names = knownNames(index)

const DIGIT: Record<string, string> = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  niner: '9',
}
const TEENS: Record<string, number> = {
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
}
const TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
}
const words = (table: Record<string, unknown>) => Object.keys(table).join('|')
const value = (table: Record<string, number | string>, w: string) => table[w.toLowerCase()]

/**
 * Ein Stück Funkspruch in Whisper-Schreibweise: Zahlwörter werden Ziffern, Ziffernfolgen laufen zusammen („two five one
 * point two five“ → „251.25“), Tausender bekommen das Komma („seventeen thousand“ → „17,000“), Hunderter nicht.
 */
const whisperPart = (text: string) =>
  text
    .replace(
      new RegExp(String.raw`\b(${words(TENS)})[\s-]+(${words(DIGIT)})\b`, 'gi'),
      (_m, t: string, u: string) => String(Number(value(TENS, t)) + Number(value(DIGIT, u))),
    )
    .replace(new RegExp(String.raw`\b(${words(TENS)})\b`, 'gi'), (t) => String(value(TENS, t)))
    .replace(new RegExp(String.raw`\b(${words(TEENS)})\b`, 'gi'), (t) => String(value(TEENS, t)))
    .replace(new RegExp(String.raw`\b(${words(DIGIT)})\b`, 'gi'), (d) => String(value(DIGIT, d)))
    .replace(/(\d)[\s-]+(?=\d)/g, '$1')
    .replace(/(\d) (?:decimal|point) (?=\d)/gi, '$1.')
    .replace(
      /\b(\d+) thousand(?: (\d) hundred(?: (\d{1,2}))?)?/gi,
      (_m, a: string, h?: string, r?: string) =>
        (Number(a) * 1000 + Number(h ?? 0) * 100 + Number(r ?? 0)).toLocaleString('en-US'),
    )
    .replace(/\b(\d+) hundred(?: (\d{1,2}))?/gi, (_m, a: string, r?: string) =>
      String(Number(a) * 100 + Number(r ?? 0)),
    )

/** Die Stücke eines Funkspruchs in Whisper-Schreibweise: je Teil und je Komma im Wortlaut eines. */
const pieces = (segs: readonly ScoreSegment[]) =>
  segs.flatMap((s) => s.text.split(/\s*,\s*/).map(whisperPart))
/** Mit Pausen: Komma zwischen den Teilen und an den Kommas im Wortlaut, wie Whisper es nach einer Sprechpause setzt. */
const withPauses = (segs: readonly ScoreSegment[]) => `${pieces(segs).join(', ')}.`
/**
 * In einem Zug gesprochen: keine Kommas außer den Tausendertrennern. Zahlen verschiedener Stücke trennt nur ein Leerzeichen
 * („Viper 11 251.25“) – so schreibt Whisper zwei Zahlen, zwischen denen man kurz absetzt.
 */
const inOneGo = (segs: readonly ScoreSegment[]) => `${pieces(segs).join(' ')}.`

const calls: SpeakableCall[] = Array.from({ length: 10 }, (_, k) =>
  speakableCalls(index, createRng(`speech-${k}`)),
).flat()

/** Alle Musterlösungen in einer Schreibweise bewerten; zurück kommen die, die nicht richtig sind. */
function failures(write: (segs: readonly ScoreSegment[]) => string): string[] {
  return calls.flatMap((c) => {
    const raw = write(c.segments)
    const r = scoreCall(cleanTranscript(raw).text, c.segments, undefined, {
      source: 'spoken',
      names,
    })
    return r.correct ? [] : [`${c.source}: „${raw}“ → ${r.issues.join(' | ')}`]
  })
}

describe('Musterlösungen in Whisper-Schreibweise', () => {
  it('die Schreibweise ist wirklich die von Whisper', () => {
    expect(calls.length).toBeGreaterThan(1000)
    expect(
      withPauses([
        { text: 'bullseye zero eight three, twenty-five', role: 'value' },
        { text: 'seventeen thousand', role: 'value' },
      ]),
    ).toBe('bullseye 083, 25, 17,000.')
    expect(
      inOneGo([
        { text: 'Viper one one', role: 'callsign' },
        { text: 'two five one point two five', role: 'value' },
      ]),
    ).toBe('Viper 11 251.25.')
    expect(withPauses([{ text: 'one niner thousand five hundred', role: 'value' }])).toBe('19,500.')
  })

  it('mit Pausen-Kommas zwischen den Teilen: jede ist richtig', () => {
    const failed = failures(withPauses)
    expect(failed.slice(0, 10), `${failed.length} von ${calls.length}`).toEqual([])
  }, 60_000)

  it('ohne Pausen in einem Zug: jede ist richtig', () => {
    const failed = failures(inOneGo)
    expect(failed.slice(0, 10), `${failed.length} von ${calls.length}`).toEqual([])
  }, 60_000)
})
