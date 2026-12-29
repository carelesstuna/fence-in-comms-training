/**
 * Modulprüfung: Pool, Auswahl, Auswertung und Fortschritt.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import type { ContentIndex } from './content/index'
import { createRng } from './random/rng'
import {
  examLessonId,
  examPool,
  hasExam,
  isProducingTask,
  isProductionDrill,
  MAX_PER_LESSON,
  maxPerLesson,
  minProducing,
  pickExam,
  placementDrills,
} from './progress/exam'
import type { Drill } from './content/schema'
import {
  applyExamResult,
  applyPlacementResult,
  doneVia,
  drillLessonId,
  EMPTY_PROGRESS,
  examXp,
  isDeepDive,
  isModuleDone,
  moduleState,
  type ProgressState,
} from './progress/progress'
import { migratePersisted, sanitizePersisted } from '../state/persisted'
import { STORE_DEFAULTS } from '../state/store'

const index = contentResult.index!
const examModules = [...index.modules.values()].filter((m) => m.exam)

/** Kleiner Inhaltsindex für Randfälle: ein Modul mit drei Lektionen und frei wählbarem Pool. */
function fake(opts: {
  size: number
  pool: Record<string, { sims?: string[]; type?: string }[]>
}): ContentIndex {
  const lessons = Object.keys(opts.pool)
  const drills = new Map<string, unknown>()
  for (const [lid, list] of Object.entries(opts.pool)) {
    list.forEach((d, i) =>
      drills.set(`${lid}-x-${i}`, { id: `${lid}-x-${i}`, type: 'choice', exam: true, ...d }),
    )
  }
  const m = {
    id: 'mx',
    code: 'X',
    title: 'Test',
    status: 'available',
    group: 'core',
    lessons,
    exam: { size: opts.size, passScore: 0.8 },
  }
  const lessonMap = new Map(lessons.map((id) => [id, { id }]))
  return {
    modules: new Map([['mx', m]]),
    lessons: lessonMap,
    drills,
    aircraftTypes: [],
  } as unknown as ContentIndex
}

describe('Modulprüfung: Pool', () => {
  it('Modul 1, 2 und 3 haben eine Prüfung, Module ohne Prüfungseintrag (Z2) nicht', () => {
    expect(hasExam(index, 'g1')).toBe(true)
    expect(hasExam(index, 'g2')).toBe(true)
    expect(hasExam(index, 'g3')).toBe(true)
    expect(hasExam(index, 'z-warbirds')).toBe(false)
  })

  for (const m of examModules) {
    it(`${m.id}: jede Lektion mit Übungen hat mindestens zwei Fragen, der Pool reicht für die Prüfung`, () => {
      const pool = examPool(index, m.id)
      let total = 0
      for (const lid of m.lessons) {
        const teaches = index.lessons.get(lid)!.steps.some((s) => s.kind === 'drill')
        const n = pool.get(lid)?.length ?? 0
        total += n
        if (teaches) expect(n, `Lektion ${lid}`).toBeGreaterThanOrEqual(2)
      }
      expect(total).toBeGreaterThanOrEqual(m.exam!.size)
    })

    // Wiedererkennen (Auswahl, Zuordnen …) wäre nach der Lektion auswendig gelernt; darum stehen solche Prüfungsfragen in
    // keiner Lektion und keiner Einstufung. Einen Funkspruch selbst tippen, bauen oder zurücklesen lernt man nicht
    // auswendig – jeder Durchlauf würfelt Rufzeichen, Plätze und Werte neu. Solche Übungen dürfen auch aus Lektionen kommen.
    it(`${m.id}: Prüfungsfragen zum Wiedererkennen stehen in keiner Lektion und keiner Einstufung`, () => {
      const used = new Set<string>(m.placement?.drills ?? [])
      for (const lid of m.lessons)
        for (const s of index.lessons.get(lid)!.steps) if (s.kind === 'drill') used.add(s.drillId)
      for (const ids of examPool(index, m.id).values()) {
        for (const id of ids) {
          if (!isProductionDrill(index.drills.get(id)!)) expect(used.has(id), id).toBe(false)
          expect(examLessonId(m, id), id).toBeDefined()
        }
      }
    })

    it(`${m.id}: jede Frage löst für viele Würfelungen ohne Fehler auf`, async () => {
      const { resolveDrill } = await import('./drills/resolve')
      for (const ids of examPool(index, m.id).values()) {
        for (const id of ids) {
          for (let i = 0; i < 5; i++) {
            const d = resolveDrill(index.drills.get(id)!, {
              rng: createRng(`${id}${i}`),
              content: index,
              self: { name: 'Colt', flight: 3, position: 1 },
            })
            expect(d.prompt ?? '', id).not.toMatch(/\{[^}]*\}/)
          }
        }
      }
    })
  }
})

