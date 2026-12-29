/**
 * Einsatzraum-Generator für CAS (Modul E3).
 *
 * Ein 9-Line ist nur glaubwürdig, wenn alle Zeilen aus einer Lage folgen. Deshalb würfelt der Generator eine
 * schematische Lage – Ziel, Freundkräfte mit JTAC, Bedrohung, IP, Gelände, Tageszeit, Waffe – und rechnet daraus
 * alle Funkwerte: Kurs und Distanz vom IP (Line 2/3), Zielhöhe (4), MGRS (6), Markierung (7), Freunde (8),
 * Egress (9), Final Attack Heading, Laser-Target Line, Mindesthöhe, IN- und OFF-Richtung.
 *
 * Koordinaten in Metern in einem fiktiven 100-km-MGRS-Quadrat (x nach Osten, y nach Norden), Kurse in Grad
 * rechtweisend. Gesprochene Kurse (Line 2, Final Attack Heading, Laser-Target Line) sind missweisend: rechtweisend
 * minus Missweisung des Einsatzraums (Ost positiv).
 *
 * Plausibilitätsregeln (geprüft in cas.test.ts):
 * - Heading und Distance passen exakt zur Lage, Line 2 liegt im Final-Attack-Heading-Sektor.
 * - Der Sektor zeigt nie auf die Freunde zu oder von ihnen weg (Anflug etwa parallel zu ihrer Linie).
 * - Offset und Egress führen von den Freunden weg, Egress auch von der Bedrohung.
 * - Bei Laser liegt der Sektor außerhalb von ±20° um die Laser-Target-Line und ihre Gegenrichtung (⚠ Geometrie
 *   vereinfacht: nur die Sicherheitszone, keine optimale Angriffszone).
 * - Bordkanone und Raketen nur mit Flak als Bedrohung: Gegen MANPADS und IR-SAM bleibt der Angriff in mittlerer Höhe
 *   über ihrer Reichweite, mit gelenkten Waffen oder Bomben aus großer Höhe; Tiefanflüge erhöhen das Risiko durch
 *   MANPADS und Flak stark (Korea BEM Vol. 5, 2005, Abs. 5.5.6.3, 5.8.2.2 und 5.8.3; Beispiel mit LGB über
 *   MANPADS-Mindesthöhe: BMS Training Manual 4.38.2, S. 361 f.). Bomben und Lenkwaffen gibt es mit jeder Bedrohung.
 * - Gleicher Seed, gleiche Lage.
 */
import type { CasPools, CasTarget, CasThreat, CasWeapon } from '../content/schema'
import { t } from '../i18n'
import { catalogLabels } from '../i18n/labels'
import type { Rng } from './rng'
import { value, type Value } from './template'
import {
  cardinal,
  cardinalDeg,
  cardinalGerman,
  formatHeading,
  formatMgrs,
  formatTime,
  spellDigits,
  spellLetters,
  spokenAngels,
  spokenHeading,
  spokenMgrs,
  spokenWholeNumber,
} from '../phraseology/spoken'

export const NM = 1852

export interface Pt {
  x: number
  y: number
}

export type Terrain = 'flat' | 'hills' | 'mountains'
export type MarkKind = 'laser' | 'wp' | 'ir' | 'none'

/** Ein Posten der Bewaffnung: Waffe und Stückzahl im Flight; Kanone und Raketen ohne Stückzahl. */
export interface LoadItem {
  weapon: CasWeapon
  count?: number
}

export interface CasOptions {
  control?: 1 | 2 | 3 | 'any'
  terrain?: Terrain | 'any'
  time?: 'day' | 'night' | 'any'
  mark?: MarkKind | 'any'
  dangerClose?: 'yes' | 'no' | 'any'
  aircraft?: string
  gridDigits?: 6 | 8 | 10
}

