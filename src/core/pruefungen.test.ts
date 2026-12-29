/**
 * Modulprüfungen: Je Kernziel des Moduls eine Pflichtfrage, und mindestens die Hälfte jeder Prüfung ist produzierend
 * (Funkspruch, Readback oder Freitext selbst tippen – nicht auswählen oder aus Bausteinen legen).
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { meetsRequirement } from './content/aircraft'
import type { ContentIndex } from './content/index'
import type { Drill } from './content/schema'
import { matchesProfile, resolveDrill, type ProfileFilter } from './drills/resolve'
import {
  corePool,
  examLessonId,
  examPool,
  isCoreQuestion,
  isProducingTask,
  maxPerLesson,
  minProducing,
  pickExam,
} from './progress/exam'
import { createRng } from './random/rng'

const index = contentResult.index!
const examModules = [...index.modules.values()].filter((m) => m.exam)

/**
 * Kernziele je Modul, abgeleitet aus den Lektionen, und die Pflichtfrage dazu. `says`: was die richtige Antwort
 * enthalten muss – so passt die Frage auch inhaltlich zum Kernziel.
 */
const KERNZIELE: Record<string, { ziel: string; id: string; says: string }[]> = {
  g1: [
    { ziel: 'Selbstansage vor dem Rollen', id: 'm1-l1-pflicht-taxi', says: 'taxiing to runway' },
    { ziel: 'Startansage am Rollhalt', id: 'g1-runde-pflicht-departing', says: 'departing runway' },
    { ziel: 'Ansage im Endanflug', id: 'm3-l7-pflicht-final', says: 'final runway' },
    { ziel: 'Piste frei melden', id: 'm3-l7-pflicht-clear', says: 'clear of runway' },
    {
      ziel: 'Einflug in den Gegenanflug ansagen',
      id: 'g1-einflug-pflicht-entering',
      says: 'entering',
    },
  ],
  g2: [
    {
      ziel: 'Rollfreigabe mit hold short zurücklesen',
      id: 'm1-l6-pflicht-taxi-hold-short',
      says: 'hold short of runway',
    },
    { ziel: 'line up and wait zurücklesen', id: 'm3-l5-pflicht-line-up', says: 'line up and wait' },
    { ziel: 'Startfreigabe zurücklesen', id: 'm3-l5-pflicht-takeoff', says: 'cleared for takeoff' },
    {
      ziel: 'Erstanruf beim Tower mit ATIS',
      id: 'g2-ankunft-pflicht-initial',
      says: 'with information',
    },
    {
      ziel: 'Landefreigabe zurücklesen',
      id: 'g2-ankunft-pflicht-landing',
      says: 'cleared to land',
    },
  ],
  g3: [
    {
      ziel: 'Auf Guard gerufen: auf der genannten Frequenz melden',
      id: 'm2-l3-pflicht-guard-reply',
      says: 'Approach',
    },
    {
      ziel: 'Notruf (Mayday) vollständig absetzen',
      id: 'g3-notruf-pflicht-mayday',
      says: 'mayday, mayday, mayday',
    },
    { ziel: 'Verirrt: Pan-Pan an die Radarstelle', id: 'g3-verirrt-pflicht-pan', says: 'pan pan' },
    {
      ziel: 'Funkausfall: blind senden',
      id: 'g3-funkausfall-pflicht-blind',
      says: 'transmitting blind',
    },
    {
      ziel: 'Notlandung: gerader Anflug',
      id: 'g3-notlandung-pflicht-straight-in',
      says: 'straight-in',
    },
    { ziel: 'Anderen helfen: Meldung weitergeben', id: 'g3-helfen-pflicht-relay', says: 'relay' },
  ],
  g4: [
    { ziel: 'Als Lead für den Flight rufen', id: 'm1-l4-pflicht-taxi', says: 'flight of two' },
    { ziel: 'Als Wingman mit der Nummer bestätigen', id: 'm4-l1-pflicht-ack', says: 'Four' },
    { ziel: 'Den Flight auf einen neuen Kanal schicken', id: 'm2-l2-pflicht-push', says: 'push' },
    {
      ziel: 'Treibstoff- und Waffenstand des Flights melden',
      id: 'm4-l4-pflicht-state',
      says: ' by ',
    },
    { ziel: 'Sichtkontakt verloren: blind mit Höhe', id: 'm4-l5-pflicht-blind', says: 'blind' },
  ],
  g5: [
    { ziel: 'IFR-Freigabe zurücklesen', id: 'g5-freigabe-pflicht-readback', says: 'as filed' },
    {
      ziel: 'Kurs und Höhe im Abflug zurücklesen',
      id: 'g5-abflug-pflicht-vector',
      says: 'heading',
    },
    { ziel: 'Erstanruf bei Center', id: 'g5-center-pflicht-checkin', says: 'Center' },
    {
      ziel: 'Anflugfreigabe zurücklesen',
      id: 'g5-anflug-pflicht-cleared',
      says: 'until established',
    },
    { ziel: 'Fehlanflug melden', id: 'g5-lost-comms-pflicht-missed', says: 'missed approach' },
    { ziel: 'Anschluss verloren melden', id: 'g5-lost-wingman-pflicht-lost', says: 'lost wingman' },
  ],
  'z-crew': [
    {
      ziel: 'Aufteilung der Funkgeräte bestätigen',
      id: 'z-crew-wer-spricht-pflicht-split',
      says: 'copy',
    },
    {
      ziel: 'Intercom: das Wort zurückgeben',
      id: 'z-crew-disziplin-pflicht-goahead',
      says: 'go ahead',
    },
    {
      ziel: 'Checkliste: Challenge and Response',
      id: 'z-crew-checklisten-pflicht-seats',
      says: 'armed',
    },
    {
      ziel: 'Freigabe für das eigene Flugzeug zurücklesen',
      id: 'z-crew-callouts-pflicht-readback',
      says: 'heading',
    },
  ],
  'z-tanker': [
    { ziel: 'Erstanruf beim Tanker', id: 'z-tanker-rendezvous-pflicht-checkin', says: 'request' },
    {
      ziel: 'Am Boom bereit melden',
      id: 'z-tanker-boom-pflicht-ready',
      says: 'stabilized and ready',
    },
    {
      ziel: 'Am Korb die Freigabe zurücklesen',
      id: 'z-tanker-korb-pflicht-astern',
      says: 'cleared astern',
    },
    {
      ziel: 'Breakaway rufen',
      id: 'z-tanker-emcon-pflicht-breakaway',
      says: 'breakaway, breakaway, breakaway',
    },
    { ziel: 'Am Track die Position melden', id: 'z-tanker-track-pflicht-arip', says: 'ARIP' },
  ],
  'z-traeger': [
    {
      ziel: 'Nach dem Katapultstart bei Departure melden',
      id: 'z-traeger-deck-pflicht-departure',
      says: 'airborne',
    },
    { ziel: 'Bei Marshal anmelden', id: 'z-traeger-marshal-pflicht-checkin', says: "mother's" },
    { ziel: 'Ball Call', id: 'z-traeger-case1-pflicht-ball', says: 'ball' },
    {
      ziel: 'Case III: commencing melden',
      id: 'z-traeger-case3-pflicht-commencing',
      says: 'commencing',
    },
    { ziel: 'Bingo melden', id: 'z-traeger-lso-pflicht-bingo', says: 'bingo' },
  ],
  e1: [
    { ziel: 'feet wet oder feet dry melden', id: 'm4-l3-pflicht-feet', says: 'feet' },
    { ziel: 'Beim AWACS anmelden', id: 'm5-l1-pflicht-checkin', says: 'checking in' },
    { ziel: 'Position vom Bullseye melden', id: 'm2-l10-pflicht-posit', says: 'bullseye' },
    { ziel: 'Bogey Dope anfragen', id: 'm5-l3-pflicht-bogey-dope', says: 'bogey dope' },
    { ziel: 'Declare anfragen', id: 'm5-l5-pflicht-declare', says: 'declare' },
  ],
  e2: [
    { ziel: 'Commit geben', id: 'e2-commit-pflicht-commit', says: 'commit' },
    { ziel: 'Gruppe übernehmen (targeted)', id: 'e2-targeting-pflicht-targeted', says: 'targeted' },
    { ziel: 'Schuss melden', id: 'e2-fox-pflicht-fox', says: 'fox' },
    {
      ziel: 'Break rufen – Anweisung vor dem Grund',
      id: 'e2-defensiv-pflicht-break',
      says: 'break',
    },
    {
      ziel: 'Rolle im Kurvenkampf bestätigen',
      id: 'e2-wvr-pflicht-supporting',
      says: 'supporting',
    },
    { ziel: 'Den Flight aus dem Gefecht holen', id: 'e2-ergebnis-pflicht-bugout', says: 'bugout' },
  ],
  e4: [
    {
      ziel: 'Nach dem Alarmstart bei der Leitstelle melden',
      id: 'e4-scramble-pflicht-airborne',
      says: 'airborne',
    },
    { ziel: 'ID-Meldung geben', id: 'e4-identifizieren-pflicht-id', says: 'flavor' },
    {
      ziel: 'Ein unbekanntes Flugzeug auf Guard ansprechen',
      id: 'e4-guard-pflicht-anruf',
      says: 'unidentified aircraft',
    },
    {
      ziel: 'Der E-2 melden, dass der Fremde den Kurs ändert',
      id: 'e4-traeger-pflicht-turn',
      says: 'new heading',
    },
    {
      ziel: 'Sich als Abgefangener auf Guard melden',
      id: 'e4-abgefangen-pflicht-guard',
      says: 'intercepted',
    },
  ],
  gm: [
    {
      ziel: 'Den Flight beim AWACS anmelden',
      id: 'gm-mission-pflicht-checkin',
      says: 'checking in',
    },
    {
      ziel: 'Beim AWACS abmelden, pigeons erfragen',
      id: 'gm-mission-pflicht-checkout',
      says: 'pigeons',
    },
  ],
}

