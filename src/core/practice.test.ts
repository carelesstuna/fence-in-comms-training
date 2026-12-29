/**
 * Tests für Serien („3 richtig in Folge, höchstens 5“), Aufwärmen und Kurz-Check im Lektionsspieler.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { buildContentIndex, type ContentIndex, type Lesson, type LessonStep } from './content/index'
import type { Drill, Module } from './content/schema'
import { hasJet } from './content/aircraft'
import { compactSteps } from './content/compact'
import { createRng } from './random/rng'
import {
  DEFAULT_SERIES,
  parseSeries,
  rollsNewValues,
  seriesDone,
  seriesFirst,
  seriesReached,
  seriesScore,
  seriesStreak,
  type SeriesSpec,
} from './drills/series'
import {
  isPracticeDrill,
  pickWarmup,
  planRecap,
  practiceMemory,
  practicePagesOn,
  PRACTICE_SPACING_HOURS,
  recapFor,
  recapPosition,
  RECAP_GAP,
  warmupFor,
  WARMUP_SIZE,
  WARMUP_SIZE_MANY,
  withPracticePages,
} from './progress/practice'
import { EMPTY_PROGRESS, type ProgressState } from './progress/progress'
import { isProductionDrill } from './progress/exam'
import { fitsProfile, readSavedRun, runProfileFields } from '../features/lesson/savedRun'
import { miniContentFiles } from './test-fixtures/mini-content'

const index = contentResult.index!
const allProfiles = { sims: [], aircraft: [] }
const SEEDS = Array.from({ length: 40 }, (_, i) => `S${i}`)

// ---------------------------------------------------------------------------
// Serien
// ---------------------------------------------------------------------------

/** Spielt eine Serie mit den Antworten durch, bis sie beendet ist. Ergebnis: die gespielten Antworten. */
function playSeries(spec: SeriesSpec, answers: boolean[]): boolean[] {
  const played: boolean[] = []
  for (const a of answers) {
    if (seriesDone(spec, played)) break
    played.push(a)
  }
  return played
}