export interface CasArea {
  terrain: Terrain
  night: boolean
  control: 1 | 2 | 3
  /** Missweisung des Einsatzraums in Grad, Ost positiv. */
  magVar: number
  /** Fiktives Zonenfeld, z. B. "37T" (steht nicht im 9-Line, nur auf dem Kneeboard). */
  zone: string
  /** 100-km-Quadrat, z. B. "NK". */
  square: string
  gridDigits: 6 | 8 | 10
  target: Pt & { elevFt: number; desc: CasTarget; grid: string }
  /** Freundkräfte, bei ihnen steht der JTAC. brgTrue = Richtung vom Ziel zu den Freunden. */
  friend: Pt & { brgTrue: number; distM: number; dir: string; grid: string }
  threat: Pt & { brgTrue: number; distKm: number; dir: string; type: CasThreat }
  ip: Pt & { name: string; distNm: number }
  /** Kurs vom IP zum Ziel, rechtweisend bzw. missweisend (Line 2). */
  hdgTrue: number
  hdgMag: number
  offset: 'left' | 'right'
  /** Final-Attack-Heading-Sektor, missweisend, im Uhrzeigersinn von `fromMag` bis `toMag`. */
  fah: { centerMag: number; fromMag: number; toMag: number }
  egress: Pt & { brgTrue: number; dir: string; to: string }
  mark: MarkKind
  laserCode: string
  /** Laser-Target-Line: Kurs vom JTAC zum Ziel, missweisend. */
  ltlMag: number
  weapon: CasWeapon
  /** Bewaffnung des Flights beim Check-in; die gewürfelte Waffe gehört immer dazu. */
  load: LoadItem[]
  attack: 'BOT' | 'BOC'
  dangerClose: boolean
  dangerCloseM: number
  /** Mindesthöhe aus der Bedrohung in Tausend Fuß (angels). */
  minAlt: number
  /** Höhe beim Check-in und im Keyhole, 1–3 über der Mindesthöhe (angels). */
  holdAlt: number
  /** Lokalzeit in Minuten seit Mitternacht. */
  now: number
  tot: number
  /** Richtung, aus der du anfliegst („IN from the west“), und Richtung beim Abflug („OFF north“). */
  inDir: string
  offDir: string
  keyhole: { letter: 'Alfa' | 'Bravo' | 'Charlie' | 'Delta'; distNm: number }
  /** Line 6 mit genau einem Zahlendreher (für Readback-Übungen). */
  gridWrong: string
  /** Initialen des Bodenkommandeurs (bei Danger Close), z. B. "AK". */
  initials: string
}

// ---------------------------------------------------------------------------
// Geometrie
// ---------------------------------------------------------------------------

export const norm360 = (deg: number) => ((deg % 360) + 360) % 360

/** Kurs als 1–360 (0 wird 360), wie im Funk. */
export const heading360 = (deg: number) => norm360(Math.round(deg)) || 360

export function angleDiff(a: number, b: number): number {
  const d = Math.abs(norm360(a) - norm360(b))
  return d > 180 ? 360 - d : d
}

export function pointAt(p: Pt, brgDeg: number, distM: number): Pt {
  const r = (brgDeg * Math.PI) / 180
  return { x: p.x + distM * Math.sin(r), y: p.y + distM * Math.cos(r) }
}

