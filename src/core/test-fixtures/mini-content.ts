/**
 * Kleiner, vollständiger Inhalt für Logik- und Validator-Tests – unabhängig von den echten Inhalten unter content/.
 *
 * Wer Bewertung, Fortschritt, Auflösen oder eine Regel des Validators prüft, braucht Inhalte nur als Material. Mit
 * diesem Satz baut der Index in Millisekunden statt in Sekunden, und eine Änderung an echten Lektionen bricht keinen
 * Logiktest. Die Daten sind gegen die Eingabetypen der Schemas getippt: Ändert sich ein Schema, bricht der Fixture
 * beim Typprüfen bzw. in `mini-content.test.ts` mit.
 *
 * Aufbau (IDs frei erfunden):
 * - Ränge: cadet → wingman (Checkride `platz-s1`, Voraussetzung Modul `basis`) → lead (nur XP)
 * - Grundausbildung 1–4: `basis` (2 Lektionen, Einstufung, Prüfung) → `platz` (3 Lektionen, Einstufung: `platz-l2`
 *   ist nur ein Szenario, `platz-l3` eine Vertiefung) → `flug` → `ziel` (je 1 Lektion)
 * - Zusatzqualifikation `extra` (Z1, empfohlen nach `platz`; `extra-l2` nur für Jets), Einsatzmodul `einsatz` (E1,
 *   empfohlen nach `ziel` und `extra`), Abschlussmodul `abschluss` in Vorbereitung
 * - Weg `einstieg`: basis-l1 → basis-l2 → platz-l1 (Module mit Einstufung)
 * - Funksprüche `radio-check` und `taxi`, Szenario `platz-s1`, Flugplätze Lakeside (mit Rollwegen) und Westport
 * - Themenseite `funkdisziplin` mit dem Begriff WILCO (der im Glossar auf sie verweist)
 *
 * Nur in Tests verwenden.
 */
import { stringify } from 'yaml'
import type { z } from 'zod'
import { buildContentIndex, type BuildResult, type ContentIndex } from '../content/index'
import type {
  achievementsSchema,
  aircraftPoolSchema,
  airfieldSchema,
  basicsSchema,
  brevitySchema,
  callsignPoolSchema,
  carrierPoolSchema,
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
  scenarioSchema,
  topicMetaSchema,
} from '../content/schema'
import { ROLES } from '../content/schema'

type In<S extends z.ZodType> = z.input<S>

// ---------------------------------------------------------------------------
// Lehrplan
// ---------------------------------------------------------------------------

type ModuleIn = In<typeof curriculumSchema>['modules'][number]
const mod = (
  id: string,
  code: string,
  group: ModuleIn['group'],
  lessons: string[],
  extra: Partial<ModuleIn> = {},
): ModuleIn => ({
  id,
  code,
  title: `Modul ${id}`,
  subtitle: 'Untertitel',
  group,
  status: 'available',
  description: 'Beschreibung.',
  lessons,
  ...extra,
})

export const MINI_CURRICULUM: In<typeof curriculumSchema> = {
  ranks: [
    { id: 'cadet', name: 'Kadett', xp: 0, description: 'Am Anfang.' },
    {
      id: 'wingman',
      name: 'Wingman',
      xp: 100,
      description: 'Mit bestandenem Checkride.',
      checkride: { scenario: 'platz-s1', requires: ['basis'] },
    },
    { id: 'lead', name: 'Flight Lead', xp: 400, description: 'Nur über XP.' },
  ],
  modules: [
    mod('basis', '1', 'core', ['basis-l1', 'basis-l2'], {
      placement: { drills: ['basis-l1-choice', 'basis-l1-input', 'basis-l2-call'] },
      exam: { size: 4 },
    }),
    mod('platz', '2', 'core', ['platz-l1', 'platz-l2', 'platz-l3'], {
      deepDive: ['platz-l3'],
      placement: { drills: ['platz-l1-anatomy', 'platz-l1-taxi', 'platz-l1-choice'] },
    }),
    mod('flug', '3', 'core', ['flug-l1']),
    mod('ziel', '4', 'core', ['ziel-l1']),
    mod('extra', 'Z1', 'extra', ['extra-l1', 'extra-l2'], {
      opensAfter: ['platz'],
      aircraft: ['jet'],
    }),
    mod('einsatz', 'E1', 'ops', ['einsatz-l1'], { opensAfter: ['ziel', 'extra'] }),
    mod('abschluss', 'M', 'final', [], { status: 'planned', plannedFor: 'später' }),
  ],
  paths: [
    {
      id: 'einstieg',
      title: 'Einstieg',
      summary: 'Drei Lektionen für den Anfang.',
      lessons: ['basis-l1', 'basis-l2', 'platz-l1'],
    },
  ],
}