describe('Serien', () => {
  it('liest series und series=Ziel/Höchstzahl', () => {
    expect(parseSeries('')).toEqual({ goal: 3, max: 5 })
    expect(parseSeries('true')).toEqual(DEFAULT_SERIES)
    expect(parseSeries('2/4')).toEqual({ goal: 2, max: 4 })
    expect(parseSeries('3/3')).toEqual({ goal: 3, max: 3 })
  })

  it('ungültige Werte ergeben eine Fehlermeldung', () => {
    expect(parseSeries('drei')).toMatch(/series=Ziel\/Höchstzahl/)
    expect(parseSeries('3')).toMatch(/series=Ziel\/Höchstzahl/)
    expect(parseSeries('0/5')).toMatch(/mindestens 1/)
    expect(parseSeries('4/3')).toMatch(/größer als die Höchstzahl/)
    expect(parseSeries('3/20')).toMatch(/höchstens 10/)
  })

  it('3 richtig in Folge: fertig nach 3 Runden, Wertung 100 %', () => {
    const played = playSeries(DEFAULT_SERIES, [true, true, true, true, true])
    expect(played).toEqual([true, true, true])
    expect(seriesReached(DEFAULT_SERIES, played)).toBe(true)
    expect(seriesScore(played)).toBe(1)
    expect(seriesFirst(played)).toBe(true)
  })

  it('nach einem Fehler geht es weiter, bis 3 in Folge sitzen', () => {
    const played = playSeries(DEFAULT_SERIES, [false, true, true, true, true])
    expect(played).toEqual([false, true, true, true])
    expect(seriesReached(DEFAULT_SERIES, played)).toBe(true)
    expect(seriesScore(played)).toBe(0.75)
    // Für die Wiederholungskarte zählt nur der erste Durchgang
    expect(seriesFirst(played)).toBe(false)
  })

  it('ein Fehler mittendrin setzt die Folge zurück', () => {
    expect(seriesStreak([true, true, false])).toBe(0)
    expect(seriesStreak([true, false, true, true])).toBe(2)
    expect(seriesDone(DEFAULT_SERIES, [true, true, false, true])).toBe(false)
  })

  it('höchstens 5 Runden, auch wenn das Ziel nicht erreicht ist', () => {
    const played = playSeries(DEFAULT_SERIES, [true, false, true, false, true, true, true])
    expect(played).toHaveLength(5)
    expect(seriesReached(DEFAULT_SERIES, played)).toBe(false)
    expect(seriesDone(DEFAULT_SERIES, played)).toBe(true)
    expect(seriesScore(played)).toBe(0.6)
    expect(playSeries(DEFAULT_SERIES, Array(9).fill(false))).toHaveLength(5)
    expect(seriesScore([])).toBe(0)
  })

  it('eigenes Ziel und eigene Höchstzahl', () => {
    const spec = { goal: 2, max: 4 }
    expect(playSeries(spec, [false, true, true, true])).toEqual([false, true, true])
    expect(playSeries(spec, [true, false, true, false, true])).toHaveLength(4)
  })

  it('erkennt Übungen, die beim Würfeln neue Werte bekommen', () => {
    const d = (id: string) => index.drills.get(id)!
    expect(rollsNewValues(d('m1-l2-spell'), index.exchanges)).toBe(true) // generated
    expect(rollsNewValues(d('m1-l2-reciprocal'), index.exchanges)).toBe(true) // vars
    expect(rollsNewValues(d('m1-l2-call-traffic-taxi'), index.exchanges)).toBe(true) // Funkspruch mit vars
    expect(rollsNewValues(d('m1-l2-spelling'), index.exchanges)).toBe(false) // feste Auswahl
    expect(rollsNewValues(d('m1-l2-german'), index.exchanges)).toBe(false)
  })

  it('Modul 1 nutzt Serien beim Buchstabieren und bei Zahlen, Frequenzen und Pisten', () => {
    const seriesOf = (lid: string) =>
      index.lessons
        .get(lid)!
        .steps.flatMap((s) => (s.kind === 'drill' && s.series ? [s.drillId] : []))
    expect(seriesOf('m1-l2')).toEqual(expect.arrayContaining(['m1-l2-spell', 'm1-l2-reciprocal']))
    expect(seriesOf('m1-l3')).toEqual(
      expect.arrayContaining(['m1-l3-input-frequency', 'm1-l3-input-altitude']),
    )
    // Eine Serie ist ein Schritt – repeat legt dagegen mehrere an
    expect(
      index.lessons
        .get('m1-l2')!
        .steps.filter((s) => s.kind === 'drill' && s.drillId === 'm1-l2-spell'),
    ).toHaveLength(1)
    // Jede Serie im Inhalt würfelt neu
    for (const l of index.lessons.values()) {
      for (const s of l.steps)
        if (s.kind === 'drill' && s.series)
          expect(
            rollsNewValues(index.drills.get(s.drillId)!, index.exchanges),
            `${l.id}: ${s.drillId}`,
          ).toBe(true)
    }
  })

  it('Validator: series nur bei gewürfelten Übungen, mit gültigen Werten, nicht mit repeat', () => {
    // Kleiner Testinhalt (test-fixtures/mini-content.ts): platz-l1-choice würfelt nichts, die übrigen Übungen
    // würfeln Flugplatz und Wetter
    const files = miniContentFiles()
    const edit = (path: string, from: string, to: string) => {
      expect(files[path]).toContain(from)
      files[path] = files[path].replace(from, to)
    }
    const rollen = 'content/lessons/platz/01-rollen.md'
    const radioCheck = 'content/lessons/basis/02-radio-check.md'
    edit(rollen, '::drill{id=platz-l1-choice}', '::drill{id=platz-l1-choice series}')
    edit(rollen, '::drill{id=platz-l1-anatomy}', '::drill{id=platz-l1-anatomy serie=3/5}')
    edit(rollen, '::drill{id=platz-l1-taxi}', '::drill{id=platz-l1-taxi series=4/3}')
    edit(radioCheck, '::drill{id=basis-l2-call}', '::drill{id=basis-l2-call series=2/4 repeat=2}')
    edit(radioCheck, '::drill{id=basis-l2-build}', '::drill{id=basis-l2-build series=2/4}')
    const r = buildContentIndex(files)
    const msgs = r.errors.map((e) => e.message)
    expect(msgs).toContainEqual(
      expect.stringMatching(
        /platz-l1-choice series\}: Die Übung bekommt beim Würfeln keine neuen Werte/,
      ),
    )
    expect(msgs).toContainEqual(
      expect.stringMatching(/platz-l1-anatomy\}: unbekanntes Attribut "serie"/),
    )
    expect(msgs).toContainEqual(
      expect.stringMatching(/platz-l1-taxi\}: series=4\/3: Das Ziel \(4 in Folge\) ist größer/),
    )
    expect(msgs).toContainEqual(
      expect.stringMatching(/basis-l2-call\}: repeat und series zusammen geht nicht/),
    )
    expect(msgs.some((m) => m.includes('basis-l2-build'))).toBe(false)
    const steps = r.index!.lessons.get('basis-l2')!.steps
    expect(steps).toContainEqual({
      kind: 'drill',
      drillId: 'basis-l2-build',
      series: { goal: 2, max: 4 },
    })
  })
})