export function bearing(from: Pt, to: Pt): number {
  return norm360((Math.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI)
}

export function distance(a: Pt, b: Pt): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

/** Liegt der Kurs im Sektor von `from` bis `to` (im Uhrzeigersinn)? */
export function inSector(hdg: number, from: number, to: number): boolean {
  const width = norm360(to - from)
  return norm360(hdg - from) <= width + 1e-9
}

/** Kurse eines Sektors in 1°-Schritten (für Prüfungen). */
export function sectorHeadings(from: number, to: number): number[] {
  const width = norm360(to - from)
  return Array.from({ length: Math.round(width) + 1 }, (_, i) => norm360(from + i))
}

// ---------------------------------------------------------------------------
// Würfeln
// ---------------------------------------------------------------------------

function roll(rng: Rng, min: number, max: number, step: number): number {
  const n = Math.max(0, Math.floor((max - min) / step + 1e-9))
  const v = min + rng.int(0, n) * step
  const dec = String(step).includes('.') ? String(step).split('.')[1].length : 0
  return Number(v.toFixed(dec))
}

/** Gültiger Laser-Code: erste Ziffer 1, zweite 1–7, dritte und vierte 1–8 (1111–1788). */
export function rollLaserCode(rng: Rng): string {
  return `1${rng.int(1, 7)}${rng.int(1, 8)}${rng.int(1, 8)}`
}

export function isValidLaserCode(code: string): boolean {
  return /^1[1-7][1-8][1-8]$/.test(code)
}

const SQUARE_COLS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const SQUARE_ROWS = 'ABCDEFGHJKLMNPQRSTUV'
const ZONE_BANDS = 'CDEFGHJKLMNPQRSTUVWX'

export function rollSquare(rng: Rng): string {
  return rng.pick([...SQUARE_COLS]) + rng.pick([...SQUARE_ROWS])
}

/** Ziffern einer MGRS-Koordinate im Quadrat (x, y in Metern 0–99.999), z. B. 8 Stellen = 10 m genau. */
export function gridDigitsOf(p: Pt, digits: 6 | 8 | 10): string {
  const half = digits / 2
  const unit = 10 ** (5 - half)
  const part = (v: number) =>
    String(Math.floor(Math.min(99_999, Math.max(0, v)) / unit)).padStart(half, '0')
  return part(p.x) + part(p.y)
}

/** Genau ein Fehler in einer Ziffernfolge: zwei Nachbarziffern vertauscht oder eine Ziffer um eins daneben. */
export function mutateDigits(digits: string, rng: Rng): string {
  const half = digits.length / 2
  for (let attempt = 0; attempt < 20; attempt++) {
    const chars = [...digits]
    const i = rng.int(0, chars.length - 1)
    const j = i + 1
    if (
      rng.chance(0.5) &&
      j < chars.length &&
      Math.floor(i / half) === Math.floor(j / half) &&
      chars[i] !== chars[j]
    ) {
      ;[chars[i], chars[j]] = [chars[j], chars[i]]
    } else {
      chars[i] = String((Number(chars[i]) + (rng.chance(0.5) ? 1 : 9)) % 10)
    }
    const out = chars.join('')
    if (out !== digits) return out
  }
  return digits.slice(0, -1) + String((Number(digits.at(-1)) + 1) % 10)
}

// ---------------------------------------------------------------------------
// Bewaffnung und Restmunition
// ---------------------------------------------------------------------------

/**
 * Bewaffnung eines 2-ship, je Flugzeugmuster: Waffen-ID aus pools/cas.yaml und Stückzahl im ganzen Flight (0 = Kanone
 * oder Raketen, ohne Zahl genannt). Beispiel-Ladungen ⚠, keine Vorschrift – die ersten beiden standen vorher fest in den
 * CAS-Szenarien. Muster ohne Eintrag bekommen eine Ladung aus der gewürfelten Waffe (siehe `pickLoad`). Die Flight-Größe
 * kennt der Einsatzraum nicht: Szenarien mit `{cas.load}` fliegen deshalb fest als 2-ship, nicht mit `{flightSize}`.
 */
const FLIGHT_LOADS: Record<string, readonly (readonly [string, number])[][]> = {
  a10: [
    [
      ['gbu12', 4],
      ['agm65', 2],
      ['gau8', 0],
    ],
    [
      ['gbu38', 2],
      ['gbu12', 2],
      ['hydra', 0],
      ['gau8', 0],
    ],
    [
      ['mk82', 4],
      ['agm65', 2],
      ['gau8', 0],
    ],
  ],
}

const COUNT_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4 }

/** Kanone und Raketen werden ohne Stückzahl geführt – ein Anflug verbraucht sie nicht ganz. */
const uncounted = (w: CasWeapon) => w.class === 'gun' || w.class === 'rocket'

