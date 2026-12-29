/**
 * Adressen rund um „Zum Nacharbeiten“ – an einer Stelle, damit Liste, Ausbildungsweg, Fortschritt und Debriefing
 * dieselben nutzen.
 */
import type { ExplainTarget } from '../../core/progress/mistakes'

/** Die Liste der offenen Fehler. */
export const MISTAKES_PATH = '/nacharbeiten'

/** Übungen neu gewürfelt üben (`?uebung=a&uebung=b`); ohne IDs alle offenen Einträge der Liste. */
export function practiceMistakesUrl(ids?: readonly string[]): string {
  const unique = [...new Set(ids ?? [])]
  if (!unique.length) return `${MISTAKES_PATH}/ueben`
  return `${MISTAKES_PATH}/ueben?${new URLSearchParams(unique.map((id) => ['uebung', id])).toString()}`
}

/** Woher „Erklärung ansehen“ kam (`?von=…`): bestimmt, wohin „Abbrechen“ in der Lektion führt. */
export type ExplainOrigin = 'nacharbeiten' | 'debriefing'

/**
 * Lektion bei der Erklärung zu einer Übung bzw. einem Szenario öffnen (`explanationStep`). Mit `run` (beliebiger neuer
 * Wert) baut der Lektionsspieler auch dann frisch auf, wenn er schon unter derselben Adresse steht; `from` merkt sich
 * die Herkunft für „Abbrechen“ (`exitPath`).
 */
export function explainUrl(
  lessonId: string,
  target: ExplainTarget,
  run?: string,
  from?: ExplainOrigin,
): string {
  const params = new URLSearchParams([[target.kind === 'drill' ? 'uebung' : 'szenario', target.id]])
  if (run) params.set('lauf', run)
  if (from) params.set('von', from)
  return `/lesson/${lessonId}?${params.toString()}`
}

/** „Abbrechen“ in der Lektion: zurück zur Liste zum Nacharbeiten, wenn man von dort kam (`?von=`), sonst zum Ausbildungsweg. */
export function exitPath(from: string | null): string {
  return from === 'nacharbeiten' ? MISTAKES_PATH : '/'
}
