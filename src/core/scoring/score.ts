/**
 * Bewertung eines getippten (später gesprochenen) Funkspruchs gegen die erwartete Übertragung.
 *
 * Jedes Segment der Übertragung ist ein Slot. Pro Slot wird geprüft, ob er vorkommt, an der richtigen
 * Stelle steht und – bei Zahlen – im Toleranzbereich liegt. Übrige Wörter werden als Füllwörter oder
 * Zusätze gemeldet. Ergebnis: richtig/falsch, Teilpunkte und konkrete Hinweise.
 *
 * Zahlen dürfen so getippt werden, wie man sie aufschreibt oder spricht: „Two 7.2“, „090/25“,
 * „25,000“, „251,25“, „FL220“, „two five thousand“. Laufen zwei Zahlen ohne Trenner zusammen
 * („Two seven point two“ → 27.2), werden sie anhand der erwarteten Werte wieder getrennt –
 * so funktioniert die Bewertung auch für Sprach-Transkripte ohne Kommas.
 */
import { t } from '../i18n'
import {
  digitWordTypo,
  matchAny,
  normalizeTokens,
  normalizeTokensWithDigits,
  NUMBER_WORDS,
  type SpellingFix,
} from '../phraseology/normalize'
import { COMMON_WORDS, NameSounds, NEGATIONS, TermSounds } from './sound'
import type { TermSet } from './terms'
import { classifyExtra, keywordWhy, missingWhy, type ExtraNote } from './why'

export type { ExtraKind, ExtraNote } from './why'

export interface ScoreSegment {
  text: string
  role: string
  /** Fehlt es, ist das nur ein Hinweis. */
  optional?: boolean
  /** Pflichtteil, dessen Fehlen besonders hervorgehoben wird (hold short, Rufzeichen …). */
  critical?: boolean
  /** Gleichwertige Formulierungen, z. B. "five by five" für "loud and clear". */
  alt?: string[]
  /**
   * Formulierungen, die gelten, aber nicht nach Vorschrift sind („Two“ statt „Wolf eight two“, „angels 23“ statt
   * „22.6“): Der Teil zählt als richtig, bringt aber nur halbe Punkte und einen Hinweis (`weakNote`).
   */
  weak?: string[]
  weakNote?: string
  /** Erlaubte Abweichung bei Zahlen (z. B. 3 für ±3°). */
  tolerance?: number
  /** Darf an beliebiger Stelle stehen. */
  free?: boolean
}

export type SlotStatus = 'ok' | 'wrong' | 'misplaced' | 'missing' | 'skipped'

export interface SlotResult {
  index: number
  status: SlotStatus
  /** Was der Nutzer an dieser Stelle gesagt hat (bei wrong). */
  heard?: string
  /** Fast richtig (z. B. ein Wort fehlt) – gibt halbe Punkte. */
  near?: boolean
  /** Gilt, aber nicht nach Vorschrift (eine `weak`-Formulierung) – halbe Punkte, bleibt richtig. */
  weak?: boolean
  /** Wert richtig, nur die Schreibweise nicht (Ziffern statt Worten): kleiner Abzug, nie ein kritischer Fehler. */
  form?: boolean
}

export interface CallScore {
  correct: boolean
  score: number
  slots: SlotResult[]
  /** Zusätzliche, nicht erwartete Wörter. */
  extras: string[]
  /** Davon typische Füllwörter (roger, please, äh …). */
  fillers: string[]
  /** Hinweise für die Anzeige. */
  issues: string[]
  /** Das Gesagte Wort für Wort (aufbereitet), jeweils mit dem Segment, dem es zugeordnet wurde. */
  heard: { text: string; slot?: number }[]
  /**
   * Mindestens ein Teil in einer Form, die gilt, aber nicht der Vorschrift entspricht – oder etwas zusätzlich Gesagtes,
   * das falsch ist („for the option“ ohne Tower, siehe `extraNotes`).
   */
  weak: boolean
  /** Nicht richtig, aber nur wegen der Schreibweise (Ziffern statt Worten): im Checkride kein kritischer Fehler. */
  formOnly?: boolean
  /**
   * Zusätzlich Gesagtes ohne Füllwörter, je zusammenhängendes Stück eingeordnet: unnötig, falsch oder optional – mit
   * kurzer Begründung. Die Meldungen in `issues` („Zusätzlich gesagt: … – unnötig: …“) beruhen darauf.
   */
  extraNotes?: ExtraNote[]
}

// ---------------------------------------------------------------------------
// Tokens mit Zahlengruppen
// ---------------------------------------------------------------------------

type Num = { n: number; text: string }
/**
 * `readings`: Lesarten gesprochener Zahlen, die mehrdeutig sind – „forty seven two zero thousand“ ist
 * 47 und 20000 oder 40 und 720000, „twenty five thousand“ ist 25000 oder 20 und 5000. Die erste Lesart
 * gilt, wenn nichts anderes besser zu den erwarteten Werten passt.
 */
/**
 * `digits`: Die Zahl wurde (mindestens teilweise) mit Ziffern geschrieben („11“, „1-1“), nicht in Worten.
 *
 * `scaled`: Die Zahl kam mit „thousand“/„hundred“ zustande – `text` sind die Ziffern davor, der Wert ist
 * `text × mult + add`. Laufen davor weitere Zahlen ohne Trenner hinein („bullseye 083, 25, 17,000“ ergibt
 * die Ziffern 0832517), gehört der Faktor nur zur letzten; `cuts` trennt anhand der erwarteten Werte.
 *
 * `compound`: als Zehner- oder Zehnerzahlwort gesprochen („fifty-one“, „fifteen“) statt Ziffer für Ziffer.
 *
 * `count`: Ein Flugzeugtyp folgt („Rage 8 two Hornets“ = 82 Hornets) – die letzte Ziffer kann die Anzahl sein.
 */
type Scale = { text: string; mult: number; add: number }
/**
 * `from`/`to`: Zeichenbereich im bewerteten Text, aus dem das Stück stammt – so zitiert eine Meldung das Gesagte, wie es
 * eingegeben wurde („two nine seven five“, nicht „2975“). Nur aus `itemsOf` mit Bereichen.
 * `tok` (Zahlen): der Bereich jedes Tokens der Zahl, damit eine zerlegte Zahl je Teil ihre Wörter behält.
 */
type Span = { from?: number; to?: number }
type Item =
  | ({ kind: 'word'; w: string; i: number } & Span)
  | ({
      kind: 'num'
      n: number
      text: string
      i: number
      readings?: Num[][]
      digits?: boolean
      scaled?: Scale
      compound?: boolean
      count?: boolean
      tok?: [number, number][]
    } & Span)
type NumItem = Extract<Item, { kind: 'num' }>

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

/** Rufnamen von Flugzeugmustern (wie im Funk, „two Hornets“) – Einzahl, die Mehrzahl hängt ein „s“ an. */
const TYPE_NAMES = new Set([
  'viper',
  'hornet',
  'hog',
  'hawg',
  'warthog',
  'eagle',
  'apache',
  'hokum',
  'sabre',
  'fagot',
  'phantom',
  'tiger',
  'fishbed',
  'viggen',
  'mirage',
  'huey',
  'tomcat',
  'fulcrum',
  'flanker',
  'frogfoot',
  'hip',
  'mustang',
  'thunderbolt',
  'spitfire',
  'harrier',
  'tornado',
  'typhoon',
  'gripen',
  'rafale',
  'herc',
  'hercules',
  'ship',
  'fighter',
  'bomber',
  'helicopter',
  'helo',
  'jet',
])
/** Buchstaben vor der Nummer einer Typenbezeichnung („A-10C“ = „a 10 c“, „F/A-18“, „MiG-29“, „Su-27“). */
const TYPE_PREFIXES = new Set([
  'a',
  'f',
  'fa',
  'c',
  'kc',
  'b',
  'e',
  'su',
  'mig',
  'ah',
  'uh',
  'mi',
  'ka',
  'av',
  'p',
  'bf',
  'fw',
  'ajs',
])

/**
 * Steht ab `i` ein Flugzeugtyp, wie er nach einer Anzahl kommt („two Hornets“, „two A-10C“, „two-ship“)? Ein Rufname
 * nur in der Mehrzahl – „312 Hornet ball“ ist die Seitennummer vor dem Typ, keine Anzahl.
 */
function isCountNoun(t: readonly string[], i: number): boolean {
  const w = t[i] ?? ''
  if (w === 'ship' || (w.endsWith('s') && TYPE_NAMES.has(w.slice(0, -1)))) return true
  if (w === 'f' && t[i + 1] === 'a') return true
  return TYPE_PREFIXES.has(w) && /^\d$/.test(t[i + 1] ?? '')
}

/**
 * Fasst Ziffernfolgen ("2 6 0 . 0") und Zahlwörter ("twenty five") zu Zahlen zusammen.
 * Kommas, Semikolons und Schrägstriche trennen Zahlengruppen: "Viper 1-1, 260.0" ergibt 11 und 260.0,
 * "090/25" ergibt 090 und 25.
 */
export function toItems(text: string): Item[] {
  return itemsOf(text, false)
}

/** Wie `toItems`; mit `spans` merkt sich jedes Stück seinen Zeichenbereich im Text (`from`/`to`). */
function itemsOf(text: string, spans: boolean): Item[] {
  const items: Item[] = []
  let offset = 0
  for (const chunk of text.split(/[,;/]/)) {
    items.push(...chunkItems(chunk, spans ? offset : undefined))
    offset += chunk.length + 1
  }
  return items.map((it, i) => ({ ...it, i }))
}

/**
 * Zeichenbereich jedes Tokens: das eingegebene Wort, aus dem es stammt („260.0“ ergibt fünf Tokens mit demselben Wort).
 * Zieht der Normalisierer Wörter zusammen („x ray“, „270 deg“), wird Präfix für Präfix gezählt.
 */
function tokenSpans(chunk: string, offset: number, count: number): [number, number][] {
  const words = [...chunk.matchAll(/\S+/g)].map((m) => ({
    w: m[0],
    from: offset + m.index,
    to: offset + m.index + m[0].length,
  }))
  const per = words.map((x) => normalizeTokens(x.w).length)
  const spans: [number, number][] = []
  if (per.reduce((a, b) => a + b, 0) === count) {
    words.forEach((x, k) => {
      for (let n = 0; n < per[k]; n++) spans.push([x.from, x.to])
    })
    return spans
  }
  for (const x of words) {
    const upTo = normalizeTokens(chunk.slice(0, x.to - offset)).length
    if (upTo > spans.length) {
      while (spans.length < upTo) spans.push([x.from, x.to])
    } else if (spans.length > 0) {
      // zusammengezogen: das Wort gehört zum Token davor
      spans.length = Math.max(1, upTo)
      spans[spans.length - 1] = [spans[spans.length - 1][0], x.to]
    }
  }
  while (spans.length < count) spans.push(spans.at(-1) ?? [offset, offset + chunk.length])
  return spans.slice(0, count)
}

