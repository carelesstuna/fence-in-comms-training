/**
 * „Zum Nacharbeiten“: Übungen, die nicht saßen – sie bleiben auf der Liste, bis sie einmal richtig beantwortet sind.
 *
 * - Eingetragen werden die falschen Übungen einer Lektion, also dieselben, die das Debriefing zeigt (Ergebnis unter
 *   100 %; bei einer Serie die Übung der Serie, die ID genügt – eine geschaffte Serie ist kein Fehler). Szenarien nicht:
 *   Sie lassen sich nicht einzeln nacharbeiten, das Debriefing führt dafür zur Erklärung in der Lektion. Ausnahme sind
 *   Checkride-Szenarien in Lektionen: Ihre fehlerhaften Schritte kommen als eigene Einträge auf die Liste
 *   (`applyScenarioMistakes`) – ohne „Üben“, mit Erklärung und dem Weg zurück in die Lektion. Aufwärmen und Kurz-Check
 *   tragen nichts ein (sie zeigt das Debriefing nur als Zahl). Dazu falsche Antworten einer bestandenen Einstufung oder
 *   Modulprüfung – nicht bestanden bringt nichts auf die Liste: Dann bleibt das Modul offen, und seine Lektionen
 *   erklären es ohnehin.
 * - Zu einem Eintrag gehört, wenn bekannt, die eigene Eingabe (wie getippt bzw. von der Spracherkennung erkannt) und
 *   die Musterlösung desselben Durchgangs – die Liste würfelt die Aufgabe zum Anzeigen neu, die Werte von damals
 *   stehen deshalb getrennt daneben.
 * - Ausgetragen wird eine Übung, sobald sie irgendwo richtig beantwortet ist: in einer Lektion (auch Aufwärmen und
 *   Kurz-Check), im Funk-Drill, im freien Training, beim Nacharbeiten selbst, in Einstufung oder Prüfung. In den Drills
 *   zählt nur der erste Versuch – „nochmal“ am Ende stellt dieselbe Aufgabe direkt nach der Lösung. Die Schritte eines
 *   Checkride-Szenarios ersetzt der nächste Flug desselben Szenarios in derselben Lektion.
 * - Ist eine Übung im selben Durchgang falsch und richtig beantwortet (z. B. zweimal in einer Lektion), bleibt sie
 *   auf der Liste.
 *
 * Reine Funktionen ohne React.
 */
import type { PlayStep } from '../content/compact'
import type { ContentIndex } from '../content/index'
import { matchesProfile, type ProfileFilter } from '../drills/resolve'
import { drillLessonId, type ProgressState } from './progress'

/**
 * Offener Eintrag je Übungs-ID – bzw. je Schritt eines Checkride-Szenarios (Schlüssel `scenarioMistakeKey`). Ältere
 * Stände haben nur `lesson` und `at`; die übrigen Felder sind optional und werden beim Lesen geprüft.
 */
export interface MistakeRecord {
  /** Lektion, in der der Fehler passierte bzw. die die Übung erklärt; fehlt, wenn keine bekannt ist. */
  lesson?: string
  /** Zuletzt falsch beantwortet (ISO). */
  at: string
  /** Eigene Eingabe beim letzten Fehler, wie getippt bzw. erkannt („“ = geschwiegen). */
  answer?: string
  /** Musterlösung desselben Durchgangs. */
  solution?: string
  /** Checkride-Szenario: Szenario-ID, Schritt (ab 0; fehlt = das Szenario als Ganzes), Abschnitt und Grund. */
  scenario?: string
  step?: number
  stage?: string
  reason?: string
}

/** Längere Eingaben werden gekürzt gespeichert. */
export const MISTAKE_TEXT_MAX = 300

const clip = (s: string | undefined): string | undefined =>
  typeof s === 'string' ? s.slice(0, MISTAKE_TEXT_MAX) : undefined

