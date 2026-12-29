/**
 * Tests für den Funk-Drill des Tages: FSRS-Planung, bekannte Übungen, Tagesplan und Serie.
 */
import { describe, expect, it } from 'vitest'
import { Rating } from 'ts-fsrs'
import { contentResult } from '../content'
import {
  applyExamResult,
  applyPlacementResult,
  EMPTY_PROGRESS,
  isModuleDone,
  type ProgressState,
} from './progress/progress'
import {
  applyExamMistakes,
  applyReviews,
  currentStreak,
  dailyPlan,
  doneToday,
  formatDue,
  fromUnplayedLesson,
  gradeFor,
  learnedDrills,
  lessonOfDrill,
  markDailyDone,
  NEW_PER_DAY,
  nextReviewDue,
  orderFresh,
  reviewCard,
  SESSION_SIZE,
} from './progress/review'
import { drillLessonId, lessonPlayed } from './progress/progress'

const index = contentResult.index!
const allProfiles = { sims: [], aircraft: [] }
const DAY = 86_400_000
const t0 = new Date(2026, 10, 20, 18, 0, 0)
const at = (days: number) => new Date(t0.getTime() + days * DAY)

const done = (p: ProgressState, ...lessonIds: string[]): ProgressState => ({
  ...p,
  lessons: {
    ...p.lessons,
    ...Object.fromEntries(
      lessonIds.map((id) => [id, { completedAt: t0.toISOString(), bestScore: 1, attempts: 1 }]),
    ),
  },
})
const g1 = index.modules.get('g1')!

describe('Wiederholungsplanung (FSRS)', () => {
  it('bewertet aus dem Anteil richtiger Antworten', () => {
    expect(gradeFor(1)).toBe(Rating.Good)
    expect(gradeFor(0.5)).toBe(Rating.Hard)
    expect(gradeFor(0)).toBe(Rating.Again)
  })

  it('richtig wird später fällig als falsch, und die Abstände wachsen', () => {
    const good = reviewCard(undefined, Rating.Good, t0)
    const again = reviewCard(undefined, Rating.Again, t0)
    expect(new Date(again.due) > t0).toBe(true)
    expect(new Date(good.due) > new Date(again.due)).toBe(true)
    // übersteht JSON (localStorage) und plant weiter
    const stored = JSON.parse(JSON.stringify(good))
    const second = reviewCard(stored, Rating.Good, new Date(good.due))
    expect(second.scheduled_days).toBeGreaterThan(good.scheduled_days)
    expect(second.reps).toBe(2)
    // Fehler nach einer guten Phase: Abstand schrumpft wieder
    const lapse = reviewCard(second, Rating.Again, new Date(second.due))
    expect(lapse.scheduled_days).toBeLessThan(second.scheduled_days)
    expect(lapse.lapses).toBe(1)
  })

  it('wiederholte Übungen einer Lektion werden zusammengefasst', () => {
    const p = applyReviews(
      EMPTY_PROGRESS,
      [
        { drillId: 'a', correct: true },
        { drillId: 'a', correct: false },
        { drillId: 'b', correct: true },
      ],
      t0,
    )
    expect(Object.keys(p.reviews).sort()).toEqual(['a', 'b'])
    // a: halb richtig → Hard → früher fällig als b (Good)
    expect(new Date(p.reviews.a.due) < new Date(p.reviews.b.due)).toBe(true)
    expect(applyReviews(EMPTY_PROGRESS, [], t0)).toBe(EMPTY_PROGRESS)
  })
})

