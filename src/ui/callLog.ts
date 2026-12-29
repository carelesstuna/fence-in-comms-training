/**
 * Funk-Log einer Funkspruch-Übung: was vor deinem Zug auf der Frequenz zu hören ist und – nach deiner Antwort – was
 * danach kommt. Die Antworten der Gegenstelle richten sich nach deinem Versuch: Auf einen falschen Pflichtteil
 * korrigiert sie, statt zu bestätigen (siehe core/drills/gegenstelle.ts).
 *
 * Eine Korrektur steht so nicht im Funkspruch. Damit sie trotzdem wie jede andere Zeile abspielbar ist – einzeln und
 * mit „Alle abspielen“ –, kommt sie hinter die Übertragungen des Funkspruchs (`transmissions`). Die Nummern der
 * Übertragungen des Funkspruchs bleiben dabei gleich. `order` nennt die Zeilen in der Reihenfolge des Logs.
 */
import { isCorrection } from '../core/drills/gegenstelle'
import type { ResolvedTransmission } from '../core/drills/types'

export interface CallLogLine {
  t: ResolvedTransmission
  key: string
  /** Vor deinem Zug zu hören (sonst: kommt nach deiner Antwort). */
  heard: boolean
  /** Antwort einer Gegenstelle, die deinen Funkspruch korrigiert statt ihn zu bestätigen. */
  corrected: boolean
  /** Stelle in `transmissions`. */
  index: number
}

export interface CallLog {
  /** Die Übertragungen des Funkspruchs, dahinter die Korrekturen – ohne Korrektur der Funkspruch selbst. */
  transmissions: readonly ResolvedTransmission[]
  /** Die Zeilen des Logs, von oben nach unten. */
  lines: CallLogLine[]
  /** Stellen in `transmissions` in der Reihenfolge des Logs – so spielt „Alle abspielen“ ab. */
  order: number[]
}

/**
 * `all`: die Übertragungen des Funkspruchs. `heard`: so viele sichtbare Übertragungen sind vor deinem Zug zu hören.
 * `own`: deine Übertragung (null: Schweigen ist richtig). `replies`: die Antworten auf deinen Versuch (null: wie im
 * Funkspruch). `done`: beantwortet – erst dann kommt, was danach auf der Frequenz zu hören ist.
 */
export function callDrillLog(
  all: readonly ResolvedTransmission[],
  heard: number,
  own: number | null,
  replies: readonly ResolvedTransmission[] | null,
  done: boolean,
): CallLog {
  const visible = all.map((t, i) => ({ t, i })).filter(({ t }) => !t.skip)
  const lines: CallLogLine[] = visible
    .slice(0, heard)
    .map(({ t, i }) => ({ t, key: `${i}`, heard: true, corrected: false, index: i }))
  const extra: ResolvedTransmission[] = []
  if (done) {
    const rest = visible.filter(({ i }) => i !== own).slice(heard)
    const after = (t: ResolvedTransmission, i: number): CallLogLine => ({
      t,
      key: `${i}`,
      heard: false,
      corrected: false,
      index: i,
    })
    if (own === null || replies === null) lines.push(...rest.map(({ t, i }) => after(t, i)))
    else {
      lines.push(...rest.filter(({ i }) => i < own).map(({ t, i }) => after(t, i)))
      replies
        .filter((t) => !t.skip)
        .forEach((t, k) => {
          if (!isCorrection(t, all)) {
            lines.push(after(t, all.indexOf(t)))
            return
          }
          extra.push(t)
          lines.push({
            t,
            key: `c${k}`,
            heard: false,
            corrected: true,
            index: all.length + extra.length - 1,
          })
        })
    }
  }
  return {
    transmissions: extra.length ? [...all, ...extra] : all,
    lines,
    order: lines.map((l) => l.index),
  }
}
