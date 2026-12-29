/**
 * Macht aus Inhalts-Definitionen (mit Platzhaltern) konkrete, gewürfelte Funksprüche, Übungen und Szenarien.
 */
import type { Aircraft, Airfield, Drill, Scenario, Sim, Transmission } from '../content/schema'
import type { Rng } from '../random/rng'
import { fillTemplate, type Value } from '../random/template'
import { resolveVars, type ResolveEnv } from '../random/vars'
import type { GeoPicture } from '../random/geo'
import type { ChartData } from '../charts/chart'
import { patternSceneOf, resolvePatternScene, sketchWind } from '../charts/block'
import { patternMeta, type PatternPos, type PatternSide } from '../charts/pattern'
import { patternExample } from '../charts/pattern-example'
import { t } from '../i18n'
import { normalizeTokens } from '../phraseology/normalize'
import { runGenerator } from './generators'
import { initialOrder } from './match'
import type {
  HearProbe,
  MemorySet,
  PatternScene,
  RadioTaskFrame,
  ResolvedDrill,
  ResolvedExchange,
  ResolvedScenario,
  ResolvedSegment,
  ScenarioSketch,
  WhereMap,
} from './types'
import type { RadioStation } from '../scoring/tune'
import { isFillerText, misplacedIssue, orderMatters } from '../scoring/score'
import type { CasArea } from '../random/cas'
import { nineLineFields } from '../scoring/nineline'
import {
  applyVars,
  chooseStation,
  envForPool,
  envForStation,
  filler,
  readabilityOf,
  resolveExchange,
  transmission,
  whenHolds,
  type Fill,
} from './exchange'

// Funkspruch würfeln (exchange.ts) – hier weiter erreichbar wie bisher
export { chooseStation, envForPool, envForStation, readabilityOf, resolveExchange, whenHolds }

function defaultTransmission(x: ResolvedExchange, index: number | undefined): number {
  if (index !== undefined) return index
  const i = x.transmissions.findIndex((t) => t.you && !t.skip)
  return i >= 0 ? i : 0
}

/**
 * Standard-Auftrag, wenn du auf Gehörtes reagierst – gleich, ob Funken oder Schweigen richtig ist. So verrät der Auftrag
 * die Antwort nicht.
 */
export const reactPrompt = () => t('feedback.task.react')
/** Standard-Auftrag, wenn du selbst zuerst funkst (vorher ist niemand zu hören). */
export const ownCallPrompt = () => t('feedback.task.ownCall')

/** Ist vor deinem Zug eine andere Station zu hören? Geprüft werden die ersten `heard` sichtbaren Übertragungen. */
function hearsOthers(x: ResolvedExchange, heard: number): boolean {
  return x.transmissions
    .filter((t) => !t.skip)
    .slice(0, heard)
    .some((t) => !t.you)
}

const same = (a: string, b: string) => normalizeTokens(a).join(' ') === normalizeTokens(b).join(' ')

/**
 * Bausteine eines Baukastens: Lösung plus Störbausteine, gemischt. Störbausteine, die einem Teil der Lösung oder
 * einer seiner Varianten (`alt`) gleichen, fallen weg, ebenso doppelte. Mit `pick` zieht jeder Durchlauf so viele aus
 * dem Pool – wer die Übung wiederholt, sieht andere. Ohne `pick` kommen alle (und der Wurf bleibt wie bisher).
 */
function buildTiles(
  segments: readonly BuildSegment[],
  pool: readonly string[],
  pick: number | undefined,
  rng: Rng,
) {
  const distractors: string[] = []
  for (const d of pool) {
    if (segments.some((s) => tileMatches(d, s)) || distractors.some((x) => same(x, d))) continue
    distractors.push(d)
  }
  const chosen = pick === undefined ? distractors : rng.sample(distractors, pick)
  return rng
    .shuffle([...segments.map((s) => s.text), ...chosen])
    .map((text, i) => ({ key: `t${i}`, text }))
}

/** Funkspruch + Variablen einer Übung auflösen (Übungs-Variablen überschreiben die des Funkspruchs). */
function withCall(drill: Drill & { call?: string; as?: string }, env: ResolveEnv) {
  const x = drill.call ? env.content.exchanges.get(drill.call) : undefined
  if (drill.call && !x) throw new Error(`Funkspruch "${drill.call}" fehlt`)
  const station = x ? chooseStation(x, drill.as, env.rng) : undefined
  const e = envForStation(envForPool(env, drill.callsignPool ?? x?.callsignPool), station)
  const vars = resolveVars({ ...x?.vars, ...drill.vars }, e)
  return {
    x,
    vars,
    exchange: x ? applyVars(x, vars, station, e.self.size) : undefined,
    f: filler(vars),
  }
}

/**
 * Quelle einer Merk-Übung auflösen: gehörter Funkspruch und Readback mit denselben Variablen (Übungs-Variablen
 * überschreiben die der Funksprüche), damit der Readback zu dem passt, was man gehört hat.
 */
