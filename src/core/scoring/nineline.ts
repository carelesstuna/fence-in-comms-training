/**
 * 9-Line- und 5-Line-Decoder: Felder aus dem Einsatzraum und ihre Prüfung.
 *
 * Jede Zeile hat ihre eigene Prüfart mit Toleranz: Kurse und Höhen genau, Distanz ±0,1 NM, Koordinate genau
 * (ein Zahlendreher oder eine falsche Ziffer gibt halbe Punkte), Richtungen als Wort oder Abkürzung (N, SW …), Zielbeschreibung
 * über das Stichwort. Geschrieben wird wie auf dem Kneeboard: Ziffern oder Zahlwörter, Komma oder Punkt.
 */
import type { NineLineFieldKey } from '../content/schema'
import { t, type MessageKey } from '../i18n'
import type { CasArea, MarkKind } from '../random/cas'
import { angleDiff, bearing } from '../random/cas'
import { normalizeTokens } from '../phraseology/normalize'
import {
  cardinal,
  CARDINAL8,
  formatHeading,
  formatMgrs,
  formatTime,
  PHONETIC_WORDS,
} from '../phraseology/spoken'
import { toItems, type CallScore } from './score'

export type FieldKind =
  | 'name'
  | 'heading-offset'
  | 'nm'
  | 'elevation'
  | 'target'
  | 'mgrs'
  | 'mark'
  | 'dir-dist'
  | 'egress'
  | 'sector'
  | 'heading'
  | 'time'

export interface NineLineWant {
  names?: string[]
  num?: number
  num2?: number
  side?: 'left' | 'right'
  dir?: string
  /** Kompakte Koordinate, z. B. "NK12345678". */
  grid?: string
  keywords?: string[]
  count?: number
  mark?: MarkKind
  code?: string
  /** Name des Egress-Punkts (darf fehlen). */
  to?: string
}

export interface NineLineField {
  /** "1" … "9", "fah", "ltl", "tot" */
  key: string
  /** z. B. "Line 4 · Target Elevation" – englisch wie auf dem Kneeboard, nicht im Katalog */
  label: string
  /** Was in die Zeile gehört (Oberflächentext). */
  hint: string
  placeholder: string
  kind: FieldKind
  /** Musterlösung, wie man sie aufschreibt. */
  expected: string
  want: NineLineWant
}

export interface FieldCheck {
  ok: boolean
  /** Halb richtig, z. B. Kurs stimmt, Offset fehlt. */
  near: boolean
  note?: string
}

// ---------------------------------------------------------------------------
// Felder
// ---------------------------------------------------------------------------

const DEFAULT_KEYS: Record<'nineline' | 'fiveline', NineLineFieldKey[]> = {
  nineline: [1, 2, 3, 4, 5, 6, 7, 8, 9, 'fah', 'ltl'],
  fiveline: [1, 2, 3, 4, 5],
}

const markText = (a: CasArea) =>
  a.mark === 'laser'
    ? `laser ${a.laserCode}`
    : a.mark === 'wp'
      ? 'Willie Pete'
      : a.mark === 'ir'
        ? 'sparkle'
        : 'none'

/**
 * Formularfelder für einen Einsatzraum. Ohne `keys` alle des Formats; die Laser-Target-Line nur, wenn mit Laser
 * markiert wird. `observer` ist beim 5-Line das Rufzeichen des JTAC (Line 1).
 */
export function nineLineFields(
  a: CasArea,
  format: 'nineline' | 'fiveline',
  keys?: readonly NineLineFieldKey[],
  observer = 'JTAC',
): NineLineField[] {
  const list = (keys ?? DEFAULT_KEYS[format]).filter(
    (k) => !(k === 'ltl' && a.mark !== 'laser' && !keys),
  )
  return list.map((k) =>
    format === 'fiveline' ? fiveLineField(a, k, observer) : nineLineField(a, k),
  )
}

