/**
 * Beispiel-Funkspruch im Erklärkärtchen des Platzrunden-Schemas (PatternSketch).
 *
 * - Mit Funkspruch in den Inhalten (PatternRadio.exchange): derselbe Funkspruch wie in Lektionen und Übungen, aufgelöst
 *   mit den Werten der Zeichnung – Platz, aktive Piste, Seite der Runde, Richtung und Höhe des Anflugs, Vorfeld als
 *   Standort – und dem Rufzeichen des Durchlaufs. So stimmt die Piste im Funkspruch mit der Zeichnung überein.
 * - Ohne (plain, meist Tower und Lotse): ein einziges Stück (info) aus dem Beispieltext, mit Sprechform für ▶.
 *
 * Erklärung und Beispieltext je Stelle stehen in content/sketches/pattern.yaml (Index: `sketches.pattern`).
 */
import type { Airfield, Exchange, VarSpec } from '../content/schema'
import type { ResolvedExchange } from '../drills/types'
import { resolveExchange } from '../drills/exchange'
import { spokenAltitude, spokenCallsign, spokenRunway } from '../phraseology/spoken'
import { taxiFields } from '../random/taxi'
import { value, type Value } from '../random/template'
import {
  airfieldValue,
  builtinVars,
  formatNumber,
  weatherValue,
  type ResolveEnv,
} from '../random/vars'
import {
  compass8,
  fillPatternCall,
  patternRadio,
  patternText,
  patternVars,
  type PatternAtc,
  type PatternLayout,
  type PatternPos,
  type PatternTexts,
  type PatternVariant,
  type PatternVars,
} from './pattern'

export interface PatternExampleInput {
  pos: PatternPos
  variant: PatternVariant
  atc: PatternAtc
  /** Flugplatz der Zeichnung; mit id (aus den Inhalten) direkt gefunden, sonst über Name und Bahnen. */
  airfield: { id?: string; name: string; runways: readonly string[]; elevationFt?: number }
  layout: Pick<PatternLayout, 'activeEnd' | 'side' | 'approachFrom'>
  /** Werte aus den Props des Schemas (PatternSketch, vars) – ein abweichendes Rufzeichen gilt auch hier. */
  vars?: PatternVars
  /** Ein anderer Funkspruch der Inhalte statt dem der Stelle (Hörprobe einer Übung, z. B. „going around“ im Abflug). */
  exchange?: string
}

/** Höhe beim Anflug wie im Beispieltext ({alt}, patternVars): etwa 2.500 ft über dem Platz, auf volle 500 ft. */
const approachAltitude = (elevationFt = 0) => Math.ceil((elevationFt + 2500) / 500) * 500

/**
 * Rufzeichen als Wert mit Sprechform: aus den Props (Wert oder „Viper 1-1“), sonst das eigene des Durchlaufs (ohne
 * Durchlauf das Beispiel-Rufzeichen von patternVars).
 */
function callsignValue(v: PatternVars[string], env: ResolveEnv | undefined): Value {
  if (v && typeof v === 'object' && 'spoken' in v && typeof v.spoken === 'string') return v as Value
  const text = typeof v === 'string' ? v : v?.text
  const m = text ? /^(.+?) (\d+)-(\d+)$/.exec(text) : null
  if (text && m) return value(text, spokenCallsign(m[1], Number(m[2]), Number(m[3])))
  if (text) return value(text)
  return env ? builtinVars(env.self).callsign : value('Viper 1-1', 'Viper one one')
}

function findAirfield(
  list: readonly Airfield[],
  af: PatternExampleInput['airfield'],
): Airfield | undefined {
  return (
    (af.id ? list.find((a) => a.id === af.id) : undefined) ??
    list.find((a) => a.name === af.name && a.runways.join() === af.runways.join())
  )
}

/** Würfelwerte (oneOf) eines Funkspruchs auf den Eintrag mit dieser Sprechform einschränken – undefined, wenn keiner passt. */
function narrowOneOf(x: Exchange, name: string, spoken: string): VarSpec | undefined {
  const spec = x.vars?.[name]
  if (!spec || !('oneOf' in spec)) return undefined
  const items = spec.oneOf.filter((i) => (typeof i === 'string' ? i : i.spoken) === spoken)
  return items.length ? { ...spec, oneOf: items } : undefined
}

