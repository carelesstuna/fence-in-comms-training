/**
 * Schwierigkeit der Funkübungen mit Ton: wann der Text der Gegenstellen zu sehen ist.
 *
 * - Einfach: Der Text steht sofort da, ▶ spielt ihn ab.
 * - Mittel: Beim Abspielen erscheint der Text Wort für Wort, im Takt der Sprachausgabe, und verschwindet
 *   `AFTERGLOW_SECONDS` nach dem Ende wieder.
 * - Schwer: Der Text erscheint erst, wenn die Aufgabe beantwortet ist – abspielen geht beliebig oft.
 *
 * Gilt nur in Übungen und nur mit geladener Sprachausgabe; ohne Ton steht der Text immer da. Eigene Funksprüche
 * bleiben immer sichtbar, ebenso Leseseiten und Musterlösungen.
 */
import { t } from '../i18n'

export const LISTEN_DIFFICULTIES = ['easy', 'medium', 'hard'] as const
export type ListenDifficulty = (typeof LISTEN_DIFFICULTIES)[number]

/** So lange bleibt der Text in „Mittel“ nach dem Ende der Wiedergabe stehen. */
export const AFTERGLOW_SECONDS = 3

/** Name und Kurzbeschreibung je Schwierigkeit – Getter, damit die eingestellte Sprache gilt. */
export const DIFFICULTY_INFO: Record<
  ListenDifficulty,
  { readonly label: string; readonly short: string }
> = {
  easy: {
    get label() {
      return t('feedback.difficulty.easy')
    },
    get short() {
      return t('feedback.difficulty.easyText')
    },
  },
  medium: {
    get label() {
      return t('feedback.difficulty.medium')
    },
    get short() {
      return t('feedback.difficulty.mediumText', AFTERGLOW_SECONDS)
    },
  },
  hard: {
    get label() {
      return t('feedback.difficulty.hard')
    },
    get short() {
      return t('feedback.difficulty.hardText')
    },
  },
}

/** Zeitmarken einer abgespielten Übertragung, in Sekunden ab Beginn des Puffers. */
export interface VoiceMarks {
  /** Von der ersten bis zur letzten Silbe (ohne Squelch und Trägerrauschen davor und danach). */
  voice: readonly [number, number]
  /** Zeitfenster je Segment; null, wo keins bekannt ist (dann gleichmäßig über `voice` verteilt). */
  segments: readonly (readonly [number, number] | null)[]
}

const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean)

/**
 * Wie viele Wörter jedes Segments zur Zeit `time` schon zu sehen sind („Mittel“). Ein Wort erscheint, sobald die
 * Stimme bei ihm angekommen ist – innerhalb eines Segments nach Länge verteilt.
 */
export function visibleWords(
  segments: readonly { text: string }[],
  marks: VoiceMarks,
  time: number,
): number[] {
  const known = marks.segments.some(Boolean)
  // Ohne Zeitfenster: alles gleichmäßig nach Länge über die Stimme verteilen
  const total = segments.reduce((n, s) => n + s.text.length + 1, 0)
  const [v0, v1] = marks.voice
  let at = 0
  let prevEnd = v0
  return segments.map((seg, i) => {
    let win: readonly [number, number]
    if (known) {
      // Ohne eigenes Fenster (z. B. nichts zu sprechen): zusammen mit dem Segment davor
      win = marks.segments[i] ?? [prevEnd, prevEnd]
    } else {
      const from = v0 + ((v1 - v0) * at) / Math.max(1, total)
      at += seg.text.length + 1
      win = [from, v0 + ((v1 - v0) * at) / Math.max(1, total)]
    }
    prevEnd = win[1]
    const words = wordsOf(seg.text)
    if (time >= win[1]) return words.length
    if (time < win[0]) return 0
    const frac = (time - win[0]) / Math.max(1e-6, win[1] - win[0])
    const len = words.reduce((n, w) => n + w.length + 1, 0)
    let pos = 0
    let n = 0
    for (const w of words) {
      if (pos / len > frac) break
      n++
      pos += w.length + 1
    }
    return Math.max(1, n)
  })
}

/** Die ersten `n` Wörter eines Segmenttexts. */
export function firstWords(text: string, n: number): string {
  return wordsOf(text).slice(0, n).join(' ')
}
