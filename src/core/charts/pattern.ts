/**
 * Platzrunden-Schema (PatternSketch): Abschnitte der Platzrunde, ihre Lage zur aktiven Piste und ihre Namen.
 *
 * - Zivile Rechteckrunde (`rect`): upwind, crosswind, downwind, base, final; Einflug unter 45° in die Mitte des
 *   Gegenanflugs (`entry`) und der Anflug von außen (`inbound`). Standard ist die Linksrunde, die Rechtsrunde ist
 *   gespiegelt.
 * - Militärische Runde (`overhead`): initial, break, downwind, base (durchgehende Kurve), final; dazu `closed`.
 * - Bodenpositionen in beiden: parking, taxi, holdshort, runway, landed, clear.
 *
 * Texte: Erklärungen, Beispiel-Ansagen und Rundenhöhen sind Inhalt (content/sketches/pattern.yaml, im Index unter
 * `sketches.pattern`); Erklärung und Beispiel gibt es je Stelle zweimal: ohne Tower (`none`, Selbstansagen auf der
 * Platzfrequenz, Standard) und mit Tower (`tower`). Hier stehen nur die Namen der Stellen (Katalog, Bereich `sketch`)
 * und die englischen Beschriftungen der Zeichnung.
 *
 * Geometrie: zuerst in einem pistenbezogenen System (u = Startrichtung, s = quer zur Piste, positiv zur Runde
 * hin), dann nach dem Kurs der aktiven Piste gedreht (Norden oben) und in die viewBox eingepasst. Schematisch,
 * nicht maßstäblich.
 *
 * Weitere Bahnen: parallele seitlich versetzt (liegt eine auf der Seite des Vorfelds, rückt das Vorfeld nach außen),
 * kreuzende so gelegt, dass der Parallelrollweg sie kreuzt (mit Haltelinien beiderseits) und Rollwege, Vorfeld und
 * Beschriftungen sonst frei bleiben; dafür rücken bei Bedarf Vorfeld-Anbindung und rollendes Flugzeug zur Seite. Für
 * die Plätze aus den Inhalten steht das Ergebnis dieser Suche vorab gerechnet in PATTERN_PLACES.
 * Haltelinien an jeder Kreuzung und Einmündung von Rollweg und Piste (hold-bars.ts).
 */
import {
  distanceToRunway,
  holdBars,
  missingHoldBars,
  segmentDistanceToRunway,
  segmentGap,
  type HoldBar,
  type HoldRunway,
} from './hold-bars'
import { NOT_FOR_NAVIGATION } from './chart'
import type { PatternRadio, PatternTexts } from '../content/schema'
import { t } from '../i18n'

// ---------------------------------------------------------------------------
// Positionen und Varianten
// ---------------------------------------------------------------------------

export const PATTERN_POSITIONS = [
  'parking',
  'taxi',
  'holdshort',
  'runway',
  'upwind',
  'crosswind',
  'downwind',
  'base',
  'final',
  'landed',
  'clear',
  'entry',
  'inbound',
  'initial',
  'break',
  'closed',
] as const
export type PatternPos = (typeof PATTERN_POSITIONS)[number]
export type PatternSide = 'left' | 'right'
export type PatternVariant = 'rect' | 'overhead'

export const PATTERN_VARIANTS: readonly PatternVariant[] = ['rect', 'overhead']

export function isPatternPos(x: unknown): x is PatternPos {
  return typeof x === 'string' && (PATTERN_POSITIONS as readonly string[]).includes(x)
}

/** Positionen am Boden (in beiden Varianten). */
export const GROUND_POSITIONS = [
  'parking',
  'taxi',
  'holdshort',
  'runway',
  'landed',
  'clear',
] as const satisfies readonly PatternPos[]

/**
 * Welche Positionen eine Variante zeigt – in dieser Reihenfolge (Ablauf eines Flugs) erreicht man sie auch mit
 * der Tab-Taste.
 */
export const VARIANT_POSITIONS: Record<PatternVariant, readonly PatternPos[]> = {
  rect: [
    'parking',
    'taxi',
    'holdshort',
    'runway',
    'upwind',
    'crosswind',
    'downwind',
    'base',
    'final',
    'landed',
    'clear',
    'inbound',
    'entry',
  ],
  overhead: [
    'parking',
    'taxi',
    'holdshort',
    'runway',
    'initial',
    'break',
    'downwind',
    'base',
    'final',
    'landed',
    'clear',
    'closed',
  ],
}

// ---------------------------------------------------------------------------
// Texte: Namen und Beschriftungen hier, Erklärungen, Beispiel-Ansagen und Höhen in content/sketches/pattern.yaml
// ---------------------------------------------------------------------------

/** Funk am Platz: ohne Tower (Selbstansagen auf der Platzfrequenz, Modul 1) oder mit Tower (Modul 2). */
export type PatternAtc = 'none' | 'tower'
export const PATTERN_ATC: readonly PatternAtc[] = ['none', 'tower']

export type { PatternRadio, PatternTexts }

/** Name und Lage einer Stelle – für Kärtchen, Lösungstexte und Bildschirmleser. */
export interface PatternName {
  /** Deutscher Fachbegriff (ICAO). */
  de: string
  /** Englischer Begriff, wie er im Funk fällt. */
  en: string
  /**
   * Neutrale Lagebeschreibung ohne Fachbegriff. Bildschirmleser bekommen sie statt des Namens, wenn die
   * Beschriftung ausgeblendet ist (Übung „Tippe auf …“).
   */
  where: string
}

/**
 * Englischer Begriff je Stelle und Beschriftung im Schema (Großbuchstaben wie auf einer echten Karte; ohne label der
 * Begriff in Großbuchstaben). Die Beschriftungen gehen ins Einpassen der Zeichnung ein und stehen deshalb hier.
 */
const PATTERN_TERMS: Record<PatternPos, { en: string; label?: string }> = {
  parking: { en: 'parking', label: 'APRON' },
  taxi: { en: 'taxi' },
  holdshort: { en: 'holding short' },
  runway: { en: 'lined up' },
  upwind: { en: 'upwind' },
  crosswind: { en: 'crosswind' },
  downwind: { en: 'downwind' },
  base: { en: 'base' },
  final: { en: 'final' },
  landed: { en: 'rollout' },
  clear: { en: 'clear of the runway' },
  entry: { en: '45° entry', label: 'ENTRY 45°' },
  inbound: { en: 'inbound' },
  initial: { en: 'initial' },
  break: { en: 'break' },
  closed: { en: 'closed' },
}

/** Name und Lage einer Stelle in einer Variante (in der Overhead-Runde ist der Queranflug ein Halbkreis). */
export function patternText(pos: PatternPos, variant: PatternVariant = 'rect'): PatternName {
  return {
    de: t(`sketch.pattern.name.${pos}`),
    en: PATTERN_TERMS[pos].en,
    where:
      variant === 'overhead' && pos === 'base'
        ? t('sketch.pattern.where.baseOverhead')
        : t(`sketch.pattern.where.${pos}`),
  }
}

