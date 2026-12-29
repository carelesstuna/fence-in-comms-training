/**
 * Formular-Übung (Mitschreiben, Vorbereitung): was nach dem Absenden an den Feldern zu sehen ist.
 *
 * Im Checkride (`blind`) gibt es dabei keine Rückmeldung – weder Farbe noch „Richtig“ –, die Auswertung kommt erst im
 * Debriefing.
 */
import { matchAny } from '../phraseology/normalize'
import type { FormField } from './types'

/** Zustand eines Felds: noch offen bzw. ohne Rückmeldung, richtig oder falsch. */
export type FieldVerdict = 'open' | 'ok' | 'wrong'

export interface FormFeedback {
  /** Je Feld, in der Reihenfolge der Felder. */
  fields: FieldVerdict[]
  /** Gesamturteil – `noted`: abgeschickt, bewertet wird später. */
  summary: 'correct' | 'wrong' | 'noted' | null
}

/** Welche Felder richtig sind (gleiche Regeln wie die Wertung). */
export function formCorrect(
  fields: readonly Pick<FormField, 'accept'>[],
  values: readonly string[],
): boolean[] {
  return fields.map((f, i) => matchAny(values[i] ?? '', f.accept) !== null)
}

export function formFeedback(
  fields: readonly Pick<FormField, 'accept'>[],
  values: readonly string[],
  opts: { checked: boolean; blind?: boolean },
): FormFeedback {
  if (!opts.checked) return { fields: fields.map(() => 'open'), summary: null }
  if (opts.blind) return { fields: fields.map(() => 'open'), summary: 'noted' }
  const ok = formCorrect(fields, values)
  return {
    fields: ok.map((v) => (v ? 'ok' : 'wrong')),
    summary: ok.every(Boolean) ? 'correct' : 'wrong',
  }
}
