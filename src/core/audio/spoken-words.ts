/**
 * Was die Sprachausgabe sprechen kann: alle Funksprüche der Inhalte (Wechsel, Szenarien, Übungen) mit gewürfelten
 * Werten aus mehreren Durchläufen, dazu die zitierten Funksprüche in Aufgaben (`quoted.ts`).
 * Grundlage für das Teil-Lexikon (`scripts/build-lexicon.ts`) und den Aussprache-Test (`coverage.test.ts`).
 */
import type { ContentIndex } from '../content/index'
import { resolveDrill, resolveExchange, resolveScenario } from '../drills/resolve'
import { createRng } from '../random/rng'
import { randomSelf } from '../random/vars'
import { tokenize } from './g2p'
import { quotedCalls } from './quoted'
import { spokenText } from './speech-text'

interface TransmissionLike {
  speaker: string
  skip?: boolean
  segments: readonly { text: string; spoken?: string }[]
}

const isTransmission = (v: object): v is TransmissionLike =>
  'speaker' in v && 'segments' in v && Array.isArray((v as { segments: unknown }).segments)

/**
 * Gesprochene Texte in einem aufgelösten Objekt: Übertragungen und die zitierten Funksprüche in Aufgabentexten
 * (`prompt` – nur dort bietet die Übung sie zum Anhören an).
 */
export function spokenTextsIn(
  value: unknown,
  out: string[] = [],
  seen = new Set<object>(),
): string[] {
  if (!value || typeof value !== 'object' || seen.has(value)) return out
  seen.add(value)
  if (isTransmission(value)) {
    if (!value.skip) out.push(spokenText(value))
    return out
  }
  for (const [key, v] of Object.entries(value)) {
    if (typeof v === 'string') {
      if (key === 'prompt' && v.includes('„')) for (const q of quotedCalls(v)) out.push(q.text)
    } else spokenTextsIn(v, out, seen)
  }
  return out
}

/** Gesprochene Texte aller Inhalte über `runs` Würfeldurchläufe (gleiche Startwerte wie im Aussprache-Test). */
export function spokenTexts(index: ContentIndex, runs: number): string[] {
  const out: string[] = []
  for (let i = 0; i < runs; i++) {
    const rng = createRng(`abdeckung-${i}`)
    const env = { rng, content: index, self: randomSelf(rng, index) }
    for (const x of index.exchanges.values()) spokenTextsIn(resolveExchange(x, env), out)
    for (const sc of index.scenarios.values()) spokenTextsIn(resolveScenario(sc, env), out)
    for (const d of index.drills.values()) spokenTextsIn(resolveDrill(d, env), out)
  }
  return out
}

/** Wörter (ohne Satzzeichen), wie die Aussprache sie nachschlägt. */
export function wordsOf(texts: Iterable<string>): Set<string> {
  const words = new Set<string>()
  for (const t of texts) for (const w of tokenize(t)) if (/^[A-Za-z]/.test(w)) words.add(w)
  return words
}
