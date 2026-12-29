/**
 * Hinweise für die Spracherkennung: Vokabular und Prompt (Whisper `--prompt` bzw. `initial_prompt`).
 *
 * **Nie die Lösung.** Die Hinweise hängen nur vom Modul, von den Stationen auf der Frequenz und vom Platz der
 * Übung ab, nie vom erwarteten Funkspruch – die Funktionen bekommen ihn gar nicht erst. Stünde er im Prompt,
 * „hörte“ Whisper die richtige Antwort, auch wenn man etwas anderes sagt. Deshalb enthält der Prompt
 * auch keine Zahlen (außer der festen Ziffernreihe, wenn ausgeschriebene Ziffern gewünscht sind).
 *
 * Whisper verträgt etwa 224 Tokens Prompt. Ausgewählt wird nach Vorrang: Ziffern (falls gewünscht),
 * Stationen samt eigenem Rufzeichen-Wort, Begriffe des Moduls, Standardwörter, Rufzeichen, Alphabet. Gruppen, in denen
 * eine Auswahl einzelne Möglichkeiten bevorzugen würde (Rufzeichen, Alphabet), kommen ganz oder gar nicht hinein.
 */
import type { ContentIndex } from '../content/index'
import type { Transmission, VarSpec } from '../content/schema'

export interface RecognitionHints {
  /** Prompt für Whisper (Liste von Begriffen, ohne Lösung und ohne Zahlen). */
  prompt: string
  /** Alle Begriffe im Prompt, z. B. für Engines mit Wortlisten. */
  vocabulary: string[]
  /** Ziffern ausgeschrieben erzwingen („one one“ statt „11“): Engines unterdrücken dann Ziffern in der Ausgabe. */
  spellDigits: boolean
}

export interface HintContext {
  /** Modul, aus dem der Funkspruch stammt (bestimmt die Auswahl der Begriffe). */
  moduleId?: string
  /**
   * Stationen auf der Frequenz, z. B. „Batumi Ground“, „Darkstar“ (Zahlen werden entfernt), dazu der Platz der Übung
   * (`hintStations`).
   */
  stations?: readonly string[]
  /**
   * Eigenes Rufzeichen, wie es in der Rahmenleiste steht („Viper 1-1“; die Zahl fällt weg). Der Name verrät nichts,
   * was nicht schon zu sehen ist – ohne ihn im Prompt schreibt Whisper gern „Piper“ für Viper.
   */
  callsign?: string
}

export interface HintOptions {
  spellDigits?: boolean
  /** Obergrenze in (geschätzten) Tokens. */
  maxTokens?: number
}

/**
 * Obergrenze des Prompts in geschätzten Tokens. Whisper nimmt höchstens 224 und schneidet sonst den Anfang ab (die
 * Stationen). Gemessen mit dem Tokenizer von Whisper an allen Prompts der Inhalte: echt/geschätzt 0,92–1,03, also
 * höchstens rund 211 echte Tokens.
 */
export const PROMPT_BUDGET = 205

/** Die feste Ziffernreihe im Prompt, wenn ausgeschriebene Ziffern gewünscht sind. */
export const DIGIT_PHRASE = 'zero, one, two, three, four, five, six, seven, eight, niner'

const NUMBER_WORDS =
  /\b(zero|one|two|three|four|five|six|seven|eight|nine|niner|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|tree|fife|fower)\b/i
/** Enthält der Text eine Zahl (Ziffern oder Zahlwort)? */
export const hasNumber = (s: string): boolean => /\d/.test(s) || NUMBER_WORDS.test(s)

/**
 * Die Rohzählung unten (vier Buchstaben je Token, jedes Satzzeichen eins) liegt an den Prompts der Inhalte 18–27 % zu
 * hoch: Häufige Wörter wie „roger“ oder „runway“ sind samt Leerzeichen davor ein einziges Token. Gemessen mit dem
 * Tokenizer von Whisper (base.en, derselbe GPT-2-BPE wie bei small.en).
 */