// ---------------------------------------------------------------------------
// Aufwärmen und Kurz-Check an einem kleinen Testmodul
// ---------------------------------------------------------------------------

const base = { layer: 'core' as const }
const build = (id: string): Drill =>
  ({ ...base, id, type: 'build', call: 'x', distractors: [] }) as Drill
const choice = (id: string, extra: Partial<Drill> = {}): Drill =>
  ({
    ...base,
    id,
    type: 'choice',
    prompt: 'p',
    options: ['a', 'b'],
    answer: 0,
    shuffle: true,
    ...extra,
  }) as Drill
const heavy = (id: string, type: 'memory' | 'nineline' | 'form'): Drill =>
  ({ ...base, id, type }) as unknown as Drill

const read = (markdown: string): LessonStep => ({ kind: 'read', markdown })
const drill = (drillId: string): LessonStep => ({ kind: 'drill', drillId })
const scenario: LessonStep = { kind: 'scenario', scenarioId: 'sc' }

function lesson(id: string, steps: LessonStep[], extra: Partial<Lesson> = {}): Lesson {
  return {
    id,
    module: 'tm',
    order: 1,
    title: `Lektion ${id}`,
    summary: '',
    minutes: 1,
    xp: 1,
    layer: 'core',
    sources: [],
    steps,
    file: `${id}.md`,
    ...extra,
  }
}

/** Testmodul: Lektionen in Lehrplan-Reihenfolge, dazu die Übungen. */
function fakeIndex(lessons: Lesson[], drills: Drill[]): ContentIndex {
  const module = { id: 'tm', lessons: lessons.map((l) => l.id) } as Module
  return {
    ...index,
    modules: new Map([['tm', module]]),
    lessons: new Map(lessons.map((l) => [l.id, l])),
    drills: new Map(drills.map((d) => [d.id, d])),
  }
}

const nonJet = index.aircraftTypes.find((t) => !hasJet([t.id], index.aircraftTypes))!.id

