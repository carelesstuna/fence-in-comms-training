/**
 * Tests für das Ergebnis einer Lektion und was daraus folgt: Checkride-Szenarien nach der Checkride-Regel, Zählung nach
 * Schritten, geschaffte Serien, Punkte mit Teilpunkten, die eigene Eingabe beim Nacharbeiten, der Rang-Hinweis im
 * Debriefing und der XP-Deckel für Einstufungen und Modulprüfungen.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import type { PlayStep } from './content/compact'
import { resolveScenario } from './drills/resolve'
import type { ResolvedScenario, ResolvedScenarioStep, ResolvedSegment } from './drills/types'
import { createRng } from './random/rng'
import { randomSelf } from './random/vars'
import { scoreCall } from './scoring/score'
import {
  applyCheckrideResult,
  applyExamResult,
  applyLessonResult,
  applyPlacementResult,
  EMPTY_PROGRESS,
  isModuleDone,
  lessonCheckrideOpen,
  lessonState,
  moduleState,
  nextLesson,
  placeableModules,
  placementXp,
  rankFor,
  rankNotice,
  rankNoticeChanged,
  TEST_XP_SHARE,
  testXpCap,
  testXpEarned,
  type LessonRecord,
  type ProgressState,
} from './progress/progress'
import {
  applyMistakes,
  applyScenarioMistakes,
  MISTAKE_TEXT_MAX,
  openMistakes,
  openScenarioMistakes,
  removeMistake,
  scenarioMistakeKey,
} from './progress/mistakes'
import {
  checkrideFaults,
  checkrideRuleFor,
  drillCount,
  inputText,
  isCheckrideLesson,
  LESSON_CHECKRIDE_RULE,
  lessonCheckridePassed,
  lessonMistakeUpdate,
  pointsNote,
  readScenarioDetail,
  scenarioCountText,
  seriesResult,
  summarizeScenario,
  type ScenarioRunDetail,
} from '../features/lesson/debrief'
import { inputKey, readSavedRun } from '../features/lesson/savedRun'
import { sanitizePersisted } from '../state/persisted'
import { STORE_DEFAULTS } from '../state/store'
import { scenarioScore } from '../ui/scoring'

const index = contentResult.index!
const allProfiles = { sims: [], aircraft: [] }
const t1 = new Date('2026-12-06T10:00:00.000Z')
const t2 = new Date('2026-12-07T10:00:00.000Z')
const rec: LessonRecord = { completedAt: t1.toISOString(), bestScore: 1, attempts: 1 }
const withLessons = (p: ProgressState, moduleId: string): ProgressState => ({
  ...p,
  lessons: {
    ...p.lessons,
    ...Object.fromEntries(index.modules.get(moduleId)!.lessons.map((id) => [id, rec])),
  },
})

/** Die Schritte einer Lektion, wie der Lektionsspieler sie ohne Aufwärmen und Kurz-Check spielt. */
const stepsOf = (lessonId: string): PlayStep[] => index.lessons.get(lessonId)!.steps.map((s) => s)

// ---------------------------------------------------------------------------
// Checkride-Szenarien in Lektionen
// ---------------------------------------------------------------------------

describe('Welche Szenarien in Lektionen nach der Checkride-Regel zählen', () => {
  it('Checkride-Lektion: das Szenario nach der Standardregel (80 %, kein kritischer Fehler)', () => {
    const lesson = index.lessons.get('g1-checkride')!
    const steps = stepsOf('g1-checkride')
    const i = steps.findIndex((s) => s.kind === 'scenario')
    expect(isCheckrideLesson(lesson)).toBe(true)
    expect(checkrideRuleFor(index, lesson, steps, i)).toEqual(LESSON_CHECKRIDE_RULE)
    expect(LESSON_CHECKRIDE_RULE).toEqual({ passScore: 0.8, noCritical: true })
  })

  it('Szenario eines Rang-Checkrides nach dessen Regel; ein weiteres Szenario danach ist Übung', () => {
    const wingman = index.curriculum.ranks.find((r) => r.id === 'wingman')!.checkride!
    const lesson = [...index.lessons.values()].find((l) =>
      l.steps.some((s) => s.kind === 'scenario' && s.scenarioId === wingman.scenario),
    )!
    const steps = lesson.steps as PlayStep[]
    const at = steps.findIndex((s) => s.kind === 'scenario' && s.scenarioId === wingman.scenario)
    expect(checkrideRuleFor(index, lesson, steps, at)).toEqual({
      passScore: wingman.passScore,
      noCritical: wingman.noCritical,
    })
    const later = steps.findIndex((s, k) => k > at && s.kind === 'scenario')
    if (later >= 0) expect(checkrideRuleFor(index, lesson, steps, later)).toBeNull()
  })

  it('Szenarien in anderen Lektionen und Schritte ohne Szenario: keine Checkride-Regel', () => {
    const lesson = index.lessons.get('e1-einsatz-verband')!
    expect(isCheckrideLesson(lesson)).toBe(false)
    const steps = stepsOf('e1-einsatz-verband')
    steps.forEach((_, i) => expect(checkrideRuleFor(index, lesson, steps, i)).toBeNull())
  })
})