function memorySet(
  drill: Extract<Drill, { type: 'memory' }>,
  src: Extract<Drill, { type: 'memory' }>['few'],
  env: ResolveEnv,
): { set: MemorySet; vars: Record<string, Value> } {
  const hx = env.content.exchanges.get(src.call)
  const ax = src.answerCall ? env.content.exchanges.get(src.answerCall) : hx
  if (!hx || !ax) throw new Error(`Funkspruch "${!hx ? src.call : src.answerCall}" fehlt`)
  const e = envForPool(env, drill.callsignPool ?? hx.callsignPool ?? ax.callsignPool)
  const vars = resolveVars({ ...hx.vars, ...(ax !== hx ? ax.vars : {}), ...drill.vars }, e)
  const exchange = applyVars(hx, vars, undefined, e.self.size)
  const answerExchange = ax === hx ? exchange : applyVars(ax, vars, undefined, e.self.size)
  const heard = Array.isArray(src.heard) ? src.heard : [src.heard]
  const last = Math.max(...heard)
  const answer =
    src.answer ??
    (ax === hx
      ? exchange.transmissions.findIndex((t, i) => i > last && t.you && !t.skip)
      : answerExchange.transmissions.findIndex((t) => t.you && !t.skip))
  const f = filler(vars)
  const frame = radioFrame(
    { ...drill, situation: src.situation ?? drill.situation },
    exchange,
    f,
    vars,
  )
  return {
    set: {
      ...frame,
      self: frame.self ?? vars.callsign?.text,
      exchange,
      heard,
      answerExchange,
      answer,
    },
    vars,
  }
}

/** Hörprobe einer Auswahl- oder Freitext-Übung (nur mit `call`). */
function hearOf(
  drill: { call?: string; transmission?: number; noAudio?: string },
  exchange: ResolvedExchange | undefined,
  f: Fill,
): HearProbe | undefined {
  if (!drill.call || !exchange) return undefined
  return {
    exchange,
    transmission: drill.transmission ?? 0,
    noAudio: drill.noAudio && f.de(drill.noAudio),
  }
}

/**
 * Hörprobe einer pattern-tap-Übung: der Funkspruch der Stelle (wie im Erklärkärtchen des Schemas, pattern-example.ts)
 * mit Platz und Piste der Zeichnung. Funkt ein anderer Pilot, bekommt er ein eigenes Rufzeichen aus dem Pool, und
 * seine Übertragung ist nicht „Du“. Piste, Seite und Anflugrichtung kommen aus patternMeta – ohne die Zeichnung, deren
 * Suche (kreuzende Bahnen) hier beim Würfeln aller Übungen vorab nur Zeit kostete.
 */
function patternHear(
  drill: Extract<Drill, { type: 'pattern-tap' }>,
  side: PatternSide,
  spot: { at: PatternPos; call?: string },
  scene: PatternScene,
  env: ResolveEnv,
  own: string | undefined,
): HearProbe {
  const layout = patternMeta({
    runways: scene.airfield.runways,
    runway: scene.runway,
    side,
    variant: drill.variant,
  })
  let other: string | undefined
  if (drill.from === 'other') {
    const ownName = own?.replace(/ \d+-\d+$/, '')
    const names = (env.content.callsigns.fighter ?? []).filter(
      (n) => n !== ownName && !/\d/.test(n),
    )
    other = `${env.rng.pick(names.length ? names : ['Viper'])} ${env.rng.int(2, 9)}-1`
  }
  const x = patternExample(
    {
      pos: spot.at,
      variant: drill.variant,
      atc: drill.atc,
      airfield: scene.airfield,
      layout,
      vars: other ? { callsign: other } : undefined,
      exchange: spot.call,
    },
    env,
  )
  if (!x) throw new Error(`Übung "${drill.id}": An der Stelle "${spot.at}" funkt niemand`)
  const exchange: ResolvedExchange = other
    ? {
        ...x,
        transmissions: x.transmissions.map((t) =>
          t.you ? { ...t, you: false, speaker: other } : t,
        ),
      }
    : x
  const transmission = exchange.transmissions.findIndex(
    (t) => !t.skip && (other ? t.speaker === other : t.you),
  )
  return { exchange, transmission: Math.max(0, transmission) }
}

/** Rahmenleiste und Lage (call, build, cloze): Rufzeichen, Ort, Funk – Ort und Funk der Übung ersetzen die des Funkspruchs. */
function radioFrame(
  drill: { situation?: string; place?: string; freq?: string; self?: string },
  x: ResolvedExchange,
  f: Fill,
  vars: Record<string, Value>,
): RadioTaskFrame {
  return {
    self: drill.self ? f(drill.self) : vars.callsign?.text,
    place: drill.place ? f.de(drill.place) : x.place,
    freq: drill.freq ? f(drill.freq) : x.freq,
    situation: drill.situation && f.de(drill.situation),
  }
}