function chunkItems(text: string, offset?: number): Item[] {
  const { tokens: t, digits } = normalizeTokensWithDigits(text)
  const items: Item[] = []
  const sp = offset === undefined ? undefined : tokenSpans(text, offset, t.length)
  const tokenCount = t.length
  /** Bereich der Tokens [a, b) im Text – samt Bereich je Token bei Zahlen. */
  const spanOf = (a: number, b: number, num = false): Span & { tok?: [number, number][] } => {
    if (!sp || b <= a || a >= tokenCount) return {}
    const last = Math.min(b, tokenCount) - 1
    return { from: sp[a][0], to: sp[last][1], ...(num && { tok: sp.slice(a, last + 1) }) }
  }
  const push = (it: Item, a: number, b: number) =>
    items.push({ ...it, ...spanOf(a, b, it.kind === 'num') })
  for (let i = 0; i < t.length;) {
    if (/^\d$/.test(t[i])) {
      let s = ''
      let written = false
      const start = i
      // höchstens ein Dezimalpunkt – "9.9.9" ist keine Zahl
      while (
        i < t.length &&
        (/^\d$/.test(t[i]) || (t[i] === '.' && !s.includes('.') && /^\d$/.test(t[i + 1] ?? '')))
      ) {
        if (digits[i]) written = true
        s += t[i++]
      }
      // "two five thousand" = 25000, "one niner thousand five hundred" = 19500, "five hundred" = 500
      let mult = 1
      let add = 0
      if (!s.includes('.') && t[i] === 'thousand') {
        mult = 1000
        i++
        if (/^\d$/.test(t[i] ?? '') && t[i + 1] === 'hundred') {
          add += Number(t[i]) * 100
          i += 2
        }
      } else if (!s.includes('.') && t[i] === 'hundred') {
        mult = 100
        i++
      }
      // "two hundred fifty" = 250, "one thousand two hundred fifty" = 1250 (Meter und Höhen als Zahlwort)
      if (mult > 1 && (TENS[t[i]] !== undefined || TEENS[t[i]] !== undefined)) {
        const tens = TENS[t[i]]
        add += tens ?? TEENS[t[i]]
        i++
        if (tens !== undefined && /^[1-9]$/.test(t[i] ?? '')) add += Number(t[i++])
      }
      if (mult > 1) {
        const n = Number(s) * mult + add
        push(
          {
            kind: 'num',
            n,
            text: String(n),
            i: start,
            scaled: { text: s, mult, add },
            ...(written && { digits: true }),
          },
          start,
          i,
        )
        continue
      }
      const n = Number(s)
      // „Rage 8, two Hornets“ ohne Komma: Die letzte Ziffer kann die Anzahl vor dem Flugzeugtyp sein (`splitMergedNumbers`)
      const count =
        s.length > 1 && !s.includes('.') && /^[1-4]$/.test(t[i - 1]) && isCountNoun(t, i)
      // „C one thirty“ = C-130: Nach dem Buchstaben einer Typenbezeichnung ist „one thirty“ eine Zahl
      const val =
        s.length === 1 && /^[a-z]$/.test(t[start - 1] ?? '')
          ? (TENS[t[i]] ?? TEENS[t[i]])
          : undefined
      if (val !== undefined) {
        let j = i + 1
        let v = val
        if (TENS[t[i]] !== undefined && /^[1-9]$/.test(t[j] ?? '')) v += Number(t[j++])
        if (!/^(\d|\.|thousand|hundred)$/.test(t[j] ?? '')) {
          const whole = n * 100 + v
          const readings = [
            [{ n: whole, text: String(whole) }],
            [
              { n, text: s },
              { n: v, text: String(v) },
            ],
          ]
          push({ kind: 'num', n: whole, text: String(whole), i: start, readings }, start, j)
          i = j
          continue
        }
      }
      push(
        {
          kind: 'num',
          n,
          text: s,
          i: start,
          ...(written && { digits: true }),
          ...(count && { count }),
        },
        start,
        i,
      )
      continue
    }
    if (TENS[t[i]] !== undefined) {
      const tens = TENS[t[i]]
      const start = i++
      if (!/^[1-9]$/.test(t[i] ?? '')) {
        // „twenty thousand“ = 20000 (Kontakthöhe, wie AWACS sie spricht)
        if (t[i] === 'thousand') {
          i++
          push({ kind: 'num', n: tens * 1000, text: String(tens * 1000), i: start }, start, i)
        } else {
          push({ kind: 'num', n: tens, text: String(tens), i: start, compound: true }, start, i)
        }
        continue
      }
      const unit = t[i++]
      // Folgt direkt eine weitere Zahl, ist das Gesprochene mehrdeutig: zwei Lesarten
      let run = ''
      while (
        i < t.length &&
        (/^\d$/.test(t[i]) ||
          (t[i] === '.' && run !== '' && !run.includes('.') && /^\d$/.test(t[i + 1] ?? '')))
      )
        run += t[i++]
      let mult = 1
      if (!run.includes('.') && t[i] === 'thousand') {
        mult = 1000
        i++
      }
      const make = (s: string): Num =>
        mult === 1
          ? { n: Number(s), text: s }
          : { n: Number(s) * mult, text: String(Number(s) * mult) }
      const plain = (n: number): Num => ({ n, text: String(n) })
      const both = tens + Number(unit)
      let readings: Num[][]
      if (!run && mult === 1) {
        // „forty one“
        push({ kind: 'num', n: both, text: String(both), i: start, compound: true }, start, i)
        continue
      } else if (!run)
        readings = [[make(String(both))], [plain(tens), make(unit)]] // „twenty five thousand“
      else
        readings = [
          [plain(both), make(run)],
          [plain(tens), make(unit + run)],
        ] // „forty one one thousand“
      const first = readings[0][0]
      push(
        {
          kind: 'num',
          n: first.n,
          text: first.text,
          i: start,
          readings: readings.length > 1 || readings[0].length > 1 ? readings : undefined,
        },
        start,
        i,
      )
      continue
    }
    if (TEENS[t[i]] !== undefined) {
      // „fifteen thousand“ = 15000 (Kontakthöhe)
      const n = t[i + 1] === 'thousand' ? TEENS[t[i]] * 1000 : TEENS[t[i]]
      push(
        { kind: 'num', n, text: String(n), i, ...(n < 1000 && { compound: true }) },
        i,
        i + (n >= 1000 ? 2 : 1),
      )
      i += n >= 1000 ? 2 : 1
      continue
    }
    push({ kind: 'word', w: t[i], i }, i, i + 1)
    i++
  }
  return items
}

/** Komma zwischen Ziffern: Dezimalkomma ("251,25") oder Tausender ("25,000") – je nachdem, was erwartet wird. */
function resolveDigitCommas(input: string, expected: Set<number>): string {
  return input.replace(/(\d+),(\d+)(?![\d.])/g, (whole, a: string, b: string) => {
    const asDecimal = `${a}.${b}`
    const asThousands = `${a}${b}`
    if (expected.has(Number(asDecimal))) return asDecimal
    // Tausendertrenner nur vor genau drei Ziffern: „25,000“, nicht „2,5000“
    if (b.length === 3 && expected.has(Number(asThousands))) return asThousands
    if (b.length === 3 && b.endsWith('00')) return asThousands
    if (b.length <= 2) return asDecimal
    return whole
  })
}

const shapeOf = (s: string) => `${s.length}:${s.indexOf('.')}`
const isNumberText = (s: string) => /^\d+(\.\d+)?$/.test(s)

/** Passt eine getippte Zahl zu einer erwarteten? Genau = 1, nur die Form (Stellen, Komma) = 0.5. */
function fit(piece: Num, e: Num): number {
  if (piece.text === e.text || (piece.n === e.n && !zeroPadded(piece.text, e.text))) return 1
  return isNumberText(piece.text) && shapeOf(piece.text) === shapeOf(e.text) ? 0.5 : 0
}

const intLength = (s: string) => (s.includes('.') ? s.indexOf('.') : s.length)

/**
 * Zwei oder mehr Nullen vor der Zahl, die der erwartete Wert nicht hat: keine Schreibweise desselben Werts, sondern eine
 * zusätzliche Zahl, die ohne Pause hineingelaufen ist – „zero zero, one two zero“ ist nicht 120 (mit „thousand“ siehe
 * `zerosApart`). Eine Null mehr gilt weiter: „runway zero niner“ = „runway niner“.
 */
function zeroPadded(got: string, want: string): boolean {
  const zeros = (s: string) => /^0*/.exec(s)![0].length
  return zeros(got) - zeros(want) >= 2 && intLength(got) - intLength(want) >= 2
}

/**
 * Alle Möglichkeiten, eine Ziffernfolge in aufeinanderfolgende erwartete Zahlen ab `j` zu zerlegen.
 * Der letzte Teil darf ein Rest sein: bei einer Zahl mit „thousand“/„hundred“ trägt er den Faktor („083 25 17 thousand“
 * = 083, 25, 17000); sonst eine Zahl der richtigen Größenordnung mit anderen Nachkommastellen („Viper 11, 251.2“ statt
 * „251.25“) – dann meldet die Bewertung den falschen Wert, statt die ganze Zahl zu verwerfen.
 */
function cuts(u: NumItem, expected: Num[], j: number): { parts: Num[]; value: number }[] {
  const out: { parts: Num[]; value: number }[] = []
  const src = u.scaled?.text ?? u.text
  const tail = (rest: string): Num => {
    if (!u.scaled) return { n: Number(rest), text: rest }
    const n = Number(rest) * u.scaled.mult + u.scaled.add
    return { n, text: String(n) }
  }
  const walk = (pos: number, k: number, parts: Num[], value: number) => {
    if (pos === src.length) {
      if (parts.length >= 2 && parts.some((p, x) => fit(p, expected[j + x]) === 1))
        out.push({ parts, value })
      return
    }
    if (k >= expected.length || parts.length >= 8) return
    const e = expected[k]
    const rest = src.slice(pos)
    // der Rest als letzter Teil: mit Faktor oder mit anderen Nachkommastellen (bei gleicher Länge übernimmt das der Schnitt
    // unten). Sonst nicht – „060“ ist nicht 0 und 60, „zero one, zero zero, five“ nicht 01 und 5.
    const decimal = rest.includes('.') || e.text.includes('.')
    if (pos > 0 && isNumberText(rest) && (u.scaled || (decimal && rest.length !== e.text.length))) {
      const piece = tail(rest)
      const f = fit(piece, e)
      // mit Faktor auch ein Rest anderer Größe: „flight of two, zero thousand five hundred“ ist 2 und ein falscher Wert,
      // nicht ein falsches „flight of 20500“ (ein genau passender Teil bleibt Bedingung, siehe oben)
      if (f > 0 || u.scaled || (decimal && intLength(piece.text) === intLength(e.text)))
        walk(src.length, k + 1, [...parts, piece], value + f)
    }
    const text = src.slice(pos, pos + e.text.length)
    // mit Faktor bleibt für den letzten Teil mindestens eine Ziffer
    if (text.length < e.text.length || (u.scaled && text.length === rest.length)) return
    const piece = { n: Number(text), text }
    const f = fit(piece, e)
    if (f > 0) walk(pos + e.text.length, k + 1, [...parts, piece], value + f)
  }
  walk(0, j, [], 0)
  return out
}

/**
 * Zusammengelaufene Zahlen anhand der erwarteten Reihenfolge trennen: „27.2“ bei erwartetem
 * „2“ (Rufzeichen) und „7.2“ (Treibstoff) wird zu 2 und 7.2. Alle Zahlen des Funkspruchs werden
 * gemeinsam der erwarteten Reihenfolge zugeordnet, so dass möglichst viele genau passen.
 * Ein Teil darf die richtige Form, aber einen anderen Wert haben („2“ + „7.5“) – dann meldet die
 * Bewertung den falschen Wert statt „fehlt“.
 *
 * `forms`: alle Zahlen aus allen Formulierungen (auch `alt`). Steht die Zahl genau so in einer davon („Colt two one“ als
 * `alt` zu „Colt two“), wird sie nur in lauter genau passende Teile zerlegt – nicht in 2 und eine falsche 1.
 */
function splitMergedNumbers(
  user: Item[],
  expected: Num[],
  forms: ReadonlySet<string> = new Set(),
): Item[] {
  const nums = user.filter((u): u is Extract<Item, { kind: 'num' }> => u.kind === 'num')
  if (nums.length === 0) return user
  type Best = { value: number; choice: Num[] | null; next: [number, number] | null }
  const memo = new Map<string, Best>()
  const best = (a: number, j: number): Best => {
    if (a === nums.length) return { value: 0, choice: null, next: null }
    const key = `${a}:${j}`
    const hit = memo.get(key)
    if (hit) return hit
    const u = nums[a]
    // ohne Zuordnung weiter
    let result: Best = { value: best(a + 1, j).value, choice: null, next: [a + 1, j] }
    const consider = (value: number, choice: Num[] | null, next: [number, number]) => {
      // kleiner Abzug pro Trennung: im Zweifel bleibt die Zahl ganz
      const v = value + best(next[0], next[1]).value - (choice ? 0.01 * (choice.length - 1) : 0)
      if (v > result.value + 1e-9) result = { value: v, choice, next }
    }
    // Entspricht die Zahl genau dem nächsten erwarteten Wert, bleibt sie ganz – „230“ wird nicht zu „23“ + „0“, nur weil
    // weiter hinten zufällig eine 23 erwartet wird (z. B. aus „ZU-23“). Gleich heißt hier: dieselben Ziffern – „022“ ist
    // nicht ganz die erwartete 22, sondern kann auch 02 und die nächste 2 sein („angels zero two, two GBU-38“).
    const exactWhole = !u.readings && j < expected.length && u.text === expected[j].text
    const allowed = (c: { parts: Num[]; value: number }, exact: number) =>
      !forms.has(u.text) || c.value >= exact - 1e-9
    for (let k = j; k < expected.length; k++) {
      if (u.readings) {
        // mehrdeutig gesprochen: die Lesart, die am besten zu den erwarteten Werten ab k passt
        for (const r of u.readings) {
          if (k + r.length > expected.length) continue
          const value = r.reduce((s, p, x) => s + fit(p, expected[k + x]), 0)
          if (value > 0) consider(value, r, [a + 1, k + r.length])
        }
        continue
      }
      // ganze Zahl passt zu einer erwarteten (übersprungene erwartete Zahlen fehlen eben)
      const f = fit(u, expected[k])
      if (f > 0) consider(f, null, [a + 1, k + 1])
      // zerlegt in mehrere aufeinanderfolgende erwartete Zahlen
      if (!exactWhole)
        for (const c of cuts(u, expected, k))
          if (allowed(c, c.parts.length)) consider(c.value, c.parts, [a + 1, k + c.parts.length])
      // die letzte Ziffer als Anzahl vor einem Flugzeugtyp, die übrigen zu den erwarteten Zahlen („Rage 8 two Hornets“)
      if (u.count && !exactWhole) {
        const head: NumItem = {
          kind: 'num',
          n: Number(u.text.slice(0, -1)),
          text: u.text.slice(0, -1),
          i: u.i,
        }
        const tail = { n: Number(u.text.slice(-1)), text: u.text.slice(-1) }
        const fh = fit(head, expected[k])
        if (fh > 0 && allowed({ parts: [head], value: fh }, 1))
          consider(fh, [head, tail], [a + 1, k + 1])
        for (const c of cuts(head, expected, k))
          if (allowed(c, c.parts.length))
            consider(c.value, [...c.parts, tail], [a + 1, k + c.parts.length])
      }
    }
    memo.set(key, result)
    return result
  }
  const replace = new Map<Item, Num[]>()
  let state: [number, number] | null = [0, 0]
  while (state && state[0] < nums.length) {
    const b = best(state[0], state[1])
    if (b.choice) replace.set(nums[state[0]], b.choice)
    state = b.next
  }
  return user
    .flatMap((u): Item[] => {
      if (u.kind !== 'num') return [u]
      const parts = replace.get(u) ?? u.readings?.[0]
      if (!parts) return zerosApart(u)
      const spans = partSpans(u, parts)
      return parts.map((p, k): Item => ({
        kind: 'num',
        n: p.n,
        text: p.text,
        i: u.i,
        ...(u.digits && { digits: true }),
        ...spans[k],
      }))
    })
    .map((it, i) => ({ ...it, i }))
}