const seg = (
  text: string,
  role: ResolvedSegment['role'],
  extra: Partial<ResolvedSegment> = {},
): ResolvedSegment => ({ text, role, ...extra })
const tx = (segments: ResolvedSegment[]) => ({
  speaker: 'Viper 2-1',
  you: true,
  channel: 'radio' as const,
  segments,
})
const step = (s: Partial<ResolvedScenarioStep>): ResolvedScenarioStep => ({
  stage: 'X',
  hear: [],
  silence: false,
  reply: [],
  ...s,
})
const finalCall = [
  seg('Andersen Traffic', 'addressee', { critical: true }),
  seg('Viper two one', 'callsign', { critical: true }),
  seg('final', 'position', { critical: true }),
  seg('runway zero six left', 'value', { critical: true }),
  seg('touch and go', 'intent'),
  seg('Andersen', 'addressee'),
]
const fixture: ResolvedScenario = {
  id: 'fixture',
  title: 'Platzrunde',
  summary: 'S',
  self: { name: 'Viper', flight: 2, position: 1 },
  stations: [],
  steps: [
    step({ stage: 'Funkgerät', tune: { name: 'CTAF', freq: '123.0' } }),
    step({ stage: 'Gegenanflug', silence: true }),
    step({
      stage: 'Endanflug',
      you: { mode: 'type', transmission: tx(finalCall), tiles: [], options: [], correct: 0 },
    }),
    step({ stage: 'Hören' }),
  ],
}
const typed = (text: string) => {
  const detail = scoreCall(text, finalCall)
  return { correct: detail.correct, score: detail.score, silent: false, detail, text }
}
const run = (text: string): { detail: ScenarioRunDetail; score: number } => {
  const call = typed(text)
  const detail: ScenarioRunDetail = {
    results: { 1: 1, 2: call.score },
    outcomes: {
      0: { tune: true },
      1: { call: { correct: true, score: 1, silent: true } },
      2: { call },
    },
  }
  return { detail, score: scenarioScore(fixture, detail.results, { 0: 1 }) }
}