describe('Aufwärmen', () => {
  const drills = [
    build('a-prod'),
    choice('a-choice'),
    choice('a-exam', { exam: true }),
    heavy('a-memory', 'memory'),
    heavy('a-nine', 'nineline'),
    heavy('a-form', 'form'),
    choice('b-choice1'),
    choice('b-choice2'),
    choice('b-bms', { sims: ['bms'] }),
    build('j-prod'),
    choice('shared'),
    build('c-prod'),
    choice('c-choice'),
  ]
  const lessons = [
    lesson('la', [
      read('A'),
      drill('a-prod'),
      drill('a-choice'),
      drill('a-exam'),
      drill('a-memory'),
      drill('a-nine'),
      drill('a-form'),
    ]),
    lesson('lb', [
      read('B'),
      drill('b-choice1'),
      drill('b-choice2'),
      drill('b-bms'),
      drill('shared'),
    ]),
    lesson('lj', [drill('j-prod')], { requiredFor: 'jets' }),
    lesson('lc', [read('C'), drill('c-prod'), drill('c-choice'), drill('shared')]),
    lesson('lcheck', [read('Check'), scenario, read('## Merke')]),
    lesson('loff', [read('X'), drill('c-prod')], { warmup: false }),
  ]
  const fx = fakeIndex(lessons, drills)
  const L = (id: string) => fx.lessons.get(id)!
  const never = () => false
  const profile = { sims: ['dcs' as const], aircraft: [nonJet] }

  it('nicht bei der ersten Lektion, nicht beim Checkride, nicht mit warmup: false', () => {
    for (const seed of SEEDS) {
      expect(pickWarmup(fx, L('la'), allProfiles, never, createRng(seed))).toEqual([])
      expect(pickWarmup(fx, L('lcheck'), allProfiles, never, createRng(seed))).toEqual([])
      expect(pickWarmup(fx, L('loff'), allProfiles, never, createRng(seed))).toEqual([])
    }
  })

  it('nur aus früheren Lektionen; ohne Prüfungsfragen, schwere Typen, fremde Sims und eigene Übungen', () => {
    const allowed = new Set(['a-prod', 'a-choice', 'b-choice1', 'b-choice2'])
    const seen = new Set<string>()
    for (const seed of SEEDS) {
      // lc: früher sind la, lb und lj; lj nur mit Jet, „shared“ steht auch in lc selbst
      const picked = pickWarmup(fx, L('lc'), profile, never, createRng(seed))
      expect(picked).toHaveLength(WARMUP_SIZE)
      for (const id of picked) {
        expect(allowed.has(id), id).toBe(true)
        seen.add(id)
      }
    }
    // Ohne Profilfilter dürfen bms-Übungen und die Jet-Lektion mit
    const free = SEEDS.flatMap((seed) =>
      pickWarmup(fx, L('lc'), allProfiles, never, createRng(seed)),
    )
    expect(free).toContain('j-prod')
    expect(free).not.toContain('a-exam')
    expect(free).not.toContain('shared')
  })

  it('gemischt aus verschiedenen Lektionen, Produktionsübungen zuerst', () => {
    for (const seed of SEEDS) {
      const picked = pickWarmup(fx, L('lc'), profile, never, createRng(seed))
      const origins = picked.map((id) => id.split('-')[0])
      expect(new Set(origins).size, picked.join()).toBe(2)
      // Aus la kommt die Produktionsübung, nicht die Auswahl
      expect(picked).toContain('a-prod')
    }
  })

  it('bevorzugt Lektionen, die schon gespielt sind', () => {
    for (const seed of SEEDS) {
      const picked = pickWarmup(fx, L('lc'), profile, (lid) => lid === 'lb', createRng(seed))
      expect(
        picked.every((id) => id.startsWith('b-')),
        picked.join(),
      ).toBe(true)
    }
    // Gibt die gespielte Lektion nur eine her, wird aus den anderen aufgefüllt
    const fx2 = fakeIndex([...lessons.slice(0, 2), lesson('lz', [drill('c-prod')])], drills)
    for (const seed of SEEDS) {
      const picked = pickWarmup(
        fx2,
        fx2.lessons.get('lz')!,
        profile,
        (lid) => lid === 'la',
        createRng(seed),
      )
      expect(picked).toHaveLength(2)
      expect(picked).toContain('a-prod')
    }
  })

  it('drei Übungen, wenn viele frühere Lektionen etwas hergeben', () => {
    const many = ['l1', 'l2', 'l3', 'l4'].map((id) =>
      lesson(id, [drill(`${id}-x`), drill(`${id}-y`)]),
    )
    const fx3 = fakeIndex(
      [...many, lesson('l5', [drill('z')])],
      many.flatMap((l) => [choice(`${l.id}-x`), choice(`${l.id}-y`)]),
    )
    const picked = pickWarmup(fx3, fx3.lessons.get('l5')!, allProfiles, never, createRng('x'))
    expect(picked).toHaveLength(WARMUP_SIZE_MANY)
    expect(new Set(picked.map((id) => id.split('-')[0])).size).toBe(3)
  })

  it('zu wenig Kandidaten: kein Aufwärmen', () => {
    const fx4 = fakeIndex(
      [lesson('p', [drill('only')]), lesson('q', [drill('z')])],
      [choice('only'), choice('z')],
    )
    expect(pickWarmup(fx4, fx4.lessons.get('q')!, allProfiles, never, createRng('x'))).toEqual([])
  })

  // Fortschritt mit gespielten Lektionen, Wiederholungskarten und der Liste „Zum Nacharbeiten“
  const t = new Date(2026, 10, 20, 18, 0, 0)
  const HOUR = 3_600_000
  const state = (
    lessonIds: string[],
    cards: Record<string, { lastHours: number; dueHours: number }> = {},
    mistakes: string[] = [],
  ): ProgressState => ({
    ...EMPTY_PROGRESS,
    lessons: Object.fromEntries(
      lessonIds.map((id) => [id, { completedAt: t.toISOString(), bestScore: 1, attempts: 1 }]),
    ),
    reviews: Object.fromEntries(
      Object.entries(cards).map(([id, c]) => [
        id,
        {
          last_review: new Date(t.getTime() - c.lastHours * HOUR).toISOString(),
          due: new Date(t.getTime() + c.dueHours * HOUR).toISOString(),
        },
      ]),
    ) as unknown as ProgressState['reviews'],
    mistakes: Object.fromEntries(mistakes.map((id) => [id, { at: t.toISOString() }])),
  })

  it('zuerst, was auf der Liste „Zum Nacharbeiten“ steht – auch wenn es eben erst dran war', () => {
    const p = state(['la', 'lb'], { 'b-choice2': { lastHours: 1, dueHours: 1 } }, ['b-choice2'])
    for (const seed of SEEDS) {
      const picked = warmupFor(fx, L('lc'), profile, p, createRng(seed), t)
      expect(picked, seed).toContain('b-choice2')
      // Die zweite Übung kommt aus einer anderen Lektion: die Produktionsübung aus la
      expect(picked, seed).toContain('a-prod')
    }
  })

  it('was in den letzten Stunden beantwortet wurde, kommt nicht – Abstand hilft beim Behalten', () => {
    expect(PRACTICE_SPACING_HOURS).toBe(12)
    const p = state(['la', 'lb'], { 'a-prod': { lastHours: 2, dueHours: 72 } })
    for (const seed of SEEDS)
      expect(warmupFor(fx, L('lc'), profile, p, createRng(seed), t), seed).not.toContain('a-prod')
    expect(practiceMemory(p, t).recent('a-prod')).toBe(true)
    // Nach dem Abstand wieder dabei
    expect(
      practiceMemory(state([], { 'a-prod': { lastHours: 13, dueHours: 72 } }), t).recent('a-prod'),
    ).toBe(false)
    // Alles eben erst beantwortet: zu wenig Kandidaten, kein Aufwärmen
    const all = Object.fromEntries(
      ['a-prod', 'a-choice', 'b-choice1', 'b-choice2'].map((id) => [
        id,
        { lastHours: 1, dueHours: 24 },
      ]),
    )
    expect(warmupFor(fx, L('lc'), profile, state(['la', 'lb'], all), createRng('x'), t)).toEqual([])
  })

  it('fällige Karten vor solchen, die noch Zeit haben – auch vor Produktionsübungen', () => {
    const p = state(['la', 'lb'], {
      'a-prod': { lastHours: 48, dueHours: 120 },
      'a-choice': { lastHours: 72, dueHours: -24 },
      'b-choice1': { lastHours: 48, dueHours: 120 },
      'b-choice2': { lastHours: 24, dueHours: 2 },
    })
    for (const seed of SEEDS)
      expect([...warmupFor(fx, L('lc'), profile, p, createRng(seed), t)].sort(), seed).toEqual([
        'a-choice',
        'b-choice2',
      ])
  })

  it('in den Einstellungen abgeschaltet: kein Aufwärmen', () => {
    const p = state(['la', 'lb'])
    expect(
      warmupFor(fx, L('lc'), { ...profile, practicePages: false }, p, createRng('x'), t),
    ).toEqual([])
    expect(
      warmupFor(fx, L('lc'), { ...profile, practicePages: true }, p, createRng('x'), t),
    ).toHaveLength(WARMUP_SIZE)
    // Fehlt die Angabe (älteres Profil), ist es an
    expect(warmupFor(fx, L('lc'), profile, p, createRng('x'), t)).toHaveLength(WARMUP_SIZE)
    expect(practicePagesOn({})).toBe(true)
    expect(practicePagesOn({ practicePages: false })).toBe(false)
  })

  it('gleicher Seed, gleiche Auswahl – andere Seeds würfeln anders', () => {
    const a = pickWarmup(fx, L('lc'), allProfiles, never, createRng('K7Q2/warmup'))
    expect(pickWarmup(fx, L('lc'), allProfiles, never, createRng('K7Q2/warmup'))).toEqual(a)
    const variants = new Set(
      SEEDS.map((seed) => pickWarmup(fx, L('lc'), allProfiles, never, createRng(seed)).join()),
    )
    expect(variants.size).toBeGreaterThan(1)
  })
})