/** Stück je Angriff, aus der Wirkung im Game Plan („two Mk-82“ → 2); Kanone und Raketen 0. */
export function perAttack(w: CasWeapon): number {
  if (uncounted(w)) return 0
  return COUNT_WORDS[w.effect.split(' ')[0].toLowerCase()] ?? 1
}

/** Name eines Postens: Kanone und Raketen wie im Pool („30 mm“), sonst aus der Wirkung („one Maverick“ → „Maverick“). */
function loadLabel(w: CasWeapon): { text: string; spoken: string } {
  if (uncounted(w)) return { text: w.name, spoken: w.spoken ?? w.name }
  const first = w.effect.split(' ')[0].toLowerCase()
  const noun = first in COUNT_WORDS ? w.effect.slice(first.length + 1) : w.name
  return { text: noun, spoken: noun }
}

/**
 * Bewaffnung des Flights zur gewürfelten Waffe. Eigener Teil-Würfel: Die übrige Lage bleibt bei gleichem Seed gleich.
 * Ohne Eintrag in FLIGHT_LOADS: die Waffe für zwei Angriffe je Flugzeug des 2-ship, dazu die Kanone des Musters.
 */
export function pickLoad(
  rng: Rng,
  weapon: CasWeapon,
  aircraft: string,
  pools: CasPools,
): LoadItem[] {
  const byId = new Map(pools.weapons.map((w) => [w.id, w]))
  const fitting = (FLIGHT_LOADS[aircraft] ?? []).filter((l) => l.some(([id]) => id === weapon.id))
  if (fitting.length) {
    return rng.pick(fitting).map(([id, count]) => {
      const w = byId.get(id)
      if (!w) throw new Error(`FLIGHT_LOADS: Waffe "${id}" fehlt in pools/cas.yaml`)
      return count > 0 ? { weapon: w, count } : { weapon: w }
    })
  }
  const own: LoadItem[] = [
    uncounted(weapon) ? { weapon } : { weapon, count: perAttack(weapon) * 4 },
  ]
  const gun = pools.weapons.find((w) => w.class === 'gun' && w.aircraft.includes(aircraft))
  return gun && gun.id !== weapon.id ? [...own, { weapon: gun }] : own
}

/** Was nach `attacks` Angriffen mit `weapon` übrig ist (aufgebrauchte Posten fallen weg). */
export function remainingLoad(
  load: readonly LoadItem[],
  weapon: CasWeapon,
  attacks: number,
): LoadItem[] {
  return load.flatMap((item) => {
    if (item.count === undefined || item.weapon.id !== weapon.id) return [item]
    const left = item.count - attacks * perAttack(weapon)
    return left > 0 ? [{ ...item, count: left }] : []
  })
}

/** Bewaffnung als Text („4 GBU-12, 2 Maverick, 30 mm“) und gesprochen („four GBU-12, two Maverick, thirty millimeter“). */
export function loadValue(load: readonly LoadItem[]): Value {
  const parts = load.map((item) => {
    const l = loadLabel(item.weapon)
    return item.count === undefined
      ? l
      : { text: `${item.count} ${l.text}`, spoken: `${spokenWholeNumber(item.count)} ${l.spoken}` }
  })
  return value(parts.map((p) => p.text).join(', '), parts.map((p) => p.spoken).join(', '))
}

const ELEVATION: Record<Terrain, [number, number]> = {
  flat: [0, 800],
  hills: [600, 3000],
  mountains: [2500, 7500],
}
const KEYHOLE = [
  { letter: 'Alfa', deg: 0 },
  { letter: 'Bravo', deg: 90 },
  { letter: 'Charlie', deg: 180 },
  { letter: 'Delta', deg: 270 },
] as const