/**
 * Platzhalter in den Beispiel-Ansagen. Die Werte kommen aus den Props (vars), sonst aus patternVars():
 * {af} Platzname, {callsign} eigenes Rufzeichen, {runway} aktives Pistenende, {side} left/right,
 * {apronSide} Seite des Vorfelds in Landerichtung (zum Abrollen), {from} Himmelsrichtung, aus der der Anflug
 * kommt, {alt} Höhe beim Anflug (über dem Meer), {atis} ATIS-Kennung.
 */
export const PATTERN_PLACEHOLDERS = [
  'af',
  'callsign',
  'runway',
  'side',
  'apronSide',
  'from',
  'alt',
  'atis',
] as const

/**
 * Zeile unter dem Schema: Art der Runde, Piste und Hinweis „schematisch“ – englisch wie auf einer echten Karte
 * („LEFT TRAFFIC · RWY 25 · SCHEMATIC · NOT FOR NAVIGATION“). Die Erklärzeilen (Rundenhöhe, Kärtchen) bleiben
 * deutsch.
 */
export function patternCaption(variant: PatternVariant, side: PatternSide, runway: string): string {
  const dir = side === 'left' ? 'LEFT' : 'RIGHT'
  const kind = variant === 'overhead' ? `OVERHEAD, ${dir} BREAK` : `${dir} TRAFFIC`
  return `${kind} · RWY ${runway} · ${NOT_FOR_NAVIGATION}`
}

/**
 * Erklärung und Beispiel einer Stelle je nach Funk am Platz (ohne oder mit Tower) aus content/sketches/pattern.yaml;
 * in der Overhead-Runde gilt deren Abweichung, wo es eine gibt.
 */
export function patternRadio(
  texts: PatternTexts,
  pos: PatternPos,
  variant: PatternVariant = 'rect',
  atc: PatternAtc = 'none',
): PatternRadio {
  const overhead = variant === 'overhead' ? texts.overhead[pos]?.[atc] : undefined
  return overhead ?? texts.positions[pos][atc]
}

/** Nennt das Kärtchen an dieser Stelle die Höhe der Runde? */
export function patternShowsAltitude(texts: PatternTexts, pos: PatternPos): boolean {
  return texts.positions[pos].alt === true
}

/** Beschriftung im Schema (englisch). */
export function patternLabel(pos: PatternPos): string {
  const term = PATTERN_TERMS[pos]
  return term.label ?? term.en.toUpperCase()
}

/** Werte für die Platzhalter: Text oder ein aufgelöster Wert mit Textform. */
export type PatternVars = Record<string, string | { text: string } | undefined>

/** Setzt {name}-Platzhalter ein. Unbekannte bleiben sichtbar stehen (fällt beim Testen auf). */
export function fillPatternCall(text: string, vars: PatternVars): string {
  return text.replace(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g, (whole, key: string) => {
    const v = vars[key]
    return v === undefined ? whole : typeof v === 'string' ? v : v.text
  })
}

const COMPASS = [
  'north',
  'northeast',
  'east',
  'southeast',
  'south',
  'southwest',
  'west',
  'northwest',
]

/** Peilung (Grad) als Himmelsrichtung, wie sie im Funk fällt („ten miles southwest“). */
export function compass8(bearing: number): string {
  return COMPASS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8]
}

/**
 * Platzhalterwerte, die sich aus Flugplatz und Schema ergeben; Rufzeichen und ATIS als Beispielwerte. Die Höhe beim
 * Anflug ({alt}) liegt etwa 2.500 ft über dem Platz, auf volle 500 ft aufgerundet.
 */
export function patternVars(
  airfieldName: string,
  layout: Pick<PatternLayout, 'activeEnd' | 'side' | 'approachFrom'>,
  elevationFt = 0,
): Record<(typeof PATTERN_PLACEHOLDERS)[number], string> {
  return {
    af: airfieldName,
    callsign: 'Viper 1-1',
    runway: layout.activeEnd,
    side: layout.side,
    apronSide: layout.side === 'left' ? 'right' : 'left',
    from: compass8(layout.approachFrom),
    alt: (Math.ceil((elevationFt + 2500) / 500) * 500).toLocaleString('en-US'),
    atis: 'Alfa',
  }
}

// ---------------------------------------------------------------------------
// Pisten
// ---------------------------------------------------------------------------

/** Kurs eines Pistenendes in Grad ("31" → 310, "36" → 0). */
export function runwayHeading(end: string): number {
  return (Number(end.replace(/[LRC]/, '')) * 10) % 360
}

/** Aktives Pistenende: passt runway zu keinem Paar, gilt das erste Ende des ersten Paars. */
export function activeRunway(pairs: readonly string[], runway?: string) {
  const list = pairs.length ? pairs : ['18/36']
  const pair = list.find((p) => p.split('/').includes(runway ?? '')) ?? list[0]
  const ends = pair.split('/') as [string, string]
  const active = runway && ends.includes(runway) ? runway : ends[0]
  const opposite = ends[0] === active ? ends[1] : ends[0]
  return { pair, active, opposite, heading: runwayHeading(active) }
}

// ---------------------------------------------------------------------------
// Geometrie
// ---------------------------------------------------------------------------

export interface Pt {
  x: number
  y: number
}
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Maße im pistenbezogenen System (schematisch, nicht maßstäblich). */
export const DIM = {
  /** halbe Pistenlänge */
  rwy: 34,
  /** Querabflug und Queranflug: Abstand von der Pistenmitte */
  leg: 72,
  /** Gegenanflug: Abstand von der Pistenachse */
  wide: 46,
  /** Kurvenradius der Rechteckrunde */
  corner: 10,
  /** 45°-Einflug: Versatz je Achse */
  entry: 24,
  /** Pfeil vom Rand bis zum Einflug */
  inbound: 26,
  /** Initial beginnt so weit vor der Pistenmitte */
  initial: 102,
  /** Break über der Piste (etwa Pistenmitte) */
  breakAt: -6,
  /** Overhead: Gegenanflug endet so weit hinter der Schwelle */
  perch: 14,
  /** Versatz paralleler Bahnen (L/R) von ihrer gemeinsamen Mitte */
  parallel: 9,
  /**
   * Parallelbahn auf der Seite des Vorfelds: Abstand ihrer Mittellinie von der aktiven. Sie liegt zwischen
   * Parallelrollweg und Vorfeld; der Abstand lässt beiderseits Platz für die Haltelinien.
   */
  parallelGround: 21,
  /** … und so viel weiter draußen liegt dann das Vorfeld. */
  apronShift: 9,
}

/** Halbe Breite der gezeichneten Bahnen (viewBox-Einheiten): aktive und andere. */
export const RUNWAY_HALF = { active: 4, other: 3.25 }
/** Halbe Breite der gezeichneten Rollwege (viewBox-Einheiten). */
export const TAXI_HALF = 1.6
/**
 * Trefferflächen (PatternSketch): breiter Strich mit runden Enden, Breite in viewBox-Einheiten – Rand des Vorfelds (die
 * Fläche zählt mit), Bodenpositionen, Abschnitte in der Luft.
 */
export const HIT_WIDTH = { area: 6, ground: 10, air: 16 }
/**
 * Haltelinien (viewBox-Einheiten): Abstand vom Pistenrand, halbe Balkenlänge, so weit muss der Rollweg dahinter
 * mindestens weitergehen.
 */
