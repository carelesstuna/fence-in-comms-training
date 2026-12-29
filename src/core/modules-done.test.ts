/**
 * Einmal erledigt bleibt erledigt: Kommen zu einem Modul Lektionen dazu (0.3.0: m2-l10 Bullseye; mit dem Lehrplan nach
 * Flugschul-Logik weitere), darf ein Modul, das jemand schon über alle Lektionen abgeschlossen hatte, nicht wieder offen
 * sein – sonst sperren Folgemodul und die Zusatz- und Einsatzmodule danach wieder.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import type { ContentIndex } from './content/index'
import type { Module } from './content/schema'
import {
  EMPTY_PROGRESS,
  isModuleDone,
  lessonState,
  moduleState,
  recordModulesDone,
  type LessonRecord,
  type ProgressState,
} from './progress/progress'
import { migratePersisted, sanitizePersisted } from '../state/persisted'
import { STORE_DEFAULTS, useApp } from '../state/store'

const index = contentResult.index!
const mod = (id: string) => index.modules.get(id)!
const rec: LessonRecord = { completedAt: '2026-11-23T10:00:00.000Z', bestScore: 1, attempts: 1 }
const done = (ids: readonly string[]) => Object.fromEntries(ids.map((id) => [id, rec]))

/** Derselbe Inhalt, nur hat ein Modul eine Lektion mehr (wie m2-l10 in 0.3.0) – hier eine, die umzieht. */
function withExtraLesson(moduleId: string, lessonId: string): ContentIndex {
  const bigger: Module = { ...mod(moduleId), lessons: [...mod(moduleId).lessons, lessonId] }
  const modules = index.curriculum.modules.map((m) =>
    m.id === moduleId
      ? bigger
      : m.lessons.includes(lessonId)
        ? { ...m, lessons: m.lessons.filter((l) => l !== lessonId) }
        : m,
  )
  const lessons = new Map(index.lessons).set(lessonId, {
    ...index.lessons.get(lessonId)!,
    module: moduleId,
  })
  return {
    ...index,
    curriculum: { ...index.curriculum, modules },
    modules: new Map(modules.map((m) => [m.id, m])),
    lessons,
  }
}

/** Lektionen der alten Module 1 und 3 (bis 0.3.0) und von Modul 2 bis 0.2.0 – ohne m2-l10 (Bullseye). */
const M1_OLD = ['m1-l1', 'm1-l2', 'm1-l3', 'm1-l4', 'm1-l7', 'm1-l5', 'm1-l6']
const M2_UNTIL_020 = [
  'm2-l1',
  'm2-l2',
  'm2-l3',
  'm2-l4',
  'm2-l5',
  'm2-l6',
  'm2-l7',
  'm2-l8',
  'm2-l9',
]
const M3_OLD = ['m3-l1', 'm3-l2', 'm3-l3', 'm3-l4', 'm3-l5', 'm3-l6', 'm3-l7']

/** Stand aus 0.2.0 (STORE_VERSION 4): die alten Module 1–3 über alle Lektionen erledigt. */
function storedV4(m2Lessons: readonly string[]) {
  const progress: Record<string, unknown> = {
    ...EMPTY_PROGRESS,
    lessons: done([...M1_OLD, ...m2Lessons, ...M3_OLD]),
  }
  delete progress.memory
  delete progress.modulesDone
  return { onboarded: true, profile: STORE_DEFAULTS.profile, progress }
}

const loadV4 = (state: unknown) =>
  sanitizePersisted(migratePersisted(state, 4, STORE_DEFAULTS), STORE_DEFAULTS).state

