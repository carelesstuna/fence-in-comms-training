/**
 * Schematische Platz- und Anflugkarten aus Flugplatzdaten.
 *
 * Wichtig: Das sind Lernkarten, keine Navigationskarten. Echte Platzdaten (Bahnen, TACAN, ILS,
 * Frequenzen, Platzhöhe) kommen aus content/airfields. Hat ein Platz veröffentlichte Anflüge (`approaches`, z. B. aus
 * den KTO-Karten von Falcon BMS), übernimmt die Anflugkarte deren Werte. Sonst wird der Anflug nach festen, typischen
 * Regeln erfunden (3°-Gleitpfad, DA = Platzhöhe + 200 ft …) und als erfunden gekennzeichnet (`origin`, Fußzeile).
 * Fehlende Platzhöhe wird nicht erfunden, sondern als unbekannt angezeigt.
 */
import type { Airfield, PublishedApproach } from '../content/schema'
import type { Rng } from '../random/rng'
import { value, type Value } from '../random/template'
import { departureEnds, taxiRoute } from '../random/taxi'
import {
  formatAltitude,
  formatFrequency,
  formatHeading,
  spellDigits,
  spokenAltitude,
  spokenFrequency,
  spokenHeading,
  spokenRunway,
} from '../phraseology/spoken'

export type ChartKind = 'airport' | 'approach'
export const FREQ_IDS = ['atis', 'clearance', 'ground', 'tower', 'approach', 'departure'] as const
export type FreqId = (typeof FREQ_IDS)[number]

/**
 * Reihenfolge im Funkblock der Platzkarte: wie auf FAA-Karten in der Reihenfolge der Ankunft – ATIS, Approach,
 * Tower, Ground, Clearance (FAA Chart Users' Guide, Briefing Strip der Anflugkarte); Departure zuletzt.
 */
export const FREQ_ORDER: readonly FreqId[] = [
  'atis',
  'approach',
  'tower',
  'ground',
  'clearance',
  'departure',
]

export const FREQ_LABELS: Record<FreqId, string> = {
  atis: 'ATIS',
  clearance: 'CLNC DEL',
  ground: 'GND CON',
  tower: 'TWR',
  approach: 'APP CON',
  departure: 'DEP CON',
}

/**
 * Hinweis „nur schematisch“ auf Karten und Skizzen – englisch wie auf echten Karten (Platz- und Anflugkarte,
 * Platzskizze, Platzrunden-Schema). Erklärungen drumherum bleiben deutsch.
 */
export const NOT_FOR_NAVIGATION = 'SCHEMATIC · NOT FOR NAVIGATION'

/** Herkunft der Anflugwerte: aus einer veröffentlichten Anflugkarte oder nach festen Regeln erfunden. */
export type ApproachOrigin = 'published' | 'invented'

/**
 * Fußzeile der Karte: Hinweis und Herkunft der Frequenzen; bei Anflugkarten (`approach` = ChartData.approach.origin)
 * zusätzlich die Herkunft der Anflugwerte.
 */
export function chartFooter(source: 'sim' | 'real', approach?: ApproachOrigin): string {
  const base = `${NOT_FOR_NAVIGATION} · FREQS: ${source === 'real' ? 'REAL AIP' : 'SIM / COMM PLAN'}`
  if (!approach) return base
  return `${base} · APCH DATA: ${approach === 'published' ? 'PUBLISHED CHART' : 'INVENTED'}`
}

/** Fußzeile einer fertigen Karte: bei Anflugkarten mit der Herkunft der Anflugwerte. */
export function chartDataFooter(c: Pick<ChartData, 'freqSource' | 'approach'>): string {
  return chartFooter(c.freqSource, c.approach?.origin)
}

/** Antippbare Elemente (Ziele für chart-tap). Dazu kommen rwy:<Bahn> und rwy:active. */
export const CHART_ELEMENTS = [
  ...FREQ_IDS,
  'elevation',
  'tacan',
  'navaid',
  'course',
  'faf',
  'da',
  'msa',
  'missed',
  'minima',
  'iaf',
] as const

export interface ChartFreq {
  id: FreqId
  label: string
  /** MHz oder undefined, wenn unbekannt. */
  mhz?: number
}

export interface ApproachInfo {
  type: PublishedApproach['type']
  navaid: string
  runway: string
  course: number
  iafNm: number
  iafAlt: number
  /** Name des IAF (nur bei veröffentlichten Anflügen), z. B. "KOTTY". */
  iafFix?: string
  fafNm: number
  fafAlt: number
  /** Name bzw. DME-Punkt des FAF (nur bei veröffentlichten Anflügen), z. B. "KWA D7". */
  fafFix?: string
  /** Entscheidungshöhe (ILS) bzw. Sinkflugmindesthöhe (TACAN, VOR/DME), MSL. */
  minimumFt: number
  minimumLabel: 'DA' | 'MDA'
  visibility: string
  msa: number
  missedAlt: number
  missedText: string
  /** published: Werte aus der Anflugkarte in `source`; invented: nach festen Regeln erfunden. */
  origin: ApproachOrigin
  /** Fundstelle der veröffentlichten Werte. */
  source?: string
}