// ---------------------------------------------------------------------------
// Funksprüche, Übungen, Szenario
// ---------------------------------------------------------------------------

export const MINI_EXCHANGES: In<typeof exchangeFileSchema> = [
  {
    id: 'radio-check',
    title: 'Radio Check',
    freq: 'Tower · {airfield.twr}',
    place: '{airfield.name}',
    vars: { airfield: { pool: 'airfields' } },
    transmissions: [
      {
        speaker: '{callsign}',
        you: true,
        segments: [
          { text: '{airfield.name} Tower', role: 'addressee' },
          { text: '{callsign|spoken}', role: 'callsign', critical: true },
          { text: 'radio check', role: 'request' },
          { text: '{airfield.twr|spoken}', role: 'value', optional: true },
        ],
      },
      {
        speaker: '{airfield.name} Tower',
        segments: [
          { text: '{callsign|spoken}', role: 'addressee' },
          { text: '{airfield.name} Tower', role: 'callsign' },
          { text: 'loud and clear', role: 'info', alt: ['five by five'] },
        ],
      },
    ],
  },
  {
    id: 'taxi',
    title: 'Rollen zur Bahn',
    freq: 'Ground · {af.twr}',
    place: '{af.name}',
    vars: { af: { pool: 'airfields' }, wx: { weather: true, airfield: 'af' } },
    transmissions: [
      {
        speaker: '{callsign}',
        you: true,
        segments: [
          { text: '{af.name} Ground', role: 'addressee' },
          { text: '{callsign|spoken}', role: 'callsign', critical: true },
          { text: 'at parking', role: 'position' },
          { text: 'request taxi', role: 'request' },
        ],
      },
      {
        speaker: '{af.name} Ground',
        segments: [
          { text: '{callsign|spoken}', role: 'addressee' },
          { text: 'taxi to runway {wx.runway|spoken}', role: 'instruction', critical: true },
        ],
      },
    ],
  },
]

const choice = (id: string, extra: { exam?: boolean; aircraft?: string[] } = {}) => ({
  id,
  type: 'choice' as const,
  prompt: `Frage ${id}?`,
  options: ['richtig', 'falsch'],
  answer: 0,
  ...extra,
})

export const MINI_DRILLS: In<typeof drillFileSchema> = [
  choice('basis-l1-choice'),
  { id: 'basis-l1-input', type: 'input', prompt: 'Buchstabiere A.', accept: ['Alfa'] },
  choice('basis-l1-x-eins', { exam: true }),
  choice('basis-l1-x-zwei', { exam: true }),
  {
    id: 'basis-l2-call',
    type: 'call',
    call: 'radio-check',
    situation: 'Du stehst startbereit.',
    prompt: 'Prüfe dein Funkgerät.',
  },
  {
    id: 'basis-l2-build',
    type: 'build',
    call: 'radio-check',
    situation: 'Du stehst startbereit.',
    distractors: ['request taxi'],
  },
  choice('basis-l2-x-eins', { exam: true }),
  choice('basis-l2-x-zwei', { exam: true }),
  {
    id: 'platz-l1-anatomy',
    type: 'anatomy',
    call: 'taxi',
    prompt: 'Wo steht die Anfrage?',
    target: 'request',
  },
  {
    id: 'platz-l1-taxi',
    type: 'call',
    call: 'taxi',
    situation: 'Du stehst auf dem Abstellplatz.',
    prompt: 'Frag nach dem Rollen.',
  },
  choice('platz-l1-choice'),
  {
    id: 'platz-l3-match',
    type: 'match',
    prompt: 'Ordne zu.',
    pairs: [
      ['Tower', 'Bahn'],
      ['Ground', 'Rollwege'],
    ],
  },
  choice('flug-l1-choice'),
  choice('ziel-l1-choice'),
  choice('extra-l1-choice'),
  choice('extra-l2-choice', { aircraft: ['jet'] }),
  choice('einsatz-l1-choice'),
]