describe('Neue Lektion in einem erledigten Modul', () => {
  const lessons = done(mod('g1').lessons)

  it('ohne Eintrag in modulesDone wäre Modul 1 wieder offen und Modul 2 gesperrt (der Fehler)', () => {
    const bigger = withExtraLesson('g1', 'm2-l1')
    const p: ProgressState = { ...EMPTY_PROGRESS, lessons }
    expect(isModuleDone(bigger, bigger.modules.get('g1')!, p)).toBe(false)
    expect(moduleState(bigger, p, 'g2')).toBe('locked')
  })

  it('mit Eintrag in modulesDone bleibt es erledigt; die neue Lektion steht offen, sperrt aber nichts', () => {
    const p = recordModulesDone(index, { ...EMPTY_PROGRESS, lessons })
    expect(p.modulesDone).toEqual(['g1'])
    const bigger = withExtraLesson('g1', 'm2-l1')
    expect(isModuleDone(bigger, bigger.modules.get('g1')!, p)).toBe(true)
    expect(moduleState(bigger, p, 'g1')).toBe('done')
    expect(moduleState(bigger, p, 'g2')).toBe('available')
    expect(lessonState(bigger, p, 'm2-l1')).toBe('available')
  })

  it('Migration v4 → v6: Modul 2 von 0.2.0 bleibt erledigt – mit Bullseye; die neuen Module erledigen sich über ihre Lektionen', () => {
    const { progress } = loadV4(storedV4(M2_UNTIL_020))
    // v5: das alte Modul 2 bleibt erledigt …
    expect(progress.modulesDone).toEqual(['m2'])
    // … v6: darum gilt auch seine Bullseye-Lektion als erledigt, ohne XP
    expect(progress.lessons['m2-l10']).toMatchObject({ attempts: 0 })
    expect(progress.xp).toBe(0)
    // Die neuen Module erledigen sich über ihre Lektionen (der Store ruft das beim Start)
    const now = recordModulesDone(index, progress)
    // Modul 2 hat seit Etappe 2 neue Lektionen (Flight Following, Ankunft …): offen, die alten Lektionen bleiben erledigt
    expect(now.modulesDone).toEqual(['m2'])
    expect(moduleState(index, now, 'g2')).toBe('available')
    expect(lessonState(index, now, 'm3-l1')).toBe('done')
    // Modul 3 hat seit Etappe 3 neue Lektionen (Notruf, verirrt, Funkausfall, Notlandung, Anderen helfen): offen, Guard (m2-l3) bleibt erledigt
    expect(moduleState(index, now, 'g3')).toBe('available')
    expect(lessonState(index, now, 'm2-l3')).toBe('done')
    expect(lessonState(index, now, 'g3-funkausfall')).toBe('available')
    // Modul 1 (Platzrunde ohne Tower) hat neue Lektionen: nicht erledigt, aber offen – die alten Lektionen bleiben erledigt
    expect(moduleState(index, now, 'g1')).toBe('available')
    const g1 = mod('g1').lessons
    const g1Old = g1.filter((id) => [...M1_OLD, ...M2_UNTIL_020, ...M3_OLD].includes(id))
    expect(g1Old.length).toBeGreaterThan(0)
    for (const id of g1Old) expect(lessonState(index, now, id), id).toBe('done')
    for (const id of g1.filter((l) => !g1Old.includes(l)))
      expect(lessonState(index, now, id), id).toBe('available')
    expect(moduleState(index, now, 'g4')).toBe('available')
    expect(lessonState(index, now, 'm2-l10')).toBe('done')
  })

  it('Migration trägt nichts ein, wenn in 0.2.0 eine Lektion von Modul 2 fehlte', () => {
    const { progress } = loadV4(storedV4(M2_UNTIL_020.slice(0, -1)))
    expect(progress.modulesDone).toEqual([])
    expect(progress.lessons['m2-l10']).toBeUndefined()
    expect(progress.lessons['m2-l9']).toBeUndefined()
  })

  it('recordModulesDone trägt Module mit allen Lektionen ein und lässt einen unveränderten Stand unverändert', () => {
    const p: ProgressState = {
      ...EMPTY_PROGRESS,
      lessons: done([...mod('g1').lessons, ...mod('g2').lessons]),
    }
    const r = recordModulesDone(index, p)
    expect(r.modulesDone).toEqual(['g1', 'g2'])
    expect(recordModulesDone(index, r)).toBe(r)
    expect(recordModulesDone(index, EMPTY_PROGRESS)).toBe(EMPTY_PROGRESS)
  })
})