function nineLineField(a: CasArea, key: NineLineFieldKey): NineLineField {
  const grid = a.square + a.target.grid
  switch (key) {
    case 1:
      return {
        key: '1',
        label: 'Line 1 · IP',
        hint: t('feedback.nineLine.hintIp'),
        placeholder: t('feedback.nineLine.placeholderName'),
        kind: 'name',
        expected: a.ip.name,
        want: { names: [a.ip.name] },
      }
    case 2:
      return {
        key: '2',
        label: 'Line 2 · Heading / Offset',
        hint: t('feedback.nineLine.hintHeading'),
        placeholder: t('feedback.nineLine.placeholderHeadingSide'),
        kind: 'heading-offset',
        expected: `${formatHeading(a.hdgMag)} offset ${a.offset}`,
        want: { num: a.hdgMag, side: a.offset },
      }
    case 3:
      return {
        key: '3',
        label: 'Line 3 · Distance',
        hint: t('feedback.nineLine.hintDistance'),
        placeholder: 'NM',
        kind: 'nm',
        expected: a.ip.distNm.toFixed(1),
        want: { num: a.ip.distNm },
      }
    case 4:
      return {
        key: '4',
        label: 'Line 4 · Target Elevation',
        hint: t('feedback.nineLine.hintElevation'),
        placeholder: t('feedback.nineLine.placeholderFeet'),
        kind: 'elevation',
        expected: String(a.target.elevFt),
        want: { num: a.target.elevFt },
      }
    case 5:
      return {
        key: '5',
        label: 'Line 5 · Target Description',
        hint: t('feedback.nineLine.hintTarget'),
        placeholder: t('feedback.nineLine.placeholderTarget'),
        kind: 'target',
        expected: a.target.desc.text,
        want: {
          keywords: [a.target.desc.keyword, ...a.target.desc.alt],
          count: a.target.desc.count,
        },
      }
    case 6:
      return {
        key: '6',
        label: 'Line 6 · Target Location',
        hint: t('feedback.nineLine.hintGrid'),
        placeholder: t('feedback.nineLine.placeholderGrid'),
        kind: 'mgrs',
        expected: formatMgrs(a.square, a.target.grid),
        want: { grid },
      }
    case 7:
      return {
        key: '7',
        label: 'Line 7 · Mark',
        hint: t('feedback.nineLine.hintMark'),
        placeholder: t('feedback.nineLine.placeholderMark'),
        kind: 'mark',
        expected: markText(a),
        want: { mark: a.mark, code: a.laserCode },
      }
    case 8:
      return {
        key: '8',
        label: 'Line 8 · Friendlies',
        hint: t('feedback.nineLine.hintFriendlies'),
        placeholder: t('feedback.nineLine.placeholderDirectionMeters'),
        kind: 'dir-dist',
        expected: `${a.friend.dir} ${a.friend.distM}`,
        want: { dir: a.friend.dir, num: a.friend.distM },
      }
    case 9:
      return {
        key: '9',
        label: 'Line 9 · Egress',
        hint: t('feedback.nineLine.hintEgress'),
        placeholder: t('feedback.nineLine.placeholderDirection'),
        kind: 'egress',
        expected: `${a.egress.dir} to ${a.egress.to}`,
        want: { dir: a.egress.dir, to: a.egress.to },
      }
    case 'fah':
      return {
        key: 'fah',
        label: 'Remarks · Final Attack Heading',
        hint: t('feedback.nineLine.hintAttackHeading'),
        placeholder: t('feedback.nineLine.placeholderSector'),
        kind: 'sector',
        expected: `${formatHeading(a.fah.fromMag)}-${formatHeading(a.fah.toMag)}`,
        want: { num: a.fah.fromMag, num2: a.fah.toMag },
      }
    case 'ltl':
      return {
        key: 'ltl',
        label: 'Remarks · Laser-Target Line',
        hint: t('feedback.nineLine.hintLaserLine'),
        placeholder: t('feedback.nineLine.placeholderHeading'),
        kind: 'heading',
        expected: formatHeading(a.ltlMag),
        want: { num: a.ltlMag },
      }
    default: {
      const time = formatTime(Math.floor(a.tot / 60), a.tot % 60)
      return {
        key: 'tot',
        label: 'Remarks · Time on Target',
        hint: t('feedback.nineLine.hintTime'),
        placeholder: t('feedback.nineLine.placeholderTime'),
        kind: 'time',
        expected: time,
        want: { num: Number(time) },
      }
    }
  }
}

