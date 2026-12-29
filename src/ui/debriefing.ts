/**
 * Texte für Checkride-Briefing und Debriefing eines Szenarios – als reine Funktionen, damit sie sich ohne Oberfläche
 * prüfen lassen.
 */
import type { CheckrideRule } from '../core/content/schema'
import { t } from '../core/i18n'
import type { ResolvedTransmission } from '../core/drills/types'
import type { CriticalOverview } from '../core/scoring/checkride'
import type { CallResult } from './scoring'

/**
 * Die Musterlösung als Text – mit allen Teilen, so wie sie im Schritt selbst steht (auch die optionalen), damit
 * Schritt und Debriefing dieselbe Lösung zeigen.
 */
export const modelText = (t: ResolvedTransmission): string =>
  t.segments.map((s) => s.text).join(', ')

/** Die eigene Eingabe, so wie sie getippt bzw. erkannt wurde (gesprochen: Zahlen in Worten); geschwiegen: null. */
export function ownText(
  call: Pick<CallResult, 'silent' | 'text' | 'spoken' | 'shown'>,
): string | null {
  if (call.silent) return null
  return call.spoken ? (call.shown ?? call.text) : call.text
}

/** „A, B und C“ – Aufzählung in der eingestellten Sprache. */
export function andList(items: readonly string[]): string {
  return t('scenario.checkride.andList', items)
}

/**
 * Regeln im Checkride-Briefing: wann bestanden ist und was KO bedeutet. Art und Beispiele der Pflichtteile kommen aus
 * dem Szenario (`criticalOverview`), nicht aus einem festen Beispiel.
 */
export function checkrideRules(
  overview: CriticalOverview,
  rule: Pick<CheckrideRule, 'passScore' | 'noCritical'>,
  roleLabel: (role: string) => string,
): string[] {
  const percent = Math.round(rule.passScore * 100)
  if (!rule.noCritical) return [t('scenario.checkride.ruleScoreOnly', percent)]
  const lines = [
    t('scenario.checkride.rulePass', percent),
    t(
      'scenario.checkride.ruleCriticalParts',
      andList(overview.roles.map(roleLabel)),
      overview.examples,
    ),
  ]
  if (overview.criticalSteps > 0)
    lines.push(t('scenario.checkride.ruleCriticalSteps', overview.criticalSteps))
  return lines
}

/** Schlusssatz des Debriefings – hängt vom Ergebnis ab. */
export function debriefClosing(
  r:
    { checkride: true; passed: boolean; critical: number } | { checkride: false; perfect: boolean },
): string {
  if (r.checkride) {
    if (!r.passed) return t('scenario.debrief.closingFailed')
    return t(
      r.critical === 0
        ? 'scenario.debrief.closingPassed'
        : 'scenario.debrief.closingPassedCritical',
    )
  }
  return t(r.perfect ? 'scenario.debrief.closingPerfect' : 'scenario.debrief.closingMistakes')
}