// ---------------------------------------------------------------------------
// Übungen
// ---------------------------------------------------------------------------

export function resolveDrill(drill: Drill, env: ResolveEnv): ResolvedDrill {
  const { rng } = env
  switch (drill.type) {
    case 'choice': {
      const { f, exchange } = withCall(drill, env)
      const order = drill.shuffle
        ? rng.shuffle(drill.options.map((_, i) => i))
        : drill.options.map((_, i) => i)
      const answers = Array.isArray(drill.answer) ? drill.answer : [drill.answer]
      return {
        kind: 'choice',
        id: drill.id,
        prompt: f.de(drill.prompt),
        explain: drill.explain && f.de(drill.explain),
        options: order.map((i) => f.de(drill.options[i])),
        correct: answers.map((a) => order.indexOf(a)).sort((a, b) => a - b),
        multi: Array.isArray(drill.answer),
        hear: hearOf(drill, exchange, f),
      }
    }
    case 'match': {
      const { f } = withCall(drill, env)
      const pairs = rng.shuffle(drill.pairs)
      // Rechts liegt von Anfang an neben jeder Zeile eine Karte – höchstens eine davon schon richtig
      const rightOrder = initialOrder(pairs.length, rng)
      return {
        kind: 'match',
        id: drill.id,
        prompt: f.de(drill.prompt),
        explain: drill.explain && f.de(drill.explain),
        left: pairs.map((p) => f.de(p[0])),
        right: rightOrder.map((i) => f.de(pairs[i][1])),
        solution: pairs.map((_, i) => rightOrder.indexOf(i)),
      }
    }
    case 'build':
    case 'anatomy':
    case 'cloze': {
      const { exchange, f, vars } = withCall(drill, env)
      const transmission = defaultTransmission(exchange!, drill.transmission)
      const base = {
        id: drill.id,
        explain: drill.explain && f.de(drill.explain),
        exchange: exchange!,
        transmission,
      }
      const frame = drill.type === 'anatomy' ? {} : radioFrame(drill, exchange!, f, vars)
      if (drill.type === 'anatomy')
        return { ...base, kind: 'anatomy', prompt: f.de(drill.prompt), target: drill.target }
      if (drill.type === 'cloze') {
        return {
          ...base,
          ...frame,
          kind: 'cloze',
          prompt: f.de(drill.prompt ?? t('feedback.task.cloze')),
          blanks: [...drill.blanks].sort((a, b) => a - b),
        }
      }
      const segments = exchange!.transmissions[transmission].segments
      const solution = segments.map((s) => s.text)
      const tiles = buildTiles(segments, drill.distractors.map(f), drill.pick, rng)
      return {
        ...base,
        ...frame,
        kind: 'build',
        prompt: f.de(drill.prompt ?? t('feedback.task.build')),
        tiles,
        solution,
      }
    }
    case 'memory': {
      const few = memorySet(drill, drill.few, env)
      const many = memorySet(drill, drill.many, env)
      const f = filler(few.vars)
      return {
        kind: 'memory',
        id: drill.id,
        prompt: f.de(drill.prompt),
        explain: drill.explain && f.de(drill.explain),
        few: few.set,
        many: many.set,
        level: drill.level,
      }
    }
    case 'call': {
      const { exchange, f, vars } = withCall(drill, env)
      const x = exchange!
      const base = radioFrame(drill, x, f, vars)
      const frame = { ...base, self: base.self ?? vars.callsign.text }
      const visible = x.transmissions.filter((t) => !t.skip).length
      if (drill.expect === 'silence') {
        return {
          ...frame,
          kind: 'call',
          id: drill.id,
          prompt: f.de(drill.prompt ?? reactPrompt()),
          explain: drill.explain && f.de(drill.explain),
          exchange: x,
          transmission: null,
          heard: drill.show ?? x.transmissions.length,
          expect: 'silence',
          hint: drill.hint && f.de(drill.hint),
        }
      }
      const t = defaultTransmission(x, drill.transmission)
      const heard = Math.min(drill.show ?? t, visible)
      return {
        ...frame,
        kind: 'call',
        id: drill.id,
        prompt: f.de(drill.prompt ?? (hearsOthers(x, heard) ? reactPrompt() : ownCallPrompt())),
        explain: drill.explain && f.de(drill.explain),
        exchange: x,
        transmission: t,
        heard,
        expect: 'call',
        hint: drill.hint && f.de(drill.hint),
      }
    }
    case 'plot': {
      const { exchange, vars, f } = withCall(drill, env)
      const picture = vars[drill.geo]?.data as GeoPicture | undefined
      if (!picture) throw new Error(`Übung "${drill.id}": geo-Variable "${drill.geo}" fehlt`)
      return {
        kind: 'plot',
        id: drill.id,
        prompt: f.de(drill.prompt),
        explain: drill.explain && f.de(drill.explain),
        mode: drill.mode,
        picture,
        group: Math.min(drill.group, picture.groups.length) - 1,
        context: drill.context && f.de(drill.context),
        exchange,
        bearingTolerance: drill.bearingTolerance,
        rangeTolerance: drill.rangeTolerance,
      }
    }
    case 'chart-tap': {
      const { vars, f } = withCall(drill, env)
      const chart = vars[drill.chart]?.data as ChartData | undefined
      if (!chart) throw new Error(`Übung "${drill.id}": Karten-Variable "${drill.chart}" fehlt`)
      const targets = (Array.isArray(drill.target) ? drill.target : [drill.target]).map((t) =>
        t === 'rwy:active' ? `rwy:${chart.activeEnd}` : t,
      )
      return {
        kind: 'chart-tap',
        id: drill.id,
        prompt: f.de(drill.prompt),
        explain: drill.explain && f.de(drill.explain),
        chart,
        targets,
      }
    }
    case 'pattern-tap': {
      const { vars, f } = withCall(drill, env)
      // Flugplatz-Variable der Übung (Piste aus ihrem Wetter), sonst Flugplatz-ID oder gewürfelt
      const af = drill.airfield ? vars[drill.airfield] : undefined
      let scene: PatternScene
      if (af?.data) {
        const wx = Object.entries(drill.vars ?? {}).find(
          ([, s]) => 'weather' in s && s.airfield === drill.airfield,
        )?.[0]
        scene = patternSceneOf(af, wx ? vars[wx] : undefined)
      } else scene = resolvePatternScene(drill.airfield, env)
      const side = drill.side === 'any' ? env.rng.pick(['left', 'right'] as const) : drill.side
      // Hörprobe: eine der Stellen würfeln, ihr Funkspruch steht über dem Schema
      const heard = drill.hear ? env.rng.pick(drill.hear) : undefined
      const spot = typeof heard === 'string' ? { at: heard } : heard
      const targets = spot
        ? [spot.at]
        : [
            ...new Set(
              Array.isArray(drill.target) ? drill.target : drill.target ? [drill.target] : [],
            ),
          ]
      const explain = spot?.explain ?? drill.explain
      return {
        kind: 'pattern-tap',
        id: drill.id,
        prompt: f.de(drill.prompt),
        explain: explain && f.de(explain),
        scene,
        variant: drill.variant,
        side,
        atc: drill.atc,
        targets,
        multi: targets.length > 1,
        callsign: vars.callsign?.text ?? '',
        ...(spot && { hear: patternHear(drill, side, spot, scene, env, vars.callsign?.text) }),
      }
    }
    case 'sequence': {
      const { exchange, f } = withCall(drill, env)
      const items = exchange
        ? (drill.transmissions ?? exchange.transmissions.map((_, i) => i))
            .filter((ti) => !exchange.transmissions[ti].skip)
            .map((ti) => {
              const tx = exchange.transmissions[ti]
              return {
                key: `s${ti}`,
                label: tx.segments.map((s) => s.text).join(', '),
                speaker: tx.you ? t('feedback.task.you') : tx.speaker,
                t: tx,
              }
            })
        : (drill.items ?? []).map((text, i) => ({ key: `s${i}`, label: f.de(text) }))
      return {
        kind: 'sequence',
        id: drill.id,
        prompt: f.de(drill.prompt),
        explain: drill.explain && f.de(drill.explain),
        exchange,
        items: rng.shuffle(items),
        solution: items.map((i) => i.key),
      }
    }
    case 'form': {
      const { x, exchange, f, vars } = withCall(drill, env)
      return {
        kind: 'form',
        id: drill.id,
        prompt: f.de(drill.prompt),
        explain: drill.explain && f.de(drill.explain),
        context: drill.context && f.de(drill.context),
        chart: drill.chart ? (vars[drill.chart]?.data as ChartData | undefined) : undefined,
        exchange,
        transmission: x
          ? (drill.transmission ?? (x.transmissions.length === 1 ? 0 : undefined))
          : undefined,
        fields: drill.fields.map((fl) => ({
          label: f.de(fl.label),
          accept: fl.accept.map(f),
          placeholder: fl.placeholder && f(fl.placeholder),
        })),
      }
    }
    case 'input': {
      const { f, exchange } = withCall(drill, env)
      return {
        kind: 'input',
        id: drill.id,
        prompt: f.de(drill.prompt),
        explain: drill.explain && f.de(drill.explain),
        hear: hearOf(drill, exchange, f),
        accept: drill.accept.map(f),
        hint: drill.hint && f.de(drill.hint),
        placeholder: drill.placeholder && f(drill.placeholder),
      }
    }
    case 'nineline': {
      const x = env.content.exchanges.get(drill.call)
      if (!x) throw new Error(`Funkspruch "${drill.call}" fehlt`)
      const rb = drill.readback ? env.content.exchanges.get(drill.readback) : undefined
      const e = envForPool(env, drill.callsignPool ?? x.callsignPool ?? rb?.callsignPool)
      const specs = { ...x.vars, ...rb?.vars, ...drill.vars }
      const vars = resolveVars(specs, e)
      const f = filler(vars)
      const areaName = drill.area ?? Object.keys(specs).find((k) => 'casArea' in specs[k])
      const area = areaName ? (vars[areaName]?.data as CasArea | undefined) : undefined
      if (!area) throw new Error(`Übung "${drill.id}": casArea-Variable fehlt`)
      let exchange = applyVars(x, vars, undefined, e.self.size)
      let readback = rb ? applyVars(rb, vars, undefined, e.self.size) : undefined
      // Brief und Readback im selben Funkspruch (z. B. 5-Line): Der Brief endet vor dem eigenen Readback
      if (readback && rb === x) {
        const idx = defaultTransmission(readback, undefined)
        exchange = { ...exchange, transmissions: exchange.transmissions.slice(0, idx) }
        readback = { ...readback, transmissions: readback.transmissions.slice(idx) }
      }
      if (readback) readback = withExtras(readback, exchange)
      const fiveline = drill.format === 'fiveline'
      return {
        kind: 'nineline',
        id: drill.id,
        prompt: f.de(
          drill.prompt ?? t(fiveline ? 'feedback.task.fiveLine' : 'feedback.task.nineLine'),
        ),
        explain: drill.explain && f.de(drill.explain),
        format: drill.format,
        exchange,
        fields: nineLineFields(
          area,
          drill.format,
          drill.fields,
          exchange.transmissions.find((t) => !t.you)?.speaker,
        ),
        area,
        readback: readback
          ? { exchange: readback, transmission: defaultTransmission(readback, undefined) }
          : undefined,
        reveal: drill.reveal,
        sketch: drill.sketch,
        self: vars.callsign.text,
      }
    }
    case 'generated': {
      const resolved = runGenerator(drill.generator, drill.params, env)
      return {
        ...resolved,
        id: drill.id,
        prompt: drill.prompt
          ? fillTemplate(drill.prompt, resolveVars(drill.vars, env), 'de')
          : resolved.prompt,
        explain: drill.explain ?? resolved.explain,
      }
    }
  }
}