/**
 * Führende Nullen vor „thousand“/„hundred“ sind eine eigene Zahl: Gesprochen ohne Pause ist „zero zero, one one thousand“
 * 00 und 11000, nicht 0011 × 1000 – sonst verschwände die überzählige „zero zero“ in der Höhe. Dieselbe Regel wie bei
 * „zero one, zero zero, five miles“ (`cuts`). Zerlegt `cuts` die Ziffern anhand der erwarteten Werte („bullseye 083 25
 * 17 thousand“), gehört die Null zum ersten Teil und kommt hier nicht an.
 */
function zerosApart(u: NumItem): Item[] {
  const zeros = u.scaled && /^0+(?=[1-9])/.exec(u.scaled.text)?.[0]
  if (!u.scaled || !zeros) return [u]
  const rest = u.scaled.text.slice(zeros.length)
  const n = Number(rest) * u.scaled.mult + u.scaled.add
  const whole: Span = u.from === undefined ? {} : { from: u.from, to: u.to }
  const tok = u.tok
  // jeder Teil mit seinen Wörtern („zero zero“ und „one one thousand“), sonst mit dem Bereich der ganzen Zahl
  const span = (a: number, b: number): Span =>
    tok && b < tok.length ? { from: tok[a][0], to: tok[b][1] } : whole
  const last = (tok?.length ?? 0) - 1
  return [
    {
      kind: 'num',
      n: 0,
      text: zeros,
      i: u.i,
      ...(u.digits && { digits: true }),
      ...span(0, zeros.length - 1),
    },
    {
      ...u,
      n,
      text: String(n),
      scaled: { ...u.scaled, text: rest },
      ...(tok && { tok: tok.slice(zeros.length) }),
      ...span(zeros.length, last),
    },
  ]
}

/**
 * Bereich jedes Teils einer zerlegten Zahl: Stammen ihre Ziffern einzeln aus Wörtern („two seven point two“ → 2 und 7.2),
 * bekommt jeder Teil seine Wörter; sonst (Faktor, Lesarten, „27.2“ als ein Wort) jeder Teil den Bereich der ganzen Zahl.
 */
function partSpans(u: NumItem, parts: readonly Num[]): Span[] {
  const whole: Span = u.from === undefined ? {} : { from: u.from, to: u.to }
  const tok = u.tok
  if (!tok || u.scaled || u.readings || parts.reduce((s, p) => s + p.text.length, 0) !== tok.length)
    return parts.map(() => whole)
  let at = 0
  return parts.map((p) => {
    const span = { from: tok[at][0], to: tok[at + p.text.length - 1][1] }
    at += p.text.length
    return span
  })
}

/** Levenshtein mit Buchstabendrehern (Damerau): „angles“ statt „angels“ ist ein Fehler, nicht zwei. */
function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  )
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

const collapseDoubles = (w: string) => w.replace(/(.)\1+/g, '$1')

/**
 * Wie genau ein Wort passen muss.
 * - `strict`: Brevity und Standardwörter – nur die genaue Schreibung, locked ≠ blocked, state ≠ skate.
 * - `name`: Rufzeichen, Stationen und Platznamen beim Sprechen – die Erkennung verhört sich bei Namen leichter, als
 *   man sich vertippt („cold“ für Colt, „range“ für Rage). Unter den Rufzeichen- und Flugplatznamen der Inhalte liegen
 *   keine zwei so nah beieinander, ein falscher Name bleibt also falsch (Gegenprobe in speech.test.ts). Mit den
 *   bekannten Namen (`ScoreOptions.names`) zählt auch, was nur so klingt („Ozen“ für Osan, „UZ“ für Uzi; sound.ts).
 * - sonst Tippfehler-tolerant.
 */
type Leniency = 'strict' | 'typo' | 'name'

/**
 * Doppelte Buchstaben egal („Pappa“); ab 5 Buchstaben 1 Fehler (Namen: ab 4), ab 9 Buchstaben 2.
 * Mehr nicht: „field“ für Enfield ist kein Verhörer des Namens, sondern ein verschluckter Teil.
 */
function wordMatch(
  expected: string,
  got: string,
  leniency: Leniency,
  sounds?: NameSounds,
): 'exact' | 'typo' | null {
  if (expected === got) return 'exact'
  if (leniency === 'strict') return null
  if (collapseDoubles(expected) === collapseDoubles(got)) return 'typo'
  const allowed =
    expected.length >= 9 ? 2 : expected.length >= (leniency === 'name' ? 4 : 5) ? 1 : 0
  if (allowed > 0 && editDistance(expected, got) <= allowed) return 'typo'
  return leniency === 'name' && sounds?.matches(expected, got) ? 'typo' : null
}

/**
 * Liegt die gesagte Zahl im Toleranzbereich der erwarteten? Ohne Toleranz nur genau. Peilungen (beide dreistellig wie
 * „083“, „005“) rechnen über 360/000 hinweg – „speed zero“ liegt nicht nahe bei 350. Eine Höhe in Tausend („two four
 * thousand“) zählt die Toleranz in Tausend Fuß. Zusätzliche Nullen davor gehören nicht dazu (`zeroPadded`).
 */
function withinTolerance(expected: NumItem, got: Num, tolerance: number | undefined): boolean {
  if (Number.isNaN(got.n) || zeroPadded(got.text, expected.text)) return false
  if (tolerance === undefined) return expected.n === got.n
  const tol = expected.scaled?.mult === 1000 ? tolerance * 1000 : tolerance
  const d = Math.abs(expected.n - got.n)
  const bearing =
    /^\d{3}$/.test(expected.text) && /^\d{3}$/.test(got.text) && expected.n <= 360 && got.n <= 360
  return (bearing ? Math.min(d, 360 - d) : d) <= tol
}

interface Match {
  start: number
  end: number
  /** Zahlen passen nicht (aber die Wörter). */
  wrongNumber: boolean
  /** Zahl stimmt, ist aber mit Ziffern getippt, wo der Funkspruch sie in Worten hat (`numbersInWords`). */
  digitForm?: boolean
  /** Einzelner Buchstabe, wo der Funkspruch das Buchstabierwort hat („taxiway F“ für Foxtrot). */
  letterForm?: boolean
  /** Zahl als Zehnerzahlwort („fifty-one“), wo der Funkspruch Ziffer für Ziffer hat („five one“). */
  compoundForm?: boolean
  heard: string
  typos: [string, string][]
  /** Weggelassene, entbehrliche Wörter („runway“ vor der richtigen Bahnnummer). */
  dropped?: string[]
  /** Index der Formulierung, die gepasst hat (0 = Text, dann `alt`, dann `weak`). */
  alt?: number
}

/** Verbindungswörter zwischen zwei Zahlen, die man in Kurzschrift weglässt: „320 at 11“ = „320/11“. */
const JOINERS = new Set(['at'])
/**
 * Wörter vor einer Zahl, die man weglassen darf, wenn die Zahl stimmt: „cleared for takeoff 03R“ ist eindeutig
 * die Bahn. Das gilt als richtig, mit Hinweis auf den vollständigen Wortlaut.
 */
const DROPPABLE_BEFORE_NUMBER = new Set(['runway'])
/**
 * Kleine Wörter, die die Erkennung gern verhört („and taxiway Delta“ für „at taxiway Delta“) – gesprochen zählen sie in
 * einem erlaubten Teil nicht als Widerspruch.
 */
const SMALL_WORDS = new Set(['and', 'add', 'that', 'an', 'it', 'is', 'as'])
/** Kleine Wörter verschluckt die Spracherkennung gern – beim Sprechen dürfen sie fehlen („flight four“). */
const ARTICLES = new Set(['the', 'a', 'an', 'of'])
/**
 * Kleine Wörter, ohne die der Sinn bleibt („taxiing runway two seven“, „hold short runway …“, „cleared takeoff“): Sie
 * dürfen fehlen – gesprochen ohne Hinweis, getippt mit Hinweis auf den vollständigen Wortlaut.
 */
const SMALL_DROPPABLE = new Set([...ARTICLES, 'to', 'for'])
/** Wörter, mit denen eine Ortsangabe beginnt – „on the apron“ und „at taxiway Delta“ sind beides Ortsangaben. */
const PLACE_WORDS = new Set(['at', 'on', 'in'])
/**
 * Buchstabieralphabet: Unter den 26 Wörtern liegen keine zwei nah beieinander, beim Sprechen darf
 * die Erkennung also etwas daneben liegen („information gulf“).
 */
const ALPHABET = new Set([
  'alfa',
  'bravo',
  'charlie',
  'delta',
  'echo',
  'foxtrot',
  'golf',
  'hotel',
  'india',
  'juliett',
  'kilo',
  'lima',
  'mike',
  'november',
  'oscar',
  'papa',
  'quebec',
  'romeo',
  'sierra',
  'tango',
  'uniform',
  'victor',
  'whiskey',
  'x-ray',
  'yankee',
  'zulu',
])
/** Das Buchstabieralphabet als Liste – feste Konkurrenz im Klangvergleich für Brevity und Standardwörter. */
const ALPHABET_TERMS: readonly string[] = [...ALPHABET]

interface MatchRules {
  tol: number | undefined
  leniency: Leniency
  /** Gesprochen: Artikel dürfen fehlen. */
  spoken: boolean
  /** Getippt: Zahlen, die der Funkspruch in Worten hat, gelten nur in Worten. */
  numbersInWords: boolean
  /** Gesprochen, mit bekannten Namen: Namen dürfen auch nur so klingen. */
  sounds?: NameSounds
  /** Rufzeichen oder Adressat: Eine Kurzform aus nur einer Zahl („Two“) gilt nicht nach einer Zahl oder einem fremden Wort. */
  name?: boolean
  /**
   * Gesprochen, Brevity und Standardwörter, mit der geschlossenen Menge der Funkwörter (`ScoreOptions.terms`): Der Teil
   * darf auch nur so klingen (`soundMatch`). `forms`: alle Formulierungen des Teils, Wörter mit Leerzeichen.
   */
  terms?: TermSounds
  forms?: readonly string[]
}

/** Passt die Formulierung ab `start` – genau bzw. nach den Regeln des Teils, sonst (Brevity gesprochen) nach Klang? */
function matchAt(
  seg: Item[],
  user: Item[],
  start: number,
  used: readonly boolean[],
  rules: MatchRules,
): Match | null {
  return (
    matchWords(seg, user, start, used, rules) ??
    (rules.terms ? soundMatch(seg, user, start, used, rules.terms, rules.forms) : null)
  )
}

/**
 * Brevity oder Standardwort, wie die Erkennung es verhört hat („booby dop“ für „bogey dope“): Ein bis n + 1 Wörter ab
 * `start` klingen zusammen wie der Ausdruck (`TermSounds`). Nur Formulierungen aus lauter Wörtern – mit einer Zahl darin
 * („fox three“) zählt allein die genaue Schreibung. Passen mehrere Längen, gilt die nächste, bei gleichem Abstand die mit
 * der Wortzahl des Ausdrucks. Gemeldet wird es wie ein Verhörer („Erkannt als … – gemeint ist …“).
 */
function soundMatch(
  seg: Item[],
  user: Item[],
  start: number,
  used: readonly boolean[],
  terms: TermSounds,
  forms: readonly string[] = [],
): Match | null {
  const want = seg.flatMap((it) => (it.kind === 'word' ? [it.w] : []))
  if (!want.length || want.length !== seg.length) return null
  const off = (end: number) => Math.abs(end - start - want.length)
  let best: { end: number; d: number } | null = null
  for (let end = start + 1; end <= Math.min(user.length, start + want.length + 1); end++) {
    const window = user.slice(start, end)
    if (window.some((it, k) => it.kind !== 'word' || used[start + k])) break
    const d = terms.distance(
      want,
      window.map((it) => (it.kind === 'word' ? it.w : '')),
      forms,
    )
    if (d !== null && (!best || d < best.d || (d === best.d && off(end) < off(best.end))))
      best = { end, d }
  }
  if (!best) return null
  const heard = user
    .slice(start, best.end)
    .map((it) => (it.kind === 'word' ? it.w : it.text))
    .join(' ')
  return {
    start,
    end: best.end,
    wrongNumber: false,
    heard,
    typos: [[heard, want.join(' ')]],
    dropped: [],
  }
}

