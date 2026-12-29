/**
 * Funksprüche für die Messreihe: gewürfelt aus den Inhalten, richtig oder absichtlich falsch.
 *
 * Eine falsche Variante wird nur genommen, wenn die Bewertung sie getippt auch ablehnt. Dann misst die
 * Messreihe allein die Spracherkennung: Akzeptiert die Bewertung das Transkript einer falschen Variante,
 * hat die Erkennung den Fehler „weggehört“.
 *
 * Die falschen Fassungen selbst (`mutations`) entstehen ohne Blick auf die Bewertung – so können die Tests
 * prüfen, ob die Bewertung sie wirklich ablehnt.
 */
import type { ContentIndex } from '../content/index'
import type { ResolvedSegment, ResolvedTransmission } from '../drills/types'
import { resolveExchange, resolveScenario } from '../drills/resolve'
import type { Rng } from '../random/rng'
import { randomSelf, type ResolveEnv } from '../random/vars'
import { normalizeTokens } from '../phraseology/normalize'
import { scoreCall, type ScoreSegment } from '../scoring/score'
import { termDistance, termKey, type TermEntry } from '../scoring/sound'
import { hintStations, moduleOf, placeNames } from './hints'
import type { VariantKind } from './recording'

export { VARIANT_KINDS, VARIANT_LABEL, type VariantKind } from './recording'

export interface CallVariant {
  kind: VariantKind
  /** Was gesprochen wird (leer bei Stille). */
  text: string
  /** Soll die Bewertung den Funkspruch annehmen? Bei Stille darf gar nichts erkannt werden. */
  shouldAccept: boolean
  /** Bei falschen Varianten: welches Segment wie verändert wurde. */
  change?: { segment: number; from: string; to: string }
}

const DIGIT_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'niner',
] as const
const DIGIT_RE = /\b(zero|one|two|three|four|five|six|seven|eight|nine|niner)\b/gi

/** Der Funkspruch so, wie man ihn vorliest: Segmente mit Komma getrennt. */
export const spokenText = (segments: readonly ScoreSegment[]): string =>
  segments.map((s) => s.text).join(', ')

function withSegment(segments: readonly ScoreSegment[], index: number, text: string): string {
  return segments.map((s, i) => (i === index ? text : s.text)).join(', ')
}

/** Alle Stellen, an denen ein Ziffernwort steht. */
function digitSpots(text: string): { at: number; word: string }[] {
  return [...text.matchAll(DIGIT_RE)].map((m) => ({ at: m.index, word: m[0] }))
}

/** Ein Ziffernwort durch ein anderes ersetzen – Kandidaten in zufälliger Reihenfolge. */
function digitChanges(text: string, rng: Rng): string[] {
  const out: string[] = []
  for (const spot of rng.shuffle(digitSpots(text))) {
    const current = spot.word.toLowerCase() === 'nine' ? 'niner' : spot.word.toLowerCase()
    // Im Zehnerzahlwort („sixty-one“) gibt es kein „sixty-zero“
    const compound = text[spot.at - 1] === '-'
    for (const d of rng
      .shuffle(DIGIT_WORDS.filter((w) => w !== current && !(compound && w === 'zero')))
      .slice(0, 3)) {
      out.push(text.slice(0, spot.at) + d + text.slice(spot.at + spot.word.length))
    }
  }
  return out
}

function nameChanges(text: string, names: readonly string[], rng: Rng): string[] {
  const out: string[] = []
  for (const name of names) {
    const re = new RegExp(`\\b${name}\\b`, 'i')
    if (!re.test(text)) continue
    for (const other of rng
      .shuffle(names.filter((n) => n.toLowerCase() !== name.toLowerCase()))
      .slice(0, 3))
      out.push(text.replace(re, other))
  }
  return out
}

/** Gegenrichtung: „left“ ↔ „right“, Großschreibung bleibt. */
function sideChange(text: string): string {
  return text.replace(/\b(left|right)\b/gi, (w) => {
    const other = w.toLowerCase() === 'left' ? 'right' : 'left'
    return w[0] === w[0].toUpperCase() ? other[0].toUpperCase() + other.slice(1) : other
  })
}

// ---------------------------------------------------------------------------
// Falsche Fassungen – ohne Blick auf die Bewertung
// ---------------------------------------------------------------------------

