/**
 * Tests für den Weg für Erfahrene: Einstufung jederzeit, Module überspringen und direkt öffnen, freie Lektionswahl,
 * Lektionen nur für bestimmte Flugzeuge, Checkride-Voraussetzungen und Fehlerliste nach der Einstufung.
 */
import { describe, expect, it } from 'vitest'
import { parse, stringify } from 'yaml'
import { contentResult } from '../content'
import { compactSteps } from './content/compact'
import { hasJet, meetsRequirement } from './content/aircraft'
import { buildContentIndex, type ContentIndex, type LessonStep } from './content/index'
import { resolveDrill } from './drills/resolve'
import { drillSolution } from './drills/solution'
import { createRng } from './random/rng'
import { randomSelf } from './random/vars'
import {
  EMPTY_PROGRESS,
  applyLessonResult,
  applyPlacementResult,
  checkrideStatus,
  checkridesRequiring,
  drillLessonId,
  isModuleDone,
  isModuleSkipped,
  isOpenedBySkip,
  lessonAfter,
  lessonDuty,
  lessonState,
  modulePrerequisites,
  moduleState,
  modulesSkippedBy,
  nextLesson,
  openedBy,
  placeableModules,
  profileLessons,
  recommendedBefore,
  recordModulesDone,
  relockModule,
  requiredLessons,
  unlockModule,
  type ProgressState,
} from './progress/progress'

const index = contentResult.index!
const mod = (id: string) => index.modules.get(id)!
/** Module 1–4 der Grundausbildung (die Freischalt-Tests rechnen mit ihnen; Modul 5 kommt danach). */
const CORE = ['g1', 'g2', 'g3', 'g4']