export const MINI_SCENARIO: In<typeof scenarioSchema> = {
  id: 'platz-s1',
  title: 'Vom Abstellplatz zur Bahn',
  summary: 'Rollen und Starten an einem Platz mit Tower.',
  place: '{af.name}',
  vars: { af: { pool: 'airfields' }, wx: { weather: true, airfield: 'af' } },
  steps: [
    {
      stage: 'Taxi',
      situation: 'Du stehst auf dem Abstellplatz.',
      task: 'Frag nach dem Rollen.',
      you: {
        transmission: {
          speaker: '{callsign}',
          segments: [
            { text: '{af.name} Ground', role: 'addressee' },
            { text: '{callsign|spoken}', role: 'callsign', critical: true },
            { text: 'request taxi', role: 'request' },
          ],
        },
      },
      reply: [
        {
          speaker: '{af.name} Ground',
          segments: [
            { text: '{callsign|spoken}', role: 'addressee' },
            { text: 'taxi to runway {wx.runway|spoken}', role: 'instruction' },
          ],
        },
      ],
    },
    {
      stage: 'Start',
      situation: 'Du stehst am Rollhalt.',
      task: 'Melde dich startbereit.',
      critical: true,
      you: {
        transmission: {
          speaker: '{callsign}',
          segments: [
            { text: '{af.name} Tower', role: 'addressee' },
            { text: '{callsign|spoken}', role: 'callsign', critical: true },
            { text: 'ready for departure', role: 'intent', critical: true },
          ],
        },
      },
    },
  ],
}

// ---------------------------------------------------------------------------
// Lektionen, Hangar, Themenseite
// ---------------------------------------------------------------------------

type LessonMeta = In<typeof lessonMetaSchema>

/** Markdown-Datei mit Frontmatter; Seiten sind durch `---` getrennt. */
function markdown(meta: object, pages: string[]): string {
  return `---\n${stringify(meta)}---\n\n${pages.join('\n\n---\n\n')}\n`
}

const lesson = (
  meta: Omit<LessonMeta, 'summary' | 'minutes' | 'xp'> & Partial<LessonMeta>,
  pages: string[],
) => markdown({ summary: 'Kurz.', minutes: 5, xp: 50, ...meta }, pages)

