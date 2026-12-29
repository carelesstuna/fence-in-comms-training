/**
 * Baut aus den rohen Inhaltsdateien (Pfad → Text) einen geprüften Inhaltsindex.
 * Wird im Browser (über import.meta.glob) und im Node-Validator (über fs) genutzt.
 */
import { parse as parseYaml } from 'yaml'
import { SAMPLE_DOCS } from '../docs/kinds'
import type { z } from 'zod'
import {
  achievementsSchema,
  aircraftPoolSchema,
  airfieldSchema,
  basicsSchema,
  brevitySchema,
  carrierPoolSchema,
  callsignPoolSchema,
  casPoolSchema,
  curriculumSchema,
  drillFileSchema,
  exchangeFileSchema,
  hangarMetaSchema,
  lessonMetaSchema,
  mapSchema,
  phoneticSchema,
  prowordsSchema,
  rolesFileSchema,
  sampleDocPoolsSchema,
  scenarioSchema,
  topicMetaSchema,
  SIMS,
  SKETCHES,
  SKETCH_SPOTS,
  SKETCH_TEXT_SCHEMAS,
  SKETCH_POSITIONS,
  FLIGHT_STATIONS,
  ERAS,
  LAYERS,
  patternSideSchema,
  type Achievement,
  type AircraftType,
  type Airfield,
  type BasicTerm,
  type BrevityTerm,
  type CallsignPools,
  type Carrier,
  type CasPools,
  type Curriculum,
  type Drill,
  type Exchange,
  type HangarMeta,
  type LessonMeta,
  type MapInfo,
  type Module,
  type Phonetic,
  type Proword,
  type RoleInfo,
  type SampleDocPools,
  type Scenario,
  type SketchTexts,
  type SketchTextFile,
  type SpotSketch,
  type TopicMeta,
  type Transmission,
  type VarSpec,
} from './schema'
import {
  findDirectives,
  findInternalLinks,
  findTerms,
  soleLeafDirective,
  splitFrontmatter,
  splitPages,
} from './parse'
import { contentPath, isContentFile, unknownFileProblem } from './files'
import { directiveLabel, directiveProblems, directiveSpec } from './directives'
import { buildGlossary, lookupTerm, norm } from '../glossary/glossary'
import { checkMoreTarget } from '../glossary/more'
import { goalProblems } from '../lessons/goals'
import { BUILTIN_VARS, findPlaceholders, type Placeholder } from '../random/template'
import { CHART_ELEMENTS } from '../charts/chart'
import {
  PATTERN_ATC,
  PATTERN_PLACEHOLDERS,
  PATTERN_VARIANTS,
  VARIANT_POSITIONS,
  isPatternPos,
  patternRadio,
  type PatternVariant,
} from '../charts/pattern'
import { COMMPLAN_KEYS } from '../random/vars'
import { parseSeries, rollsNewValues, type SeriesSpec } from '../drills/series'

/** Reiter der Einstellungen (`/einstellungen/<reiter>`) – Ziele für Links aus Inhalten; ein Test hält sie mit der Seite gleich. */
export const SETTINGS_TABS: readonly string[] = ['flugprofil', 'hoeren', 'sprechen', 'anzeige']

/** Fehlertext, wenn eine Position in der Variante des Platzrunden-Schemas nicht vorkommt; sonst null. */
function patternPosProblem(pos: string, variant: PatternVariant): string | null {
  if (!isPatternPos(pos)) return `unbekannte Position "${pos}"`
  const allowed = VARIANT_POSITIONS[variant]
  return allowed.includes(pos)
    ? null
    : `Position "${pos}" gibt es in der Variante ${variant} nicht (erlaubt: ${allowed.join(', ')})`
}

const APPROACH_ONLY = ['navaid', 'course', 'faf', 'da', 'msa', 'missed', 'minima', 'iaf']

export type LessonStep =
  | { kind: 'read'; markdown: string }
  /** `series`: Serie mit neu gewürfelten Werten (`::drill{id=… series}`), siehe core/drills/series.ts. */
  | { kind: 'drill'; drillId: string; series?: SeriesSpec }
  | { kind: 'hangar'; cardId: string }
  /**
   * `pick`: mehrere Szenarien zur Auswahl (`::scenario{pick=a,b,c}`) – der Lektionsspieler würfelt je Durchlauf eines;
   * `scenarioId` ist dann das erste.
   */
  | { kind: 'scenario'; scenarioId: string; pick?: string[] }

export interface Lesson extends LessonMeta {
  steps: LessonStep[]
  file: string
}

export interface HangarCard extends HangarMeta {
  markdown: string
  file: string
}

/** Themenseite (`content/topics/<id>.md`): ausführliche Erklärung eines Grundbegriffs. */
export interface Topic extends TopicMeta {
  markdown: string
  file: string
}

export interface ContentIndex {
  curriculum: Curriculum
  modules: Map<string, Module>
  lessons: Map<string, Lesson>
  hangar: Map<string, HangarCard>
  topics: Map<string, Topic>
  drills: Map<string, Drill>
  exchanges: Map<string, Exchange>
  scenarios: Map<string, Scenario>
  callsigns: CallsignPools
  maps: Map<string, MapInfo>
  airfields: Airfield[]
  carriers: Carrier[]
  aircraftTypes: AircraftType[]
  /** Würfelpools für den CAS-Einsatzraum (Modul E3). */
  cas: CasPools
  phonetic: Phonetic
  roles: Map<string, RoleInfo>
  prowords: Proword[]
  brevity: BrevityTerm[]
  basics: BasicTerm[]
  achievements: Achievement[]
  /** Texte der Skizzen (content/sketches/): Platzrunden-Schema, Lichtsignale, Tanker, Träger. */
  sketches: SketchTexts
  /** Würfelpools und Erklärungen der Musterdokumente (content/pools/sample-docs.yaml, ::muster); null ohne die Datei. */
  sampleDocs: SampleDocPools | null
}

export interface ContentError {
  file: string
  message: string
}

export interface BuildResult {
  index: ContentIndex | null
  errors: ContentError[]
}

const EMPTY_PHONETIC: Phonetic = { letters: [], digits: [] }

/**
 * Was in Lage oder Auftrag doppelt wäre, weil es das Rufzeichen in der Rahmenleiste schon sagt: „Du bist **{callsign}**“
 * und die Position im Flight („Du fliegst als Two“, „Du führst den Flight“).
 */