export function buildCasArea(rng: Rng, opts: CasOptions, pools: CasPools): CasArea {
  const terrain: Terrain =
    !opts.terrain || opts.terrain === 'any'
      ? rng.pick(['flat', 'hills', 'mountains'] as const)
      : opts.terrain
  const night = !opts.time || opts.time === 'any' ? rng.chance(0.3) : opts.time === 'night'
  const control =
    !opts.control || opts.control === 'any' ? (rng.int(1, 3) as 1 | 2 | 3) : opts.control
  const magVar = rng.int(-4, 12)
  const zone = `${rng.int(10, 59)}${rng.pick([...ZONE_BANDS])}`
  const square = rollSquare(rng)
  const gridDigits = opts.gridDigits ?? 8
  const dcMode = opts.dangerClose ?? 'no'

  // Ziel
  const T: Pt = { x: rng.int(15_000, 85_000), y: rng.int(15_000, 85_000) }
  const elevFt = roll(rng, ...ELEVATION[terrain], 5)
  const desc = rng.pick(pools.targets)

  // Waffe: passend zum Flugzeug; Danger Close nur mit Waffen, deren Schwelle Platz für Abstände ab 200 m lässt
  const forAircraft = pools.weapons.filter((w) => w.aircraft.includes(opts.aircraft ?? 'a10'))
  let weapons = forAircraft.length ? forAircraft : pools.weapons
  if (dcMode === 'yes') {
    const wide = weapons.filter((w) => pools.dangerClose[w.class] >= 400)
    if (wide.length) weapons = wide
  }
  const weapon = rng.pick(weapons)
  const threshold = pools.dangerClose[weapon.class]
  const load = pickLoad(rng.fork('load'), weapon, opts.aircraft ?? 'a10', pools)

  // Freundkräfte mit JTAC: Richtung frei, Abstand in 100-m-Schritten
  const [dMin, dMax] =
    dcMode === 'yes'
      ? [Math.min(200, threshold - 100), threshold - 100]
      : dcMode === 'no'
        ? [Math.max(600, threshold + 100), 3000]
        : [300, 3000]
  const friendDist = roll(rng, dMin, Math.max(dMin, dMax), 100)
  const friendBrg = rng.int(0, 359)
  const F = pointAt(T, friendBrg, friendDist)

  // Bedrohung auf der Feindseite
  const threatBrg = norm360(friendBrg + 180 + rng.int(-60, 60))
  const threatKm = rng.int(2, 6)
  const TH = pointAt(T, threatBrg, threatKm * 1000)
  // Mit Bordkanone oder Raketen nur Flak – „remain at or above“ über MANPADS-Reichweite passt nicht zum Tiefanflug
  const lowPass = weapon.class === 'gun' || weapon.class === 'rocket'
  const aaa = pools.threats.filter((t) => t.kind === 'aaa')
  const threatType = rng.pick(lowPass && aaa.length ? aaa : pools.threats)

  // Angriffsachse quer zur Linie Ziel–Freunde; der IP liegt auf der Seite, die weiter von der Bedrohung weg ist
  const axes = [norm360(friendBrg + 90), norm360(friendBrg - 90)]
  const away = axes.map((a) => angleDiff(a + 180, threatBrg))
  const axis =
    Math.abs(away[0] - away[1]) < 10 ? rng.pick(axes) : away[0] > away[1] ? axes[0] : axes[1]
  const hdgTrue = norm360(axis + rng.int(-12, 12))
  const ipDist = roll(rng, 5, 15, 0.1)
  const ipName = rng.pick(pools.ips)
  const IP = pointAt(T, hdgTrue + 180, ipDist * NM)
  const hdgMag = heading360(bearing(IP, T) - magVar)

  // Final Attack Heading: 60° breiter Sektor um die Achse, auf 10° gerundet (missweisend)
  const centerMag = heading360(Math.round((axis - magVar) / 10) * 10)
  const fah = { centerMag, fromMag: heading360(centerMag - 30), toMag: heading360(centerMag + 30) }

  // Offset: zur Seite weg von den Freunden
  const h = { x: Math.sin((hdgTrue * Math.PI) / 180), y: Math.cos((hdgTrue * Math.PI) / 180) }
  const cross = h.x * (F.y - T.y) - h.y * (F.x - T.x)
  const offset: 'left' | 'right' = cross < 0 ? 'left' : 'right'

  // Egress: Himmelsrichtung, die am weitesten von Freunden und Bedrohung wegführt
  const dirs = Array.from({ length: 8 }, (_, i) => i * 45)
  const score = (d: number) => Math.min(angleDiff(d, friendBrg), angleDiff(d, threatBrg))
  const best = Math.max(...dirs.map(score))
  const egressBrg = rng.pick(dirs.filter((d) => score(d) >= Math.min(best, 80)))
  const egressTo = rng.pick(pools.ips.filter((n) => n !== ipName))
  const EG = pointAt(T, egressBrg, rng.int(6, 10) * NM)

  // Markierung: bei Tag Laser, Willie Pete oder keine; bei Nacht Laser, IR-Pointer (sparkle) oder keine
  const mark: MarkKind =
    opts.mark && opts.mark !== 'any'
      ? opts.mark
      : night
        ? rng.pick([
            'laser',
            'laser',
            'laser',
            'laser',
            'laser',
            'ir',
            'ir',
            'ir',
            'none',
            'none',
          ] as const)
        : rng.pick([
            'laser',
            'laser',
            'laser',
            'laser',
            'wp',
            'wp',
            'wp',
            'none',
            'none',
            'none',
          ] as const)
  const laserCode = rollLaserCode(rng)
  const ltlMag = heading360(bearing(F, T) - magVar)

  // BOT oder BOC: Entscheidung des JTAC, z. B. BOC gegen Infanterie wegen der Splitterwirkung (JTG)
  const boc =
    (desc.kind === 'infantry' && weapon.class === 'bomb' && rng.chance(0.7)) ||
    (weapon.guidance === 'gps' && rng.chance(0.5))

  // Zeit: Tag 07–17 Uhr, Nacht 20–04 Uhr; TOT 5–15 Minuten später
  const now = night ? roll(rng, 20 * 60, 28 * 60, 5) % 1440 : roll(rng, 7 * 60, 17 * 60, 5)
  const tot = (now + roll(rng, 5, 15, 5)) % 1440

  // Keyhole: der Haltepunkt, der am weitesten von der Bedrohung weg liegt
  const kh = [...KEYHOLE].sort(
    (a, b) => angleDiff(b.deg, threatBrg) - angleDiff(a.deg, threatBrg),
  )[0]
  const targetGrid = gridDigitsOf(T, gridDigits)
  const letters = 'ABCDEFGHJKLMNPRSTW'

  return {
    terrain,
    night,
    control,
    magVar,
    zone,
    square,
    gridDigits,
    target: { ...T, elevFt, desc, grid: targetGrid },
    friend: {
      ...F,
      brgTrue: friendBrg,
      distM: friendDist,
      dir: cardinal(friendBrg),
      grid: gridDigitsOf(F, gridDigits),
    },
    threat: {
      ...TH,
      brgTrue: threatBrg,
      distKm: threatKm,
      dir: cardinal(threatBrg),
      type: threatType,
    },
    ip: { ...IP, name: ipName, distNm: ipDist },
    hdgTrue,
    hdgMag,
    offset,
    fah,
    egress: { ...EG, brgTrue: egressBrg, dir: cardinal(egressBrg), to: egressTo },
    mark,
    laserCode,
    ltlMag,
    weapon,
    load,
    attack: boc ? 'BOC' : 'BOT',
    dangerClose: friendDist < threshold,
    dangerCloseM: threshold,
    minAlt: Math.ceil((elevFt + threatType.agl) / 1000),
    now,
    tot,
    // aus dem missweisenden Kurs (Line 2), den der Pilot kennt – nicht aus dem rechtweisenden
    inDir: cardinal(hdgMag + 180),
    offDir: cardinal(egressBrg),
    keyhole: { letter: kh.letter, distNm: rng.int(6, 15) },
    gridWrong: mutateDigits(targetGrid, rng),
    initials: rng.pick([...letters]) + rng.pick([...letters]),
    holdAlt: Math.ceil((elevFt + threatType.agl) / 1000) + rng.int(1, 3),
  }
}