/** Profile für die Zusammenstellung: ohne Profil, verschiedene Sims und Flugzeuge. */
const PROFILES: (ProfileFilter | undefined)[] = [
  undefined,
  { sims: [], aircraft: [] },
  { sims: ['dcs'], aircraft: ['f16'] },
  { sims: ['dcs'], aircraft: ['fa18'] },
  { sims: ['dcs'], aircraft: ['f14'] },
  { sims: ['dcs'], aircraft: ['a10'] },
  { sims: ['dcs'], aircraft: ['ah64'] },
  { sims: ['dcs'], aircraft: ['p51'] },
  { sims: ['bms'], aircraft: ['f16'] },
  { sims: ['il2'], aircraft: ['bf109'] },
  { sims: ['srs'], aircraft: ['f4'] },
]

/** Was die richtige Antwort einer Pflichtfrage sagt (Funkspruch oder erste akzeptierte Eingabe), aufgelöst. */
function answerText(d: Drill, seed: string): string {
  const r = resolveDrill(d, {
    rng: createRng(seed),
    content: index,
    self: { name: 'Colt', flight: 3, position: 1 },
  })
  if (r.kind === 'call' && r.transmission !== null)
    return r.exchange.transmissions[r.transmission].segments.map((s) => s.text).join(' ')
  if (d.type === 'input') return d.accept.join(' / ')
  return ''
}

