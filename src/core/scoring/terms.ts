/**
 * Die geschlossene Menge der Funkwörter für den Klangvergleich bei Brevity und Standardwörtern (`TermSounds` in
 * sound.ts, `ScoreOptions.terms`).
 *
 * - `terms`: Brevity, Standardwörter und Grundbegriffe aus dem Glossar, je Eintrag mit seinen Schreibvarianten. Gegen
 *   sie wird verglichen: Ein Verhörer zählt nur, wenn er keinem anderen dieser Einträge gleich nah oder näher liegt.
 * - `words`: alle Wörter, die im Funk vorkommen können – aus den Funksprüchen aller Austausche und Szenarien samt
 *   Würfelwerten, den Pools (Rufzeichen, Plätze, Träger, Muster, CAS), dem Glossar und dem Buchstabieralphabet. Ein
 *   richtig erkanntes Wort daraus zählt nie nach Klang für ein anderes („spiked west“ ist kein „spiked east“).
 */
import type { ContentIndex } from '../content/index'
import { normalizeTokens } from '../phraseology/normalize'
import type { TermEntry } from './sound'

export interface TermSet {
  terms: readonly TermEntry[]
  words: ReadonlySet<string>
}

/** Glossarbegriff ohne Klammerzusatz („contact (Flugsicherung)“ → „contact“). */
const bare = (word: string) =>
  word
    .replace(/\s*\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Alle Texte in einem Inhaltsobjekt (Funksprüche, Varianten, Würfelwerte, Notizen) – deutsche Notizen schaden nicht. */
function collectStrings(value: unknown, out: string[], seen: Set<object>): void {
  if (typeof value === 'string') {
    out.push(value)
    return
  }
  if (!value || typeof value !== 'object' || seen.has(value)) return
  seen.add(value)
  const items =
    value instanceof Map ? [...value.values()] : Array.isArray(value) ? value : Object.values(value)
  for (const item of items) collectStrings(item, out, seen)
}

const cache = new WeakMap<ContentIndex, TermSet>()

/** Die Funkwörter der Inhalte (mit Zwischenspeicher je Inhaltsstand). */
export function radioTerms(index: ContentIndex): TermSet {
  const hit = cache.get(index)
  if (hit) return hit
  const terms: string[][] = [
    ...index.brevity.map((b) => [b.word, ...(b.aliases ?? [])]),
    ...index.prowords.map((p) => [p.word]),
    ...index.basics.map((b) => [b.word, ...(b.aliases ?? [])]),
  ].map((entry) => entry.map(bare))
  const texts: string[] = [...terms.flat(), ...index.phonetic.letters.map((l) => l.word)]
  const seen = new Set<object>()
  for (const source of [
    index.exchanges,
    index.scenarios,
    index.callsigns,
    index.airfields,
    index.carriers,
    index.aircraftTypes,
    index.cas,
  ]) {
    collectStrings(source, texts, seen)
  }
  const words = new Set<string>()
  for (const t of texts) for (const w of normalizeTokens(t)) if (/^[a-z]+$/.test(w)) words.add(w)
  const set = { terms, words }
  cache.set(index, set)
  return set
}
