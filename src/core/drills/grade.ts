/**
 * Bewertung von Antworten, die sich ohne Oberfläche prüfen lassen – reine Funktionen ohne React.
 */
import type { PatternPos } from '../charts/pattern'

export interface PatternTapGrade {
  /** Genau die gesuchten Stellen gewählt – nicht mehr und nicht weniger. */
  correct: boolean
  /** Gewählt, aber nicht gesucht (in der Reihenfolge der Auswahl). */
  wrong: PatternPos[]
  /** Gesucht, aber nicht gewählt (in der Reihenfolge der Ziele). */
  missed: PatternPos[]
}

/**
 * Platzrunden-Schema antippen (`pattern-tap`): Bei einem Ziel zählt der eine Tipp, bei mehreren (Mehrfachauswahl) müssen
 * alle gewählt sein und nichts sonst. Doppelt Gewähltes zählt einmal; die Reihenfolge spielt keine Rolle.
 */
export function gradePatternTap(
  targets: readonly PatternPos[],
  picked: readonly PatternPos[],
): PatternTapGrade {
  const chosen = [...new Set(picked)]
  const wrong = chosen.filter((p) => !targets.includes(p))
  const missed = [...new Set(targets)].filter((t) => !chosen.includes(t))
  return { correct: chosen.length > 0 && wrong.length === 0 && missed.length === 0, wrong, missed }
}
