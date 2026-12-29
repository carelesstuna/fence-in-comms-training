/**
 * Stand eines Durchlaufs im History-Eintrag (nicht in der URL): Wer aus der Lektion eine Themenseite, das Glossar
 * o. Ä. öffnet und mit der Zurück-Taste zurückkommt, steht wieder auf derselben Seite mit demselben Würfelstand.
 * Reine Funktionen ohne React, damit sie sich testen lassen.
 */
import { readScenarioSummary, type ScenarioSummary } from './debrief'

export { inputKey } from './debrief'

export interface SavedRun {
  seed: string
  step: number
  results: Record<number, number>
  /** Antworten je Durchgang auf Seiten mit mehreren Übungen (Serie, Aufwärmen, Kurz-Check), je Schritt. */
  rounds?: Record<number, boolean[]>
  /** Übungen der Aufwärmseite – beim Fortsetzen dieselben, auch wenn inzwischen weitere Lektionen gespielt sind. */
  warmup?: string[]
  /** Eingestiegen mitten in der Lektion („Erklärung ansehen“): erster gespielter Schritt. Fehlt = von vorn. */
  start?: number
  /**
   * Kompaktmodus, Aufwärmen/Kurz-Check, Sims und Flugzeuge zum Start des Durchlaufs: Sie bestimmen die Schrittliste.
   * Passen sie nicht mehr zum Profil (`fitsProfile`), beginnt die Lektion neu – sonst zeigten Schritt und Ergebnisse auf
   * andere Seiten. `practicePages` fehlt in Ständen von vor dem Schalter: Dann waren beide Seiten an.
   */
  compact?: boolean
  practicePages?: boolean
  sims?: string[]
  aircraft?: string[]
  /** Eigene Eingaben (wie getippt bzw. erkannt) je Schritt bzw. Durchgang (`inputKey`) – fürs Debriefing und Nacharbeiten. */
  inputs?: Record<string, string>
  /** Gespielte Szenarien je Schritt: Schritte ohne Fehler, fehlerhafte Schritte, Urteil nach der Checkride-Regel. */
  scenarios?: Record<number, ScenarioSummary>
  /**
   * Abgeschlossen: Ergebnis des Debriefings. Wer das Debriefing über einen Link verlässt und zurückkommt, sieht es
   * wieder – ohne neue Wertung (XP, Wiederholungen, Liste zum Nacharbeiten). `rankNews`: Der Rang-Hinweis ist durch
   * diesen Durchgang neu oder anders (`rankNoticeChanged`).
   */
  outcome?: { score: number; xp: number; rankNews?: boolean }
}

/** Was vom Profil die Schrittliste bestimmt. */
export interface RunProfile {
  compact?: boolean
  /** Aufwärmen und Kurz-Check (Einstellungen → Anzeige); fehlt = an. */
  practicePages?: boolean
  sims: readonly string[]
  aircraft: readonly string[]
}

const isStringList = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')

/** Liest den Stand aus dem Router-State. Alles, was nicht passt, ergibt null (dann beginnt die Lektion neu). */
export function readSavedRun(state: unknown): SavedRun | null {
  const r = (state as { lessonRun?: Partial<SavedRun> } | null)?.lessonRun
  if (!r || typeof r.seed !== 'string' || !Number.isInteger(r.step) || (r.step as number) < 0)
    return null
  const results: Record<number, number> = {}
  for (const [k, v] of Object.entries(r.results ?? {}))
    if (typeof v === 'number' && Number.isInteger(Number(k))) results[Number(k)] = v
  const saved: SavedRun = { seed: r.seed, step: r.step as number, results }
  if (r.rounds && typeof r.rounds === 'object') {
    const rounds: Record<number, boolean[]> = {}
    for (const [k, v] of Object.entries(r.rounds))
      if (Array.isArray(v) && v.every((x) => typeof x === 'boolean') && Number.isInteger(Number(k)))
        rounds[Number(k)] = v
    saved.rounds = rounds
  }
  if (isStringList(r.warmup)) saved.warmup = r.warmup
  if (Number.isInteger(r.start) && (r.start as number) > 0) saved.start = r.start as number
  if (typeof r.compact === 'boolean') saved.compact = r.compact
  if (typeof r.practicePages === 'boolean') saved.practicePages = r.practicePages
  if (isStringList(r.sims)) saved.sims = r.sims
  if (isStringList(r.aircraft)) saved.aircraft = r.aircraft
  if (r.inputs && typeof r.inputs === 'object') {
    const inputs: Record<string, string> = {}
    for (const [k, v] of Object.entries(r.inputs))
      if (typeof v === 'string' && /^\d+(\/\d+)?$/.test(k)) inputs[k] = v
    saved.inputs = inputs
  }
  if (r.scenarios && typeof r.scenarios === 'object') {
    const scenarios: Record<number, ScenarioSummary> = {}
    for (const [k, v] of Object.entries(r.scenarios)) {
      const s = readScenarioSummary(v)
      if (s && Number.isInteger(Number(k))) scenarios[Number(k)] = s
    }
    saved.scenarios = scenarios
  }
  const o = r.outcome as { score?: unknown; xp?: unknown; rankNews?: unknown } | undefined
  if (o && typeof o === 'object' && Number.isFinite(o.score) && Number.isFinite(o.xp)) {
    saved.outcome = { score: o.score as number, xp: o.xp as number }
    if (typeof o.rankNews === 'boolean') saved.outcome.rankNews = o.rankNews
  }
  return saved
}

/** Die Felder für den gespeicherten Stand aus dem Profil zum Start des Durchlaufs. */
export function runProfileFields(
  profile: RunProfile,
): Pick<SavedRun, 'compact' | 'practicePages' | 'sims' | 'aircraft'> {
  return {
    compact: !!profile.compact,
    practicePages: profile.practicePages !== false,
    sims: [...profile.sims],
    aircraft: [...profile.aircraft],
  }
}

/**
 * Passt der gespeicherte Stand zum Profil – gleicher Kompaktmodus, gleiche Einstellung für Aufwärmen und Kurz-Check,
 * gleiche Sims und Flugzeuge (Reihenfolge egal)? Ein Stand ohne Kompaktmodus, Sims oder Flugzeuge passt nie: Ob seine
 * Schritte noch stimmen, lässt sich nicht sagen.
 */
export function fitsProfile(saved: SavedRun, profile: RunProfile): boolean {
  const same = (a: readonly string[] | undefined, b: readonly string[]) => {
    if (!a) return false
    const x = new Set(a)
    const y = new Set(b)
    return x.size === y.size && [...y].every((v) => x.has(v))
  }
  const practice = (p: { practicePages?: boolean }) => p.practicePages !== false
  return (
    saved.compact === !!profile.compact &&
    practice(saved) === practice(profile) &&
    same(saved.sims, profile.sims) &&
    same(saved.aircraft, profile.aircraft)
  )
}
