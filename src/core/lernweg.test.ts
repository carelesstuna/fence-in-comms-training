/**
 * Lernweg: Einstufung in allen Modulgruppen, „empfohlen nach …“ statt „gesperrt“, begonnene Module, empfohlene Wege
 * (`paths` im Lehrplan), Funk-Drill nur mit Gelerntem und Inhalte, die im Checkride ebenso stimmen müssen.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { PATH_MAX_LESSONS, PATH_MIN_LESSONS } from './content/schema'
import {
  applyPlacementResult,
  drillLessonId,
  EMPTY_PROGRESS,
  isModuleDone,
  isModuleSkipped,
  isModuleStarted,
  learningPathStatus,
  modulePrerequisites,
  placeableModules,
  rankFor,
  recommendedAfter,
  recommendedAfterLabel,
  requiredLessons,
  showLearningPath,
  unlockModule,
  type ProgressState,
} from './progress/progress'
import { applyReviews, fromUnplayedLesson, learnedDrills, seenDrills } from './progress/review'
import { isScenarioOnly } from './progress/practice'
import {
  miniContentErrors,
  miniContentFiles,
  miniCurriculum,
  miniIndex,
} from './test-fixtures/mini-content'

/** Echter Inhalt – für die Tests, die Inhalte prüfen. */
const index = contentResult.index!
/** Kleiner Testinhalt (test-fixtures/mini-content.ts) – für die Logik von Lernweg und Validator. */
const mini = miniIndex()
const allProfiles = { sims: [], aircraft: [] }
const t0 = new Date(2026, 11, 6, 18, 0, 0)

const played = (p: ProgressState, ...ids: string[]): ProgressState => ({
  ...p,
  lessons: {
    ...p.lessons,
    ...Object.fromEntries(
      ids.map((id) => [id, { completedAt: t0.toISOString(), bestScore: 1, attempts: 1 }]),
    ),
  },
})

/** Fehlermeldungen des Validators für den kleinen Inhalt mit geändertem Lehrplan (und weiteren Dateien). */
function errorsWith(
  change: (curriculum: ReturnType<typeof miniCurriculum>) => void,
  extra: Record<string, string> = {},
) {
  const cur = miniCurriculum()
  change(cur)
  return miniContentErrors({ 'content/curriculum.yaml': cur, ...extra })
}

const isCheckride = (lessonId: string) =>
  /^Checkride\b/.test(index.lessons.get(lessonId)?.title ?? '')

describe('Einstufung in allen Modulgruppen', () => {
  it('Modul 3, E2 und die Gesamtmission haben einen Einstufungstest – bestanden ist das Modul erledigt', () => {
    const placeable = placeableModules(index).map((m) => m.id)
    for (const id of ['g3', 'e2', 'gm']) {
      expect(placeable, id).toContain(id)
      const r = applyPlacementResult(index, EMPTY_PROGRESS, id, 1)
      expect(r.passed, id).toBe(true)
      expect(isModuleDone(index, index.modules.get(id)!, r.progress), id).toBe(true)
    }
  })

  it('die Fragen decken jede Pflichtlektion ab (außer dem Checkride) und sind keine Prüfungsfragen', () => {
    const gaps: string[] = []
    for (const m of placeableModules(index)) {
      const drills = m.placement!.drills
      for (const id of drills)
        if (index.drills.get(id)?.exam) gaps.push(`${m.id}: Prüfungsfrage ${id}`)
      const covered = new Set(drills.map((id) => drillLessonId(index, id, m.id)))
      // Lektionen aus nur einem Szenario haben keine Übung, die die Einstufung fragen könnte
      for (const lid of requiredLessons(index, m))
        if (
          !isCheckride(lid) &&
          !isScenarioOnly(index.lessons.get(lid)!.steps) &&
          !covered.has(lid)
        )
          gaps.push(`${m.id}: ${lid}`)
    }
    expect(gaps).toEqual([])
  })

  it('Ränge hängen weiter am Checkride: Einstufungen in allen Modulen ergeben keinen höheren Rang', () => {
    const p = placeableModules(index).reduce(
      (acc, m) => applyPlacementResult(index, acc, m.id, 1).progress,
      EMPTY_PROGRESS,
    )
    expect(rankFor(index, p).current).toBe(index.curriculum.ranks[0])
  })
})

