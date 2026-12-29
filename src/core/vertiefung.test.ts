/**
 * Lektionen zur Vertiefung (`deepDive` im Lehrplan, in Modul 2 Crew Chief und EOR) im Kern: für niemanden Pflicht, nicht
 * empfohlen, und in Einstufung, Modulprüfung, Aufwärmen und Funk-Drill erst, wenn man sie selbst gespielt hat.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { createRng } from './random/rng'
import { pickExam, placementDrills } from './progress/exam'
import { pickWarmup } from './progress/practice'
import {
  applyExamResult,
  applyPlacementResult,
  EMPTY_PROGRESS,
  isDeepDive,
  isModuleDone,
  lessonAfter,
  lessonDuty,
  lessonState,
  nextLesson,
  profileLessons,
  requiredLessons,
  type ProgressState,
} from './progress/progress'
import { applyExamMistakes, dailyPlan, learnedDrills, seenDrills } from './progress/review'
import { buildMiniContent, miniCurriculum, miniIndex } from './test-fixtures/mini-content'

const index = contentResult.index!
const g2 = index.modules.get('g2')!
const DEEP = ['m3-l2', 'm3-l4']
const jet = { sims: [], aircraft: ['f16'] }
const SEEDS = Array.from({ length: 30 }, (_, i) => `V${i}`)
const t0 = new Date(2026, 11, 6, 18, 0, 0)

const record = (attempts: number) => ({ completedAt: t0.toISOString(), bestScore: 1, attempts })
const withLessons = (p: ProgressState, ids: readonly string[], attempts = 1): ProgressState => ({
  ...p,
  lessons: { ...p.lessons, ...Object.fromEntries(ids.map((id) => [id, record(attempts)])) },
})
const drillsOf = (lid: string) =>
  index.lessons.get(lid)!.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))
/** Übungen, die nur in Vertiefungen vorkommen (nicht auch in einer anderen Lektion). */
const onlyDeep = (() => {
  const elsewhere = new Set(
    [...index.lessons.keys()].filter((lid) => !DEEP.includes(lid)).flatMap(drillsOf),
  )
  return DEEP.flatMap(drillsOf).filter((id) => !elsewhere.has(id))
})()
/** Modul 1 erledigt: Modul 2 ist offen. */
const open = withLessons(EMPTY_PROGRESS, index.modules.get('g1')!.lessons)

