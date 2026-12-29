import type { ResolvedScenario, ResolvedTransmission } from '../core/drills/types'
import { scoreCall, type CallScore, type ScoreOptions } from '../core/scoring/score'
import { radioTerms } from '../core/scoring/terms'
import { knownNames } from '../core/speech/hints'
import { roleInfo } from './roles'
import { content } from './run'

/** Ergebnis eines getippten oder gesprochenen Funkspruchs (Eingabe in components/CallInput.tsx). */
export interface CallResult {
  correct: boolean
  score: number
  silent: boolean
  text: string
  detail?: CallScore
  /** Gesprochen: `text` ist das Transkript der Spracherkennung. */
  spoken?: boolean
  /** Gesprochen, zum Anzeigen: das Transkript mit Zahlen in Worten (`transcriptInWords`) – nicht im Checkride-Flug zeigen. */
  shown?: string
  /** Versuche, die vorher als „nicht richtig erkannt“ verworfen wurden. */
  rejected?: number
}

let names: string[] | null = null

/**
 * Bewertet einen getippten oder gesprochenen Funkspruch gegen eine Übertragung (Rollen-Labels auf Deutsch). Gesprochen
 * mit allen Namen und Funkwörtern der Inhalte: Ein Name, ein Brevity- oder Standardwort gilt auch, wenn die Erkennung
 * es nur so geschrieben hat, wie es klingt.
 */
export function scoreTransmission(
  text: string,
  t: ResolvedTransmission,
  options: ScoreOptions = {},
): CallScore {
  const opts =
    options.source === 'spoken'
      ? {
          ...options,
          names: options.names ?? (names ??= knownNames(content)),
          terms: options.terms ?? radioTerms(content),
        }
      : options
  return capWrongScore(
    scoreCall(text, t.segments, (r) => roleInfo(r).label, opts),
    t.segments,
  )
}

/**
 * Nicht richtig, aber volle Punkte – das gibt es bei einem falschen Wert in einem optionalen Teil („flight of two“ statt
 * „flight of four“) oder einem widersprüchlichen Zusatzwert. Dann zählt der Fehler wie ein halber Pflichtteil, damit nie
 * „✗ Nicht ganz (100 %)“ erscheint und das Szenario-Ergebnis zum Urteil passt.
 */
export function capWrongScore(
  r: CallScore,
  segments: readonly { optional?: boolean }[],
): CallScore {
  if (r.correct || r.score < 0.995) return r
  const required = Math.max(1, segments.filter((s) => !s.optional).length)
  return { ...r, score: Math.min(0.99, 1 - 0.5 / required) }
}

/**
 * Gesamtergebnis eines Szenarios: Durchschnitt über alles, was man tun musste –
 * Funksprüche bzw. Schweigen (results) und Funkgerät einstellen (tunes).
 */
export function scenarioScore(
  s: ResolvedScenario,
  results: Record<number, number>,
  tunes: Record<number, number> = {},
): number {
  const parts: number[] = []
  s.steps.forEach((st, i) => {
    if (st.tune) parts.push(tunes[i] ?? 0)
    if (st.you || st.silence || st.decode || st.form) parts.push(results[i] ?? 0)
  })
  if (parts.length === 0) return 1
  return parts.reduce((a, b) => a + b, 0) / parts.length
}
