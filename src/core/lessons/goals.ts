/**
 * Lernziele einer Lektion: zwei bis drei Sätze aus Sicht des Lernenden, am Lektionsanfang gezeigt und im Debriefing
 * abgehakt. Ein Ziel mit Zuordnung (`steps`) gilt als erreicht, wenn die zugeordneten Übungen und Szenarien im Schnitt
 * mindestens `GOAL_REACHED` ergeben und kein zugeordneter Checkride durchgefallen ist. Ohne Zuordnung entscheidet das
 * Ergebnis der Lektion nach derselben Grenze.
 */
import type { PlayStep } from '../content/compact'
import type { LessonStep } from '../content/index'
import { GOALS_MAX, GOALS_MIN, type LessonGoal } from '../content/schema'

/** Anteil, ab dem ein Ziel als erreicht gilt – wie die Grenze eines Checkrides in einer Lektion. */
export const GOAL_REACHED = 0.8

/** erreicht · noch üben · in diesem Durchgang nicht gespielt (z. B. Einstieg mitten in der Lektion). */
export type GoalStatus = 'reached' | 'practice' | 'open'

export interface GoalResult {
  text: string
  status: GoalStatus
}

interface GoalLesson {
  goals?: readonly LessonGoal[]
  steps: readonly LessonStep[]
}

/** IDs der Übungen und Szenarien einer Lektion; bei einer Szenario-Auswahl alle zur Auswahl. */
export function lessonStepIds(lesson: Pick<GoalLesson, 'steps'>): Set<string> {
  const ids = new Set<string>()
  for (const s of lesson.steps) {
    if (s.kind === 'drill') ids.add(s.drillId)
    else if (s.kind === 'scenario')
      for (const x of s.pick?.length ? s.pick : [s.scenarioId]) ids.add(x)
  }
  return ids
}

/** Was mit den Lernzielen einer Lektion nicht stimmt: Anzahl und Zuordnungen, die nicht zu dieser Lektion gehören. */
export function goalProblems(lesson: GoalLesson): string[] {
  const goals = lesson.goals ?? []
  const problems: string[] = []
  if (goals.length < GOALS_MIN || goals.length > GOALS_MAX)
    problems.push(`${goals.length} Lernziele – erwartet ${GOALS_MIN} bis ${GOALS_MAX}`)
  const ids = lessonStepIds(lesson)
  goals.forEach((g, k) => {
    for (const s of g.steps ?? [])
      if (!ids.has(s))
        problems.push(`Lernziel ${k + 1}: „${s}“ ist keine Übung und kein Szenario dieser Lektion`)
  })
  return problems
}

/**
 * Zugeordnete IDs eines Ziels. Nennt es eines der Szenarien einer Auswahl (`::scenario{pick=…}`), zählt jedes davon –
 * gespielt wird je Durchlauf nur eines.
 */
function goalIds(lesson: Pick<GoalLesson, 'steps'>, goal: LessonGoal): Set<string> {
  const ids = new Set(goal.steps ?? [])
  for (const s of lesson.steps) {
    if (s.kind === 'scenario' && s.pick?.some((x) => ids.has(x))) for (const x of s.pick) ids.add(x)
  }
  return ids
}

const stepId = (s: PlayStep | undefined): string | undefined =>
  s?.kind === 'drill' ? s.drillId : s?.kind === 'scenario' ? s.scenarioId : undefined

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

/**
 * Lernziele im Debriefing abhaken.
 * - `steps`, `counted`, `results`: wie im Lektionsspieler – die gespielten Schritte, die gewerteten davon (Übungen und
 *   Szenarien ab dem Einstieg) und das Ergebnis je Schritt (0–1).
 * - `failedRide`: Ist das Szenario in diesem Schritt ein Checkride, der nicht bestanden ist?
 */
export function evaluateGoals(run: {
  lesson: GoalLesson
  steps: readonly PlayStep[]
  counted: readonly number[]
  results: Record<number, number>
  failedRide?: (step: number) => boolean
}): GoalResult[] {
  const { lesson, steps, counted, results } = run
  const failed = (i: number) => run.failedRide?.(i) ?? false
  const judge = (at: readonly number[]): GoalStatus => {
    const score = at.length ? mean(at.map((i) => results[i] ?? 0)) : 1
    return score >= GOAL_REACHED - 1e-9 && !at.some(failed) ? 'reached' : 'practice'
  }
  return (lesson.goals ?? []).map((goal) => {
    if (!goal.steps?.length) return { text: goal.text, status: judge(counted) }
    const ids = goalIds(lesson, goal)
    const at = counted.filter((i) => {
      const id = stepId(steps[i])
      return id !== undefined && ids.has(id)
    })
    return { text: goal.text, status: at.length ? judge(at) : 'open' }
  })
}

/** Seite, auf der die Lernziele stehen: die erste Seite der Lektion selbst (nach einem Aufwärmen davor). */
export function goalsIntroStep(steps: readonly PlayStep[]): number {
  const i = steps.findIndex((s) => !(s.kind === 'practice' && s.mode === 'warmup'))
  return i < 0 ? 0 : i
}
