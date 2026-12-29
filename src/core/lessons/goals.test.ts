/**
 * Lernziele: Format im Frontmatter, Prüfung der Zuordnungen, Abhaken im Debriefing und die Ziele aller Lektionen.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contentResult } from '../../content'
import type { PlayStep } from '../content/compact'
import type { LessonStep } from '../content/index'
import { lessonMetaSchema } from '../content/schema'
import { evaluateGoals, GOAL_REACHED, goalProblems, goalsIntroStep, lessonStepIds } from './goals'

const index = contentResult.index!

const meta = {
  id: 'x-l1',
  module: 'g1',
  order: 1,
  title: 'T',
  summary: 'S',
  minutes: 5,
  xp: 10,
}

describe('Schema: goals im Frontmatter', () => {
  it('nimmt Text allein und Text mit Zuordnung an und vereinheitlicht beides', () => {
    const m = lessonMetaSchema.parse({
      ...meta,
      goals: ['Du kannst A.', { text: 'Du kannst B.', steps: ['a-b'] }],
    })
    expect(m.goals).toEqual([{ text: 'Du kannst A.' }, { text: 'Du kannst B.', steps: ['a-b'] }])
  })

  it('ist optional', () => {
    expect(lessonMetaSchema.parse(meta).goals).toBeUndefined()
  })

  it('verlangt zwei bis drei Ziele', () => {
    expect(lessonMetaSchema.safeParse({ ...meta, goals: ['Du kannst A.'] }).success).toBe(false)
    expect(lessonMetaSchema.safeParse({ ...meta, goals: ['A', 'B', 'C', 'D'] }).success).toBe(false)
    expect(lessonMetaSchema.safeParse({ ...meta, goals: ['A', 'B', 'C'] }).success).toBe(true)
  })

  it('lehnt leeren Text, leere oder ungültige Zuordnungen und fremde Felder ab', () => {
    const bad = (g: unknown) =>
      lessonMetaSchema.safeParse({ ...meta, goals: ['Du kannst A.', g] }).success
    expect(bad('  ')).toBe(false)
    expect(bad({ text: 'Du kannst B.', steps: [] })).toBe(false)
    expect(bad({ text: 'Du kannst B.', steps: ['Groß Klein'] })).toBe(false)
    expect(bad({ text: 'Du kannst B.', drills: ['a'] })).toBe(false)
    expect(bad({ steps: ['a'] })).toBe(false)
  })
})

const lessonSteps: LessonStep[] = [
  { kind: 'read', markdown: '## A' },
  { kind: 'drill', drillId: 'd-a' },
  { kind: 'drill', drillId: 'd-b' },
  { kind: 'scenario', scenarioId: 's-1', pick: ['s-1', 's-2'] },
]

describe('goalProblems', () => {
  it('kennt Übungen und alle Szenarien einer Auswahl', () => {
    expect([...lessonStepIds({ steps: lessonSteps })]).toEqual(['d-a', 'd-b', 's-1', 's-2'])
  })

  it('meldet falsche Anzahl und Zuordnungen, die nicht zur Lektion gehören', () => {
    expect(goalProblems({ steps: lessonSteps })).toEqual(['0 Lernziele – erwartet 2 bis 3'])
    expect(
      goalProblems({
        steps: lessonSteps,
        goals: [
          { text: 'A', steps: ['d-a', 's-2'] },
          { text: 'B', steps: ['d-x'] },
        ],
      }),
    ).toEqual(['Lernziel 2: „d-x“ ist keine Übung und kein Szenario dieser Lektion'])
  })
})

describe('evaluateGoals', () => {
  // Gespielt: Aufwärmen, Leseseite, zwei Übungen, das gewürfelte Szenario s-2
  const steps: PlayStep[] = [
    { kind: 'practice', mode: 'warmup', drillIds: ['d-a'] },
    { kind: 'read', markdown: '## A' },
    { kind: 'drill', drillId: 'd-a' },
    { kind: 'drill', drillId: 'd-b' },
    { kind: 'scenario', scenarioId: 's-2' },
  ]
  const counted = [2, 3, 4]
  const lesson = {
    steps: lessonSteps,
    goals: [
      { text: 'Übung a', steps: ['d-a'] },
      { text: 'Übung b', steps: ['d-b'] },
      { text: 'Szenario', steps: ['s-1'] },
    ],
  }

  it('hakt Ziele nach den Ergebnissen der zugeordneten Schritte ab', () => {
    const r = evaluateGoals({ lesson, steps, counted, results: { 2: 1, 3: 0, 4: 0.9 } })
    expect(r.map((x) => x.status)).toEqual(['reached', 'practice', 'reached'])
    expect(r[0].text).toBe('Übung a')
  })

  it('ein Szenario aus derselben Auswahl zählt, auch wenn das Ziel ein anderes nennt', () => {
    expect(evaluateGoals({ lesson, steps, counted, results: { 4: 0.5 } })[2].status).toBe(
      'practice',
    )
  })

  it('mehrere Schritte zählen im Schnitt, ab der Grenze erreicht', () => {
    const both = {
      steps: lessonSteps,
      goals: [{ text: 'a und b', steps: ['d-a', 'd-b'] }, { text: 'x' }],
    }
    expect(evaluateGoals({ lesson: both, steps, counted, results: { 2: 1, 3: 0 } })[0].status).toBe(
      'practice',
    )
    expect(
      evaluateGoals({ lesson: both, steps, counted, results: { 2: 1, 3: GOAL_REACHED * 2 - 1 } })[0]
        .status,
    ).toBe('reached')
  })

  it('ein durchgefallener Checkride lässt das Ziel offen, auch mit guter Punktzahl', () => {
    const r = evaluateGoals({
      lesson,
      steps,
      counted,
      results: { 2: 1, 3: 1, 4: 0.9 },
      failedRide: (i) => i === 4,
    })
    expect(r.map((x) => x.status)).toEqual(['reached', 'reached', 'practice'])
  })

  it('ohne Zuordnung entscheidet das Ergebnis der Lektion', () => {
    const plain = { steps: lessonSteps, goals: [{ text: 'A' }, { text: 'B' }] }
    expect(
      evaluateGoals({ lesson: plain, steps, counted, results: { 2: 1, 3: 1, 4: 0.5 } }).map(
        (x) => x.status,
      ),
    ).toEqual(['reached', 'reached'])
    expect(
      evaluateGoals({ lesson: plain, steps, counted, results: { 2: 1, 3: 0, 4: 0.5 } })[0].status,
    ).toBe('practice')
    expect(
      evaluateGoals({
        lesson: plain,
        steps,
        counted,
        results: { 2: 1, 3: 1, 4: 1 },
        failedRide: () => true,
      })[0].status,
    ).toBe('practice')
  })

  it('nicht gespielte Schritte (Einstieg mitten in der Lektion, Aufwärmen) zählen nicht: das Ziel bleibt offen', () => {
    const r = evaluateGoals({ lesson, steps, counted: [3, 4], results: { 0: 1, 2: 1, 3: 1, 4: 1 } })
    expect(r[0].status).toBe('open')
  })
})

describe('goalsIntroStep', () => {
  it('die Lernziele stehen auf der ersten Seite der Lektion, nach dem Aufwärmen', () => {
    expect(
      goalsIntroStep([
        { kind: 'practice', mode: 'warmup', drillIds: ['d'] },
        { kind: 'read', markdown: '' },
      ]),
    ).toBe(1)
    expect(goalsIntroStep([{ kind: 'drill', drillId: 'd' }])).toBe(0)
    expect(goalsIntroStep([])).toBe(0)
  })
})

describe('Lernziele aller Lektionen', () => {
  const lessons = [...index.lessons.values()]

  it('jede Lektion hat zwei bis drei Ziele, und jede Zuordnung zeigt auf eine Übung oder ein Szenario der Lektion', () => {
    expect(lessons.length).toBeGreaterThan(90)
    const problems = lessons.flatMap((l) => goalProblems(l).map((p) => `${l.id}: ${p}`))
    expect(problems).toEqual([])
  })

  it('Ziele sind kurz und aus Sicht des Lernenden formuliert, Funkwörter in deutschen Anführungszeichen', () => {
    const bad = lessons.flatMap((l) =>
      (l.goals ?? [])
        .filter(
          (g) =>
            !/^Du /.test(g.text) ||
            g.text.length > 120 ||
            /["“]/.test(g.text.replace(/„[^“]*“/g, '')),
        )
        .map((g) => `${l.id}: ${g.text}`),
    )
    expect(bad).toEqual([])
  })

  it('jede Lektion mit Übungen ordnet mindestens ein Ziel konkreten Schritten zu', () => {
    const without = lessons
      .filter((l) => lessonStepIds(l).size > 0 && !(l.goals ?? []).some((g) => g.steps?.length))
      .map((l) => l.id)
    expect(without).toEqual([])
  })
})

describe('Lektionsspieler', () => {
  it('zeigt die Ziele am Anfang und hakt sie im Debriefing ab', () => {
    const code = readFileSync(
      new URL('../../features/lesson/LessonPlayer.tsx', import.meta.url),
      'utf8',
    ).replace(/\s+/g, ' ')
    expect(code).toContain('<LessonGoalsIntro goals={lesson.goals} />')
    expect(code).toContain('<LessonGoalsDebrief results={goals} />')
    expect(code).toContain('evaluateGoals({ lesson, steps, counted, results,')
  })
})