function matchWords(
  seg: Item[],
  user: Item[],
  start: number,
  used: readonly boolean[],
  rules: MatchRules,
): Match | null {
  const { tol, leniency } = rules
  let wrong = false
  let digitForm = false
  let letterForm = false
  let compoundForm = false
  const heard: string[] = []
  const typos: [string, string][] = []
  const dropped: string[] = []
  let j = start
  for (let k = 0; k < seg.length; k++) {
    const s = seg[k]
    const u = user[j]
    if (
      s.kind === 'word' &&
      JOINERS.has(s.w) &&
      seg[k - 1]?.kind === 'num' &&
      seg[k + 1]?.kind === 'num' &&
      (!u || u.kind === 'num')
    )
      continue
    if (
      s.kind === 'word' &&
      SMALL_DROPPABLE.has(s.w) &&
      (k > 0 || seg.length > 1) &&
      (!u || used[j] || u.kind !== 'word' || u.w !== s.w)
    ) {
      if (!rules.spoken) dropped.push(s.w)
      continue
    }
    // „runway“ fehlt, die Bahnnummer folgt direkt und stimmt
    const next = seg[k + 1]
    if (
      s.kind === 'word' &&
      DROPPABLE_BEFORE_NUMBER.has(s.w) &&
      next?.kind === 'num' &&
      u?.kind === 'num' &&
      !used[j] &&
      withinTolerance(next, u, tol)
    ) {
      dropped.push(s.w)
      continue
    }
    if (!u || used[j]) return null
    if (s.kind === 'word') {
      if (u.kind !== 'word') return null
      const alphabet = rules.spoken && leniency === 'typo' && ALPHABET.has(s.w)
      const w = alphabet ? wordMatch(s.w, u.w, 'name') : wordMatch(s.w, u.w, leniency, rules.sounds)
      // Buchstabe einer Typenbezeichnung buchstabiert („A-10 Charlie“ für „A-10C“) gilt; umgekehrt ein Buchstabe statt
      // des Buchstabierworts („taxiway F“) ist nur fast richtig
      const spelled = s.w.length === 1 && ALPHABET.has(u.w) && u.w[0] === s.w
      const letter = !w && u.w.length === 1 && ALPHABET.has(s.w) && s.w[0] === u.w
      if (!w && !spelled && !letter) return null
      if (letter) letterForm = true
      if (w === 'typo') typos.push([u.w, s.w])
      heard.push(u.w)
    } else {
      if (u.kind !== 'num') return null
      if (!withinTolerance(s, u, tol)) wrong = true
      else if (rules.numbersInWords && u.digits && !s.digits) digitForm = true
      // „fifty-one“ für „five one“: Im Funk spricht man Ziffern einzeln (nur, wo der Funkspruch die Ziffern ausschreibt)
      if (u.compound && !s.compound && !s.digits && s.text.length > 1 && !s.scaled)
        compoundForm = true
      heard.push(u.text)
    }
    j++
  }
  if (j === start) return null
  return {
    start,
    end: j,
    wrongNumber: wrong,
    ...(digitForm && { digitForm }),
    ...(letterForm && { letterForm }),
    ...(compoundForm && { compoundForm }),
    heard: heard.join(' '),
    typos,
    dropped,
  }
}

/**
 * Erste Stelle ab `from`, an der eine Formulierung passt. Passen dort mehrere, gilt die längste: Bei „request
 * pigeons home plate“ soll die Variante „request pigeons home plate“ greifen, nicht „request pigeons“ mit „home
 * plate“ als Zusatz. Bei gleicher Länge die vollständigere (ohne weggelassene Wörter), dann die ohne Tippfehler („ejection
 * seat“ ist die Variante „ejection seat“, kein Tippfehler in „ejection seats“), dann die erste.
 *
 * Ein Tippfehler zählt nur, wenn das Zielwort nicht gleich daneben richtig geschrieben steht: In „Front seat, ejection
 * seats“ ist „seat“ kein vertipptes „seats“ (Variante „seats“), denn „ejection seats“ folgt genau.
 *
 * `fitsNext`: Passt der nächste Teil ab dieser Stelle? Nimmt die längste Formulierung ihm sein erstes Wort weg („Colt two
 * flight“ in „Colt two, flight of two“), gilt die längste kürzere, hinter der er passt („Colt two“).
 */
function findMatch(
  alts: Item[][],
  user: Item[],
  from: number,
  used: readonly boolean[],
  rules: MatchRules,
  allowWrong: boolean,
  fitsNext?: (end: number) => boolean,
): Match | null {
  const bestAt = (start: number): Match | null => {
    let best: Match | null = null
    const all: Match[] = []
    // „Cobra two“, „Mako zero two“: Die Zahl gehört zu etwas anderem und ist nicht die Kurzform „Two“
    const prev = user[start - 1]
    const attached =
      !!prev &&
      (prev.kind === 'num' ||
        (!used[start - 1] && !FILLERS.has(prev.w) && !HESITATIONS.has(prev.w)))
    for (const [a, seg] of alts.entries()) {
      if (seg.length === 0) continue
      if (rules.name && attached && seg.every((it) => it.kind === 'num')) continue
      const m = matchAt(seg, user, start, used, rules)
      if (!m || (!allowWrong && (m.wrongNumber || m.digitForm || m.letterForm))) continue
      all.push({ ...m, alt: a })
      // Bei gleicher Länge gewinnt die frühere Formulierung – Text und `alt` vor `weak`
      const dropped = (m.dropped?.length ?? 0) - (best?.dropped?.length ?? 0)
      const longer =
        !best ||
        m.end > best.end ||
        (m.end === best.end &&
          (dropped < 0 || (dropped === 0 && m.typos.length < best.typos.length)))
      if (longer) best = { ...m, alt: a }
    }
    if (best && fitsNext && !fitsNext(best.end)) {
      const end = best.end
      const shorter = all
        .filter((m) => m.end < end && fitsNext(m.end))
        .sort((x, y) => y.end - x.end)[0]
      if (shorter) best = shorter
    }
    return best
  }
  for (let start = from; start < user.length; start++) {
    const best = bestAt(start)
    if (!best) continue
    if (best.typos.length) {
      const targets = best.typos.flatMap(([, want]) => want.split(' '))
      for (let s = start + 1; s <= best.end && s < user.length; s++) {
        const exact = bestAt(s)
        const words = exact?.heard.split(' ') ?? []
        if (
          exact &&
          exact.typos.length === 0 &&
          exact.end >= best.end &&
          targets.every((w) => words.includes(w))
        )
          return exact
      }
    }
    return best
  }
  return null
}

/** Längste gemeinsame Teilfolge (tolerant) – für „fast richtig“. */
function overlap(seg: Item[], window: Item[]): number {
  const dp = Array.from({ length: seg.length + 1 }, () =>
    new Array<number>(window.length + 1).fill(0),
  )
  for (let a = 1; a <= seg.length; a++) {
    for (let b = 1; b <= window.length; b++) {
      const s = seg[a - 1]
      const u = window[b - 1]
      const same =
        s.kind === 'word'
          ? u.kind === 'word' && !!wordMatch(s.w, u.w, 'typo')
          : u.kind === 'num' && u.n === s.n
      dp[a][b] = same ? dp[a - 1][b - 1] + 1 : Math.max(dp[a - 1][b], dp[a][b - 1])
    }
  }
  return dp[seg.length][window.length]
}

/** Übrig gebliebene Wörter, die einem fehlenden Segment ähneln („hotel charlie“ für „via Hotel, Charlie“). */
function nearMiss(alts: Item[][], user: Item[], used: readonly boolean[]): Match | null {
  let best: { m: Match; score: number } | null = null
  for (const [alt, seg] of alts.entries()) {
    if (seg.length === 0) continue
    for (let start = 0; start < user.length; start++) {
      for (let len = 1; len <= seg.length + 1 && start + len <= user.length; len++) {
        const window = user.slice(start, start + len)
        if (window.some((_, k) => used[start + k])) break
        let hit = overlap(seg, window)
        // einzelnes Wort mit gröberem Tippfehler („angls“)
        if (
          hit === 0 &&
          seg.length === 1 &&
          len === 1 &&
          seg[0].kind === 'word' &&
          window[0].kind === 'word' &&
          seg[0].w.length >= 5 &&
          editDistance(seg[0].w, window[0].w) <= 2
        )
          hit = 0.6
        const score = hit / Math.max(seg.length, len)
        if (hit > 0 && score >= 0.5 && (!best || score > best.score)) {
          best = {
            m: {
              start,
              end: start + len,
              wrongNumber: true,
              heard: window.map((x) => (x.kind === 'word' ? x.w : x.text)).join(' '),
              typos: [],
              alt,
            },
            score,
          }
        }
      }
    }
  }
  return best?.m ?? null
}

/**
 * Was einem fast passenden Stück zum Teil fehlt, wenn alles Gesagte darin zum Teil gehört: die fehlenden Wörter,
 * zusammenhängende als eine Wendung („altimeter“, „flight level“). `null`, wenn eine Zahl fehlt oder etwas Gesagtes nicht
 * zum Teil passt – dann ist es mehr als ein fehlendes Wort. Kleine Wörter, die fehlen dürfen („of“, „the“), zählen nicht.
 */
function missingWords(seg: readonly Item[], window: readonly Item[]): string[] | null {
  const same = (s: Item, u: Item) =>
    s.kind === 'word'
      ? u.kind === 'word' && !!wordMatch(s.w, u.w, 'typo')
      : u.kind === 'num' && u.n === s.n
  const n = seg.length
  const m = window.length
  // Längste gemeinsame Teilfolge von hinten, damit die Zuordnung vorn beginnen kann
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let a = n - 1; a >= 0; a--) {
    for (let b = m - 1; b >= 0; b--)
      dp[a][b] = same(seg[a], window[b])
        ? dp[a + 1][b + 1] + 1
        : Math.max(dp[a + 1][b], dp[a][b + 1])
  }
  if (m === 0 || dp[0][0] !== m) return null
  const groups: string[][] = []
  let open = false
  for (let a = 0, b = 0; a < n; a++) {
    const s = seg[a]
    if (b < m && same(s, window[b]) && dp[a][b] === dp[a + 1][b + 1] + 1) {
      b++
      open = false
      continue
    }
    if (s.kind === 'num') return null
    if (!open) groups.push([])
    groups[groups.length - 1].push(s.w)
    open = true
  }
  const lacking = groups
    .filter((g) => !g.every((w) => SMALL_DROPPABLE.has(w)))
    .map((g) => g.join(' '))
  return lacking.length ? lacking : null
}

