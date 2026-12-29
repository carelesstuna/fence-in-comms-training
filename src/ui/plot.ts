/**
 * Lagebild „Gruppe setzen“: den Ort per Klick auf die Karte oder per Peilung und Entfernung vom Bullseye angeben.
 *
 * Beide Wege laufen über dieselben Werte: Ein Klick trägt Peilung und Entfernung gerundet in die Felder ein, gesetzt und
 * geprüft wird der Punkt aus den Feldern. So ergibt dieselbe Angabe – geklickt oder getippt – dasselbe Ergebnis.
 */
import { bearingDeg, distNm, polar, type Point } from '../core/random/geo'
import { toItems } from '../core/scoring/score'

const BULLSEYE: Point = { x: 0, y: 0 }

/** Peilung (1–360°, 360 = Nord) und Entfernung (NM) vom Bullseye. */
export interface BullseyeFix {
  bearing: number
  range: number
}

/** Peilung und Entfernung eines Punkts vom Bullseye – gerundet, so wie man sie funkt. */
export function bullseyeOf(p: Point): BullseyeFix {
  return { bearing: bearingDeg(BULLSEYE, p), range: Math.round(distNm(BULLSEYE, p)) }
}

/** „045/40“ */
export function formatFix(f: BullseyeFix): string {
  return `${String(f.bearing).padStart(3, '0')}/${f.range}`
}

/** Der Punkt zu Peilung und Entfernung vom Bullseye – null, solange ein Wert fehlt oder unbrauchbar ist. */
export function pointFromBullseye(bearing: number | null, range: number | null): Point | null {
  if (bearing === null || range === null || !Number.isFinite(bearing) || !Number.isFinite(range))
    return null
  if (bearing < 0 || bearing > 360 || range < 0) return null
  return polar(BULLSEYE, bearing, range)
}

/** Die erste Zahl in einem Feld („045“, „zero four five“, „40 NM“) – null, wenn keine darin steht. */
export function readNumber(input: string): number | null {
  const n = toItems(input).find((i) => i.kind === 'num')
  return n && n.kind === 'num' ? n.n : null
}

/** Der Punkt aus den beiden Feldern (Peilung, Entfernung). */
export function pickFromFields(bearing: string, range: string): Point | null {
  return pointFromBullseye(readNumber(bearing), readNumber(range))
}

/** Was die Felder nach einem Klick auf die Karte zeigen (Peilung dreistellig). */
export function fieldsForPick(p: Point): { bearing: string; range: string } {
  const f = bullseyeOf(p)
  return { bearing: String(f.bearing).padStart(3, '0'), range: String(f.range) }
}

export interface PlaceGrade {
  correct: boolean
  /** Abstand zum wahren Ort (NM). */
  miss: number
  /** Erlaubter Abstand (NM). */
  allowed: number
  you: BullseyeFix
  truth: BullseyeFix
}

/**
 * Gesetzte Gruppe prüfen: Erlaubt ist die doppelte Entfernungstoleranz der Übung, weit draußen 12 % des Abstands der
 * Gruppe vom Bullseye.
 */
export function gradePlace(pick: Point, group: Point, rangeTolerance: number): PlaceGrade {
  const miss = distNm(pick, group)
  const allowed = Math.max(rangeTolerance * 2, 0.12 * distNm(BULLSEYE, group))
  return {
    correct: miss <= allowed,
    miss,
    allowed,
    you: bullseyeOf(pick),
    truth: bullseyeOf(group),
  }
}
