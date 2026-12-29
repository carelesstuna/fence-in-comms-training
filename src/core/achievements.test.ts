/**
 * Tests für Abzeichen: Zähler, Regeln, Vergabe und Validator.
 */
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { contentResult } from '../content'
import {
  applyEvent,
  awardAchievements,
  EMPTY_STATS,
  MATURE_DAYS,
  ruleProgress,
} from './progress/achievements'
import {
  applyCheckrideResult,
  applyExamResult,
  applyLessonResult,
  applyPlacementResult,
  EMPTY_PROGRESS,
  type ProgressState,
} from './progress/progress'
import { markDailyDone, type ReviewCard } from './progress/review'
import { buildMiniContent, miniContentFiles } from './test-fixtures/mini-content'

const index = contentResult.index!

describe('Zähler', () => {
  it('zählt nur Richtiges – sauber heißt richtig und ohne überflüssiges Wort', () => {
    let s = applyEvent(undefined, { kind: 'call', correct: true, clean: true })
    s = applyEvent(s, { kind: 'call', correct: true, clean: false })
    s = applyEvent(s, { kind: 'call', correct: false, clean: false })
    s = applyEvent(s, { kind: 'silence', correct: true })
    s = applyEvent(s, { kind: 'silence', correct: false })
    s = applyEvent(s, { kind: 'tune', correct: true })
    s = applyEvent(s, { kind: 'scenario', score: 1 })
    s = applyEvent(s, { kind: 'scenario', score: 0.9 })
    expect(s).toEqual({
      correctCalls: 2,
      cleanCalls: 1,
      silences: 1,
      tunes: 1,
      perfectScenarios: 1,
    })
    expect(EMPTY_STATS.correctCalls).toBe(0) // unverändert
  })

  it('der Funk-Drill zählt Tage insgesamt', () => {
    let d = markDailyDone(undefined, new Date(2026, 10, 1))
    d = markDailyDone(d, new Date(2026, 10, 1, 20))
    d = markDailyDone(d, new Date(2026, 10, 5))
    expect(d).toMatchObject({ days: 2, streak: 1, best: 1 })
  })
})