function fiveLineField(a: CasArea, key: NineLineFieldKey, observer: string): NineLineField {
  const fromFriend = cardinal(bearing(a.friend, a.target))
  switch (key) {
    case 1:
      return {
        key: '1',
        label: 'Line 1 · Observer / Warning Order',
        hint: t('feedback.nineLine.hintObserver'),
        placeholder: t('feedback.nineLine.placeholderCallsign'),
        kind: 'name',
        expected: observer,
        want: { names: [observer] },
      }
    case 2:
      return {
        key: '2',
        label: 'Line 2 · Friendly Location',
        hint: t('feedback.nineLine.hintFriendlyGrid'),
        placeholder: t('feedback.nineLine.placeholderGrid'),
        kind: 'mgrs',
        expected: formatMgrs(a.square, a.friend.grid),
        want: { grid: a.square + a.friend.grid },
      }
    case 3:
      return {
        key: '3',
        label: 'Line 3 · Target Location',
        hint: t('feedback.nineLine.hintTargetFromFriendlies'),
        placeholder: t('feedback.nineLine.placeholderDirectionMeters'),
        kind: 'dir-dist',
        expected: `${fromFriend} ${a.friend.distM}`,
        want: { dir: fromFriend, num: a.friend.distM },
      }
    case 4:
      return {
        key: '4',
        label: 'Line 4 · Target Description / Mark',
        hint: t('feedback.nineLine.hintTarget'),
        placeholder: t('feedback.nineLine.placeholderTarget'),
        kind: 'target',
        expected: a.target.desc.text,
        want: {
          keywords: [a.target.desc.keyword, ...a.target.desc.alt],
          count: a.target.desc.count,
        },
      }
    default:
      return {
        key: '5',
        label: 'Line 5 · Remarks / Restrictions',
        hint: t('feedback.nineLine.hintSector'),
        placeholder: t('feedback.nineLine.placeholderSector'),
        kind: 'sector',
        expected: `${formatHeading(a.fah.fromMag)}-${formatHeading(a.fah.toMag)}`,
        want: { num: a.fah.fromMag, num2: a.fah.toMag },
      }
  }
}

// ---------------------------------------------------------------------------
// Lesen
// ---------------------------------------------------------------------------

/** Zahlen in einer Eingabe; Bindestriche, „to“ und „bis“ trennen wie Kommas. */
function numbers(input: string): number[] {
  const text = input
    .replace(/\s*(?:[-–—]|\bto\b|\bbis\b)\s*/gi, ',')
    // Ziffernblöcke mit Leerzeichen dazwischen sind getrennte Zahlen („360 060“)
    .replace(/(\d)\s+(?=\d)/g, '$1,')
  return toItems(text).flatMap((it) => (it.kind === 'num' ? [it.n] : []))
}

const DIRS: Record<string, string> = {
  n: 'north',
  north: 'north',
  nord: 'north',
  norden: 'north',
  ne: 'northeast',
  northeast: 'northeast',
  nordost: 'northeast',
  nordosten: 'northeast',
  e: 'east',
  east: 'east',
  ost: 'east',
  osten: 'east',
  se: 'southeast',
  southeast: 'southeast',
  südost: 'southeast',
  suedost: 'southeast',
  südosten: 'southeast',
  s: 'south',
  south: 'south',
  süd: 'south',
  sued: 'south',
  süden: 'south',
  sueden: 'south',
  sw: 'southwest',
  southwest: 'southwest',
  südwest: 'southwest',
  suedwest: 'southwest',
  südwesten: 'southwest',
  w: 'west',
  west: 'west',
  westen: 'west',
  nw: 'northwest',
  northwest: 'northwest',
  nordwest: 'northwest',
  nordwesten: 'northwest',
}

const dirOf = (token: string | undefined) =>
  token !== undefined && Object.hasOwn(DIRS, token) ? DIRS[token] : undefined

/** Alle Himmelsrichtungen der Eingabe der Reihe nach, jede einmal („south“, „S“, „north east“, „S E“, „süd“). */
function parseDirs(input: string): string[] {
  const t = normalizeTokens(input)
  const found: string[] = []
  for (let i = 0; i < t.length; i++) {
    let dir = dirOf(t[i])
    const next = dirOf(t[i + 1])
    // getrennt geschrieben ist es eine Richtung: „north east“, „S E“, „nord ost“
    if ((dir === 'north' || dir === 'south') && (next === 'east' || next === 'west')) {
      dir += next
      i++
    }
    if (dir && !found.includes(dir)) found.push(dir)
  }
  return found
}