// ---------------------------------------------------------------------------
// Werte für Platzhalter ({cas.hdg}, {cas.grid|spoken} …)
// ---------------------------------------------------------------------------

const yes = (on: boolean) => (on ? value('yes') : value(''))
const num = (v: Value, n: number): Value => ({ ...v, num: n })
const timeValue = (m: number) => {
  const t = formatTime(Math.floor(m / 60), m % 60)
  return num(value(t, spellDigits(t)), m)
}
const headingValue = (h: number) => num(value(formatHeading(h), spokenHeading(h)), h)

/** Himmelsrichtung mit den deutschen Feldern `de` („Norden“) und `lich` („nördlich“) und der Gegenrichtung `opposite`. */
function dirValue(dir: string, opposite = true): Value {
  const deg = cardinalDeg(dir) ?? 0
  const g = cardinalGerman(deg)
  const fields: Record<string, Value> = { de: value(g.de), lich: value(g.lich) }
  if (opposite) fields.opposite = dirValue(cardinal(deg + 180), false)
  return value(dir, dir, fields)
}

const MARK_TEXT: Record<MarkKind, (code: string) => Value> = {
  laser: (code) => value(`laser ${code}`, `laser ${spellDigits(code)}`),
  wp: () => value('Willie Pete'),
  ir: () => value('sparkle'),
  none: () => value('none'),
}
const TERRAIN_LABEL = catalogLabels<Terrain>({
  flat: 'feedback.scene.terrainFlat',
  hills: 'feedback.scene.terrainHills',
  mountains: 'feedback.scene.terrainMountains',
})

