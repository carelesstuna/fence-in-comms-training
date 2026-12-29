/**
 * Checkride-Auswertung: Ergebnis gegen Bestehensgrenze und kritische Fehler.
 *
 * Kritisch ist
 *  - ein fehlender oder falscher Pflichtteil (Segment mit `critical: true`) in einem eigenen Funkspruch,
 *  - jeder Fehler in einem Schritt mit `critical: true` (Frequenz, Funkspruch oder Schweigen).
 * Nie kritisch ist ein richtiger Wert in der falschen Schreibweise (Ziffern getippt statt Worten) – das kostet nur Punkte.
 *
 * Beim Mitschreiben und beim Readback ist das Funk-Log zugeklappt (`copyStep`): Wiedergegeben wird, was man gehört hat.
 * „Say again“ klappt es für den Schritt wieder auf und kostet `SAY_AGAIN_PENALTY` vom Ergebnis.
 */
import type { CheckrideRule, Role } from '../content/schema'
import { t } from '../i18n'
import type { ResolvedScenario, ResolvedSegment, ResolvedTransmission } from '../drills/types'
import type { CallScore } from './score'

/** Was der Nutzer in einem Schritt getan hat. */
export interface StepOutcome {
  /** Funkgerät richtig eingestellt? (nur bei tune-Schritten) */
  tune?: boolean
  /** Funkspruch oder Schweigen (nur bei Schritten mit you oder silence). */
  call?: { correct: boolean; score: number; silent: boolean; detail?: CallScore }
  /** „Say again“: Das zugeklappte Funk-Log wurde in diesem Schritt wieder aufgeklappt. */
  sayAgain?: boolean
}

export interface CriticalError {
  step: number
  stage: string
  reason: string
}

export interface CheckrideResult {
  passed: boolean
  /** Ergebnis nach dem Abzug für „say again“. */
  score: number
  passScore: number
  critical: CriticalError[]
  /** Schritte mit „say again“. */
  sayAgain: number[]
  /** Abzug dafür (in `score` schon abgezogen). */
  deduction: number
}

/** Abzug vom Ergebnis je Schritt mit „say again“ (zwei Prozentpunkte). */
export const SAY_AGAIN_PENALTY = 0.02

/** Mitschrift (9-Line/5-Line) oder Readback. */
export type CopyKind = 'decode' | 'readback'

/** Rollen, an denen man erkennt, wer spricht – sie zählen beim Readback nicht. */
const WHO: ReadonlySet<Role> = new Set(['addressee', 'callsign'])
/** Rollen, die eine Gegenstelle vorgibt und im Readback zurückhört. */
const READBACK_ROLES: ReadonlySet<Role> = new Set(['value', 'position', 'instruction', 'info'])
const NUMBER_WORDS = new Set(
  (
    'zero one two three four five six seven eight nine niner ten eleven twelve thirteen fourteen fifteen sixteen ' +
    'seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand point decimal'
  ).split(' '),
)
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9']+/g, ' ')
    .trim()
const words = (s: string) => (s ? s.split(' ') : [])
/** Die Zahlwörter eines Texts als Folge („niner“ = „nine“). */
const numbers = (s: string) =>
  words(norm(s))
    .filter((w) => NUMBER_WORDS.has(w) || /^\d+$/.test(w))
    .map((w) => (w === 'niner' ? 'nine' : w))
    .join(' ')
/** `inner` steht als ganze Wörter in `outer`. */
const containsWords = (outer: string, inner: string) =>
  inner.length > 0 && ` ${outer} `.includes(` ${inner} `)

/** Wiederholt dieser eigene Teil etwas, das eine Gegenstelle gesagt hat (Wortlaut ab zwei Wörtern oder ab zwei Zahlwörtern)? */
function repeats(seg: ResolvedSegment, heard: readonly ResolvedTransmission[]): boolean {
  if (!READBACK_ROLES.has(seg.role)) return false
  const mine = [seg.text, ...(seg.alt ?? [])].map(norm)
  const digits = numbers(seg.text)
  return heard.some(
    (t) =>
      !t.you &&
      t.segments.some((s) => {
        if (WHO.has(s.role)) return false
        const said = norm(s.text)
        if (mine.some((m) => words(m).length >= 2 && containsWords(said, m))) return true
        return words(digits).length >= 2 && containsWords(numbers(s.text), digits)
      }),
  )
}

/** Schritt mit eigener Antwort (Funkspruch, Schweigen, Mitschrift, Formular). */
const answers = (st: ResolvedScenario['steps'][number]) =>
  !!st.you || st.silence || !!st.decode || !!st.form

/**
 * Gibt man in diesem Schritt wieder, was vorher auf der Frequenz kam? Dann ist das Funk-Log im Checkride zugeklappt.
 *  - Mitschrift: ein Schritt mit `decode` (9-Line/5-Line).
 *  - Readback: Die Gegenstelle antwortet „readback correct“, oder mindestens zwei Teile des eigenen Funkspruchs
 *    wiederholen, was Gegenstellen seit der letzten eigenen Antwort gesagt haben – in früheren Schritten. Was im selben
 *    Schritt kommt, hört man gerade erst; das bleibt sichtbar.
 */