/** Erste Himmelsrichtung in der Eingabe („south“, „S“, „north east“, „süd“). */
export function parseDir(input: string): string | undefined {
  return parseDirs(input)[0]
}

const LETTER_OF: Record<string, string> = Object.fromEntries(
  PHONETIC_WORDS.map((w) => [w.toLowerCase(), w[0]]),
)

/** Koordinate kompakt: „November Kilo 1234 5678“, „NK12345678“, „37T NK 1234 5678“ → "NK12345678". */
export function compactGrid(input: string): string {
  const joined = normalizeTokens(input)
    .map((t) => LETTER_OF[t] ?? t)
    .join('')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
  // Zonenfeld davor („37T“) gehört nicht zur Prüfung
  return joined.replace(/^\d{1,2}[A-Z](?=[A-Z]{2}\d)/, '')
}

function lev(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [
    i,
    ...new Array<number>(b.length).fill(0),
  ])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
  }
  return d[a.length][b.length]
}

/** Ein Name (IP, Rufzeichen) mit kleinem Tippfehler gilt; „IP“ davor und „to“ zählen nicht. */
function nameIn(input: string, names: readonly string[]): boolean {
  const t = normalizeTokens(input).filter((w) => w !== 'ip' && w !== 'to')
  const got = t.join(' ')
  return names.some((n) => {
    const want = normalizeTokens(n).join(' ')
    if (got === want || t.includes(want)) return true
    const allowed = want.length >= 5 ? 1 : 0
    return allowed > 0 && (lev(got, want) <= allowed || t.some((w) => lev(w, want) <= allowed))
  })
}

/** Seite des Offsets; `both`, wenn links und rechts dastehen („offset left right“) – das widerspricht sich. */
function sideOf(input: string): 'left' | 'right' | 'both' | undefined {
  const t = normalizeTokens(input.replace(/(\d)\s*([lr])\b/gi, '$1 $2'))
  const left = t.some((w) => w === 'left' || w === 'l' || w === 'links')
  const right = t.some((w) => w === 'right' || w === 'r' || w === 'rechts')
  return left && right ? 'both' : left ? 'left' : right ? 'right' : undefined
}

function markOf(input: string): { kind?: MarkKind; code?: string } {
  if (/^[\s\-–—]*$/.test(input)) return { kind: 'none' }
  const t = normalizeTokens(input)
  const nums = numbers(input)
  const codeHit = nums.find((n) => String(n).length === 4)
  if (t.includes('laser') || codeHit !== undefined)
    return { kind: 'laser', code: codeHit !== undefined ? String(codeHit) : undefined }
  if (
    t.some((w) =>
      ['wp', 'willie', 'willy', 'pete', 'white', 'phosphorus', 'smoke', 'rauch'].includes(w),
    )
  )
    return { kind: 'wp' }
  if (t.some((w) => ['sparkle', 'ir', 'infrared', 'pointer'].includes(w))) return { kind: 'ir' }
  if (t.some((w) => ['none', 'no', 'keine', 'kein', 'negative', 'nil', 'ohne'].includes(w)))
    return { kind: 'none' }
  return {}
}

const MARK_KEYS = {
  laser: 'feedback.nineLine.markLaser',
  wp: 'feedback.nineLine.markWp',
  ir: 'feedback.nineLine.markIr',
  none: 'feedback.nineLine.markNone',
} as const satisfies Record<MarkKind, MessageKey>

// ---------------------------------------------------------------------------
// Prüfen
// ---------------------------------------------------------------------------

const ok = (note?: string): FieldCheck => ({ ok: true, near: false, note })
const near = (note: string): FieldCheck => ({ ok: false, near: true, note })
const wrong = (note?: string): FieldCheck => ({ ok: false, near: false, note })

/** Unterscheiden sich beide nur durch zwei vertauschte Nachbarzeichen („1850“ statt „1580“)? */
function neighborsSwapped(got: string, want: string): boolean {
  if (got.length !== want.length || got === want) return false
  const i = [...got].findIndex((c, k) => c !== want[k])
  return got[i] === want[i + 1] && got[i + 1] === want[i] && got.slice(i + 2) === want.slice(i + 2)
}

