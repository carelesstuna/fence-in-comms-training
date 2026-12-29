/**
 * Tests für „Zum Nacharbeiten“: Eintragen, Austragen bei richtiger Antwort, Liste zum Anzeigen und der Sprung zur
 * Erklärung in der Lektion.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { compactSteps, type PlayStep } from './content/compact'
import type { LessonStep } from './content/index'
import { drillLessonId, EMPTY_PROGRESS, type ProgressState } from './progress/progress'
import {
  applyMistakes,
  applyTestMistakes,
  explanationStep,
  openMistakes,
  removeMistake,
  skipsLessonSteps,
  targetStep,
} from './progress/mistakes'
import {
  exitPath,
  explainUrl,
  MISTAKES_PATH,
  practiceMistakesUrl,
} from '../features/mistakes/links'
import { readSavedRun } from '../features/lesson/savedRun'

const index = contentResult.index!
const allProfiles = { sims: [], aircraft: [] }
const t1 = new Date('2026-11-20T10:00:00.000Z')
const t2 = new Date('2026-11-21T10:00:00.000Z')

/** Übungen aus Lektionen (erstes Vorkommen), für Tests mit echten IDs. */
const lessonDrills = [...index.lessons.values()].flatMap((l) =>
  [...new Set(l.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : [])))].map((drillId) => ({
    lessonId: l.id,
    drillId,
  })),
)
const [a, b, c] = lessonDrills.filter(
  (x) =>
    !index.drills.get(x.drillId)?.sims?.length && !index.drills.get(x.drillId)?.aircraft?.length,
)

describe('Eintragen und Austragen', () => {
  it('trägt falsche Übungen mit Lektion und Datum ein', () => {
    const p = applyMistakes(
      EMPTY_PROGRESS,
      { wrong: [{ drillId: 'x', lesson: 'm1-l1' }, { drillId: 'y' }] },
      t1,
    )
    expect(p.mistakes).toEqual({
      x: { lesson: 'm1-l1', at: t1.toISOString() },
      y: { at: t1.toISOString() },
    })
    // Wieder falsch: bleibt, mit neuem Datum und der Lektion des neuen Fehlers
    const again = applyMistakes(p, { wrong: [{ drillId: 'x', lesson: 'g1-runde' }] }, t2)
    expect(again.mistakes.x).toEqual({ lesson: 'g1-runde', at: t2.toISOString() })
    expect(again.mistakes.y).toEqual(p.mistakes.y)
  })

  it('richtig beantwortet: fällt von der Liste', () => {
    const p = applyMistakes(EMPTY_PROGRESS, { wrong: [{ drillId: 'x' }, { drillId: 'y' }] }, t1)
    const q = applyMistakes(p, { correct: ['x', 'z'] }, t2)
    expect(Object.keys(q.mistakes)).toEqual(['y'])
    // Der alte Stand bleibt unverändert (rein)
    expect(Object.keys(p.mistakes)).toEqual(['x', 'y'])
  })

  it('im selben Durchgang falsch und richtig: bleibt auf der Liste', () => {
    const p = applyMistakes(EMPTY_PROGRESS, { wrong: [{ drillId: 'x' }] }, t1)
    const q = applyMistakes(p, { correct: ['x'], wrong: [{ drillId: 'x', lesson: 'm1-l1' }] }, t2)
    expect(q.mistakes.x).toEqual({ lesson: 'm1-l1', at: t2.toISOString() })
  })

  it('von Hand entfernen: nur dieser Eintrag, Karten und alter Stand bleiben', () => {
    const p = {
      ...applyMistakes(EMPTY_PROGRESS, { wrong: [{ drillId: 'x' }, { drillId: 'y' }] }, t1),
      reviews: {
        x: {
          due: t2.toISOString(),
          stability: 1,
          difficulty: 5,
          elapsed_days: 0,
          scheduled_days: 1,
          learning_steps: 0,
          reps: 1,
          lapses: 1,
          state: 1,
        },
      },
    }
    const q = removeMistake(p, 'x')
    expect(Object.keys(q.mistakes)).toEqual(['y'])
    expect(q.reviews).toBe(p.reviews)
    expect(Object.keys(p.mistakes)).toEqual(['x', 'y'])
    // Unbekannt, geerbt oder ein älterer Stand ohne das Feld: unverändert
    expect(removeMistake(q, 'x')).toBe(q)
    expect(removeMistake(q, 'toString')).toBe(q)
    const old = { ...EMPTY_PROGRESS } as Partial<ProgressState>
    delete old.mistakes
    expect(removeMistake(old as ProgressState, 'x')).toBe(old)
    // Ein neuer Fehler bringt die Übung wieder auf die Liste
    expect(Object.keys(applyMistakes(q, { wrong: [{ drillId: 'x' }] }, t2).mistakes)).toEqual([
      'y',
      'x',
    ])
  })

  it('ändert sich nichts, kommt derselbe Stand zurück', () => {
    expect(applyMistakes(EMPTY_PROGRESS, { correct: ['x'] }, t1)).toBe(EMPTY_PROGRESS)
    expect(applyMistakes(EMPTY_PROGRESS, {}, t1)).toBe(EMPTY_PROGRESS)
  })

  it('ältere Stände ohne das Feld und Schlüssel wie __proto__ und toString', () => {
    const old = { ...EMPTY_PROGRESS } as Partial<ProgressState>
    delete old.mistakes
    const p = applyMistakes(
      old as ProgressState,
      { correct: ['toString'], wrong: [{ drillId: '__proto__' }, { drillId: 'x' }] },
      t1,
    )
    expect(Object.keys(p.mistakes)).toEqual(['x'])
    expect(Object.getPrototypeOf(p.mistakes)).toBe(Object.prototype)
  })
})