/**
 * Readback zum 9-Line: Was der JTAC sonst noch gesagt hat (IP, Kurs, Freunde …), darf man zurücklesen. Es hängt als
 * optionaler Teil an beliebiger Stelle an – dann zählt es nicht als Fehler, und die Übung meldet es als „zusätzlich“.
 */
function withExtras(rb: ResolvedExchange, brief: ResolvedExchange): ResolvedExchange {
  const idx = defaultTransmission(rb, undefined)
  const own = rb.transmissions[idx]
  if (!own) return rb
  const key = (t: string) => normalizeTokens(t).join(' ')
  const have = new Set(own.segments.map((s) => key(s.text)))
  const extras = brief.transmissions
    .filter((t) => !t.you && !t.skip)
    .flatMap((t) => t.segments)
    .filter(
      (s) =>
        ['value', 'position', 'info', 'instruction'].includes(s.role) && !have.has(key(s.text)),
    )
    .filter((s, i, all) => all.findIndex((o) => key(o.text) === key(s.text)) === i)
    .map((s) => ({
      text: s.text,
      role: s.role,
      note: t('feedback.task.optionalReadback', s.note),
      optional: true,
      free: true,
    }))
  const transmissions = rb.transmissions.map((t, i) =>
    i === idx ? { ...t, segments: [...t.segments, ...extras] } : t,
  )
  return { ...rb, transmissions }
}