describe('Vertiefung: kein Pflichtteil des Moduls', () => {
  it('Crew Chief und EOR stehen in Modul 2 als Vertiefung', () => {
    expect(g2.deepDive).toEqual(DEEP)
    for (const lid of DEEP) expect(isDeepDive(index, lid)).toBe(true)
    expect(isDeepDive(index, 'g1-overhead')).toBe(false)
    expect(isDeepDive(index, 'gibt-es-nicht')).toBe(false)
    expect(onlyDeep.length).toBeGreaterThan(0)
  })

  it('geht requiredFor vor: auch mit Jet keine Pflicht', () => {
    for (const aircraft of [['f16'], [], ['p51']]) {
      for (const lid of DEEP)
        expect(lessonDuty(index, lid, aircraft), aircraft.join()).toBe('deepDive')
      expect(profileLessons(index, g2, aircraft)).toEqual(
        g2.lessons.filter((id) => !DEEP.includes(id)),
      )
    }
    // Der Overhead bleibt Pflicht für Jets
    expect(lessonDuty(index, 'g1-overhead', ['f16'])).toBe('aircraft')
    expect(requiredLessons(index, g2).some((id) => DEEP.includes(id))).toBe(false)
  })

  it('nicht empfohlen – weder auf dem Ausbildungsweg noch mit „Weiter“, auch nicht nach einer Vertiefung', () => {
    // Bis ATIS (m3-l1) gespielt – danach stünde der Crew Chief
    const p = withLessons(open, g2.lessons.slice(0, g2.lessons.indexOf('m3-l1') + 1))
    for (const aircraft of [['f16'], []]) {
      expect(nextLesson(index, p, 'g2', aircraft)).toBe('m1-l5')
      expect(lessonAfter(index, p, 'm3-l1', aircraft)).toBe('m1-l5')
      expect(lessonAfter(index, p, 'm3-l2', aircraft)).toBe('m1-l5')
    }
    // Spielbar bleibt sie
    expect(lessonState(index, p, 'm3-l2')).toBe('available')
    // Alles außer den Vertiefungen gespielt: nichts mehr zu empfehlen, das Modul ist erledigt
    const rest = withLessons(
      open,
      g2.lessons.filter((id) => !DEEP.includes(id)),
    )
    expect(nextLesson(index, rest, 'g2', ['f16'])).toBeNull()
    expect(isModuleDone(index, g2, rest)).toBe(true)
  })

  it('braucht kein requiredFor: eine Vertiefung ohne zählt ebenfalls nicht für „Modul erledigt“', () => {
    // Kleiner Testinhalt (test-fixtures/mini-content.ts): platz-l2 ist dort Pflicht, platz-l3 schon Vertiefung
    const before = miniIndex()
    expect(requiredLessons(before, before.modules.get('platz')!)).toContain('platz-l2')
    const cur = miniCurriculum()
    const platz = cur.modules.find((m) => m.id === 'platz')!
    platz.deepDive = [...(platz.deepDive ?? []), 'platz-l2']
    const built = buildMiniContent({ 'content/curriculum.yaml': cur })
    expect(built.errors).toEqual([])
    const idx = built.index!
    const m = idx.modules.get('platz')!
    expect(idx.lessons.get('platz-l2')!.requiredFor).toBeUndefined()
    expect(requiredLessons(idx, m)).not.toContain('platz-l2')
    expect(lessonDuty(idx, 'platz-l2', [])).toBe('deepDive')
    const basisDone = withLessons(EMPTY_PROGRESS, idx.modules.get('basis')!.lessons)
    expect(isModuleDone(idx, m, basisDone)).toBe(false)
    const p = withLessons(basisDone, requiredLessons(idx, m))
    expect(isModuleDone(idx, m, p)).toBe(true)
  })
})