const HOLD = { margin: 3.5, barHalf: 4, tail: TAXI_HALF + 1 }

/** viewBox: feste Breite, Höhe je nach Lage der Piste zwischen minH und maxH; oben die Kopfzeilen. */
export const VIEW = { w: 300, minH: 210, maxH: 340, header: 30, margin: 6 }

const FONT = { leg: 10, number: 9.5, apron: 7.5 }
const GAP = { leg: 6.5, number: 6.5, apron: 3 }
/** Platz um jeden Punkt (Strichbreite, Flugzeugsymbol). */
const PAD = 7

/** Punkt im pistenbezogenen System. */
interface L {
  u: number
  s: number
}
const l = (u: number, s: number): L => ({ u, s })

/** Kreisbogen um c von Winkel a0 nach a1 (Grad im u-s-System). */
function arc(c: L, r: number, a0: number, a1: number, n = 8): L[] {
  const pts: L[] = []
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180
    pts.push(l(c.u + r * Math.cos(a), c.s + r * Math.sin(a)))
  }
  return pts
}

/** Hängt Punktfolgen aneinander und wirft doppelte Punkte an den Nahtstellen weg. */
function chain(...parts: L[][]): L[] {
  const out: L[] = []
  for (const p of parts.flat()) {
    const last = out[out.length - 1]
    if (!last || Math.hypot(last.u - p.u, last.s - p.s) > 1e-6) out.push(p)
  }
  return out
}

interface LocalSpot {
  pts: L[]
  /** Geschlossene Fläche (Vorfeld). */
  area?: boolean
  dashed?: boolean
  /** Pfeilspitze am Ende. */
  arrow?: boolean
  /** Bruchstriche am Anfang: Der Weg beginnt weiter draußen. */
  far?: boolean
  /** Abweichender Trefferbereich. */
  hit?: L[]
  /**
   * Trefferbereich endet samt runder Kappe am letzten Punkt, statt darüber hinauszuragen: Dort beginnt eine
   * Bodenposition (Endanflug → aufgerollt an der Schwelle), deren Ring sonst unter dem breiten Strich läge.
   */
  hitEnds?: boolean
  /** Flugzeug: Punkt und Flugrichtung. */
  plane: L
  dir: L
  /** Beschriftung: Ankerpunkt und Richtung nach außen ((0,0) = mittig auf dem Anker). */
  label?: { at: L; n: L }
}

const R = DIM.rwy
/** Rollweg zur Schwelle der aktiven Piste. */
const T = -R + 3

/**
 * Lage am Parallelrollweg (u): conn = Anbindung des Vorfelds (das Vorfeld liegt mittig darunter), taxi = das
 * rollende Flugzeug, drop = Vorfeld so viel weiter vom Parallelrollweg weg. Abweichend vom Standard nur, wenn eine
 * kreuzende Bahn dort Platz braucht.
 */
interface GroundPlace {
  conn: number
  taxi: number
  drop: number
}
const GROUND_DEFAULT: GroundPlace = { conn: -2, taxi: -16, drop: 0 }
/** Mögliche Lagen für Plätze mit kreuzender Bahn; das Flugzeug rollt von der Anbindung zur Schwelle. */
const GROUND_PLACES: GroundPlace[] = [
  GROUND_DEFAULT,
  ...[0, 8].flatMap((drop) =>
    [-2, 2, 6].flatMap((conn) =>
      [-16, -10, -6, -2, 2]
        .filter((taxi) => taxi <= conn - 4)
        .map((taxi) => ({ conn, taxi, drop }))
        .filter((g) => g.conn !== GROUND_DEFAULT.conn || g.taxi !== GROUND_DEFAULT.taxi || g.drop),
    ),
  ),
]
/** Der Parallelrollweg liegt auf dieser Linie (s). */
const TAXI_LINE = -12

/**
 * Vorfeld und Rollwege – auf der Seite gegenüber der Runde. Die Rollwege zur Piste beginnen auf ihrer Mittellinie
 * (unter der gezeichneten Piste), damit holdBars die Einmündung erkennt. `apronShift`: Vorfeld weiter draußen, wenn
 * eine Parallelbahn zwischen Rollweg und Vorfeld liegt (Platz für die Haltelinien beiderseits).
 */
function groundDrawing(apronShift = 0, g: GroundPlace = GROUND_DEFAULT) {
  const a = apronShift
  const c = g.conn
  return {
    apron: [l(c - 14, -22 - a), l(c + 14, -22 - a), l(c + 14, -36 - a), l(c - 14, -36 - a)],
    taxiways: [
      // Rollweg zur Schwelle mit dem Parallelrollweg – Index 0: Hier liegt der Rollhalt vor dem Start
      [l(T, 0), l(T, TAXI_LINE), l(18, TAXI_LINE)],
      [l(c, TAXI_LINE), l(c, -22 - a)],
      // Schnellabrollweg
      [l(3, 0), l(15, TAXI_LINE)],
    ],
  }
}

function groundSpots(
  apronShift = 0,
  g: GroundPlace = GROUND_DEFAULT,
): Record<(typeof GROUND_POSITIONS)[number], LocalSpot> {
  const a = apronShift
  const c = g.conn
  return {
    parking: {
      pts: groundDrawing(a, g).apron,
      area: true,
      plane: l(c, -29 - a),
      dir: l(0, 1),
      label: { at: l(c, -36 - a), n: l(0, -1) },
    },
    taxi: {
      pts: [l(c - 4, TAXI_LINE), l(T + 5, TAXI_LINE)],
      plane: l(g.taxi, TAXI_LINE),
      dir: l(-1, 0),
    },
    // Vor der Haltelinie: Das Flugzeug steht mit der Nase vor dem Balken (holds, departure)
    holdshort: { pts: [l(T, -14), l(T, -8)], plane: l(T, -11), dir: l(0, 1) },
    runway: { pts: [l(-R, 0), l(-R + 14, 0)], plane: l(-R + 5, 0), dir: l(1, 0) },
    landed: { pts: [l(-R + 16, 0), l(R - 6, 0)], plane: l(2, 0), dir: l(1, 0) },
    clear: { pts: [l(11.5, -8.5), l(15, -12)], plane: l(13, -10), dir: l(1, -1) },
  }
}