// ---------------------------------------------------------------------------
// Szenarien
// ---------------------------------------------------------------------------

export function resolveScenario(sc: Scenario, env: ResolveEnv): ResolvedScenario {
  const e = envForStation(envForPool(env, sc.callsignPool), sc.as)
  const vars = resolveVars(sc.vars, e)
  const f = filler(vars)
  const size = e.self.size ?? 4
  const tr = (t: Transmission) => transmission(t, f, sc.as, false, size)
  const visible = (list: Transmission[]) => list.map(tr).filter((t) => !t.skip)

  // Ort fortschreiben: Ein Schritt mit `place` gilt, bis ein späterer einen neuen nennt
  let place = sc.place && f.de(sc.place)
  const steps = sc.steps.map((st) => {
    if (st.place) place = f.de(st.place)
    const you = st.you
      ? (() => {
          const t = { ...tr(st.you.transmission), you: true }
          const solution = t.segments.map((s) => s.text)
          const tiles = buildTiles(t.segments, st.you.distractors.map(f), st.you.pick, env.rng)
          const full = solution.join(', ')
          const options = env.rng.shuffle([full, ...(st.you.wrong ?? []).map(f)])
          return {
            mode: st.you.mode,
            transmission: t,
            tiles,
            options,
            correct: options.indexOf(full),
            hint: st.you.hint && f.de(st.you.hint),
          }
        })()
      : undefined
    return {
      stage: f.de(st.stage),
      tune: st.tune
        ? {
            name: f(st.tune.name),
            freq: f(st.tune.freq),
            ...(st.tune.alsoFreq && f(st.tune.alsoFreq) ? { alsoFreq: f(st.tune.alsoFreq) } : {}),
            channel: st.tune.channel && f(st.tune.channel),
            where: fillWhere(st.tune.where, f.de) ?? fillWhere(sc.kneeboard?.where, f.de),
          }
        : undefined,
      situation: st.situation && f.de(st.situation),
      task: st.task && f.de(st.task),
      place,
      freq: st.freq && f(st.freq),
      pos: st.pos,
      hear: visible(st.hear),
      you,
      silence: st.silence,
      decode: st.decode
        ? (() => {
            const area = vars[st.decode.area]?.data as CasArea
            const observer = st.hear.length ? f(st.hear[0].speaker) : undefined
            return {
              format: st.decode.format,
              area,
              fields: nineLineFields(area, st.decode.format, st.decode.fields, observer),
            }
          })()
        : undefined,
      form: st.form
        ? {
            prompt: f.de(st.form.prompt),
            chart: st.form.chart ? (vars[st.form.chart]?.data as ChartData | undefined) : undefined,
            fields: st.form.fields.map((fl) => ({
              label: f.de(fl.label),
              accept: fl.accept.map(f),
              placeholder: fl.placeholder && f(fl.placeholder),
            })),
          }
        : undefined,
      sketch: st.sketch ? resolveSketch(st.sketch) : undefined,
      reply: visible(st.reply),
      explain: st.explain && f.de(st.explain),
      critical: st.critical,
    }
  })

  function resolveSketch(spec: NonNullable<typeof sc.sketch>): ScenarioSketch | undefined {
    const af = vars[spec.airfield]
    const wx = spec.weather ? vars[spec.weather] : undefined
    if (!af?.data) return undefined
    return {
      airfield: af.data as Airfield,
      runway: af.fields?.runway?.text,
      wind: sketchWind(wx),
      kind: spec.kind,
      ...(spec.kind === 'pattern'
        ? { variant: spec.variant ?? 'rect', side: spec.side ?? 'left', atc: spec.atc ?? 'none' }
        : {}),
    }
  }
  const sketch: ResolvedScenario['sketch'] = sc.sketch ? resolveSketch(sc.sketch) : undefined
  // Alle Comm-Plan-Stationen (für „falsche Frequenz erwischt“) und das Kneeboard
  const commplanVar = Object.entries(sc.vars ?? {}).find(([, spec]) => 'commplan' in spec)?.[0]
  const cpFields = commplanVar ? (vars[commplanVar]?.fields ?? {}) : {}
  const station = (k: string) => {
    const s = cpFields[k]?.fields
    return s ? { name: s.name.text, channel: s.channel.text, freq: s.freq.text } : null
  }
  const stations: RadioStation[] = Object.keys(cpFields)
    .map(station)
    .filter((s): s is NonNullable<typeof s> => !!s)

  let kneeboard: ResolvedScenario['kneeboard']
  const kb = sc.kneeboard
  if (kb) {
    const kbFields = kb.commplan ? (vars[kb.commplan]?.fields ?? {}) : {}
    const keys = kb.stations ?? Object.keys(kbFields)
    const kbStations = keys
      .map((k) => kbFields[k]?.fields)
      .filter((s): s is NonNullable<typeof s> => !!s)
      .map((s) => ({ name: s.name.text, channel: s.channel.text, freq: s.freq.text }))
    const afv = kb.airfield ? vars[kb.airfield] : undefined
    const a = afv?.data as Airfield | undefined
    // Kneeboard-Zeilen auf Englisch wie auf einer echten Comm Card (die Hilfe drumherum bleibt deutsch)
    const airfieldRows = a
      ? [
          { label: 'Airfield', value: `${a.name}${a.icao ? ` (${a.icao})` : ''}` },
          { label: 'Elevation', value: afv!.fields?.elevation?.text ?? 'unknown' },
          { label: 'Runways', value: a.runways.join(', ') },
          ...(a.tacan ? [{ label: 'TACAN', value: a.tacan }] : []),
          ...(a.ils ? [{ label: 'ILS', value: a.ils }] : []),
        ]
      : []
    kneeboard = {
      title: kb.title ? f(kb.title) : 'Comm Card',
      stations: kbStations,
      airfieldRows,
      rows: kb.rows.map((r) => ({ label: f(r.label), value: f(r.value) })),
      chart: kb.chart ? (vars[kb.chart]?.data as ChartData | undefined) : undefined,
      where: fillWhere(kb.where, f.de),
    }
  }
  return {
    id: sc.id,
    title: f.de(sc.title),
    summary: f.de(sc.summary),
    self: e.self,
    ...(sc.self ? { selfLabel: f(sc.self) } : {}),
    steps,
    sketch,
    kneeboard,
    stations,
  }
}