/**
 * Der Funkspruch der Stelle als Beispiel im Kärtchen – undefined, wo hier niemand funkt (silent) oder die Texte des
 * Schemas fehlen. Ohne env (kein Durchlauf) nur als ein Stück aus dem Beispieltext; die Texte kommen dann als
 * Parameter.
 */
export function patternExample(
  input: PatternExampleInput,
  env?: ResolveEnv,
  texts: PatternTexts | undefined = env?.content.sketches.pattern,
): ResolvedExchange | undefined {
  if (!texts) return undefined
  const radio = patternRadio(texts, input.pos, input.variant, input.atc)
  if (!radio.call && !input.exchange) return undefined
  const callsign = callsignValue(input.vars?.callsign, env)
  const runway = input.layout.activeEnd
  const altFt = approachAltitude(input.airfield.elevationFt)
  const exchangeId = input.exchange ?? radio.exchange
  const x = exchangeId ? env?.content.exchanges.get(exchangeId) : undefined

  if (x && env) {
    const rwy = value(runway, spokenRunway(runway))
    const a = findAirfield(env.content.airfields, input.airfield)
    const name = input.airfield.name
    const af = a
      ? airfieldValue(a, env.rng, env.content, env.phraseology)
      : value(name, name, { name: value(name) })
    const wx = a
      ? weatherValue({ weather: true, airfield: 'af', wind: 'any', sky: 'vmc' }, env.rng, a).value
      : value('—')
    // Werte der Zeichnung; der Platz behält seine Daten (id), damit abhängige Variablen zu ihm passen. Die Rollwege
    // folgen der Bahn der Zeichnung.
    const taxi: Partial<ReturnType<typeof taxiFields>> = a ? taxiFields(a, runway) : {}
    const drawn: Record<string, Value> = {
      af: { ...af, fields: { ...af.fields, runway: rwy, ...taxi } },
      wx: {
        ...wx,
        fields: { ...wx.fields, runway: rwy, ...(taxi.taxi ? { taxi: taxi.taxi } : {}) },
      },
      alt: formatNumber('altitude', altFt),
    }
    const want: Record<string, string> = {
      side: input.layout.side,
      dir: compass8(input.layout.approachFrom),
      // Vor dem Rollen steht man im Schema auf dem Vorfeld
      spot: 'on the ramp',
    }
    const extra: Record<string, VarSpec> = {}
    const values: Record<string, Value> = { callsign }
    for (const [k, spoken] of Object.entries(want)) {
      const spec = x.vars?.[k]
      if (!spec) continue
      // Als Himmelsrichtung gewürfelt: die Richtung der Zeichnung, mit den deutschen Feldern (.de, .lich)
      if (k === 'dir' && 'number' in spec && spec.number === 'cardinal') {
        values[k] = formatNumber('cardinal', input.layout.approachFrom)
        continue
      }
      const narrowed = narrowOneOf(x, k, spoken)
      if (narrowed) extra[k] = narrowed
      else values[k] = value(spoken)
    }
    for (const [k, v] of Object.entries(drawn)) if (x.vars?.[k]) values[k] = v
    return resolveExchange(x, env, { extra, values })
  }

  if (!radio.call) return undefined
  // Ohne Funkspruch in den Inhalten: der Beispieltext als ein Stück, geschrieben und gesprochen
  const vars: PatternVars = {
    ...patternVars(input.airfield.name, input.layout, input.airfield.elevationFt),
    ...input.vars,
  }
  const pilot = radio.by !== 'atc'
  const text = fillPatternCall(radio.call, { ...vars, callsign: callsign.text })
  const spoken = fillPatternCall(radio.call, {
    ...vars,
    callsign: callsign.spoken,
    runway: spokenRunway(runway),
    alt: spokenAltitude(altFt),
  })
  return {
    id: `pattern:${input.variant}:${input.pos}:${input.atc}`,
    title: patternText(input.pos, input.variant).de,
    layer: 'core',
    transmissions: [
      {
        speaker: pilot ? callsign.text : `${input.airfield.name} Tower`,
        you: pilot,
        channel: 'radio',
        segments: [{ text, role: 'info', spoken }],
      },
    ],
  }
}