export const MINI_LESSONS: Record<string, string> = {
  'content/lessons/basis/01-aufbau.md': lesson(
    { id: 'basis-l1', module: 'basis', order: 1, title: 'Aufbau eines Funkspruchs' },
    [
      '## Wer ruft wen\n\nErst die Station, dann du. Mehr unter [Funkdisziplin](/wissen/funkdisziplin).',
      '::drill{id=basis-l1-choice}',
      '::drill{id=basis-l1-input}',
    ],
  ),
  'content/lessons/basis/02-radio-check.md': lesson(
    { id: 'basis-l2', module: 'basis', order: 2, title: 'Radio Check', xp: 60 },
    [
      '## Radio Check\n\n::call{id=radio-check}',
      '::drill{id=basis-l2-call}',
      '::drill{id=basis-l2-build}',
    ],
  ),
  'content/lessons/platz/01-rollen.md': lesson(
    { id: 'platz-l1', module: 'platz', order: 1, title: 'Rollen' },
    [
      '## Rollen\n\nDu fragst :term[Ground].',
      '::drill{id=platz-l1-anatomy}',
      '::drill{id=platz-l1-taxi}',
      '::drill{id=platz-l1-choice}',
    ],
  ),
  'content/lessons/platz/02-checkride.md': lesson(
    { id: 'platz-l2', module: 'platz', order: 2, title: 'Checkride: Am Platz', xp: 100 },
    ['::scenario{id=platz-s1}'],
  ),
  'content/lessons/platz/03-funkgeraet.md': lesson(
    { id: 'platz-l3', module: 'platz', order: 3, title: 'Vertiefung: Funkgerät' },
    [
      '## Hintergrund\n\nWie ein Funkgerät arbeitet.',
      '::hangar{id=funkgeraet}',
      '::drill{id=platz-l3-match}',
    ],
  ),
  'content/lessons/flug/01-unterwegs.md': lesson(
    { id: 'flug-l1', module: 'flug', order: 1, title: 'Unterwegs' },
    ['## Unterwegs\n\nDu meldest dich beim Wechsel der Frequenz.', '::drill{id=flug-l1-choice}'],
  ),
  'content/lessons/ziel/01-landen.md': lesson(
    { id: 'ziel-l1', module: 'ziel', order: 1, title: 'Landen' },
    ['## Landen\n\nDu meldest dich im Endanflug.', '::drill{id=ziel-l1-choice}'],
  ),
  'content/lessons/einsatz/01-auftrag.md': lesson(
    { id: 'einsatz-l1', module: 'einsatz', order: 1, title: 'Auftrag' },
    ['## Auftrag\n\nDu checkst beim AWACS ein.', '::drill{id=einsatz-l1-choice}'],
  ),
  'content/lessons/extra/01-zusatz.md': lesson(
    { id: 'extra-l1', module: 'extra', order: 1, title: 'Zusatz für alle' },
    ['## Für alle\n\nPflicht für alle im Modul.', '::drill{id=extra-l1-choice}'],
  ),
  'content/lessons/extra/02-jet.md': lesson(
    { id: 'extra-l2', module: 'extra', order: 2, title: 'Für Jets', requiredFor: 'jets' },
    ['## Nur mit Jet\n\nPflicht nur für Jets.', '::drill{id=extra-l2-choice}'],
  ),
}

const HANGAR_META: In<typeof hangarMetaSchema> = {
  id: 'funkgeraet',
  title: 'Das Funkgerät',
  category: 'technik',
  teaser: 'Was drin steckt.',
}
const TOPIC_META: In<typeof topicMetaSchema> = {
  id: 'funkdisziplin',
  title: 'Funkdisziplin',
  summary: 'Kurz und klar funken.',
  terms: ['WILCO'],
  sources: [{ title: 'Testquelle' }],
}

// ---------------------------------------------------------------------------
// Pools, Flugplätze, Glossar, Abzeichen
// ---------------------------------------------------------------------------

export const MINI_CALLSIGNS: In<typeof callsignPoolSchema> = {
  fighter: ['Colt', 'Dodge', 'Ford', 'Uzi'],
  attack: ['Hawg', 'Pig', 'Boar'],
  awacs: ['Overlord', 'Magic', 'Darkstar'],
  tanker: ['Texaco', 'Arco', 'Shell'],
  jtac: ['Axeman', 'Darknight', 'Warrior'],
}

const MAPS: In<typeof mapSchema> = [
  { id: 'testland', name: 'Testland', era: 'modern', sims: ['dcs'], phraseology: 'faa' },
]

export const MINI_AIRFIELDS: In<typeof airfieldSchema>[] = [
  {
    id: 'lakeside',
    name: 'Lakeside',
    map: 'testland',
    elevationFt: 120,
    runways: ['09/27'],
    atc: { uhf: 251.0, vhf: 121.1 },
    taxiways: { '09': ['Alfa'], '27': ['Bravo'] },
    taxiwaySource: 'Testkarte Lakeside',
    verified: 'community',
  },
  {
    id: 'westport',
    name: 'Westport',
    map: 'testland',
    elevationFt: 40,
    runways: ['04/22'],
    atc: { uhf: 255.5 },
    taxiwaysOpen: 'Keine Platzkarte im Testinhalt.',
    verified: 'unverified',
  },
]