export function copyStep(scenario: ResolvedScenario, i: number): CopyKind | null {
  const st = scenario.steps[i]
  if (!st) return null
  if (st.decode) return 'decode'
  if (!st.you) return null
  if (st.reply.some((t) => t.segments.some((s) => norm(s.text) === 'readback correct')))
    return 'readback'
  const heard: ResolvedTransmission[] = []
  for (let j = i - 1; j >= 0; j--) {
    const before = scenario.steps[j]
    heard.push(...before.reply)
    if (answers(before)) break
    heard.push(...before.hear)
  }
  return st.you.transmission.segments.filter((seg) => repeats(seg, heard)).length >= 2
    ? 'readback'
    : null
}

/**
 * Lage-Text im Checkride: ohne Sätze, die aufs Funk-Log verweisen („Alles steht im Funk-Log.“) – beim Mitschreiben und
 * beim Readback ist es dort zugeklappt.
 */
export function withoutLogHint(text: string | undefined): string | undefined {
  if (!text) return text
  const kept = text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !/funk-log/i.test(sentence))
    .join(' ')
    .trim()
  return kept || undefined
}

/** Pflichtteile, die im Funkspruch fehlen oder falsch sind. */
export function criticalMisses(segments: readonly ResolvedSegment[], detail: CallScore): string[] {
  return detail.slots
    .filter(
      (s) =>
        (s.status === 'missing' || s.status === 'wrong') && !s.form && segments[s.index]?.critical,
    )
    .map((s) => segments[s.index].text)
}

/** Ein Pflichtteil im Debriefing: gesagt, falsch (mit dem Gesagten) oder gefehlt. */
export interface CriticalPart {
  text: string
  status: 'ok' | 'wrong' | 'missing'
  /** Was an seiner Stelle gesagt wurde (bei wrong). */
  heard?: string
  /** Richtig, nur in Ziffern getippt – kein kritischer Fehler. */
  form?: boolean
}

/**
 * Die Pflichtteile eines Funkspruchs mit ihrem Ergebnis – für das Debriefing. Ohne Bewertung (geschwiegen, keine
 * Antwort) fehlen alle. Fehlend bzw. falsch heißt dasselbe wie in `criticalMisses`: Genau diese Teile sind KO.
 */
export function criticalParts(
  segments: readonly ResolvedSegment[],
  detail?: CallScore,
): CriticalPart[] {
  return segments.flatMap((seg, index): CriticalPart[] => {
    if (!seg.critical) return []
    const slot = detail?.slots.find((s) => s.index === index)
    if (!slot || slot.status === 'missing' || slot.status === 'skipped')
      return [{ text: seg.text, status: 'missing' }]
    if (slot.status === 'wrong' && !slot.form)
      return [{ text: seg.text, status: 'wrong', heard: slot.heard }]
    return [{ text: seg.text, status: 'ok', ...(slot.form ? { form: true } : {}) }]
  })
}

/** Was im Checkride-Briefing über die Pflichtteile steht. */
export interface CriticalOverview {
  /** Rollen der Pflichtteile, die häufigste zuerst. */
  roles: Role[]
  /** Die ersten Pflichtteile des Szenarios (verschiedene Wortlaute) als Beispiel. */
  examples: string[]
  /** Anzahl der Schritte, in denen jeder Fehler kritisch ist. */
  criticalSteps: number
}

/** Pflichtteile eines Szenarios auf einen Blick – Art und Beispiele kommen aus dem Szenario selbst. */
export function criticalOverview(scenario: ResolvedScenario, maxExamples = 2): CriticalOverview {
  const segs = scenario.steps.flatMap((st) =>
    st.you ? st.you.transmission.segments.filter((s) => s.critical) : [],
  )
  const count = new Map<Role, number>()
  for (const s of segs) count.set(s.role, (count.get(s.role) ?? 0) + 1)
  const roles = [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)!)
  const examples = [...new Set(segs.map((s) => s.text))].slice(0, maxExamples)
  return { roles, examples, criticalSteps: scenario.steps.filter((st) => st.critical).length }
}

export function evaluateCheckride(
  scenario: ResolvedScenario,
  score: number,
  outcomes: Record<number, StepOutcome>,
  rule: Pick<CheckrideRule, 'passScore' | 'noCritical'>,
): CheckrideResult {
  const critical: CriticalError[] = []
  scenario.steps.forEach((st, i) => {
    const o = outcomes[i] ?? {}
    const add = (reason: string) => critical.push({ step: i, stage: st.stage, reason })
    if (st.critical && st.tune && o.tune === false)
      add(t('feedback.checkride.wrongFrequency', st.tune.name))
    const call = o.call
    if (st.you && call?.detail) {
      for (const text of criticalMisses(st.you.transmission.segments, call.detail))
        add(t('feedback.checkride.criticalPart', text))
    }
    if (!st.critical || (!st.you && !st.silence)) return
    if (!call) add(t('feedback.checkride.noAnswer'))
    else if (st.silence && !call.silent) add(t('feedback.checkride.shouldBeSilent'))
    else if (st.you && call.silent) add(t('feedback.checkride.wasSilent'))
    else if (
      st.you &&
      !call.correct &&
      !call.detail?.formOnly &&
      !(call.detail && criticalMisses(st.you.transmission.segments, call.detail).length)
    ) {
      add(t('feedback.checkride.callFaulty'))
    }
  })
  const sayAgain = scenario.steps.flatMap((_, i) => (outcomes[i]?.sayAgain ? [i] : []))
  const deduction = Math.min(score, sayAgain.length * SAY_AGAIN_PENALTY)
  const final = score - deduction
  const passScore = rule.passScore
  const passed = final >= passScore - 1e-9 && (!rule.noCritical || critical.length === 0)
  return { passed, score: final, passScore, critical, sayAgain, deduction }
}
