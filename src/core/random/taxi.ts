/**
 * Rollwege eines Flugplatzes laut Platzkarte (`taxiways` in content/airfields): Weg zur Startbahn, Weg zurück zum
 * Vorfeld nach der Landung und ein falscher Weg für Ablenker. Ohne Rollwegdaten gibt es keine Buchstaben, sondern „—“.
 * Rollwege mit Ziffern (Schilder „1“, „0“) heißen im Funk „taxiway one“ – eine Zahl allein ließe sich mit Bahn, Kurs
 * oder Höhe verwechseln; im deutschen Text „Rollweg 1“.
 */
import type { Airfield } from '../content/schema'
import { spellDigits } from '../phraseology/spoken'
import { value, type Value } from './template'

/** Alle Bahnenden eines Platzes, z. B. ["13", "31"] oder ["03L", "21R", "03R", "21L"]. */
function endsOf(a: Airfield): string[] {
  return a.runways.flatMap((r) => r.split('/'))
}

/**
 * Bahnenden, von denen gestartet (und auf denen gelandet) wird: die mit Rollweg laut Platzkarte, deren Gegenende auch
 * einen hat – sonst fehlte der Weg zurück nach der Landung. Bahnenden ohne belegten Weg fallen weg (gestartet wird
 * dann von einer anderen Bahn derselben Richtung). Ohne Rollwegdaten alle.
 */
export function departureEnds(a: Airfield): string[] {
  const all = endsOf(a)
  const paired = all.filter((e) => a.taxiways?.[e] && a.taxiways[oppositeEnd(a, e) ?? ''])
  const withTaxi = all.filter((e) => a.taxiways?.[e])
  return paired.length ? paired : withTaxi.length ? withTaxi : all
}

/** Gegenende derselben Bahn: "07" → "25", "04L" → "22R". */
export function oppositeEnd(a: Airfield, end: string): string | undefined {
  const pair = a.runways.find((r) => r.split('/').includes(end))
  return pair?.split('/').find((e) => e !== end)
}

/** Weg vom Vorfeld zum Rollhalt des Bahnendes in Rollreihenfolge, sonst undefined. */
export function taxiRoute(a: Airfield, runway: string | undefined): string[] | undefined {
  return runway ? a.taxiways?.[runway] : undefined
}

/** Weg zurück zum Vorfeld nach der Landung: ausrollen bis zum Gegenende, dann dessen Rollweg rückwärts. */
export function taxiInRoute(a: Airfield, runway: string | undefined): string[] | undefined {
  const route = taxiRoute(a, runway && oppositeEnd(a, runway))
  return route && [...route].reverse()
}

/**
 * Ein falscher Weg für Ablenker: die umgekehrte Reihenfolge, bei nur einem Rollweg der Weg zum Gegenende (oder zu
 * einem anderen Bahnende), der sich vom richtigen unterscheidet.
 */
export function wrongTaxiRoute(a: Airfield, runway: string | undefined): string[] | undefined {
  const route = taxiRoute(a, runway)
  if (!route) return undefined
  const differs = (r: string[] | undefined): r is string[] => !!r && r.join() !== route.join()
  const reversed = [...route].reverse()
  if (differs(reversed)) return reversed
  const others = [runway && oppositeEnd(a, runway), ...endsOf(a)].map((e) =>
    e ? a.taxiways?.[e] : undefined,
  )
  return others.find(differs)
}

const isNumbered = (name: string) => /^[0-9]+$/.test(name)

/** Was auf dem Schild steht: der Buchstabe („A“ für Alfa) bzw. die Ziffern („1“). */
export function taxiwaySign(name: string): string {
  return isNumbered(name) ? name : name.charAt(0)
}

/** Ein Rollweg so, wie er allein in einer Freigabe steht: „Alfa“ bzw. „taxiway one“ (deutsch „Rollweg 1“). */
function fullValue(name: string): Value {
  if (!isNumbered(name)) return value(name)
  const v = value(`taxiway ${spellDigits(name)}`)
  v.de = `Rollweg ${name}`
  return v
}

/**
 * Ein Rollweg als Platzhalter-Wert, für Texte mit „taxiway …“ bzw. „Rollweg …“ davor: „Alfa“ bzw. „one“ (deutsch
 * „1“). Unterfelder `letter` (Buchstabe oder Ziffern auf dem Schild: „A“, „1“) und `full` (siehe fullValue).
 */
function taxiwayValue(name: string): Value {
  const fields = { letter: value(taxiwaySign(name)), full: fullValue(name) }
  if (!isNumbered(name)) return value(name, name, fields)
  const v = value(spellDigits(name), spellDigits(name), fields)
  v.de = name
  return v
}

/**
 * Ein Weg als Platzhalter-Wert: „November, Alfa“ (im deutschen Text „November und Alfa“), mit Ziffern „Golf, taxiway
 * three“ („Golf und Rollweg 3“). Unterfelder `first` und `last` (siehe taxiwayValue). Ohne Weg „—“ – keine erfundenen
 * Buchstaben.
 */
export function routeValue(route: string[] | undefined): Value {
  if (!route?.length) return value('—')
  const parts = route.map(fullValue)
  const text = parts.map((p) => p.text).join(', ')
  const v = value(text, text, {
    first: taxiwayValue(route[0]),
    last: taxiwayValue(route[route.length - 1]),
  })
  const de = parts.map((p) => p.de ?? p.text)
  v.de = de.length > 1 ? `${de.slice(0, -1).join(', ')} und ${de[de.length - 1]}` : de[0]
  return v
}

/**
 * Rollweg-Felder eines Flugplatzes für die aktive Bahn: `taxi` (zum Rollhalt, mit Unterfeld `wrong`) und `taxiIn`
 * (nach der Landung zurück zum Vorfeld).
 */
export function taxiFields(
  a: Airfield,
  runway: string | undefined,
): { taxi: Value; taxiIn: Value } {
  const taxi = routeValue(taxiRoute(a, runway))
  if (taxi.fields) taxi.fields.wrong = routeValue(wrongTaxiRoute(a, runway))
  return { taxi, taxiIn: routeValue(taxiInRoute(a, runway)) }
}