describe('Checkride-Szenario zusammengefasst', () => {
  it('fehlende Piste bei Parallelbahnen: hohes Ergebnis, trotzdem nicht bestanden – mit Schritt, Eingabe und Lösung', () => {
    const { detail, score } = run('Andersen Traffic, Viper two one, final, touch and go, Andersen')
    expect(score).toBeGreaterThanOrEqual(0.8)
    const s = summarizeScenario(fixture, score, detail, LESSON_CHECKRIDE_RULE)
    expect(s.checkride?.passed).toBe(false)
    expect(s.checkride?.critical).toEqual([
      {
        step: 2,
        stage: 'Endanflug',
        reason: 'Pflichtteil fehlt oder falsch: „runway zero six left“',
      },
    ])
    // Schritte statt „Übungen“: Funkgerät, Schweigen und Funkspruch – der Hörschritt zählt nicht
    expect(s.steps).toEqual({ clean: 2, total: 3 })
    expect(scenarioCountText(s)).toBe('2 von 3 Schritten ohne Fehler')
    expect(s.faults).toEqual([
      {
        step: 2,
        stage: 'Endanflug',
        reason: 'Pflichtteil fehlt oder falsch: „runway zero six left“',
        answer: 'Andersen Traffic, Viper two one, final, touch and go, Andersen',
        solution:
          'Andersen Traffic, Viper two one, final, runway zero six left, touch and go, Andersen',
      },
    ])
    expect(lessonCheckridePassed([s])).toBe(false)
    expect(checkrideFaults(s)).toEqual(s.faults)
  })

  it('fehlerfrei: bestanden, keine fehlerhaften Schritte', () => {
    const { detail, score } = run(
      'Andersen Traffic, Viper two one, final, runway zero six left, touch and go, Andersen',
    )
    const s = summarizeScenario(fixture, score, detail, LESSON_CHECKRIDE_RULE)
    expect(s.checkride).toMatchObject({ passed: true, critical: [] })
    expect(s.steps).toEqual({ clean: 3, total: 3 })
    expect(s.faults).toEqual([])
    expect(lessonCheckridePassed([s])).toBe(true)
  })

  it('falsche Frequenz und gebrochenes Schweigen stehen mit Grund und Lösung in den Fehlern', () => {
    const { detail, score } = run(
      'Andersen Traffic, Viper two one, final, runway zero six left, touch and go, Andersen',
    )
    detail.outcomes[0] = { tune: false }
    detail.outcomes[1] = {
      call: { correct: false, score: 0, silent: false, text: 'Viper two one, roger' },
    }
    detail.results[1] = 0
    const s = summarizeScenario(fixture, score, detail)
    expect(s.checkride).toBeUndefined()
    expect(s.faults?.map((f) => [f.step, f.reason, f.answer, f.solution])).toEqual([
      [0, 'Falsche Frequenz statt CTAF', undefined, 'CTAF: 123.0'],
      [1, 'Hier wäre Schweigen richtig gewesen', 'Viper two one, roger', 'Nichts sagen.'],
    ])
  })

  it('meldet das Szenario nur sein Ergebnis: Urteil allein nach der Grenze, das Szenario als Ganzes zum Nacharbeiten', () => {
    const s = summarizeScenario(fixture, 0.7, undefined, LESSON_CHECKRIDE_RULE)
    expect(s.steps).toBeUndefined()
    expect(s.checkride).toMatchObject({ passed: false, passScore: 0.8, critical: [] })
    expect(scenarioCountText(s)).toBe('70 % Punkte')
    expect(checkrideFaults(s)).toEqual([
      { stage: 'Platzrunde', reason: 'Ergebnis 70 % – nötig 80 %' },
    ])
    expect(
      checkrideFaults(summarizeScenario(fixture, 1, undefined, LESSON_CHECKRIDE_RULE)),
    ).toEqual([])
    // Übungsszenario: kein Urteil, nichts für die Liste
    expect(lessonCheckridePassed([summarizeScenario(fixture, 0.5)])).toBeUndefined()
    expect(checkrideFaults(summarizeScenario(fixture, 0.5))).toEqual([])
  })

  it('echter Inhalt: g1-Checkride mit Endanflug ohne Piste ist nicht bestanden', () => {
    const sc = index.scenarios.get('g1-s1-platzrunde')!
    const rng = createRng('lektionsergebnis-g1')
    const r = resolveScenario(sc, {
      rng: rng.fork('resolve'),
      content: index,
      self: randomSelf(rng.fork('self'), index),
      phraseology: 'map',
    })
    const results: Record<number, number> = {}
    const tunes: Record<number, number> = {}
    const detail: ScenarioRunDetail = { results, outcomes: {} }
    let dropped = false
    r.steps.forEach((st, i) => {
      if (st.tune) {
        tunes[i] = 1
        detail.outcomes[i] = { tune: true }
      }
      if (st.silence) {
        results[i] = 1
        detail.outcomes[i] = {
          ...detail.outcomes[i],
          call: { correct: true, score: 1, silent: true },
        }
      }
      if (st.you) {
        const segs = st.you.transmission.segments
        // Beim ersten Endanflug fehlt die Piste
        const drop =
          !dropped && segs.some((s) => s.text === 'final')
            ? segs.findIndex((s) => s.text.startsWith('runway'))
            : -1
        if (drop >= 0) dropped = true
        const text = segs
          .filter((s, k) => !s.optional && k !== drop)
          .map((s) => s.text)
          .join(', ')
        const d = scoreCall(text, segs)
        results[i] = d.score
        detail.outcomes[i] = {
          ...detail.outcomes[i],
          call: { correct: d.correct, score: d.score, silent: false, detail: d, text },
        }
      }
      if (st.decode || st.form) results[i] = 1
    })
    expect(dropped).toBe(true)
    const score = scenarioScore(r, results, tunes)
    expect(score).toBeGreaterThanOrEqual(0.8)
    const s = summarizeScenario(r, score, detail, LESSON_CHECKRIDE_RULE)
    expect(s.checkride?.passed).toBe(false)
    expect(s.checkride?.critical.map((c) => c.reason).join(' ')).toContain('runway')
    expect(s.steps!.clean).toBe(s.steps!.total - 1)
  })

  it('liest die Angaben des Szenarios vorsichtig: Unbrauchbares fällt weg', () => {
    expect(readScenarioDetail(undefined)).toBeUndefined()
    expect(readScenarioDetail({ results: {} })).toBeUndefined()
    const d = readScenarioDetail({
      results: { 0: 1, 1: 'x', foo: 1 },
      outcomes: {
        0: { tune: true },
        1: {
          call: {
            correct: false,
            score: 0.5,
            silent: false,
            detail: { slots: 'kaputt' },
            text: 'abc',
            shown: 7,
          },
        },
        x: {},
      },
    })
    expect(d).toEqual({
      results: { 0: 1 },
      outcomes: {
        0: { tune: true },
        1: { call: { correct: false, score: 0.5, silent: false, text: 'abc' } },
      },
    })
  })
})