/** Pflichtfragen eines Moduls, die zu einem Profil passen (Sim, Flugzeug, Lektion nur für bestimmte Flugzeuge). */
function coreFor(moduleId: string, profile?: ProfileFilter): string[] {
  const m = index.modules.get(moduleId)!
  return corePool(index, moduleId).filter((id) => {
    if (!profile) return true
    const lesson = index.lessons.get(examLessonId(m, id)!)
    return (
      matchesProfile(index.drills.get(id)!, profile) &&
      meetsRequirement(lesson?.requiredFor, profile.aircraft, index.aircraftTypes)
    )
  })
}

describe('Modulprüfungen: Kernziele und Pflichtfragen', () => {
  it('jedes Modul mit Prüfung hat seine Kernziele', () => {
    expect(Object.keys(KERNZIELE).sort()).toEqual(examModules.map((m) => m.id).sort())
  })

  for (const m of examModules) {
    it(`${m.id}: je Kernziel eine Pflichtfrage – vorhanden, produzierend, inhaltlich passend`, () => {
      const ziele = KERNZIELE[m.id] ?? []
      expect(ziele.length, m.id).toBeGreaterThan(0)
      for (const z of ziele) {
        const d = index.drills.get(z.id)
        expect(d, `${z.ziel}: ${z.id}`).toBeDefined()
        expect(d!.exam, z.id).toBe(true)
        expect(isCoreQuestion(m, z.id), z.id).toBe(true)
        expect(isProducingTask(d!), `${z.id} ist nicht produzierend`).toBe(true)
        for (let i = 0; i < 5; i++) expect(answerText(d!, `${z.id}${i}`), z.id).toContain(z.says)
      }
      // Keine Pflichtfrage ohne Kernziel
      expect(corePool(index, m.id).sort()).toEqual(ziele.map((z) => z.id).sort())
    })

    it(`${m.id}: die Pflichtfragen passen in die Prüfung, höchstens so viele je Lektion wie erlaubt`, () => {
      const core = corePool(index, m.id)
      expect(core.length).toBeLessThanOrEqual(m.exam!.size)
      const cap = maxPerLesson(examPool(index, m.id).size, m.exam!.size)
      const perLesson = new Map<string, number>()
      for (const id of core)
        perLesson.set(examLessonId(m, id)!, (perLesson.get(examLessonId(m, id)!) ?? 0) + 1)
      for (const [lid, n] of perLesson) expect(n, lid).toBeLessThanOrEqual(cap)
    })
  }
})

