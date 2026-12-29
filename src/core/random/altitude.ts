/**
 * Höhen mit Platzbezug: Übergangshöhe (Flight Level statt Fuß) und VFR-Reiseflughöhen nach der Halbkreisregel.
 *
 * Übergangshöhe: Auf oder über der Übergangsfläche (Transition Level) spricht ATC Flight Levels, darunter Fuß. Die Werte
 * stehen an der Karte (content/pools/maps.yaml), ein Platz kann eigene haben. Höhen in der Übergangsschicht (über der
 * Übergangshöhe, unter der Übergangsfläche) werden nicht vergeben, sie rücken auf die Übergangsfläche.
 *
 * Halbkreisregel (14 CFR 91.159, VFR über 3.000 ft über Grund): missweisender Kurs 0–179° ungerade Tausender + 500,
 * 180–359° gerade Tausender + 500. Den Kurs liefert die Lage der Plätze (`pos`) und die Missweisung der Karte (`magVar`).
 */
import type { ContentIndex } from '../content/index'
import type { Airfield, TransitionInfo } from '../content/schema'
import { value, type Value } from './template'
import {
  formatAltitude,
  formatHeading,
  spellDigits,
  spokenAltitude,
  spokenAngels,
  spokenHeading,
} from '../phraseology/spoken'

/** Übergangshöhe am Platz: die eigene des Platzes, sonst die der Karte. */
export function transitionOf(
  a: Airfield | undefined,
  content: Pick<ContentIndex, 'maps'>,
): TransitionInfo | undefined {
  if (!a) return undefined
  return a.transition ?? content.maps.get(a.map)?.transition
}

/** Höhe in der Übergangsschicht rückt auf die Übergangsfläche; alle anderen Höhen bleiben. */
export function clearTransitionLayer(ft: number, t: TransitionInfo | undefined): number {
  if (!t) return ft
  const tl = t.level * 100
  return ft > t.altitude && ft < tl ? tl : ft
}

/** Flight Level dreistellig: 90 → "090". */
function flText(level: number): string {
  return String(level).padStart(3, '0')
}

/** Flight Level als Wert: "FL140" / "flight level one four zero". */
export function flightLevelValue(level: number): Value {
  return {
    ...value(`FL${flText(level)}`, `flight level ${spellDigits(flText(level))}`),
    num: level,
  }
}

/**
 * Höhe in der Form, in der ATC sie am Platz spricht. Unterfelder: `feet` (immer in Fuß), `fl` (Flight Level oder leer),
 * `level` ("yes", wenn Flight Level, sonst leer), `angels` (Tausend Fuß, gerundet – so meldet man sie AWACS und GCI).
 */
export function altitudeValue(ft: number, t: TransitionInfo | undefined): Value {
  const n = clearTransitionLayer(ft, t)
  const feet: Value = { ...value(formatAltitude(n), spokenAltitude(n)), num: n }
  const k = Math.round(n / 1000)
  const angels: Value = { ...value(String(k), spokenAngels(k)), num: k }
  if (t && n >= t.level * 100) {
    const fl = flightLevelValue(Math.round(n / 100))
    return {
      ...value(fl.text, fl.spoken, { feet, fl, level: value('yes'), angels }),
      num: n,
      kind: 'altitude',
    }
  }
  return {
    ...value(feet.text, feet.spoken, { feet, fl: value(''), level: value(''), angels }),
    num: n,
    kind: 'altitude',
  }
}

/** Übergangshöhe und -fläche als Felder eines Flugplatzes ({af.ta}, {af.tl}); ohne Angabe „unbekannt“. */
export function transitionFields(t: TransitionInfo | undefined): { ta: Value; tl: Value } {
  if (!t) return { ta: value('—', 'unknown'), tl: value('—', 'unknown') }
  return {
    ta: { ...value(formatAltitude(t.altitude), spokenAltitude(t.altitude)), num: t.altitude },
    tl: flightLevelValue(t.level),
  }
}

const rad = (deg: number) => (deg * Math.PI) / 180

/** Rechtweisender Anfangskurs auf dem Großkreis von a nach b, 0–359°. */
export function trueCourse(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
): number {
  const p1 = rad(a.lat)
  const p2 = rad(b.lat)
  const dl = rad(b.lon - a.lon)
  const y = Math.sin(dl) * Math.cos(p2)
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}

/**
 * Ohne Missweisung zählt der rechtweisende Kurs nur, wenn er so weit von 0° und 180° entfernt liegt, dass keine
 * Missweisung auf den Karten der Sims (alle unter 20°) die Kurshälfte ändern kann.
 */
const NO_VAR_MARGIN = 20

/**
 * Missweisender Kurs vom Platz `from` zum Platz `to` (Missweisung Ost positiv: missweisend = rechtweisend − Ost).
 * undefined, wenn eine Lage fehlt, die Plätze auf verschiedenen Karten liegen oder die Kurshälfte ohne bekannte
 * Missweisung nicht feststeht.
 */
export function magneticCourse(
  from: Airfield,
  to: Airfield,
  content: Pick<ContentIndex, 'maps'>,
): number | undefined {
  if (!from.pos || !to.pos || from.map !== to.map || from.id === to.id) return undefined
  const tc = trueCourse(from.pos, to.pos)
  const variation = content.maps.get(from.map)?.magVar?.deg
  if (variation === undefined) {
    const off = Math.min(tc % 180, 180 - (tc % 180))
    return off >= NO_VAR_MARGIN ? Math.round(tc) % 360 : undefined
  }
  return Math.round(tc - variation + 360) % 360
}

/** Passt die Höhe zur Halbkreisregel für VFR (14 CFR 91.159)? */
export function isVfrCruiseAltitude(ft: number, magCourse: number): boolean {
  if (ft % 1000 !== 500) return false
  const odd = Math.floor(ft / 1000) % 2 === 1
  return ((magCourse % 360) + 360) % 360 < 180 ? odd : !odd
}

/**
 * Würfelbare VFR-Reiseflughöhen im Bereich (Raster `step`) für den missweisenden Kurs. Passt im Raster keine, gilt die
 * niedrigste passende Höhe ab der Untergrenze des Bereichs.
 */
export function vfrCruiseAltitudes(
  range: readonly [number, number],
  step: number,
  magCourse: number,
): number[] {
  const [min, max] = range
  const out: number[] = []
  for (let ft = min; ft <= max + 1e-9; ft += step)
    if (isVfrCruiseAltitude(ft, magCourse)) out.push(ft)
  if (out.length) return out
  let ft = Math.floor(min / 1000) * 1000 + 500
  while (ft < min || !isVfrCruiseAltitude(ft, magCourse)) ft += 1000
  return [ft]
}

/** Kurs als Feld einer VFR-Höhe ({alt.course}), damit Erklärungen die Regel zeigen können. */
export function courseValue(magCourse: number): Value {
  return { ...value(formatHeading(magCourse), spokenHeading(magCourse)), num: magCourse }
}