describe('Modulprüfung: Auswahl', () => {
  it.each(examModules.map((m) => m.id))(
    '%s: höchstens Sollgröße, höchstens zwei je Lektion (bei zu wenigen Lektionen mehr), keine Doppelten',
    (moduleId) => {
      const m = index.modules.get(moduleId)!
      const cap = maxPerLesson(examPool(index, moduleId).size, m.exam!.size)
      for (let i = 0; i < 40; i++) {
        const picked = pickExam(index, moduleId, createRng(`pick${i}`))
        expect(picked.length).toBeLessThanOrEqual(m.exam!.size)
        expect(picked.length).toBeGreaterThanOrEqual(
          Math.min(m.exam!.size, examPool(index, moduleId).size),
        )
        expect(new Set(picked.map((q) => q.id)).size).toBe(picked.length)
        const perLesson = new Map<string, number>()
        for (const q of picked) {
          expect(q.lessonId).toBe(examLessonId(m, q.id))
          perLesson.set(q.lessonId, (perLesson.get(q.lessonId) ?? 0) + 1)
        }
        for (const n of perLesson.values()) expect(n).toBeLessThanOrEqual(cap)
        // Jede Lektion mit Fragen ist vertreten – außer Vertiefungen, die man nicht gespielt hat
        expect(perLesson.size).toBe(
          [...examPool(index, moduleId).keys()].filter((lid) => !isDeepDive(index, lid)).length,
        )
      }
    },
  )

  it('zwei je Lektion, außer das Modul hat zu wenige Lektionen für die Sollgröße', () => {
    expect(maxPerLesson(6, 12)).toBe(MAX_PER_LESSON)
    expect(maxPerLesson(13, 15)).toBe(MAX_PER_LESSON)
    expect(maxPerLesson(1, 4)).toBe(4)
    expect(maxPerLesson(2, 5)).toBe(3)
    // Modul 3: jede Lektion mit Prüfungsfragen ist vertreten (der Checkride hat keine)
    const g3 = index.modules.get('g3')!
    const picked = pickExam(index, 'g3', createRng('g3'))
    expect(picked).toHaveLength(g3.exam!.size)
    expect(new Set(picked.map((q) => q.lessonId))).toEqual(
      new Set(g3.lessons.filter((l) => l !== 'g3-checkride')),
    )
  })

  it('gleicher Seed, gleiche Prüfung; andere Seeds, andere Zusammenstellung', () => {
    const a = pickExam(index, 'g1', createRng('abc')).map((q) => q.id)
    expect(pickExam(index, 'g1', createRng('abc')).map((q) => q.id)).toEqual(a)
    const sets = new Set(
      Array.from({ length: 12 }, (_, i) =>
        pickExam(index, 'g1', createRng(`s${i}`))
          .map((q) => q.id)
          .sort()
          .join(','),
      ),
    )
    expect(sets.size).toBeGreaterThan(6)
  })

  it('ohne Prüfungseintrag im Lehrplan gibt es keine Fragen', () => {
    expect(pickExam(index, 'z-warbirds', createRng('x'))).toEqual([])
    expect(pickExam(index, 'gibt-es-nicht', createRng('x'))).toEqual([])
  })

  it('Randfälle: weniger Fragen als Soll, Soll kleiner als die Zahl der Lektionen, Profil-Filter', () => {
    const small = fake({ size: 10, pool: { 'mx-l1': [{}, {}, {}], 'mx-l2': [{}] } })
    // Pool: 3 + 1 bei Soll 10 – zu wenige Lektionen, also mehr als zwei je Lektion → alle 4 Fragen
    expect(pickExam(small, 'mx', createRng('a')).length).toBe(4)
    // Genug Lektionen für die Sollgröße: höchstens zwei je Lektion
    const even = fake({ size: 4, pool: { 'mx-l1': [{}, {}, {}], 'mx-l2': [{}, {}, {}] } })
    const both = pickExam(even, 'mx', createRng('a'))
    expect(both.filter((q) => q.lessonId === 'mx-l1')).toHaveLength(2)
    expect(both.filter((q) => q.lessonId === 'mx-l2')).toHaveLength(2)
    const few = fake({
      size: 4,
      pool: {
        'mx-l1': [{}, {}],
        'mx-l2': [{}, {}],
        'mx-l3': [{}, {}],
        'mx-l4': [{}, {}],
        'mx-l5': [{}, {}],
      },
    })
    expect(pickExam(few, 'mx', createRng('a')).length).toBe(4)
    const filtered = fake({
      size: 6,
      pool: {
        'mx-l1': [{ sims: ['dcs'] }, { sims: ['bms'] }, {}],
        'mx-l2': [{ sims: ['dcs'] }, {}],
      },
    })
    for (let i = 0; i < 30; i++) {
      const ids = pickExam(filtered, 'mx', createRng(`f${i}`), { sims: ['bms'], aircraft: [] }).map(
        (q) => q.id,
      )
      expect(ids).not.toContain('mx-l1-x-0')
      expect(ids).not.toContain('mx-l2-x-0')
    }
  })
})