function rectSpots(): Partial<Record<PatternPos, LocalSpot>> {
  const U = DIM.leg
  const S = DIM.wide
  const r = DIM.corner
  const E = DIM.entry
  const I = DIM.inbound
  return {
    upwind: {
      pts: [l(R, 0), l(U - r, 0)],
      plane: l(R + 4, 0),
      dir: l(1, 0),
      label: { at: l(R + 14, 0), n: l(0, -1) },
    },
    crosswind: {
      pts: chain(arc(l(U - r, r), r, -90, 0), arc(l(U - r, S - r), r, 0, 90)),
      plane: l(U, S / 2),
      dir: l(0, 1),
      label: { at: l(U, S / 2), n: l(1, 0) },
    },
    downwind: {
      pts: [l(U - r, S), l(-U + r, S)],
      plane: l(-12, S),
      dir: l(-1, 0),
      label: { at: l(-38, S), n: l(0, 1) },
    },
    base: {
      pts: chain(arc(l(-U + r, S - r), r, 90, 180), arc(l(-U + r, r), r, 180, 270)),
      plane: l(-U, S / 2),
      dir: l(0, -1),
      label: { at: l(-U, S / 2), n: l(-1, 0) },
    },
    final: {
      pts: [l(-U + r, 0), l(-R, 0)],
      hitEnds: true,
      plane: l(-(U - r + R) / 2, 0),
      dir: l(1, 0),
      label: { at: l(-U + r + 4, 0), n: l(0, -1) },
    },
    entry: {
      pts: [l(E, S + E), l(0, S)],
      dashed: true,
      plane: l(E / 2, S + E / 2),
      dir: l(-1, -1),
      label: { at: l(E / 2, S + E / 2), n: l(-1, 1) },
    },
    inbound: {
      pts: [l(E + I + 2, S + E + I + 2), l(E + 2, S + E + 2)],
      dashed: true,
      arrow: true,
      far: true,
      plane: l(E + I / 2 + 2, S + E + I / 2 + 2),
      dir: l(-1, -1),
      label: { at: l(E + I / 2 + 2, S + E + I / 2 + 2), n: l(-1, 1) },
    },
  }
}

function overheadSpots(): Partial<Record<PatternPos, LocalSpot>> {
  const S = DIM.wide
  const h = S / 2
  const b = DIM.breakAt
  const perch = -R - DIM.perch
  const closedAt = R + 4
  return {
    initial: {
      pts: [l(-DIM.initial, 0), l(b, 0)],
      far: true,
      // Nur der äußere Teil ist antippbar – innen liegen Endanflug und Piste auf derselben Linie
      hit: [l(-DIM.initial, 0), l(perch - h + 9, 0)],
      plane: l(-DIM.initial + 22, 0),
      dir: l(1, 0),
      label: { at: l(-DIM.initial + 12, 0), n: l(0, -1) },
    },
    break: {
      pts: arc(l(b, h), h, -90, 90, 14),
      plane: l(b + h, h),
      dir: l(0, 1),
      label: { at: l(b, h), n: l(0, 0) },
    },
    downwind: {
      pts: [l(closedAt, S), l(perch, S)],
      plane: l(-14, S),
      dir: l(-1, 0),
      label: { at: l(-30, S), n: l(0, 1) },
    },
    base: {
      pts: arc(l(perch, h), h, 90, 270, 14),
      plane: l(perch - h, h),
      dir: l(0, -1),
      label: { at: l(perch - h, h), n: l(-1, 0) },
    },
    final: {
      pts: [l(perch, 0), l(-R, 0)],
      hitEnds: true,
      plane: l((perch - R) / 2, 0),
      dir: l(1, 0),
      label: { at: l(perch, 0), n: l(0, -1) },
    },
    closed: {
      pts: chain([l(R - 4, 0), l(closedAt, 0)], arc(l(closedAt, h), h, -90, 90, 14)),
      dashed: true,
      plane: l(closedAt + h, h),
      dir: l(0, 1),
      label: { at: l(closedAt + h, h), n: l(1, 0) },
    },
  }
}

export interface PatternLabel {
  text: string
  x: number
  y: number
  anchor: 'start' | 'middle' | 'end'
  size: number
  /** Umgebendes Rechteck (geschätzt, Monospace). */
  box: Box
}

/** Ort und Kurs (Grad, 0 = Norden) in viewBox-Koordinaten. */
export interface PatternMark {
  x: number
  y: number
  heading: number
}

export interface PatternSpot {
  pos: PatternPos
  ground: boolean
  /** Punktfolge in viewBox-Koordinaten (in Flugrichtung). */
  points: Pt[]
  /** SVG-Pfad zum Zeichnen und Hervorheben. */
  d: string
  /** SVG-Pfad der Trefferfläche (als breiter Strich der Breite HIT_WIDTH, beim Vorfeld als Fläche). */
  hit: string
  /** Punktfolge der Trefferfläche (wie hit). */
  hitPoints: Pt[]
  area: boolean
  dashed: boolean
  /** Flugzeugsymbol an dieser Position. */
  plane: PatternMark
  /** Richtungswinkel auf dem Abschnitt (nicht am Boden). */
  chevron?: PatternMark
  /** Pfeilspitze am Ende. */
  arrow?: PatternMark
  /** Bruchstriche am Anfang. */
  far?: PatternMark
  label?: PatternLabel
}

export interface PatternLayout {
  w: number
  h: number
  header: number
  variant: PatternVariant
  side: PatternSide
  /** Kurs der aktiven Piste. */
  heading: number
  activeEnd: string
  oppositeEnd: string
  /**
   * Bahnen; bei der aktiven ist a die Schwelle (Startbeginn), b das Ende in Startrichtung. half: halbe Breite wie
   * gezeichnet (RUNWAY_HALF).
   */
  runways: { a: Pt; b: Pt; active: boolean; half: number }[]
  /** Pistennummern an der aktiven Bahn (zur Runde hin). */
  numbers: PatternLabel[]
  apron: string
  /** Ecken des Vorfelds (wie apron). */
  apronPoints: Pt[]
  taxiways: string[]
  /** Rollwege als Punktfolgen (wie taxiways). */
  taxiwayPoints: Pt[][]
  /** Haltelinien als SVG-Pfade (wie holds). */
  holdLines: string[]
  /**
   * Haltelinien an jeder Kreuzung und Einmündung von Rollweg und Piste (holdBars); departure: der Rollhalt vor dem
   * Start an der aktiven Bahn (bei der Position holdshort). Keine Ziele zum Antippen.
   */
  holds: (HoldBar & { departure: boolean })[]
  /** Positionen der Variante in VARIANT_POSITIONS-Reihenfolge. */
  spots: PatternSpot[]
  /** Peilung vom Platz zum Beginn des Anflugs (inbound bzw. initial) – für {from}. */
  approachFrom: number
}

export interface PatternOptions {
  runways: readonly string[]
  runway?: string
  side?: PatternSide
  variant?: PatternVariant
}

const vec = (heading: number): Pt => {
  const r = (heading * Math.PI) / 180
  return { x: Math.sin(r), y: -Math.cos(r) }
}

/** Kurs eines Vektors in viewBox-Koordinaten (y nach unten), 0 = Norden. */
export function headingOf(v: Pt): number {
  return (Math.round((Math.atan2(v.x, -v.y) * 180) / Math.PI) + 360) % 360
}

const pathOf = (pts: Pt[], closed = false) =>
  `M${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}${closed ? 'Z' : ''}`

/** Punkt und Richtung nach `dist` Einheiten entlang der Punktfolge. */
function atDistance(pts: Pt[], dist: number): PatternMark {
  let rest = dist
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    if (rest <= len || i === pts.length - 1) {
      const t = len ? Math.min(1, rest / len) : 0
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        heading: headingOf({ x: b.x - a.x, y: b.y - a.y }),
      }
    }
    rest -= len
  }
  return { ...pts[0], heading: 0 }
}

const lengthOf = (pts: Pt[]) =>
  pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0)