describe('Empfohlen nach … statt gesperrt', () => {
  it('nennt das Modul davor bzw. die empfohlenen Module', () => {
    // Grundausbildung: das Kernmodul davor
    expect(recommendedAfterLabel(mini, 'platz')).toBe('empfohlen nach Modul 1')
    expect(recommendedAfterLabel(mini, 'ziel')).toBe('empfohlen nach Modul 3')
    expect(recommendedAfter(mini, 'basis')).toEqual([])
    expect(recommendedAfterLabel(mini, 'basis')).toBe('später empfohlen')
    // Andere Module: opensAfter, mehrere mit „und“
    expect(recommendedAfterLabel(mini, 'extra')).toBe('empfohlen nach Modul 2')
    expect(recommendedAfterLabel(mini, 'einsatz')).toBe('empfohlen nach Modul 4 und Z1')
    for (const m of mini.curriculum.modules.filter(
      (x) => x.group !== 'core' && x.status === 'available',
    )) {
      const codes = modulePrerequisites(mini, m.id).map((x) => x.code)
      const label = recommendedAfterLabel(mini, m.id)
      for (const code of codes) expect(label, m.id).toContain(code)
      if (codes.length > 1) expect(label, m.id).toContain(` und ${codes[codes.length - 1]}`)
    }
    expect(recommendedAfterLabel(mini, 'gibt-es-nicht')).toBe('später empfohlen')
  })

  it('ein begonnenes Modul gilt nie als übersprungen', () => {
    const platz = mini.modules.get('platz')!
    const p = played(unlockModule(mini, EMPTY_PROGRESS, 'ziel'), platz.lessons[0])
    expect(isModuleStarted(platz, p)).toBe(true)
    expect(isModuleStarted(mini.modules.get('flug')!, p)).toBe(false)
    expect(['basis', 'platz', 'flug'].map((id) => isModuleSkipped(mini, p, id))).toEqual([
      true,
      false,
      true,
    ])
  })
})

describe('Empfohlener Weg „Mein erster Serverabend“', () => {
  const path = index.curriculum.paths.find((x) => x.id === 'erster-serverabend')!

  it('4 bis 6 Lektionen quer durch die Module, keine Vertiefung, alle spielbar', () => {
    expect(path).toBeDefined()
    expect(path.title).toBe('Mein erster Serverabend')
    expect(path.lessons.length).toBeGreaterThanOrEqual(4)
    expect(path.lessons.length).toBeLessThanOrEqual(6)
    expect(PATH_MIN_LESSONS).toBeLessThanOrEqual(4)
    expect(PATH_MAX_LESSONS).toBeGreaterThanOrEqual(6)
    const modules = new Set<string>()
    for (const id of path.lessons) {
      const m = index.modules.get(index.lessons.get(id)?.module ?? '')
      expect(m?.status, id).toBe('available')
      expect(m?.deepDive, id).not.toContain(id)
      expect(isCheckride(id), id).toBe(false)
      modules.add(m!.id)
    }
    expect(modules.size).toBeGreaterThan(1)
  })
})