const AIRCRAFT: In<typeof aircraftPoolSchema> = [
  {
    id: 'jet',
    label: 'Testjet',
    type: 'TJ-1',
    radio: 'Testjet',
    era: 'modern',
    sims: ['dcs'],
    service: 'usaf',
    seats: 1,
    role: 'fighter',
  },
  {
    id: 'prop',
    label: 'Testprop',
    type: 'TP-1',
    radio: 'Testprop',
    era: 'ww2',
    sims: ['il2'],
    service: 'usaaf',
    seats: 1,
    role: 'fighter',
  },
  {
    id: 'andere',
    label: 'Andere moderne Muster',
    type: 'andere',
    era: 'modern',
    sims: ['dcs'],
    service: 'other',
    seats: 1,
    role: 'multirole',
    group: true,
  },
]

const CARRIERS: In<typeof carrierPoolSchema> = [
  { id: 'testship', name: 'USS Test', hull: 'CVN-99', short: 'Test', class: 'Testklasse' },
]

const CAS: In<typeof casPoolSchema> = {
  ips: ['Hammer', 'Anvil', 'Chisel', 'Saw'],
  targets: [
    {
      text: 'two trucks in the open',
      count: 2,
      keyword: 'truck',
      kind: 'vehicle',
      bda: 'two trucks destroyed',
    },
    { text: 'one tank', count: 1, keyword: 'tank', kind: 'armor', bda: 'one tank destroyed' },
    {
      text: 'infantry in a tree line',
      count: 1,
      keyword: 'infantry',
      kind: 'infantry',
      bda: 'infantry suppressed',
    },
  ],
  threats: [
    { name: 'ZU-23', kind: 'aaa', agl: 6000 },
    { name: 'SA-18', kind: 'manpads', agl: 12000 },
  ],
  sams: ['SA-6', 'SA-8'],
  weapons: [
    {
      id: 'gbu12',
      name: 'GBU-12',
      aircraft: ['jet'],
      class: 'bomb',
      guidance: 'laser',
      effect: 'one GBU-12',
      call: 'bombs away',
    },
    {
      id: 'rockets',
      name: 'Rockets',
      aircraft: ['jet'],
      class: 'rocket',
      effect: 'rockets',
      call: 'rifle',
    },
    { id: 'gun', name: 'Gun', aircraft: ['jet'], class: 'gun', effect: 'guns', call: 'guns' },
  ],
  dangerClose: { bomb: 500, missile: 300, rocket: 300, gun: 100 },
}

/** ICAO-Alphabet und Ziffern (das Schema verlangt alle 26 bzw. 10). */
const WORDS =
  'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey Xray Yankee Zulu'.split(
    ' ',
  )
const DIGITS = 'zero one two three four five six seven eight niner'.split(' ')
const PHONETIC: In<typeof phoneticSchema> = {
  letters: WORDS.map((word) => ({ letter: word[0], word, say: word.toUpperCase() })),
  digits: DIGITS.map((word, i) => ({
    digit: String(i),
    word,
    icao: word,
    say: word.toUpperCase(),
  })),
}

const ROLE_INFO: In<typeof rolesFileSchema> = ROLES.map((role) => ({
  role,
  label: role,
  question: `${role}?`,
  color: 'slate',
}))

const PROWORDS: In<typeof prowordsSchema> = [
  { word: 'ROGER', meaning: 'Habe verstanden.' },
  { word: 'WILCO', meaning: 'Verstanden, wird ausgeführt.', topic: 'funkdisziplin' },
  { word: 'SAY AGAIN', meaning: 'Bitte wiederholen.' },
]
const BREVITY: In<typeof brevitySchema> = [
  { word: 'TALLY', meaning: 'Gegner in Sicht.', category: 'sicht', see: ['VISUAL'] },
  { word: 'VISUAL', meaning: 'Freund in Sicht.', category: 'sicht' },
  { word: 'BINGO', meaning: 'Treibstoff für den Rückflug.', category: 'treibstoff' },
  { word: 'ANGELS', meaning: 'Höhe in Tausend Fuß.', category: 'lagebild' },
]
const BASICS: In<typeof basicsSchema> = [
  { word: 'Ground', meaning: 'Rollkontrolle am Platz.' },
  { word: 'Flight', meaning: 'Gruppe von Flugzeugen.', aliases: ['Rotte'] },
]

