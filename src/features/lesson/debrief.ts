/**
 * Auswertung eines Lektionsdurchgangs fürs Debriefing – reine Funktionen ohne React, damit sie sich testen lassen.
 *
 * - Checkride-Szenarien einer Lektion werten nach der Checkride-Regel (`evaluateCheckride`): bestanden oder nicht,
 *   mit Grenze und kritischen Fehlern – wie der Rang-Checkride, nur mit Hilfen unterwegs.
 * - Szenarien zählen nach Schritten („9 von 10 Schritten ohne Fehler“), nicht als eine „Übung“.
 * - Eine geschaffte Serie zählt voll; nur eine nicht geschaffte Serie zählt anteilig. Fürs Nacharbeiten gilt sie als
 *   richtig beantwortet, auch wenn einzelne Runden falsch waren.
 * - Die Prozentzahl sind Punkte mit Teilpunkten – das Debriefing sagt dazu, wofür es Teilpunkte gab, damit sie nicht
 *   wie ein Widerspruch zur Zählung der vollständig richtigen Übungen wirkt.
 */
import type { PlayStep } from '../../core/content/compact'
import type { ContentIndex } from '../../core/content/index'
import type { CheckrideRule } from '../../core/content/schema'
import { seriesReached, seriesScore, type SeriesSpec } from '../../core/drills/series'
import { t } from '../../core/i18n'
import type { ResolvedScenario, ResolvedScenarioStep } from '../../core/drills/types'
import type { MistakeUpdate, ScenarioFault } from '../../core/progress/mistakes'
import { evaluateCheckride, type StepOutcome } from '../../core/scoring/checkride'

type Rule = Pick<CheckrideRule, 'passScore' | 'noCritical'>

/** Regel für Checkride-Szenarien in Lektionen ohne eigenen Rang-Checkride – wie die Standardwerte im Lehrplan. */
export const LESSON_CHECKRIDE_RULE: Rule = { passScore: 0.8, noCritical: true }

/** Ergebnis gilt als vollständig richtig (Rundung bei Anteilen). */
const FULL = 0.999

/** Ergebnis einer beendeten Serie für die Lektion: geschafft zählt voll, sonst der Anteil richtiger Runden. */
export function seriesResult(spec: SeriesSpec, answers: readonly boolean[]): number {
  return seriesReached(spec, answers) ? 1 : seriesScore(answers)
}

/** Schlüssel einer eigenen Eingabe: der Schritt, bei Serien und eingeschobenen Seiten mit Durchgang. */
export function inputKey(step: number, round?: number): string {
  return round === undefined ? String(step) : `${step}/${round}`
}

/** Eigene Eingabe als Text: Werte (z. B. Bausteine) mit Komma verbunden; anderes zählt nicht. */
export function inputText(answer: unknown): string | undefined {
  if (typeof answer === 'string') return answer
  if (Array.isArray(answer) && answer.every((x) => typeof x === 'string')) return answer.join(', ')
  return undefined
}

/** Checkride-Lektion: Der Titel beginnt mit „Checkride“. */
export function isCheckrideLesson(lesson: { title: string }): boolean {
  return /^Checkride\b/.test(lesson.title.trim())
}

/**
 * Wird das Szenario in Schritt `i` nach der Checkride-Regel gewertet – und nach welcher? Das Szenario eines
 * Rang-Checkrides nach dessen Regel; in einer Checkride-Lektion das erste Szenario nach `LESSON_CHECKRIDE_RULE` (ein
 * weiteres Szenario danach, z. B. derselbe Flug als Lead, ist Übung). Sonst null.
 */
export function checkrideRuleFor(
  index: ContentIndex,
  lesson: { title: string },
  steps: readonly PlayStep[],
  i: number,
): Rule | null {
  const s = steps[i]
  if (s?.kind !== 'scenario') return null
  const ride = index.curriculum.ranks.find((r) => r.checkride?.scenario === s.scenarioId)?.checkride
  if (ride) return { passScore: ride.passScore, noCritical: ride.noCritical }
  if (!isCheckrideLesson(lesson)) return null
  return steps.findIndex((x) => x.kind === 'scenario') === i ? LESSON_CHECKRIDE_RULE : null
}