const raw = import.meta.glob(['/content/**/*.yaml', '/content/**/*.md', '!/content/README.md'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** Inhalte mit geändertem Lehrplan bauen (Pfade ohne führenden Schrägstrich wie im Loader). */
function withCurriculum(edit: (cur: { modules: Record<string, unknown>[] }) => void) {
  const files: Record<string, string> = {}
  for (const [k, v] of Object.entries(raw)) files[k.replace(/^\//, '')] = v
  const cur = parse(files['content/curriculum.yaml'])
  edit(cur)
  files['content/curriculum.yaml'] = stringify(cur)
  return buildContentIndex(files)
}

const played = { completedAt: '', bestScore: 1, attempts: 1 }

/** Alle Lektionen der Module als gespielt eintragen. */
function withLessons(p: ProgressState, ...moduleIds: string[]): ProgressState {
  const lessons = { ...p.lessons }
  for (const id of moduleIds) for (const l of mod(id).lessons) lessons[l] = played
  return { ...p, lessons }
}

/** Einzelne Lektionen als gespielt eintragen. */
const withLessonIds = (p: ProgressState, ids: readonly string[]): ProgressState => ({
  ...p,
  lessons: { ...p.lessons, ...Object.fromEntries(ids.map((id) => [id, played])) },
})

const states = (p: ProgressState) => CORE.map((id) => moduleState(index, p, id))

/**
 * Derselbe Lehrplan, nur steht ein Modul noch „in Vorbereitung“ (status: planned, ohne Lektionen). Seit Modul GM fertig ist,
 * ist keins mehr geplant – so bleibt der Mechanismus geprüft.
 */
function asPlanned(moduleId: string): ContentIndex {
  const modules = index.curriculum.modules.map((m) => (m.id === moduleId ? { ...m, status: 'planned' as const, lessons: [] } : m))
  return { ...index, curriculum: { ...index.curriculum, modules }, modules: new Map(modules.map((m) => [m.id, m])) }
}

describe('Freie Lektionswahl', () => {
  it('in offenen Modulen ist jede Lektion wählbar, in gesperrten keine', () => {
    for (const l of mod('g1').lessons) expect(lessonState(index, EMPTY_PROGRESS, l)).toBe('available')
    for (const l of mod('g2').lessons) expect(lessonState(index, EMPTY_PROGRESS, l)).toBe('locked')
  })

  it('die empfohlene Lektion bleibt die erste offene – auch wenn man vorspringt', () => {
    const [l1, l2, l3] = mod('g1').lessons
    const { progress } = applyLessonResult(index, EMPTY_PROGRESS, l3, 1)
    expect(lessonState(index, progress, l3)).toBe('done')
    expect(nextLesson(index, progress, 'g1')).toBe(l1)
    // Nach Lektion 3 geht es mit der nächsten offenen danach weiter
    expect(lessonAfter(index, progress, l3)).toBe(mod('g1').lessons[3])
    // Nach Lektion 1 mit Lektion 2
    expect(lessonAfter(index, applyLessonResult(index, progress, l1, 1).progress, l1)).toBe(l2)
  })

  it('nach der letzten Lektion eines fertigen Moduls geht es im nächsten Modul weiter', () => {
    const p = withLessons(EMPTY_PROGRESS, 'g1')
    const lessons = mod('g1').lessons
    expect(lessonAfter(index, p, lessons[lessons.length - 1])).toBe(mod('g2').lessons[0])
    // Mitten im fertigen Modul: die nächste Lektion zum Auffrischen
    expect(lessonAfter(index, p, lessons[1])).toBe(lessons[2])
  })
})

describe('Lektionen nur für bestimmte Flugzeuge (requiredFor)', () => {
  const g2 = mod('g2')
  const optional = ['m3-l2', 'm3-l4']
  const required = g2.lessons.filter((id) => !optional.includes(id))
  const open = withLessons(EMPTY_PROGRESS, 'g1')

  it('Crew Chief und EOR sind nur mit Jet Pflicht – für „Modul erledigt“ zählen sie nie', () => {
    expect(optional.every((id) => index.lessons.get(id)!.requiredFor === 'jets')).toBe(true)
    expect(requiredLessons(index, g2)).toEqual(required)
    // Erledigt ohne die beiden – unabhängig vom Profil
    const p = withLessonIds(open, required)
    expect(isModuleDone(index, g2, p)).toBe(true)
    expect(moduleState(index, p, 'g2')).toBe('done')
    expect(recordModulesDone(index, p).modulesDone).toContain('g2')
    // Nur die beiden gespielt: nicht erledigt
    expect(isModuleDone(index, g2, withLessonIds(open, optional))).toBe(false)
  })

  it('Jet heißt: modern oder Kalter Krieg, kein Hubschrauber – Sammel-Einträge nach derselben Regel', () => {
    const duty = (aircraft: string[]) => lessonDuty(index, 'm3-l2', aircraft)
    expect(duty(['f16'])).toBe('aircraft')
    expect(duty(['mig15'])).toBe('aircraft')
    expect(duty(['modern-other'])).toBe('aircraft')
    expect(duty(['cw-other'])).toBe('aircraft')
    expect(duty(['p51', 'f16'])).toBe('aircraft')
    expect(duty(['p51', 'ww2-other'])).toBe('optional')
    expect(duty(['ah64', 'uh1'])).toBe('optional')
    expect(duty(['p51', 'gibt-es-nicht'])).toBe('optional')
    expect(lessonDuty(index, 'm3-l1', [])).toBe('all')
  })

  it('ohne Flugzeug im Profil gilt wie überall: leer = alles – auch nur unbekannte IDs', () => {
    expect(lessonDuty(index, 'm3-l2', [])).toBe('aircraft')
    expect(lessonDuty(index, 'm3-l2', ['gibt-es-nicht'])).toBe('aircraft')
    expect(hasJet([], index.aircraftTypes)).toBe(true)
    expect(meetsRequirement('jets', [], index.aircraftTypes)).toBe(true)
    expect(meetsRequirement('jets', ['p51'], index.aircraftTypes)).toBe(false)
    expect(meetsRequirement(undefined, ['p51'], index.aircraftTypes)).toBe(true)
  })

  it('Fortschrittsanzeige: mit Jet (oder ohne Flugzeug) zählen sie mit, sonst nicht', () => {
    expect(profileLessons(index, g2, ['f16'])).toEqual(g2.lessons)
    expect(profileLessons(index, g2, [])).toEqual(g2.lessons)
    expect(profileLessons(index, g2, ['p51'])).toEqual(required)
  })

  it('empfohlene nächste Lektion: mit Jet in der normalen Reihenfolge, sonst übersprungen', () => {
    // Die ersten fünf Lektionen gespielt (bis ATIS) – danach käme der Crew Chief
    const atis = g2.lessons.indexOf('m3-l1')
    const p = withLessonIds(open, g2.lessons.slice(0, atis + 1))
    expect(nextLesson(index, p, 'g2', ['f16'])).toBe('m3-l2')
    expect(nextLesson(index, p, 'g2', ['p51'])).toBe('m1-l5')
    expect(lessonAfter(index, p, 'm3-l1', ['f16'])).toBe('m3-l2')
    expect(lessonAfter(index, p, 'm3-l1', ['p51'])).toBe('m1-l5')
    // Ohne Flugzeug im Profil: alles (leer = alles)
    expect(lessonAfter(index, p, 'm3-l1')).toBe('m3-l2')
    // Wer den Crew Chief freiwillig spielt, landet danach wieder auf dem Weg
    expect(lessonAfter(index, p, 'm3-l2', ['p51'])).toBe('m1-l5')
    // Optionale Lektionen bleiben frei wählbar
    expect(lessonState(index, p, 'm3-l4')).toBe('available')
    // Alles Pflicht gespielt: ohne Jet ist nichts mehr zu empfehlen, mit Jet noch die beiden
    const rest = withLessonIds(open, required)
    expect(nextLesson(index, rest, 'g2', ['p51'])).toBeNull()
    expect(nextLesson(index, rest, 'g2', ['f16'])).toBe('m3-l2')
    expect(nextLesson(index, rest, 'g2', [])).toBe('m3-l2')
  })

  it('Validator: requiredFor nur mit bekanntem Wert, und ein Modul braucht eine Lektion für alle', () => {
    const fresh = () => Object.fromEntries(Object.entries(raw).map(([k, v]) => [k.replace(/^\//, ''), v]))
    let files = fresh()
    const file = 'content/lessons/w/01-warbird-funk.md'
    files[file] = files[file].replace(/^order: (.*)$/m, 'order: $1\nrequiredFor: helis')
    expect(buildContentIndex(files).errors.map((e) => e.file)).toContain(file)
    // Alle Lektionen von Z2 nur für Jets: das Modul wäre nie erledigt
    files = fresh()
    for (const f of Object.keys(files).filter((k) => k.startsWith('content/lessons/w/'))) {
      files[f] = files[f].replace(/^order: (.*)$/m, 'order: $1\nrequiredFor: jets')
    }
    const msgs = buildContentIndex(files).errors.map((e) => e.message)
    expect(msgs).toEqual(['Modul "z-warbirds": Alle Lektionen haben requiredFor – mindestens eine muss für alle Pflicht sein'])
  })
})

describe('Module überspringen', () => {
  it('„Direkt zu Modul 4“ öffnet Modul 2–4, ohne etwas zu erledigen', () => {
    expect(states(EMPTY_PROGRESS)).toEqual(['available', 'locked', 'locked', 'locked'])
    expect(modulesSkippedBy(index, EMPTY_PROGRESS, 'g4').map((m) => m.id)).toEqual(['g1', 'g2', 'g3'])
    const p = unlockModule(index, EMPTY_PROGRESS, 'g4')
    expect(p.unlocked).toEqual(['g4'])
    expect(states(p)).toEqual(['available', 'available', 'available', 'available'])
    for (const id of CORE) expect(isModuleDone(index, mod(id), p)).toBe(false)
    expect(CORE.map((id) => isModuleSkipped(index, p, id))).toEqual([true, true, true, false])
    for (const l of mod('g4').lessons) expect(lessonState(index, p, l)).toBe('available')
    expect(nextLesson(index, p, 'g4')).toBe(mod('g4').lessons[0])
  })

  it('nur gesperrte Module lassen sich freischalten', () => {
    expect(unlockModule(index, EMPTY_PROGRESS, 'g1')).toBe(EMPTY_PROGRESS)
    expect(unlockModule(asPlanned('gm'), EMPTY_PROGRESS, 'gm')).toBe(EMPTY_PROGRESS) // in Vorbereitung
    expect(unlockModule(index, EMPTY_PROGRESS, 'gibt-es-nicht')).toBe(EMPTY_PROGRESS)
    const p = unlockModule(index, EMPTY_PROGRESS, 'g3')
    // g2 ist jetzt offen – nochmal freischalten ändert nichts
    expect(unlockModule(index, p, 'g2')).toBe(p)
    // Ein Zusatzmodul, dessen empfohlene Module erledigt sind, ist schon offen
    const done = applyPlacementResult(index, EMPTY_PROGRESS, 'g4', 1).progress
    expect(unlockModule(index, done, 'z-warbirds')).toBe(done)
  })

  it('„Direkt zu“ geht auch für Zusatz- und Einsatzmodule – sie öffnen nur sich selbst', () => {
    expect(moduleState(index, EMPTY_PROGRESS, 'e3')).toBe('locked')
    expect(modulesSkippedBy(index, EMPTY_PROGRESS, 'e3')).toEqual([])
    const p = unlockModule(index, EMPTY_PROGRESS, 'e3')
    expect(p.unlocked).toEqual(['e3'])
    expect(moduleState(index, p, 'e3')).toBe('available')
    expect(isOpenedBySkip(index, p, 'e3')).toBe(true)
    for (const l of mod('e3').lessons) expect(lessonState(index, p, l)).toBe('available')
    expect(nextLesson(index, p, 'e3')).toBe(mod('e3').lessons[0])
    // Empfohlene Module bleiben, wie sie sind: nichts erledigt, nichts übersprungen, nichts zusätzlich offen
    expect(moduleState(index, p, 'e1')).toBe('locked')
    expect(states(p)).toEqual(states(EMPTY_PROGRESS))
    expect(CORE.some((id) => isModuleSkipped(index, p, id))).toBe(false)
    expect(isModuleDone(index, mod('e3'), p)).toBe(false)
    // Zurücknehmen sperrt wieder
    expect(moduleState(index, relockModule(p, 'e3'), 'e3')).toBe('locked')
    // Ist E1 erledigt, ist E3 ohnehin offen – „direkt freigeschaltet“ entfällt
    const e1 = applyPlacementResult(index, p, 'e1', 1).progress
    expect(moduleState(index, e1, 'e3')).toBe('available')
    expect(isOpenedBySkip(index, e1, 'e3')).toBe(false)
  })

  it('die Warnung nennt die empfohlenen, noch nicht erledigten Module – samt allem, was vor ihnen empfohlen ist', () => {
    const ids = (p: ProgressState, id: string) => recommendedBefore(index, p, id).map((m) => m.id)
    expect(ids(EMPTY_PROGRESS, 'e3')).toEqual(['g1', 'g2', 'g3', 'g4', 'e1'])
    expect(ids(EMPTY_PROGRESS, 'z-warbirds')).toEqual(['g1', 'g2', 'g3', 'g4'])
    expect(ids(withLessons(EMPTY_PROGRESS, 'g1', 'g2'), 'e3')).toEqual(['g3', 'g4', 'e1'])
    expect(ids(applyPlacementResult(index, EMPTY_PROGRESS, 'e1', 1).progress, 'e3')).toEqual(['g1', 'g2', 'g3', 'g4'])
    // Kernmodule haben keine Empfehlungen, sondern übersprungene Module
    expect(ids(EMPTY_PROGRESS, 'g4')).toEqual([])
  })

  it('Zusatz- und Einsatzmodule bleiben zu, solange ihre empfohlenen Module nur übersprungen sind', () => {
    let p = unlockModule(index, EMPTY_PROGRESS, 'g4')
    expect(states(p).every((s) => s === 'available')).toBe(true)
    for (const id of ['z-warbirds', 'e1', 'e3']) expect(moduleState(index, p, id)).toBe('locked')
    p = withLessons(p, 'g4')
    expect(moduleState(index, p, 'z-warbirds')).toBe('available')
    expect(moduleState(index, p, 'e1')).toBe('available')
    // E3 ist erst nach E1 empfohlen
    expect(moduleState(index, p, 'e3')).toBe('locked')
    expect(moduleState(index, withLessons(p, 'e1'), 'e3')).toBe('available')
  })

  it('opensAfter: offen, wenn die empfohlenen Module erledigt sind – per Lektionen, Einstufung oder Prüfung', () => {
    expect(modulePrerequisites(index, 'z-warbirds').map((m) => m.id)).toEqual(['g4'])
    expect(modulePrerequisites(index, 'e3').map((m) => m.id)).toEqual(['e1'])
    expect(modulePrerequisites(index, 'g4')).toEqual([])
    expect(moduleState(index, EMPTY_PROGRESS, 'z-warbirds')).toBe('locked')
    // „Direkt zu Modul 4“ öffnet Modul 4, erledigt es aber nicht
    expect(moduleState(index, unlockModule(index, EMPTY_PROGRESS, 'g4'), 'z-warbirds')).toBe('locked')
    // Per Einstufung erledigt zählt wie gespielt
    const p = applyPlacementResult(index, EMPTY_PROGRESS, 'g4', 1).progress
    expect(moduleState(index, p, 'z-warbirds')).toBe('available')
    for (const l of mod('z-warbirds').lessons) expect(lessonState(index, p, l)).toBe('available')
    // Geplante Module stehen in Vorbereitung, egal was erledigt ist
    expect(moduleState(asPlanned('gm'), p, 'gm')).toBe('planned')
  })

  it('ohne opensAfter: nach der ganzen Grundausbildung; Validator prüft die IDs', () => {
    const { index: idx, errors } = withCurriculum((cur) => {
      delete cur.modules.find((m) => m.id === 'e1')!.opensAfter
    })
    expect(errors).toEqual([])
    // Modul 5 (IFR) gehört zur Grundausbildung, auch wenn die Tests oben mit Modul 1–4 rechnen
    expect(modulePrerequisites(idx!, 'e1').map((m) => m.id)).toEqual([...CORE, 'g5'])
    const three = withLessons(EMPTY_PROGRESS, 'g1', 'g2', 'g3')
    expect(moduleState(idx!, three, 'e1')).toBe('locked')
    const four = applyPlacementResult(idx!, three, 'g4', 1).progress
    expect(moduleState(idx!, four, 'e1')).toBe('locked')
    expect(moduleState(idx!, withLessons(four, 'g5'), 'e1')).toBe('available')

    const msgs = withCurriculum((cur) => {
      cur.modules.find((m) => m.id === 'e3')!.opensAfter = ['e1', 'gibt-es-nicht', 'e3']
      cur.modules.find((m) => m.id === 'g2')!.opensAfter = ['g1']
    }).errors.map((e) => e.message)
    expect(msgs).toContain('Modul "e3": opensAfter – Modul "gibt-es-nicht" existiert nicht')
    expect(msgs).toContain('Modul "e3": opensAfter nennt das Modul selbst')
    expect(msgs).toContain('Modul "g2": opensAfter gibt es nur außerhalb der Grundausbildung (die geht der Reihe nach)')
  })

  it('„direkt freigeschaltet“ nur, solange das Modul allein dadurch offen ist', () => {
    let p = unlockModule(index, EMPTY_PROGRESS, 'g4')
    expect(isOpenedBySkip(index, p, 'g4')).toBe(true)
    expect(isOpenedBySkip(index, p, 'g3')).toBe(false)
    p = withLessons(p, 'g1', 'g2', 'g3')
    expect(moduleState(index, p, 'g4')).toBe('available')
    expect(isOpenedBySkip(index, p, 'g4')).toBe(false)
  })

  it('von der Umstellung des Lehrplans geöffnet: eigener Hinweis statt „direkt freigeschaltet“, bis man selbst freischaltet', () => {
    // So trägt es die Migration v6 ein: offen über unlocked, gemerkt in openedByUpdate
    const p: ProgressState = { ...EMPTY_PROGRESS, unlocked: ['g4', 'e1'], openedByUpdate: ['g4', 'e1'] }
    expect(openedBy(index, p, 'g4')).toBe('update')
    expect(openedBy(index, p, 'e1')).toBe('update')
    // g3 ist offen, weil g4 erreicht ist – nicht wegen einer eigenen Freischaltung
    expect(openedBy(index, p, 'g3')).toBeNull()
    expect(openedBy(index, unlockModule(index, EMPTY_PROGRESS, 'e3'), 'e3')).toBe('skip')
    // Sobald es auch ohne Freischaltung offen wäre, entfällt der Hinweis
    expect(openedBy(index, withLessons(p, 'g1', 'g2', 'g3'), 'g4')).toBeNull()
    // Nur openedByUpdate ohne unlocked öffnet nichts: Die Laufzeit kennt nur unlocked
    const only: ProgressState = { ...EMPTY_PROGRESS, openedByUpdate: ['e3'] }
    expect(moduleState(index, only, 'e3')).toBe('locked')
    expect(openedBy(index, only, 'e3')).toBeNull()
    // Selbst freigeschaltet zählt danach als eigene Freischaltung (lässt sich zurücknehmen)
    const self = unlockModule(index, only, 'e3')
    expect(self.openedByUpdate).toEqual([])
    expect(openedBy(index, self, 'e3')).toBe('skip')
    // Ohne Eintrag in openedByUpdate bleibt das Feld unangetastet
    expect(unlockModule(index, p, 'e3').openedByUpdate).toBe(p.openedByUpdate)
  })

  it('Freischaltung lässt sich zurücknehmen, gespielte Lektionen bleiben', () => {
    let p = unlockModule(index, EMPTY_PROGRESS, 'g4')
    p = applyLessonResult(index, p, mod('g4').lessons[0], 1).progress
    p = relockModule(p, 'g4')
    expect(p.unlocked).toEqual([])
    expect(moduleState(index, p, 'g4')).toBe('locked')
    expect(lessonState(index, p, mod('g4').lessons[0])).toBe('done')
  })

  it('alter Fortschritt ohne unlocked-Feld bricht nichts', () => {
    const old = { ...EMPTY_PROGRESS, unlocked: undefined } as unknown as ProgressState
    expect(states(old)).toEqual(['available', 'locked', 'locked', 'locked'])
    expect(unlockModule(index, old, 'g2').unlocked).toEqual(['g2'])
    expect(relockModule(old, 'g2')).toBe(old)
  })
})

describe('Checkride-Voraussetzungen', () => {
  const wingman = index.curriculum.ranks.find((r) => r.checkride)!
  const reqModules = wingman.checkride!.requires.filter((id) => index.modules.has(id))
  const reqLessons = wingman.checkride!.requires.filter((id) => index.lessons.has(id))

  it('ein übersprungenes Modul zählt nicht als erledigt', () => {
    expect(checkridesRequiring(index, 'g4').map((r) => r.id)).toContain(wingman.id)
    let p: ProgressState = { ...EMPTY_PROGRESS, xp: wingman.xp + 100 }
    for (const id of reqModules) p = unlockModule(index, p, id)
    const locked = checkrideStatus(index, p, wingman.id)!
    expect(locked.state).toBe('locked')
    for (const id of reqModules) expect(locked.missing.join(' ')).toContain(`Modul ${mod(id).code}`)
    p = withLessonIds(withLessons(p, ...reqModules), reqLessons)
    expect(checkrideStatus(index, p, wingman.id)).toEqual({ state: 'available', missing: [] })
  })

  it('eine bestandene Einstufung zählt wie alle Lektionen – einzeln verlangte Lektionen bleiben', () => {
    let p: ProgressState = { ...EMPTY_PROGRESS, xp: wingman.xp + 100 }
    for (const id of reqModules) p = applyPlacementResult(index, p, id, 1).progress
    if (reqLessons.length) {
      // Einzeln verlangte Lektionen (bis Etappe 3 fence in/out, m4-l3) zählen nicht über die Einstufung des Moduls
      expect(checkrideStatus(index, p, wingman.id)!.missing.join(' ')).toContain('Lektion')
      p = withLessonIds(p, reqLessons)
    }
    expect(checkrideStatus(index, p, wingman.id)!.state).toBe('available')
  })
})

describe('Einstufung jederzeit und wiederholbar', () => {
  it('jedes spielbare Modul mit Einstufung steht in der Liste – auch außerhalb der Grundausbildung', () => {
    const withPlacement = index.curriculum.modules.filter((m) => m.status === 'available' && m.placement)
    expect(placeableModules(index).map((m) => m.id)).toEqual(withPlacement.map((m) => m.id))
    expect(placeableModules(index).map((m) => m.id)).toContain('e1')
  })

  it('Einstufung für ein gesperrtes Modul: bestanden öffnet alles bis dahin und was danach empfohlen ist', () => {
    const r = applyPlacementResult(index, EMPTY_PROGRESS, 'g4', 1)
    expect(r.passed).toBe(true)
    expect(r.xpGained).toBeGreaterThan(0)
    expect(states(r.progress)).toEqual(['available', 'available', 'available', 'done'])
    expect(CORE.map((id) => isModuleSkipped(index, r.progress, id))).toEqual([true, true, true, false])
    expect(moduleState(index, r.progress, 'e1')).toBe('available')
  })

  it('durchgefallen öffnet nichts', () => {
    const r = applyPlacementResult(index, EMPTY_PROGRESS, 'g4', 0.5)
    expect(r.passed).toBe(false)
    expect(states(r.progress)).toEqual(states(EMPTY_PROGRESS))
    expect(r.progress.placements.g4).toMatchObject({ passed: false, attempts: 1, bestScore: 0.5 })
  })

  it('mehrfach möglich – bestanden bleibt bestanden, XP gibt es nur einmal', () => {
    const now = new Date('2026-11-21T10:00:00Z')
    let r = applyPlacementResult(index, EMPTY_PROGRESS, 'g2', 0.5, now)
    expect(r.xpGained).toBe(0)
    r = applyPlacementResult(index, r.progress, 'g2', 0.9, now)
    expect(r.xpGained).toBeGreaterThan(0)
    const xp = r.progress.xp
    r = applyPlacementResult(index, r.progress, 'g2', 0.3, new Date('2026-11-22T10:00:00Z'))
    expect(r.passed).toBe(false)
    expect(r.xpGained).toBe(0)
    expect(r.progress.xp).toBe(xp)
    expect(r.progress.placements.g2).toEqual({
      at: '2026-11-22T10:00:00.000Z',
      score: 0.3,
      passed: true,
      bestScore: 0.9,
      attempts: 3,
      passedAt: now.toISOString(),
    })
    expect(moduleState(index, r.progress, 'g2')).toBe('done')
    r = applyPlacementResult(index, r.progress, 'g2', 1)
    expect(r.xpGained).toBe(0)
  })

  it('keine Einstufungs-XP, wenn das Modul schon per Lektionen erledigt ist', () => {
    const p = withLessons(EMPTY_PROGRESS, 'g1')
    expect(applyPlacementResult(index, p, 'g1', 1).xpGained).toBe(0)
  })

  it('alte Einstufung ohne neue Felder wird weitergezählt', () => {
    const old: ProgressState = {
      ...EMPTY_PROGRESS,
      placements: { g1: { at: '2026-11-01T00:00:00.000Z', score: 0.9, passed: true } },
    }
    const r = applyPlacementResult(index, old, 'g1', 0.4)
    expect(r.progress.placements.g1).toMatchObject({
      passed: true,
      attempts: 2,
      bestScore: 0.9,
      passedAt: '2026-11-01T00:00:00.000Z',
    })
  })
})

describe('Kompaktmodus', () => {
  const read = (markdown: string): LessonStep => ({ kind: 'read', markdown })
  const drill = (drillId: string): LessonStep => ({ kind: 'drill', drillId })

  it('Leseseiten hängen eingeklappt an der nächsten Übung, Hangar-Karten entfallen', () => {
    const steps: LessonStep[] = [
      read('A'),
      read('B'),
      drill('d1'),
      { kind: 'hangar', cardId: 'h' },
      drill('d2'),
      { kind: 'scenario', scenarioId: 's' },
      read('Z'),
    ]
    expect(compactSteps(steps)).toEqual([
      { kind: 'drill', drillId: 'd1', theory: ['A', 'B'] },
      { kind: 'drill', drillId: 'd2', theory: [] },
      { kind: 'scenario', scenarioId: 's', theory: [], after: ['Z'] },
    ])
  })

  it('ohne Übungen bleibt die Lektion unverändert', () => {
    const steps = [read('A'), read('B')]
    expect(compactSteps(steps)).toEqual(steps)
  })

  it('jede Lektion behält alle Übungen und Szenarien', () => {
    for (const l of index.lessons.values()) {
      const practice = l.steps.filter((s) => s.kind === 'drill' || s.kind === 'scenario')
      const compact = compactSteps(l.steps)
      expect(compact.filter((s) => s.kind === 'drill' || s.kind === 'scenario').length, l.id).toBe(
        practice.length,
      )
      if (practice.length) expect(compact.length, l.id).toBe(practice.length)
    }
  })
})

describe('Fehlerliste nach der Einstufung', () => {
  it('jede Einstufungs-Übung führt zu einer Lektion ihres Moduls', () => {
    for (const m of placeableModules(index)) {
      for (const id of m.placement!.drills) {
        const lid = drillLessonId(index, id, m.id)
        expect(lid, `${m.id}: ${id}`).toBeDefined()
        expect(index.lessons.get(lid!)?.module).toBe(m.id)
      }
    }
  })

  it('jede Einstufungs-Übung hat eine Musterlösung oder Erklärung', () => {
    for (const m of placeableModules(index)) {
      for (const id of m.placement!.drills) {
        for (let i = 0; i < 10; i++) {
          const rng = createRng(`${id}/${i}`)
          const d = resolveDrill(index.drills.get(id)!, {
            rng,
            content: index,
            self: randomSelf(rng, index),
          })
          const solution = drillSolution(d)
          if (solution) for (const line of solution) expect(line.trim(), `${id}`).not.toBe('')
          expect(!!solution?.length || !!d.explain, `${id}: weder Lösung noch Erklärung`).toBe(true)
        }
      }
    }
  })
})