describe('Lektion mit Checkride im Fortschritt', () => {
  const g1 = index.modules.get('g1')!
  const ride = 'g1-checkride'

  it('nicht bestanden: kein ✓, die Lektion steht offen und wird empfohlen – gesperrt wird nichts', () => {
    const others = withLessons(EMPTY_PROGRESS, 'g1')
    const { [ride]: _played, ...rest } = others.lessons
    void _played
    const before: ProgressState = { ...others, lessons: rest }
    const { progress: p, xpGained } = applyLessonResult(index, before, ride, 0.98, t1, false)
    expect(xpGained).toBeGreaterThan(0)
    expect(p.lessons[ride].checkride).toBe(false)
    expect(lessonCheckrideOpen(p, ride)).toBe(true)
    expect(lessonState(index, p, ride)).toBe('available')
    // Das Modul ist trotzdem erledigt, das nächste offen
    expect(isModuleDone(index, g1, p)).toBe(true)
    expect(moduleState(index, p, 'g2')).toBe('available')
    expect(nextLesson(index, p, 'g1')).toBe(ride)
  })

  it('bestanden bleibt bestanden; ohne Angabe (ältere Stände, andere Lektionen) wie bisher erledigt', () => {
    let p = applyLessonResult(index, EMPTY_PROGRESS, ride, 0.98, t1, false).progress
    p = applyLessonResult(index, p, ride, 0.9, t2, true).progress
    expect(lessonState(index, p, ride)).toBe('done')
    p = applyLessonResult(index, p, ride, 0.5, t2, false).progress
    expect(p.lessons[ride]).toMatchObject({ checkride: true, attempts: 3, bestScore: 0.98 })
    expect(lessonState(index, p, ride)).toBe('done')
    // Lektion ohne Checkride: kein Feld
    const plain = applyLessonResult(index, EMPTY_PROGRESS, 'm1-l1', 1, t1).progress
    expect(plain.lessons['m1-l1']).not.toHaveProperty('checkride')
    // Alter Eintrag ohne Feld gilt als erledigt
    expect(lessonState(index, { ...EMPTY_PROGRESS, lessons: { [ride]: rec } }, ride)).toBe('done')
  })
})

// ---------------------------------------------------------------------------
// Nacharbeiten: Checkride-Schritte und die eigene Eingabe
// ---------------------------------------------------------------------------