describe('Empfohlener Weg: Stand und Anzeige', () => {
  const path = mini.curriculum.paths.find((x) => x.id === 'einstieg')!

  it('Stand: gespielte Lektionen, nächster Schritt, Dauer', () => {
    expect(path.lessons.length).toBeGreaterThanOrEqual(3)
    const empty = learningPathStatus(mini, EMPTY_PROGRESS, path.id)!
    expect(empty.done).toEqual([])
    expect(empty.next).toBe(path.lessons[0])
    expect(empty.minutes).toBe(
      path.lessons.reduce((sum, id) => sum + mini.lessons.get(id)!.minutes, 0),
    )
    // Reihenfolge egal: Der nächste Schritt ist die erste noch offene Lektion
    const some = learningPathStatus(
      mini,
      played(EMPTY_PROGRESS, path.lessons[0], path.lessons[2]),
      path.id,
    )!
    expect(some.done).toEqual([path.lessons[0], path.lessons[2]])
    expect(some.next).toBe(path.lessons[1])
    expect(
      learningPathStatus(mini, played(EMPTY_PROGRESS, ...path.lessons), path.id)!.next,
    ).toBeNull()
    expect(learningPathStatus(mini, EMPTY_PROGRESS, 'gibt-es-nicht')).toBeNull()
  })

  it('nur für den Anfang: weg, wenn alles gespielt, die Module erledigt oder ein höherer Rang erreicht ist', () => {
    expect(showLearningPath(mini, EMPTY_PROGRESS, path.id)).toBe(true)
    expect(showLearningPath(mini, played(EMPTY_PROGRESS, path.lessons[0]), path.id)).toBe(true)
    expect(showLearningPath(mini, played(EMPTY_PROGRESS, ...path.lessons), path.id)).toBe(false)
    const modules = [...new Set(path.lessons.map((id) => mini.lessons.get(id)!.module))]
    expect(modules.length).toBeGreaterThan(1)
    const placed = modules.reduce(
      (acc, id) => applyPlacementResult(mini, acc, id, 1).progress,
      EMPTY_PROGRESS,
    )
    expect(showLearningPath(mini, placed, path.id)).toBe(false)
    const wingman = mini.curriculum.ranks[1]
    const ranked: ProgressState = {
      ...EMPTY_PROGRESS,
      xp: wingman.xp,
      checkrides: {
        [wingman.id]: { at: t0.toISOString(), score: 1, bestScore: 1, attempts: 1, passed: true },
      },
    }
    expect(rankFor(mini, ranked).current).toBe(wingman)
    expect(showLearningPath(mini, ranked, path.id)).toBe(false)
    expect(showLearningPath(mini, EMPTY_PROGRESS, 'gibt-es-nicht')).toBe(false)
  })
})

describe('Empfohlene Wege im Validator', () => {
  it('doppelte Wege und Lektionen, unbekannte, geplante und Vertiefungen', () => {
    const errorsFor = (paths: unknown[]) =>
      errorsWith((cur) => {
        cur.paths = paths as typeof cur.paths
      })
    const ok = { id: 'w', title: 'Weg', summary: 'Kurz', lessons: ['basis-l1', 'platz-l1'] }
    expect(errorsFor([ok])).toEqual([])
    expect(errorsFor([ok, ok]).some((m) => m.includes('Pfad "w" gibt es mehrmals'))).toBe(true)
    expect(
      errorsFor([{ ...ok, lessons: ['basis-l1', 'basis-l1'] }]).some((m) =>
        m.includes('steht mehrmals darin'),
      ),
    ).toBe(true)
    expect(
      errorsFor([{ ...ok, lessons: ['basis-l1', 'gibt-es-nicht'] }]).some((m) =>
        m.includes('gibt es nicht im Lehrplan'),
      ),
    ).toBe(true)
    const deep = mini.modules.get('platz')!.deepDive[0]
    expect(
      errorsFor([{ ...ok, lessons: ['basis-l1', deep] }]).some((m) =>
        m.includes('ist eine Vertiefung'),
      ),
    ).toBe(true)
    // Zu kurz bzw. zu lang: das Schema – auch wenn jede Lektion für sich gültig wäre
    expect(
      errorsFor([{ ...ok, lessons: ['basis-l1'] }]).some((m) => m.startsWith('paths.0.lessons')),
    ).toBe(true)
    const many = [...mini.lessons.keys()]
      .filter((id) => !mini.curriculum.modules.some((m) => m.deepDive.includes(id)))
      .slice(0, PATH_MAX_LESSONS + 1)
    expect(many).toHaveLength(PATH_MAX_LESSONS + 1)
    expect(errorsFor([{ ...ok, lessons: many.slice(0, PATH_MAX_LESSONS) }])).toEqual([])
    expect(errorsFor([{ ...ok, lessons: many }]).some((m) => m.startsWith('paths.0.lessons'))).toBe(
      true,
    )
  })

  it('Lektion aus einem Modul in Vorbereitung', () => {
    const errors = errorsWith((cur) => {
      const extra = cur.modules.find((m) => m.id === 'extra')!
      extra.status = 'planned'
      cur.paths = [
        { id: 'w', title: 'Weg', summary: 'Kurz', lessons: ['basis-l1', extra.lessons![0]] },
      ]
    })
    expect(errors.some((m) => m.includes('noch nicht spielbar'))).toBe(true)
  })
})