describe('Modulprüfung: Lektionen nur für bestimmte Flugzeuge (requiredFor)', () => {
  const optional = index.modules
    .get('g1')!
    .lessons.filter((id) => index.lessons.get(id)!.requiredFor)
  const fromOptional = (aircraft: string[], seed: string) =>
    pickExam(index, 'g1', createRng(seed), { sims: [], aircraft }).filter((q) =>
      optional.includes(q.lessonId),
    )

  it('der Overhead ist nur für Jets Pflicht', () => {
    expect(optional).toEqual(['g1-overhead'])
  })

  it('ohne Jet im Profil fragt die Prüfung sie nicht ab, mit Jet schon – ohne Flugzeug im Profil auch (leer = alles)', () => {
    for (let i = 0; i < 20; i++) {
      expect(fromOptional(['p51'], `o${i}`)).toEqual([])
      expect(fromOptional(['ah64'], `o${i}`)).toEqual([])
    }
    for (const aircraft of [['f16'], []]) {
      const asked = Array.from({ length: 20 }, (_, i) => fromOptional(aircraft, `o${i}`)).flat()
      expect(new Set(asked.map((q) => q.lessonId)), aircraft.join() || 'leer').toEqual(
        new Set(optional),
      )
    }
  })
})

describe('Einstufung: Lektionen nur für bestimmte Flugzeuge (requiredFor)', () => {
  const g5 = index.modules.get('g5')!
  const rapcon = g5.placement!.drills.filter(
    (id) => drillLessonId(index, id, 'g5') === 'g5-rapcon-par',
  )

  it('ohne Jet fragt die Einstufung den Radaranflug nicht ab, mit Jet und ohne Flugzeug schon', () => {
    expect(rapcon.length).toBeGreaterThan(0)
    const rest = g5.placement!.drills.filter((id) => !rapcon.includes(id))
    for (const aircraft of [['p51'], ['ah64']]) {
      const ids = placementDrills(index, 'g5', { sims: [], aircraft })
      for (const id of rapcon) expect(ids, aircraft.join()).not.toContain(id)
      // alles andere bleibt, in derselben Reihenfolge
      expect(ids).toEqual(rest)
    }
    expect(placementDrills(index, 'g5', { sims: [], aircraft: ['f16'] })).toEqual(
      g5.placement!.drills,
    )
    expect(placementDrills(index, 'g5', { sims: [], aircraft: [] })).toEqual(g5.placement!.drills)
    expect(placementDrills(index, 'g5')).toEqual(g5.placement!.drills)
    // Fragen, die nicht zum Sim passen, bleiben ebenfalls draußen (Vertiefungen immer: vertiefung.test.ts)
    expect(placementDrills(index, 'g2', { sims: [], aircraft: [] })).toContain('m2-l9-bms-tower')
    expect(placementDrills(index, 'g2', { sims: ['dcs'], aircraft: [] })).not.toContain(
      'm2-l9-bms-tower',
    )
    expect(placementDrills(index, 'gibt-es-nicht')).toEqual([])
  })
})