export interface MistakeUpdate {
  /** Richtig beantwortete Übungen: fallen von der Liste. */
  correct?: readonly string[]
  /**
   * Falsch beantwortete Übungen: kommen auf die Liste (oder bleiben, mit neuem Datum). Gewinnt gegen `correct`. Mit
   * eigener Eingabe und Musterlösung, wenn bekannt.
   */
  wrong?: readonly { drillId: string; lesson?: string; answer?: string; solution?: string }[]
}

/** Antworten in die Liste übernehmen. Ändert sich nichts, kommt derselbe Stand zurück. */
export function applyMistakes(p: ProgressState, update: MistakeUpdate, now: Date): ProgressState {
  const before = p.mistakes ?? {}
  const next: Record<string, MistakeRecord> = { ...before }
  let changed = false
  for (const id of update.correct ?? []) {
    if (!Object.hasOwn(next, id)) continue
    delete next[id]
    changed = true
  }
  const at = now.toISOString()
  for (const w of update.wrong ?? []) {
    if (w.drillId === '__proto__') continue
    const record: MistakeRecord = w.lesson ? { lesson: w.lesson, at } : { at }
    const answer = clip(w.answer)
    if (answer !== undefined) {
      record.answer = answer
      const solution = clip(w.solution)
      if (solution) record.solution = solution
    }
    next[w.drillId] = record
    changed = true
  }
  return changed ? { ...p, mistakes: next } : p
}

/** Schlüssel eines Checkride-Schritts auf der Liste – Übungs-IDs enthalten keinen Doppelpunkt. */
export function scenarioMistakeKey(scenarioId: string, step?: number): string {
  return step === undefined ? `szenario:${scenarioId}` : `szenario:${scenarioId}:${step}`
}

const isScenarioKey = (key: string) => key.startsWith('szenario:')

/** Ein fehlerhafter Schritt eines Checkride-Szenarios. `step` fehlt, wenn nur das Ergebnis des Szenarios bekannt ist. */
export interface ScenarioFault {
  step?: number
  stage: string
  reason?: string
  answer?: string
  solution?: string
}

/**
 * Ein Flug eines Checkride-Szenarios in einer Lektion: Die Einträge dieses Szenarios aus dieser Lektion fallen von der
 * Liste, die fehlerhaften Schritte dieses Flugs kommen neu darauf (keine Fehler – nichts bleibt offen). Ändert sich
 * nichts, kommt derselbe Stand zurück.
 */
export function applyScenarioMistakes(
  p: ProgressState,
  run: { lesson: string; scenario: string; faults: readonly ScenarioFault[] },
  now: Date,
): ProgressState {
  const before = p.mistakes ?? {}
  const next: Record<string, MistakeRecord> = {}
  let changed = false
  for (const [key, r] of Object.entries(before)) {
    if (isScenarioKey(key) && r?.scenario === run.scenario && r.lesson === run.lesson)
      changed = true
    else next[key] = r
  }
  const at = now.toISOString()
  for (const f of run.faults) {
    const record: MistakeRecord = {
      lesson: run.lesson,
      at,
      scenario: run.scenario,
      stage: f.stage.slice(0, MISTAKE_TEXT_MAX),
    }
    if (f.step !== undefined) record.step = f.step
    const reason = clip(f.reason)
    if (reason) record.reason = reason
    const answer = clip(f.answer)
    if (answer !== undefined) record.answer = answer
    const solution = clip(f.solution)
    if (solution) record.solution = solution
    next[scenarioMistakeKey(run.scenario, f.step)] = record
    changed = true
  }
  return changed ? { ...p, mistakes: next } : p
}

/**
 * Eintrag von Hand von der Liste nehmen („Entfernen“ auf #/nacharbeiten) – z. B. wenn eine Übung trotz richtiger Antwort
 * nicht als richtig zählt. Wiederholungskarten bleiben, wie sie sind. Gibt es den Eintrag nicht, kommt derselbe Stand zurück.
 */