/** Die Punktfolge ohne ihre letzten `cut` Einheiten. */
function trimEnd(pts: Pt[], cut: number): Pt[] {
  let rest = Math.max(lengthOf(pts) - cut, 0)
  const out = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    if (rest <= len) {
      const t = len ? rest / len : 0
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
      return out
    }
    out.push(b)
    rest -= len
  }
  return out
}

/**
 * Beschriftung neben dem Anker in Richtung n (Einheitsvektor, viewBox): Das Textfeld wird so weit hinausgeschoben,
 * dass es überall mindestens `gap` von der Geraden durch den Anker (quer zu n) entfernt ist – auch bei schräg
 * liegender Piste, und das Flugzeugsymbol auf der Linie passt darunter. n = (0,0): mittig auf dem Anker.
 */
function placeLabel(at: Pt, n: Pt, text: string, size: number, gap: number): PatternLabel {
  const w = text.length * size * 0.62
  const h = size
  const k = n.x === 0 && n.y === 0 ? 0 : gap + (w / 2) * Math.abs(n.x) + (h / 2) * Math.abs(n.y)
  const cx = at.x + n.x * k
  const cy = at.y + n.y * k
  return {
    text,
    x: cx,
    y: cy + size * 0.35,
    anchor: 'middle',
    size,
    box: { x: cx - w / 2, y: cy - h / 2, w, h },
  }
}

/** Element für das Einpassen: Punkt (ungedreht skaliert) und fester Rand drumherum in viewBox-Einheiten. */
interface FitItem {
  p: Pt
  box: Box
}

const padBox: Box = { x: -PAD, y: -PAD, w: 2 * PAD, h: 2 * PAD }

/**
 * Größter Maßstab, bei dem alles (Punkte samt Rand, Beschriftungen in fester Schriftgröße) in die viewBox passt.
 * Breite und Höhe wachsen konvex mit dem Maßstab, deshalb genügt eine Intervallhalbierung.
 */
function fit(items: FitItem[]) {
  const span = (s: number) => {
    let x0 = Infinity
    let x1 = -Infinity
    let y0 = Infinity
    let y1 = -Infinity
    for (const { p, box } of items) {
      x0 = Math.min(x0, p.x * s + box.x)
      x1 = Math.max(x1, p.x * s + box.x + box.w)
      y0 = Math.min(y0, p.y * s + box.y)
      y1 = Math.max(y1, p.y * s + box.y + box.h)
    }
    return { x0, x1, y0, y1 }
  }
  const availW = VIEW.w - 2 * VIEW.margin
  const availH = VIEW.maxH - VIEW.header - 2 * VIEW.margin
  let lo = 0.05
  let hi = 8
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    const b = span(mid)
    if (b.x1 - b.x0 <= availW && b.y1 - b.y0 <= availH) lo = mid
    else hi = mid
  }
  const b = span(lo)
  const h = Math.max(VIEW.minH, Math.ceil(b.y1 - b.y0 + VIEW.header + 2 * VIEW.margin))
  return {
    scale: lo,
    h,
    tx: VIEW.margin + (availW - (b.x1 - b.x0)) / 2 - b.x0,
    ty: VIEW.header + VIEW.margin + (h - VIEW.header - 2 * VIEW.margin - (b.y1 - b.y0)) / 2 - b.y0,
  }
}

/** Zwei Bahnpaare liegen parallel (gleicher Kurs, z. B. 06L/24R und 06R/24L). */
function isParallel(a: string, b: string): boolean {
  return runwayHeading(a.split('/')[0]) % 180 === runwayHeading(b.split('/')[0]) % 180
}

/**
 * Lage einer kreuzenden Bahn (pistenbezogen): u = Schnittpunkt mit der aktiven entlang der aktiven; t = Lage des
 * Schnittpunkts auf der kreuzenden Bahn, 0 = ihre Mitte (X-Form), 1 = ihr Ende (V- oder T-Form, die Bahn liegt ganz
 * auf der Seite der Runde); dazwischen liegt der größere Teil auf der Seite der Runde, und sie reicht nur ein Stück
 * auf die Seite des Vorfelds. Ohne Angabe: X-Form in der Pistenmitte.
 */
interface CrossPlace {
  u: number
  t: number
}
/** Gewählte Lagen: kreuzende Bahnen und die Bodenpositionen am Parallelrollweg. */
interface Places {
  cross: Record<string, CrossPlace>
  ground: GroundPlace
}

/** Mögliche Lagen kreuzender Bahnen – so, dass sie die aktive noch berühren. */
const CROSS_PLACES: CrossPlace[] = [0, 0.2, 0.35, 0.5, 0.6, 0.7, 1].flatMap((t) =>
  Array.from({ length: 17 }, (_, i) => ({ u: (i - 8) * 4, t })),
)
/**
 * Aufschlag, wenn kein Rollweg die kreuzende Bahn kreuzt: Die Kreuzung mit Haltelinien beiderseits ist das, was das
 * Schema zeigen soll (AIM 2-3-8 b.1) – sie gewinnt, solange sie das Bild am Boden nicht stärker stört.
 */
const NO_CROSSING_COST = 60
/** Kleiner Aufschlag für abweichende Bodenpositionen: bei Gleichstand bleibt alles am gewohnten Platz. */
const GROUND_COST = 3

/** Das Schema zu Piste, Seite und Variante in viewBox-Koordinaten. */
export function patternLayout(opts: PatternOptions): PatternLayout {
  const key = patternPlaceKey(opts)
  let places = PATTERN_PLACES[key] ?? placeCache.get(key)
  if (!places) {
    places = choosePlaces(opts)
    if (placeCache.size > 200) placeCache.clear()
    placeCache.set(key, places)
  }
  return buildLayout(opts, places)
}

/** Was sich ohne Zeichnung aus Piste, Seite und Variante ergibt – genug für die Platzhalter (patternVars). */
export type PatternMeta = Pick<
  PatternLayout,
  'variant' | 'side' | 'heading' | 'activeEnd' | 'oppositeEnd' | 'approachFrom'
>

/** Wie patternLayout, aber nur die Werte ohne Zeichnung – billig, ohne die Suche nach den Lagen kreuzender Bahnen. */
export function patternMeta({
  runways,
  runway,
  side = 'left',
  variant = 'rect',
}: PatternOptions): PatternMeta {
  const rw = activeRunway(runways, runway)
  const { d, sv } = frameOf(rw.heading, side)
  const start = (variant === 'rect' ? rectSpots().inbound : overheadSpots().initial)!.pts[0]
  return {
    variant,
    side,
    heading: rw.heading,
    activeEnd: rw.active,
    oppositeEnd: rw.opposite,
    // Peilung vom Platz zum Beginn des Anflugs (inbound bzw. initial)
    approachFrom: headingOf({
      x: d.x * start.u + sv.x * start.s,
      y: d.y * start.u + sv.y * start.s,
    }),
  }
}

/** Schlüssel eines Schemas für PATTERN_PLACES und den Zwischenspeicher: Bahnen|Piste|Seite|Variante. */
export function patternPlaceKey(opts: PatternOptions): string {
  const m = patternMeta(opts)
  const runways = opts.runways.length ? opts.runways : [activeRunway(opts.runways).pair]
  return [runways.join(' '), m.activeEnd, m.side, m.variant].join('|')
}