describe('Bekannte Übungen und Tagesplan', () => {
  it('nur Übungen aus erledigten Lektionen – oder aus Modulen per Einstufung', () => {
    expect(learnedDrills(index, EMPTY_PROGRESS, allProfiles)).toEqual([])
    const first = index.lessons.get(g1.lessons[0])!
    const ids = first.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))
    const learned = learnedDrills(index, done(EMPTY_PROGRESS, first.id), allProfiles)
    expect(learned.length).toBeGreaterThan(0)
    expect(learned.every((id) => ids.includes(id))).toBe(true)
    expect(new Set(learned).size).toBe(learned.length)

    const placed = applyPlacementResult(index, EMPTY_PROGRESS, 'g1', 1).progress
    const viaPlacement = learnedDrills(index, placed, allProfiles)
    for (const id of ids) expect(viaPlacement).toContain(id)
    for (const id of g1.placement!.drills) expect(viaPlacement).toContain(id)
  })

  // Der Radaranflug (g5-rapcon-par) ist nur mit Jet Pflicht; Vertiefungen wie der Crew Chief: vertiefung.test.ts
  it('Modul per Einstufung erledigt: Lektionen nur für Jets (requiredFor) zählen ohne Jet erst, wenn sie gespielt sind', () => {
    const g5 = index.modules.get('g5')!
    const placed = applyPlacementResult(index, EMPTY_PROGRESS, 'g5', 1).progress
    const rapcon = index.lessons
      .get('g5-rapcon-par')!
      .steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))
    const onlyInLesson = rapcon.filter((id) => !g5.placement!.drills.includes(id))
    expect(onlyInLesson.length).toBeGreaterThan(0)
    const noJet = learnedDrills(index, placed, { sims: [], aircraft: ['p51'] })
    for (const id of onlyInLesson) expect(noJet).not.toContain(id)
    const jet = learnedDrills(index, placed, { sims: [], aircraft: ['f16'] })
    for (const id of onlyInLesson) expect(jet).toContain(id)
    // Gespielt zählt immer
    const playedNoJet = learnedDrills(index, done(placed, 'g5-rapcon-par'), {
      sims: [],
      aircraft: ['p51'],
    })
    for (const id of onlyInLesson) expect(playedNoJet).toContain(id)
  })

  it('Einstufungsfragen aus Lektionen nur für Jets kommen ohne Jet nicht in den Drill – wie in der Einstufung selbst', () => {
    const g5 = index.modules.get('g5')!
    const fromRapcon = g5.placement!.drills.filter(
      (id) => drillLessonId(index, id, 'g5') === 'g5-rapcon-par',
    )
    expect(fromRapcon.length).toBeGreaterThan(0)
    const placed = applyPlacementResult(index, EMPTY_PROGRESS, 'g5', 1).progress
    const noJet = learnedDrills(index, placed, { sims: [], aircraft: ['p51'] })
    for (const id of fromRapcon) expect(noJet).not.toContain(id)
    for (const aircraft of [['f16'], []]) {
      const learned = learnedDrills(index, placed, { sims: [], aircraft })
      for (const id of fromRapcon) expect(learned, aircraft.join() || 'leer').toContain(id)
    }
  })

  it('Modul über Lektionen erledigt: Lektionen nur für Jets zählen auch mit Jet erst, wenn sie gespielt sind oder Einstufung bzw. Prüfung bestanden ist', () => {
    const g5 = index.modules.get('g5')!
    const optional = g5.lessons.filter((id) => index.lessons.get(id)!.requiredFor)
    expect(optional).toEqual(['g5-rapcon-par'])
    const required = g5.lessons.filter((id) => !optional.includes(id))
    const drillsOf = (lid: string) =>
      index.lessons.get(lid)!.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))
    const elsewhere = new Set(required.flatMap(drillsOf))
    const onlyOptional = optional.flatMap(drillsOf).filter((id) => !elsewhere.has(id))
    expect(onlyOptional.length).toBeGreaterThan(0)
    const jet = { sims: [], aircraft: ['f16'] }
    const p = done(EMPTY_PROGRESS, ...required)
    expect(isModuleDone(index, g5, p)).toBe(true)
    const learned = learnedDrills(index, p, jet)
    for (const id of onlyOptional) expect(learned).not.toContain(id)
    // … auch nicht, wenn das Modul in modulesDone steht
    for (const id of onlyOptional)
      expect(learnedDrills(index, { ...p, modulesDone: ['g5'] }, jet)).not.toContain(id)
    // Bestandene Prüfung oder Einstufung: ja
    const examined = learnedDrills(index, applyExamResult(index, p, 'g5', 1).progress, jet)
    for (const id of onlyOptional) expect(examined).toContain(id)
    const placed = learnedDrills(
      index,
      applyPlacementResult(index, EMPTY_PROGRESS, 'g5', 1).progress,
      jet,
    )
    for (const id of onlyOptional) expect(placed).toContain(id)
    // Gespielt: ja
    const played = learnedDrills(index, done(p, 'g5-rapcon-par'), jet)
    for (const id of drillsOf('g5-rapcon-par')) expect(played).toContain(id)
  })

  it('Prüfungsfragen: nur die falschen kommen in den Drill, mit ihrer Lektion', () => {
    const exam = [...index.drills.values()].filter((d) => d.exam && d.id.startsWith('m1-l1-'))
    expect(exam.length).toBeGreaterThanOrEqual(2)
    const [wrong, right] = exam
    // Ohne Prüfung nichts, richtige Antworten bleiben unsichtbar
    expect(learnedDrills(index, EMPTY_PROGRESS, allProfiles)).not.toContain(wrong.id)
    const p = applyExamMistakes(
      EMPTY_PROGRESS,
      [
        { drillId: wrong.id, correct: false },
        { drillId: right.id, correct: true },
      ],
      t0,
    )
    expect(Object.keys(p.reviews)).toEqual([wrong.id])
    // Falsch beantwortet: auch ohne erledigte Lektion im Drill, bald fällig
    expect(learnedDrills(index, p, allProfiles)).toEqual([wrong.id])
    const plan = dailyPlan(index, p, allProfiles, at(2))
    expect(plan.queue).toEqual([wrong.id])
    expect(plan.due).toBe(1)
    // Der Drill nennt die Lektion, obwohl die Frage in keiner Lektion steht
    expect(lessonOfDrill(index, wrong.id)).toBe(index.lessons.get('m1-l1')!.title)
    // Richtig beantwortet: keine Karte, die Frage bleibt dem Drill fern
    expect(
      learnedDrills(
        index,
        applyExamMistakes(EMPTY_PROGRESS, [{ drillId: right.id, correct: true }], t0),
        allProfiles,
      ),
    ).toEqual([])
    // Übungen aus Lektionen bleiben bei der alten Zuordnung
    const lessonDrill = index.lessons.get('m1-l1')!.steps.find((s) => s.kind === 'drill')!
    expect(lessonOfDrill(index, (lessonDrill as { drillId: string }).drillId)).toBe(
      index.lessons.get('m1-l1')!.title,
    )
    // Unbekannte Übungen bekommen keine Lektion
    expect(lessonOfDrill(index, 'gibt-es-nicht')).toBeUndefined()
  })

  it('Profilfilter: Sim-spezifische Übungen nur für passende Profile', () => {
    const special = [...index.drills.values()].find(
      (d) => d.sims?.length && !d.sims.includes('dcs'),
    )
    if (!special) return
    const lesson = [...index.lessons.values()].find((l) =>
      l.steps.some((s) => s.kind === 'drill' && s.drillId === special.id),
    )
    if (!lesson) return
    const p = done(EMPTY_PROGRESS, lesson.id)
    expect(learnedDrills(index, p, { sims: ['dcs'], aircraft: [] })).not.toContain(special.id)
    expect(learnedDrills(index, p, { sims: special.sims!, aircraft: [] })).toContain(special.id)
  })

  it('ohne Wiederholungen: begrenzt viele neue Übungen am Tag', () => {
    const p = done(EMPTY_PROGRESS, ...g1.lessons)
    const plan = dailyPlan(index, p, allProfiles, t0)
    expect(plan.queue.length).toBe(Math.min(NEW_PER_DAY, plan.learned.length))
    expect(plan.due).toBe(0)
    expect(plan.fresh).toBe(plan.queue.length)
  })

  it('Fälliges zuerst – am längsten überfällig vorn – dann Neues bis zur Sitzungsgröße', () => {
    let p = done(EMPTY_PROGRESS, ...g1.lessons, ...index.modules.get('g2')!.lessons)
    const learned = learnedDrills(index, p, allProfiles)
    // drei Karten: zwei überfällig (verschieden lange), eine erst in der Zukunft
    p = applyReviews(p, [{ drillId: learned[0], correct: false }], at(-10))
    p = applyReviews(p, [{ drillId: learned[1], correct: false }], at(-3))
    p = applyReviews(p, [{ drillId: learned[2], correct: true }], t0)
    const plan = dailyPlan(index, p, allProfiles, t0)
    expect(plan.queue.slice(0, 2)).toEqual([learned[0], learned[1]])
    expect(plan.queue).not.toContain(learned[2])
    expect(plan.due).toBe(2)
    expect(plan.queue.length).toBeLessThanOrEqual(SESSION_SIZE)
    expect(plan.nextDue).toBe(p.reviews[learned[2]].due)

    // Alles wiederholt und nichts fällig: leere Sitzung, aber ein nächster Termin
    let all = p
    for (const id of learned) all = applyReviews(all, [{ drillId: id, correct: true }], t0)
    const empty = dailyPlan(index, all, allProfiles, t0)
    expect(empty.queue).toEqual([])
    expect(empty.nextDue).toBeDefined()
  })
})