describe('Kurz-Check', () => {
  // Gewürfelte Werte: Der Kurz-Check nimmt nur Übungen, die beim Würfeln neue Werte bekommen
  const rolled = { vars: { rwy: { number: 'runway' } } } as unknown as Partial<Drill>
  const drills = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'].map((id) => choice(id, rolled))
  drills.push(
    { ...build('p1'), ...rolled } as Drill,
    choice('x1', { exam: true, ...rolled }),
    heavy('m1', 'memory'),
  )
  drills.push(choice('f1'), choice('f2'), choice('f3'), choice('f4'), build('fp'))
  const fx = fakeIndex([], drills)

  it('vor der Seite „Merke“, sonst vor der letzten Seite', () => {
    expect(
      recapPosition([read('A'), drill('d1'), read('## Merke\n\nText'), read('Nachwort')]),
    ).toBe(2)
    expect(recapPosition([read('A'), drill('d1'), read('Schluss')])).toBe(2)
    expect(recapPosition([read('A'), drill('d1'), drill('d2')])).toBe(2)
  })

  it('nur ab 4 Übungsschritten, nicht mit recap: false, nicht beim Checkride', () => {
    const three = [drill('d1'), drill('d2'), drill('d3'), read('x'), read('## Merke')]
    expect(planRecap(fx, lesson('l', three), three, createRng('x'))).toBeNull()
    const four = [
      drill('d1'),
      drill('d2'),
      drill('d3'),
      drill('d4'),
      read('x'),
      read('y'),
      read('## Merke'),
    ]
    expect(planRecap(fx, lesson('l', four), four, createRng('x'))).not.toBeNull()
    expect(planRecap(fx, lesson('l', four, { recap: false }), four, createRng('x'))).toBeNull()
    const check = [read('Check'), scenario, read('## Merke')]
    expect(planRecap(fx, lesson('l', check), check, createRng('x'))).toBeNull()
  })

  it('mit Abstand: nicht aus den letzten zwei Seiten davor', () => {
    // d4 kommt auf der vorletzten Seite vor dem Check noch einmal dran – auch die frühere d4 bleibt draußen
    const steps = [
      read('A'),
      drill('d1'),
      drill('d2'),
      drill('d4'),
      drill('d3'),
      drill('d4'),
      read('## Merke'),
    ]
    for (const seed of SEEDS) {
      const plan = planRecap(fx, lesson('l', steps), steps, createRng(seed))!
      expect(plan.before).toBe(6)
      expect(RECAP_GAP).toBe(2)
      expect(plan.drillIds).toHaveLength(2)
      expect([...plan.drillIds].sort()).toEqual(['d1', 'd2'])
    }
  })

  it('bevorzugt Produktionsübungen, ohne Prüfungsfragen und schwere Typen', () => {
    const steps = [
      drill('x1'),
      drill('m1'),
      drill('d1'),
      drill('p1'),
      drill('d2'),
      drill('d5'),
      drill('d6'),
      read('## Merke'),
    ]
    for (const seed of SEEDS) {
      const plan = planRecap(fx, lesson('l', steps), steps, createRng(seed))!
      expect(plan.drillIds).toContain('p1')
      expect(plan.drillIds.every((id) => ['d1', 'd2', 'p1'].includes(id))).toBe(true)
    }
  })

  it('in den Einstellungen abgeschaltet: kein Kurz-Check', () => {
    const steps = [read('A'), drill('d1'), drill('d2'), drill('d3'), drill('d4'), read('## Merke')]
    const l = lesson('l', steps)
    expect(recapFor(fx, l, steps, { practicePages: false }, createRng('x'))).toBeNull()
    expect(recapFor(fx, l, steps, {}, createRng('x'))).toEqual(
      planRecap(fx, l, steps, createRng('x')),
    )
    expect(recapFor(fx, l, steps, { practicePages: true }, createRng('x'))).not.toBeNull()
  })

  it('nur Übungen, die neu gewürfelt werden – feste Aufgaben wären nur Wiedererkennen', () => {
    const steps = [
      drill('f1'),
      drill('d1'),
      drill('fp'),
      drill('d2'),
      drill('f2'),
      drill('f3'),
      drill('f4'),
      read('## Merke'),
    ]
    for (const seed of SEEDS) {
      const plan = planRecap(fx, lesson('l', steps), steps, createRng(seed))!
      expect([...plan.drillIds].sort()).toEqual(['d1', 'd2'])
    }
    // Nur feste Übungen: kein Kurz-Check
    const fixed = [
      drill('f1'),
      drill('fp'),
      drill('f2'),
      drill('f3'),
      drill('f4'),
      read('## Merke'),
    ]
    expect(planRecap(fx, lesson('l', fixed), fixed, createRng('x'))).toBeNull()
  })

  it('Seiten werden fest eingefügt: Aufwärmen vorn, Kurz-Check vor „Merke“', () => {
    const steps = [read('A'), drill('d1'), drill('d2'), drill('d3'), drill('d4'), read('## Merke')]
    const plan = planRecap(fx, lesson('l', steps), steps, createRng('x'))!
    const all = withPracticePages(steps, ['w1', 'w2'], plan)
    expect(all.map((s) => s.kind)).toEqual([
      'practice',
      'read',
      'drill',
      'drill',
      'drill',
      'drill',
      'practice',
      'read',
    ])
    expect(all[0]).toEqual({ kind: 'practice', mode: 'warmup', drillIds: ['w1', 'w2'] })
    expect(all[6]).toMatchObject({ kind: 'practice', mode: 'recap' })
    // Ohne Aufwärmen und Check bleibt alles, wie es ist
    expect(withPracticePages(steps, [], null)).toEqual(steps)
  })

  it('Kompaktmodus: Leseseiten hängen weiter an der nächsten Übung, nicht am Aufwärmen', () => {
    const steps = [read('A'), drill('d1'), drill('d2'), drill('d3'), drill('d4'), read('## Merke')]
    const all = withPracticePages(steps, ['w1', 'w2'], { before: 5, drillIds: ['d1', 'd2'] })
    expect(compactSteps(all)).toEqual([
      { kind: 'practice', mode: 'warmup', drillIds: ['w1', 'w2'] },
      { kind: 'drill', drillId: 'd1', theory: ['A'] },
      { kind: 'drill', drillId: 'd2', theory: [] },
      { kind: 'drill', drillId: 'd3', theory: [] },
      // „Merke“ hängt an der letzten Übung, nicht unter dem Kurz-Check „ohne Nachschauen“
      { kind: 'drill', drillId: 'd4', theory: [], after: ['## Merke'] },
      { kind: 'practice', mode: 'recap', drillIds: ['d1', 'd2'] },
    ])
  })

  it('Kompaktmodus: Leseseiten vor und hinter dem Kurz-Check hängen nie am Kurz-Check', () => {
    // Am Ende: Leseseiten vor dem Kurz-Check und „Merke“ dahinter an die Übung davor
    const end = [drill('d1'), drill('d2'), drill('d3'), drill('d4'), read('X'), read('## Merke')]
    const atEnd = compactSteps(withPracticePages(end, [], { before: 5, drillIds: ['d1', 'd2'] }))
    expect(atEnd.at(-2)).toEqual({
      kind: 'drill',
      drillId: 'd4',
      theory: [],
      after: ['X', '## Merke'],
    })
    expect(atEnd.at(-1)).toEqual({ kind: 'practice', mode: 'recap', drillIds: ['d1', 'd2'] })
    // Mittendrin: an die Übung danach
    const mid = [drill('d1'), drill('d2'), drill('d3'), drill('d4'), read('X'), drill('d5')]
    const inMid = compactSteps(withPracticePages(mid, [], { before: 5, drillIds: ['d1', 'd2'] }))
    expect(inMid.slice(-2)).toEqual([
      { kind: 'practice', mode: 'recap', drillIds: ['d1', 'd2'] },
      { kind: 'drill', drillId: 'd5', theory: ['X'] },
    ])
    // Im echten Lehrplan: keine eingeschobene Seite mit Leseseiten
    for (const l of index.lessons.values()) {
      const recap = planRecap(index, l, l.steps, createRng('x'))
      const compact = compactSteps(withPracticePages(l.steps, ['w1', 'w2'], recap))
      for (const s of compact)
        if (s.kind === 'practice') expect(s, l.id).not.toHaveProperty('after')
    }
  })
})

