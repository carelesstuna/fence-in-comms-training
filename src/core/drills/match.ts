/**
 * Zuordnen (`match`) ohne Oberfläche: Startreihenfolge, Tauschen, Bewertung und die Bedienung per Klick, Ziehen und
 * Tastatur als reine Funktionen.
 *
 * Die linke Spalte steht fest. Rechts liegt von Anfang an neben jeder Zeile eine Karte (`order[zeile]` = Index in
 * `right`); man tauscht Karten, bis jede Zeile stimmt.
 */
import type { Rng } from '../random/rng'

/** Höchstens so viele Karten dürfen am Anfang schon neben ihrem Partner liegen. */
export const MAX_START_RIGHT = 1

/**
 * Startreihenfolge der rechten Spalte: zufällig, nie schon ganz richtig, und höchstens eine Karte liegt schon neben
 * ihrem Partner. Ganz ohne richtige Zeile (Derangement) verriete der Start zu viel – bei drei Paaren blieben nur zwei
 * mögliche Lösungen. Bei zwei Paaren heißt die Regel: immer vertauscht; bei drei: alles außer der Lösung.
 * Beim Auflösen sind die Paare in der Reihenfolge der linken Spalte, Zeile i stimmt also, wenn `order[i] === i`.
 * Der erste Wurf ist derselbe wie bei einem schlichten `rng.shuffle` – ist er erlaubt, bleibt er; sonst wird neu
 * gemischt (gleichverteilt über alle erlaubten Reihenfolgen, gleicher Zufallsgenerator → gleiches Ergebnis).
 * Bei einem Paar gibt es nichts zu tauschen, dann bleibt es, wie es ist.
 */
export function initialOrder(n: number, rng: Pick<Rng, 'shuffle'>): number[] {
  const identity = Array.from({ length: n }, (_, i) => i)
  if (n < 2) return identity
  for (;;) {
    const order = rng.shuffle(identity)
    if (order.filter((r, i) => r === i).length <= MAX_START_RIGHT) return order
  }
}

/** Die Karten zweier Zeilen tauschen (neue Liste; gleiche Zeile oder ungültige Zeile → unverändert). */
export function swap(order: readonly number[], a: number, b: number): number[] {
  const next = [...order]
  if (a === b || a < 0 || b < 0 || a >= next.length || b >= next.length) return next
  ;[next[a], next[b]] = [next[b], next[a]]
  return next
}

export interface MatchGrade {
  /** Je Zeile: liegt die richtige Karte daneben? */
  rows: boolean[]
  /** Anzahl richtiger Zeilen. */
  right: number
  total: number
  /** Alles oder nichts – so zählt die Übung. */
  correct: boolean
}

/**
 * Bewertung: Zeile i stimmt, wenn daneben die Karte `solution[i]` liegt. Mit `texts` (die rechte Spalte) zählt auch eine
 * Karte mit gleichem Text – nach dem Einsetzen der Platzhalter könnten zwei Karten gleich lauten.
 */
export function gradeMatch(
  order: readonly number[],
  solution: readonly number[],
  texts?: readonly string[],
): MatchGrade {
  const rows = solution.map((want, i) => {
    const got = order[i]
    return got === want || (texts !== undefined && got !== undefined && texts[got] === texts[want])
  })
  const right = rows.filter(Boolean).length
  return { rows, right, total: solution.length, correct: right === solution.length }
}

// ---------------------------------------------------------------------------
// Bedienung
// ---------------------------------------------------------------------------

export interface MatchUi {
  /** order[zeile] = Index der Karte in `right`, die neben dieser Zeile liegt. */
  order: number[]
  /** Zeile der aufgenommenen Karte (Klick, Enter oder Leertaste) – die nächste aktivierte Karte tauscht mit ihr. */
  picked: number | null
  /** Zeile mit dem Tastaturfokus; ist eine Karte aufgenommen, das Tauschziel. */
  cursor: number | null
  /** Die beiden zuletzt getauschten Zeilen (für Ansage und kurzes Aufleuchten), bis zur nächsten Aktion. */
  swapped: [number, number] | null
}

export type MatchAction =
  /** Klick, Enter oder Leertaste auf einer Karte: aufnehmen, zurücklegen oder mit der aufgenommenen tauschen. */
  | { type: 'activate'; row: number }
  /** ↑ / ↓: Fokus bzw. Tauschziel eine Zeile weiter (am Rand bleibt es stehen). */
  | { type: 'move'; delta: number }
  /** Pos1 / Ende: erste bzw. letzte Zeile. */
  | { type: 'edge'; to: 'first' | 'last' }
  /** Fokus kommt auf eine Karte (Tab, Klick) oder verlässt die Spalte (null). */
  | { type: 'focus'; row: number | null }
  /** Esc: aufgenommene Karte zurücklegen. */
  | { type: 'cancel' }
  /** Gezogene Karte auf einer anderen abgelegt. */
  | { type: 'drop'; from: number; to: number }

export function startUi(order: readonly number[]): MatchUi {
  return { order: [...order], picked: null, cursor: null, swapped: null }
}

export function matchStep(s: MatchUi, a: MatchAction): MatchUi {
  const n = s.order.length
  const clamp = (r: number) => Math.max(0, Math.min(n - 1, r))
  const base = { ...s, swapped: null }
  switch (a.type) {
    case 'activate': {
      if (a.row < 0 || a.row >= n) return s
      if (s.picked === null) return { ...base, picked: a.row, cursor: a.row }
      if (s.picked === a.row) return { ...base, picked: null, cursor: a.row }
      return {
        order: swap(s.order, s.picked, a.row),
        picked: null,
        cursor: a.row,
        swapped: [s.picked, a.row],
      }
    }
    case 'move': {
      if (n === 0) return s
      const from = s.cursor ?? s.picked ?? (a.delta > 0 ? -1 : n)
      return { ...base, cursor: clamp(from + a.delta) }
    }
    case 'edge':
      return n === 0 ? s : { ...base, cursor: a.to === 'first' ? 0 : n - 1 }
    case 'focus':
      return s.cursor === a.row ? s : { ...s, cursor: a.row === null ? null : clamp(a.row) }
    case 'cancel':
      return s.picked === null ? s : { ...base, picked: null }
    case 'drop': {
      if (a.from === a.to || a.from < 0 || a.to < 0 || a.from >= n || a.to >= n)
        return { ...base, picked: null }
      return {
        order: swap(s.order, a.from, a.to),
        picked: null,
        cursor: a.to,
        swapped: [a.from, a.to],
      }
    }
  }
}

/**
 * Taste auf einer fokussierten Karte → Aktion. Enter und Leertaste lösen die Karte als Knopf aus (Klick → `activate`)
 * und stehen deshalb nicht hier. Esc nur, solange eine Karte aufgenommen ist – sonst bleibt es anderen Elementen.
 */
export function matchKey(
  e: { key: string; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean },
  picked: boolean,
): MatchAction | null {
  if (e.ctrlKey || e.altKey || e.metaKey) return null
  switch (e.key) {
    case 'ArrowUp':
      return { type: 'move', delta: -1 }
    case 'ArrowDown':
      return { type: 'move', delta: 1 }
    case 'Home':
      return { type: 'edge', to: 'first' }
    case 'End':
      return { type: 'edge', to: 'last' }
    case 'Escape':
      return picked ? { type: 'cancel' } : null
    default:
      return null
  }
}