describe('Links in die Einstellungen', () => {
  it('der Reiter „Anzeige“ ist ein gültiges Ziel, ein unbekannter nicht', () => {
    const file = 'content/lessons/basis/01-aufbau.md'
    const text = miniContentFiles()[file]
    const withLink = (to: string) =>
      errorsWith(() => {}, { [file]: `${text}\n\n---\n\nMehr unter [Anzeige](${to}).\n` })
    expect(withLink('/einstellungen/anzeige')).toEqual([])
    expect(
      withLink('/einstellungen/gibt-es-nicht').some((m) =>
        m.includes('Einstellungen "gibt-es-nicht" gibt es nicht'),
      ),
    ).toBe(true)
  })
})

describe('Funk-Drill des Tages: abgerufen wird, was gelehrt wurde', () => {
  it('nach einer Einstufung keine Übungen aus ungespielten Lektionen – außer den beantworteten Einstufungsfragen', () => {
    const basis = mini.modules.get('basis')!
    const placed = applyPlacementResult(mini, EMPTY_PROGRESS, 'basis', 1).progress
    expect(learnedDrills(mini, placed, allProfiles).length).toBeGreaterThan(0)
    expect(seenDrills(mini, placed, allProfiles)).toEqual([])
    // Die Antworten der Einstufung sind Karten
    const answered = applyReviews(
      placed,
      basis.placement!.drills.map((drillId) => ({ drillId, correct: true })),
      t0,
    )
    expect(new Set(seenDrills(mini, answered, allProfiles))).toEqual(
      new Set(basis.placement!.drills),
    )
    // Eine gespielte Lektion bringt ihre Übungen dazu – auch die, die nicht in der Einstufung vorkamen
    const lesson = mini.lessons.get(basis.lessons[1])!
    const seen = seenDrills(mini, played(answered, lesson.id), allProfiles)
    const lessonDrills = lesson.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))
    expect(lessonDrills.some((id) => !basis.placement!.drills.includes(id))).toBe(true)
    for (const id of lessonDrills) expect(seen).toContain(id)
    for (const id of seen)
      expect(
        fromUnplayedLesson(mini, played(answered, lesson.id), id) &&
          !basis.placement!.drills.includes(id),
        id,
      ).toBe(false)
  })
})

describe('Inhalte: Lage-Texte gelten im Training wie im Checkride', () => {
  it('kein Szenario verweist in der Lage aufs Funk-Log – im Checkride ist es beim Mitschreiben zugeklappt', () => {
    const hits: string[] = []
    for (const sc of index.scenarios.values())
      sc.steps.forEach((st, i) => {
        if (/funk-log/i.test(st.situation ?? '')) hits.push(`${sc.id}#${i}`)
      })
    expect(hits).toEqual([])
  })
})