describe('Modulprüfung: Produktionsaufgaben', () => {
  const drill = (d: Record<string, unknown>) =>
    ({ id: 'x', layer: 'core', ...d }) as unknown as Drill

  it('erkennt Funksprüche: tippen, bauen, zurücklesen – nicht Schweigen, Zahl oder Buchstabe', () => {
    expect(isProductionDrill(drill({ type: 'call', expect: 'call' }))).toBe(true)
    expect(isProductionDrill(drill({ type: 'call', expect: 'silence' }))).toBe(false)
    expect(isProductionDrill(drill({ type: 'build' }))).toBe(true)
    expect(isProductionDrill(drill({ type: 'cloze' }))).toBe(false)
    expect(isProductionDrill(drill({ type: 'choice' }))).toBe(false)
    // Readback mit eigenem Rufzeichen, Rückfrage aus Wörtern
    expect(
      isProductionDrill(
        drill({ type: 'input', accept: ['departure {f|spoken} {callsign|spoken}'] }),
      ),
    ).toBe(true)
    expect(
      isProductionDrill(drill({ type: 'input', accept: ['{flightName} push {ch|spoken}'] })),
    ).toBe(true)
    expect(isProductionDrill(drill({ type: 'input', accept: ['say again frequency'] }))).toBe(true)
    // Werte, Zahlwörter, Kürzel
    expect(
      isProductionDrill(
        drill({ type: 'input', accept: ['7600', 'squawk 7600', 'seven six zero zero'] }),
      ),
    ).toBe(false)
    expect(
      isProductionDrill(drill({ type: 'input', accept: ['angels {ang}', 'heading {gb}'] })),
    ).toBe(false)
    expect(
      isProductionDrill(
        drill({
          type: 'input',
          accept: [
            '{h|spoken} NM',
            '{pushNew}z',
            'two groups',
            'zwei Gruppen',
            'with information {atis}',
          ],
        }),
      ),
    ).toBe(false)
    expect(isProductionDrill(drill({ type: 'input', accept: ['{flightSize}'] }))).toBe(false)
  })

  it.each(examModules.map((m) => m.id))(
    '%s: mindestens die Hälfte produzierend (ohne Baukasten)',
    (moduleId) => {
      for (let i = 0; i < 40; i++) {
        const picked = pickExam(index, moduleId, createRng(`prod${i}`))
        const n = picked.filter((q) => isProducingTask(index.drills.get(q.id)!)).length
        expect(n, `${moduleId}, Seed prod${i}`).toBeGreaterThanOrEqual(minProducing(picked.length))
      }
    },
  )

  it('verteilt Produktionsaufgaben auf Lektionen und lässt keine Lektion aus', () => {
    const spread = fake({
      size: 6,
      pool: {
        'mx-l1': [{}, {}, { type: 'call' }],
        'mx-l2': [{}, {}],
        'mx-l3': [{}, { type: 'build' }],
        'mx-l4': [{}, { type: 'call' }],
      },
    })
    for (let i = 0; i < 30; i++) {
      const picked = pickExam(spread, 'mx', createRng(`p${i}`))
      const ids = picked.map((q) => q.id)
      // Ein Baukasten zählt nicht als produzierend – die beiden Funksprüche kommen immer dran
      expect(ids).toEqual(expect.arrayContaining(['mx-l1-x-2', 'mx-l4-x-1']))
      expect(new Set(picked.map((q) => q.lessonId)).size).toBe(4)
    }
    // Nur eine Lektion mit Produktion: zwei daraus, wenn die anderen Lektionen trotzdem drankommen
    const pool = {
      'mx-l1': [{ type: 'call' }, { type: 'call' }, { type: 'call' }],
      'mx-l2': [{}],
      'mx-l3': [{}],
    }
    for (let i = 0; i < 20; i++) {
      const roomy = pickExam(fake({ size: 4, pool }), 'mx', createRng(`r${i}`))
      expect(roomy.filter((q) => q.lessonId === 'mx-l1').length).toBe(2)
      expect(new Set(roomy.map((q) => q.lessonId)).size).toBe(3)
      // Zu knapp für beides: Die Hälfte produzierend (2 von 3) geht vor „jede Lektion einmal“
      const tight = pickExam(fake({ size: 3, pool }), 'mx', createRng(`t${i}`))
      expect(tight.filter((q) => q.lessonId === 'mx-l1').length).toBe(2)
      expect(tight).toHaveLength(3)
    }
  })
})