describe('Aufwärmen und Kurz-Check im echten Lehrplan', () => {
  const played = () => false

  it('Checkride und erste Lektion ohne Aufwärmen, Checkride ohne Kurz-Check', () => {
    const checkride = index.lessons.get('g1-checkride')!
    expect(pickWarmup(index, checkride, allProfiles, played, createRng('x'))).toEqual([])
    expect(planRecap(index, checkride, checkride.steps, createRng('x'))).toBeNull()
    expect(
      pickWarmup(index, index.lessons.get('m1-l1')!, allProfiles, played, createRng('x')),
    ).toEqual([])
  })

  it('jede Auswahl hält die Regeln ein', () => {
    for (const m of index.curriculum.modules) {
      m.lessons.forEach((lid, at) => {
        const l = index.lessons.get(lid)!
        const earlier = new Set(
          m.lessons
            .slice(0, at)
            .flatMap((e) =>
              index.lessons.get(e)!.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : [])),
            ),
        )
        for (const seed of SEEDS.slice(0, 5)) {
          for (const id of pickWarmup(index, l, allProfiles, played, createRng(seed))) {
            expect(earlier.has(id), `${lid}: ${id}`).toBe(true)
            expect(isPracticeDrill(index.drills.get(id)!), `${lid}: ${id}`).toBe(true)
          }
          const recap = planRecap(index, l, l.steps, createRng(seed))
          if (!recap) continue
          const allowed = new Set(
            l.steps
              .slice(0, recap.before - RECAP_GAP)
              .flatMap((s) => (s.kind === 'drill' ? [s.drillId] : [])),
          )
          for (const id of recap.drillIds) {
            expect(allowed.has(id), `${lid}: ${id}`).toBe(true)
            expect(isPracticeDrill(index.drills.get(id)!), `${lid}: ${id}`).toBe(true)
          }
        }
      })
    }
  })

  it('Aufwärmen zieht Produktionsübungen vor, wo es sie gibt', () => {
    // g1-runde: Die früheren Lektionen haben Produktionsübungen (z. B. die Ansage vor dem Rollen)
    const l = index.lessons.get('g1-runde')!
    for (const seed of SEEDS.slice(0, 10)) {
      const picked = pickWarmup(index, l, allProfiles, played, createRng(seed))
      expect(
        picked.some((id) => isProductionDrill(index.drills.get(id)!)),
        picked.join(),
      ).toBe(true)
    }
  })
})

