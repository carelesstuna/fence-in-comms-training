/**
 * Einen Funkspruch würfeln: Perspektive (Station), Variablen, Platzhalter und Bedingungen – die Grundlage für Übungen
 * und Szenarien (resolve.ts) und für die Beispiel-Ansagen im Platzrunden-Schema (charts/pattern-example.ts).
 */
import { FLIGHT_STATIONS, type Exchange, type Transmission, type VarSpec } from '../content/schema'
import { createRng, type Rng } from '../random/rng'
import { fillTemplate, spokenPlaceholders, type Value } from '../random/template'
import { resolveVars, type ResolveEnv } from '../random/vars'
import type { ResolvedExchange, ResolvedTransmission } from './types'

// ---------------------------------------------------------------------------
// Perspektive
// ---------------------------------------------------------------------------

/** Station, aus deren Sicht gespielt wird: explizit (as) oder gewürfelt aus der Perspektivliste. */
export function chooseStation(
  x: Pick<Exchange, 'perspective'>,
  as: string | undefined,
  rng: Rng,
): string | undefined {
  if (as) return as
  if (x.perspective?.length) return rng.pick(x.perspective)
  return undefined
}

/** Setzt die eigene Position im Flight passend zur Station (lead → 1, two → 2 …). */
export function envForStation(env: ResolveEnv, station: string | undefined): ResolveEnv {
  const pos = station ? FLIGHT_STATIONS[station as keyof typeof FLIGHT_STATIONS] : undefined
  if (!pos) return env
  // Wer Three oder Four spielt, fliegt zwangsläufig im 4-ship
  const size = Math.max(env.self.size ?? 4, pos > 2 ? 4 : 2)
  return { ...env, self: { ...env.self, position: pos, size } }
}

/**
 * Bedingung `when: cas.laser` (bzw. `!cas.laser`): gesetzt ist ein Wert, der aufgelöst wird und weder leer noch
 * „no“/„false“ ist.
 */
export function whenHolds(when: string | undefined, f: (s: string) => string): boolean {
  if (!when) return true
  const negate = when.startsWith('!')
  const path = negate ? when.slice(1) : when
  const v = f(`{${path}}`).trim()
  const set = v !== `{${path}}` && v !== '' && !/^(no|false)$/i.test(v)
  return negate ? !set : set
}

const READ_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 }

/**
 * Platzhalter einsetzen: `f(t)` für Funk und Unterlagen (Zahlen englisch), `f.de(t)` für deutsche Texte wie Lage,
 * Erklärung und Hinweise (Zahlen deutsch, Zitate in Anführungszeichen bleiben englisch).
 */
export type Fill = ((t: string) => string) & { de: (t: string) => string }

export function filler(vars: Record<string, Value>): Fill {
  return Object.assign((t: string) => fillTemplate(t, vars), {
    de: (t: string) => fillTemplate(t, vars, 'de'),
  })
}

/** Lesbarkeit aus dem Inhalt: Zahl oder Text mit Platzhalter („{rd}“ → „3“ oder „three“). */
export function readabilityOf(
  r: number | string | undefined,
  f: (s: string) => string,
): number | undefined {
  if (r === undefined) return undefined
  if (typeof r === 'number') return r
  const t = f(r).trim().toLowerCase()
  const n = READ_WORDS[t] ?? Number(t)
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined
}

export function transmission(
  t: Transmission,
  f: Fill,
  station: string | undefined,
  usesStations: boolean,
  size: number,
): ResolvedTransmission {
  const pos = t.station ? FLIGHT_STATIONS[t.station as keyof typeof FLIGHT_STATIONS] : undefined
  return {
    speaker: f(t.speaker),
    you: station && usesStations ? t.station === station : t.you,
    station: t.station,
    skip: (pos !== undefined && pos > size) || !whenHolds(t.when, f),
    channel: t.channel,
    radio: t.radio,
    readability: readabilityOf(t.readability, f),
    interference: t.interference,
    pace: t.pace,
    mix: t.mix,
    note: t.note && f.de(t.note),
    segments: t.segments
      .filter((s) => whenHolds(s.when, f))
      .map((s) => ({
        text: f(s.text),
        role: s.role,
        note: s.note && f.de(s.note),
        optional: s.optional,
        critical: s.critical,
        alt: s.alt?.map(f),
        weak: s.weak?.map(f),
        weakNote: s.weakNote && f.de(s.weakNote),
        tolerance: s.tolerance,
        free: s.free,
        more: s.more,
        spoken: f(spokenPlaceholders(s.text)),
      })),
  }
}

export function applyVars(
  x: Exchange,
  vars: Record<string, Value>,
  station?: string,
  size = 4,
): ResolvedExchange {
  const f = filler(vars)
  const usesStations = x.transmissions.some((t) => t.station)
  return {
    id: x.id,
    title: f.de(x.title),
    context: x.context && f.de(x.context),
    freq: x.freq && f(x.freq),
    place: x.place && f.de(x.place),
    layer: x.layer,
    transmissions: x.transmissions.map((t) => transmission(t, f, station, usesStations, size)),
  }
}

/**
 * Eigenes Rufzeichen aus einem Pool: Wer im Profil „Viper“ heißt, ist im CAS-Modul mit der A-10 „Hawg“. Der Name
 * hängt nur vom eigenen Rufzeichen ab, damit ein Durchlauf (Lektion, Szenario) durchgehend denselben hat.
 */
export function envForPool(env: ResolveEnv, pool: string | undefined): ResolveEnv {
  const names = pool ? env.content.callsigns[pool] : undefined
  if (!names?.length || names.includes(env.self.name)) return env
  const name = createRng(`pool/${pool}/${env.self.name}/${env.self.flight}`).pick(names)
  return { ...env, self: { ...env.self, name } }
}

export function resolveExchange(
  x: Exchange,
  env: ResolveEnv,
  opts: {
    as?: string
    extra?: Record<string, VarSpec>
    /**
     * Vorab feste Werte, z. B. Platz, Piste und Seite einer Zeichnung (Platzrunden-Schema): Sie ersetzen die
     * gleichnamigen Variablen des Funkspruchs. Ein Flugplatz-Wert mit Daten (`data` mit `id`) legt auch den gewürfelten
     * Platz fest, damit abhängige Variablen (Wetter, Höhe über dem Platz, Comm Plan) zu ihm passen.
     */
    values?: Record<string, Value>
  } = {},
): ResolvedExchange {
  const station = chooseStation(x, opts.as, env.rng)
  const e = envForStation(envForPool(env, x.callsignPool), station)
  const specs = pinAirfields({ ...x.vars, ...opts.extra }, opts.values)
  const vars = { ...resolveVars(specs, e), ...opts.values }
  return applyVars(x, vars, station, e.self.size)
}

/** Flugplatz-Variablen mit festem Wert auf genau diesen Platz einschränken (siehe resolveExchange, values). */
function pinAirfields(
  specs: Record<string, VarSpec>,
  values: Record<string, Value> | undefined,
): Record<string, VarSpec> {
  if (!values) return specs
  const out = { ...specs }
  for (const [name, v] of Object.entries(values)) {
    const spec = out[name]
    const id = (v.data as { id?: unknown } | undefined)?.id
    if (spec && 'pool' in spec && spec.pool === 'airfields' && typeof id === 'string')
      out[name] = { ...spec, where: { id } }
  }
  return out
}