function frameDuplicate(text: string | undefined): string | null {
  if (!text) return null
  if (/\bDu bist\s+\**\{callsign\b/.test(text))
    return '„Du bist {callsign}“ ist doppelt – das Rufzeichen steht in der Rahmenleiste'
  if (
    /\bDu (fliegst als\s+\**(Lead|Two|Three|Four|Wingman|\{selfNum\})|führst (den|einen) Flight)/.test(
      text,
    )
  ) {
    return '„Du fliegst als …“ bzw. „Du führst den Flight“ ist doppelt – die Position im Flight zeigt das Rufzeichen in der Rahmenleiste'
  }
  return null
}

/** Erstellt den Inhaltsindex und sammelt dabei alle Fehler (Schema und Querverweise). */

export function buildContentIndex(rawFiles: Record<string, string>): BuildResult {
  const errors: ContentError[] = []
  // Dateierkennung wie in Build, Validator und Tests (files.ts): Doku bleibt draußen, Unbekanntes ist ein Fehler
  const files: Record<string, string> = {}
  for (const [path, text] of Object.entries(rawFiles)) {
    const file = contentPath(path) ?? path
    const problem = unknownFileProblem(file)
    if (problem) errors.push({ file, message: problem })
    else if (isContentFile(file)) files[file] = text
  }

  // Steuerzeichen (z. B. ein Byte 0x03 aus einem „\03“ in YAML) zeigt die App als Leerstelle an – deshalb ein Fehler
  for (const [file, text] of Object.entries(files)) {
    // eslint-disable-next-line no-control-regex
    const m = /[\x00-\x08\x0b\x0c\x0e-\x1f]/.exec(text)
    if (m) {
      const line = text.slice(0, m.index).split('\n').length
      errors.push({
        file,
        message: `Zeile ${line}: Steuerzeichen (Byte 0x${m[0].charCodeAt(0).toString(16).padStart(2, '0')}) im Text`,
      })
    }
  }

  function check<T>(schema: z.ZodType<T>, data: unknown, file: string): T | null {
    const r = schema.safeParse(data)
    if (r.success) return r.data
    for (const issue of r.error.issues) {
      errors.push({ file, message: `${issue.path.join('.') || '(Wurzel)'}: ${issue.message}` })
    }
    return null
  }

  function yaml(file: string): unknown {
    try {
      return parseYaml(files[file].replace(/\r\n/g, '\n'))
    } catch (e) {
      errors.push({ file, message: `YAML-Fehler: ${(e as Error).message}` })
      return undefined
    }
  }

  /** Dateien, die der Index liest – was übrig bleibt, liegt an keinem bekannten Ort (Meldung nach dem Einlesen). */
  const read = new Set<string>()

  function required(file: string): boolean {
    read.add(file)
    if (files[file] !== undefined) return true
    errors.push({ file, message: 'Datei fehlt' })
    return false
  }

  const paths = Object.keys(files).sort()
  const under = (prefix: string, ext: string) => {
    const found = paths.filter((p) => p.startsWith(prefix) && p.endsWith(ext))
    for (const p of found) read.add(p)
    return found
  }

  // --- Einzeldateien ---------------------------------------------------------
  const curriculum = required('content/curriculum.yaml')
    ? check(curriculumSchema, yaml('content/curriculum.yaml'), 'content/curriculum.yaml')
    : null
  const callsigns = required('content/pools/callsigns.yaml')
    ? check(
        callsignPoolSchema,
        yaml('content/pools/callsigns.yaml'),
        'content/pools/callsigns.yaml',
      )
    : null
  const mapsList = required('content/pools/maps.yaml')
    ? check(mapSchema, yaml('content/pools/maps.yaml'), 'content/pools/maps.yaml')
    : null
  const phonetic = required('content/glossary/phonetic.yaml')
    ? check(
        phoneticSchema,
        yaml('content/glossary/phonetic.yaml'),
        'content/glossary/phonetic.yaml',
      )
    : null
  const rolesList = required('content/glossary/roles.yaml')
    ? check(rolesFileSchema, yaml('content/glossary/roles.yaml'), 'content/glossary/roles.yaml')
    : null
  const carriers = required('content/pools/carriers.yaml')
    ? check(carrierPoolSchema, yaml('content/pools/carriers.yaml'), 'content/pools/carriers.yaml')
    : null
  const aircraftTypes = required('content/pools/aircraft.yaml')
    ? check(aircraftPoolSchema, yaml('content/pools/aircraft.yaml'), 'content/pools/aircraft.yaml')
    : null
  const cas = required('content/pools/cas.yaml')
    ? check(casPoolSchema, yaml('content/pools/cas.yaml'), 'content/pools/cas.yaml')
    : null
  const prowords = required('content/glossary/prowords.yaml')
    ? check(
        prowordsSchema,
        yaml('content/glossary/prowords.yaml'),
        'content/glossary/prowords.yaml',
      )
    : null
  const brevity = required('content/glossary/brevity.yaml')
    ? check(brevitySchema, yaml('content/glossary/brevity.yaml'), 'content/glossary/brevity.yaml')
    : null

  const achievements = required('content/achievements.yaml')
    ? check(achievementsSchema, yaml('content/achievements.yaml'), 'content/achievements.yaml')
    : null

  const basics = required('content/glossary/basics.yaml')
    ? check(basicsSchema, yaml('content/glossary/basics.yaml'), 'content/glossary/basics.yaml')
    : null

  // --- Skizzen und Musterdokumente: Pflicht erst, wenn Inhalte sie zeigen (Prüfung nach den Querverweisen) ---------
  const sketchFiles = Object.keys(SKETCH_TEXT_SCHEMAS) as SketchTextFile[]
  const sketches: SketchTexts = {}
  for (const file of under('content/sketches/', '')) {
    const name = file.slice('content/sketches/'.length).replace(/\.yaml$/, '') as SketchTextFile
    if (!file.endsWith('.yaml') || !sketchFiles.includes(name)) {
      errors.push({
        file,
        message: `Unbekannte Skizze – Texte gibt es für ${sketchFiles.map((k) => `${k}.yaml`).join(', ')}`,
      })
      continue
    }
    const data = check<unknown>(SKETCH_TEXT_SCHEMAS[name], yaml(file), file)
    if (data) Object.assign(sketches, { [name]: data })
  }
  const SAMPLE = 'content/pools/sample-docs.yaml'
  read.add(SAMPLE)
  const sampleDocs =
    files[SAMPLE] !== undefined ? check(sampleDocPoolsSchema, yaml(SAMPLE), SAMPLE) : null
  /** Skizzen mit Texten, die Inhalte zeigen, je mit der ersten Datei, die das tut. */
  const shownSketches = new Map<SketchTextFile, string>()
  const shows = (name: SketchTextFile, file: string) => {
    if (!shownSketches.has(name)) shownSketches.set(name, file)
  }
  let sampleDocUser: string | undefined

  // --- Glossar: doppelte Begriffe, Verweise ---------------------------------------
  const glossary = buildGlossary(brevity ?? [], prowords ?? [], basics ?? [])
  for (const [file, list] of [
    ['content/glossary/brevity.yaml', brevity ?? []],
    ['content/glossary/basics.yaml', basics ?? []],
  ] as const) {
    const seen = new Map<string, string>()
    for (const t of list) {
      for (const n of [t.word, ...t.aliases]) {
        const k = norm(n)
        if (seen.has(k))
          errors.push({ file, message: `"${n}" kommt doppelt vor (auch bei ${seen.get(k)})` })
        else seen.set(k, t.word)
      }
      for (const s of t.see) {
        if (!lookupTerm(glossary, s))
          errors.push({ file, message: `${t.word}: Verweis "${s}" gibt es im Glossar nicht` })
      }
    }
  }

  // --- Sammlungen ---------------------------------------------------------------
  const drills = new Map<string, Drill>()
  const drillFile = new Map<string, string>()
  for (const file of under('content/drills/', '.yaml')) {
    const list = check(drillFileSchema, yaml(file), file) ?? []
    for (const d of list) {
      if (drills.has(d.id))
        errors.push({
          file,
          message: `Übung "${d.id}" ist doppelt (auch in ${drillFile.get(d.id)})`,
        })
      drills.set(d.id, d)
      drillFile.set(d.id, file)
    }
  }

  const exchanges = new Map<string, Exchange>()
  const exchangeFile = new Map<string, string>()
  for (const file of under('content/calls/', '.yaml')) {
    const list = check(exchangeFileSchema, yaml(file), file) ?? []
    for (const x of list) {
      if (exchanges.has(x.id))
        errors.push({
          file,
          message: `Funkspruch "${x.id}" ist doppelt (auch in ${exchangeFile.get(x.id)})`,
        })
      exchanges.set(x.id, x)
      exchangeFile.set(x.id, file)
    }
  }

  const airfields: Airfield[] = []
  for (const file of under('content/airfields/', '.yaml')) {
    const a = check(airfieldSchema, yaml(file), file)
    if (a) airfields.push(a)
  }

  const scenarios = new Map<string, Scenario>()
  const scenarioFile = new Map<string, string>()
  for (const file of under('content/scenarios/', '.yaml')) {
    const sc = check(scenarioSchema, yaml(file), file)
    if (!sc) continue
    if (scenarios.has(sc.id)) errors.push({ file, message: `Szenario "${sc.id}" ist doppelt` })
    scenarios.set(sc.id, sc)
    scenarioFile.set(sc.id, file)
  }

  const hangar = new Map<string, HangarCard>()
  for (const file of under('content/hangar/', '.md')) {
    const { data, body } = safeFrontmatter(file)
    const meta = check(hangarMetaSchema, data, file)
    if (!meta) continue
    if (hangar.has(meta.id)) errors.push({ file, message: `Hangar-Karte "${meta.id}" ist doppelt` })
    hangar.set(meta.id, { ...meta, markdown: body.trim(), file })
  }

  const topics = new Map<string, Topic>()
  for (const file of under('content/topics/', '.md')) {
    const { data, body } = safeFrontmatter(file)
    const meta = check(topicMetaSchema, data, file)
    if (!meta) continue
    if (topics.has(meta.id))
      errors.push({
        file,
        message: `Themenseite "${meta.id}" ist doppelt (auch in ${topics.get(meta.id)!.file})`,
      })
    if (file !== `content/topics/${meta.id}.md`)
      errors.push({
        file,
        message: `Dateiname und id passen nicht zusammen (erwartet: content/topics/${meta.id}.md)`,
      })
    topics.set(meta.id, { ...meta, markdown: body.trim(), file })
  }

  const lessons = new Map<string, Lesson>()
  for (const file of under('content/lessons/', '.md')) {
    const { data, body } = safeFrontmatter(file)
    const meta = check(lessonMetaSchema, data, file)
    if (!meta) continue
    // Ordner = Modul: content/lessons/<module>/NN-titel.md (die ID bleibt davon unabhängig)
    const folder = file.split('/').length === 4 ? file.split('/')[2] : ''
    if (folder !== meta.module) {
      errors.push({
        file,
        message: `Lektion "${meta.id}" (module: ${meta.module}) gehört in den Ordner content/lessons/${meta.module}/`,
      })
    }
    const steps: LessonStep[] = []
    for (const page of splitPages(body)) {
      const sole = soleLeafDirective(page)
      // Übung, Hangar-Karte und Szenario stehen allein auf ihrer Seite; alles andere ist eine Leseseite
      const directive = sole && directiveSpec(sole.name)?.form === 'page' ? sole : null
      if (directive) {
        const label =
          directive.name === 'drill'
            ? `::drill{id=${directive.attributes.id ?? ''}}`
            : `::${directive.name}`
        for (const problem of directiveProblems(directive.name, directive.attributes, false))
          errors.push({ file, message: `${label}: ${problem}` })
      }
      if (directive?.name === 'drill') {
        const a = directive.attributes
        const drillId = a.id ?? ''
        if (a.series !== undefined) {
          // Serie: eine Seite, die Durchgänge stellt der Lektionsspieler selbst
          const series = parseSeries(a.series)
          if (typeof series === 'string')
            errors.push({ file, message: `::drill{id=${drillId}}: ${series}` })
          if (a.repeat !== undefined)
            errors.push({
              file,
              message: `::drill{id=${drillId}}: repeat und series zusammen geht nicht – die Serie stellt die Übung selbst mehrmals`,
            })
          steps.push({ kind: 'drill', drillId, ...(typeof series === 'string' ? {} : { series }) })
        } else {
          const repeat = Math.max(1, Number(a.repeat ?? 1) || 1)
          for (let i = 0; i < repeat; i++) steps.push({ kind: 'drill', drillId })
        }
      } else if (directive?.name === 'hangar') {
        steps.push({ kind: 'hangar', cardId: directive.attributes.id ?? '' })
      } else if (directive?.name === 'scenario') {
        const pick = (directive.attributes.pick ?? '')
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
        if (pick.length && directive.attributes.id)
          errors.push({ file, message: '::scenario: entweder id oder pick, nicht beides' })
        steps.push(
          pick.length
            ? { kind: 'scenario', scenarioId: pick[0], pick }
            : { kind: 'scenario', scenarioId: directive.attributes.id ?? '' },
        )
      } else {
        // Bausteine im Text prüft checkMarkdown (auch: Übung, Hangar-Karte oder Szenario mitten im Text)
        steps.push({ kind: 'read', markdown: page })
      }
    }
    if (lessons.has(meta.id)) errors.push({ file, message: `Lektion "${meta.id}" ist doppelt` })
    lessons.set(meta.id, { ...meta, steps, file })
  }

  function safeFrontmatter(file: string) {
    try {
      return splitFrontmatter(files[file])
    } catch (e) {
      errors.push({ file, message: `Frontmatter-Fehler: ${(e as Error).message}` })
      return { data: {}, body: '' }
    }
  }

  for (const file of paths) {
    if (!read.has(file))
      errors.push({
        file,
        message:
          'Datei liegt an keinem bekannten Ort und wird nicht gelesen (Ordner siehe content/README.md)',
      })
  }

  if (
    !curriculum ||
    !callsigns ||
    !mapsList ||
    !phonetic ||
    !rolesList ||
    !prowords ||
    !carriers ||
    !aircraftTypes ||
    !cas
  ) {
    return { index: null, errors }
  }

  const maps = new Map(mapsList.map((m) => [m.id, m]))
  const modules = new Map(curriculum.modules.map((m) => [m.id, m]))
  const roles = new Map(rolesList.map((r) => [r.role, r]))
  const topicIds = new Set(topics.keys())
  for (const r of rolesList) {
    for (const m of r.more ?? []) {
      const problem = checkMoreTarget(m.to, topicIds)
      if (problem)
        errors.push({
          file: 'content/glossary/roles.yaml',
          message: `Rolle "${r.role}": more – ${problem}`,
        })
    }
  }

  // --- Querverweise -------------------------------------------------------------
  const CUR = 'content/curriculum.yaml'
  const AC = 'content/pools/aircraft.yaml'
  const aircraftIds = new Set<string>()
  for (const a of aircraftTypes) {
    if (aircraftIds.has(a.id)) errors.push({ file: AC, message: `Flugzeug "${a.id}" ist doppelt` })
    aircraftIds.add(a.id)
  }
  /** Prüft Flugzeug-IDs (Profilfilter, Module) gegen content/pools/aircraft.yaml. */
  const checkAircraft = (ids: readonly string[] | undefined, file: string, where: string) => {
    for (const a of ids ?? []) {
      if (!aircraftIds.has(a))
        errors.push({
          file,
          message: `${where}: unbekanntes Flugzeug "${a}" (steht nicht in ${AC})`,
        })
    }
  }
  for (const w of cas.weapons)
    checkAircraft(w.aircraft, 'content/pools/cas.yaml', `Waffe "${w.id}"`)
  /** Prüft einen Rufzeichen-Pool (callsignPool an Funkspruch, Übung, Szenario). */
  const checkCallsignPool = (pool: string | undefined, file: string, where: string) => {
    if (pool !== undefined && !callsigns[pool])
      errors.push({
        file,
        message: `${where}: callsignPool "${pool}" steht nicht in content/pools/callsigns.yaml`,
      })
  }
  /** Prüft das Ziel eines „Mehr dazu“ am Segment. */
  const checkMore = (more: { to: string } | undefined, file: string, where: string) => {
    const problem = more && checkMoreTarget(more.to, topicIds)
    if (problem) errors.push({ file, message: `${where}: more – ${problem}` })
  }
  for (const m of curriculum.modules) checkAircraft(m.aircraft, CUR, `Modul "${m.id}"`)
  const lessonOwner = new Map<string, string>()
  for (const m of curriculum.modules) {
    for (const lid of m.lessons) {
      const lesson = lessons.get(lid)
      if (!lesson) {
        errors.push({ file: CUR, message: `Modul "${m.id}": Lektion "${lid}" existiert nicht` })
        continue
      }
      if (lessonOwner.has(lid))
        errors.push({ file: CUR, message: `Lektion "${lid}" ist mehreren Modulen zugeordnet` })
      lessonOwner.set(lid, m.id)
      if (lesson.module !== m.id) {
        errors.push({
          file: lesson.file,
          message: `module: "${lesson.module}" passt nicht zu Modul "${m.id}" im Lehrplan`,
        })
      }
    }
    if (m.status === 'available' && m.lessons.length === 0) {
      errors.push({ file: CUR, message: `Modul "${m.id}" ist verfügbar, hat aber keine Lektionen` })
    }
    // Lektionen mit requiredFor und Vertiefungen zählen nicht für „Modul erledigt“ – ohne eine Lektion für alle wäre es nie erledigt
    if (
      m.lessons.length > 0 &&
      m.lessons.every((lid) => lessons.get(lid)?.requiredFor || m.deepDive.includes(lid))
    ) {
      const which =
        m.deepDive.length > 0 ? 'haben requiredFor oder stehen unter deepDive' : 'haben requiredFor'
      errors.push({
        file: CUR,
        message: `Modul "${m.id}": Alle Lektionen ${which} – mindestens eine muss für alle Pflicht sein`,
      })
    }
    // Vertiefung: eine Lektion des Moduls, die für niemanden Pflicht ist (zählt nie für „Modul erledigt“)
    for (const lid of m.deepDive) {
      if (!m.lessons.includes(lid))
        errors.push({
          file: CUR,
          message: `Modul "${m.id}": deepDive – Lektion "${lid}" steht nicht in lessons`,
        })
    }
    if (m.opensAfter && m.group === 'core') {
      errors.push({
        file: CUR,
        message: `Modul "${m.id}": opensAfter gibt es nur außerhalb der Grundausbildung (die geht der Reihe nach)`,
      })
    }
    for (const after of m.opensAfter ?? []) {
      if (after === m.id)
        errors.push({ file: CUR, message: `Modul "${m.id}": opensAfter nennt das Modul selbst` })
      else if (!modules.has(after))
        errors.push({
          file: CUR,
          message: `Modul "${m.id}": opensAfter – Modul "${after}" existiert nicht`,
        })
    }
    for (const did of m.placement?.drills ?? []) {
      if (!drills.has(did))
        errors.push({
          file: CUR,
          message: `Modul "${m.id}": Einstufungs-Übung "${did}" existiert nicht`,
        })
    }
  }
  // --- Modulprüfung: Prüfungsfragen gehören zu einer Lektion und kommen nur in der Prüfung vor ------
  {
    const used = new Set<string>()
    for (const l of lessons.values())
      for (const step of l.steps) if (step.kind === 'drill') used.add(step.drillId)
    for (const m of curriculum.modules) for (const did of m.placement?.drills ?? []) used.add(did)
    const lessonOf = (drillId: string) =>
      curriculum.modules.find((m) => m.lessons.some((lid) => drillId.startsWith(`${lid}-`)))
    for (const d of drills.values()) {
      if (!d.exam) continue
      const file = drillFile.get(d.id)!
      const owner = lessonOf(d.id)
      if (!owner)
        errors.push({
          file,
          message: `Prüfungsfrage "${d.id}": Die ID muss mit der ID einer Lektion beginnen (z. B. m3-l5-x-…)`,
        })
      else if (!owner.exam)
        errors.push({
          file,
          message: `Prüfungsfrage "${d.id}": Modul "${owner.id}" hat keinen Eintrag exam im Lehrplan`,
        })
      if (used.has(d.id))
        errors.push({
          file,
          message: `Prüfungsfrage "${d.id}" kommt in einer Lektion oder Einstufung vor – dort gehört sie nicht hin`,
        })
    }
    for (const m of curriculum.modules) {
      if (!m.exam) continue
      if (m.status !== 'available')
        errors.push({
          file: CUR,
          message: `Modul "${m.id}": Eine Prüfung gibt es nur für spielbare Module`,
        })
      let total = 0
      for (const lid of m.lessons) {
        const n = [...drills.values()].filter((d) => d.exam && d.id.startsWith(`${lid}-`)).length
        total += n
        // Lektionen ohne Übungen (z. B. ein Checkride, nur ein Szenario) brauchen keine Prüfungsfragen
        const teaches = lessons.get(lid)?.steps.some((step) => step.kind === 'drill')
        if (teaches && n < 2)
          errors.push({
            file: CUR,
            message: `Modul "${m.id}": Zu Lektion "${lid}" gibt es ${n} Prüfungsfragen, nötig sind mindestens 2 (exam: true, ID beginnt mit ${lid}-)`,
          })
      }
      if (total < m.exam.size)
        errors.push({
          file: CUR,
          message: `Modul "${m.id}": Der Prüfungspool hat ${total} Fragen, die Prüfung soll ${m.exam.size} haben`,
        })
    }
  }
  {
    const ACH = 'content/achievements.yaml'
    const ids = new Set<string>()
    for (const a of achievements ?? []) {
      if (ids.has(a.id))
        errors.push({ file: ACH, message: `Abzeichen "${a.id}" kommt doppelt vor` })
      ids.add(a.id)
      if (a.rule.module && !modules.has(a.rule.module))
        errors.push({ file: ACH, message: `${a.id}: Modul "${a.rule.module}" existiert nicht` })
      if (a.rule.lesson && !lessons.has(a.rule.lesson))
        errors.push({ file: ACH, message: `${a.id}: Lektion "${a.rule.lesson}" existiert nicht` })
      if (a.rule.rank && !curriculum.ranks.some((r) => r.id === a.rule.rank))
        errors.push({ file: ACH, message: `${a.id}: Rang "${a.rule.rank}" existiert nicht` })
      // Gezählt werden nur Prüfungen der heutigen Module – mehr, als es gibt, wäre unerreichbar
      const examModules = curriculum.modules.filter((m) => m.exam).length
      if (a.rule.exams && a.rule.exams > examModules) {
        errors.push({
          file: ACH,
          message: `${a.id}: ${a.rule.exams} Modulprüfungen verlangt, aber nur ${examModules} Module haben eine`,
        })
      }
    }
  }
  curriculum.ranks.forEach((r, i) => {
    const prev = curriculum.ranks[i - 1]
    if (prev && r.xp < prev.xp)
      errors.push({
        file: CUR,
        message: `Rang "${r.id}": XP (${r.xp}) kleiner als beim Rang davor (${prev.xp})`,
      })
    if (!r.checkride) return
    if (i === 0)
      errors.push({
        file: CUR,
        message: `Rang "${r.id}": Der erste Rang kann keinen Checkride haben`,
      })
    if (!scenarios.has(r.checkride.scenario))
      errors.push({
        file: CUR,
        message: `Rang "${r.id}": Checkride-Szenario "${r.checkride.scenario}" existiert nicht`,
      })
    for (const req of r.checkride.requires) {
      if (!modules.has(req) && !lessons.has(req))
        errors.push({
          file: CUR,
          message: `Rang "${r.id}": Voraussetzung "${req}" ist weder Modul noch Lektion`,
        })
      // Zusatzqualifikationen bringen XP und Abzeichen, sind aber keine Voraussetzung für Checkrides
      const owner = modules.get(req) ?? modules.get(lessonOwner.get(req) ?? '')
      if (owner?.group === 'extra') {
        errors.push({
          file: CUR,
          message: `Rang "${r.id}": Voraussetzung "${req}" gehört zur Zusatzqualifikation "${owner.id}" – die sind keine Voraussetzung für Checkrides`,
        })
      }
    }
  })
  // Empfohlene Pfade: Lektionen, die es gibt, je einmal, aus spielbaren Modulen, ohne Vertiefung
  {
    const pathIds = new Set<string>()
    for (const path of curriculum.paths) {
      if (pathIds.has(path.id))
        errors.push({ file: CUR, message: `Pfad "${path.id}" gibt es mehrmals` })
      pathIds.add(path.id)
      const seen = new Set<string>()
      for (const lid of path.lessons) {
        if (seen.has(lid))
          errors.push({
            file: CUR,
            message: `Pfad "${path.id}": Lektion "${lid}" steht mehrmals darin`,
          })
        seen.add(lid)
        const owner = modules.get(lessonOwner.get(lid) ?? '')
        if (!lessons.has(lid) || !owner)
          errors.push({
            file: CUR,
            message: `Pfad "${path.id}": Lektion "${lid}" gibt es nicht im Lehrplan`,
          })
        else if (owner.status !== 'available')
          errors.push({
            file: CUR,
            message: `Pfad "${path.id}": Lektion "${lid}" gehört zu Modul "${owner.id}", das noch nicht spielbar ist`,
          })
        else if (owner.deepDive.includes(lid))
          errors.push({
            file: CUR,
            message: `Pfad "${path.id}": Lektion "${lid}" ist eine Vertiefung – die empfiehlt der Ausbildungsweg nicht`,
          })
      }
    }
  }
  for (const lesson of lessons.values()) {
    if (!lessonOwner.has(lesson.id))
      errors.push({
        file: lesson.file,
        message: `Lektion "${lesson.id}" ist keinem Modul zugeordnet`,
      })
    // Lernziele: Anzahl und Zuordnung zu Übungen/Szenarien dieser Lektion (ohne `goals` prüft das ein Test über alle Lektionen)
    if (lesson.goals)
      for (const message of goalProblems(lesson)) errors.push({ file: lesson.file, message })
    for (const step of lesson.steps) {
      if (step.kind === 'drill' && !drills.has(step.drillId)) {
        errors.push({ file: lesson.file, message: `Übung "${step.drillId}" existiert nicht` })
      }
      // Eine Serie braucht jedes Mal neue Werte – sonst käme mehrmals dieselbe Aufgabe
      const seriesDrill =
        step.kind === 'drill' && step.series ? drills.get(step.drillId) : undefined
      if (seriesDrill && !rollsNewValues(seriesDrill, exchanges)) {
        errors.push({
          file: lesson.file,
          message: `::drill{id=${seriesDrill.id} series}: Die Übung bekommt beim Würfeln keine neuen Werte (keine vars, kein Funkspruch mit vars, kein Typ, der selbst würfelt) – eine Serie brächte mehrmals dieselbe Aufgabe`,
        })
      }
      if (step.kind === 'hangar' && !hangar.has(step.cardId)) {
        errors.push({ file: lesson.file, message: `Hangar-Karte "${step.cardId}" existiert nicht` })
      }
      if (step.kind === 'scenario') {
        for (const id of step.pick ?? [step.scenarioId]) {
          if (!scenarios.has(id))
            errors.push({ file: lesson.file, message: `Szenario "${id}" existiert nicht` })
        }
      }
      if (step.kind === 'read') checkMarkdown(step.markdown, lesson.file, undefined, 'lesson')
    }
  }
  for (const card of hangar.values()) checkMarkdown(card.markdown, card.file, undefined, 'hangar')

  // --- Themenseiten: Text, Glossar-Begriffe und Verweise vom Glossar auf die Seiten ---------------
  const termOwner = new Map<string, string>()
  for (const topic of topics.values()) {
    checkMarkdown(topic.markdown, topic.file, undefined, 'topic')
    for (const term of topic.terms) {
      const entry = lookupTerm(glossary, term)
      if (!entry) {
        errors.push({
          file: topic.file,
          message: `terms: "${term}" steht nicht im Glossar (brevity.yaml, prowords.yaml oder basics.yaml)`,
        })
        continue
      }
      if (entry.topic && entry.topic !== topic.id)
        errors.push({
          file: topic.file,
          message: `terms: "${term}" verweist im Glossar auf die Themenseite "${entry.topic}", nicht auf diese`,
        })
      const other = termOwner.get(entry.key)
      if (other && other !== topic.id)
        errors.push({
          file: topic.file,
          message: `terms: "${term}" gehört schon zur Themenseite "${other}"`,
        })
      termOwner.set(entry.key, topic.id)
    }
  }
  for (const [file, list] of [
    ['content/glossary/brevity.yaml', brevity ?? []],
    ['content/glossary/prowords.yaml', prowords ?? []],
    ['content/glossary/basics.yaml', basics ?? []],
  ] as const) {
    for (const t of list) {
      if (t.topic && !topics.has(t.topic))
        errors.push({
          file,
          message: `${t.word}: Themenseite "${t.topic}" gibt es nicht (content/topics/${t.topic}.md)`,
        })
    }
  }

  /** Prüft einen Verweis innerhalb der App (`[Text](/wissen/<id>)`). Ergibt eine Fehlermeldung oder null. */
  function checkInternalLink(to: string): string | null {
    const [path] = to.split(/[?#]/)
    const [, area, rest, ...more] = path.split('/')
    if (more.length > 0) return 'unbekanntes Ziel'
    if (area === 'wissen')
      return rest === undefined || rest === '' || topics.has(rest)
        ? null
        : `Themenseite "${rest}" gibt es nicht`
    if (area === 'lesson')
      return rest && lessons.has(rest) ? null : `Lektion "${rest ?? ''}" gibt es nicht`
    if (['hangar', 'glossary', 'fortschritt'].includes(area) && rest === undefined) return null
    if (area === 'einstellungen')
      return rest === undefined || SETTINGS_TABS.includes(rest)
        ? null
        : `Einstellungen "${rest}" gibt es nicht (${SETTINGS_TABS.join(', ')})`
    return 'unbekanntes Ziel (erlaubt: /wissen/<id>, /lesson/<id>, /hangar, /glossary, /fortschritt, /einstellungen/<bereich>)'
  }

  /** `place`: Leseseite einer Lektion, Hangar-Karte oder Themenseite (ganzseitige Bausteine gibt es nur in Lektionen). */
  function checkMarkdown(
    markdown: string,
    file: string,
    vars: Record<string, VarSpec> | undefined,
    place: 'lesson' | 'hangar' | 'topic',
  ) {
    for (const to of findInternalLinks(markdown)) {
      const problem = checkInternalLink(to)
      if (problem) errors.push({ file, message: `Link (${to}): ${problem}` })
    }
    for (const d of findDirectives(markdown)) {
      // Name, Form und Attribute aus der Liste der Bausteine (directives.ts); danach die Werte
      const spec = directiveSpec(d.name)
      if (!spec) {
        errors.push({ file, message: `Unbekannte Direktive "${d.name}"` })
        continue
      }
      if (spec.form === 'page') {
        // Übung, Hangar-Karte und Szenario stehen allein auf ihrer Seite – mitten im Text würden sie nie angezeigt
        const message =
          place === 'lesson'
            ? `::${d.name}{id=${d.attributes.id}} muss allein auf einer Seite stehen (--- davor und danach)`
            : `::${d.name} gibt es nur auf Lektionsseiten, nicht in ${place === 'topic' ? 'Themenseiten' : 'Hangar-Karten'}`
        errors.push({ file, message })
        continue
      }
      for (const problem of directiveProblems(d.name, d.attributes, d.container))
        errors.push({ file, message: `${directiveLabel(d.name)}: ${problem}` })
      switch (d.name) {
        case 'call': {
          const x = exchanges.get(d.attributes.id ?? '')
          if (!x)
            errors.push({
              file,
              message: `::call: Funkspruch "${d.attributes.id}" existiert nicht`,
            })
          else if (d.attributes.as && !(x.perspective ?? []).includes(d.attributes.as)) {
            errors.push({
              file,
              message: `::call: "${d.attributes.as}" ist keine Perspektive von "${x.id}" (perspective: [${(x.perspective ?? []).join(', ')}])`,
            })
          }
          break
        }
        case 'sim':
          if (!SIMS.includes(d.attributes.sim as never))
            errors.push({
              file,
              message: `:::sim: unbekannte Sim "${d.attributes.sim}" (erlaubt: ${SIMS.join(', ')})`,
            })
          break
        case 'aircraft': {
          // Ein Kasten darf für mehrere Muster gelten: :::aircraft{aircraft=p51,p47}
          const ids = (d.attributes.aircraft ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
          if (!ids.length) errors.push({ file, message: `:::aircraft: Flugzeug fehlt` })
          for (const a of ids) {
            if (!aircraftIds.has(a))
              errors.push({
                file,
                message: `:::aircraft: unbekanntes Flugzeug "${a}" (steht nicht in ${AC})`,
              })
          }
          break
        }
        case 'era': {
          // Auch für mehrere Epochen: :::era{era=ww2,cold-war}
          const eras = (d.attributes.era ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
          if (!eras.length) errors.push({ file, message: `:::era: Epoche fehlt` })
          for (const e of eras) {
            if (!ERAS.includes(e as never))
              errors.push({
                file,
                message: `:::era: unbekannte Epoche "${e}" (erlaubt: ${ERAS.join(', ')})`,
              })
          }
          break
        }
        case 'layer':
          if (!LAYERS.includes(d.attributes.layer as never))
            errors.push({ file, message: `:::layer: unbekannte Ebene "${d.attributes.layer}"` })
          break
        case 'chart': {
          if (!['airport', 'approach'].includes(d.attributes.kind ?? ''))
            errors.push({ file, message: `::chart: kind muss airport oder approach sein` })
          if (d.attributes.airfield && !airfields.some((a) => a.id === d.attributes.airfield)) {
            errors.push({
              file,
              message: `::chart: Flugplatz "${d.attributes.airfield}" existiert nicht`,
            })
          }
          if (d.attributes.freqs && !['sim', 'real'].includes(d.attributes.freqs))
            errors.push({ file, message: `::chart: freqs muss sim oder real sein` })
          break
        }
        case 'pattern': {
          shows('pattern', file)
          const a = d.attributes
          const variant = (a.variant ?? 'rect') as PatternVariant
          const knownVariant = PATTERN_VARIANTS.includes(variant)
          // Erlaubte Werte wie im Schema der Übungen und Szenarien (eine Liste, keine Kopie)
          if (!knownVariant)
            errors.push({
              file,
              message: `::pattern: variant muss ${PATTERN_VARIANTS.join(' oder ')} sein`,
            })
          const sides: readonly string[] = patternSideSchema.options
          if (a.side !== undefined && !sides.includes(a.side))
            errors.push({ file, message: `::pattern: side muss ${sides.join(' oder ')} sein` })
          const atcs: readonly string[] = PATTERN_ATC
          if (a.atc !== undefined && !atcs.includes(a.atc))
            errors.push({ file, message: `::pattern: atc muss ${atcs.join(' oder ')} sein` })
          if (a.pos !== undefined && knownVariant) {
            const problem = patternPosProblem(a.pos, variant)
            if (problem) errors.push({ file, message: `::pattern: ${problem}` })
          }
          if (a.airfield !== undefined && !airfields.some((x) => x.id === a.airfield)) {
            errors.push({ file, message: `::pattern: Flugplatz "${a.airfield}" existiert nicht` })
          }
          break
        }
        case 'muster':
          sampleDocUser ??= file
          if (!SAMPLE_DOCS.includes(d.attributes.doc as never)) {
            errors.push({
              file,
              message: `::muster: doc muss eines von ${SAMPLE_DOCS.join(', ')} sein`,
            })
          }
          break
        case 'sketch':
          if (!SKETCHES.includes(d.attributes.kind as never))
            errors.push({
              file,
              message: `::sketch: unbekannte Skizze "${d.attributes.kind}" (erlaubt: ${SKETCHES.join(', ')})`,
            })
          else if (sketchFiles.includes(d.attributes.kind as SketchTextFile))
            shows(d.attributes.kind as SketchTextFile, file)
          break
      }
    }
    for (const term of findTerms(markdown)) {
      if (!lookupTerm(glossary, term))
        errors.push({
          file,
          message: `:term[${term}]: Begriff steht nicht im Glossar (brevity.yaml, prowords.yaml oder basics.yaml)`,
        })
    }
    checkPlaceholders(markdown, vars, file, 'Text')
  }

  /** `outer`: Variablen, die schon vorher feststehen (bei einer Übung die des Funkspruchs). */
  function checkVarSpecs(
    vars: Record<string, VarSpec> | undefined,
    file: string,
    where: string,
    outer: Record<string, VarSpec> = {},
  ) {
    const seen: string[] = []
    const kinds = new Map<string, string>()
    for (const [name, spec] of Object.entries(vars ?? {})) {
      if (BUILTIN_VARS.includes(name as never))
        errors.push({
          file,
          message: `${where}: Variable "${name}" überschreibt eine eingebaute Variable`,
        })
      // Platzhalter in oneOf-Werten füllen die vorher definierten Variablen
      if ('oneOf' in spec) {
        for (const t of spec.oneOf.flatMap((i) =>
          typeof i === 'string' ? [i] : [i.text, i.spoken],
        )) {
          for (const p of findPlaceholders(t)) {
            if (
              !seen.includes(p.root) &&
              !BUILTIN_VARS.includes(p.root as never) &&
              !(p.root in outer && p.root !== name)
            ) {
              errors.push({
                file,
                message: `${where}: Platzhalter "{${p.raw}}" in oneOf von "${name}" muss vorher definiert sein`,
              })
            }
            checkTaxiPlaceholder(p, { ...outer, ...vars }, file, where)
          }
        }
      }
      if ('pool' in spec) {
        const ok =
          ['airfields', 'maps', 'carriers', 'aircraft'].includes(spec.pool) ||
          (spec.pool.startsWith('callsigns.') && callsigns![spec.pool.slice(10)] !== undefined)
        if (!ok) errors.push({ file, message: `${where}: unbekannter Pool "${spec.pool}"` })
        if (
          spec.sameMap !== undefined &&
          (spec.pool !== 'airfields' || kinds.get(spec.sameMap) !== 'airfields')
        ) {
          errors.push({
            file,
            message: `${where}: sameMap "${spec.sameMap}" braucht pool: airfields und eine vorher definierte Flugplatz-Variable`,
          })
        }
        if (spec.neighbor && spec.pool !== 'airfields') {
          errors.push({ file, message: `${where}: neighbor gibt es nur bei pool: airfields` })
        }
        kinds.set(name, spec.pool)
      }
      if ('distinctFrom' in spec) {
        for (const other of spec.distinctFrom ?? []) {
          if (!seen.includes(other) && !BUILTIN_VARS.includes(other as never)) {
            errors.push({
              file,
              message: `${where}: distinctFrom "${other}" muss vor "${name}" definiert sein`,
            })
          }
        }
      }
      if (('weather' in spec || 'commplan' in spec) && spec.airfield !== undefined) {
        if (kinds.get(spec.airfield) !== 'airfields') {
          errors.push({
            file,
            message: `${where}: airfield "${spec.airfield}" muss eine vorher definierte Variable mit pool: airfields sein`,
          })
        }
      }
      if ('number' in spec && spec.range && spec.range[0] > spec.range[1]) {
        errors.push({ file, message: `${where}: range von "${name}" ist verkehrt herum` })
      }
      if ('int' in spec && spec.int[0] > spec.int[1])
        errors.push({ file, message: `${where}: int von "${name}" ist verkehrt herum` })
      if ('derive' in spec) {
        const refs = [...(spec.from ? [spec.from] : []), ...(spec.of ?? [])]
        if ((spec.derive === 'offset' || spec.derive === 'reciprocal') && !spec.from) {
          errors.push({ file, message: `${where}: derive ${spec.derive} braucht "from"` })
        }
        if ((spec.derive === 'min' || spec.derive === 'max' || spec.derive === 'sum') && !spec.of) {
          errors.push({ file, message: `${where}: derive ${spec.derive} braucht "of"` })
        }
        for (const r of refs) {
          // „from“ darf ein Unterfeld nennen („apc.course“); dann muss die Variable davor stehen
          const base = r.split('.')[0]
          if (!seen.includes(base) && !BUILTIN_VARS.includes(base as never))
            errors.push({
              file,
              message: `${where}: derive-Quelle "${r}" muss vor "${name}" definiert sein`,
            })
        }
      }
      if ('geo' in spec) kinds.set(name, 'geo')
      if ('casArea' in spec) {
        kinds.set(name, 'casArea')
        if (!aircraftIds.has(spec.aircraft))
          errors.push({
            file,
            message: `${where}: casArea "${name}": unbekanntes Flugzeug "${spec.aircraft}"`,
          })
        else if (!cas!.weapons.some((w) => w.aircraft.includes(spec.aircraft))) {
          errors.push({
            file,
            message: `${where}: casArea "${name}": keine Waffe für "${spec.aircraft}" in content/pools/cas.yaml`,
          })
        }
      }
      if ('number' in spec && spec.digits !== undefined && spec.number !== 'mgrs')
        errors.push({ file, message: `${where}: digits gibt es nur bei number: mgrs` })
      // Luftdruck nach der Phraseologie des Platzes: Ohne Platz wüsste der Würfel nicht, ob inHg oder hPa
      if ('number' in spec && spec.number === 'pressure') {
        if (spec.airfield === undefined || kinds.get(spec.airfield) !== 'airfields') {
          errors.push({
            file,
            message: `${where}: number: pressure "${name}" braucht airfield = vorher definierte Flugplatz-Variable`,
          })
        }
        if (spec.range || spec.step || spec.above) {
          errors.push({
            file,
            message: `${where}: number: pressure "${name}" hat kein range, step oder above (inHg oder hPa je nach Platz)`,
          })
        }
      } else if ('number' in spec && spec.airfield !== undefined) {
        // Höhe mit Platz: über der Übergangsfläche der Karte als Flight Level
        if (spec.number !== 'altitude')
          errors.push({
            file,
            message: `${where}: airfield gibt es bei number nur für pressure und altitude`,
          })
        else if (kinds.get(spec.airfield) !== 'airfields') {
          errors.push({
            file,
            message: `${where}: number: altitude "${name}": airfield muss eine vorher definierte Flugplatz-Variable sein`,
          })
        }
      }
      if ('number' in spec && spec.vfr) {
        if (spec.number !== 'altitude')
          errors.push({ file, message: `${where}: vfr gibt es nur bei number: altitude` })
        for (const ref of [spec.vfr.from, spec.vfr.to]) {
          if (kinds.get(ref) !== 'airfields')
            errors.push({
              file,
              message: `${where}: vfr "${ref}" muss eine vorher definierte Flugplatz-Variable sein`,
            })
        }
      }
      if ('weather' in spec) kinds.set(name, 'weather')
      if ('commplan' in spec) kinds.set(name, 'commplan')
      if ('chart' in spec) {
        kinds.set(name, `chart:${spec.chart}`)
        if (kinds.get(spec.airfield) !== 'airfields')
          errors.push({
            file,
            message: `${where}: chart braucht airfield = vorher definierte Flugplatz-Variable`,
          })
        if (spec.commplan && kinds.get(spec.commplan) !== 'commplan')
          errors.push({
            file,
            message: `${where}: commplan "${spec.commplan}" muss eine vorher definierte commplan-Variable sein`,
          })
        if (spec.weather && kinds.get(spec.weather) !== 'weather')
          errors.push({
            file,
            message: `${where}: weather "${spec.weather}" muss eine vorher definierte Wetter-Variable sein`,
          })
      }
      seen.push(name)
    }
  }

  /** `when: cas.laser` wie einen Platzhalter prüfen. */
  const whenText = (when: string | undefined) => (when ? `{${when.replace(/^!/, '')}}` : '')

  function checkPlaceholders(
    text: string,
    vars: Record<string, VarSpec> | undefined,
    file: string,
    where: string,
  ) {
    // Ein Baustein, der nur einen Schalter hat (::pattern{annotate}), sieht aus wie ein Platzhalter
    for (const p of findPlaceholders(text.replace(/(:{2,}[a-z]+)\{[a-z]+\}/g, '$1'))) {
      if (!BUILTIN_VARS.includes(p.root as never) && !(vars && p.root in vars)) {
        errors.push({ file, message: `${where}: Platzhalter "{${p.raw}}" ist nicht definiert` })
      }
      checkTaxiPlaceholder(p, vars, file, where)
    }
  }

  /**
   * Rollwege ({af.taxi}, {af.taxiIn}) stehen nur an Plätzen mit belegten Rollwegen: Die Flugplatz-Variable braucht
   * `require: [taxiways]`, sonst käme ein Platz ohne Rollwege und mit „—“ statt Buchstaben in der Freigabe.
   */
  function checkTaxiPlaceholder(
    p: Placeholder,
    vars: Record<string, VarSpec> | undefined,
    file: string,
    where: string,
  ) {
    const spec = vars?.[p.root]
    if (p.path[0] !== 'taxi' && p.path[0] !== 'taxiIn') return
    if (
      spec &&
      'pool' in spec &&
      spec.pool === 'airfields' &&
      !spec.require?.includes('taxiways')
    ) {
      errors.push({
        file,
        message: `${where}: "{${p.raw}}" braucht ${p.root}: { pool: airfields, require: [taxiways] }`,
      })
    }
  }

  for (const x of exchanges.values()) {
    const file = exchangeFile.get(x.id)!
    const where = `Funkspruch "${x.id}"`
    checkVarSpecs(x.vars, file, where)
    checkAircraft(x.aircraft, file, where)
    checkCallsignPool(x.callsignPool, file, where)
    const texts = [x.title, x.context ?? '', x.freq ?? '', x.place ?? '']
    for (const t of x.transmissions) {
      texts.push(
        t.speaker,
        t.note ?? '',
        whenText(t.when),
        typeof t.readability === 'string' ? t.readability : '',
      )
      for (const s of t.segments) {
        texts.push(s.text, s.note ?? '', whenText(s.when))
        checkMore(s.more, file, `${where}, „${s.text}“`)
      }
      if (!roles.has(t.segments[0].role))
        errors.push({ file, message: `${where}: Rolle fehlt in roles.yaml` })
      if (t.mix) {
        const self = x.transmissions.indexOf(t)
        if (t.mix.some((m) => m === self || !x.transmissions[m] || x.transmissions[m].mix)) {
          errors.push({
            file,
            message: `${where}: mix [${t.mix.join(', ')}] muss auf zwei andere, normale Übertragungen zeigen`,
          })
        }
      }
    }
    for (const t of texts) checkPlaceholders(t, x.vars, file, where)
    const stations = new Set(x.transmissions.map((t) => t.station).filter(Boolean))
    for (const p of x.perspective ?? []) {
      // Flight-Positionen dürfen auch stumm sein (z. B. Two nach „push“)
      if (!stations.has(p) && !(p in FLIGHT_STATIONS)) {
        errors.push({
          file,
          message: `${where}: Perspektive "${p}" hat keine Übertragung mit station: ${p}`,
        })
      }
    }
  }

  for (const d of drills.values()) {
    const file = drillFile.get(d.id)!
    const where = `Übung "${d.id}"`
    // Variablen des Funkspruchs stehen vor denen der Übung fest (sie ersetzen gleichnamige an derselben Stelle)
    checkVarSpecs(
      d.vars,
      file,
      where,
      'call' in d && d.call ? exchanges.get(d.call)?.vars : undefined,
    )
    checkAircraft(d.aircraft, file, where)
    checkCallsignPool(d.callsignPool, file, where)
    const texts: string[] = [d.prompt ?? '', d.explain ?? '']
    // Übungen mit Funkspruch kennen auch dessen Variablen
    const callId = 'call' in d ? d.call : undefined
    const x = callId ? exchanges.get(callId) : undefined
    if (callId && !x)
      errors.push({ file, message: `${where}: Funkspruch "${callId}" existiert nicht` })
    // Merk-Übung: Variablen aller beteiligten Funksprüche (gehört und Readback)
    const memoryCalls =
      d.type === 'memory'
        ? [d.few, d.many]
            .flatMap((src) => [src.call, src.answerCall].filter((c): c is string => !!c))
            .map((c) => exchanges.get(c))
        : []
    const memoryVars: Record<string, VarSpec> = Object.assign(
      {},
      ...memoryCalls.map((m) => m?.vars ?? {}),
    )
    const scope: Record<string, VarSpec> = { ...memoryVars, ...(x?.vars ?? {}), ...(d.vars ?? {}) }
    const transmissionOf = (index: number | undefined) => {
      if (!x) return null
      const idx =
        index ??
        Math.max(
          0,
          x.transmissions.findIndex((t) => t.you),
        )
      const t = x.transmissions[idx]
      if (!t)
        errors.push({
          file,
          message: `${where}: Übertragung ${index ?? '(you)'} existiert nicht in "${callId}"`,
        })
      return t ? { t, idx } : null
    }

    // Hörprobe (choice, input): die Übertragung muss es geben
    if ((d.type === 'choice' || d.type === 'input') && d.call) {
      transmissionOf(d.transmission ?? 0)
      texts.push(d.noAudio ?? '')
    }

    // Rahmen und Lage (call, build, cloze): oben Rufzeichen, Ort und Funk, darunter Lage (situation) und Auftrag (prompt)
    if (d.type === 'call' || d.type === 'build' || d.type === 'cloze') {
      texts.push(d.situation ?? '', d.place ?? '', d.freq ?? '')
      if (!d.situation)
        errors.push({
          file,
          message: `${where}: Lage fehlt (situation) – der Auftrag steht in prompt`,
        })
      if (x && !(d.place ?? x.place))
        errors.push({
          file,
          message: `${where}: Ort fehlt (place an der Übung oder am Funkspruch "${x.id}")`,
        })
      if (x && !(d.freq ?? x.freq))
        errors.push({
          file,
          message: `${where}: Funk fehlt (freq an der Übung oder am Funkspruch "${x.id}")`,
        })
      for (const t of [d.prompt, d.situation]) {
        const dup = frameDuplicate(t)
        if (dup) errors.push({ file, message: `${where}: ${dup}` })
      }
    }

    switch (d.type) {
      case 'choice': {
        texts.push(...d.options)
        const answers = Array.isArray(d.answer) ? d.answer : [d.answer]
        for (const a of answers) {
          if (a >= d.options.length)
            errors.push({ file, message: `${where}: answer ${a} liegt außerhalb der Optionen` })
        }
        if (new Set(answers).size !== answers.length)
          errors.push({ file, message: `${where}: answer enthält Doppelungen` })
        break
      }
      case 'match':
        texts.push(...d.pairs.flat())
        break
      case 'input':
        texts.push(...d.accept, d.hint ?? '', d.placeholder ?? '')
        break
      case 'build': {
        texts.push(...d.distractors)
        if (d.pick !== undefined && d.pick > d.distractors.length)
          errors.push({
            file,
            message: `${where}: pick ${d.pick} ist größer als der Pool (${d.distractors.length} Störbausteine)`,
          })
        const r = transmissionOf(d.transmission)
        if (r && r.t.segments.length < 2)
          errors.push({ file, message: `${where}: Baukasten braucht mindestens 2 Segmente` })
        break
      }
      case 'anatomy': {
        const r = transmissionOf(d.transmission)
        if (r && !r.t.segments.some((s) => s.role === d.target)) {
          errors.push({
            file,
            message: `${where}: Rolle "${d.target}" kommt in Übertragung ${r.idx} nicht vor`,
          })
        }
        break
      }
      case 'cloze': {
        const r = transmissionOf(d.transmission)
        if (r) {
          for (const b of d.blanks) {
            if (b >= r.t.segments.length)
              errors.push({
                file,
                message: `${where}: Lücke ${b} gibt es in Übertragung ${r.idx} nicht`,
              })
          }
          if (d.blanks.length >= r.t.segments.length)
            errors.push({ file, message: `${where}: Mindestens ein Segment muss sichtbar bleiben` })
        }
        break
      }
      case 'sequence': {
        if (!d.items && !d.call)
          errors.push({ file, message: `${where}: sequence braucht items oder call` })
        if (d.items && d.call)
          errors.push({ file, message: `${where}: sequence hat items UND call – bitte nur eins` })
        if (d.items) texts.push(...d.items)
        if (x) {
          const list = d.transmissions ?? x.transmissions.map((_, i) => i)
          if (list.length < 2)
            errors.push({ file, message: `${where}: mindestens 2 Übertragungen nötig` })
          for (const i of list) {
            if (!x.transmissions[i])
              errors.push({
                file,
                message: `${where}: Übertragung ${i} existiert nicht in "${callId}"`,
              })
          }
        }
        break
      }
      case 'form': {
        texts.push(d.context ?? '')
        if (d.chart && !(scope[d.chart] && 'chart' in scope[d.chart]))
          errors.push({ file, message: `${where}: "${d.chart}" ist keine Karten-Variable` })
        for (const f of d.fields) texts.push(f.label, f.placeholder ?? '', ...f.accept)
        if (x) transmissionOf(d.transmission)
        break
      }
      case 'call': {
        texts.push(d.hint ?? '')
        if (x && d.as && !(x.perspective ?? []).includes(d.as)) {
          errors.push({
            file,
            message: `${where}: "${d.as}" ist keine Perspektive von "${callId}"`,
          })
        }
        if (x && d.expect === 'call') {
          const hasYou =
            d.transmission !== undefined ||
            x.transmissions.some((t) => t.you) ||
            (x.perspective?.length ?? 0) > 0
          if (!hasYou)
            errors.push({
              file,
              message: `${where}: keine eigene Übertragung (you, station oder transmission)`,
            })
          if (d.transmission !== undefined) transmissionOf(d.transmission)
        }
        if (x && d.show !== undefined && d.show > x.transmissions.length) {
          errors.push({
            file,
            message: `${where}: show ${d.show} ist größer als die Zahl der Übertragungen`,
          })
        }
        break
      }
      case 'chart-tap': {
        const spec = scope[d.chart]
        if (!spec || !('chart' in spec)) {
          errors.push({ file, message: `${where}: "${d.chart}" ist keine Karten-Variable` })
        } else {
          for (const t of Array.isArray(d.target) ? d.target : [d.target]) {
            const ok =
              CHART_ELEMENTS.includes(t as never) ||
              t === 'rwy:active' ||
              /^rwy:\d{2}[LRC]?$/.test(t)
            if (!ok) errors.push({ file, message: `${where}: unbekanntes Kartenelement "${t}"` })
            if (spec.chart === 'airport' && APPROACH_ONLY.includes(t))
              errors.push({ file, message: `${where}: "${t}" gibt es nur auf der Anflugkarte` })
          }
        }
        break
      }
      case 'pattern-tap': {
        shows('pattern', file)
        if ((d.target === undefined) === (d.hear === undefined))
          errors.push({ file, message: `${where}: entweder target oder hear` })
        const targets =
          d.target === undefined ? [] : Array.isArray(d.target) ? d.target : [d.target]
        for (const t of targets) {
          const problem = patternPosProblem(t, d.variant)
          if (problem) errors.push({ file, message: `${where}: ${problem}` })
        }
        if (new Set(targets).size !== targets.length)
          errors.push({ file, message: `${where}: target enthält Doppelungen` })
        // Hörprobe: Jede Stelle braucht einen Funkspruch – den eigenen (call) oder den der Stelle im Schema
        for (const h of d.hear ?? []) {
          const at = typeof h === 'string' ? h : h.at
          const call = typeof h === 'string' ? undefined : h.call
          const problem = patternPosProblem(at, d.variant)
          if (problem) errors.push({ file, message: `${where}: hear: ${problem}` })
          else if (call && !exchanges.has(call))
            errors.push({ file, message: `${where}: hear: Funkspruch "${call}" existiert nicht` })
          else if (
            !call &&
            sketches.pattern &&
            !patternRadio(sketches.pattern, at, d.variant, d.atc).call
          ) {
            errors.push({
              file,
              message: `${where}: hear: An der Stelle "${at}" funkt im Schema niemand – dort einen Funkspruch (call) angeben`,
            })
          }
          if (typeof h !== 'string' && h.explain) texts.push(h.explain)
        }
        if (d.airfield) {
          const spec = scope[d.airfield]
          if (spec && !('pool' in spec && spec.pool === 'airfields')) {
            errors.push({ file, message: `${where}: "${d.airfield}" ist keine Flugplatz-Variable` })
          } else if (!spec && !airfields.some((a) => a.id === d.airfield)) {
            errors.push({
              file,
              message: `${where}: airfield "${d.airfield}" ist weder eine Flugplatz-Variable der Übung noch eine Flugplatz-ID`,
            })
          }
        }
        break
      }
      case 'plot': {
        texts.push(d.context ?? '')
        const spec = scope[d.geo]
        if (!spec || !('geo' in spec))
          errors.push({ file, message: `${where}: "${d.geo}" ist keine geo-Variable` })
        break
      }
      case 'nineline': {
        const rb = d.readback ? exchanges.get(d.readback) : undefined
        if (d.readback && !rb)
          errors.push({
            file,
            message: `${where}: Readback-Funkspruch "${d.readback}" existiert nicht`,
          })
        if (rb && !rb.transmissions.some((t) => t.you))
          errors.push({
            file,
            message: `${where}: Readback "${d.readback}" hat keine eigene Übertragung (you: true)`,
          })
        const full = { ...scope, ...(rb?.vars ?? {}) }
        const areas = Object.entries(full).filter(([, spec]) => 'casArea' in spec)
        if (d.area ? !(full[d.area] && 'casArea' in full[d.area]) : areas.length === 0) {
          errors.push({
            file,
            message: `${where}: ${d.area ? `"${d.area}" ist keine casArea-Variable` : 'keine casArea-Variable im Funkspruch oder in der Übung'}`,
          })
        }
        break
      }
      case 'memory': {
        texts.push(d.situation ?? '', d.place ?? '', d.freq ?? '')
        for (const [name, src] of [
          ['few', d.few],
          ['many', d.many],
        ] as const) {
          const hx = exchanges.get(src.call)
          const ax = src.answerCall ? exchanges.get(src.answerCall) : hx
          if (!hx)
            errors.push({
              file,
              message: `${where}: ${name}: Funkspruch "${src.call}" existiert nicht`,
            })
          if (src.answerCall && !ax)
            errors.push({
              file,
              message: `${where}: ${name}: Funkspruch "${src.answerCall}" existiert nicht`,
            })
          if (!hx || !ax) continue
          const heard = Array.isArray(src.heard) ? src.heard : [src.heard]
          for (const h of heard) {
            const t = hx.transmissions[h]
            if (!t)
              errors.push({
                file,
                message: `${where}: ${name}: Übertragung ${h} gibt es in "${hx.id}" nicht`,
              })
            else if (t.you)
              errors.push({
                file,
                message: `${where}: ${name}: Übertragung ${h} ist deine eigene – gehört wird die Gegenstelle`,
              })
          }
          const answer =
            src.answer ??
            (ax === hx
              ? hx.transmissions.findIndex((t, i) => i > Math.max(...heard) && t.you)
              : ax.transmissions.findIndex((t) => t.you))
          if (answer < 0 || !ax.transmissions[answer]?.you) {
            errors.push({
              file,
              message: `${where}: ${name}: kein eigener Readback (you: true) in "${ax.id}"`,
            })
          }
          texts.push(src.situation ?? '')
        }
        if (!d.situation && !(d.few.situation && d.many.situation)) {
          errors.push({
            file,
            message: `${where}: Lage fehlt (situation) – der Auftrag steht in prompt`,
          })
        }
        break
      }
      case 'generated':
        break
    }
    for (const t of texts) checkPlaceholders(t, scope, file, where)
  }

  for (const sc of scenarios.values()) {
    const file = scenarioFile.get(sc.id)!
    const where = `Szenario "${sc.id}"`
    checkVarSpecs(sc.vars, file, where)
    checkAircraft(sc.aircraft, file, where)
    checkCallsignPool(sc.callsignPool, file, where)
    const texts: string[] = [sc.title, sc.summary]
    const tr = (t: Transmission) => {
      texts.push(t.speaker, t.note ?? '', whenText(t.when))
      for (const seg of t.segments) {
        texts.push(seg.text, seg.note ?? '', ...(seg.alt ?? []), whenText(seg.when))
        checkMore(seg.more, file, `${where}, „${seg.text}“`)
      }
    }
    texts.push(sc.place ?? '', sc.self ?? '')
    if (!sc.place && !sc.steps[0]?.place)
      errors.push({
        file,
        message: `${where}: Ort fehlt (place am Szenario oder am ersten Schritt)`,
      })
    sc.steps.forEach((st, i) => {
      texts.push(
        st.stage,
        st.situation ?? '',
        st.task ?? '',
        st.place ?? '',
        st.freq ?? '',
        st.explain ?? '',
      )
      if (st.you && !st.task)
        errors.push({
          file,
          message: `${where}, Schritt ${i + 1}: Auftrag fehlt (task) – was sollst du funken?`,
        })
      for (const t of [st.situation, st.task]) {
        const dup = frameDuplicate(t)
        if (dup) errors.push({ file, message: `${where}, Schritt ${i + 1}: ${dup}` })
      }
      st.hear.forEach(tr)
      st.reply.forEach(tr)
      if (st.you) {
        tr(st.you.transmission)
        texts.push(...st.you.distractors, ...(st.you.wrong ?? []), st.you.hint ?? '')
        if (st.you.mode === 'choice' && !st.you.wrong)
          errors.push({ file, message: `${where}, Schritt ${i + 1}: mode choice braucht "wrong"` })
        if (st.you.mode === 'build' && st.you.transmission.segments.length < 2)
          errors.push({
            file,
            message: `${where}, Schritt ${i + 1}: Baukasten braucht mindestens 2 Segmente`,
          })
        if (st.you.pick !== undefined && st.you.pick > st.you.distractors.length)
          errors.push({
            file,
            message: `${where}, Schritt ${i + 1}: pick ${st.you.pick} ist größer als der Pool (${st.you.distractors.length} Störbausteine)`,
          })
      }
      if (st.you && st.silence)
        errors.push({
          file,
          message: `${where}, Schritt ${i + 1}: you und silence schließen sich aus`,
        })
      if (st.decode) {
        const spec = sc.vars?.[st.decode.area]
        if (!spec || !('casArea' in spec))
          errors.push({
            file,
            message: `${where}, Schritt ${i + 1}: decode.area "${st.decode.area}" ist keine casArea-Variable`,
          })
        if (st.you || st.silence)
          errors.push({
            file,
            message: `${where}, Schritt ${i + 1}: decode schließt you und silence aus`,
          })
      }
      if (st.tune)
        texts.push(
          st.tune.name,
          st.tune.freq,
          st.tune.channel ?? '',
          ...Object.values(st.tune.where ?? {}),
        )
      if (st.form) {
        texts.push(
          st.form.prompt,
          ...st.form.fields.flatMap((fl) => [fl.label, ...fl.accept, fl.placeholder ?? '']),
        )
        const ch = st.form.chart ? sc.vars?.[st.form.chart] : undefined
        if (st.form.chart && !(ch && 'chart' in ch))
          errors.push({
            file,
            message: `${where}, Schritt ${i + 1}: form.chart "${st.form.chart}" ist keine Karten-Variable`,
          })
        if (st.you || st.silence || st.decode)
          errors.push({
            file,
            message: `${where}, Schritt ${i + 1}: form schließt you, silence und decode aus`,
          })
        if (!st.task)
          errors.push({
            file,
            message: `${where}, Schritt ${i + 1}: Auftrag fehlt (task) – was sollst du eintragen?`,
          })
      }
    })
    const kb = sc.kneeboard
    if (kb) {
      texts.push(
        kb.title ?? '',
        ...kb.rows.flatMap((r) => [r.label, r.value]),
        ...Object.values(kb.where ?? {}),
      )
      const spec = (name: string | undefined) => (name ? sc.vars?.[name] : undefined)
      const cp = spec(kb.commplan)
      if (kb.commplan && !(cp && 'commplan' in cp))
        errors.push({
          file,
          message: `${where}: kneeboard.commplan "${kb.commplan}" ist keine commplan-Variable`,
        })
      for (const k of kb.stations ?? []) {
        if (!COMMPLAN_KEYS.includes(k))
          errors.push({
            file,
            message: `${where}: unbekannte Comm-Plan-Station "${k}" (erlaubt: ${COMMPLAN_KEYS.join(', ')})`,
          })
      }
      if (kb.stations && !kb.commplan)
        errors.push({ file, message: `${where}: kneeboard.stations braucht kneeboard.commplan` })
      const af = spec(kb.airfield)
      if (kb.airfield && !(af && 'pool' in af && af.pool === 'airfields'))
        errors.push({
          file,
          message: `${where}: kneeboard.airfield "${kb.airfield}" ist keine Flugplatz-Variable`,
        })
      const ch = spec(kb.chart)
      if (kb.chart && !(ch && 'chart' in ch))
        errors.push({
          file,
          message: `${where}: kneeboard.chart "${kb.chart}" ist keine Karten-Variable`,
        })
    }
    if (sc.steps.some((st) => st.tune) && !kb)
      errors.push({
        file,
        message: `${where}: Schritte mit tune brauchen ein kneeboard – sonst gibt es nichts zum Nachschlagen`,
      })
    for (const t of texts) checkPlaceholders(t, sc.vars, file, where)
    // Skizze am Szenario und an einzelnen Schritten (ab dort gültig): Variablen prüfen, Positionen gegen die gerade gültige Skizze
    const checkSketch = (sk: NonNullable<typeof sc.sketch>, at: string) => {
      if (sk.kind === 'pattern') shows('pattern', file)
      const af = sc.vars?.[sk.airfield]
      if (!af || !('pool' in af) || af.pool !== 'airfields')
        errors.push({
          file,
          message: `${at}: sketch.airfield "${sk.airfield}" muss eine Flugplatz-Variable sein`,
        })
      const wx = sk.weather ? sc.vars?.[sk.weather] : undefined
      if (sk.weather && (!wx || !('weather' in wx)))
        errors.push({
          file,
          message: `${at}: sketch.weather "${sk.weather}" muss eine Wetter-Variable sein`,
        })
      if (sk.kind !== 'pattern' && (sk.variant || sk.side || sk.atc)) {
        errors.push({
          file,
          message: `${at}: sketch.variant, sketch.side und sketch.atc gelten nur mit kind: pattern`,
        })
      }
    }
    if (sc.sketch) checkSketch(sc.sketch, where)
    let active = sc.sketch
    sc.steps.forEach((st, i) => {
      if (st.sketch) {
        checkSketch(st.sketch, `${where}, Schritt ${i + 1}`)
        active = st.sketch
      }
      if (!st.pos) return
      if (!active) {
        errors.push({
          file,
          message: `${where}, Schritt ${i + 1}: Schritte mit pos brauchen eine Skizze (sketch)`,
        })
        return
      }
      const problem =
        active.kind === 'pattern'
          ? patternPosProblem(st.pos, active.variant ?? 'rect')
          : (SKETCH_POSITIONS as readonly string[]).includes(st.pos)
            ? null
            : `Position "${st.pos}" gibt es in der Platzskizze nicht (erlaubt: ${SKETCH_POSITIONS.join(', ')}; Platzrunden-Positionen mit sketch.kind: pattern)`
      if (problem) errors.push({ file, message: `${where}, Schritt ${i + 1}: ${problem}` })
    })
  }

  for (const a of airfields) {
    if (!maps.has(a.map))
      errors.push({
        file: `content/airfields/${a.map}/${a.id}.yaml`,
        message: `Karte "${a.map}" fehlt in maps.yaml`,
      })
  }

  // --- Skizzen und Musterdokumente ------------------------------------------------------------------------------
  for (const [name, user] of shownSketches) {
    const file = `content/sketches/${name}.yaml`
    if (files[file] === undefined)
      errors.push({ file, message: `Datei fehlt – ${user} zeigt diese Skizze` })
  }
  if (sampleDocUser && files[SAMPLE] === undefined)
    errors.push({
      file: SAMPLE,
      message: `Datei fehlt – ${sampleDocUser} zeigt ein Musterdokument (::muster)`,
    })
  if (sketches.pattern) {
    const file = 'content/sketches/pattern.yaml'
    const pt = sketches.pattern
    const radios = [
      ...Object.entries(pt.positions).flatMap(([pos, p]) =>
        PATTERN_ATC.map((atc) => [`positions.${pos}.${atc}`, p[atc]] as const),
      ),
      ...Object.entries(pt.overhead).flatMap(([pos, o]) =>
        PATTERN_ATC.flatMap((atc) =>
          o?.[atc] ? [[`overhead.${pos}.${atc}`, o[atc]] as const] : [],
        ),
      ),
    ]
    const known: readonly string[] = PATTERN_PLACEHOLDERS
    for (const [where, r] of radios) {
      if (r.exchange && !exchanges.has(r.exchange))
        errors.push({ file, message: `${where}: Funkspruch "${r.exchange}" existiert nicht` })
      for (const m of (r.call ?? '').matchAll(/\{([^}]*)\}/g)) {
        if (!known.includes(m[1]))
          errors.push({
            file,
            message: `${where}: unbekannter Platzhalter "{${m[1]}}" (erlaubt: ${known.map((k) => `{${k}}`).join(' ')})`,
          })
      }
      if ([r.body, r.silent ?? ''].some((t) => /[{}]/.test(t))) {
        errors.push({
          file,
          message: `${where}: Platzhalter gibt es nur in call – body und silent zeigt das Kärtchen so, wie sie dastehen`,
        })
      }
    }
  }
  for (const kind of Object.keys(SKETCH_SPOTS) as SpotSketch[]) {
    const list = sketches[kind]
    if (!list) continue
    const file = `content/sketches/${kind}.yaml`
    const want: readonly string[] = SKETCH_SPOTS[kind]
    const seen = new Set<string>()
    for (const { id } of list) {
      if (seen.has(id)) errors.push({ file, message: `Stelle "${id}" ist doppelt` })
      else if (!want.includes(id))
        errors.push({
          file,
          message: `Stelle "${id}" gibt es in der Skizze nicht (erlaubt: ${want.join(', ')})`,
        })
      seen.add(id)
    }
    for (const id of want)
      if (!seen.has(id))
        errors.push({ file, message: `Stelle "${id}" fehlt – die Skizze zeichnet sie` })
  }
  if (sampleDocs) {
    const used = new Set(Object.values(sampleDocs.roleMissions).flat())
    for (const [role, codes] of Object.entries(sampleDocs.roleMissions)) {
      for (const c of codes)
        if (!(c in sampleDocs.missions))
          errors.push({
            file: SAMPLE,
            message: `roleMissions.${role}: Auftrag "${c}" steht nicht in missions`,
          })
    }
    for (const c of Object.keys(sampleDocs.missions)) {
      if (!used.has(c))
        errors.push({
          file: SAMPLE,
          message: `missions: Auftrag "${c}" passt zu keiner Rolle (roleMissions)`,
        })
    }
    for (const [kind, doc] of Object.entries(sampleDocs.docs)) {
      for (const [key, hint] of Object.entries(doc.hints as Record<string, string>)) {
        const allowed = kind === 'frag' && key === 'tasking' ? ['meaning'] : []
        for (const m of hint.matchAll(/\{([^}]*)\}/g)) {
          if (!allowed.includes(m[1]))
            errors.push({
              file: SAMPLE,
              message: `docs.${kind}.hints.${key}: Platzhalter "{${m[1]}}" gibt es hier nicht`,
            })
        }
      }
    }
    if (!sampleDocs.docs.frag.hints.tasking.includes('{meaning}')) {
      errors.push({
        file: SAMPLE,
        message:
          'docs.frag.hints.tasking: {meaning} fehlt – dort steht die Erklärung des gewürfelten Auftrags',
      })
    }
  }
  if (airfields.length === 0)
    errors.push({ file: 'content/airfields/', message: 'Keine Flugplätze vorhanden' })

  const index: ContentIndex = {
    curriculum,
    modules,
    lessons,
    hangar,
    topics,
    drills,
    exchanges,
    scenarios,
    callsigns,
    maps,
    airfields,
    carriers,
    aircraftTypes,
    cas,
    phonetic: phonetic ?? EMPTY_PHONETIC,
    roles,
    prowords,
    brevity: brevity ?? [],
    basics: basics ?? [],
    achievements: achievements ?? [],
    sketches,
    sampleDocs,
  }
  return { index, errors }
}