function fillWhere(
  where: Partial<Record<string, string>> | undefined,
  f: (t: string) => string,
): WhereMap | undefined {
  if (!where) return undefined
  const out: WhereMap = {}
  for (const [k, v] of Object.entries(where)) if (v) out[k as keyof WhereMap] = f(v)
  return Object.keys(out).length ? out : undefined
}

// ---------------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------------

/** Prüft eine Baukasten-Lösung streng gegen die Musterreihenfolge (Texte in Reihenfolge). */
export function checkBuild(answer: readonly string[], solution: readonly string[]): boolean {
  return answer.length === solution.length && answer.every((a, i) => same(a, solution[i]))
}

/** Was der Baukasten von einem Teil des Funkspruchs braucht. */
export type BuildSegment = Pick<
  ResolvedSegment,
  'text' | 'role' | 'alt' | 'free' | 'optional' | 'critical'
>

/**
 * Bewertung eines gewählten Bausteins: `ok`, `moved` (steht woanders als in der Musterlösung), `extra` (gehört nicht
 * in den Funkspruch) oder `duplicate` (derselbe Teil zum zweiten Mal, z. B. als Variante).
 */
export type BuildTileStatus = 'ok' | 'moved' | 'extra' | 'duplicate'

export interface BuildCheck {
  correct: boolean
  /** Je gewählter Baustein, in der Reihenfolge der Antwort: zugeordneter Teil (Index) und Bewertung. */
  tiles: { segment: number | null; status: BuildTileStatus }[]
  /** Pflichtteile, die fehlen. */
  missing: number[]
  /** Optionale Teile, die weggelassen wurden. */
  skipped: number[]
  /** Mindestens ein Baustein steht woanders als in der Musterlösung (bei richtiger Antwort: „auch richtig, üblicher ist …“). */
  reordered: boolean
  /** Hinweise für die Anzeige, je Fehler einer – wie bei der Funkspruch-Bewertung. */
  issues: string[]
}