describe('Neue Karten: gemischt über Module, nur aus gespielten Lektionen', () => {
  const moduleOf = (id: string) => index.lessons.get(drillLessonId(index, id) ?? '')?.module
  // Module der Grundausbildung mit Einstufung (Modul 3 hat vorerst keine)
  const core = index.curriculum.modules
    .filter((m) => m.group === 'core' && m.status === 'available' && m.placement)
    .map((m) => m.id)
  const placeAll = () =>
    core.reduce((p, id) => applyPlacementResult(index, p, id, 1).progress, EMPTY_PROGRESS)

  it('nach der Einstufung in alle Kernmodule, ohne gespielte Lektion: keine neuen Karten', () => {
    const p = placeAll()
    // Bekannt sind die Übungen (Modul erledigt) – abgerufen wird aber nur, was gelehrt wurde
    expect(learnedDrills(index, p, allProfiles).length).toBeGreaterThan(NEW_PER_DAY)
    const plan = dailyPlan(index, p, allProfiles, t0)
    expect(plan.queue).toEqual([])
    expect(plan.learned).toEqual([])
    // Die Antworten der Einstufung sind Karten: Sie kommen wieder, sobald sie fällig sind
    const answered = core
      .flatMap((id) => index.modules.get(id)!.placement!.drills)
      .map((drillId) => ({ drillId, correct: true }))
    const reviewed = applyReviews(p, answered, t0)
    const later = dailyPlan(index, reviewed, allProfiles, at(400))
    expect(later.fresh).toBe(0)
    expect(later.due).toBeGreaterThan(0)
    for (const id of later.queue) expect(Object.hasOwn(reviewed.reviews, id), id).toBe(true)
  })

  it('je eine Lektion pro Kernmodul gespielt: reihum aus allen Modulen, das letzte zuerst', () => {
    const p = done(placeAll(), ...core.map((id) => index.modules.get(id)!.lessons[0]))
    const plan = dailyPlan(index, p, allProfiles, t0)
    expect(plan.due).toBe(0)
    expect(plan.queue.length).toBe(NEW_PER_DAY)
    const modules = plan.queue.map(moduleOf)
    // Die ersten Karten kommen aus verschiedenen Modulen, angefangen beim zuletzt erreichten
    const withCards = core.filter((m) =>
      plan.learned.some((id) => !p.reviews[id] && moduleOf(id) === m),
    )
    expect(withCards.length).toBeGreaterThanOrEqual(Math.min(4, core.length))
    const n = Math.min(withCards.length, NEW_PER_DAY)
    expect(modules[0]).toBe(withCards[withCards.length - 1])
    expect(new Set(modules.slice(0, n)).size).toBe(n)
    // Alle neuen Karten stammen aus gespielten Lektionen
    for (const id of plan.queue) expect(fromUnplayedLesson(index, p, id), id).toBe(false)
  })

  it('neue Karten nur aus gespielten Lektionen – nicht aus Lektionen, die per Einstufung erledigt sind', () => {
    const g2 = index.modules.get('g2')!
    const played = index.lessons.get(g2.lessons[2])!
    // Modul 1 per Einstufung, dazu eine Lektion aus Modul 2 gespielt (ohne dass ihre Antworten schon Karten wären)
    const p = done(applyPlacementResult(index, EMPTY_PROGRESS, 'g1', 1).progress, played.id)
    const plan = dailyPlan(index, p, allProfiles, t0)
    const fromPlayed = played.steps
      .flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))
      .filter((id) => plan.learned.includes(id) && !p.reviews[id])
    expect(fromPlayed.length).toBeGreaterThan(0)
    const n = Math.min(fromPlayed.length, plan.queue.length)
    for (const id of plan.queue.slice(0, n)) {
      expect(fromPlayed).toContain(id)
      expect(fromUnplayedLesson(index, p, id), id).toBe(false)
    }
    // Aus Modul 1 (per Einstufung erledigt, keine Lektion gespielt) kommt keine neue Karte
    expect(plan.queue.length).toBe(n)
    for (const id of plan.queue) expect(fromUnplayedLesson(index, p, id), id).toBe(false)
  })

  it('erkennt ungespielte Lektionen – auch bei Prüfungsfragen, die in keiner Lektion stehen', () => {
    const lesson = index.lessons.get(g1.lessons[0])!
    const drillId = lesson.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))[0]
    expect(fromUnplayedLesson(index, EMPTY_PROGRESS, drillId)).toBe(true)
    expect(fromUnplayedLesson(index, done(EMPTY_PROGRESS, lesson.id), drillId)).toBe(false)
    const exam = [...index.drills.values()].find((d) => d.exam && d.id.startsWith(`${lesson.id}-`))!
    expect(fromUnplayedLesson(index, EMPTY_PROGRESS, exam.id)).toBe(true)
    expect(fromUnplayedLesson(index, done(EMPTY_PROGRESS, lesson.id), exam.id)).toBe(false)
    expect(fromUnplayedLesson(index, EMPTY_PROGRESS, 'gibt-es-nicht')).toBe(false)
  })

  it('von der Migration ergänzte Lektionen (attempts: 0) sind erledigt, aber nicht gespielt', () => {
    const lesson = index.lessons.get(g1.lessons[0])!
    const other = index.lessons.get(g1.lessons[1])!
    const inOther = new Set(other.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : [])))
    const drillId = lesson.steps.flatMap((s) =>
      s.kind === 'drill' && !inOther.has(s.drillId) ? [s.drillId] : [],
    )[0]
    const migrated: ProgressState = {
      ...EMPTY_PROGRESS,
      lessons: { [lesson.id]: { completedAt: t0.toISOString(), bestScore: 0, attempts: 0 } },
    }
    expect(lessonPlayed(migrated, lesson.id)).toBe(false)
    expect(lessonPlayed(done(EMPTY_PROGRESS, lesson.id), lesson.id)).toBe(true)
    expect(lessonPlayed(EMPTY_PROGRESS, lesson.id)).toBe(false)
    expect(fromUnplayedLesson(index, migrated, drillId)).toBe(true)
    // Bekannt ist die Übung trotzdem (Modul erledigt) – sie kommt aber hinter die aus gespielten Lektionen
    expect(learnedDrills(index, migrated, allProfiles)).toContain(drillId)
    const p = done(migrated, other.id)
    expect(fromUnplayedLesson(index, p, drillId)).toBe(true)
    const fromOther = [...inOther].filter((id) => !fromUnplayedLesson(index, p, id))
    expect(fromOther.length).toBeGreaterThan(0)
    expect(orderFresh(index, p, [drillId, ...fromOther]).at(-1)).toBe(drillId)
  })
})