describe('Checkride-Schritte zum Nacharbeiten', () => {
  const lessonId = 'g1-checkride'
  const scenarioId = 'g1-s1-platzrunde'
  const fault = {
    step: 7,
    stage: 'Runde 1',
    reason: 'Pflichtteil fehlt oder falsch: „runway two four“',
    answer: 'Andersen Traffic, final',
    solution: 'Andersen Traffic, final, runway two four',
  }

  it('fehlerhafte Schritte kommen auf die Liste, getrennt von den Übungen', () => {
    const p = applyScenarioMistakes(
      EMPTY_PROGRESS,
      { lesson: lessonId, scenario: scenarioId, faults: [fault] },
      t1,
    )
    expect(Object.keys(p.mistakes)).toEqual([scenarioMistakeKey(scenarioId, 7)])
    expect(openMistakes(index, p, allProfiles)).toEqual([])
    expect(openScenarioMistakes(index, p, allProfiles)).toEqual([
      { key: 'szenario:g1-s1-platzrunde:7', lessonId, scenarioId, at: t1.toISOString(), ...fault },
    ])
  })

  it('der nächste Flug ersetzt die Einträge – ohne Fehler bleibt nichts offen; andere bleiben unberührt', () => {
    let p = applyMistakes(EMPTY_PROGRESS, { wrong: [{ drillId: 'm1-l1-x' }] }, t1)
    p = applyScenarioMistakes(
      p,
      { lesson: lessonId, scenario: scenarioId, faults: [fault, { ...fault, step: 9 }] },
      t1,
    )
    p = applyScenarioMistakes(p, { lesson: 'andere', scenario: scenarioId, faults: [fault] }, t1)
    const again = applyScenarioMistakes(
      p,
      { lesson: lessonId, scenario: scenarioId, faults: [{ step: 3, stage: 'Start' }] },
      t2,
    )
    expect(
      Object.entries(again.mistakes)
        .filter(([, r]) => r.lesson === lessonId)
        .map(([k]) => k),
    ).toEqual(['szenario:g1-s1-platzrunde:3'])
    expect(again.mistakes['m1-l1-x']).toEqual(p.mistakes['m1-l1-x'])
    const clean = applyScenarioMistakes(
      again,
      { lesson: lessonId, scenario: scenarioId, faults: [] },
      t2,
    )
    expect(Object.values(clean.mistakes).filter((r) => r.lesson === lessonId)).toEqual([])
    // Nichts zu ändern: derselbe Stand
    expect(
      applyScenarioMistakes(clean, { lesson: lessonId, scenario: scenarioId, faults: [] }, t2),
    ).toBe(clean)
    // Von Hand entfernen per Schlüssel
    expect(removeMistake(again, 'szenario:g1-s1-platzrunde:3').mistakes).not.toHaveProperty(
      'szenario:g1-s1-platzrunde:3',
    )
  })

  it('Einträge zu Szenarien oder Lektionen, die es nicht mehr gibt, fallen aus der Anzeige', () => {
    const p = applyScenarioMistakes(
      EMPTY_PROGRESS,
      { lesson: lessonId, scenario: 'gibt-es-nicht', faults: [fault] },
      t1,
    )
    expect(openScenarioMistakes(index, p, allProfiles)).toEqual([])
    const q = applyScenarioMistakes(
      EMPTY_PROGRESS,
      { lesson: 'gibt-es-nicht', scenario: scenarioId, faults: [fault] },
      t1,
    )
    expect(openScenarioMistakes(index, q, allProfiles)).toEqual([])
  })
})