describe('Module im Aufbau (building)', () => {
  const g3 = mod('g3')
  /** Der Lehrplan mit Modul 3 als „im Aufbau“ (seit Etappe 3 ist es fertig ausgebaut) – so bleibt der Mechanismus geprüft. */
  function asBuilding(base: ContentIndex, moduleId: string): ContentIndex {
    const modules = base.curriculum.modules.map((m) =>
      m.id === moduleId ? { ...m, building: true } : m,
    )
    return {
      ...base,
      curriculum: { ...base.curriculum, modules },
      modules: new Map(modules.map((m) => [m.id, m])),
    }
  }
  const building = asBuilding(index, 'g3')

  it('im Lehrplan ist derzeit kein Modul als im Aufbau gekennzeichnet', () => {
    expect(index.curriculum.modules.filter((m) => m.building).map((m) => m.id)).toEqual([])
  })

  it('gilt mit allen bisherigen Lektionen als erledigt, kommt aber nicht in modulesDone', () => {
    const p = recordModulesDone(building, {
      ...EMPTY_PROGRESS,
      lessons: done([...mod('g1').lessons, ...mod('g2').lessons, ...g3.lessons]),
    })
    expect(p.modulesDone).toEqual(['g1', 'g2'])
    expect(isModuleDone(building, building.modules.get('g3')!, p)).toBe(true)
    // Kommt eine Lektion dazu, ist es wieder offen – die neue Lektion zählt
    const bigger = asBuilding(withExtraLesson('g3', 'm2-l1'), 'g3')
    expect(isModuleDone(bigger, bigger.modules.get('g3')!, p)).toBe(false)
    expect(moduleState(bigger, p, 'g3')).toBe('available')
  })

  it('ein schon gespeichertes g3 in modulesDone fällt heraus und zählt nicht mehr', () => {
    const stored: ProgressState = {
      ...EMPTY_PROGRESS,
      lessons: done(g3.lessons),
      modulesDone: ['g1', 'g3'],
    }
    const bigger = asBuilding(withExtraLesson('g3', 'm2-l1'), 'g3')
    // Auch bevor der Store aufräumt: modulesDone zählt für ein Modul im Aufbau nicht
    expect(isModuleDone(bigger, bigger.modules.get('g3')!, stored)).toBe(false)
    const cleaned = recordModulesDone(building, stored)
    expect(cleaned.modulesDone).toEqual(['g1'])
    expect(isModuleDone(building, building.modules.get('g3')!, cleaned)).toBe(true)
    expect(recordModulesDone(building, cleaned)).toBe(cleaned)
  })

  it('ohne Kennzeichnung (fertig ausgebaut) wie jedes andere Modul', () => {
    expect(
      recordModulesDone(index, { ...EMPTY_PROGRESS, lessons: done(g3.lessons) }).modulesDone,
    ).toEqual(['g3'])
  })
})

describe('Store hält erledigte Module fest', () => {
  afterEach(() => useApp.getState().resetAll())

  it('beim Übernehmen von Fortschritt (Lektion, Import, Start)', () => {
    useApp.getState().setProgress({ ...EMPTY_PROGRESS, lessons: done(mod('g1').lessons) })
    expect(useApp.getState().progress.modulesDone).toEqual(['g1'])
  })

  it('behält Modul 3 beim Start, seit es fertig ausgebaut ist (Aufräumen im Aufbau: siehe oben)', () => {
    useApp.setState({
      progress: { ...EMPTY_PROGRESS, lessons: done(mod('g3').lessons), modulesDone: ['g3'] },
    })
    useApp.getState().refreshAchievements()
    expect(useApp.getState().progress.modulesDone).toEqual(['g3'])
  })
})