export interface ChartData {
  kind: ChartKind
  name: string
  icao?: string
  /** Platzhöhe in ft MSL, undefined = unbekannt. */
  elevationFt?: number
  runways: string[]
  activeEnd?: string
  /** Rollweg vom Vorfeld zur aktiven Bahn laut Platzkarte (`taxiways`), sonst undefined. */
  taxi?: string[]
  tacan?: string
  freqs: ChartFreq[]
  freqSource: 'sim' | 'real'
  approach?: ApproachInfo
}

// ---------------------------------------------------------------------------
// Beschriftungen der Anflugkarte
// ---------------------------------------------------------------------------

/** Anflugart in der Minima-Zeile, „S-“ für straight-in: „S-ILS 13R“, „S-VOR/DME 31L“. */
export function straightInLabel(ap: Pick<ApproachInfo, 'type' | 'runway'>): string {
  return `S-${ap.type} ${ap.runway}`
}

/**
 * Winkel im Profil („GS 3.00°“ bzw. „VDA 3.00°“). Nur bei erfundenen Anflügen, die nach der Regel mit 3° gebaut sind;
 * die übernommenen Werte veröffentlichter Anflüge enthalten keinen Winkel, dann steht keiner auf der Karte.
 */
export function profileAngleLabel(ap: Pick<ApproachInfo, 'type' | 'origin'>): string | undefined {
  if (ap.origin !== 'invented') return undefined
  return `${ap.type === 'ILS' ? 'GS' : 'VDA'} 3.00°`
}

/** Schwelle im Profil: die Überflughöhe (TCH 50) gehört zur erfundenen Regel, veröffentlichte Anflüge nennen nur die Bahn. */
export function thresholdLabel(ap: Pick<ApproachInfo, 'runway' | 'origin'>): string {
  return ap.origin === 'invented' ? `RWY ${ap.runway} · TCH 50` : `RWY ${ap.runway}`
}

/** Fix in der Draufsicht, mit Namen, wenn die Karte einen nennt: „FAF KWA D7“, sonst „FAF“. */
export function fixLabel(kind: 'IAF' | 'FAF', name: string | undefined): string {
  return name ? `${kind} ${name}` : kind
}

const r100 = (n: number) => Math.round(n / 100) * 100
/** Mindesthöhen werden aufgerundet, nie abgerundet (sonst liegt die MSA unter Platzhöhe + 2.000 ft). */
const up100 = (n: number) => Math.ceil(n / 100) * 100
const r10 = (n: number) => Math.round(n / 10) * 10

/** Liest "ILS 13: 110.30" oder "ILS 06R: 110.1 (…)" → { runway, freq }. */
export function parseIls(ils: string | undefined): { runway?: string; mhz?: number } {
  if (!ils) return {}
  const m = /ILS\s+(\d{2}[LRC]?)\s*:?\s*(\d{3}\.\d+)/.exec(ils)
  if (m) return { runway: m[1], mhz: Number(m[2]) }
  const f = /(\d{3}\.\d+)/.exec(ils)
  return f ? { mhz: Number(f[1]) } : {}
}

function freqOf(cp: Value | undefined, key: string): number | undefined {
  const t = cp?.fields?.[key]?.fields?.freq?.text
  return t && t !== '—' ? Number(t) : undefined
}

export interface ChartOptions {
  rng: Rng
  commplan?: Value
  /** Aktive Bahn, z. B. aus dem Wetter – hat Vorrang. */
  runway?: string
  /** Bahn, falls weder Wetter noch (bei Anflugkarten) eine ILS-Bahn bekannt ist. */
  fallbackRunway?: string
  freqSource?: 'sim' | 'real'
}

const rwyNumber = (r: string) => r.replace(/[LRC]$/, '')

/** Bester veröffentlichter Anflug aus einer Liste: ILS vor TACAN vor VOR/DME. */
function bestOf(list: PublishedApproach[]): PublishedApproach | undefined {
  const rank = (p: PublishedApproach) => ['ILS', 'TACAN', 'VOR/DME'].indexOf(p.type)
  return [...list].sort((x, y) => rank(x) - rank(y))[0]
}