export function removeMistake(p: ProgressState, drillId: string): ProgressState {
  if (!Object.hasOwn(p.mistakes ?? {}, drillId)) return p
  const next: Record<string, MistakeRecord> = { ...p.mistakes }
  delete next[drillId]
  return { ...p, mistakes: next }
}

/**
 * Für Einstufung und Modulprüfung: Richtige Antworten tragen aus; falsche kommen nur bei bestandenem Test auf die Liste
 * (Lektion nach `drillLessonId`, bevorzugt im Modul des Tests).
 */
export function applyTestMistakes(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
  answers: readonly { drillId: string; correct: boolean }[],
  passed: boolean,
  now: Date,
): ProgressState {
  return applyMistakes(
    p,
    {
      correct: answers.filter((a) => a.correct).map((a) => a.drillId),
      wrong: passed
        ? answers
            .filter((a) => !a.correct)
            .map((a) => ({ drillId: a.drillId, lesson: drillLessonId(index, a.drillId, moduleId) }))
        : [],
    },
    now,
  )
}

export interface OpenMistake {
  drillId: string
  /** Lektion zum Nachlesen (gespeichert, sonst nach der Übungs-ID gesucht); fehlt, wenn es keine gibt. */
  lessonId?: string
  at: string
  /** Eigene Eingabe und Musterlösung beim letzten Fehler – fehlen, wenn nicht bekannt (ältere Einträge, Antippen …). */
  answer?: string
  solution?: string
}

/** Gespeicherte Texte nur als Text übernehmen – ältere oder beschädigte Stände können hier alles enthalten. */
const text = (v: unknown): string | undefined =>
  typeof v === 'string' ? v.slice(0, MISTAKE_TEXT_MAX) : undefined
const sortKey = (at: unknown) => (typeof at === 'string' ? at : '')

/**
 * Offene Einträge zum Anzeigen und Üben, der neueste zuerst. Übungen, die es nicht mehr gibt oder die nicht zum Profil
 * passen, fallen weg (sie bleiben gespeichert und tauchen wieder auf, wenn sie wieder passen). Schritte aus
 * Checkride-Szenarien liefert `openScenarioMistakes`.
 */
export function openMistakes(
  index: ContentIndex,
  p: ProgressState,
  profile: ProfileFilter,
): OpenMistake[] {
  return Object.entries(p.mistakes ?? {})
    .filter(([id]) => {
      const d = index.drills.get(id)
      return !!d && matchesProfile(d, profile)
    })
    .map(([drillId, r]) => {
      const m: OpenMistake = {
        drillId,
        lessonId:
          r.lesson && index.lessons.has(r.lesson) ? r.lesson : drillLessonId(index, drillId),
        at: r.at,
      }
      const answer = text(r.answer)
      if (answer !== undefined) {
        m.answer = answer
        const solution = text(r.solution)
        if (solution) m.solution = solution
      }
      return m
    })
    .sort(
      (a, b) => sortKey(b.at).localeCompare(sortKey(a.at)) || a.drillId.localeCompare(b.drillId),
    )
}

/** Offener Schritt aus einem Checkride-Szenario einer Lektion. */
export interface OpenScenarioMistake {
  /** Schlüssel auf der Liste – zum Entfernen (`removeMistake`). */
  key: string
  lessonId: string
  scenarioId: string
  /** Schritt ab 0; fehlt, wenn nur das Ergebnis des Szenarios bekannt war. */
  step?: number
  stage: string
  reason?: string
  answer?: string
  solution?: string
  at: string
}

/**
 * Offene Schritte aus Checkride-Szenarien, der neueste zuerst (innerhalb eines Flugs nach Schritt). Einträge zu
 * Szenarien oder Lektionen, die es nicht mehr gibt, und Szenarien, die nicht zum Profil passen, fallen weg.
 */