/** Prüft eine Zeile der Mitschrift. */
export function checkNineLineField(field: NineLineField, input: string): FieldCheck {
  const w = field.want
  // Ein leeres Feld bei Line 7 heißt „keine Markierung“ – richtig nur, wenn auch keine gesagt war
  if (!input.trim() && !(field.kind === 'mark' && w.mark === 'none'))
    return wrong(t('feedback.nineLine.empty'))
  switch (field.kind) {
    case 'name':
      return nameIn(input, w.names ?? []) ? ok() : wrong()
    case 'heading-offset': {
      const n = numbers(input.replace(/(\d)\s*([lr])\b/gi, '$1 $2'))[0]
      const side = sideOf(input)
      const hdgOk = n !== undefined && angleDiff(n, w.num!) < 0.5
      if (hdgOk && side === w.side) return ok()
      if (hdgOk && side === 'both') return near(t('feedback.nineLine.offsetBoth', w.side!))
      if (hdgOk)
        return near(
          side
            ? t('feedback.nineLine.offsetWrong', w.side!, side)
            : t('feedback.nineLine.offsetMissing', w.side!),
        )
      return wrong(
        n !== undefined && angleDiff(n, w.num!) <= 10
          ? t('feedback.nineLine.headingExact')
          : undefined,
      )
    }
    case 'nm': {
      const n = numbers(input.replace(/(\d),(\d)/g, '$1.$2'))[0]
      if (n !== undefined && Math.abs(n - w.num!) <= 0.1 + 1e-9) return ok()
      if (n !== undefined && n > 100 && Math.abs(n / 1852 - w.num!) <= 0.2)
        return near(t('feedback.nineLine.distanceInMeters'))
      return wrong()
    }
    case 'elevation': {
      const n = numbers(input.replace(/(\d)[.,](\d{3})(?!\d)/g, '$1$2'))[0]
      if (n === w.num) return ok()
      if (n === undefined || String(n).length !== String(w.num).length) return wrong()
      return wrong(
        t(
          neighborsSwapped(String(n), String(w.num))
            ? 'feedback.nineLine.elevationSwapped'
            : 'feedback.nineLine.elevationWrong',
        ),
      )
    }
    case 'target': {
      const words = normalizeTokens(input)
      const hit = (w.keywords ?? []).some((k) => {
        const kt = normalizeTokens(k)
        return words.some((_, i) => kt.every((x, j) => words[i + j] === x))
      })
      if (!hit) return wrong()
      // Ziffern im Typnamen („BMP-2“, „T-72“) sind keine Anzahl
      const rest = (w.keywords ?? []).reduce(
        (s, k) =>
          s.replace(new RegExp(`${k.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')}[-–]?\\d*`, 'gi'), ' '),
        input,
      )
      const nums = numbers(rest.replace(/\b[a-z]+[-–]\d+\b/gi, ' '))
      if ((w.count ?? 1) > 1 && nums.length > 0 && !nums.includes(w.count!))
        return near(t('feedback.nineLine.countWrong', w.count!))
      return ok()
    }
    case 'mgrs': {
      const got = compactGrid(input)
      if (got === w.grid) return ok()
      const want = w.grid!
      if (got.length === want.length && got.slice(0, 2) === want.slice(0, 2)) {
        const diff = [...got].filter((c, i) => c !== want[i]).length
        if (diff === 1) return near(t('feedback.nineLine.gridDigitWrong'))
        if (neighborsSwapped(got, want)) return near(t('feedback.nineLine.gridSwapped'))
      }
      if (got.slice(2) === want.slice(2)) return near(t('feedback.nineLine.gridSquareWrong'))
      return wrong()
    }
    case 'mark': {
      const m = markOf(input)
      if (m.kind !== w.mark)
        return wrong(
          m.kind
            ? t('feedback.nineLine.markWrong', t(MARK_KEYS[m.kind]), t(MARK_KEYS[w.mark!]))
            : undefined,
        )
      if (w.mark !== 'laser') return ok()
      if (m.code === w.code) return ok()
      return near(
        m.code
          ? t('feedback.nineLine.laserCodeWrong', w.code!, m.code)
          : t('feedback.nineLine.laserCodeMissing'),
      )
    }
    case 'dir-dist': {
      const dirs = parseDirs(input)
      const dir = dirs[0]
      const km = normalizeTokens(input).includes('km')
      // Meter sind ganze Zahlen: „1,700“ (englisch) und „1.700“ (deutsch) sind Tausender wie bei Line 4. Nur mit „km“
      // ist das Komma ein Dezimalkomma („1,7 km“).
      const text = km ? input : input.replace(/(\d)[.,](\d{3})(?!\d)/g, '$1$2')
      const n = [
        ...new Set(
          numbers(text.replace(/(\d),(\d)/g, '$1.$2')).map((x) => (km ? Math.round(x * 1000) : x)),
        ),
      ]
      const distOk = n.includes(w.num!)
      if (dir === w.dir && distOk) {
        // Eine zweite Richtung oder ein zweiter Abstand widerspricht dem ersten – wo stehen die Freunde nun?
        if (dirs.length > 1) return near(t('feedback.nineLine.twoDirections', w.dir!))
        if (n.length > 1) return near(t('feedback.nineLine.twoDistances', w.num!))
        return ok()
      }
      // Die Gegenrichtung ist der gefährlichste Fehler: Die Freunde stünden dort, wo du sie nicht erwartest
      if (
        dir &&
        dir === cardinal(CARDINAL8.indexOf(w.dir as (typeof CARDINAL8)[number]) * 45 + 180)
      )
        return wrong(t('feedback.nineLine.oppositeDirection'))
      if (dir === w.dir || distOk)
        return near(
          dir === w.dir
            ? t('feedback.nineLine.distanceIs', w.num!)
            : t('feedback.nineLine.directionIs', w.dir!),
        )
      return wrong()
    }
    case 'egress': {
      const dir = parseDir(input)
      if (dir === w.dir) return ok()
      return wrong()
    }
    case 'sector': {
      const [a, b] = numbers(input)
      if (a === undefined || b === undefined) return wrong(t('feedback.nineLine.sectorIncomplete'))
      if (angleDiff(a, w.num!) < 0.5 && angleDiff(b, w.num2!) < 0.5) return ok()
      if (angleDiff(a, w.num2!) < 0.5 && angleDiff(b, w.num!) < 0.5)
        return near(t('feedback.nineLine.sectorReversed'))
      return wrong()
    }
    case 'heading': {
      const n = numbers(input)[0]
      return n !== undefined && angleDiff(n, w.num!) < 0.5 ? ok() : wrong()
    }
    case 'time': {
      // „0720Z“, „0720 Zulu“, „07:20Z“: Z ist die übliche Zeitangabe (UTC), keine Ziffer
      const n = numbers(
        input.replace(/(\d)\s*(?:z|zulu)\b/gi, '$1').replace(/(\d)[:.h](\d)/g, '$1$2'),
      )[0]
      return n === w.num ? ok() : wrong()
    }
  }
}

