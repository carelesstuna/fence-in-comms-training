/**
 * Serien („3 richtig in Folge, höchstens 5“): Eine gewürfelte Übung wird mit jedes Mal neuen Werten gestellt, bis das
 * Ziel in Folge richtig erreicht ist oder die Höchstzahl an Durchgängen. Im Inhalt: `::drill{id=… series}` (3 von 5)
 * oder `::drill{id=… series=2/4}`. Reine Funktionen ohne React.
 */
import type { Drill, Exchange } from '../content/schema'

export interface SeriesSpec {
  /** Richtige Antworten in Folge, nach denen die Serie geschafft ist. */
  goal: number
  /** Höchstens so viele Durchgänge. */
  max: number
}

export const DEFAULT_SERIES: SeriesSpec = { goal: 3, max: 5 }
/** Mehr Durchgänge auf einer Seite wären keine Serie mehr, sondern eine eigene Lektion. */
export const SERIES_MAX_ROUNDS = 10

/** Liest den Wert von `series` am Baustein: leer = 3 von 5, sonst „Ziel/Höchstzahl“. Ergebnis: Serie oder Fehlermeldung. */
export function parseSeries(raw: string): SeriesSpec | string {
  const t = raw.trim()
  if (t === '' || t === 'true') return DEFAULT_SERIES
  const m = /^(\d+)\/(\d+)$/.exec(t)
  if (!m)
    return `series=${t}: erlaubt sind „series“ (3 richtig in Folge, höchstens 5) oder „series=Ziel/Höchstzahl“, z. B. series=3/5`
  const goal = Number(m[1])
  const max = Number(m[2])
  if (goal < 1) return `series=${t}: Das Ziel muss mindestens 1 sein`
  if (goal > max)
    return `series=${t}: Das Ziel (${goal} in Folge) ist größer als die Höchstzahl der Durchgänge (${max})`
  if (max > SERIES_MAX_ROUNDS) return `series=${t}: höchstens ${SERIES_MAX_ROUNDS} Durchgänge`
  return { goal, max }
}

const hasVars = (vars: Record<string, unknown> | undefined) =>
  !!vars && Object.keys(vars).length > 0

/**
 * Bekommt die Übung beim Würfeln neue Werte? Nur dann ergibt eine Serie Sinn – sonst käme fünfmal dieselbe Aufgabe.
 * Ja bei eigenen Variablen, Variablen im Funkspruch, gewürfelter Perspektive und bei Typen, die selbst würfeln
 * (`generated`, `nineline`, `pattern-tap` ohne festen Platz). Das gemischte Antwortenfeld einer Auswahl zählt nicht.
 */
export function rollsNewValues(drill: Drill, exchanges: ReadonlyMap<string, Exchange>): boolean {
  if (hasVars(drill.vars)) return true
  const rolledCall = (callId: string | undefined, as?: string) => {
    const x = callId ? exchanges.get(callId) : undefined
    return !!x && (hasVars(x.vars) || (!as && (x.perspective?.length ?? 0) > 1))
  }
  switch (drill.type) {
    case 'generated':
    case 'nineline':
      return true
    case 'pattern-tap':
      return drill.airfield === undefined
    case 'memory':
      return [drill.few, drill.many].some(
        (src) => rolledCall(src.call) || rolledCall(src.answerCall),
      )
    case 'build':
    case 'anatomy':
    case 'cloze':
    case 'call':
      return rolledCall(drill.call, drill.as)
    default:
      return 'call' in drill && rolledCall(drill.call)
  }
}

/** Richtige Antworten in Folge am Ende der Serie. */
export function seriesStreak(answers: readonly boolean[]): number {
  let n = 0
  for (let i = answers.length - 1; i >= 0 && answers[i]; i--) n++
  return n
}

/** Ziel erreicht: so viele richtige in Folge wie verlangt. */
export function seriesReached(spec: SeriesSpec, answers: readonly boolean[]): boolean {
  return seriesStreak(answers) >= spec.goal
}

/** Beendet: Ziel erreicht oder alle Durchgänge gespielt. Erst dann ist die Seite beantwortet. */
export function seriesDone(spec: SeriesSpec, answers: readonly boolean[]): boolean {
  return seriesReached(spec, answers) || answers.length >= spec.max
}

/** Wertung für die Lektion: Anteil richtiger Antworten der Serie (ohne Antwort 0). */
export function seriesScore(answers: readonly boolean[]): number {
  return answers.length ? answers.filter(Boolean).length / answers.length : 0
}

/** Für die Wiederholungskarte zählt nur der erste Durchgang (wie eine einzelne Übung). */
export function seriesFirst(answers: readonly boolean[]): boolean | undefined {
  return answers[0]
}