/**
 * Bahn und (wenn vorhanden) veröffentlichter Anflug der Anflugkarte:
 * 1. Bahn aus dem Wetter: deren Anflug, sonst der zur Parallelbahn (gleiche Richtung), sonst erfunden.
 * 2. Ohne Wetter ein veröffentlichter ILS-Anflug – zur Ausweichbahn oder ihrer Parallelbahn, sonst irgendeiner (viele
 *    Funksprüche ohne Wetter sprechen von „ILS runway …“).
 * 3. Ohne veröffentlichtes ILS: ILS-Bahn aus `ils`, dann Ausweichbahn (bzw. Parallelbahn), dann ein beliebiger
 *    veröffentlichter Anflug, zuletzt eine gewürfelte Bahn mit erfundenem Anflug.
 */
export function chooseApproach(
  a: Airfield,
  opts: Pick<ChartOptions, 'rng' | 'runway' | 'fallbackRunway'>,
): { runway: string; published?: PublishedApproach } {
  const ends = a.runways.flatMap((r) => r.split('/'))
  const valid = (r: string | undefined): r is string => !!r && ends.includes(r)
  const pubs = a.approaches ?? []
  const forRunway = (r: string) =>
    bestOf(pubs.filter((p) => p.runway === r)) ??
    bestOf(pubs.filter((p) => rwyNumber(p.runway) === rwyNumber(r)))
  const choose = (r: string) => {
    const p = forRunway(r)
    return { runway: p?.runway ?? r, published: p }
  }
  if (valid(opts.runway)) return choose(opts.runway)
  const fallback = valid(opts.fallbackRunway) ? opts.fallbackRunway : undefined
  const ilsPubs = pubs.filter((p) => p.type === 'ILS')
  if (ilsPubs.length) {
    const near = fallback
      ? (ilsPubs.find((x) => x.runway === fallback) ??
        ilsPubs.find((x) => rwyNumber(x.runway) === rwyNumber(fallback)))
      : undefined
    const p = near ?? opts.rng.pick(ilsPubs)
    return { runway: p.runway, published: p }
  }
  const ils = parseIls(a.ils)
  if (valid(ils.runway)) return choose(ils.runway)
  if (fallback) return choose(fallback)
  if (pubs.length) {
    const p = opts.rng.pick(pubs)
    return { runway: p.runway, published: p }
  }
  return { runway: opts.rng.pick(ends) }
}

function publishedInfo(p: PublishedApproach): ApproachInfo {
  return {
    type: p.type,
    navaid: p.navaid,
    runway: p.runway,
    course: p.course,
    iafNm: p.iaf.nm,
    iafAlt: p.iaf.alt,
    iafFix: p.iaf.fix,
    fafNm: p.faf.nm,
    fafAlt: p.faf.alt,
    fafFix: p.faf.fix,
    minimumFt: p.minimum,
    minimumLabel: p.type === 'ILS' ? 'DA' : 'MDA',
    visibility: p.visibility,
    msa: p.msa,
    missedAlt: p.missed.alt,
    missedText: p.missed.text,
    origin: 'published',
    source: p.source,
  }
}

export function buildChart(kind: ChartKind, a: Airfield, opts: ChartOptions): ChartData {
  const { rng } = opts
  const source = opts.freqSource ?? 'sim'
  const ends = a.runways.flatMap((r) => r.split('/'))
  const ils = parseIls(a.ils)

  const simFreq: Record<FreqId, number | undefined> = {
    atis: freqOf(opts.commplan, 'atis') ?? a.freqs?.atis,
    clearance: undefined,
    ground: freqOf(opts.commplan, 'ground') ?? a.freqs?.ground,
    tower: a.atc.uhf ?? a.atc.vhf ?? freqOf(opts.commplan, 'tower'),
    approach: freqOf(opts.commplan, 'approach') ?? a.freqs?.approach,
    departure: freqOf(opts.commplan, 'departure') ?? a.freqs?.departure,
  }
  const pick = (id: FreqId) => (source === 'real' ? a.realFreqs?.[id] : simFreq[id])
  const freqs: ChartFreq[] = FREQ_ORDER.filter(
    (id) => id !== 'clearance' || pick(id) !== undefined,
  ).map((id) => ({
    id,
    label: FREQ_LABELS[id],
    mhz: pick(id),
  }))

  const valid = (r: string | undefined): r is string => !!r && ends.includes(r)
  const approachChoice = kind === 'approach' ? chooseApproach(a, opts) : undefined
  const runway = approachChoice
    ? approachChoice.runway
    : valid(opts.runway)
      ? opts.runway
      : valid(opts.fallbackRunway)
        ? opts.fallbackRunway
        : rng.pick(departureEnds(a))
  const data: ChartData = {
    kind,
    name: a.name,
    icao: a.icao,
    elevationFt: a.elevationFt,
    runways: a.runways,
    activeEnd: runway,
    taxi: taxiRoute(a, runway),
    tacan: a.tacan,
    freqs,
    freqSource: source,
  }
  if (approachChoice?.published) {
    data.approach = publishedInfo(approachChoice.published)
  } else if (kind === 'approach') {
    const e = a.elevationFt ?? 0
    const isIls = ils.mhz !== undefined && (!ils.runway || ils.runway === runway)
    const type: ApproachInfo['type'] = isIls ? 'ILS' : 'TACAN'
    const fafNm = rng.pick([5, 5.5, 6, 6.5, 7])
    const iafNm = rng.int(12, 16)
    const minimumFt = isIls ? r10(e + 200) : r10(e + rng.int(40, 55) * 10)
    const missedAlt = r100(e + 2000)
    const fix = a.tacan ? `${a.icao ?? a.name} TACAN` : 'the IAF'
    data.approach = {
      type,
      navaid: isIls
        ? `ILS ${runway} ${formatFrequency(ils.mhz!)}`
        : a.tacan
          ? `TACAN ${a.tacan}`
          : 'RNAV (GPS)',
      runway,
      course: (Number(runway.replace(/[LRC]/, '')) * 10) % 360 || 360,
      iafNm,
      iafAlt: r100(e + 3000 + rng.int(0, 10) * 100),
      fafNm,
      fafAlt: r100(e + fafNm * 318),
      minimumFt,
      minimumLabel: isIls ? 'DA' : 'MDA',
      visibility: isIls ? '3/4' : '1',
      msa: up100(e + 2000 + rng.int(0, 30) * 100),
      missedAlt,
      missedText: `Climb to ${formatAltitude(missedAlt)} on runway heading, then direct ${fix} and hold.`,
      origin: 'invented',
    }
  }
  return data
}