describe('Modulprüfung: Fortschritt', () => {
  const g1 = index.modules.get('g1')!

  it('bestanden: Modul erledigt, XP nur beim ersten Bestehen, Ergebnis bleibt', () => {
    const first = applyExamResult(index, EMPTY_PROGRESS, 'g1', 0.9)
    expect(first.passed).toBe(true)
    expect(first.xpGained).toBe(examXp(index, 'g1'))
    expect(first.xpGained).toBeGreaterThan(0)
    expect(isModuleDone(index, g1, first.progress)).toBe(true)
    expect(first.progress.exams.g1).toMatchObject({
      score: 0.9,
      bestScore: 0.9,
      attempts: 1,
      passed: true,
    })
    expect(first.progress.exams.g1.passedAt).toBeDefined()
    // Noch ein Mal bestanden: keine XP mehr; diesmal durchgefallen: bleibt bestanden
    const again = applyExamResult(index, first.progress, 'g1', 0.95)
    expect(again.xpGained).toBe(0)
    const failed = applyExamResult(index, again.progress, 'g1', 0.4)
    expect(failed.passed).toBe(false)
    expect(failed.progress.exams.g1).toMatchObject({
      score: 0.4,
      bestScore: 0.95,
      attempts: 3,
      passed: true,
    })
    expect(isModuleDone(index, g1, failed.progress)).toBe(true)
  })

  it('nicht bestanden: Modul bleibt offen, keine XP; Grenze ist die Mindestpunktzahl', () => {
    const fail = applyExamResult(index, EMPTY_PROGRESS, 'g1', 0.79)
    expect(fail.passed).toBe(false)
    expect(fail.xpGained).toBe(0)
    expect(isModuleDone(index, g1, fail.progress)).toBe(false)
    expect(applyExamResult(index, EMPTY_PROGRESS, 'g1', 0.8).passed).toBe(true)
  })

  it('Module ohne Prüfung: nie bestanden', () => {
    expect(applyExamResult(index, EMPTY_PROGRESS, 'z-warbirds', 1).passed).toBe(false)
  })

  it('weiß, womit ein Modul erledigt ist (Einstufung ist nicht „per Lektionen“)', () => {
    expect(doneVia(index, g1, EMPTY_PROGRESS)).toBeNull()
    expect(doneVia(index, g1, applyPlacementResult(index, EMPTY_PROGRESS, 'g1', 1).progress)).toBe(
      'placement',
    )
    expect(doneVia(index, g1, applyExamResult(index, EMPTY_PROGRESS, 'g1', 1).progress)).toBe(
      'exam',
    )
    const lessons = Object.fromEntries(
      g1.lessons.map((id) => [id, { completedAt: '', bestScore: 1, attempts: 1 }]),
    )
    expect(doneVia(index, g1, { ...EMPTY_PROGRESS, lessons })).toBe('lessons')
    // Nicht bestanden zählt nicht
    expect(
      doneVia(index, g1, applyPlacementResult(index, EMPTY_PROGRESS, 'g1', 0.2).progress),
    ).toBeNull()
  })

  it('eine bestandene Prüfung öffnet das nächste Kernmodul', () => {
    expect(moduleState(index, EMPTY_PROGRESS, 'g2')).toBe('locked')
    const p = applyExamResult(index, EMPTY_PROGRESS, 'g1', 1).progress
    expect(moduleState(index, p, 'g1')).toBe('done')
    expect(moduleState(index, p, 'g2')).toBe('available')
  })

  it('gespeicherte Prüfungen überstehen das Laden, kaputte Einträge werden repariert', () => {
    const good: ProgressState = applyExamResult(index, EMPTY_PROGRESS, 'g1', 0.9).progress
    const stored = {
      onboarded: true,
      profile: STORE_DEFAULTS.profile,
      progress: {
        ...good,
        exams: { ...good.exams, g2: { at: 5, score: 'x', passed: 'ja', attempts: -1 } },
      },
    }
    const { state } = sanitizePersisted(migratePersisted(stored, 4, STORE_DEFAULTS), STORE_DEFAULTS)
    expect(state.progress.exams.g1).toMatchObject({ score: 0.9, passed: true })
    expect(state.progress.exams.g2.passed).toBe(false)
    // Alter Stand ohne Prüfungen: leere Liste
    const { state: old } = sanitizePersisted(
      {
        onboarded: true,
        profile: STORE_DEFAULTS.profile,
        progress: { xp: 5, lessons: {}, placements: {} },
      },
      STORE_DEFAULTS,
    )
    expect(old.progress.exams).toEqual({})
  })
})