describe('Regeln und Vergabe', () => {
  it('Inhalte: Abzeichen vorhanden, IDs eindeutig', () => {
    expect(index.achievements.length).toBeGreaterThan(10)
    expect(new Set(index.achievements.map((a) => a.id)).size).toBe(index.achievements.length)
  })

  it('Zähl-Regeln zeigen den Stand, auch über dem Ziel nur bis zum Ziel', () => {
    const p: ProgressState = { ...EMPTY_PROGRESS, stats: { ...EMPTY_STATS, cleanCalls: 7 } }
    expect(ruleProgress(index, p, { cleanCalls: 10 })).toEqual({
      done: false,
      current: 7,
      target: 10,
    })
    expect(
      ruleProgress(index, { ...p, stats: { ...EMPTY_STATS, cleanCalls: 12 } }, { cleanCalls: 10 }),
    ).toEqual({ done: true, current: 10, target: 10 })
  })

  it('Module, Einstufung, Rang, Serie, Langzeitgedächtnis', () => {
    const placed = applyPlacementResult(index, EMPTY_PROGRESS, 'g1', 1).progress
    expect(ruleProgress(index, placed, { module: 'g1' }).done).toBe(true)
    expect(ruleProgress(index, placed, { placement: true }).done).toBe(true)
    expect(ruleProgress(index, EMPTY_PROGRESS, { placement: true }).done).toBe(false)

    expect(ruleProgress(index, EMPTY_PROGRESS, { rank: 'cadet' }).done).toBe(true)
    const wingman = index.curriculum.ranks[1]
    const enough = { ...EMPTY_PROGRESS, xp: wingman.xp }
    const promoted = wingman.checkride ? applyCheckrideResult(enough, wingman.id, 1, true) : enough
    expect(ruleProgress(index, promoted, { rank: wingman.id }).done).toBe(true)

    expect(
      ruleProgress(index, { ...EMPTY_PROGRESS, daily: { streak: 0, best: 7 } }, { streak: 7 }).done,
    ).toBe(true)

    const card = (days: number) => ({ scheduled_days: days }) as ReviewCard
    const reviews = { a: card(MATURE_DAYS), b: card(MATURE_DAYS - 1), c: card(40) }
    expect(ruleProgress(index, { ...EMPTY_PROGRESS, reviews }, { matureCards: 3 })).toEqual({
      done: false,
      current: 2,
      target: 3,
    })
  })

  it('Modulprüfungen zählen nur bestandene, je Modul einmal', () => {
    expect(ruleProgress(index, EMPTY_PROGRESS, { exams: 2 })).toEqual({
      done: false,
      current: 0,
      target: 2,
    })
    const failed = applyExamResult(index, EMPTY_PROGRESS, 'g1', 0.5)
    expect(failed.passed).toBe(false)
    expect(ruleProgress(index, failed.progress, { exams: 1 })).toEqual({
      done: false,
      current: 0,
      target: 1,
    })
    const once = applyExamResult(index, failed.progress, 'g1', 1)
    const twice = applyExamResult(index, once.progress, 'g1', 1) // dieselbe Prüfung noch einmal bestanden
    expect(ruleProgress(index, twice.progress, { exams: 2 })).toEqual({
      done: false,
      current: 1,
      target: 2,
    })
    const both = applyExamResult(index, twice.progress, 'g2', 1)
    expect(ruleProgress(index, both.progress, { exams: 2 })).toEqual({
      done: true,
      current: 2,
      target: 2,
    })
  })

  it('Prüfungen alter Module (vor dem Umbau des Lehrplans) zählen nicht mehr mit', () => {
    const old = {
      at: '2026-11-01T10:00:00.000Z',
      score: 1,
      bestScore: 1,
      attempts: 1,
      passed: true,
    }
    const p: ProgressState = { ...EMPTY_PROGRESS, exams: { m1: old, m2: old, m3: old, m4: old } }
    expect(ruleProgress(index, p, { exams: 1 })).toEqual({ done: false, current: 0, target: 1 })
    const now = applyExamResult(index, p, 'g1', 1).progress
    expect(ruleProgress(index, now, { exams: 2 })).toEqual({ done: false, current: 1, target: 2 })
  })

  it('Modul-Abzeichen: neue Module, alte IDs', () => {
    const rule = (id: string) => index.achievements.find((a) => a.id === id)!.rule
    expect(rule('grundausbildung')).toEqual({ lesson: 'g1-checkride' })
    expect(rule('bodenpersonal')).toEqual({ module: 'g2' })
    expect(rule('comm-plan')).toEqual({ module: 'g4' })
  })

  it('Erste Platzrunde erst nach dem selbst geflogenen Checkride – nicht per Einstufung oder Prüfung', () => {
    const got = (p: ProgressState) => awardAchievements(index, p).newly.map((a) => a.id)
    const placed = applyPlacementResult(index, EMPTY_PROGRESS, 'g1', 1).progress
    const examined = applyExamResult(index, EMPTY_PROGRESS, 'g1', 1).progress
    expect(got(placed)).not.toContain('grundausbildung')
    expect(got(examined)).not.toContain('grundausbildung')
    // Von der Migration ergänzt (nie gespielt) zählt nicht
    const migrated = {
      ...examined,
      lessons: { 'g1-checkride': { completedAt: '', bestScore: 0, attempts: 0 } },
    }
    expect(ruleProgress(index, migrated, { lesson: 'g1-checkride' }).done).toBe(false)
    const flown = applyLessonResult(index, examined, 'g1-checkride', 0.9).progress
    expect(got(flown)).toContain('grundausbildung')
  })

  it('Modul-Abzeichen nennen nur den Stoff – wer selbst geflogen sein muss, hängt am Checkride', () => {
    // Ein Modul gilt auch per Einstufung oder Prüfung als erledigt; dann hat man nichts selbst angesagt oder gefunkt
    const claims = /selbst|angesagt|gefunkt|geflogen|auseinandergehalten|sauber/i
    for (const a of index.achievements) {
      if (a.rule.module) expect(a.description, a.id).not.toMatch(claims)
      if (a.rule.lesson) expect(index.lessons.has(a.rule.lesson), a.id).toBe(true)
    }
  })

  it('Abzeichen für die Modulprüfung: Geprüft nach der ersten, die zweite erst nach allen', () => {
    const first = applyExamResult(index, EMPTY_PROGRESS, 'g1', 1).progress
    const got = awardAchievements(index, first).newly.map((a) => a.id)
    expect(got).toContain('geprueft')
    expect(got).not.toContain('alle-pruefungen')
    const modules = index.curriculum.modules.filter((m) => m.exam).map((m) => m.id)
    const all = modules.reduce((p, id) => applyExamResult(index, p, id, 1).progress, EMPTY_PROGRESS)
    expect(awardAchievements(index, all).newly.map((a) => a.id)).toContain('alle-pruefungen')
    // Das Ziel im Abzeichen entspricht der Zahl der Module mit Prüfung
    const rule = index.achievements.find((a) => a.id === 'alle-pruefungen')!.rule
    expect(rule.exams).toBe(modules.length)
  })

  it('vergibt jedes Abzeichen genau einmal und meldet nur die neuen', () => {
    const lessonId = index.modules.get('g1')!.lessons[0]
    const p: ProgressState = {
      ...EMPTY_PROGRESS,
      lessons: { [lessonId]: { completedAt: '', bestScore: 1, attempts: 1 } },
    }
    const first = awardAchievements(index, p, new Date('2026-11-20T10:00:00Z'))
    expect(first.newly.map((a) => a.id)).toContain('erste-lektion')
    expect(first.progress.achievements['erste-lektion']).toEqual({ at: '2026-11-20T10:00:00.000Z' })
    const again = awardAchievements(index, first.progress)
    expect(again.newly).toEqual([])
    expect(again.progress).toBe(first.progress)
    expect(awardAchievements(index, EMPTY_PROGRESS).newly).toEqual([])
  })

  it('alter Fortschritt ohne stats/achievements bricht nichts', () => {
    const old = {
      xp: 0,
      lessons: {},
      placements: {},
      checkrides: {},
      reviews: {},
      daily: { streak: 0, best: 0 },
      hangarSeen: [],
    } as unknown as ProgressState
    expect(() => awardAchievements(index, old)).not.toThrow()
    expect(ruleProgress(index, old, { correctCalls: 1 })).toEqual({
      done: false,
      current: 0,
      target: 1,
    })
  })
})