describe('Vertiefung: Prüfung, Einstufung, Aufwärmen und Funk-Drill', () => {
  it('Modulprüfung: ohne gespielte Vertiefung keine Frage daraus, gespielt schon', () => {
    for (const seed of SEEDS) {
      const asked = pickExam(index, 'g2', createRng(seed), jet).map((q) => q.lessonId)
      expect(
        asked.filter((lid) => DEEP.includes(lid)),
        seed,
      ).toEqual([])
      // Ohne Profil ebenso
      const all = pickExam(index, 'g2', createRng(seed)).map((q) => q.lessonId)
      expect(
        all.filter((lid) => DEEP.includes(lid)),
        seed,
      ).toEqual([])
    }
    const playedAll = (lid: string) => DEEP.includes(lid)
    const asked = new Set(
      SEEDS.flatMap((seed) =>
        pickExam(index, 'g2', createRng(seed), jet, playedAll).map((q) => q.lessonId),
      ),
    )
    for (const lid of DEEP) expect(asked).toContain(lid)
  })

  it('Einstufung: fragt Vertiefungen nie ab', () => {
    // Der Lehrplan führt keine Übung aus einer Vertiefung in der Einstufung – auch wenn eine dort stünde, fiele sie heraus
    expect(
      g2.placement!.drills.filter((id) => DEEP.some((lid) => drillsOf(lid).includes(id))),
    ).toEqual([])
    const fromDeep = DEEP.map((lid) => drillsOf(lid)[0])
    const modules = new Map(index.modules)
    modules.set('g2', {
      ...g2,
      placement: { ...g2.placement!, drills: [...g2.placement!.drills, ...fromDeep] },
    })
    const withDeep = { ...index, modules }
    for (const profile of [jet, { sims: [], aircraft: [] }, undefined]) {
      const ids = placementDrills(withDeep, 'g2', profile)
      expect(ids.length).toBeGreaterThan(0)
      for (const id of fromDeep) expect(ids).not.toContain(id)
    }
  })

  it('Aufwärmen: Übungen aus einer Vertiefung erst, wenn sie gespielt ist', () => {
    // m3-l3 (Ground) steht nach Crew Chief und Readback, aber vor EOR
    const lesson = index.lessons.get('m3-l3')!
    const deepDrills = new Set(drillsOf('m3-l2'))
    for (const seed of SEEDS) {
      // Alles andere gespielt, die Vertiefung nicht
      const unplayed = pickWarmup(index, lesson, jet, (lid) => lid !== 'm3-l2', createRng(seed))
      expect(unplayed.length, seed).toBeGreaterThan(0)
      expect(
        unplayed.filter((id) => onlyDeep.includes(id)),
        seed,
      ).toEqual([])
      // Nichts gespielt: auch nicht als Lückenfüller
      const none = pickWarmup(index, lesson, jet, () => false, createRng(seed))
      expect(
        none.filter((id) => onlyDeep.includes(id)),
        seed,
      ).toEqual([])
    }
    // Nur die Vertiefung gespielt: Sie ist bevorzugt und füllt das Aufwärmen
    const only = pickWarmup(index, lesson, jet, (lid) => lid === 'm3-l2', createRng('V0'))
    expect(only.length).toBeGreaterThan(0)
    expect(only.every((id) => deepDrills.has(id))).toBe(true)
  })

  it('Funk-Drill: nach Einstufung oder Prüfung keine Übungen aus ungespielten Vertiefungen', () => {
    const placed = applyPlacementResult(index, open, 'g2', 1).progress
    const examined = applyExamResult(index, placed, 'g2', 1).progress
    expect(isModuleDone(index, g2, examined)).toBe(true)
    for (const p of [placed, examined, { ...examined, modulesDone: ['g2'] }]) {
      const learned = learnedDrills(index, p, jet)
      for (const id of onlyDeep) expect(learned).not.toContain(id)
      const plan = dailyPlan(index, p, jet, t0)
      for (const id of onlyDeep) expect(plan.queue).not.toContain(id)
      // Der Drill nimmt nur, was man schon gesehen hat (gespielte Lektion oder Wiederholungskarte)
      expect(plan.learned).toEqual(seenDrills(index, p, jet))
      for (const id of plan.learned) expect(learned).toContain(id)
    }
    // Von der Migration eingetragen (nie gespielt): bleibt draußen
    const migrated = learnedDrills(index, withLessons(examined, DEEP, 0), jet)
    for (const id of onlyDeep) expect(migrated).not.toContain(id)
    // Selbst gespielt: kommt wieder wie jede andere Übung – auch ohne Jet
    for (const profile of [jet, { sims: [], aircraft: ['p51'] }]) {
      const played = learnedDrills(index, withLessons(examined, ['m3-l2']), profile)
      for (const id of drillsOf('m3-l2')) expect(played).toContain(id)
    }
  })

  it('Funk-Drill: falsche Prüfungsantworten aus einer Vertiefung nur, wenn sie gespielt ist', () => {
    const question = [...index.drills.values()].find((d) => d.exam && d.id.startsWith('m3-l2-'))!
    expect(question).toBeDefined()
    const wrong = applyExamMistakes(open, [{ drillId: question.id, correct: false }], t0)
    expect(learnedDrills(index, wrong, jet)).not.toContain(question.id)
    expect(learnedDrills(index, withLessons(wrong, ['m3-l2']), jet)).toContain(question.id)
    // Andere Prüfungsfragen kommen wie bisher wieder
    const other = [...index.drills.values()].find((d) => d.exam && d.id.startsWith('m3-l3-'))!
    const otherWrong = applyExamMistakes(open, [{ drillId: other.id, correct: false }], t0)
    expect(learnedDrills(index, otherWrong, jet)).toContain(other.id)
  })
})