/** Gewählte Lagen je Schema, das nicht in PATTERN_PLACES steht (die Suche rechnet es für jede Lage einmal durch). */
const placeCache = new Map<string, Places>()

/**
 * Ergebnis der Suche (choosePlaces) für die Plätze aus den Inhalten mit kreuzender Bahn (Creech) – vorab gerechnet,
 * denn die Suche braucht je Schema über eine halbe Sekunde, und sie liefe beim ersten Zeichnen mitten im Rendern. Ein
 * Test prüft, dass die Tabelle genau der Suche entspricht; ändert sich die Geometrie, dort die neuen Werte eintragen.
 * Plätze ohne kreuzende Bahn brauchen keinen Eintrag (Standardlage ohne Suche).
 */
export const PATTERN_PLACES: Readonly<Record<string, Places>> = {
  '13/31 08/26|13|left|rect': {
    cross: { '08/26': { u: -8, t: 0 } },
    ground: { conn: -2, taxi: -6, drop: 0 },
  },
  '13/31 08/26|13|left|overhead': {
    cross: { '08/26': { u: -8, t: 0 } },
    ground: { conn: -2, taxi: -6, drop: 0 },
  },
  '13/31 08/26|13|right|rect': {
    cross: { '08/26': { u: -20, t: 0.2 } },
    ground: { conn: 6, taxi: 2, drop: 8 },
  },
  '13/31 08/26|13|right|overhead': {
    cross: { '08/26': { u: -20, t: 0.2 } },
    ground: { conn: 6, taxi: -2, drop: 8 },
  },
  '13/31 08/26|31|left|rect': {
    cross: { '08/26': { u: -8, t: 0 } },
    ground: { conn: -2, taxi: -6, drop: 0 },
  },
  '13/31 08/26|31|left|overhead': {
    cross: { '08/26': { u: -8, t: 0 } },
    ground: { conn: -2, taxi: -6, drop: 0 },
  },
  '13/31 08/26|31|right|rect': {
    cross: { '08/26': { u: -20, t: 0.2 } },
    ground: { conn: 6, taxi: 2, drop: 8 },
  },
  '13/31 08/26|31|right|overhead': {
    cross: { '08/26': { u: -20, t: 0.2 } },
    ground: { conn: 6, taxi: -2, drop: 8 },
  },
  '13/31 08/26|08|left|rect': {
    cross: { '13/31': { u: -20, t: 0.2 } },
    ground: { conn: 6, taxi: 2, drop: 8 },
  },
  '13/31 08/26|08|left|overhead': {
    cross: { '13/31': { u: -20, t: 0.2 } },
    ground: { conn: 6, taxi: 2, drop: 8 },
  },
  '13/31 08/26|08|right|rect': {
    cross: { '13/31': { u: -12, t: 0 } },
    ground: { conn: -2, taxi: -10, drop: 0 },
  },
  '13/31 08/26|08|right|overhead': {
    cross: { '13/31': { u: -8, t: 0 } },
    ground: { conn: -2, taxi: -6, drop: 0 },
  },
  '13/31 08/26|26|left|rect': {
    cross: { '13/31': { u: -20, t: 0.2 } },
    ground: { conn: 6, taxi: 2, drop: 8 },
  },
  '13/31 08/26|26|left|overhead': {
    cross: { '13/31': { u: -20, t: 0.2 } },
    ground: { conn: 6, taxi: 2, drop: 8 },
  },
  '13/31 08/26|26|right|rect': {
    cross: { '13/31': { u: -12, t: 0 } },
    ground: { conn: -2, taxi: -10, drop: 0 },
  },
  '13/31 08/26|26|right|overhead': {
    cross: { '13/31': { u: -8, t: 0 } },
    ground: { conn: -2, taxi: -6, drop: 0 },
  },
}

/**
 * Kreuzende Bahnen nacheinander dorthin legen, wo ein Rollweg sie kreuzt und sie am Boden am wenigsten stören; bei
 * Gleichstand nahe der Mitte. Für jede Lage der Bodenpositionen einmal durchgerechnet, die beste gewinnt. Exportiert
 * nur für den Test, der PATTERN_PLACES prüft – sonst patternLayout.
 */
export function choosePlaces(opts: PatternOptions): Places {
  const rw = activeRunway(opts.runways, opts.runway)
  const all = opts.runways.length ? opts.runways : [rw.pair]
  const pairs = all.filter((pair) => pair !== rw.pair && !isParallel(pair, rw.pair))
  let best: { score: number; places: Places } = {
    score: Infinity,
    places: { cross: {}, ground: GROUND_DEFAULT },
  }
  if (!pairs.length) return best.places
  const { d, sv } = frameOf(rw.heading, opts.side ?? 'left')
  grounds: for (const ground of GROUND_PLACES) {
    const cross: Places['cross'] = {}
    const usual = ground === GROUND_DEFAULT
    let extra = usual ? 0 : GROUND_COST
    for (const pair of pairs) {
      const index = all.indexOf(pair)
      let pick = { score: Infinity, place: CROSS_PLACES[0], own: 0 }
      for (const place of CROSS_PLACES) {
        // Abweichende Bodenpositionen lohnen nur für eine Kreuzung – die übrigen Lagen gar nicht erst zeichnen
        if (!usual && !crossesRoute(pair, rw.pair, d, sv, place, ground)) continue
        const layout = buildLayout(opts, { cross: { ...cross, [pair]: place }, ground })
        const crossed = layout.holds.some((h) => h.runway === index && !h.entrance)
        const own = (crossed ? 0 : NO_CROSSING_COST) + Math.abs(place.u) * 0.05 + place.t * 0.1
        const score = crowding(layout) + own
        if (score < pick.score - 1e-9) pick = { score, place, own }
      }
      if (pick.score === Infinity) continue grounds
      cross[pair] = pick.place
      extra += pick.own
    }
    const score = crowding(buildLayout(opts, { cross, ground })) + extra
    if (score < best.score - 1e-9) best = { score, places: { cross, ground } }
  }
  return best.places
}

/** Pistenbezogenes System in Weltkoordinaten: d = Startrichtung, sv = quer dazu, zur Runde hin. */
function frameOf(heading: number, side: PatternSide): { d: Pt; sv: Pt } {
  const d = vec(heading)
  const left = { x: d.y, y: -d.x }
  return { d, sv: side === 'left' ? left : { x: -left.x, y: -left.y } }
}

/** Parallele Bahnen (L/R) seitlich versetzt wie in der Platzskizze (Welt, relativ zur gemeinsamen Mitte). */
function offsetOf(pair: string): Pt {
  const first = pair.split('/')[0]
  const v = vec(runwayHeading(first))
  const letter = first.match(/[LRC]$/)?.[0]
  const off = letter === 'L' ? DIM.parallel : letter === 'R' ? -DIM.parallel : 0
  return { x: v.y * off, y: -v.x * off }
}