describe('Validator', () => {
  it('genau eine Bedingung, Modul, Lektion und Rang müssen existieren, IDs eindeutig', () => {
    // Am kleinen Testinhalt (test-fixtures/mini-content.ts); dort gibt es das Abzeichen „erste-lektion“
    const list = parse(miniContentFiles()['content/achievements.yaml'])
    list.push(
      { id: 'zz-zwei', title: 'T', description: 'D', icon: '⭐', rule: { lessons: 1, xp: 5 } },
      { id: 'zz-modul', title: 'T', description: 'D', icon: '⭐', rule: { module: 'm99' } },
      { id: 'zz-rang', title: 'T', description: 'D', icon: '⭐', rule: { rank: 'admiral' } },
      { id: 'erste-lektion', title: 'T', description: 'D', icon: '⭐', rule: { lessons: 2 } },
      { id: 'zz-pruefungen', title: 'T', description: 'D', icon: '⭐', rule: { exams: 99 } },
      {
        id: 'zz-lektion',
        title: 'T',
        description: 'D',
        icon: '⭐',
        rule: { lesson: 'gibt-es-nicht' },
      },
    )
    const msgs = buildMiniContent({ 'content/achievements.yaml': list })
      .errors.map((e) => e.message)
      .join('\n')
    expect(msgs).toContain('rule braucht genau eine Bedingung')
    // Ein Schemafehler bricht die ganze Datei ab – die Querverweise prüfen wir ohne ihn
    list.splice(
      list.findIndex((a: { id: string }) => a.id === 'zz-zwei'),
      1,
    )
    const msgs2 = buildMiniContent({ 'content/achievements.yaml': list })
      .errors.map((e) => e.message)
      .join('\n')
    expect(msgs2).toContain('zz-modul: Modul "m99" existiert nicht')
    expect(msgs2).toContain('zz-rang: Rang "admiral" existiert nicht')
    expect(msgs2).toContain('Abzeichen "erste-lektion" kommt doppelt vor')
    expect(msgs2).toMatch(
      /zz-pruefungen: 99 Modulprüfungen verlangt, aber nur \d+ Module haben eine/,
    )
    expect(msgs2).toContain('zz-lektion: Lektion "gibt-es-nicht" existiert nicht')
  })
})