describe('Modulprüfungen: Zusammenstellung', () => {
  for (const m of examModules) {
    it(`${m.id}: jede Prüfung ist mindestens zur Hälfte produzierend und hat alle passenden Pflichtfragen`, () => {
      for (const profile of PROFILES) {
        const label = profile
          ? `${profile.sims.join('+') || '-'}/${profile.aircraft.join('+') || '-'}`
          : 'ohne Profil'
        const core = coreFor(m.id, profile)
        for (let i = 0; i < 30; i++) {
          const picked = pickExam(index, m.id, createRng(`half${i}`), profile).map((q) => q.id)
          const producing = picked.filter((id) => isProducingTask(index.drills.get(id)!)).length
          expect(
            producing,
            `${m.id}, ${label}, Seed half${i}: ${producing} von ${picked.length}`,
          ).toBeGreaterThanOrEqual(minProducing(picked.length))
          expect(picked, `${m.id}, ${label}`).toEqual(expect.arrayContaining(core))
        }
      }
    })
  }

  it('G2: hold short, line up and wait, Roll-, Start- und Landefreigabe kommen in jeder Prüfung dran', () => {
    for (let i = 0; i < 20; i++) {
      const answers = pickExam(index, 'g2', createRng(`g2-${i}`))
        .map((q) => answerText(index.drills.get(q.id)!, `g2-${i}`))
        .join('\n')
      for (const phrase of [
        'hold short of runway',
        'line up and wait',
        'cleared for takeoff',
        'cleared to land',
      ])
        expect(answers).toContain(phrase)
    }
  })
})

describe('Modulprüfung: produzierende Aufgaben und Pflichtfragen erkennen', () => {
  const drill = (d: Record<string, unknown>) =>
    ({ id: 'x', layer: 'core', ...d }) as unknown as Drill

  it('produzierend: Funkspruch, Readback aus dem Kopf, Freitext mit Funkspruch – nicht Baukasten, Auswahl, Schweigen', () => {
    expect(isProducingTask(drill({ type: 'call', expect: 'call' }))).toBe(true)
    expect(isProducingTask(drill({ type: 'memory' }))).toBe(true)
    expect(
      isProducingTask(drill({ type: 'input', accept: ['{flightName} push {ch|spoken}'] })),
    ).toBe(true)
    expect(isProducingTask(drill({ type: 'build' }))).toBe(false)
    expect(isProducingTask(drill({ type: 'call', expect: 'silence' }))).toBe(false)
    for (const type of [
      'choice',
      'match',
      'sequence',
      'anatomy',
      'chart-tap',
      'pattern-tap',
      'cloze',
    ])
      expect(isProducingTask(drill({ type })), type).toBe(false)
    expect(isProducingTask(drill({ type: 'input', accept: ['7600'] }))).toBe(false)
  })

  it('Pflichtfrage: „pflicht“ direkt nach der Lektion in der ID', () => {
    const g2 = index.modules.get('g2')!
    expect(isCoreQuestion(g2, 'm3-l5-pflicht-line-up')).toBe(true)
    expect(isCoreQuestion(g2, 'm3-l5-x-pflicht-line-up')).toBe(false)
    expect(isCoreQuestion(g2, 'm3-l5-x-ready-why')).toBe(false)
    // Lektion eines anderen Moduls
    expect(isCoreQuestion(g2, 'm3-l7-pflicht-final')).toBe(false)
  })
})