/** Enden einer kreuzenden Bahn in Weltkoordinaten (relativ zur Mitte der aktiven) für eine Lage. */
function crossEnds(pair: string, activePair: string, d: Pt, sv: Pt, place: CrossPlace): [Pt, Pt] {
  const o = offsetOf(pair)
  const base = offsetOf(activePair)
  const v = vec(runwayHeading(pair.split('/')[0]))
  let c = { x: o.x - base.x + d.x * place.u, y: o.y - base.y + d.y * place.u }
  if (place.t) {
    // Schnittpunkt aus der Mitte der Bahn gerückt: der größere Teil liegt auf der Seite der Runde
    const toPattern = v.x * sv.x + v.y * sv.y >= 0 ? 1 : -1
    const k = R * place.t * toPattern
    c = { x: c.x + v.x * k, y: c.y + v.y * k }
  }
  return [
    { x: c.x - v.x * R, y: c.y - v.y * R },
    { x: c.x + v.x * R, y: c.y + v.y * R },
  ]
}

/**
 * Grobe Vorauswahl, ohne das Schema zu zeichnen: Kreuzt die Bahn den Weg vom Vorfeld zur Schwelle (den
 * Parallelrollweg zwischen Schwelle und Vorfeld-Anbindung) und reicht sie ein Stück darüber hinaus?
 */
function crossesRoute(
  pair: string,
  activePair: string,
  d: Pt,
  sv: Pt,
  place: CrossPlace,
  g: GroundPlace,
): boolean {
  const local = (p: Pt): L => l(p.x * d.x + p.y * d.y, p.x * sv.x + p.y * sv.y)
  const [a, b] = crossEnds(pair, activePair, d, sv, place).map(local)
  if ((a.s - TAXI_LINE) * (b.s - TAXI_LINE) >= 0) return false
  const u = a.u + ((b.u - a.u) * (TAXI_LINE - a.s)) / (b.s - a.s)
  return u > T + 4 && u < g.conn - 4 && Math.min(a.s, b.s) < TAXI_LINE - 6
}

/** Kleinster Abstand einer Punktfolge (als Linienzug) von einer Bahn. */
function polylineDistance(pts: readonly Pt[], r: HoldRunway): number {
  if (pts.length === 1) return segmentDistanceToRunway(pts[0], pts[0], r)
  let min = Infinity
  for (let i = 1; i < pts.length; i++)
    min = Math.min(min, segmentDistanceToRunway(pts[i - 1], pts[i], r))
  return min
}

const boxEdges = (b: Box): [Pt, Pt][] => {
  const p = [
    { x: b.x, y: b.y },
    { x: b.x + b.w, y: b.y },
    { x: b.x + b.w, y: b.y + b.h },
    { x: b.x, y: b.y + b.h },
  ]
  return p.map((q, i) => [q, p[(i + 1) % 4]])
}

/** Halbe Größe des Flugzeugsymbols (viewBox-Einheiten) – so viel Platz braucht eine Bodenposition. */
const PLANE_HALF = 7.5

/**
 * So weit muss ein Bahnende von jedem Rollweg wegbleiben – sonst scheint die Bahn unter dem Rollweg zu enden, statt
 * gekreuzt zu werden.
 */
const RUNWAY_END_GAP = 10

/**
 * Wie sehr die weiteren Bahnen das Bild am Boden stören (für die Lage kreuzender Bahnen): fehlende Haltelinien,
 * dieselbe Bahn mehrfach gekreuzt, Rollwege dicht neben einer Bahn, ohne sie zu kreuzen, ein Bahnende am Rollweg,
 * eine Bahn über dem Vorfeld, unter dem Flugzeug einer Bodenposition oder unter einer Beschriftung, Haltelinien auf
 * der Einmündung eines anderen Rollwegs oder an einer Bodenposition.
 */
function crowding(layout: PatternLayout): number {
  let score = 100 * missingHoldBars(layout.taxiwayPoints, layout.runways, layout.holds).length
  const labels = [...layout.spots.flatMap((s) => (s.label ? [s.label] : [])), ...layout.numbers]
  // Bodenpositionen neben der Piste (aufgerollt und ausrollen liegen ohnehin auf der aktiven)
  const ground = layout.spots.filter((s) => s.ground && s.pos !== 'runway' && s.pos !== 'landed')
  layout.runways.forEach((r, ri) => {
    if (r.active) return
    // Mehr als eine Kreuzung derselben Bahn: Der Weg zur Piste liefe zweimal über sie
    const crossings = layout.holds.filter((h) => h.runway === ri && !h.entrance).length
    if (crossings > 2) score += 30 * (crossings / 2 - 1)
  })
  for (const r of layout.runways.filter((x) => !x.active)) {
    for (const pts of layout.taxiwayPoints) {
      const gap = polylineDistance(pts, r)
      if (gap > 0 && gap < HOLD.margin + HOLD.barHalf + TAXI_HALF) score += 40
      for (const end of [r.a, r.b]) {
        const near = pts
          .slice(1)
          .some(
            (p, i) => distanceToRunway(end, { a: pts[i], b: p, half: TAXI_HALF }) < RUNWAY_END_GAP,
          )
        if (near) score += 40
      }
    }
    const apron = [...layout.apronPoints, layout.apronPoints[0]]
    if (polylineDistance(apron, r) < HOLD.margin) score += 60
    for (const s of ground) {
      if (polylineDistance([s.plane], r) < PLANE_HALF + 1) score += 40
      // Ein Weg über die Bahn (außer dem Rollen zur Piste, das sie kreuzen soll)
      else if (s.pos !== 'parking' && s.pos !== 'taxi' && polylineDistance(s.points, r) === 0)
        score += 10
    }
    // Aufgerollt oder beim Ausrollen mitten auf der Kreuzung: Welche Piste gemeint ist, wäre nicht mehr klar
    for (const s of layout.spots.filter((x) => x.pos === 'runway' || x.pos === 'landed')) {
      if (polylineDistance([s.plane], r) < PLANE_HALF) score += 20
    }
    for (const lb of labels) {
      if (boxEdges(lb.box).some(([p, q]) => segmentDistanceToRunway(p, q, r) < 1.5)) score += 15
    }
  }
  for (const h of layout.holds) {
    layout.taxiwayPoints.forEach((pts, ti) => {
      if (ti === h.taxiway) return
      for (let i = 1; i < pts.length; i++) {
        if (segmentGap(h.a, h.b, pts[i - 1], pts[i]) < TAXI_HALF + 2) {
          score += 20
          return
        }
      }
    })
    if (h.departure) continue
    for (const s of ground) {
      if (s.pos !== 'parking' && segmentGap(h.a, h.b, s.plane, s.plane) < 4) score += 10
    }
  }
  // Zwei Balken dicht hintereinander (Kreuzung direkt an einer Einmündung)
  layout.holds.forEach((h, i) => {
    for (const o of layout.holds.slice(i + 1)) if (segmentGap(h.a, h.b, o.a, o.b) < 4) score += 30
  })
  return score
}