// ---------------------------------------------------------------------------
// Als Platzhalter-Wert
// ---------------------------------------------------------------------------

function ft(n: number): Value {
  return { ...value(formatAltitude(n), spokenAltitude(n)), num: n }
}

export function chartValue(c: ChartData): Value {
  const fields: Record<string, Value> = {
    name: value(c.name),
    icao: value(c.icao ?? '—'),
    elevation:
      c.elevationFt !== undefined
        ? {
            ...value(
              `${formatAltitude(c.elevationFt)} ft`,
              `${spellDigits(String(c.elevationFt))} feet`,
            ),
            num: c.elevationFt,
          }
        : value('—', 'unknown'),
    tacan: value(c.tacan ?? '—'),
    runway: c.activeEnd ? value(c.activeEnd, spokenRunway(c.activeEnd)) : value('—'),
  }
  for (const f of c.freqs) {
    fields[f.id] =
      f.mhz !== undefined
        ? { ...value(formatFrequency(f.mhz), spokenFrequency(f.mhz)), num: f.mhz }
        : value('—', 'not available')
  }
  const ap = c.approach
  if (ap) {
    Object.assign(fields, {
      navaid: value(ap.navaid),
      // "VOR/DME" gesprochen ohne Schrägstrich
      type: value(ap.type, ap.type.replace('/', ' ')),
      course: { ...value(formatHeading(ap.course), spokenHeading(ap.course)), num: ap.course },
      faf: value(
        `${ap.fafNm} NM / ${formatAltitude(ap.fafAlt)} ft`,
        `${ap.fafNm} miles, ${spokenAltitude(ap.fafAlt)}`,
        {
          nm: { ...value(String(ap.fafNm)), num: ap.fafNm },
          alt: ft(ap.fafAlt),
          fix: value(ap.fafFix ?? '—'),
        },
      ),
      iaf: value(
        `${ap.iafNm} NM / ${formatAltitude(ap.iafAlt)} ft`,
        `${ap.iafNm} miles, ${spokenAltitude(ap.iafAlt)}`,
        {
          nm: { ...value(String(ap.iafNm)), num: ap.iafNm },
          alt: ft(ap.iafAlt),
          fix: value(ap.iafFix ?? '—'),
        },
      ),
      minimum: {
        ...value(
          `${ap.minimumLabel} ${formatAltitude(ap.minimumFt)}`,
          `${ap.minimumLabel} ${spellDigits(String(ap.minimumFt))}`,
        ),
        num: ap.minimumFt,
      },
      da: ft(ap.minimumFt),
      msa: ft(ap.msa),
      missedAlt: ft(ap.missedAlt),
      missed: value(ap.missedText),
      visibility: value(ap.visibility),
      // Herkunft der Anflugwerte: {apc.origin} = published/invented, {apc.invented} = "yes" bei erfundenen Werten
      origin: value(ap.origin),
      invented: value(ap.origin === 'invented' ? 'yes' : ''),
      source: value(ap.source ?? '—'),
    })
  }
  return {
    ...value(
      `${c.name} ${c.kind === 'airport' ? 'airport diagram' : 'approach chart'}`,
      c.name,
      fields,
    ),
    data: c,
  }
}