describe('Einstufung und Modulprüfung', () => {
  const answers = [
    { drillId: a.drillId, correct: false },
    { drillId: b.drillId, correct: true },
  ]
  const before = applyMistakes(EMPTY_PROGRESS, { wrong: [{ drillId: b.drillId }] }, t1)
  const moduleId = index.lessons.get(a.lessonId)!.module

  it('bestanden: falsche Antworten kommen mit ihrer Lektion auf die Liste, richtige fallen herunter', () => {
    const p = applyTestMistakes(index, before, moduleId, answers, true, t2)
    expect(p.mistakes).toEqual({
      [a.drillId]: { lesson: drillLessonId(index, a.drillId, moduleId), at: t2.toISOString() },
    })
    expect(p.mistakes[a.drillId].lesson).toBe(a.lessonId)
  })

  it('nicht bestanden: nur austragen, nichts Neues', () => {
    const p = applyTestMistakes(index, before, moduleId, answers, false, t2)
    expect(p.mistakes).toEqual({})
  })
})

describe('Liste zum Anzeigen', () => {
  it('neueste zuerst, mit Lektion (gespeichert oder nach der Übung gesucht)', () => {
    let p = applyMistakes(
      EMPTY_PROGRESS,
      { wrong: [{ drillId: a.drillId, lesson: a.lessonId }] },
      t1,
    )
    p = applyMistakes(p, { wrong: [{ drillId: b.drillId }] }, t2)
    // Eine unbekannte gespeicherte Lektion (z. B. umbenannt) wird wie eine fehlende behandelt
    p = applyMistakes(
      p,
      { wrong: [{ drillId: c.drillId, lesson: 'gibt-es-nicht' }] },
      new Date('2026-11-19T10:00:00.000Z'),
    )
    expect(openMistakes(index, p, allProfiles)).toEqual([
      { drillId: b.drillId, lessonId: drillLessonId(index, b.drillId), at: t2.toISOString() },
      { drillId: a.drillId, lessonId: a.lessonId, at: t1.toISOString() },
      {
        drillId: c.drillId,
        lessonId: drillLessonId(index, c.drillId),
        at: '2026-11-19T10:00:00.000Z',
      },
    ])
  })

  it('Übungen, die es nicht mehr gibt, fallen aus der Anzeige (bleiben aber gespeichert)', () => {
    const p = applyMistakes(
      EMPTY_PROGRESS,
      { wrong: [{ drillId: 'gibt-es-nicht' }, { drillId: a.drillId }] },
      t1,
    )
    expect(openMistakes(index, p, allProfiles).map((m) => m.drillId)).toEqual([a.drillId])
    expect(Object.keys(p.mistakes)).toContain('gibt-es-nicht')
  })

  it('Übungen, die nicht zum Profil passen, fallen aus der Anzeige', () => {
    const only = [...index.drills.values()].find((d) => d.sims?.length && !d.sims.includes('il2'))
    expect(only).toBeDefined()
    const p = applyMistakes(
      EMPTY_PROGRESS,
      { wrong: [{ drillId: only!.id }, { drillId: a.drillId }] },
      t1,
    )
    expect(openMistakes(index, p, { sims: ['il2'], aircraft: [] }).map((m) => m.drillId)).toEqual([
      a.drillId,
    ])
    expect(openMistakes(index, p, allProfiles)).toHaveLength(2)
  })
})