/** Anteil richtiger Zeilen (halb richtig zählt halb). */
export function nineLineScore(checks: readonly FieldCheck[]): number {
  if (checks.length === 0) return 1
  return checks.reduce((s, c) => s + (c.ok ? 1 : c.near ? 0.5 : 0), 0) / checks.length
}

export interface NineLineResult {
  values: string[]
  checks: FieldCheck[]
  score: number
  /** Alle Zeilen richtig (halb richtig zählt nicht). */
  correct: boolean
}

/** Prüft die ganze Mitschrift. */
export function checkNineLine(
  fields: readonly NineLineField[],
  values: readonly string[],
): NineLineResult {
  const checks = fields.map((f, i) => checkNineLineField(f, values[i] ?? ''))
  return {
    values: [...values],
    checks,
    score: nineLineScore(checks),
    correct: checks.every((c) => c.ok),
  }
}

/** Zusätzlich zurückgelesene Teile (getroffene optionale Slots): kein Fehler, kostet aber Zeit auf dem Netz. */
export function extraReadback(
  detail: CallScore | undefined,
  segments: readonly { text: string; optional?: boolean }[],
): string[] {
  if (!detail) return []
  return detail.slots
    .filter((s) => s.status === 'ok' && segments[s.index]?.optional)
    .map((s) => segments[s.index].text)
}