describe('Nächster Termin nach dem Drill', () => {
  const lesson = index.lessons.get(g1.lessons[0])!
  const ids = lesson.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))

  it('nur aus Karten, die im Tagesplan vorkommen können', () => {
    const p = applyReviews(
      done(EMPTY_PROGRESS, lesson.id),
      [{ drillId: ids[0], correct: true }],
      t0,
    )
    const due = p.reviews[ids[0]].due
    expect(nextReviewDue(index, p, allProfiles, t0)).toBe(due)
    // Eine Karte einer entfernten Übung, die früher dran wäre, zählt nicht
    const removed = applyReviews(p, [{ drillId: 'gibt-es-nicht', correct: false }], t0)
    expect(removed.reviews['gibt-es-nicht'].due < due).toBe(true)
    expect(nextReviewDue(index, removed, allProfiles, t0)).toBe(due)
    // … ebenso eine Übung, die nicht zum Profil passt
    const special = [...index.drills.values()].find(
      (d) => d.sims?.length && !d.sims.includes('dcs'),
    )
    if (special) {
      const other = applyReviews(p, [{ drillId: special.id, correct: false }], t0)
      expect(nextReviewDue(index, other, { sims: ['dcs'], aircraft: [] }, t0)).toBe(due)
    }
  })

  it('heute, solange noch etwas fällig ist', () => {
    const p = applyReviews(
      done(EMPTY_PROGRESS, lesson.id),
      [{ drillId: ids[0], correct: false }],
      at(-5),
    )
    expect(nextReviewDue(index, p, allProfiles, t0)).toBe(t0.toISOString())
    expect(formatDue(nextReviewDue(index, p, allProfiles, t0)!, t0)).toBe('heute')
  })
})

describe('Serie', () => {
  it('zählt Tage in Folge, reißt bei einer Lücke und merkt sich den Rekord', () => {
    let d = markDailyDone(undefined, t0)
    expect(d).toMatchObject({ streak: 1, best: 1 })
    expect(markDailyDone(d, at(0.1))).toBe(d) // gleicher Tag: unverändert
    d = markDailyDone(d, at(1))
    d = markDailyDone(d, at(2))
    expect(d).toMatchObject({ streak: 3, best: 3 })
    expect(doneToday(d, at(2))).toBe(true)
    expect(currentStreak(d, at(3))).toBe(3) // gestern erledigt – Serie hält noch
    expect(currentStreak(d, at(4))).toBe(0) // Lücke – gerissen
    d = markDailyDone(d, at(5))
    expect(d).toMatchObject({ streak: 1, best: 3 })
  })

  it('formatiert Termine', () => {
    expect(formatDue(t0.toISOString(), t0)).toBe('heute')
    expect(formatDue(at(1).toISOString(), t0)).toBe('morgen')
    expect(formatDue(at(5).toISOString(), t0)).toMatch(/\d+\.\d+\./)
  })
})