/**
 * Arten, einen Funkspruch falsch zu machen. `digit` und `callsign` braucht die Messreihe; mit allen prüfen die Tests,
 * ob die Bewertung Falsches ablehnt.
 */
export const MUTATION_KINDS = ['digit', 'callsign', 'omit', 'side', 'negate'] as const
export type MutationKind = (typeof MUTATION_KINDS)[number]

export const MUTATION_LABEL: Record<MutationKind, string> = {
  digit: 'andere Ziffer in einem Pflichtteil',
  callsign: 'fremdes Rufzeichen',
  omit: 'Pflichtteil weggelassen',
  side: 'Gegenrichtung (left/right)',
  negate: '„negative“ vor einem Pflichtteil',
}

export interface Mutation {
  kind: MutationKind
  /** Der ganze Funkspruch, Segmente mit Komma getrennt. */
  text: string
  /** Welches Segment wie verändert wurde (`to` leer: weggelassen). */
  change: { segment: number; from: string; to: string }
}

const NEGATION_RE = /\b(negative|unable|no|not)\b/i

/** Formulierungen eines Teils: Text, gleichwertige (`alt`) und geduldete (`weak`). */
const formsOf = (s: ScoreSegment): string[] => [s.text, ...(s.alt ?? []), ...(s.weak ?? [])]

/** Welche Pflichtteile sich für die Art eignen. */
function mutable(kind: MutationKind, s: ScoreSegment): boolean {
  if (s.optional) return false
  const own = s.role === 'callsign' || s.role === 'addressee'
  if (kind === 'callsign') return s.role === 'callsign'
  if (kind === 'digit') return !own
  if (kind === 'side') return /\b(left|right)\b/i.test(s.text)
  // Nicht, wo eine Verneinung schon dazugehört („press“ oder „negative“ als Antwort)
  if (kind === 'negate') return !own && !formsOf(s).some((f) => NEGATION_RE.test(f))
  return true
}

const DIGIT_VALUE: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  niner: 9,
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

/**
 * Wörter eines Teils; Ziffernwörter in Folge werden zu einer Zahl („zero eight three“ → 83, dreistellig), ein
 * Zehnerzahlwort ebenso („thirty-two“ → 32).
 */
function valueTokens(text: string): (string | { n: number; digits: number })[] {
  const out: (string | { n: number; digits: number })[] = []
  let run: number[] = []
  const flush = () => {
    if (run.length) out.push({ n: Number(run.join('')), digits: run.length })
    run = []
  }
  for (const part of text.toLowerCase().split(/([\s,;:/]+)/)) {
    if (/^[\s,;:/]*$/.test(part)) {
      // Satzzeichen trennen Zahlen („BRAA zero eight three, two five“), Leerzeichen nicht
      if (/[,;:/]/.test(part)) flush()
      continue
    }
    const [tens, unit] = part.split('-')
    if (Object.hasOwn(DIGIT_VALUE, part)) run.push(DIGIT_VALUE[part])
    else if (
      Object.hasOwn(TENS, tens) &&
      (unit === undefined || Object.hasOwn(DIGIT_VALUE, unit))
    ) {
      flush()
      out.push({ n: TENS[tens] + (unit ? DIGIT_VALUE[unit] : 0), digits: 2 })
    } else {
      flush()
      out.push(part)
    }
  }
  flush()
  return out
}

/** Gleich bis auf Zahlen im Toleranzbereich (Peilungen über 360/000 hinweg)? */
function sameWithin(a: string, b: string, tolerance = 0): boolean {
  const x = valueTokens(a)
  const y = valueTokens(b)
  return (
    x.length === y.length &&
    x.every((t, k) => {
      const u = y[k]
      if (typeof t === 'string' || typeof u === 'string') return t === u
      const d = Math.abs(t.n - u.n)
      const bearing = t.digits === 3 && u.digits === 3 && t.n <= 360 && u.n <= 360
      return (bearing ? Math.min(d, 360 - d) : d) <= tolerance
    })
  )
}

/** Nach dem Inhalt selbst noch richtig: gleichwertige oder geduldete Formulierung, Zahl im Toleranzbereich. */
function stillRight(s: ScoreSegment, to: string): boolean {
  return formsOf(s).some((form) => sameWithin(to, form, s.tolerance))
}

/**
 * Alle falschen Fassungen einer Art, in zufälliger Reihenfolge – ungefiltert: Ob die Bewertung sie ablehnt, entscheidet
 * erst der Aufrufer. Weggelassen wird nur, was schon nach dem Inhalt richtig bleibt (`stillRight`).
 */