/** Satzzeichen und Anführungszeichen am Rand eines Zitats weg („runway two six,“ → „runway two six“). */
const trimQuote = (s: string) => s.replace(/^[\s,;:.!?„“"'’`´()]+|[\s,;:.!?„“"'’`´()]+$/g, '')

const FILLERS = new Set([
  'roger',
  'wilco',
  'please',
  'sorry',
  'uh',
  'um',
  'äh',
  'ähm',
  'over',
  'out',
  'okay',
  'ok',
  'hello',
  'hi',
  'thanks',
  'thank',
  'you',
  'this',
  'is',
  'and',
])
/** Wörter, nach denen „out“ zum Funkspruch gehört statt ein Füllwort zu sein: „fence out“, „checking out“. */
const OUT_PARTNERS = new Set(['fence', 'checking', 'check'])

/**
 * Ist das Wort an dieser Stelle ein Füllwort? „out“ nach fence/checking/check nicht – das ist ein Zusatz („fence out“) –,
 * und auch nicht in „out of three thousand“.
 */
function isFillerAt(user: readonly Item[], k: number): boolean {
  const u = user[k]
  if (u?.kind !== 'word' || !FILLERS.has(u.w)) return false
  if (u.w !== 'out') return true
  const prev = user[k - 1]
  const next = user[k + 1]
  return !(
    (prev?.kind === 'word' && OUT_PARTNERS.has(prev.w)) ||
    (next?.kind === 'word' && next.w === 'of')
  )
}

/**
 * Wörter, nach denen eine Zahl die Höhe ist, die man gerade hat: „passing two thousand for six thousand five hundred“,
 * „leaving flight level one two zero“, „out of three thousand“. Die Zahl ist harmloser Kontext, kein zweiter Wert.
 */
const PASSING_WORDS = new Set(['passing', 'leaving'])

/** Steht die Zahl an `k` direkt nach passing/leaving/„out of“ (dazwischen höchstens „through“, „flight level“, „angels“)? */
function isCurrentAltitude(user: readonly Item[], k: number): boolean {
  const word = (i: number) => {
    const u = user[i]
    return u?.kind === 'word' ? u.w : ''
  }
  let p = k - 1
  if (word(p) === 'level' && word(p - 1) === 'flight') p -= 2
  else if (word(p) === 'angels') p--
  if (word(p) === 'through') p--
  return PASSING_WORDS.has(word(p)) || (word(p) === 'of' && word(p - 1) === 'out')
}

// Wörter, die eine Aussage umkehren (`NEGATIONS`, sound.ts): Als Zusatz zu einem Pflichtteil ist der nur noch fast richtig.
/** Gegenrichtungen: Wer „right“ statt „left“ sagt, liegt nicht fast richtig, sondern kehrt den Sinn um. */
const OPPOSITES: [string, string][] = [
  ['left', 'right'],
  ['up', 'down'],
  ['high', 'low'],
  ['above', 'below'],
  ['north', 'south'],
  ['east', 'west'],
  ['northeast', 'southwest'],
  ['northwest', 'southeast'],
  ['climb', 'descend'],
  ['climbing', 'descending'],
  ['fast', 'slow'],
  ['hot', 'cold'],
  ['increase', 'decrease'],
]
const OPPOSITE = new Map(
  OPPOSITES.flatMap(([a, b]) => [
    [a, b],
    [b, a],
  ]),
)

/** Kehrt das Gesagte einen Teil um – mit einer Zahl, die er nicht hat, oder dem Gegenwort eines seiner Wörter? */
function reversesValue(alts: Item[][], said: Item[]): boolean {
  const own = alts.flat()
  const nums = new Set(own.flatMap((it) => (it.kind === 'num' ? [it.n] : [])))
  const words = new Set(own.flatMap((it) => (it.kind === 'word' ? [it.w] : [])))
  return said.some((u) =>
    u.kind === 'num'
      ? nums.size > 0 && !nums.has(u.n)
      : words.has(OPPOSITE.get(u.w) ?? '') && !words.has(u.w),
  )
}

/** Besteht ein Text nur aus Füllwörtern („over“, „roger wilco“)? */
export function isFillerText(text: string): boolean {
  const words = normalizeTokens(text)
  return words.length > 0 && words.every((w) => FILLERS.has(w))
}
/** Verzögerungslaute: beim Sprechen menschlich und kein Stilfehler, die Erkennung glättet sie ohnehin meist weg. */
const HESITATIONS = new Set(['uh', 'um', 'äh', 'ähm', 'er', 'erm', 'eh', 'hmm', 'hm', 'mm', 'ah'])

type RoleOnly = { role: string }

/**
 * Reihenfolge ist Pflicht nur für den Aufbau: erst wen ich rufe, dann wer ich bin. Der Adressat steht also fest,
 * das eigene Rufzeichen nur, wenn jemand gerufen wird. Ohne Adressat – beim Zurücklesen („runway two seven,
 * cleared for takeoff, Viper one one“) – ist die Stelle des Rufzeichens Gewohnheit: Vorn versteht es jeder Lotse.
 */
export function orderMatters(seg: RoleOnly, segments: readonly RoleOnly[]): boolean {
  if (seg.role === 'addressee') return true
  return seg.role === 'callsign' && segments.some((s) => s.role === 'addressee')
}

/** Hinweis für einen Teil, der woanders steht als in der Musterlösung. */
export function misplacedIssue(
  index: number,
  segments: readonly (RoleOnly & { text: string })[],
  roleLabel: (role: string) => string,
): string {
  const seg = segments[index]
  const role = roleLabel(seg.role)
  if (orderMatters(seg, segments)) return t('feedback.score.misplacedOrder', seg.text, role)
  if (seg.role === 'callsign' && index === segments.length - 1)
    return t('feedback.score.misplacedCallsignEnd', seg.text, role)
  if (seg.role === 'callsign' && index === 0)
    return t('feedback.score.misplacedCallsignStart', seg.text, role)
  return t('feedback.score.misplaced', seg.text, role)
}
/** Bei Brevity und Standardwörtern zählt die genaue Schreibung. */
const STRICT_ROLES = new Set(['brevity', 'proword'])
/** Namen: Rufzeichen und gerufene Stationen. */
const NAME_ROLES = new Set(['addressee', 'callsign'])

/**
 * Welche Teile sind Namen? Adressat und Rufzeichen – und jeder andere Teil, dessen Wörter alle schon in einem davon
 * stehen: der Platzname am Ende einer Selbstansage („Seosan Traffic, …, Seosan“, Rolle `info`) oder das eigene
 * Rufzeichen in einer anderen Rolle. Für sie gilt beim Sprechen die Namens-Toleranz, egal welche Rolle sie haben.
 */
function nameSegments(segments: readonly ScoreSegment[], segItems: readonly Item[][][]): boolean[] {
  const names = new Set<string>()
  segments.forEach((seg, i) => {
    if (!NAME_ROLES.has(seg.role)) return
    for (const alt of segItems[i]) for (const it of alt) if (it.kind === 'word') names.add(it.w)
  })
  return segments.map((seg, i) => {
    if (NAME_ROLES.has(seg.role)) return true
    const words = segItems[i][0].flatMap((it) => (it.kind === 'word' ? [it.w] : []))
    return words.length > 0 && words.every((w) => names.has(w))
  })
}

/**
 * Beim Sprechen schreibt die Erkennung Wörter mal getrennt, mal zusammen („dark star“ / „darkstar“,
 * „stand by“ / „standby“). Passt die andere Schreibweise zu einem erwarteten Wort, gilt sie.
 */
function joinCompounds(user: Item[], segItems: Item[][][]): Item[] {
  const words = new Set<string>()
  const pairs = new Map<string, [string, string]>()
  for (const alts of segItems) {
    for (const seg of alts) {
      seg.forEach((it, k) => {
        if (it.kind !== 'word') return
        words.add(it.w)
        const next = seg[k + 1]
        if (next?.kind === 'word') pairs.set(it.w + next.w, [it.w, next.w])
      })
    }
  }
  const out: Item[] = []
  for (let i = 0; i < user.length; i++) {
    const a = user[i]
    const b = user[i + 1]
    if (
      a.kind === 'word' &&
      b?.kind === 'word' &&
      words.has(a.w + b.w) &&
      !(words.has(a.w) && words.has(b.w))
    ) {
      out.push({ kind: 'word', w: a.w + b.w, i: a.i })
      i++
      continue
    }
    const split = a.kind === 'word' && !words.has(a.w) ? pairs.get(a.w) : undefined
    if (split) {
      out.push({ kind: 'word', w: split[0], i: a.i }, { kind: 'word', w: split[1], i: a.i })
      continue
    }
    out.push(a)
  }
  return out.map((it, i) => ({ ...it, i }))
}

/**
 * Namen, die die Erkennung in Silben zerlegt („So San“ für Seosan, „spring fuel“ für Springfield): Zwei oder drei
 * aufeinanderfolgende Wörter, die zusammen wie ein erwarteter Name klingen, gelten als ein Wort – nie, wenn eines davon
 * im Funkspruch vorkommt oder ein bekannter Name ist („this is Hawg“ wird nie zu „ishawg“). Steckt ein häufiges Wort
 * darin („so“), muss das Ganze genau wie der Name klingen.
 */
function joinNameParts(
  user: Item[],
  nameWords: readonly string[],
  expectedWords: Set<string>,
  sounds: NameSounds,
): Item[] {
  const out: Item[] = []
  for (let i = 0; i < user.length; i++) {
    let joined: Item | null = null
    for (const n of [3, 2]) {
      const part = user.slice(i, i + n)
      if (
        part.length < n ||
        part.some((it) => it.kind !== 'word' || expectedWords.has(it.w) || sounds.isName(it.w))
      )
        continue
      const exact = part.some((it) => it.kind === 'word' && sounds.isCommon(it.w))
      const w = part.map((it) => (it.kind === 'word' ? it.w : '')).join('')
      if (nameWords.some((name) => sounds.matches(name, w, exact))) {
        joined = { kind: 'word', w, i: part[0].i }
        i += n - 1
        break
      }
    }
    out.push(joined ?? user[i])
  }
  return out.map((it, k) => ({ ...it, i: k }))
}

/** Wörter, die beim Sprechen wie Ziffern klingen: „Rage for one“ ist meist „Rage four one“. */
const DIGIT_HOMOPHONES: Record<string, string> = {
  for: 'four',
  fore: 'four',
  to: 'two',
  won: 'one',
  ate: 'eight',
  forward: 'four one',
  forewarn: 'four one',
}
/** Rufzeichen, die wie eine Ziffer klingen – die Erkennung schreibt „Ford one one“ gern als „411“. */
const NAME_DIGITS: Record<string, string> = { ford: '4' }
const DIGIT_WORD =
  /^(\d+([.,]\d+)?|zero|one|two|three|four|five|six|seven|eight|nine|niner|thousand|hundred|point|decimal)$/i

/**
 * Transkript der Spracherkennung für die Bewertung vorbereiten:
 * - Kommas setzt die Erkennung nach Sprechpausen, sie trennen keine Teile des Funkspruchs. Nur
 *   zwischen Ziffern bleiben sie („6,000“); zusammengelaufene Zahlen trennt `splitMergedNumbers`.
 * - Typische Verhörer bei Zahlen werden versuchsweise umgeschrieben: ein Wort, das wie eine Ziffer
 *   klingt („Rage for one“, „Raven forward“), „niner“ als „90“ oder „9 R“ („Ghost 901“),
 *   „nine a thousand“, „for 0.8“ (four point eight), „411“ für „Ford one one“, „1.1“ für „one one“.
 *   Eine Umschreibung gilt nur, wenn danach mehr Zahlen zu den erwarteten passen. Ein falsch
 *   gesprochener Wert wird so nie richtig – die erwartete Zahl muss dabei herauskommen.
 */
function prepareSpoken(
  input: string,
  expected: Set<number>,
  expectedNums: Num[],
  expectedWords: Set<string>,
  expectedTexts: Set<string>,
): string {
  // „Oh, Darkstar …“, „flight of 2, oh, angels 25“: „oh“ mit einer Pause davor oder danach ist ein Verzögerungslaut,
  // keine Null – die Null „oh“ steht mitten in einer Zahl („two oh one“)
  const calm = input
    .replace(/(^|[,;.!?])\s*oh\s*(?=[,;.!?]|$)/gi, '$1')
    .replace(/^\s*oh\s*[,.!?]\s*/i, '')
  const bare = (w: string | undefined) => (w ?? '').toLowerCase().replace(/[.!?]+$/, '')
  const near = (w: string | undefined) => DIGIT_WORD.test(bare(w))
  const split = calm
    .replace(/(?<!\d)[,;]|[,;](?!\d)/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  // „oh“ ohne Ziffer daneben ist auch ohne Pause ein Verzögerungslaut („Oh Darkstar“). Verzögerungslaute fallen schon hier
  // weg, damit sie keine Zahl zerteilen: „Pig seven uh one“ ist 71, nicht 7 und 1.
  let words = split.filter(
    (w, k) =>
      (bare(w) !== 'oh' || near(split[k - 1]) || near(split[k + 1])) &&
      (!HESITATIONS.has(bare(w)) || expectedWords.has(bare(w))),
  )
  // Umschreibungen zählen nur, wenn eine erwartete Zahl genau herauskommt – „runway 90“ wird nicht zu „zero niner“, weil
  // „9“ denselben Wert hat wie „09“
  const fits = (ws: string[]) =>
    splitMergedNumbers(
      toItems(resolveDigitCommas(ws.join(' '), expected)),
      expectedNums,
      expectedTexts,
    ).reduce((s, it) => s + (it.kind === 'num' ? (expectedTexts.has(it.text) ? 1 : -1) : 0), 0)
  let current = fits(words)
  const attempt = (next: string[]) => {
    const value = fits(next)
    if (value <= current) return false
    words = next
    current = value
    return true
  }
  const rewritePass = () => {
    for (let k = 0; k < words.length; k++) rewriteAt(k)
  }
  const rewriteAt = (k: number) => {
    const w = words[k]
    const b = bare(w)
    const replaced = (to: string) => words.map((x, i) => (i === k ? to + w.slice(b.length) : x))
    const removed = () => words.filter((_, i) => i !== k)
    // „Rage for one“, „To your clean“ (am Anfang steht oft eine einzelne Zahl als Rufzeichen)
    const digit = DIGIT_HOMOPHONES[b]
    // Einzelne Ziffern nur neben Zahlen („taxi to runway“ bleibt „to“), ganze Zahlen („forward“) überall
    if (digit && (digit.includes(' ') || k === 0 || near(words[k - 1]) || near(words[k + 1])))
      attempt(replaced(digit))
    // „passing one nine a thousand“, „three six nine a point two five“ – und „niner“ als „nine a“: „two nine a nine a two“
    else if (
      b === 'a' &&
      near(words[k - 1]) &&
      (/^(thousand|point)$/.test(bare(words[k + 1])) ||
        (/(9|nine|niner)$/.test(bare(words[k - 1])) &&
          (near(words[k + 1]) || k === words.length - 1)))
    )
      attempt(removed())
    // „niner“ als „9 R“ …
    else if (b === 'r' && /9$/.test(bare(words[k - 1]))) attempt(removed())
    else if (/^\d+$/.test(b)) {
      // … oder als „90“: „Ghost 901“, „runway 090“
      for (let at = b.indexOf('90'); at >= 0; at = b.indexOf('90', at + 1))
        if (attempt(replaced(b.slice(0, at + 1) + b.slice(at + 2)))) break
      // „411“ für „Ford one one“
      for (const [name, d] of Object.entries(NAME_DIGITS))
        if (
          expectedWords.has(name) &&
          b.length > 1 &&
          b.startsWith(d) &&
          attempt(replaced(`${name} ${b.slice(1)}`))
        )
          break
    } else if (/^\d+\.\d+$/.test(b)) {
      // „point eight“ schreibt die Erkennung als „0.8“ – „Two, for 0.8“ ist „Two, four point eight“
      if (/^0\./.test(b)) {
        const tail = `point ${b.slice(2)}`
        const prev = DIGIT_HOMOPHONES[bare(words[k - 1])]
        if (
          attempt(replaced(tail)) ||
          (prev &&
            attempt(
              words.map((x, i) => (i === k ? tail + w.slice(b.length) : i === k - 1 ? prev : x)),
            ))
        )
          return
      }
      // „Enfield one one“ schreibt die Erkennung gern als „Enfield 1.1“: der Punkt trennt nur die Ziffern
      attempt(replaced(b.replace('.', ' ')))
    }
    // … oder als „Enfield 1,1“ bzw. „1/1“ – auch das trennt nur, wenn so die erwartete Zahl herauskommt
    else if (/^\d+[,/]\d+$/.test(b)) attempt(replaced(b.replace(/[,/]/, ' ')))
  }
  // Mehrere Durchgänge: Eine Umschreibung kann die nächste erst möglich machen
  // („for 0.8“ → „for point 8“ → „four point 8“)
  for (let pass = 0, before = NaN; pass < 3 && before !== current; pass++) {
    before = current
    rewritePass()
  }
  return words.join(' ')
}

/**
 * Getippte Zahlwörter mit Tippfehler („three fiev one point two five“) versuchsweise berichtigen – nach dem Muster von
 * `prepareSpoken`: ein Wort ab vier Buchstaben, genau einen Fehler (auch einen Buchstabendreher) von genau einer Ziffer
 * entfernt (`digitWordTypo`, dieselbe Regel wie im Freitext), neben einer Zahl. Das gilt nur, wenn danach mehr erwartete
 * Zahlen genau herauskommen – ein falscher Wert wird so nie richtig. Echte Wörter („line“, „fire“, „right“) und Wörter
 * aus dem Funkspruch bleiben, wie sie sind. Liefert den berichtigten Text und die Tippfehler (getippt, gemeint).
 */
function fixTypedDigits(
  input: string,
  expected: Set<number>,
  expectedNums: Num[],
  expectedTexts: Set<string>,
  expectedWords: Set<string>,
): { text: string; typos: [string, string][] } {
  const digitWord = (token: string): string | undefined => digitWordTypo(token, expectedWords)
  // Abwechselnd Trenner und Wort bzw. Zahl: Die Wörter stehen an den ungeraden Stellen
  const parts = input.split(/([A-Za-z]+|\d+(?:[.,]\d+)*)/)
  const candidates = parts.flatMap((p, i) => (i % 2 === 1 && digitWord(p) ? [i] : []))
  if (candidates.length === 0) return { text: input, typos: [] }
  // Wie oft jede erwartete Zahl vorkommen darf – eine zweite „11“ passt nicht besser als eine
  const cap = new Map<string, number>()
  for (const e of expectedNums) cap.set(e.text, (cap.get(e.text) ?? 0) + 1)
  for (const t of expectedTexts) if (!cap.has(t)) cap.set(t, 1)
  const fits = (text: string) => {
    const seen = new Map<string, number>()
    let n = 0
    for (const it of splitMergedNumbers(
      toItems(resolveDigitCommas(text, expected)),
      expectedNums,
      expectedTexts,
    )) {
      if (it.kind !== 'num') continue
      const c = seen.get(it.text) ?? 0
      if (c >= (cap.get(it.text) ?? 0)) continue
      seen.set(it.text, c + 1)
      n++
    }
    return n
  }
  const fixed = new Map<number, string>()
  const join = (more: ReadonlyMap<number, string>) =>
    parts.map((p, i) => more.get(i) ?? fixed.get(i) ?? p).join('')
  // Neben einer Zahl, einem Zahlwort oder einem weiteren vertippten Zahlwort
  const near = (i: number) => {
    const p = parts[i]
    return (
      p !== undefined &&
      (/\d/.test(p) || NUMBER_WORDS.has(p.toLowerCase()) || candidates.includes(i))
    )
  }
  const open = () => candidates.filter((i) => !fixed.has(i) && (near(i - 2) || near(i + 2)))
  let current = fits(input)
  const attempt = (more: ReadonlyMap<number, string>) => {
    const value = fits(join(more))
    if (value <= current) return
    for (const [i, d] of more) fixed.set(i, d)
    current = value
  }
  // Einzeln, in mehreren Durchgängen – danach alle übrigen zusammen („thre fiev sevn“ ergibt erst als Ganzes eine Zahl)
  for (let pass = 0, before = -1; pass < 3 && before !== current; pass++) {
    before = current
    for (const i of open()) attempt(new Map([[i, digitWord(parts[i])!]]))
  }
  const rest = open()
  if (rest.length > 1) attempt(new Map(rest.map((i) => [i, digitWord(parts[i])!])))
  return { text: join(new Map()), typos: [...fixed].map(([i, d]) => [parts[i].toLowerCase(), d]) }
}

/** Normalisierte Wörter als Items (Ziffern bleiben einzelne Wörter) – für `joinCompounds` außerhalb der Segmente. */
const wordItems = (tokens: readonly string[]): Item[] =>
  tokens.map((w, i) => ({ kind: 'word', w, i }))

/**
 * Gesprochene Antwort einer Freitext-Übung („Sprich die Frequenz …“) mit festen Antworten vergleichen – nach
 * denselben Regeln wie einen gesprochenen Funkspruch: Verhörer bei Zahlen (`prepareSpoken`), getrennt oder
 * zusammen geschriebene Wörter, Verzögerungslaute. Je akzeptierter Antwort eine Lesart; gilt eine davon,
 * kommen die verziehenen Schreibungen wie bei `matchAny` zurück. Ein falsch gesprochener Wert wird nie richtig.
 */
export function matchSpoken(input: string, accepted: readonly string[]): SpellingFix[] | null {
  let best: SpellingFix[] | null = null
  for (const answer of accepted) {
    const items = toItems(answer)
    const nums = items.flatMap((x) => (x.kind === 'num' ? [x] : []))
    const words = new Set(items.flatMap((x) => (x.kind === 'word' ? [x.w] : [])))
    const spoken = prepareSpoken(
      input,
      new Set(nums.map((x) => x.n)),
      nums,
      words,
      new Set(nums.map((x) => x.text)),
    )
    const want = normalizeTokens(answer)
    const heard = joinCompounds(wordItems(normalizeTokens(spoken)), [[wordItems(want)]])
      .flatMap((it) =>
        it.kind === 'word' && !HESITATIONS.has(it.w) ? [it.w === '.' ? 'point' : it.w] : [],
      )
      .join(' ')
    const fixes =
      matchAny(heard, [answer], { digitTypos: false }) ??
      matchAny(input, [answer], { digitTypos: false })
    if (fixes && (!best || fixes.length < best.length)) best = fixes
  }
  return best
}

// ---------------------------------------------------------------------------
// Bewertung
// ---------------------------------------------------------------------------

export interface ScoreOptions {
  /**
   * Getippt oder gesprochen (Transkript der Spracherkennung). Beim Sprechen gelten getrennte und
   * zusammengeschriebene Wörter gleich, Verzögerungslaute („äh“) zählen nicht als überflüssig, und
   * Abweichungen heißen „erkannt als“ statt „Tippfehler“. Kommas trennen nichts, und Wörter wie
   * „for“ zählen neben Zahlen als Ziffer, wenn die erwartete Zahl herauskommt (`prepareSpoken`).
   * Brevity und Standardwörter bleiben streng – außer nach Klang mit `terms`.
   */
  source?: 'typed' | 'spoken'
  /**
   * Getippt in der App: Zahlen, die der Funkspruch in Worten hat („Enfield one one“), gelten nur in Worten – „Enfield
   * 1-1“ ist dann fast richtig (halbe Punkte), aber nicht richtig. Gesprochen nie: Die Erkennung schreibt Ziffern.
   */
  numbersInWords?: boolean
  /**
   * Gesprochen: alle Namen der Inhalte (Rufzeichen, Stationen, Plätze samt Alternativnamen). Dann gilt ein Name auch,
   * wenn die Erkennung ihn nur so geschrieben hat, wie er klingt – solange kein anderer dieser Namen näher liegt.
   */
  names?: readonly string[]
  /**
   * Gesprochen: die geschlossene Menge der Funkwörter (`radioTerms`, terms.ts). Dann gilt Brevity oder ein Standardwort
   * auch, wenn die Erkennung es nur so geschrieben hat, wie es klingt („booby dop“ für „bogey dope“) – solange kein anderes
   * Funkwort gleich nah liegt und kein richtig erkanntes anderes Wort darin steht. Verneinungen und Zahlen nie. Getippt
   * ohne Wirkung.
   */
  terms?: TermSet
}

/** Namen als Wörter, je Liste einmal (die Liste der Inhalte ändert sich nicht). */
const NAME_WORDS = new WeakMap<readonly string[], ReadonlySet<string>>()

/**
 * Klangvergleich für Brevity und Standardwörter in einem Funkspruch: verglichen mit dem Glossar, den Namen, dem
 * Buchstabieralphabet und den Wörtern des Funkspruchs. Bekannt – und damit nie Teil eines Verhörers – ist jedes Funkwort
 * der Inhalte, jeder Name, jedes häufige Wort, jede Zahl und jedes Wort des Funkspruchs.
 */
function termSoundsFor(
  terms: TermSet,
  names: readonly string[],
  callWords: ReadonlySet<string>,
): TermSounds {
  let nameWords = NAME_WORDS.get(names)
  if (!nameWords)
    NAME_WORDS.set(names, (nameWords = new Set(names.flatMap((n) => normalizeTokens(n)))))
  const known = (w: string) =>
    terms.words.has(w) ||
    callWords.has(w) ||
    nameWords.has(w) ||
    COMMON_WORDS.has(w) ||
    NUMBER_WORDS.has(w) ||
    NEGATIONS.has(w) ||
    ALPHABET.has(w) ||
    FILLERS.has(w) ||
    HESITATIONS.has(w) ||
    Object.hasOwn(DIGIT_HOMOPHONES, w)
  return new TermSounds([terms.terms, names, ALPHABET_TERMS, [...callWords]], known)
}

export function scoreCall(
  input: string,
  segments: readonly ScoreSegment[],
  roleLabel: (role: string) => string = (r) => r,
  options: ScoreOptions = {},
): CallScore {
  const spoken = options.source === 'spoken'
  // Je Teil: Text, gleichwertige `alt`, dann die nur geduldeten `weak`-Formen (ab Index weakFrom)
  const segItems = segments.map((seg) =>
    [seg.text, ...(seg.alt ?? []), ...(seg.weak ?? [])].map(toItems),
  )
  const weakFrom = segments.map((seg) => 1 + (seg.alt?.length ?? 0))
  const isWeak = (m: Match, slot: number) => m.alt !== undefined && m.alt >= weakFrom[slot]
  const weakIssue = (m: Match, slot: number) => {
    const seg = segments[slot]
    // Der Wortlaut der geduldeten Form aus dem Inhalt („Two“), nicht die normalisierte Eingabe („2“)
    const form = seg.weak?.[(m.alt ?? 0) - weakFrom[slot]] ?? sayRange(m.start, m.end)
    note(slot, t('feedback.score.tolerated', form, seg.text, seg.weakNote))
  }
  const expectedNums = segItems.flatMap((alts) => alts[0].filter((x) => x.kind === 'num')) as {
    n: number
    text: string
  }[]
  const allExpected = new Set(
    segItems.flatMap((alts) => alts.flat()).flatMap((x) => (x.kind === 'num' ? [x.n] : [])),
  )
  const expectedWords = new Set(
    segItems.flatMap((alts) => alts.flat()).flatMap((x) => (x.kind === 'word' ? [x.w] : [])),
  )
  const expectedTexts = new Set(
    segItems.flatMap((alts) => alts.flat()).flatMap((x) => (x.kind === 'num' ? [x.text] : [])),
  )
  // Getippt: Zahlwörter mit Tippfehler („fiev“) zählen, wenn die erwartete Zahl herauskommt – mit Hinweis
  const digitTypos = spoken
    ? { text: input, typos: [] }
    : fixTypedDigits(input, allExpected, expectedNums, expectedTexts, expectedWords)
  const text = spoken
    ? prepareSpoken(input, allExpected, expectedNums, expectedWords, expectedTexts)
    : digitTypos.text
  // Getippt merkt sich jedes Stück, woher es stammt – Meldungen zitieren das Gesagte, wie es eingegeben wurde
  const source = resolveDigitCommas(text, allExpected)
  const typed = splitMergedNumbers(itemsOf(source, !spoken), expectedNums, expectedTexts)
  const isName = nameSegments(segments, segItems)
  const nameWords = [
    ...new Set(
      segItems
        .flatMap((alts, i) => (isName[i] ? alts.flat() : []))
        .flatMap((x) => (x.kind === 'word' ? [x.w] : [])),
    ),
  ]
  const sounds =
    spoken && options.names?.length
      ? new NameSounds(
          options.names,
          [...expectedWords].filter((w) => !nameWords.includes(w)),
        )
      : undefined
  const termSounds =
    spoken && options.terms
      ? termSoundsFor(options.terms, options.names ?? [], expectedWords)
      : undefined
  const joined = spoken
    ? joinCompounds(typed, segItems).filter((it) => !(it.kind === 'word' && HESITATIONS.has(it.w)))
    : typed
  const user =
    sounds && nameWords.length ? joinNameParts(joined, nameWords, expectedWords, sounds) : joined
  const used = user.map(() => false)
  const slots: SlotResult[] = []
  const issues: string[] = []
  const typos = new Map<string, string>(digitTypos.typos)
  let cursor = 0
  const owner: (number | undefined)[] = user.map(() => undefined)
  const itemText = (it: Item) => (it.kind === 'word' ? it.w : it.text)
  /**
   * Das Gesagte an diesen Stellen für eine Meldung: getippt so, wie es eingegeben wurde („two nine seven five“ bleibt in
   * Worten, „2975“ in Ziffern), gesprochen das Erkannte (die Anzeige schreibt dessen Zahlen in Worte).
   */
  const sayAt = (at: readonly number[]): string => {
    const groups: number[][] = []
    for (const k of at) {
      const g = groups.at(-1)
      if (g && k === g[g.length - 1] + 1) g.push(k)
      else groups.push([k])
    }
    return groups
      .map((g) => {
        const items = g.map((k) => user[k])
        const from = Math.min(...items.map((it) => it.from ?? NaN))
        const to = Math.max(...items.map((it) => it.to ?? NaN))
        return Number.isNaN(from) || Number.isNaN(to)
          ? items.map(itemText).join(' ')
          : trimQuote(source.slice(from, to))
      })
      .join(' ')
  }
  const sayRange = (start: number, end: number) =>
    sayAt(Array.from({ length: Math.max(0, end - start) }, (_, k) => start + k))
  /** Hinweise, die nur gelten, solange der Teil richtig ist (geduldete Form, weggelassenes Wort) – je Teil. */
  const notes = new Map<number, string[]>()
  const note = (slot: number, text: string) => {
    issues.push(text)
    notes.set(slot, [...(notes.get(slot) ?? []), text])
  }
  /** Mit welcher Formulierung ein Teil gepasst hat (0 = Text, dann `alt`, dann `weak`). */
  const matchedForm: number[] = []
  const mark = (m: Match, slot: number) => {
    for (let k = m.start; k < m.end; k++) {
      used[k] = true
      owner[k] = slot
    }
    matchedForm[slot] = m.alt ?? 0
    for (const [got, want] of m.typos) typos.set(got, want)
    if (m.dropped?.length && !m.wrongNumber) {
      note(slot, t('feedback.score.wordsDropped', m.dropped, segments[slot].text))
    }
  }

  /** Formulierungen eines Teils als Wörter mit Leerzeichen – für den Klangvergleich bei Brevity und Standardwörtern. */
  const formsOf = (index: number) => segItems[index].map((alt) => alt.map(itemText).join(' '))
  const rulesOf = (seg: ScoreSegment, index: number): MatchRules => {
    const leniency: Leniency = STRICT_ROLES.has(seg.role)
      ? 'strict'
      : spoken && isName[index]
        ? 'name'
        : 'typo'
    const terms = leniency === 'strict' ? termSounds : undefined
    return {
      tol: seg.tolerance,
      leniency,
      spoken,
      numbersInWords: !!options.numbersInWords && !spoken,
      sounds,
      name: NAME_ROLES.has(seg.role),
      ...(terms && { terms, forms: formsOf(index) }),
    }
  }
  /** Teil gefunden, aber mit falschem Wert – oder mit dem richtigen, nur in Ziffern getippt. */
  const markWrongValue = (m: Match, seg: ScoreSegment, index: number) => {
    mark(m, index)
    if (m.digitForm && !m.wrongNumber && !m.letterForm) {
      // Der Wert stimmt, nur die Schreibweise nicht: kleiner Abzug, nie ein kritischer Fehler
      slots[index] = { index, status: 'wrong', heard: m.heard, near: true, form: true }
      issues.push(t('feedback.score.digitsTyped', sayRange(m.start, m.end), seg.text))
      return
    }
    if (m.letterForm && !m.wrongNumber) {
      slots[index] = { index, status: 'wrong', heard: m.heard, near: true }
      issues.push(t('feedback.score.spellLetters', sayRange(m.start, m.end), seg.text))
      return
    }
    slots[index] = { index, status: 'wrong', heard: m.heard }
    issues.push(t('feedback.score.wrongValue', sayRange(m.start, m.end), seg.text, seg.tolerance))
  }
  /**
   * Ein erlaubter Teil, der nur aus einer Zahl besteht („{alt}“ als Höhe), sucht einen falschen Wert erst, wenn alle anderen
   * Teile ihre Zahlen haben – sonst hielte er die Bahnnummer dahinter für eine falsche Höhe, obwohl er bloß weggelassen wurde.
   */
  const onlyNumber = (index: number) =>
    segItems[index].every((alt) => alt.length > 0 && alt.every((it) => it.kind === 'num'))
  /** Passt der nächste feste Teil hinter `end`? So nimmt die längste Formulierung ihm nicht sein erstes Wort. */
  const fitsNextOf = (index: number, taken: readonly boolean[]) => {
    const following = segments.findIndex((s, k) => k > index && !s.free)
    if (following < 0) return undefined
    return (end: number) =>
      segItems[following].some(
        (alt) =>
          alt.length > 0 &&
          matchAt(alt, user, end, taken, rulesOf(segments[following], following)) !== null,
      )
  }
  /** Schritt 1 für einen Teil: an der erwarteten Stelle (ab `from`), Zahlen korrekt – ohne dem nächsten Teil sein erstes Wort zu nehmen. */
  const exactMatch = (index: number, from: number, taken: readonly boolean[]): Match | null =>
    findMatch(
      segItems[index],
      user,
      segments[index].free ? 0 : from,
      taken,
      rulesOf(segments[index], index),
      false,
      fitsNextOf(index, taken),
    )
  /** Die Teile ab `first` nur nach Schritt 1 (genau und in Reihenfolge): wie viele passen, und welche Wörter sie nehmen. */
  const exactRun = (first: number, from: number, taken: readonly boolean[]) => {
    const now = [...taken]
    let at = from
    let count = 0
    for (let k = first; k < segments.length; k++) {
      const m = exactMatch(k, at, now)
      if (!m) continue
      for (let x = m.start; x < m.end; x++) now[x] = true
      if (!segments[k].free) at = m.end
      count++
    }
    return { count, taken: now }
  }
  segments.forEach((seg, index) => {
    const alts = segItems[index]
    const rules = rulesOf(seg, index)
    // 1. an der erwarteten Stelle (ab cursor), Zahlen korrekt – ohne dem nächsten Teil sein erstes Wort zu nehmen
    let m = exactMatch(index, cursor, used)
    /**
     * Zuordnung über den ganzen Funkspruch statt der ersten Fundstelle: Liegt sie hinter übersprungenen Wörtern (oder darf
     * der Teil überall stehen) und braucht ein späterer Teil genau diese Wörter („runway two six, via Bravo, hold short of
     * runway two seven“ – die zweite „runway two seven“ gehört zum Hold-short-Teil), sucht dieser Teil ohne sie weiter,
     * sofern die späteren Teile so mindestens genauso viele genaue Treffer haben. Dann ist er falsch, fehlt oder steht
     * woanders – nicht der spätere.
     */
    let taken: readonly boolean[] = used
    if (m && (seg.free || m.start > cursor)) {
      const found = m
      const without = exactRun(index + 1, cursor, used)
      if (without.taken.some((t, k) => t && !used[k] && k >= found.start && k < found.end)) {
        const taking = used.map((u, k) => u || (k >= found.start && k < found.end))
        if (without.count >= 1 + exactRun(index + 1, seg.free ? cursor : found.end, taking).count) {
          taken = without.taken
          m = null
        }
      }
    }
    if (m) {
      mark(m, index)
      if (!seg.free) cursor = m.end
      const weak = isWeak(m, index) || !!m.compoundForm
      slots[index] = { index, status: 'ok', ...(weak && { weak: true }) }
      if (isWeak(m, index)) weakIssue(m, index)
      else if (m.compoundForm)
        note(index, t('feedback.score.digitsSingly', sayRange(m.start, m.end), seg.text))
      return
    }
    // 2. irgendwo davor → andere Reihenfolge (Namen und Brevity hier nur nach Schreibung, nicht nach Klang – sonst fände
    // sich an irgendeiner Stelle ein Wort, das ähnlich klingt)
    m = findMatch(alts, user, 0, taken, { ...rules, sounds: undefined, terms: undefined }, false)
    if (m) {
      mark(m, index)
      slots[index] = { index, status: 'misplaced', ...(isWeak(m, index) && { weak: true }) }
      issues.push(misplacedIssue(index, segments, roleLabel))
      if (isWeak(m, index)) weakIssue(m, index)
      return
    }
    // 3. Wörter passen, Zahl falsch – nicht bei erlaubten Zusätzen (optional und frei): Die zählen nur, wenn sie genau
    // passen, sonst schnappt sich z. B. „eight point four“ (Line 3) die 124 der Laser-Target-Line als falschen Wert.
    // Erlaubte Teile aus nur einer Zahl kommen erst in 6. dran. Ein falscher Wert nimmt keine Wörter, die ein späterer Teil
    // genau braucht: Fehlt „squawk six two seven two“, ist die „one one“ aus „Ghost one one“ nicht der falsche Squawk.
    const open = taken === used ? exactRun(index + 1, cursor, used).taken : taken
    m =
      seg.optional && (seg.free || onlyNumber(index))
        ? null
        : findMatch(
            alts,
            user,
            0,
            open,
            { ...rules, terms: undefined },
            true,
            seg.free ? undefined : fitsNextOf(index, open),
          )
    if (m) {
      if (!seg.free && m.start >= cursor) cursor = m.end
      markWrongValue(m, seg, index)
      return
    }
    // 4. noch nicht gefunden – „fast richtig“ prüfen wir, wenn alle anderen ihre Wörter haben
    slots[index] = { index, status: seg.optional ? 'skipped' : 'missing' }
  })

  // 5. Fehlende Pflichtteile: Gibt es übrig gebliebene Wörter, die fast passen?
  segments.forEach((seg, index) => {
    if (slots[index].status !== 'missing') return
    const m = nearMiss(segItems[index], user, used)
    if (m) {
      // Eine andere Zahl oder die Gegenrichtung („on and right“ statt „on and left“) kehrt den Sinn um: falsch, nicht fast.
      // Das Gegenwort steht oft direkt hinter dem ähnlichen Stück („on and“) – so weit, wie der Teil lang ist.
      let end = m.end
      const len = Math.max(...segItems[index].map((alt) => alt.length))
      for (let k = m.end; k < user.length && !used[k] && k - m.start < len; k++)
        if (reversesValue(segItems[index], [user[k]])) end = k + 1
      for (let k = m.start; k < end; k++) {
        used[k] = true
        owner[k] = index
      }
      if (end > m.end || reversesValue(segItems[index], user.slice(m.start, m.end))) {
        const heard = user.slice(m.start, end).map(itemText).join(' ')
        slots[index] = { index, status: 'wrong', heard }
        issues.push(
          t('feedback.score.wrongPart', sayRange(m.start, end), seg.text, roleLabel(seg.role)),
        )
        return
      }
      slots[index] = { index, status: 'wrong', heard: m.heard, near: true }
      // Stimmt das Gesagte bis auf fehlende Wörter („two nine seven five“ ohne „altimeter“), nennt die Meldung genau diese
      // Wörter – sonst hielte man den richtigen Wert für den Fehler
      const lacking = missingWords(segItems[index][m.alt ?? 0], user.slice(m.start, m.end))
      if (lacking) {
        issues.push(
          t(
            'feedback.score.wordsMissing',
            lacking,
            seg.text,
            roleLabel(seg.role),
            keywordWhy(seg, lacking),
          ),
        )
        return
      }
      issues.push(
        t('feedback.score.almost', sayRange(m.start, m.end), seg.text, roleLabel(seg.role)),
      )
      return
    }
    issues.push(
      t(
        'feedback.score.missing',
        !!seg.critical,
        seg.text,
        roleLabel(seg.role),
        missingWhy(seg, segments),
      ),
    )
  })

  // 6. Übersprungene erlaubte Teile: Weglassen ist in Ordnung, falsch sagen nicht. Sonst zählte „at taxiway Bravo“ statt
  // „at taxiway Delta“ als richtig, mit „zusätzlich gesagt“ als einzigem Hinweis. Freie Teile nicht – die dürfen überall
  // stehen und zählen nur, wenn sie genau passen (siehe 3.) –, außer einem freien Rufzeichen, das anderswo falsch steht.
  /** Stelle (erstes und letztes Wort) eines Teils im Gesagten. */
  const span = (slot: number): [number, number] | undefined => {
    const first = owner.indexOf(slot)
    return first < 0 ? undefined : [first, owner.lastIndexOf(slot)]
  }
  /**
   * Was genau an der Stelle eines übersprungenen Teils gesagt wurde (zwischen den Teilen davor und danach), ist eine
   * falsche Fassung davon, wenn es ein Wort mit ihm gemeinsam hat und etwas darin nicht zu ihm passt: „at the ramp“ oder
   * „on the apron“, wo „at taxiway Delta“ hingehört. Artikel und Füllwörter zählen nicht, die Ortswörter at/on/in gelten
   * als gleich. Ein Zusatz bleibt ein Zusatz: „say again“ an der Stelle von „flight of four“ hat nichts damit gemein,
   * „flight“ allein widerspricht nichts.
   */
  /**
   * Widerspricht das Gesagte an diesen Stellen dem Teil? Es muss ein Wort mit ihm gemeinsam haben und etwas enthalten,
   * das nicht zu ihm passt. Artikel zählen nicht, at/on/in gelten als gleich, ein einzelner Buchstabe passt zu seinem
   * Buchstabierwort („taxiway D“ für Delta). Gesprochen zählen auch kleine Wörter nicht, die die Erkennung gern
   * verhört („and taxiway Delta“), und Namen dürfen einen Buchstaben abweichen („on the ram“). Bei einem Rufzeichen
   * genügt die gemeinsame Zahl: „Hammerhead seven one“, wo das eigene „Cobra seven one“ hingehört, ist ein falsches.
   */
  const contradictsPart = (index: number, at: number[]): boolean => {
    const own = segItems[index].flat()
    const sameWord = (a: string, b: string) =>
      !!wordMatch(a, b, spoken ? 'name' : 'typo') ||
      (PLACE_WORDS.has(a) && PLACE_WORDS.has(b)) ||
      (b.length === 1 && ALPHABET.has(a) && a[0] === b)
    const fits = (u: Item) =>
      own.some((it) =>
        it.kind === 'word'
          ? u.kind === 'word' && sameWord(it.w, u.w)
          : u.kind === 'num' && u.n === it.n,
      )
    const counts = (u: Item) =>
      u.kind === 'num' || !(ARTICLES.has(u.w) || (spoken && SMALL_WORDS.has(u.w)))
    const counted = at.filter((k) => counts(user[k]))
    const shares = counted.some(
      (k) => (user[k].kind === 'word' || NAME_ROLES.has(segments[index].role)) && fits(user[k]),
    )
    return shares && counted.some((k) => !fits(user[k]))
  }
  const saidInPlace = (index: number): number[] => {
    // Nachbarn mit bekannter Stelle (freie Teile stehen irgendwo und begrenzen nichts)
    const before = segments
      .slice(0, index)
      .flatMap((s, p) => (s.free ? [] : (span(p) ?? []).slice(1)))
    const after = segments
      .slice(index + 1)
      .flatMap((s, q) => (s.free ? [] : (span(index + 1 + q) ?? []).slice(0, 1)))
    const from = before.length ? before[before.length - 1] + 1 : 0
    const to = after.length ? after[0] : user.length
    const gap: number[] = []
    for (let k = from; k < to; k++) if (!used[k] && !isFillerAt(user, k)) gap.push(k)
    return contradictsPart(index, gap) ? gap : []
  }
  segments.forEach((seg, index) => {
    // Ein freies Rufzeichen hat keine feste Stelle – ein fremdes („Raven seven one“ statt „Mako seven one“) ist trotzdem falsch
    const freeName = seg.free && NAME_ROLES.has(seg.role)
    if (slots[index].status !== 'skipped' || (seg.free && !freeName)) return
    // Nur eine Zahl („{alt}“): ein übrig gebliebener Wert ist ein falscher Wert – jetzt, wo alle anderen ihre Zahlen haben
    const wrongValue =
      onlyNumber(index) && !freeName
        ? findMatch(segItems[index], user, 0, used, rulesOf(seg, index), true)
        : null
    if (wrongValue) {
      markWrongValue(wrongValue, seg, index)
      return
    }
    let at = freeName ? [] : saidInPlace(index)
    if (!at.length) {
      // Woanders gesagt? Nur, wenn es dort ebenfalls widerspricht – „on taxiway Delta“ ist eine richtige Kurzform. Das
      // Fenster reicht bis zur Länge des Teils, damit „Bravo“ in „at taxiway Bravo“ mitzählt.
      const m = nearMiss(segItems[index], user, used)
      const window: number[] = []
      if (m) {
        const len = Math.max(...segItems[index].map((alt) => alt.length))
        for (
          let k = m.start;
          k < user.length && (k < m.end || (window.length < len && !used[k]));
          k++
        )
          window.push(k)
      }
      if (contradictsPart(index, window)) at = window
    }
    if (!at.length) return
    for (const k of at) {
      used[k] = true
      owner[k] = index
    }
    const heard = at.map((k) => itemText(user[k])).join(' ')
    slots[index] = { index, status: 'wrong', heard }
    issues.push(t('feedback.score.optionalWrong', sayAt(at), seg.text, roleLabel(seg.role)))
  })

  // 6b. Kurzform mit falschem Rest: Hat ein Teil über eine kürzere Fassung gepasst („holding short“, „downwind“, „Pontiac
  // three one“), darf nicht direkt daneben stehen, was der vollständigen Fassung widerspricht – „holding short runway one
  // three right“ statt „… left“, „left downwind“ statt „right downwind“, „Anvil three one, Hammer three one, Hammer three
  // one“ statt dreimal „Hammer three one“. Gegenrichtung oder andere Zahl (beim Rufzeichen auch ein anderer Name neben
  // einem passenden Wort): falsch, nicht fast.
  segments.forEach((seg, index) => {
    const at = span(index)
    if (
      !matchedForm[index] ||
      !at ||
      (slots[index].status !== 'ok' && slots[index].status !== 'misplaced')
    )
      return
    const [first, last] = at
    if (owner.slice(first, last + 1).some((o) => o !== index)) return
    const full = segItems[index][0]
    const same = (f: Item, u: Item) =>
      f.kind === 'word'
        ? u.kind === 'word' && !!wordMatch(f.w, u.w, 'typo')
        : u.kind === 'num' && withinTolerance(f, u, seg.tolerance)
    const small = (it: Item) => it.kind === 'word' && SMALL_DROPPABLE.has(it.w)
    /** Passt das Gesagte des Teils ab Stelle `o` in die vollständige Fassung? Dann die Stelle dahinter. */
    const fitsAt = (o: number): number | null => {
      let p = o
      for (let k = first; k <= last; k++) {
        while (p < full.length && small(full[p]) && !same(full[p], user[k])) p++
        if (p < full.length && same(full[p], user[k])) p++
        else if (!small(user[k])) return null
      }
      return p
    }
    /** Vom Teil aus nach vorn oder hinten vergleichen, bis etwas Unverbundenes kommt. */
    const walk = (k: number, step: 1 | -1, p: number, end: number) => {
      const out = { at: [] as number[], contra: 0, names: 0, matches: 0 }
      for (; p !== end && k >= 0 && k < user.length && !used[k]; k += step) {
        const f = full[p]
        const u = user[k]
        if (same(f, u)) out.matches++
        else if (small(f)) {
          p += step
          k -= step
          continue
        } else if (!(small(u) || isFillerAt(user, k))) {
          if (
            (f.kind === 'word' && u.kind === 'word' && OPPOSITE.get(u.w) === f.w) ||
            (f.kind === 'num' && u.kind === 'num')
          )
            out.contra++
          else if (NAME_ROLES.has(seg.role) && f.kind === 'word' && u.kind === 'word') out.names++
          else break
        } else {
          out.at.push(k)
          continue
        }
        out.at.push(k)
        p += step
      }
      return out
    }
    for (let o = 0; o < full.length; o++) {
      const end = fitsAt(o)
      if (end === null) continue
      const before = walk(first - 1, -1, o - 1, -1)
      const after = walk(last + 1, 1, end, full.length)
      const contra = before.contra + after.contra
      if (contra === 0 && !(before.names + after.names > 0 && before.matches + after.matches > 0))
        continue
      const all = [...before.at, ...after.at]
      for (const k of all) {
        used[k] = true
        owner[k] = index
      }
      const from = Math.min(first, ...all)
      const to = Math.max(last, ...all) + 1
      const heard = user.slice(from, to).map(itemText).join(' ')
      for (const text of notes.get(index) ?? []) issues.splice(issues.indexOf(text), 1)
      slots[index] = { index, status: 'wrong', heard }
      issues.push(t('feedback.score.wrongPart', sayRange(from, to), seg.text, roleLabel(seg.role)))
      return
    }
  })

  // 7. Zusätze, die den Sinn ändern – eine Verneinung, eine weitere Zahl, ein weiteres Buchstabierwort: Der Pflichtteil
  // daneben ist nur noch fast richtig („negative hold short of runway two seven“, „via Alfa, Bravo, Charlie“). Eine Anzahl
  // mit Flugzeugtyp („two Hornets“) ist eine harmlose Zusatzangabe, ebenso eine Zahl, die genau so ohnehin im Funkspruch
  // steckt („02“ ist nicht die 2 aus „flight of two“), und die Höhe, die man gerade verlässt („passing two thousand for …“).
  const harmless = new Set<number>()
  user.forEach((u, k) => {
    if (!used[k] && u.kind === 'num' && isCurrentAltitude(user, k)) harmless.add(k)
    // „number two“ ist eine Landereihenfolge, kein zweiter Wert – eingeordnet wird sie unten bei den Zusätzen
    const prev = user[k - 1]
    if (
      !used[k] &&
      u.kind === 'num' &&
      prev?.kind === 'word' &&
      prev.w === 'number' &&
      !used[k - 1]
    )
      harmless.add(k)
  })
  user.forEach((u, k) => {
    if (used[k] || u.kind !== 'num' || !/^[1-4]$/.test(u.text)) return
    const words = user.map((x) => (x.kind === 'word' ? x.w : '#'))
    if (
      !isCountNoun(words, k + 1) &&
      !(user[k - 1]?.kind === 'word' && words[k - 1] === 'of' && words[k - 2] === 'flight')
    )
      return
    harmless.add(k)
    for (
      let j = k + 1;
      j < user.length &&
      !used[j] &&
      (user[j].kind === 'num' || /^[a-z]{1,3}$/.test(words[j]) || isCountNoun(words, j));
      j++
    ) {
      harmless.add(j)
      if (user[j].kind === 'word' && isCountNoun(words, j) && !/^\d$/.test(words[j + 1] ?? ''))
        break
    }
  })
  const shapes = new Set(expectedNums.map((e) => shapeOf(e.text)))
  const conflicting: Item[] = []
  user.forEach((u, k) => {
    if (used[k] || harmless.has(k)) return
    const meaning =
      u.kind === 'num'
        ? !expectedTexts.has(u.text)
        : NEGATIONS.has(u.w) ||
          (ALPHABET.has(u.w) &&
            !expectedWords.has(u.w) &&
            !['information', 'info'].includes(itemText(user[k - 1] ?? u)))
    if (!meaning) return
    // Eine zusätzliche Zahl in derselben Form wie ein erwarteter Wert widerspricht ihm („heading 090, heading 180“)
    if (u.kind === 'num' && shapes.has(shapeOf(u.text))) conflicting.push(u)
    // Der Pflichtteil, zu dem der Zusatz gehört: Eine Verneinung steht davor, eine Zahl oder ein Buchstabierwort dahinter
    const before = owner.slice(0, k).findLast((o) => o !== undefined)
    const after = owner.slice(k + 1).find((o) => o !== undefined)
    const order = u.kind === 'word' && NEGATIONS.has(u.w) ? [after, before] : [before, after]
    const slot = order.find(
      (o) =>
        o !== undefined &&
        !segments[o].optional &&
        (slots[o].status === 'ok' || slots[o].status === 'misplaced'),
    )
    if (slot === undefined) return
    used[k] = true
    owner[k] = slot
    const heard = user.flatMap((x, i) => (owner[i] === slot ? [itemText(x)] : [])).join(' ')
    slots[slot] = { index: slot, status: 'wrong', heard, near: true }
    // Den Widerspruch einer Zahl gleicher Form meldet „Widersprüchlicher Wert“ unten
    if (!conflicting.includes(u)) {
      const own = user.flatMap((_, i) => (owner[i] === slot ? [i] : []))
      issues.push(
        t(
          'feedback.score.meaningChanged',
          sayAt(own),
          sayAt([k]),
          segments[slot].text,
          roleLabel(segments[slot].role),
        ),
      )
    }
  })

  for (const [got, want] of typos) {
    issues.push(t(spoken ? 'feedback.score.misheard' : 'feedback.score.typo', got, want))
  }
  if (/\boh\b/i.test(text)) issues.push(t('feedback.score.oh'))

  const extraAt = user.flatMap((_, i) => (used[i] ? [] : [i]))
  const extras = extraAt.map((i) => itemText(user[i]))
  const fillers = extraAt.filter((i) => isFillerAt(user, i)).map((i) => itemText(user[i]))
  // Zusätzlich Gesagtes, je zusammenhängendes Stück eingeordnet: unnötig, falsch oder optional – mit Begründung. Ein
  // Füllwort mittendrin gehört zum Stück („any traffic please advise“), am Rand nicht.
  const runs: number[][] = []
  for (const i of extraAt) {
    const run = runs.at(-1)
    if (run && i === run[run.length - 1] + 1) run.push(i)
    else runs.push([i])
  }
  for (const run of runs) {
    while (run.length && isFillerAt(user, run[0])) run.shift()
    while (run.length && isFillerAt(user, run[run.length - 1])) run.pop()
  }
  const inRun = new Set(runs.flat())
  const looseFillers = extraAt
    .filter((i) => isFillerAt(user, i) && !inRun.has(i))
    .map((i) => itemText(user[i]))
  if (looseFillers.length) issues.push(t('feedback.score.fillers', [...new Set(looseFillers)]))
  const callsignWords = new Set(
    segments.flatMap((s, k) => (s.role === 'callsign' ? segItems[k].flat().map(itemText) : [])),
  )
  const missingSegs = segments.filter(
    (_, k) => slots[k].status === 'missing' || slots[k].status === 'wrong',
  )
  const extraNotes: ExtraNote[] = runs
    .filter((run) => run.length > 0)
    .map((run) => ({
      said: sayAt(run),
      ...classifyExtra(
        run.map((k) => itemText(user[k])),
        { segments, missing: missingSegs, callsign: callsignWords },
      ),
    }))
  // Gleich eingeordnete Stücke in einer Meldung
  const noteGroups = new Map<string, ExtraNote[]>()
  for (const x of extraNotes)
    noteGroups.set(`${x.kind}|${x.why}`, [...(noteGroups.get(`${x.kind}|${x.why}`) ?? []), x])
  for (const group of noteGroups.values()) {
    const { kind, why } = group[0]
    issues.push(
      t(
        'feedback.score.extra',
        group.map((x) => x.said),
        kind,
        why,
      ),
    )
  }
  if (conflicting.length) {
    issues.push(
      t(
        'feedback.score.conflicting',
        conflicting.map((x) => sayAt([user.indexOf(x)])),
      ),
    )
  }

  const required = segments.filter((s) => !s.optional).length || 1
  const points = slots.reduce((sum, s) => {
    if (segments[s.index].optional) return sum
    const base =
      s.status === 'ok' ? 1 : s.status === 'misplaced' || s.form ? 0.75 : s.near ? 0.5 : 0
    // Geduldete Form (`weak`): halbe Punkte für diesen Teil, der Funkspruch bleibt richtig
    return sum + (s.weak ? base / 2 : base)
  }, 0)
  const fine = (s: SlotResult) =>
    s.status === 'ok' ||
    s.status === 'skipped' ||
    (s.status === 'misplaced' && !orderMatters(segments[s.index], segments))
  const correct = conflicting.length === 0 && slots.every(fine)
  const formOnly = !correct && conflicting.length === 0 && slots.every((s) => fine(s) || s.form)
  const heard = user.map((it, i) => ({ text: it.kind === 'word' ? it.w : it.text, slot: owner[i] }))
  // Falsch Zusätzliches („for the option“ ohne Tower) lässt den Funkspruch gelten, aber nicht nach Vorschrift
  const weak = slots.some((s) => s.weak) || extraNotes.some((x) => x.kind === 'wrong')
  return {
    correct,
    score: Math.max(0, Math.min(1, points / required)),
    slots,
    extras,
    fillers,
    issues,
    heard,
    weak,
    ...(formOnly && { formOnly }),
    ...(extraNotes.length > 0 && { extraNotes }),
  }
}