const ACHIEVEMENTS: In<typeof achievementsSchema> = [
  {
    id: 'erste-lektion',
    title: 'Erste Lektion',
    description: 'Eine Lektion gespielt.',
    icon: '🎓',
    rule: { lessons: 1 },
  },
  {
    id: 'basis-fertig',
    title: 'Grundlagen',
    description: 'Modul 1 erledigt.',
    icon: '📻',
    rule: { module: 'basis' },
  },
  {
    id: 'wingman',
    title: 'Wingman',
    description: 'Rang Wingman.',
    icon: '✈️',
    rule: { rank: 'wingman' },
  },
]

// ---------------------------------------------------------------------------
// Dateien und Index
// ---------------------------------------------------------------------------

const yaml = (data: unknown) => stringify(data)

const FILES: Readonly<Record<string, string>> = {
  'content/curriculum.yaml': yaml(MINI_CURRICULUM),
  'content/achievements.yaml': yaml(ACHIEVEMENTS),
  'content/pools/callsigns.yaml': yaml(MINI_CALLSIGNS),
  'content/pools/maps.yaml': yaml(MAPS),
  'content/pools/carriers.yaml': yaml(CARRIERS),
  'content/pools/aircraft.yaml': yaml(AIRCRAFT),
  'content/pools/cas.yaml': yaml(CAS),
  'content/glossary/phonetic.yaml': yaml(PHONETIC),
  'content/glossary/roles.yaml': yaml(ROLE_INFO),
  'content/glossary/prowords.yaml': yaml(PROWORDS),
  'content/glossary/brevity.yaml': yaml(BREVITY),
  'content/glossary/basics.yaml': yaml(BASICS),
  'content/airfields/testland/lakeside.yaml': yaml(MINI_AIRFIELDS[0]),
  'content/airfields/testland/westport.yaml': yaml(MINI_AIRFIELDS[1]),
  'content/calls/mini.yaml': yaml(MINI_EXCHANGES),
  'content/drills/mini.yaml': yaml(MINI_DRILLS),
  'content/scenarios/platz-s1.yaml': yaml(MINI_SCENARIO),
  'content/hangar/funkgeraet.md': markdown(HANGAR_META, ['Ein Funkgerät sendet und empfängt.']),
  'content/topics/funkdisziplin.md': markdown(TOPIC_META, [
    '## Funkdisziplin\n\nErst hören, dann drücken. :term[WILCO] heißt: verstanden und wird gemacht.',
  ]),
  ...MINI_LESSONS,
}

/** Die Dateien des kleinen Inhalts (Pfad `content/…` → Text), als veränderbare Kopie. */
export function miniContentFiles(): Record<string, string> {
  return { ...FILES }
}

/**
 * Baut den kleinen Inhalt; `changes` ersetzt oder ergänzt Dateien (Text oder Daten, die als YAML geschrieben werden).
 * Für Validator-Tests: Was die Basis an Fehlern hätte, ist leer – jede Meldung kommt aus der Änderung.
 */
export function buildMiniContent(changes: Record<string, unknown> = {}): BuildResult {
  const files = miniContentFiles()
  for (const [path, data] of Object.entries(changes))
    files[path] = typeof data === 'string' ? data : yaml(data)
  return buildContentIndex(files)
}

/** Fehlermeldungen des Validators für den kleinen Inhalt mit `changes`. */
export function miniContentErrors(changes: Record<string, unknown> = {}): string[] {
  return buildMiniContent(changes).errors.map((e) => e.message)
}

/** Der kleine Inhalt als Index; wirft, wenn er nicht fehlerfrei baut. */
export function miniIndex(changes: Record<string, unknown> = {}): ContentIndex {
  const { index, errors } = buildMiniContent(changes)
  if (!index || errors.length > 0)
    throw new Error(
      `Testinhalt fehlerhaft:\n${errors.map((e) => `${e.file}: ${e.message}`).join('\n')}`,
    )
  return index
}

/** Lehrplan des kleinen Inhalts als Kopie zum Ändern (für `buildMiniContent({ 'content/curriculum.yaml': … })`). */
export function miniCurriculum(): In<typeof curriculumSchema> {
  return structuredClone(MINI_CURRICULUM)
}