export function* mutations(
  segments: readonly ScoreSegment[],
  kind: MutationKind,
  rng: Rng,
  callsigns: readonly string[] = [],
): Generator<Mutation, void> {
  const candidates = segments.map((s, i) => ({ s, i })).filter(({ s }) => mutable(kind, s))
  for (const { s, i } of rng.shuffle(candidates)) {
    if (kind === 'omit') {
      yield {
        kind,
        text: spokenText(segments.filter((_, k) => k !== i)),
        change: { segment: i, from: s.text, to: '' },
      }
      continue
    }
    const changes =
      kind === 'callsign'
        ? rng.chance(0.5)
          ? [...nameChanges(s.text, callsigns, rng), ...digitChanges(s.text, rng)]
          : [...digitChanges(s.text, rng), ...nameChanges(s.text, callsigns, rng)]
        : kind === 'digit'
          ? digitChanges(s.text, rng)
          : kind === 'side'
            ? [sideChange(s.text)]
            : [`negative ${s.text}`]
    for (const to of changes) {
      if (stillRight(s, to)) continue
      yield { kind, text: withSegment(segments, i, to), change: { segment: i, from: s.text, to } }
    }
  }
}

/** Teile, deren Wortlaut genau zählt – beim Sprechen mit Klangvergleich gegen das Glossar (`TermSounds`). */
const TERM_ROLES = new Set(['brevity', 'proword'])

/** Falsche Fassung mit einem anderen Funkwort an der Stelle eines Brevity- oder Standardwort-Teils. */
export type TermMutation = Omit<Mutation, 'kind'> & { kind: 'term' }

/**
 * Falsche Fassungen mit einem anderen Funkwort: Ein Brevity- oder Standardwort-Teil (Pflicht) wird durch die am
 * ähnlichsten klingenden anderen Einträge des Glossars ersetzt („locked“ → „blocked“) – je Teil die `nearest` nächsten,
 * bei gleichem Abstand in zufälliger Reihenfolge. Damit prüfen Tests und Prüfreihe den Klangvergleich: Er darf Hörfehler
 * verzeihen, aber kein anderes Funkwort durchlassen. Ungefiltert wie `mutations`; weggelassen wird nur, was nach dem
 * Inhalt richtig bleibt.
 */
export function* termMutations(
  segments: readonly ScoreSegment[],
  terms: readonly TermEntry[],
  rng: Rng,
  nearest = 3,
): Generator<TermMutation, void> {
  const spellings = terms.map((entry) =>
    (typeof entry === 'string' ? [entry] : [...entry])
      .map((t) => normalizeTokens(t).join(' '))
      .filter(Boolean),
  )
  const candidates = segments
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => TERM_ROLES.has(s.role) && !s.optional)
  for (const { s, i } of rng.shuffle(candidates)) {
    const own = new Set(formsOf(s).map((f) => normalizeTokens(f).join(' ')))
    const key = termKey(s.text)
    // Nicht, was den Teil wörtlich enthält („pre contact“ für „contact“): Das prüft Zusätze, nicht den Klang
    const contains = (t: string) => [...own].some((o) => ` ${t} `.includes(` ${o} `))
    const ranked = rng
      .shuffle(
        spellings.filter((group) => group.length && !group.some((t) => own.has(t) || contains(t))),
      )
      .map((group) => ({
        to: group[0],
        d: Math.min(...group.map((t) => termDistance(key, termKey(t)))),
      }))
      .sort((a, b) => a.d - b.d)
    let taken = 0
    for (const { to } of ranked) {
      if (taken >= nearest) break
      if (stillRight(s, to)) continue
      taken++
      yield {
        kind: 'term',
        text: withSegment(segments, i, to),
        change: { segment: i, from: s.text, to },
      }
    }
  }
}

/**
 * Falsche Variante mit einem anderen, ähnlich klingenden Funkwort (`termMutations`) – nur, was die Bewertung getippt und
 * wie ein Transkript (ohne Klangvergleich) ablehnt, wie bei `makeVariant`. Null ohne Brevity- oder Standardwort-Teil.
 */