describe('Nacharbeiten zeigt die eigene Eingabe', () => {
  const drillId = [...index.drills.values()].find(
    (d) => !d.sims?.length && !d.aircraft?.length && d.id.startsWith('m1-'),
  )!.id

  it('speichert Eingabe und Musterlösung desselben Durchgangs und zeigt sie an', () => {
    const p = applyMistakes(
      EMPTY_PROGRESS,
      {
        wrong: [
          {
            drillId,
            lesson: 'm1-l1',
            answer: 'viper two one, 124.4',
            solution: 'Viper two one, one two four decimal four',
          },
        ],
      },
      t1,
    )
    expect(p.mistakes[drillId]).toEqual({
      lesson: 'm1-l1',
      at: t1.toISOString(),
      answer: 'viper two one, 124.4',
      solution: 'Viper two one, one two four decimal four',
    })
    expect(openMistakes(index, p, allProfiles)[0]).toMatchObject({
      drillId,
      answer: 'viper two one, 124.4',
      solution: 'Viper two one, one two four decimal four',
    })
    // Geschwiegen: leere Eingabe bleibt erhalten; sehr lange Eingaben werden gekürzt
    const silent = applyMistakes(EMPTY_PROGRESS, { wrong: [{ drillId, answer: '' }] }, t1)
    expect(openMistakes(index, silent, allProfiles)[0].answer).toBe('')
    const long = applyMistakes(
      EMPTY_PROGRESS,
      { wrong: [{ drillId, answer: 'x'.repeat(1000) }] },
      t1,
    )
    expect(long.mistakes[drillId].answer).toHaveLength(MISTAKE_TEXT_MAX)
  })

  it('ältere und beschädigte Stände brechen nichts: ohne Eingabe keine Anzeige, Fremdes wird ignoriert', () => {
    const old = {
      ...EMPTY_PROGRESS,
      mistakes: { [drillId]: { lesson: 'm1-l1', at: t1.toISOString() } },
    }
    expect(openMistakes(index, old, allProfiles)[0]).toEqual({
      drillId,
      lessonId: 'm1-l1',
      at: t1.toISOString(),
    })
    const odd = {
      ...EMPTY_PROGRESS,
      mistakes: { [drillId]: { at: t1.toISOString(), answer: 42, solution: ['x'] } },
    } as unknown as ProgressState
    expect(openMistakes(index, odd, allProfiles)[0]).not.toHaveProperty('answer')
    // Gespeichert und wieder geladen: die neuen Felder bleiben erhalten, ohne als Reparatur zu gelten
    const stored = {
      ...STORE_DEFAULTS,
      progress: applyMistakes(
        EMPTY_PROGRESS,
        { wrong: [{ drillId, answer: 'abc', solution: 'def' }] },
        t1,
      ),
    }
    const { state, repaired } = sanitizePersisted(
      JSON.parse(JSON.stringify(stored)),
      STORE_DEFAULTS,
    )
    expect(state.progress.mistakes[drillId]).toMatchObject({ answer: 'abc', solution: 'def' })
    expect(repaired).toEqual([])
  })

  it('der Lektionsstand im History-Eintrag trägt Eingaben, Szenarien und den Rang-Hinweis', () => {
    const s = summarizeScenario(
      fixture,
      0.9,
      run('Andersen Traffic, Viper two one, final, touch and go, Andersen').detail,
      LESSON_CHECKRIDE_RULE,
    )
    const saved = readSavedRun({
      lessonRun: {
        seed: 'AB12',
        step: 3,
        results: {},
        inputs: { [inputKey(2)]: 'abc', [inputKey(4, 1)]: 'def', kaputt: 'x', 5: 7 },
        scenarios: { 3: s, 4: { title: 'ohne ID' } },
        outcome: { score: 0.9, xp: 10, rankNews: true },
      },
    })
    expect(saved?.inputs).toEqual({ '2': 'abc', '4/1': 'def' })
    expect(saved?.scenarios).toEqual({ 3: s })
    expect(saved?.outcome).toEqual({ score: 0.9, xp: 10, rankNews: true })
  })
})

// ---------------------------------------------------------------------------
// Zählung, Serien und Punkte
// ---------------------------------------------------------------------------