describe('Stand der Lektion: Durchgänge und Aufwärmen', () => {
  it('liest Durchgänge und Aufwärm-Auswahl, verwirft Unpassendes', () => {
    expect(
      readSavedRun({
        lessonRun: {
          seed: 'a',
          step: 2,
          results: {},
          rounds: { 0: [true, false], 3: [true] },
          warmup: ['x', 'y'],
        },
      }),
    ).toEqual({
      seed: 'a',
      step: 2,
      results: {},
      rounds: { 0: [true, false], 3: [true] },
      warmup: ['x', 'y'],
    })
    expect(
      readSavedRun({
        lessonRun: {
          seed: 'a',
          step: 0,
          rounds: { x: [true], 1: ['ja'], 2: [false] },
          warmup: [1],
        },
      }),
    ).toEqual({
      seed: 'a',
      step: 0,
      results: {},
      rounds: { 2: [false] },
    })
  })
})

describe('Stand der Lektion: Abschluss und Profil', () => {
  const profile = { compact: false, sims: ['dcs', 'srs'], aircraft: ['f16'] }
  const saved = (extra: object) =>
    readSavedRun({ lessonRun: { seed: 'a', step: 5, results: { 1: 1 }, ...extra } })

  it('merkt sich das Ergebnis nach dem Abschluss: zurück ins Debriefing ohne neue Wertung', () => {
    expect(saved({ outcome: { score: 0.5, xp: 30 } })?.outcome).toEqual({ score: 0.5, xp: 30 })
    for (const bad of [null, 5, { score: 0.5 }, { score: '1', xp: 3 }, { score: NaN, xp: 3 }])
      expect(saved({ outcome: bad }), JSON.stringify(bad)).not.toHaveProperty('outcome')
  })

  it('liest Kompaktmodus, Aufwärmen/Kurz-Check, Sims und Flugzeuge zum Start, verwirft Unpassendes', () => {
    const fields = runProfileFields(profile)
    expect(fields).toEqual({
      compact: false,
      practicePages: true,
      sims: ['dcs', 'srs'],
      aircraft: ['f16'],
    })
    expect(saved(fields)).toMatchObject(fields)
    expect(runProfileFields({ ...profile, practicePages: false }).practicePages).toBe(false)
    const bad = saved({ compact: 'ja', practicePages: 'nein', sims: [1], aircraft: 'f16' })
    for (const key of ['compact', 'practicePages', 'sims', 'aircraft'])
      expect(bad).not.toHaveProperty(key)
  })

  it('Aufwärmen und Kurz-Check umgeschaltet: der Stand passt nicht mehr, die Lektion beginnt neu', () => {
    const on = saved(runProfileFields(profile))!
    expect(fitsProfile(on, { ...profile, practicePages: false })).toBe(false)
    const off = saved(runProfileFields({ ...profile, practicePages: false }))!
    expect(fitsProfile(off, { ...profile, practicePages: false })).toBe(true)
    expect(fitsProfile(off, profile)).toBe(false)
    // Stand von vor dem Schalter (ohne das Feld): Beide Seiten waren an
    const old = saved({ compact: false, sims: ['dcs', 'srs'], aircraft: ['f16'] })!
    expect(fitsProfile(old, profile)).toBe(true)
    expect(fitsProfile(old, { ...profile, practicePages: false })).toBe(false)
  })

  it('setzt nur fort, wenn Kompaktmodus, Sims und Flugzeuge noch dieselben sind', () => {
    const s = saved(runProfileFields(profile))!
    expect(fitsProfile(s, profile)).toBe(true)
    // Reihenfolge egal
    expect(fitsProfile(s, { ...profile, sims: ['srs', 'dcs'] })).toBe(true)
    expect(fitsProfile(s, { ...profile, compact: true })).toBe(false)
    expect(fitsProfile(s, { ...profile, sims: ['dcs'] })).toBe(false)
    expect(fitsProfile(s, { ...profile, sims: ['dcs', 'bms'] })).toBe(false)
    expect(fitsProfile(s, { ...profile, aircraft: [] })).toBe(false)
    // Ohne diese Angaben (Stand von vor dem Update): neu beginnen
    expect(fitsProfile(saved({})!, profile)).toBe(false)
  })
})