export function makeTermVariant(
  segments: readonly ScoreSegment[],
  terms: readonly TermEntry[],
  rng: Rng,
): Omit<CallVariant, 'kind'> | null {
  for (const m of termMutations(segments, terms, rng, 1)) {
    const rejected =
      !scoreCall(m.text, segments).correct &&
      !scoreCall(m.text.replace(/,/g, ''), segments, undefined, { source: 'spoken' }).correct
    if (rejected) return { text: m.text, shouldAccept: false, change: m.change }
  }
  return null
}

/**
 * Variante eines Funkspruchs. Null, wenn es die gewünschte Art hier nicht gibt (kein Rufzeichen,
 * keine Zahl) oder jede Änderung im Toleranzbereich bliebe.
 */
export function makeVariant(
  segments: readonly ScoreSegment[],
  kind: VariantKind,
  rng: Rng,
  callsigns: readonly string[] = [],
): CallVariant | null {
  if (kind === 'silence') return { kind, text: '', shouldAccept: false }
  if (kind === 'correct') return { kind, text: spokenText(segments), shouldAccept: true }
  for (const m of mutations(
    segments,
    kind === 'wrong-callsign' ? 'callsign' : 'digit',
    rng,
    callsigns,
  )) {
    // Für die Messreihe nur, was die Bewertung getippt (mit Kommas) und wie ein Transkript (ohne Kommas) ablehnt
    const rejected =
      !scoreCall(m.text, segments).correct &&
      !scoreCall(m.text.replace(/,/g, ''), segments, undefined, { source: 'spoken' }).correct
    if (rejected) return { kind, text: m.text, shouldAccept: false, change: m.change }
  }
  return null
}

// ---------------------------------------------------------------------------
// Funksprüche aus den Inhalten würfeln
// ---------------------------------------------------------------------------

export interface SpeakableCall {
  /** Herkunft, z. B. „exchange:m3-ready-departure#1“ oder „scenario:m3-taxi@4“. */
  source: string
  segments: ResolvedSegment[]
  /** Kontext für die Hinweise (nie die Lösung). */
  moduleId?: string
  stations: string[]
}

/** Alle eigenen Funksprüche (mindestens zwei Segmente) eines Durchlaufs mit gewürfeltem Rufzeichen. */
export function speakableCalls(index: ContentIndex, rng: Rng): SpeakableCall[] {
  const self = randomSelf(rng.fork('self'), index)
  // Kartenabhängig, damit beide Formen vorkommen („altimeter“ und „QNH“, „descend and maintain“ und „descend to“)
  const env = (label: string): ResolveEnv => ({
    rng: rng.fork(label),
    content: index,
    self,
    phraseology: 'map',
  })
  const out: SpeakableCall[] = []
  // Wie in der App (ui/speech.ts): andere Sprecher und der Platz aus dem Ort der Übung
  const speakers = (ts: readonly ResolvedTransmission[], place: string | undefined) =>
    hintStations(
      ts.filter((t) => !t.you && !t.skip).map((t) => t.speaker),
      placeNames(index, [place]),
    )
  for (const x of index.exchanges.values()) {
    if (x.id.startsWith('beispiel')) continue
    const r = resolveExchange(x, env(x.id))
    r.transmissions.forEach((t, i) => {
      if (t.you && !t.skip && t.segments.length > 1) {
        out.push({
          source: `exchange:${x.id}#${i}`,
          segments: t.segments,
          moduleId: moduleOf(index, { exchangeId: x.id }),
          stations: speakers(r.transmissions, r.place),
        })
      }
    })
  }
  for (const sc of index.scenarios.values()) {
    const r = resolveScenario(sc, env(sc.id))
    const heard = r.steps.flatMap((st) => [...st.hear, ...st.reply])
    const tuned = r.steps.flatMap((st) => (st.tune ? [st.tune.name] : []))
    r.steps.forEach((st, i) => {
      if (st.you && st.you.transmission.segments.length > 1) {
        out.push({
          source: `scenario:${sc.id}@${i}`,
          segments: st.you.transmission.segments,
          moduleId: moduleOf(index, { scenarioId: sc.id }),
          stations: hintStations(
            [...tuned, ...heard.filter((t) => !t.you).map((t) => t.speaker)],
            placeNames(
              index,
              r.steps.map((s) => s.place),
            ),
          ),
        })
      }
    })
  }
  return out
}

/** Alle Rufzeichen-Namen aus den Pools (für falsche Rufzeichen). */
export function callsignPool(index: ContentIndex): string[] {
  return [...new Set(Object.values(index.callsigns).flat())]
}