// ---------------------------------------------------------------------------
// Was ein Szenario im Lektionsspieler meldet
// ---------------------------------------------------------------------------

/** Funkspruch eines Schritts samt dem, was gesagt wurde (`text` wie getippt, `shown` gesprochen in Worten). */
export type ScenarioStepOutcome = StepOutcome & {
  call?: NonNullable<StepOutcome['call']> & { text?: string; shown?: string }
}

/**
 * Was ein Szenario beim Abschluss je Schritt meldet: das Ergebnis (0–1) der Schritte mit Antwort und was getan wurde
 * (Funkgerät, Funkspruch) – für die Checkride-Regel und die Zählung der Schritte.
 */
export interface ScenarioRunDetail {
  results: Record<number, number>
  outcomes: Record<number, ScenarioStepOutcome>
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isIndex = (k: string) => /^\d+$/.test(k)

/**
 * Prüft, was das Szenario beim Abschluss mitgibt. Ohne brauchbare Angaben: undefined – dann zählt im Debriefing nur das
 * Ergebnis des Szenarios.
 */
export function readScenarioDetail(v: unknown): ScenarioRunDetail | undefined {
  if (!isObject(v) || !isObject(v.results) || !isObject(v.outcomes)) return undefined
  const results: Record<number, number> = {}
  for (const [k, x] of Object.entries(v.results))
    if (isIndex(k) && typeof x === 'number' && Number.isFinite(x)) results[Number(k)] = x
  const outcomes: Record<number, ScenarioStepOutcome> = {}
  for (const [k, x] of Object.entries(v.outcomes)) {
    if (!isIndex(k) || !isObject(x)) continue
    const o: ScenarioStepOutcome = {}
    if (typeof x.tune === 'boolean') o.tune = x.tune
    const c = x.call
    if (
      isObject(c) &&
      typeof c.correct === 'boolean' &&
      typeof c.score === 'number' &&
      typeof c.silent === 'boolean'
    ) {
      o.call = { correct: c.correct, score: c.score, silent: c.silent }
      // Die Bewertung im Einzelnen nur, wenn sie die Teile des Funkspruchs enthält (für die Pflichtteile)
      if (isObject(c.detail) && Array.isArray(c.detail.slots))
        o.call.detail = c.detail as unknown as NonNullable<StepOutcome['call']>['detail']
      if (typeof c.text === 'string') o.call.text = c.text
      if (typeof c.shown === 'string') o.call.shown = c.shown
    }
    outcomes[Number(k)] = o
  }
  return { results, outcomes }
}

// ---------------------------------------------------------------------------
// Ein Szenario zusammengefasst
// ---------------------------------------------------------------------------

export interface ScenarioVerdict {
  passed: boolean
  passScore: number
  noCritical: boolean
  critical: { step: number; stage: string; reason: string }[]
}

/** Ein gespieltes Szenario fürs Debriefing – nur einfache Werte, damit es im History-Eintrag mitreisen kann. */
export interface ScenarioSummary {
  scenarioId: string
  title: string
  score: number
  /** Schritte, nach denen gefragt war, und davon ohne Fehler. Fehlt, wenn das Szenario nur sein Ergebnis gemeldet hat. */
  steps?: { clean: number; total: number }
  /** Fehlerhafte Schritte (Debriefing, Nacharbeiten). Fehlt wie `steps`. */
  faults?: ScenarioFault[]
  /** Checkride-Szenario: Urteil nach der Checkride-Regel. */
  checkride?: ScenarioVerdict
}

/** Schritte, nach denen gefragt ist: Funkgerät, Funkspruch, Schweigen, Mitschrift oder Vorbereitung. */
const asksAnswer = (st: ResolvedScenarioStep) => !!(st.you || st.silence || st.decode || st.form)
const asked = (st: ResolvedScenarioStep) => !!st.tune || asksAnswer(st)

function stepClean(st: ResolvedScenarioStep, i: number, d: ScenarioRunDetail): boolean {
  return (
    (!st.tune || d.outcomes[i]?.tune === true) && (!asksAnswer(st) || (d.results[i] ?? 0) >= FULL)
  )
}

/** Anteil 0–1 als ganze Prozentzahl. */
const pct = (x: number) => Math.round(x * 100)

/** Der Funkspruch als Text, ohne optionale Teile (wie in den Fehlerlisten des Szenarios). */
const modelCall = (st: ResolvedScenarioStep) =>
  (st.you?.transmission.segments ?? [])
    .filter((s) => !s.optional)
    .map((s) => s.text)
    .join(', ')

function faultOf(
  st: ResolvedScenarioStep,
  i: number,
  d: ScenarioRunDetail,
  critical: readonly string[],
): ScenarioFault {
  const o = d.outcomes[i]
  const result = d.results[i]
  const tuneWrong = !!st.tune && o?.tune !== true
  const reasons: string[] = [...critical]
  if (!critical.length) {
    if (tuneWrong && st.tune)
      reasons.push(
        o?.tune === false
          ? t('learn.debrief.wrongFrequency', st.tune.name)
          : t('learn.debrief.notTuned', st.tune.name),
      )
    if (asksAnswer(st) && (result ?? 0) < FULL) {
      const call = o?.call
      if (result === undefined && !call) reasons.push(t('learn.debrief.noAnswer'))
      else if (st.silence) reasons.push(t('learn.debrief.silenceExpected'))
      else if (st.you && call?.silent) reasons.push(t('learn.debrief.callExpected'))
      else if (st.you) reasons.push(t('learn.debrief.callPartly', pct(result ?? 0)))
      else if (st.decode) reasons.push(t('learn.debrief.decodePartly', pct(result ?? 0)))
      else if (st.form) reasons.push(t('learn.debrief.formPartly'))
    }
  }
  const solution = [
    tuneWrong && st.tune
      ? t('learn.debrief.tuneSolution', st.tune.name, st.tune.freq, st.tune.channel)
      : '',
    st.you ? modelCall(st) : st.silence ? t('learn.debrief.silenceSolution') : '',
  ].filter(Boolean)
  const fault: ScenarioFault = { step: i, stage: st.stage }
  if (reasons.length) fault.reason = reasons.join(' · ')
  const call = o?.call
  const answer =
    call && (st.you || st.silence) ? (call.silent ? '' : (call.shown ?? call.text)) : undefined
  if (answer !== undefined) fault.answer = answer
  if (solution.length) fault.solution = solution.join(' · ')
  return fault
}

/**
 * Ein gespieltes Szenario zusammenfassen: Schritte ohne Fehler, fehlerhafte Schritte und – mit `rule` – das Urteil
 * nach der Checkride-Regel. Ohne `detail` (das Szenario meldet nur sein Ergebnis) entscheidet allein die Grenze.
 */
export function summarizeScenario(
  scenario: ResolvedScenario,
  score: number,
  detail?: ScenarioRunDetail,
  rule?: Rule | null,
): ScenarioSummary {
  const summary: ScenarioSummary = { scenarioId: scenario.id, title: scenario.title, score }
  const verdict = rule
    ? detail
      ? evaluateCheckride(scenario, score, detail.outcomes, rule)
      : { passed: score >= rule.passScore - 1e-9, passScore: rule.passScore, critical: [] }
    : null
  if (rule && verdict) {
    summary.checkride = {
      passed: verdict.passed,
      passScore: verdict.passScore,
      noCritical: rule.noCritical,
      critical: verdict.critical.map((c) => ({ step: c.step, stage: c.stage, reason: c.reason })),
    }
  }
  if (detail) {
    const steps = scenario.steps.map((st, i) => ({ st, i })).filter(({ st }) => asked(st))
    const faulty = steps.filter(({ st, i }) => !stepClean(st, i, detail))
    // Ein kritischer Fehler in einem sonst vollen Schritt (z. B. Pflichtteil in falscher Form) bleibt ein Fehler
    const criticalAt = (i: number) =>
      (verdict?.critical ?? []).filter((c) => c.step === i).map((c) => c.reason)
    const extra = steps.filter(({ i }) => !faulty.some((f) => f.i === i) && criticalAt(i).length)
    summary.steps = { clean: steps.length - faulty.length - extra.length, total: steps.length }
    summary.faults = [...faulty, ...extra]
      .sort((a, b) => a.i - b.i)
      .map(({ st, i }) => faultOf(st, i, detail, criticalAt(i)))
  }
  return summary
}

/** Urteil der Lektion nach der Checkride-Regel: bestanden, wenn jedes Checkride-Szenario bestanden ist; ohne: undefined. */
export function lessonCheckridePassed(summaries: readonly ScenarioSummary[]): boolean | undefined {
  const rides = summaries.filter((s) => s.checkride)
  return rides.length ? rides.every((s) => s.checkride!.passed) : undefined
}

/**
 * Fehlerhafte Schritte eines Checkride-Szenarios für die Liste zum Nacharbeiten. Ohne Schrittangaben, aber nicht voll
 * oder nicht bestanden: das Szenario als Ganzes (ohne Schritt).
 */
export function checkrideFaults(s: ScenarioSummary): ScenarioFault[] {
  if (!s.checkride) return []
  if (s.faults) return s.faults
  return s.score < FULL || !s.checkride.passed
    ? [
        {
          stage: s.title,
          reason: t('learn.debrief.belowLimit', pct(s.score), pct(s.checkride.passScore)),
        },
      ]
    : []
}

// ---------------------------------------------------------------------------
// Zählung und Punkte
// ---------------------------------------------------------------------------

/** Übungen (ohne Szenarien und eingeschobene Seiten): vollständig richtig von gespielt. */
export function drillCount(
  steps: readonly PlayStep[],
  counted: readonly number[],
  results: Record<number, number>,
): { right: number; total: number } {
  const drills = counted.filter((i) => steps[i]?.kind === 'drill')
  return { right: drills.filter((i) => (results[i] ?? 0) >= FULL).length, total: drills.length }
}

/**
 * Hinweis zur Prozentzahl, wenn sie Teilpunkte enthält – sonst null. Teilpunkte gibt es für Szenarien (Anteil der
 * Schritte) und nicht geschaffte Serien (Anteil der Runden); alles andere ist ganz oder gar nicht richtig.
 */
export function pointsNote(
  steps: readonly PlayStep[],
  counted: readonly number[],
  results: Record<number, number>,
): string | null {
  const partial = counted.filter((i) => {
    const r = results[i] ?? 0
    return r > 0 && r < FULL
  })
  if (!partial.length) return null
  return t(
    'learn.debrief.pointsNote',
    partial.some((i) => steps[i]?.kind === 'scenario'),
    partial.some((i) => steps[i]?.kind === 'drill'),
  )
}

/**
 * Zum Nacharbeiten nach einer Lektion: Die falschen Übungen des Debriefings (ohne Szenarien, Aufwärmen und Kurz-Check)
 * kommen auf die Liste, richtig beantwortete fallen herunter. Eine Serie zählt mit ihrem Ergebnis – geschafft gilt als
 * richtig, auch wenn einzelne Runden falsch waren; nicht geschafft als falsch. Falsch gewinnt (`applyMistakes`). Zur
 * falschen Übung die eigene Eingabe (bei Serien die des ersten falschen Durchgangs) und die Musterlösung desselben
 * Durchgangs, wenn die Übung die Eingabe gemeldet hat.
 */
export function lessonMistakeUpdate(run: {
  lessonId: string
  steps: readonly PlayStep[]
  counted: readonly number[]
  results: Record<number, number>
  rounds: Record<number, readonly boolean[]>
  inputs: Record<string, string>
  /** Richtig beantwortete Übungen der Lektion (auch Aufwärmen und Kurz-Check, eine Serie mit dem ersten Durchgang). */
  answeredRight: readonly string[]
  /** Musterlösung eines Durchgangs als Text (Einzelübung: Durchgang 0). */
  solutionAt: (step: number, round: number) => string | undefined
}): MistakeUpdate {
  const { steps, counted, results, rounds, inputs } = run
  const wrong = counted.flatMap((i) => {
    const s = steps[i]
    if (s?.kind !== 'drill' || (results[i] ?? 0) >= FULL) return []
    const round = s.series ? (rounds[i] ?? []).findIndex((c) => !c) : -1
    const answer = inputs[s.series && round >= 0 ? inputKey(i, round) : inputKey(i)]
    const solution = answer !== undefined ? run.solutionAt(i, Math.max(round, 0)) : undefined
    return [{ drillId: s.drillId, lesson: run.lessonId, answer, solution }]
  })
  const reached = counted.flatMap((i) => {
    const s = steps[i]
    return s?.kind === 'drill' && s.series && (results[i] ?? 0) >= FULL ? [s.drillId] : []
  })
  return { correct: [...run.answeredRight, ...reached], wrong }
}

/** „9 von 10 Schritten ohne Fehler“ – oder nur das Ergebnis, wenn das Szenario keine Schritte gemeldet hat. */
export function scenarioCountText(s: ScenarioSummary): string {
  if (!s.steps) return t('learn.debrief.points', pct(s.score))
  return t('learn.debrief.stepsClean', s.steps.clean, s.steps.total)
}

// ---------------------------------------------------------------------------
// Gespeichert im History-Eintrag
// ---------------------------------------------------------------------------

const str = (v: unknown): v is string => typeof v === 'string'

/** Liest eine gespeicherte Zusammenfassung; was nicht passt, ergibt null. */
export function readScenarioSummary(v: unknown): ScenarioSummary | null {
  if (
    !isObject(v) ||
    !str(v.scenarioId) ||
    !str(v.title) ||
    typeof v.score !== 'number' ||
    !Number.isFinite(v.score)
  )
    return null
  const s: ScenarioSummary = { scenarioId: v.scenarioId, title: v.title, score: v.score }
  const steps = v.steps
  if (isObject(steps) && Number.isInteger(steps.clean) && Number.isInteger(steps.total))
    s.steps = { clean: steps.clean as number, total: steps.total as number }
  if (Array.isArray(v.faults)) {
    s.faults = v.faults.flatMap((f): ScenarioFault[] => {
      if (!isObject(f) || !str(f.stage)) return []
      const out: ScenarioFault = { stage: f.stage }
      if (Number.isInteger(f.step)) out.step = f.step as number
      if (str(f.reason)) out.reason = f.reason
      if (str(f.answer)) out.answer = f.answer
      if (str(f.solution)) out.solution = f.solution
      return [out]
    })
  }
  const c = v.checkride
  if (
    isObject(c) &&
    typeof c.passed === 'boolean' &&
    typeof c.passScore === 'number' &&
    typeof c.noCritical === 'boolean' &&
    Array.isArray(c.critical)
  ) {
    s.checkride = {
      passed: c.passed,
      passScore: c.passScore,
      noCritical: c.noCritical,
      critical: c.critical.flatMap((x) =>
        isObject(x) && Number.isInteger(x.step) && str(x.stage) && str(x.reason)
          ? [{ step: x.step as number, stage: x.stage, reason: x.reason }]
          : [],
      ),
    }
  }
  return s
}