describe('Modulprüfung: Auftrag, wenn Schweigen eine Antwort sein kann', () => {
  const calls = [...index.drills.values()].filter(
    (d): d is Extract<Drill, { type: 'call' }> => !!d.exam && d.type === 'call',
  )

  it('kein Auftrag „Reagiere auf …“ – er unterstellt, dass man funkt', () => {
    expect(calls.filter((d) => /^\s*Reagiere auf\b/.test(d.prompt ?? '')).map((d) => d.id)).toEqual(
      [],
    )
  })

  it('wo Schweigen richtig ist, fragt der Auftrag neutral „Was tust du jetzt?“', () => {
    const silent = calls.filter((d) => d.expect === 'silence')
    expect(silent.length).toBeGreaterThan(0)
    for (const d of silent) expect(d.prompt, d.id).toBe('Was tust du jetzt?')
  })
})

/** Kleiner Inhaltsindex: ein Modul, Lektionen mit frei wählbarem Pool (IDs `<lektion>-<name>`). */
function fake(size: number, pool: Record<string, Record<string, { type?: string }>>): ContentIndex {
  const lessons = Object.keys(pool)
  const drills = new Map<string, unknown>()
  for (const [lid, list] of Object.entries(pool)) {
    for (const [name, d] of Object.entries(list))
      drills.set(`${lid}-${name}`, { id: `${lid}-${name}`, type: 'choice', exam: true, ...d })
  }
  const m = {
    id: 'mx',
    code: 'X',
    title: 'Test',
    status: 'available',
    group: 'core',
    lessons,
    exam: { size, passScore: 0.8 },
  }
  return {
    modules: new Map([['mx', m]]),
    lessons: new Map(lessons.map((id) => [id, { id }])),
    drills,
    aircraftTypes: [],
  } as unknown as ContentIndex
}

describe('Modulprüfung: Auswahl mit Pflichtfragen (Randfälle)', () => {
  it('Pflichtfragen kommen immer dran, auch über die Höchstzahl je Lektion hinaus', () => {
    const idx = fake(6, {
      'mx-l1': {
        'pflicht-a': { type: 'call' },
        'pflicht-b': { type: 'call' },
        'pflicht-c': { type: 'call' },
        'x-1': {},
      },
      'mx-l2': { 'x-1': {}, 'x-2': {} },
      'mx-l3': { 'x-1': {}, 'x-2': { type: 'call' } },
    })
    for (let i = 0; i < 20; i++) {
      const ids = pickExam(idx, 'mx', createRng(`c${i}`)).map((q) => q.id)
      expect(ids).toEqual(
        expect.arrayContaining(['mx-l1-pflicht-a', 'mx-l1-pflicht-b', 'mx-l1-pflicht-c']),
      )
      expect(ids).toHaveLength(6)
    }
  })

  it('mindestens die Hälfte produzierend – lieber eine Lektion doppelt als zu wenig selbst gesprochen', () => {
    // Produktion nur in einer Lektion: Die Hälfte (3 von 6) geht vor „jede Lektion einmal“
    const idx = fake(6, {
      'mx-l1': { 'x-1': { type: 'call' }, 'x-2': { type: 'call' }, 'x-3': { type: 'call' } },
      'mx-l2': { 'x-1': {}, 'x-2': {} },
      'mx-l3': { 'x-1': {}, 'x-2': {} },
      'mx-l4': { 'x-1': {}, 'x-2': {} },
      'mx-l5': { 'x-1': {}, 'x-2': {} },
    })
    for (let i = 0; i < 20; i++) {
      const picked = pickExam(idx, 'mx', createRng(`h${i}`))
      expect(picked.filter((q) => q.lessonId === 'mx-l1')).toHaveLength(3)
      expect(picked).toHaveLength(6)
    }
    // Ein Baukasten zählt nicht als produzierend
    const built = fake(4, {
      'mx-l1': { 'x-1': { type: 'build' }, 'x-2': { type: 'call' } },
      'mx-l2': { 'x-1': {}, 'x-2': { type: 'call' } },
    })
    for (let i = 0; i < 20; i++) {
      const ids = pickExam(built, 'mx', createRng(`b${i}`)).map((q) => q.id)
      expect(ids).toEqual(expect.arrayContaining(['mx-l1-x-2', 'mx-l2-x-2']))
    }
  })
})