export function openScenarioMistakes(
  index: ContentIndex,
  p: ProgressState,
  profile: ProfileFilter,
): OpenScenarioMistake[] {
  return Object.entries(p.mistakes ?? {})
    .flatMap(([key, r]): OpenScenarioMistake[] => {
      if (!isScenarioKey(key) || !r) return []
      const scenario = typeof r.scenario === 'string' ? index.scenarios.get(r.scenario) : undefined
      if (
        !scenario ||
        !matchesProfile(scenario, profile) ||
        !r.lesson ||
        !index.lessons.has(r.lesson)
      )
        return []
      const m: OpenScenarioMistake = {
        key,
        lessonId: r.lesson,
        scenarioId: scenario.id,
        stage: text(r.stage) ?? '',
        at: sortKey(r.at),
      }
      if (Number.isInteger(r.step) && (r.step as number) >= 0) m.step = r.step
      const reason = text(r.reason)
      if (reason) m.reason = reason
      const answer = text(r.answer)
      if (answer !== undefined) m.answer = answer
      const solution = text(r.solution)
      if (solution) m.solution = solution
      return [m]
    })
    .sort(
      (a, b) =>
        b.at.localeCompare(a.at) || (a.step ?? -1) - (b.step ?? -1) || a.key.localeCompare(b.key),
    )
}

/** Ziel von „Erklärung ansehen“: eine Übung oder ein Szenario der Lektion. */
export interface ExplainTarget {
  kind: 'drill' | 'scenario'
  id: string
}

/** Schritt, in dem das Ziel zum ersten Mal vorkommt (null, wenn gar nicht). Aufwärmen und Kurz-Check zählen nicht. */
export function targetStep(steps: readonly PlayStep[], target: ExplainTarget): number | null {
  const k = steps.findIndex((s) =>
    target.kind === 'drill'
      ? s.kind === 'drill' && s.drillId === target.id
      : s.kind === 'scenario' && (s.scenarioId === target.id || !!s.pick?.includes(target.id)),
  )
  return k >= 0 ? k : null
}

/**
 * Seite mit der Erklärung zu einer Übung bzw. einem Szenario – für „Erklärung ansehen“. Gesucht wird beim Öffnen in den
 * Schritten, wie sie gespielt werden (nach Profil gefiltert, mit Aufwärmen, ggf. kompakt). So passt der Sprung auch,
 * wenn sich die Lektion seit dem Fehler geändert hat. Ergebnis: die nächste Leseseite vor dem ersten Vorkommen; im
 * Kompaktmodus der nächste Schritt mit eingeklappter Theorie, auch das Ziel selbst. Hangar-Karten dazwischen sind
 * Zusatzwissen – die eigentliche Erklärung steht im Lektionstext davor; nur ohne Leseseite davor gilt die nächste
 * Hangar-Karte. Ohne Erklärung davor der Anfang der Lektion. Kommt das Ziel nicht (mehr) vor: null.
 */
export function explanationStep(steps: readonly PlayStep[], target: ExplainTarget): number | null {
  const k = targetStep(steps, target)
  if (k === null) return null
  let hangar: number | null = null
  for (let j = k; j >= 0; j--) {
    const s = steps[j]
    if (s.theory?.length) return j
    if (j < k && s.kind === 'read') return j
    if (j < k && s.kind === 'hangar' && hangar === null) hangar = j
  }
  return hangar ?? 0
}

/**
 * Fehlt beim Einstieg an Schritt `start` ein Teil der Lektion („Erklärung ansehen“)? Nur, wenn davor ein echter
 * Lektionsschritt liegt. Eine übersprungene Aufwärmseite allein macht keinen Teil-Durchlauf – sie zählt ohnehin nicht
 * für Wertung und XP.
 */
export function skipsLessonSteps(steps: readonly PlayStep[], start: number): boolean {
  return steps.slice(0, start).some((s) => s.kind !== 'practice')
}