/** Passt der Text eines Bausteins zu einem Teil – wörtlich oder als gleichwertige Formulierung (`alt`)? */
export function tileMatches(text: string, seg: Pick<BuildSegment, 'text' | 'alt'>): boolean {
  return same(seg.text, text) || (seg.alt ?? []).some((a) => same(a, text))
}

/**
 * Baukasten-Antwort nach denselben Regeln wie ein getippter Funkspruch (`scoreCall`):
 * - Teile mit `free` dürfen an beliebiger Stelle stehen („request startup, information Golf“).
 * - Varianten (`alt`) gelten wie der Text.
 * - Optionale Teile dürfen fehlen.
 * - Die Reihenfolge ist Pflicht nur für den Aufbau – erst wen du rufst, dann wer du bist (`orderMatters`). Steht ein
 *   anderer Teil woanders als in der Musterlösung, ist die Antwort richtig, mit Hinweis auf die übliche Reihenfolge.
 * Falsch sind überzählige Bausteine (Störbausteine), fehlende Pflichtteile und ein falscher Aufbau.
 */
export function evaluateBuild(
  answer: readonly string[],
  segments: readonly BuildSegment[],
  roleLabel: (role: string) => string = (r) => r,
): BuildCheck {
  const taken = segments.map(() => false)
  const tiles: BuildCheck['tiles'] = answer.map((text) => {
    const candidates = segments.map((_, i) => i).filter((i) => tileMatches(text, segments[i]))
    if (candidates.length === 0) return { segment: null, status: 'extra' }
    const open = candidates.find((i) => !taken[i])
    if (open === undefined) return { segment: candidates[0], status: 'duplicate' }
    taken[open] = true
    return { segment: open, status: 'ok' }
  })

  // Reihenfolge: Die längste Folge von Bausteinen in Musterreihenfolge bleibt stehen, die übrigen gelten als verschoben.
  // Adressat und Rufzeichen wiegen schwerer – verschoben ist dann eher eine Ergänzung als der Aufbau.
  const placed = tiles.filter((t) => t.status === 'ok' && !segments[t.segment!].free)
  const weight = (t: (typeof placed)[number]): number =>
    orderMatters(segments[t.segment!], segments) ? 100 : 1
  const best = placed.map(weight)
  const prev = placed.map(() => -1)
  for (let b = 0; b < placed.length; b++) {
    for (let a = 0; a < b; a++) {
      if (placed[a].segment! < placed[b].segment! && best[a] + weight(placed[b]) > best[b]) {
        best[b] = best[a] + weight(placed[b])
        prev[b] = a
      }
    }
  }
  let end = -1
  for (let k = 0; k < placed.length; k++) if (end < 0 || best[k] > best[end]) end = k
  const keep = new Set<number>()
  for (let k = end; k >= 0; k = prev[k]) keep.add(k)
  placed.forEach((t, k) => {
    if (!keep.has(k)) t.status = 'moved'
  })

  const missing = segments.map((_, i) => i).filter((i) => !taken[i] && !segments[i].optional)
  const skipped = segments.map((_, i) => i).filter((i) => !taken[i] && segments[i].optional)
  const issues: string[] = []
  const role = (i: number) => roleLabel(segments[i].role)
  tiles.forEach((tile, pos) => {
    const said = answer[pos]
    if (tile.status === 'extra')
      issues.push(
        isFillerText(said)
          ? t('feedback.score.fillers', [said])
          : t('feedback.build.notPart', said),
      )
    if (tile.status === 'duplicate')
      issues.push(
        t('feedback.build.duplicate', said, segments[tile.segment!].text, role(tile.segment!)),
      )
  })
  for (const i of missing)
    issues.push(t('feedback.score.missing', !!segments[i].critical, segments[i].text, role(i)))
  for (const tile of tiles)
    if (tile.status === 'moved') issues.push(misplacedIssue(tile.segment!, segments, roleLabel))
  for (const i of skipped) issues.push(t('feedback.build.skipped', segments[i].text, role(i)))

  const correct =
    missing.length === 0 &&
    tiles.every(
      (t) =>
        t.status === 'ok' ||
        (t.status === 'moved' && !orderMatters(segments[t.segment!], segments)),
    )
  return {
    correct,
    tiles,
    missing,
    skipped,
    reordered: tiles.some((t) => t.status === 'moved'),
    issues,
  }
}