describe('Zählung und Punkte im Debriefing', () => {
  const spec = { goal: 3, max: 5 }

  it('eine geschaffte Serie zählt voll – auch nach einem Fehler am Anfang', () => {
    expect(seriesResult(spec, [false, true, true, true])).toBe(1)
    expect(seriesResult(spec, [true, true, true])).toBe(1)
    // nicht geschafft: Anteil der richtigen Runden
    expect(seriesResult(spec, [false, true, false, true, false])).toBeCloseTo(0.4)
  })

  it('Übungen vollständig richtig, Szenarien nicht als Übung gezählt; Teilpunkte werden benannt', () => {
    const steps: PlayStep[] = [
      { kind: 'drill', drillId: 'a' },
      { kind: 'drill', drillId: 'b', series: spec },
      { kind: 'drill', drillId: 'c', series: spec },
      { kind: 'scenario', scenarioId: 's' },
      { kind: 'practice', mode: 'recap', drillIds: ['a'] },
    ]
    const results = { 0: 1, 1: seriesResult(spec, [false, true, true, true]), 2: 0.4, 3: 0.98 }
    expect(drillCount(steps, [0, 1, 2, 3], results)).toEqual({ right: 2, total: 3 })
    expect(pointsNote(steps, [0, 1, 2, 3], results)).toBe(
      'Die Prozentzahl sind Punkte: Szenarien und nicht geschaffte Serien zählen anteilig, alles andere ganz oder gar nicht.',
    )
    expect(pointsNote(steps, [0, 3], results)).toContain('Szenarien zählen anteilig')
    // Alles ganz oder gar nicht: kein Hinweis nötig
    expect(pointsNote(steps, [0, 1], { 0: 1, 1: 0 })).toBeNull()
  })

  it('Checkride-Lektion nur mit Szenario: keine Zeile „0 von 1 Übungen“, gezählt werden die Schritte', () => {
    const steps = stepsOf('g1-checkride')
    const i = steps.findIndex((s) => s.kind === 'scenario')
    expect(drillCount(steps, [i], { [i]: 0.98 })).toEqual({ right: 0, total: 0 })
  })

  it('geschaffte Serie fällt aus Nacharbeiten, nicht geschaffte kommt mit Eingabe des ersten falschen Durchgangs darauf', () => {
    const ids = [...index.drills.values()]
      .filter((d) => !d.sims?.length && !d.aircraft?.length)
      .map((d) => d.id)
    const [single, reached, missed] = ids
    const steps: PlayStep[] = [
      { kind: 'drill', drillId: single },
      { kind: 'drill', drillId: reached, series: spec },
      { kind: 'drill', drillId: missed, series: spec },
    ]
    const rounds = { 1: [false, true, true, true], 2: [true, false, true, false, false] }
    const results = { 0: 0, 1: seriesResult(spec, rounds[1]), 2: seriesResult(spec, rounds[2]) }
    // Alle drei standen schon auf der Liste
    const before = applyMistakes(
      EMPTY_PROGRESS,
      { wrong: [{ drillId: single }, { drillId: reached }, { drillId: missed }] },
      t1,
    )
    const update = lessonMistakeUpdate({
      lessonId: 'm1-l1',
      steps,
      counted: [0, 1, 2],
      results,
      rounds,
      inputs: { [inputKey(0)]: 'eins', [inputKey(2, 0)]: 'richtig', [inputKey(2, 1)]: 'falsch' },
      // Serie mit dem ersten Durchgang: bei „missed“ richtig, bei „reached“ falsch
      answeredRight: [missed],
      solutionAt: (i, round) => `Lösung ${i}/${round}`,
    })
    expect(update.wrong).toEqual([
      { drillId: single, lesson: 'm1-l1', answer: 'eins', solution: 'Lösung 0/0' },
      { drillId: missed, lesson: 'm1-l1', answer: 'falsch', solution: 'Lösung 2/1' },
    ])
    const after = applyMistakes(before, update, t2)
    expect(Object.keys(after.mistakes).sort()).toEqual([single, missed].sort())
    expect(after.mistakes[missed]).toMatchObject({ answer: 'falsch', solution: 'Lösung 2/1' })
  })

  it('eigene Eingabe als Text: getippt wie gemeldet, Bausteine mit Komma, anderes zählt nicht', () => {
    expect(inputText('viper two one')).toBe('viper two one')
    expect(inputText('')).toBe('')
    expect(inputText(['Andersen Traffic', 'Viper two one'])).toBe('Andersen Traffic, Viper two one')
    expect(inputText(undefined)).toBeUndefined()
    expect(inputText([1, 2])).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// Rang-Hinweis im Debriefing
// ---------------------------------------------------------------------------

describe('Rang-Hinweis nur bei Änderung', () => {
  const wingman = index.curriculum.ranks.find((r) => r.id === 'wingman')!
  const at = (xp: number, extra: Partial<ProgressState> = {}): ProgressState => ({
    ...EMPTY_PROGRESS,
    xp,
    ...extra,
  })

  it('neu, sobald die XP für den Rang reichen', () => {
    expect(rankNotice(index, at(wingman.xp - 10))).toBeNull()
    expect(rankNotice(index, at(wingman.xp))).toMatchObject({
      kind: 'missing',
      rank: { id: 'wingman' },
    })
    expect(rankNoticeChanged(index, at(wingman.xp - 10), at(wingman.xp + 20))).toBe(true)
  })

  it('unverändert bei weiteren XP: kein Hinweis im Debriefing', () => {
    expect(rankNoticeChanged(index, at(wingman.xp + 10), at(wingman.xp + 60))).toBe(false)
    expect(rankNoticeChanged(index, at(10), at(60))).toBe(false)
  })

  it('geändert, wenn der Checkride offen wird oder sich die fehlenden Voraussetzungen ändern', () => {
    const ready = withLessons(at(wingman.xp + 60), 'g4')
    expect(rankNotice(index, ready)).toMatchObject({ kind: 'ready' })
    expect(rankNoticeChanged(index, at(wingman.xp + 10), ready)).toBe(true)
    expect(rankNoticeChanged(index, ready, { ...ready, xp: ready.xp + 50 })).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// XP-Deckel für Einstufungen und Modulprüfungen
// ---------------------------------------------------------------------------

describe('XP-Deckel für Einstufungen und Modulprüfungen', () => {
  const wingman = index.curriculum.ranks.find((r) => r.id === 'wingman')!
  const elementLead = index.curriculum.ranks.find((r) => r.id === 'element-lead')!

  it('eine Einstufung bringt höchstens den Deckel – nicht mehr die XP für Wingman', () => {
    const cap = testXpCap(index, EMPTY_PROGRESS)!
    expect(cap).toEqual({ xp: Math.floor(wingman.xp * TEST_XP_SHARE), rank: wingman })
    const r = applyPlacementResult(index, EMPTY_PROGRESS, 'g1', 1, t1)
    expect(placementXp(index, 'g1')).toBeGreaterThan(cap.xp)
    expect(r).toMatchObject({ passed: true, xpGained: cap.xp, capped: true })
    expect(r.progress.xp).toBe(cap.xp)
    expect(r.progress.testXp).toBe(cap.xp)
    expect(rankFor(index, r.progress).checkrideDue).toBe(false)
    expect(rankNotice(index, r.progress)).toBeNull()
    // Bestanden bleibt bestanden: Das Modul gilt als erledigt
    expect(isModuleDone(index, index.modules.get('g1')!, r.progress)).toBe(true)
  })

  it('mit Einstufungen und Prüfungen allein reichen die XP für keinen Rang mit Checkride', () => {
    let p = EMPTY_PROGRESS
    for (const m of placeableModules(index))
      p = applyPlacementResult(index, p, m.id, 1, t1).progress
    for (const m of index.curriculum.modules.filter((x) => x.exam))
      p = applyExamResult(index, p, m.id, 1, t1).progress
    expect(p.xp).toBeLessThan(wingman.xp)
    expect(p.xp).toBe(testXpEarned(index, p))
    expect(rankNotice(index, p)).toBeNull()
    expect(placeableModules(index).every((m) => isModuleDone(index, m, p))).toBe(true)
  })

  it('ist der Deckel erreicht, gibt es keine XP mehr – Lektions-XP zählen nicht dagegen', () => {
    const first = applyPlacementResult(index, { ...EMPTY_PROGRESS, xp: 150 }, 'g1', 1, t1)
    expect(first.xpGained).toBe(testXpCap(index, EMPTY_PROGRESS)!.xp)
    const second = applyExamResult(index, first.progress, 'g2', 1, t1)
    expect(second).toMatchObject({ passed: true, xpGained: 0, capped: true })
    expect(second.progress.xp).toBe(first.progress.xp)
  })

  it('nach dem Rang steigt der Deckel mit dem nächsten Rang mit Checkride', () => {
    let p = applyPlacementResult(index, EMPTY_PROGRESS, 'g1', 1, t1).progress
    p = applyCheckrideResult({ ...p, xp: wingman.xp + 100 }, 'wingman', 0.9, true, t1)
    expect(rankFor(index, p).current.id).toBe('wingman')
    expect(testXpCap(index, p)).toEqual({
      xp: Math.floor(elementLead.xp * TEST_XP_SHARE),
      rank: elementLead,
    })
    const r = applyPlacementResult(index, p, 'g4', 1, t2)
    expect(r.xpGained).toBe(
      Math.min(
        placementXp(index, 'g4'),
        Math.floor(elementLead.xp * TEST_XP_SHARE) - testXpEarned(index, p),
      ),
    )
  })

  it('ältere Stände ohne Zähler: geschätzt aus den bestandenen Tests', () => {
    const old: ProgressState = {
      ...EMPTY_PROGRESS,
      xp: 528,
      placements: { g1: { at: t1.toISOString(), score: 1, passed: true } },
    }
    expect(testXpEarned(index, old)).toBe(placementXp(index, 'g1'))
    expect(applyExamResult(index, old, 'g2', 1, t2)).toMatchObject({
      passed: true,
      xpGained: 0,
      capped: true,
    })
    // Ein kaputter Zähler gilt nicht
    expect(testXpEarned(index, { ...old, testXp: Number.NaN })).toBe(placementXp(index, 'g1'))
  })
})