function buildLayout(
  { runways, runway, side = 'left', variant = 'rect' }: PatternOptions,
  places: Places,
): PatternLayout {
  const rw = activeRunway(runways, runway)
  const { d, sv } = frameOf(rw.heading, side)
  /** pistenbezogen → Welt (Norden oben, noch nicht skaliert) */
  const world = (p: L): Pt => ({ x: d.x * p.u + sv.x * p.s, y: d.y * p.u + sv.y * p.s })
  const unit = (p: L): Pt => {
    const len = Math.hypot(p.u, p.s)
    return len ? world(l(p.u / len, p.s / len)) : { x: 0, y: 0 }
  }

  // Alle Bahnen; parallele (L/R) seitlich versetzt wie in der Platzskizze, die aktive liegt in der Mitte
  const base = offsetOf(rw.pair)
  const pairs = runways.length ? runways : [rw.pair]
  // Parallelbahnen auf der Seite des Vorfelds rücken weiter weg, das Vorfeld noch weiter (Platz für Haltelinien)
  let apronShift = 0
  /** Mittellinie der äußersten Parallelbahn auf der Seite der Runde (s), falls es eine gibt. */
  let patternParallel: number | undefined
  const runwayWorld = pairs.map((pair) => {
    const active = pair === rw.pair
    if (active) return { a: world(l(-R, 0)), b: world(l(R, 0)), active }
    if (!isParallel(pair, rw.pair)) {
      const [a, b] = crossEnds(pair, rw.pair, d, sv, places.cross[pair] ?? { u: 0, t: 0 })
      return { a, b, active }
    }
    const o = offsetOf(pair)
    const v = vec(runwayHeading(pair.split('/')[0]))
    let c = { x: o.x - base.x, y: o.y - base.y }
    const s = c.x * sv.x + c.y * sv.y
    if (s < 0) {
      apronShift = DIM.apronShift
      const push = -DIM.parallelGround - s
      c = { x: c.x + sv.x * push, y: c.y + sv.y * push }
    } else if (s > 0) patternParallel = Math.max(patternParallel ?? 0, s)
    return {
      a: { x: c.x - v.x * R, y: c.y - v.y * R },
      b: { x: c.x + v.x * R, y: c.y + v.y * R },
      active,
    }
  })
  const apronOut = apronShift + places.ground.drop
  const ground = groundDrawing(apronOut, places.ground)

  const local: Partial<Record<PatternPos, LocalSpot>> = {
    ...groundSpots(apronOut, places.ground),
    ...(variant === 'rect' ? rectSpots() : overheadSpots()),
  }
  const order = VARIANT_POSITIONS[variant]

  // Beschriftungen in fester Schriftgröße; ihr Rand relativ zum Anker geht ins Einpassen ein
  const labelSpecs: { at: Pt; n: Pt; text: string; size: number; gap: number; key: string }[] = []
  for (const pos of order) {
    const spot = local[pos]!
    // „BREAK“ steht mittig im Halbkreis – liegt dort eine Parallelbahn, rückt es über sie hinaus nach außen
    const label =
      pos === 'break' && spot.label && patternParallel !== undefined
        ? { at: l(spot.label.at.u, patternParallel), n: l(0, 1) }
        : spot.label
    if (label) {
      labelSpecs.push({
        at: world(label.at),
        n: unit(label.n),
        text: patternLabel(pos),
        size: pos === 'parking' ? FONT.apron : FONT.leg,
        gap: pos === 'parking' ? GAP.apron : GAP.leg,
        key: pos,
      })
    }
  }
  const towardPattern = unit(l(0, 1))
  const numberSpecs = [
    { at: world(l(-R + 4, 0)), text: rw.active },
    { at: world(l(R - 4, 0)), text: rw.opposite },
  ].map((x) => ({ ...x, n: towardPattern, size: FONT.number, gap: GAP.number }))

  const items: FitItem[] = []
  const addPts = (pts: L[]) => pts.forEach((p) => items.push({ p: world(p), box: padBox }))
  for (const pos of order) {
    const spot = local[pos]!
    addPts(spot.pts)
    addPts([spot.plane])
  }
  addPts(ground.apron)
  ground.taxiways.forEach(addPts)
  for (const r of runwayWorld) items.push({ p: r.a, box: padBox }, { p: r.b, box: padBox })
  for (const s of [...labelSpecs, ...numberSpecs]) {
    items.push({ p: s.at, box: placeLabel({ x: 0, y: 0 }, s.n, s.text, s.size, s.gap).box })
  }

  const { scale, h, tx, ty } = fit(items)
  const vb = (p: Pt): Pt => ({ x: p.x * scale + tx, y: p.y * scale + ty })
  const at = (p: L) => vb(world(p))
  const labelOf = (s: { at: Pt; n: Pt; text: string; size: number; gap: number }) =>
    placeLabel(vb(s.at), s.n, s.text, s.size, s.gap)

  const spots: PatternSpot[] = order.map((pos) => {
    const spot = local[pos]!
    const ground = (GROUND_POSITIONS as readonly string[]).includes(pos)
    const points = spot.pts.map(at)
    const plane = at(spot.plane)
    const dirW = unit(spot.dir)
    const label = labelSpecs.find((s) => s.key === pos)
    const len = lengthOf(points)
    const last = points[points.length - 1]
    const beforeLast = points[points.length - 2]
    const hit = spot.hitEnds
      ? trimEnd(points, (ground ? HIT_WIDTH.ground : HIT_WIDTH.air) / 2)
      : (spot.hit ?? spot.pts).map(at)
    return {
      pos,
      ground,
      points,
      d: pathOf(points, spot.area),
      hit: pathOf(hit, spot.area),
      hitPoints: hit,
      area: !!spot.area,
      dashed: !!spot.dashed,
      plane: { ...plane, heading: headingOf(dirW) },
      chevron: ground || spot.arrow ? undefined : atDistance(points, len * 0.32),
      arrow: spot.arrow
        ? { ...last, heading: headingOf({ x: last.x - beforeLast.x, y: last.y - beforeLast.y }) }
        : undefined,
      far: spot.far ? atDistance(points, 7) : undefined,
      label: label ? labelOf(label) : undefined,
    }
  })

  // Haltelinien in viewBox-Einheiten: Pisten so breit wie gezeichnet
  const runwaysVb = runwayWorld.map((r) => ({
    a: vb(r.a),
    b: vb(r.b),
    active: r.active,
    half: r.active ? RUNWAY_HALF.active : RUNWAY_HALF.other,
  }))
  const taxiwayPoints = ground.taxiways.map((t) => t.map(at))
  const activeIndex = runwaysVb.findIndex((r) => r.active)
  const holds = holdBars(taxiwayPoints, runwaysVb, HOLD).map((b) => ({
    ...b,
    departure: b.taxiway === 0 && b.runway === activeIndex && b.entrance,
  }))

  return {
    ...patternMeta({ runways, runway, side, variant }),
    w: VIEW.w,
    h,
    header: VIEW.header,
    runways: runwaysVb,
    numbers: numberSpecs.map(labelOf),
    apron: pathOf(ground.apron.map(at), true),
    apronPoints: ground.apron.map(at),
    taxiways: taxiwayPoints.map((t) => pathOf(t)),
    taxiwayPoints,
    holdLines: holds.map((b) => pathOf([b.a, b.b])),
    holds,
    spots,
  }
}