describe('Sprung zur Erklärung', () => {
  const read = (markdown: string): LessonStep => ({ kind: 'read', markdown })
  const drill = (drillId: string): LessonStep => ({ kind: 'drill', drillId })
  const steps: PlayStep[] = [
    { kind: 'practice', mode: 'warmup', drillIds: ['c', 'z'] },
    read('Einleitung'),
    drill('a'),
    read('Teil 1'),
    read('Teil 2'),
    { kind: 'hangar', cardId: 'karte' },
    drill('b'),
    drill('c'),
    { kind: 'scenario', scenarioId: 's' },
    drill('d'),
  ]

  it('springt zur nächsten Leseseite vor dem ersten Vorkommen – über Hangar-Karten hinweg', () => {
    expect(explanationStep(steps, { kind: 'drill', id: 'a' })).toBe(1)
    // Die Hangar-Karte ist Zusatzwissen: Ziel ist der Lektionstext davor
    expect(explanationStep(steps, { kind: 'drill', id: 'b' })).toBe(4)
    // Dazwischen nur Übungen: zurück bis zur Erklärung; das Aufwärmen zählt nicht als Vorkommen
    expect(explanationStep(steps, { kind: 'drill', id: 'c' })).toBe(4)
    expect(targetStep(steps, { kind: 'drill', id: 'c' })).toBe(7)
    expect(explanationStep(steps, { kind: 'drill', id: 'd' })).toBe(4)
    expect(explanationStep(steps, { kind: 'scenario', id: 's' })).toBe(4)
    // Ohne Leseseite davor: die nächste Hangar-Karte
    expect(
      explanationStep([drill('x'), { kind: 'hangar', cardId: 'k' }, drill('a')], {
        kind: 'drill',
        id: 'a',
      }),
    ).toBe(1)
  })

  it('kommt die Übung nicht (mehr) vor: null; ohne Erklärung davor: der Anfang', () => {
    expect(explanationStep(steps, { kind: 'drill', id: 'z' })).toBeNull()
    expect(explanationStep(steps, { kind: 'scenario', id: 'a' })).toBeNull()
    expect(explanationStep([drill('a'), read('x'), drill('b')], { kind: 'drill', id: 'a' })).toBe(0)
    expect(explanationStep([drill('x'), drill('a')], { kind: 'drill', id: 'a' })).toBe(0)
  })

  it('Kompaktmodus: der Schritt mit der eingeklappten Theorie – auch die Übung selbst', () => {
    const compact = compactSteps(steps.filter((s) => s.kind !== 'practice') as LessonStep[])
    const at = (id: string) => compact.findIndex((s) => s.kind === 'drill' && s.drillId === id)
    expect(explanationStep(compact, { kind: 'drill', id: 'a' })).toBe(at('a'))
    expect(explanationStep(compact, { kind: 'drill', id: 'b' })).toBe(at('b'))
    expect(explanationStep(compact, { kind: 'drill', id: 'd' })).toBe(at('b'))
  })

  it('Teil-Durchlauf nur, wenn vor dem Einstieg eine Seite der Lektion liegt – nicht nur das Aufwärmen', () => {
    // Erklärung auf der ersten Seite der Lektion, davor nur das Aufwärmen: alles gespielt, zählt voll
    const start = explanationStep(steps, { kind: 'drill', id: 'a' })!
    expect(start).toBe(1)
    expect(skipsLessonSteps(steps, start)).toBe(false)
    expect(skipsLessonSteps(steps, 0)).toBe(false)
    expect(skipsLessonSteps(steps, explanationStep(steps, { kind: 'drill', id: 'b' })!)).toBe(true)
    expect(skipsLessonSteps([read('x'), drill('a')], 1)).toBe(true)
    // Im echten Lehrplan, mit Aufwärmseite: Erklärung zur ersten Übung, wenn nur Lektionstext davor steht
    let checked = 0
    for (const l of index.lessons.values()) {
      const first = l.steps.findIndex((s) => s.kind === 'drill')
      if (first < 0 || l.steps.slice(0, first).some((s) => s.kind !== 'read')) continue
      if (l.steps.slice(0, first).filter((s) => s.kind === 'read').length !== 1) continue
      const played: PlayStep[] = [
        { kind: 'practice', mode: 'warmup', drillIds: ['w1', 'w2'] },
        ...l.steps,
      ]
      const target = { kind: 'drill' as const, id: (l.steps[first] as { drillId: string }).drillId }
      expect(explanationStep(played, target), l.id).toBe(1)
      expect(skipsLessonSteps(played, 1), l.id).toBe(false)
      checked++
    }
    expect(checked).toBeGreaterThan(5)
  })

  it('in allen Lektionen: Ziel ist der Lektionstext vor der Übung, dazwischen kein weiterer', () => {
    let checked = 0
    for (const l of index.lessons.values()) {
      for (const s of l.steps) {
        if (s.kind !== 'drill') continue
        const k = targetStep(l.steps, { kind: 'drill', id: s.drillId })!
        const j = explanationStep(l.steps, { kind: 'drill', id: s.drillId })!
        expect(j, `${l.id} ${s.drillId}`).toBeLessThanOrEqual(k)
        const before = l.steps.slice(0, k)
        const hasRead = before.some((x) => x.kind === 'read')
        const want = hasRead ? 'read' : before.some((x) => x.kind === 'hangar') ? 'hangar' : null
        expect(want ? l.steps[j].kind : j, `${l.id} ${s.drillId}`).toBe(want ?? 0)
        expect(
          l.steps.slice(j + 1, k).some((x) => x.kind === 'read'),
          `${l.id} ${s.drillId}`,
        ).toBe(false)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(50)
  })
})

describe('Adressen', () => {
  it('üben: alle offenen oder genannte Übungen, ohne doppelte', () => {
    expect(practiceMistakesUrl()).toBe('/nacharbeiten/ueben')
    expect(practiceMistakesUrl([])).toBe('/nacharbeiten/ueben')
    const url = practiceMistakesUrl(['a-b', 'x&y', 'a-b'])
    expect(new URLSearchParams(url.split('?')[1]).getAll('uebung')).toEqual(['a-b', 'x&y'])
  })

  it('Erklärung: Lektion mit Übung bzw. Szenario', () => {
    expect(explainUrl('m1-l1', { kind: 'drill', id: 'm1-l1-x' })).toBe(
      '/lesson/m1-l1?uebung=m1-l1-x',
    )
    expect(explainUrl('g1-checkride', { kind: 'scenario', id: 'sc 1' })).toBe(
      '/lesson/g1-checkride?szenario=sc+1',
    )
    // Mit neuem Lauf: frisch aufbauen, auch unter derselben Adresse
    expect(explainUrl('m1-l1', { kind: 'drill', id: 'x' }, '42')).toBe(
      '/lesson/m1-l1?uebung=x&lauf=42',
    )
    // Mit Herkunft für „Abbrechen“
    expect(explainUrl('m1-l1', { kind: 'drill', id: 'x' }, undefined, 'nacharbeiten')).toBe(
      '/lesson/m1-l1?uebung=x&von=nacharbeiten',
    )
    expect(explainUrl('m1-l1', { kind: 'drill', id: 'x' }, '42', 'debriefing')).toBe(
      '/lesson/m1-l1?uebung=x&lauf=42&von=debriefing',
    )
  })

  it('„Abbrechen“ führt dorthin zurück, woher die Lektion geöffnet wurde', () => {
    const from = (url: string) => new URLSearchParams(url.split('?')[1]).get('von')
    expect(
      exitPath(from(explainUrl('m1-l1', { kind: 'drill', id: 'x' }, undefined, 'nacharbeiten'))),
    ).toBe(MISTAKES_PATH)
    // Aus dem Debriefing (und ohne Angabe): zum Ausbildungsweg
    expect(
      exitPath(from(explainUrl('m1-l1', { kind: 'drill', id: 'x' }, '42', 'debriefing'))),
    ).toBe('/')
    expect(exitPath(from(explainUrl('m1-l1', { kind: 'drill', id: 'x' })))).toBe('/')
    expect(exitPath('irgendwas')).toBe('/')
  })
})

describe('Einstieg mitten in der Lektion im History-Eintrag', () => {
  it('liest den ersten gespielten Schritt nur als positive ganze Zahl', () => {
    const run = (start: unknown) =>
      readSavedRun({ lessonRun: { seed: 'a', step: 4, results: {}, start } })
    expect(run(3)?.start).toBe(3)
    for (const bad of [0, -1, 1.5, '3', null, undefined])
      expect(run(bad), String(bad)).not.toHaveProperty('start')
  })
})