/** Der Einsatzraum als Platzhalter-Wert. Felder siehe content/README.md, Abschnitt „Einsatzraum“. */
export function casAreaValue(a: CasArea): Value {
  const grid = (digits: string) =>
    value(formatMgrs(a.square, digits), spokenMgrs(a.square, digits), {
      square: value(a.square, spellLetters(a.square)),
      digits: value(digits, spellDigits(digits)),
    })
  const meters = (m: number) => num(value(String(m), spokenWholeNumber(m)), m)
  const tgtFromFriendDir = cardinal(bearing(a.friend, a.target))
  const tgt = a.target.desc
  const w = a.weapon
  const fields: Record<string, Value> = {
    // 9-Line
    ip: value(a.ip.name),
    hdg: headingValue(a.hdgMag),
    offset: value(a.offset),
    dist: num(value(a.ip.distNm.toFixed(1), spellDigits(a.ip.distNm.toFixed(1))), a.ip.distNm),
    elev: num(
      value(String(a.target.elevFt), spellDigits(String(a.target.elevFt))),
      a.target.elevFt,
    ),
    target: value(tgt.text, tgt.spoken ?? tgt.text, {
      count: num(value(String(tgt.count), spokenWholeNumber(tgt.count)), tgt.count),
      keyword: value(tgt.keyword),
      bda: value(tgt.bda),
    }),
    grid: grid(a.target.grid),
    gridWrong: grid(a.gridWrong),
    zone: value(a.zone, a.zone),
    mark: value(MARK_TEXT[a.mark](a.laserCode).text, MARK_TEXT[a.mark](a.laserCode).spoken, {
      kind: value(a.mark),
    }),
    code: num(value(a.laserCode, spellDigits(a.laserCode)), Number(a.laserCode)),
    friend: value(
      `${a.friend.dir} ${a.friend.distM}`,
      `${a.friend.dir} ${spokenWholeNumber(a.friend.distM)}`,
      {
        dir: dirValue(a.friend.dir),
        dist: meters(a.friend.distM),
        grid: grid(a.friend.grid),
      },
    ),
    egress: value(`${a.egress.dir} to ${a.egress.to}`, `${a.egress.dir} to ${a.egress.to}`, {
      dir: dirValue(a.egress.dir),
      to: value(a.egress.to),
    }),
    // Remarks und Restriktionen
    fah: value(
      `${formatHeading(a.fah.fromMag)}-${formatHeading(a.fah.toMag)}`,
      `${spokenHeading(a.fah.fromMag)} to ${spokenHeading(a.fah.toMag)}`,
      {
        from: headingValue(a.fah.fromMag),
        to: headingValue(a.fah.toMag),
      },
    ),
    ltl: headingValue(a.ltlMag),
    threat: value(a.threat.type.name, a.threat.type.spoken ?? a.threat.type.name, {
      dir: dirValue(a.threat.dir),
      dist: num(
        value(String(a.threat.distKm), spokenWholeNumber(a.threat.distKm)),
        a.threat.distKm,
      ),
    }),
    minAlt: num(value(String(a.minAlt), spokenAngels(a.minAlt)), a.minAlt),
    hold: num(value(String(a.holdAlt), spokenAngels(a.holdAlt)), a.holdAlt),
    tot: timeValue(a.tot),
    now: timeValue(a.now),
    initials: value(a.initials, spellLetters(a.initials)),
    // Game Plan
    ctrl: num(value(String(a.control), spokenWholeNumber(a.control)), a.control),
    attack: value(a.attack === 'BOT' ? 'bomb on target' : 'bomb on coordinate', undefined, {
      short: value(a.attack),
    }),
    weapon: value(w.name, w.spoken ?? w.name, { effect: value(w.effect), call: value(w.call) }),
    // Bewaffnung des Flights; Restmunition nach einem Angriff (nur du) bzw. zweien (du und Two) mit der Waffe
    load: {
      ...loadValue(a.load),
      fields: {
        after1: loadValue(remainingLoad(a.load, w, 1)),
        after2: loadValue(remainingLoad(a.load, w, 2)),
      },
    },
    // Angriff
    inDir: dirValue(a.inDir),
    offDir: dirValue(a.offDir),
    keyhole: value(
      `${a.keyhole.letter} ${a.keyhole.distNm}`,
      `${a.keyhole.letter} ${spellDigits(String(a.keyhole.distNm))}`,
      {
        letter: value(a.keyhole.letter),
        dist: num(
          value(String(a.keyhole.distNm), spellDigits(String(a.keyhole.distNm))),
          a.keyhole.distNm,
        ),
      },
    ),
    // 5-Line: Ziel von den Freunden aus
    fromFriend: value(
      `${tgtFromFriendDir} ${a.friend.distM}`,
      `${tgtFromFriendDir} ${spokenWholeNumber(a.friend.distM)}`,
      {
        dir: dirValue(tgtFromFriendDir),
        dist: meters(a.friend.distM),
      },
    ),
    // Lage in Worten (für Situationstexte)
    terrain: value(TERRAIN_LABEL[a.terrain]),
    daytime: value(t(a.night ? 'feedback.scene.night' : 'feedback.scene.day')),
    magVar: value(`${Math.abs(a.magVar)}° ${a.magVar < 0 ? 'W' : 'E'}`),
    // Schalter für `when:` – „yes“ oder leer
    laser: yes(a.mark === 'laser'),
    wp: yes(a.mark === 'wp'),
    ir: yes(a.mark === 'ir'),
    nomark: yes(a.mark === 'none'),
    dc: yes(a.dangerClose),
    night: yes(a.night),
    day: yes(!a.night),
    type1: yes(a.control === 1),
    type2: yes(a.control === 2),
    type3: yes(a.control === 3),
    bot: yes(a.attack === 'BOT'),
    /** Bomben: nur dann nennt der Game Plan BOT oder BOC. */
    bomb: yes(a.weapon.class === 'bomb'),
    boc: yes(a.attack === 'BOC'),
  }
  return { ...value(t('feedback.scene.casArea'), 'area', fields), data: a }
}