const TOKEN_FACTOR = 0.8

/**
 * Schätzung der Whisper-Tokens (GPT-2-BPE): je Wort ein Token pro angefangene vier Buchstaben, jedes Satzzeichen eins,
 * das Ganze mal `TOKEN_FACTOR`. An den Prompts der Inhalte trifft das im Mittel (echt/geschätzt 0,92–1,03).
 */
export function estimateTokens(text: string): number {
  let n = 0
  for (const w of text.split(/\s+/)) {
    if (!w) continue
    const core = w.replace(/[^\p{L}\p{N}']/gu, '')
    n += core ? Math.max(1, Math.ceil(core.length / 4)) : 0
    n += w.length - core.length
  }
  return Math.ceil(n * TOKEN_FACTOR)
}

// ---------------------------------------------------------------------------
// Module und Stationen
// ---------------------------------------------------------------------------

interface ModuleMap {
  exchange: Map<string, string>
  scenario: Map<string, string>
  texts: Map<string, string>
}
const moduleMaps = new WeakMap<ContentIndex, ModuleMap>()

function transmissionText(ts: readonly Transmission[]): string[] {
  return ts.flatMap((t) => t.segments.flatMap((s) => [s.text, ...(s.alt ?? [])]))
}

/**
 * Würfelwerte (oneOf) in der gesprochenen Form: „on the ramp“, nicht „auf dem Vorfeld“ – sonst passten deutsche
 * Glossarbegriffe („Platzrunde“) auf die geschriebene Form und landeten im Prompt.
 */
function oneOfTexts(vars: Record<string, VarSpec> | undefined): string[] {
  return Object.values(vars ?? {}).flatMap((spec) =>
    'oneOf' in spec
      ? spec.oneOf.map((item) => (typeof item === 'string' ? item : item.spoken))
      : [],
  )
}

/** Welche Funksprüche und Szenarien gehören zu welchem Modul (über die Lektionen)? Mit Cache. */
function moduleMap(index: ContentIndex): ModuleMap {
  const hit = moduleMaps.get(index)
  if (hit) return hit
  const exchange = new Map<string, string>()
  const scenario = new Map<string, string>()
  for (const lesson of index.lessons.values()) {
    for (const step of lesson.steps) {
      if (step.kind === 'drill') {
        const call = (index.drills.get(step.drillId) as { call?: string } | undefined)?.call
        if (call && !exchange.has(call)) exchange.set(call, lesson.module)
      } else if (step.kind === 'scenario') {
        for (const id of step.pick ?? [step.scenarioId])
          if (!scenario.has(id)) scenario.set(id, lesson.module)
      }
    }
  }
  // Texte je Modul (klein geschrieben): Segmente samt Varianten und Würfelwerte (oneOf in vars)
  const parts = new Map<string, string[]>()
  const add = (m: string, texts: string[]) => parts.set(m, [...(parts.get(m) ?? []), ...texts])
  for (const [id, m] of exchange) {
    const x = index.exchanges.get(id)
    if (x) add(m, [...transmissionText(x.transmissions), ...oneOfTexts(x.vars)])
  }
  for (const [id, m] of scenario) {
    const sc = index.scenarios.get(id)
    if (!sc) continue
    const ts = sc.steps.flatMap((st) => [
      ...st.hear,
      ...(st.you ? [st.you.transmission] : []),
      ...st.reply,
    ])
    add(m, [...transmissionText(ts), ...oneOfTexts(sc.vars)])
  }
  const texts = new Map([...parts].map(([m, list]) => [m, ` ${list.join(' \n ').toLowerCase()} `]))
  const map = { exchange, scenario, texts }
  moduleMaps.set(index, map)
  return map
}

/** Modul eines Funkspruchs oder Szenarios; undefined, wenn es in keiner Lektion vorkommt. */
export function moduleOf(
  index: ContentIndex,
  ref: { exchangeId?: string; scenarioId?: string; drillId?: string },
): string | undefined {
  const m = moduleMap(index)
  return (
    (ref.exchangeId && m.exchange.get(ref.exchangeId)) ||
    (ref.scenarioId && m.scenario.get(ref.scenarioId)) ||
    (ref.drillId && drillModule(index, ref.drillId)) ||
    undefined
  )
}

/**
 * Modul einer Übung: die Lektion, in der sie steht – sonst die Lektion, mit deren ID ihre ID beginnt (so heißen
 * die Fragen der Modulprüfung, z. B. „m1-l7-x-calc-tower“).
 */
function drillModule(index: ContentIndex, drillId: string): string | undefined {
  let prefix: { len: number; module: string } | undefined
  for (const lesson of index.lessons.values()) {
    if (lesson.steps.some((s) => s.kind === 'drill' && s.drillId === drillId)) return lesson.module
    if (drillId.startsWith(`${lesson.id}-`) && lesson.id.length > (prefix?.len ?? 0))
      prefix = { len: lesson.id.length, module: lesson.module }
  }
  return prefix?.module
}

/**
 * Stationsnamen ohne Zahlen und ohne Klammerzusatz: „Viper 1-1“ → „Viper“, „Darkstar (AWACS)“ → „Darkstar“, „Batumi
 * Ground“ bleibt. Doppelte fallen weg.
 */
export function stationNames(speakers: readonly string[]): string[] {
  const out: string[] = []
  for (const s of speakers) {
    const name = promptTerm(s)
      .replace(/[\d-]+/g, ' ')
      .split(/\s+/)
      .filter((w) => w && !NUMBER_WORDS.test(w))
      .join(' ')
      .trim()
    if (name && !out.some((o) => o.toLowerCase() === name.toLowerCase())) out.push(name)
  }
  return out
}

/**
 * Flugplatznamen, die in den Texten vorkommen – gedacht für den Ort der Übung („Platzrunde Seosan“ → „Seosan“). Bei einer
 * reinen Selbstansage spricht sonst niemand auf der Frequenz, und ohne den Namen im Prompt hört Whisper „Atomi“ für
 * Batumi. Der Ort steht ohnehin in der Rahmenleiste; der Name verrät also nichts, was nicht schon zu sehen ist.
 */
export function placeNames(index: ContentIndex, texts: readonly (string | undefined)[]): string[] {
  const text = ` ${texts.filter(Boolean).join(' \n ').toLowerCase()} `
  const out: string[] = []
  // Längere Namen zuerst, damit in „Senaki-Kolkhi“ nicht noch ein kürzerer Name einzeln dazukommt
  const names = [...new Set(index.airfields.map((a) => a.name))].sort(
    (a, b) => b.length - a.length || a.localeCompare(b),
  )
  for (const name of names) {
    if (occurrences(text, name) > 0 && !out.some((o) => occurrences(o.toLowerCase(), name) > 0))
      out.push(name)
  }
  return out
}

/**
 * Stationen für den Prompt: die anderen Sprecher (ohne Zahlen) und dazu die Plätze der Übung, soweit sie nicht schon in
 * einem Stationsnamen stecken („Batumi“ neben „Batumi Ground“ bringt nichts).
 */
export function hintStations(speakers: readonly string[], places: readonly string[]): string[] {
  const out = stationNames(speakers)
  for (const place of stationNames(places)) {
    if (!out.some((s) => occurrences(s.toLowerCase(), place) > 0)) out.push(place)
  }
  return out
}

// ---------------------------------------------------------------------------
// Vokabular
// ---------------------------------------------------------------------------

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Wie oft kommt der Begriff (als ganzes Wort) im Text vor? */
function occurrences(text: string, term: string): number {
  const re = new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRe(term.toLowerCase())}(?![\\p{L}\\p{N}])`,
    'gu',
  )
  return text.match(re)?.length ?? 0
}

/**
 * Glossarbegriff als Wort für den Prompt: ohne Klammerzusatz. „contact (Flugsicherung)“ trennt im Glossar zwei
 * gleichnamige Einträge – im Prompt stünde sonst ein deutsches Wort, das Whisper in die englische Erkennung zieht.
 */
export const promptTerm = (word: string): string =>
  word
    .replace(/\s*\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Brevity (samt Schreibvarianten), Standardwörter und Grundbegriffe – ohne Zahlen, klein geschrieben. */
function glossaryTerms(index: ContentIndex): string[] {
  const all = [
    ...index.brevity.flatMap((b) => [b.word, ...b.aliases]),
    ...index.prowords.map((p) => p.word),
    ...index.basics.flatMap((b) => [b.word, ...b.aliases]),
  ]
  const seen = new Set<string>()
  const out: string[] = []
  for (const t of all) {
    const w = promptTerm(t).toLowerCase()
    // Kurze Allerweltswörter („in“, „up“) helfen der Erkennung nicht und kosten Platz
    if (w.length < 4 || hasNumber(w) || seen.has(w)) continue
    seen.add(w)
    out.push(w)
  }
  return out
}

/** Zwischenspeicher je Inhaltsstand und Modul: Die Zählung läuft über alle Glossarbegriffe und den ganzen Modultext. */
const MODULE_TERMS = new WeakMap<ContentIndex, Map<string, string[]>>()

/** Begriffe, die in den Funksprüchen des Moduls vorkommen – häufige zuerst. */
function moduleTerms(index: ContentIndex, moduleId: string | undefined): string[] {
  const text = moduleId ? moduleMap(index).texts.get(moduleId) : undefined
  if (!moduleId || !text) return []
  let cache = MODULE_TERMS.get(index)
  if (!cache) MODULE_TERMS.set(index, (cache = new Map()))
  const hit = cache.get(moduleId)
  if (hit) return [...hit]
  const terms = glossaryTerms(index)
    .map((term) => ({ term, n: occurrences(text, term) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.term.localeCompare(b.term))
    .map((x) => x.term)
  cache.set(moduleId, terms)
  return [...terms]
}

/**
 * Alle Namen der Inhalte für den Klangvergleich der Bewertung (`ScoreOptions.names`): Plätze samt Alternativnamen
 * („Kunsan“ zu Gunsan) und die Rufzeichen-Namen aus den Pools.
 */
export function knownNames(index: ContentIndex): string[] {
  return [
    ...new Set([
      ...index.airfields.flatMap((a) => [a.name, ...a.aliases]),
      ...Object.values(index.callsigns).flat(),
    ]),
  ]
}

function callsignNames(index: ContentIndex): string[] {
  return [...new Set(Object.values(index.callsigns).flat())].filter((n) => !hasNumber(n))
}

const SPOKEN_WORDS = new WeakMap<ContentIndex, Set<string>>()
const wordsOf = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}']+/u)
    .filter(Boolean)

/**
 * Alle Wörter, die im Funk vorkommen können: Funksprüche aller Austausche und Szenarien samt Varianten und Würfelwerten,
 * Platz- und Rufzeichen-Namen, Alphabet und Glossar. Mit Cache.
 */
function spokenWords(index: ContentIndex): Set<string> {
  const hit = SPOKEN_WORDS.get(index)
  if (hit) return hit
  const words = new Set<string>()
  const add = (texts: readonly string[]) =>
    texts.forEach((t) => wordsOf(t).forEach((w) => words.add(w)))
  for (const x of index.exchanges.values())
    add([...transmissionText(x.transmissions), ...oneOfTexts(x.vars)])
  for (const sc of index.scenarios.values()) {
    const ts = sc.steps.flatMap((st) => [
      ...st.hear,
      ...(st.you ? [st.you.transmission] : []),
      ...st.reply,
    ])
    add([...transmissionText(ts), ...oneOfTexts(sc.vars)])
  }
  add(index.airfields.flatMap((a) => [a.name, ...a.aliases]))
  add(Object.values(index.callsigns).flat())
  add(index.phonetic.letters.map((l) => l.word))
  add(glossaryTerms(index))
  SPOKEN_WORDS.set(index, words)
  return words
}

/**
 * Nur Stationen, deren Wörter im Funk vorkommen. Sprecher-Bezeichnungen der Oberfläche sind deutsch („Hinterer Sitz“,
 * „zwei Stationen gleichzeitig“) – im Prompt zögen sie Whisper aus der englischen Erkennung.
 */
function onAir(index: ContentIndex, names: readonly string[]): string[] {
  const spoken = spokenWords(index)
  return names.filter((n) => wordsOf(n).every((w) => spoken.has(w)))
}

/**
 * Prompt und Vokabular für einen Funkspruch – nur aus Modul, Stationen und eigenem Rufzeichen, nie aus der Lösung.
 */
export function buildHints(
  index: ContentIndex,
  ctx: HintContext = {},
  opts: HintOptions = {},
): RecognitionHints {
  const spellDigits = opts.spellDigits ?? false
  const budget = opts.maxTokens ?? PROMPT_BUDGET
  let used = 0
  const fits = (items: readonly string[]) => estimateTokens(items.join(', ')) + 2 <= budget - used
  const take = (items: readonly string[]): string[] => {
    const out: string[] = []
    for (const it of items) {
      if (!fits([...out, it])) break
      out.push(it)
    }
    if (out.length) used += estimateTokens(out.join(', ')) + 2
    return out
  }
  const all = (items: readonly string[]): string[] => {
    if (!items.length || !fits(items)) return []
    used += estimateTokens(items.join(', ')) + 2
    return [...items]
  }

  // Die Ziffernreihe zuerst: Ohne sie schreibt Whisper Ziffern, auch wenn sie unterdrückt werden
  const digits = spellDigits ? all([DIGIT_PHRASE]) : []
  // Das eigene Rufzeichen hinter den Stationen, wie im Funkspruch: „Darkstar, Viper …“. Es kommt aus dem Profil oder
  // einem Pool und steht nicht unbedingt in den Texten – deshalb ohne die Prüfung auf Funkwörter.
  const self = stationNames(ctx.callsign ? [ctx.callsign] : [])
  const stations = take(stationNames([...onAir(index, stationNames(ctx.stations ?? [])), ...self]))
  const taken = new Set(stations.map((s) => s.toLowerCase()))
  const fresh = (list: string[]) => {
    const out = list.filter((t) => !taken.has(t.toLowerCase()))
    for (const t of out) taken.add(t.toLowerCase())
    return out
  }
  const terms = take(fresh(moduleTerms(index, ctx.moduleId)))
  const core = new Set(
    index.prowords.filter((p) => p.layer === 'core').map((p) => promptTerm(p.word).toLowerCase()),
  )
  const prowords = take(fresh([...core].filter((w) => w && !hasNumber(w))))
  const callsigns = all(fresh(callsignNames(index)))
  const alphabet = all(index.phonetic.letters.map((l) => l.word))

  // Stationen zuerst: Stehen sie am Ende (direkt vor der Aufnahme), hält Whisper den Namen für schon
  // gesagt und lässt ihn am Anfang des Funkspruchs weg („Darkstar, Ford seven one …“ → „471 …“)
  const groups = [stations, alphabet, callsigns, digits, prowords, terms].filter((g) => g.length)
  const prompt = groups.map((g) => g.join(', ')).join('. ') + (groups.length ? '.' : '')
  return {
    prompt,
    vocabulary: [...stations, ...terms, ...prowords, ...callsigns, ...alphabet],
    spellDigits,
  }
}