const ABBREVIATIONS = new Set([
  'bzw',
  'ca',
  'nr',
  'vgl',
  'ggf',
  'usw',
  'inkl',
  'evtl',
  'etc',
  'abs',
  'kap',
  'ff',
  'sog',
])

/** Erklärtext in Sätze teilen – ohne an Abkürzungen („z. B.“, „bzw.“) zu trennen. */
function sentences(text: string): string[] {
  const out: string[] = []
  let start = 0
  const re = /[.!?]["“)*_]*\s+/g
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const before = text.slice(start, m.index)
    const word = /([\p{L}]+)$/u.exec(before)?.[1] ?? ''
    if (word.length === 1 || ABBREVIATIONS.has(word.toLowerCase())) continue
    out.push(text.slice(start, m.index + m[0].length).trim())
    start = m.index + m[0].length
  }
  if (start < text.length) out.push(text.slice(start).trim())
  return out.filter(Boolean)
}

/**
 * Erklärung einer Baukasten-Übung nach einer falschen Antwort: Sätze, die einen Störbaustein zitieren, den man gar
 * nicht gewählt hat („„request taxi“ wäre der nächste Schritt …“), passen nicht zum Fehler und fallen weg – außer, sie
 * zitieren auch einen Teil der Lösung („„ready for departure“, nicht „ready for takeoff““). Übrig bleibt, was allgemein
 * gilt. `undefined`, wenn nichts übrig bleibt.
 */
export function explainForBuild(
  explain: string | undefined,
  unchosenDistractors: readonly string[],
  segments: readonly Pick<BuildSegment, 'text' | 'alt'>[] = [],
): string | undefined {
  if (!explain || unchosenDistractors.length === 0) return explain
  const quotes = (s: string) =>
    [...s.matchAll(/[„"]([^“"]+)[“"]/g)].map((m) => m[1].replace(/[*_`]/g, ''))
  const offTopic = (s: string) => {
    const q = quotes(s)
    return (
      q.some((x) => unchosenDistractors.some((d) => same(d, x))) &&
      !q.some((x) => segments.some((seg) => tileMatches(x, seg)))
    )
  }
  const all = sentences(explain)
  const kept: string[] = []
  all.forEach((s, i) => {
    if (offTopic(s)) return
    // „Und das Rufzeichen …“ ohne den Satz davor: ohne „Und“
    const dangling = i > 0 && offTopic(all[i - 1]) && /^Und \S/.test(s)
    kept.push(dangling ? s.charAt(4).toUpperCase() + s.slice(5) : s)
  })
  return kept.length ? kept.join(' ') : undefined
}

export interface ProfileFilter {
  sims: readonly Sim[]
  aircraft: readonly Aircraft[]
}

/**
 * Passt eine Übung zum Profil? Ohne sims/aircraft-Angabe immer. Mit Angabe nur, wenn sich die Listen
 * überschneiden. Ein leeres Profil (nichts gewählt) zeigt alles.
 */
export function matchesProfile(
  item: { sims?: readonly Sim[]; aircraft?: readonly Aircraft[] },
  profile: ProfileFilter,
): boolean {
  const simOk =
    !item.sims?.length || !profile.sims.length || item.sims.some((s) => profile.sims.includes(s))
  const acOk =
    !item.aircraft?.length ||
    !profile.aircraft.length ||
    item.aircraft.some((a) => profile.aircraft.includes(a))
  return simOk && acOk
}
