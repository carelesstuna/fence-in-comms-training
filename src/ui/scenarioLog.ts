/**
 * Funk-Log eines Szenarios: was bisher auf der Frequenz zu hören war – Stationen, deine eigenen Funksprüche und die
 * Antworten darauf.
 *
 * Eigene Funksprüche stehen so im Log, wie du sie gesagt hast: getippt bzw. gesprochen als Text,
 * darunter die Musterlösung – als solche gekennzeichnet. Gebaut oder ausgewählt steht der Funkspruch selbst da, wenn er
 * richtig war, sonst nur die Musterlösung. Im Checkride gibt es keine Musterlösung, nur das Gesagte.
 *
 * Die Antworten richten sich nach dem, was du gesagt hast: Auf einen falschen oder fehlenden Pflichtteil bestätigt keine
 * Gegenstelle, sie korrigiert („negative …“, „say again“, „continue“ – siehe core/drills/gegenstelle.ts).
 */
import type { CallResult } from './scoring'
import { t } from '../core/i18n'
import { isCorrection, repliesTo } from '../core/drills/gegenstelle'
import type {
  ResolvedScenario,
  ResolvedScenarioStep,
  ResolvedTransmission,
} from '../core/drills/types'

export interface LogEntry {
  t: ResolvedTransmission
  key: string
  /** Schritt, in dem der Eintrag dazukam. */
  step: number
  /** Statt „Du“ bzw. der Station, z. B. „Musterlösung“. */
  label?: string
  /** Ohne Rollenfarben und nicht antippbar: das Gesagte als Text, ohne Anatomie. */
  neutral?: boolean
  /** Musterlösung, nicht gesendet (gedimmt). */
  model?: boolean
  /**
   * Funkspruch einer Gegenstelle: Mit der Antwort in diesem Schritt ist sein Text frei (Schwierigkeit „Mittel“ und
   * „Schwer“) – mit der ersten eigenen Antwort, nachdem er kam. Was du in einem Schritt ohne Antwort hörst (die ATIS),
   * brauchst du oft erst danach („information Bravo“ bei Ground); die Antwort auf deinen Funkspruch für den nächsten.
   * `steps.length`: keine Antwort mehr danach.
   */
  unlock?: number
  /** Antwort einer Gegenstelle, die deinen Funkspruch korrigiert statt ihn zu bestätigen. */
  corrected?: boolean
}

/** Schritt mit eigener Antwort: Funkspruch, Schweigen, Mitschrift. */
export const asksAnswer = (st: ResolvedScenarioStep): boolean =>
  !!st.you || !!st.silence || !!st.decode || !!st.form

/** Erster Schritt ab `from`, in dem du antwortest. */
function nextAnswer(scenario: ResolvedScenario, from: number): number {
  const k = scenario.steps.findIndex((st, i) => i >= from && asksAnswer(st))
  return k < 0 ? scenario.steps.length : k
}

export interface LogState {
  /** Aktueller Schritt. */
  step: number
  /** Funkgerät im aktuellen Schritt eingestellt (vorher hörst du nichts). */
  tuned: boolean
  /** Aktueller Schritt beantwortet. */
  answered: boolean
  /** Checkride: ohne Musterlösung. */
  blind: boolean
  /** Getippte bzw. gesprochene Funksprüche je Schritt. */
  calls: Record<number, CallResult>
  /** Ergebnis je Schritt (0–1), auch für Baukasten und Auswahl. */
  results: Record<number, number>
}

/** Das Gesagte als eine Übertragung ohne Anatomie. */
function said(t: ResolvedTransmission, text: string): ResolvedTransmission {
  return { ...t, segments: [{ text, role: 'info' }] }
}

export function scenarioLog(scenario: ResolvedScenario, s: LogState): LogEntry[] {
  const entries: LogEntry[] = []
  const modelLabel = t('scenario.log.modelLabel')
  // Was bis hierher auf der Frequenz kam – daran erkennt eine Gegenstelle einen falschen Readback
  const earlier: ResolvedTransmission[] = []
  scenario.steps.forEach((st, i) => {
    if (i > s.step) return
    // Im aktuellen Schritt hörst du erst etwas, wenn das Funkgerät stimmt
    if (i === s.step && !s.tuned) return
    earlier.push(...st.hear)
    st.hear.forEach((t, k) =>
      entries.push({ t, key: `${i}h${k}`, step: i, unlock: nextAnswer(scenario, i) }),
    )
    const done = i < s.step || s.answered
    if (done && st.you) {
      const own = st.you.transmission
      const call = s.calls[i]
      const model: LogEntry = { t: own, key: `${i}m`, step: i, label: modelLabel, model: true }
      if (s.blind) {
        if (call && !call.silent)
          entries.push({ t: said(own, call.text), key: `${i}y`, step: i, neutral: true })
      } else if (st.you.mode === 'type') {
        // Gesprochen mit Zahlen in Worten (im Checkride-Flug oben bleibt das Transkript roh – die Schreibweise verriete sonst etwas)
        if (call && !call.silent)
          entries.push({
            t: said(own, call.shown ?? call.text),
            key: `${i}y`,
            step: i,
            neutral: true,
          })
        entries.push(model)
      } else if ((s.results[i] ?? 0) >= 0.999) entries.push({ t: own, key: `${i}y`, step: i })
      else entries.push(model)
    }
    if (done) {
      const replies = st.you
        ? repliesTo(st.you.transmission, s.calls[i], st.reply, earlier)
        : st.reply
      replies.forEach((t, k) =>
        entries.push({
          t,
          key: `${i}r${k}`,
          step: i,
          unlock: nextAnswer(scenario, i + 1),
          ...(isCorrection(t, st.reply) ? { corrected: true } : {}),
        }),
      )
    }
    earlier.push(...st.reply)
  })
  return entries
}

/**
 * Was das Funk-Log zeigt. `closed` (Checkride, Mitschrift bzw. Readback): nur, was in diesem Schritt dazukam – Früheres
 * ist zugeklappt, bis „say again“ es wieder öffnet.
 */
export function visibleLog(
  entries: readonly LogEntry[],
  step: number,
  closed: boolean,
): { shown: LogEntry[]; hidden: number } {
  if (!closed) return { shown: [...entries], hidden: 0 }
  const shown = entries.filter((e) => e.step >= step)
  return { shown, hidden: entries.length - shown.length }
}
