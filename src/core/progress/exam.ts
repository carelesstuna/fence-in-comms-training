/**
 * Modulprüfung: Fragen aus dem Pool der Übungen mit `exam: true`, gewichtet nach Lektionen.
 * Reine Funktionen ohne React. Der Pool liegt in `content/drills/exam-*.yaml`; die Lektion einer Prüfungsfrage steht
 * am Anfang ihrer ID (`m3-l5-x-ready` gehört zu `m3-l5`). Pflichtfragen – je Kernziel des Moduls eine – tragen nach der
 * Lektion `-pflicht-` in der ID (`m3-l5-pflicht-line-up`) und kommen in jeder Prüfung dran.
 */
import type { ContentIndex } from '../content/index'
import type { Drill, Module } from '../content/schema'
import { meetsRequirement } from '../content/aircraft'
import { matchesProfile, type ProfileFilter } from '../drills/resolve'
import type { Rng } from '../random/rng'
import { drillLessonId, isDeepDive } from './progress'

/** Höchstens so viele Fragen je Lektion in einer Prüfung (mehr nur bei zu wenigen Lektionen, siehe `maxPerLesson`). */
export const MAX_PER_LESSON = 2

/**
 * Höchstzahl je Lektion: `MAX_PER_LESSON` – außer das Modul hat zu wenige Lektionen für die Sollgröße (Modul 3 hat
 * vorerst nur eine), dann so viele, dass die Prüfung voll wird.
 */
export function maxPerLesson(lessons: number, size: number): number {
  return Math.max(MAX_PER_LESSON, Math.ceil(size / Math.max(1, lessons)))
}
/**
 * Mindestanteil produzierender Aufgaben je Prüfung (`isProducingTask`), sofern der Pool sie hergibt: Die
 * Kernkompetenz ist, einen Funkspruch selbst zu sagen – nicht, ihn wiederzuerkennen oder aus Bausteinen zu legen.
 */
export const MIN_PRODUCING_SHARE = 0.5

/** Mindestzahl produzierender Aufgaben in einer Prüfung mit `size` Fragen: mindestens die Hälfte. */
export function minProducing(size: number): number {
  return Math.ceil(size * MIN_PRODUCING_SHARE)
}

/** Platzhalter für das eigene Rufzeichen bzw. das des Flights in einer Antwort. */
const OWN_CALLSIGN = /\{(callsign|flightName|flight|self|lead|two|three|four)\b/
/** Zahlwörter zählen nicht als Funkspruch („seven six zero zero“ ist nur ein Transpondercode, „zwei Gruppen“ eine Zahl). */
const NUMBER_WORDS = new Set(
  'zero one two three four five six seven eight nine niner decimal point thousand hundred null eins ein zwei drei vier fünf sechs sieben acht neun'.split(
    ' ',
  ),
)

/**
 * Produktionsaufgabe: Man tippt oder baut einen Funkspruch bzw. liest ihn zurück – `call` (nicht Schweigen), `build`
 * und `input`, deren Antwort ein Funkspruch ist: mit eigenem Rufzeichen oder aus mindestens drei Wörtern, die keine
 * Zahlen sind („say again frequency“). Eine Zahl, ein Buchstabe oder „angels 12“ zählt nicht.
 */
export function isProductionDrill(d: Drill): boolean {
  if (d.type === 'call') return d.expect !== 'silence'
  if (d.type === 'build') return true
  if (d.type !== 'input') return false
  return d.accept.some((a) => {
    if (OWN_CALLSIGN.test(a)) return true
    const words = a
      .replace(/\{[^}]*\}/g, ' ')
      .toLowerCase()
      .split(/[^a-zäöüß]+/)
      .filter((w) => w.length > 1 && !NUMBER_WORDS.has(w))
    return words.length >= 3
  })
}

/**
 * Produzierende Prüfungsaufgabe: Die Antwort steht nirgends, man tippt oder spricht sie selbst – einen Funkspruch
 * (`call`, nicht Schweigen), einen Readback aus dem Kopf (`memory`) oder einen Freitext, dessen Antwort ein Funkspruch
 * ist (`input`, wie bei `isProductionDrill`). Geschlossen sind Auswahl, Zuordnen, Reihenfolge, Antippen und auch der
 * Baukasten (`build`): Dort liegen die Wörter schon da.
 */
export function isProducingTask(d: Drill): boolean {
  if (d.type === 'build') return false
  if (d.type === 'memory') return true
  return isProductionDrill(d)
}

/** Kennzeichen einer Pflichtfrage in der ID, direkt nach der Lektion: `<lektion>-pflicht-<thema>`. */
export const CORE_MARK = 'pflicht'

/**
 * Pflichtfrage: prüft ein Kernziel des Moduls und kommt in jeder Prüfung dran, sofern sie zum Profil passt. Erkennbar
 * an der ID: `<lektion>-pflicht-<thema>` (z. B. `m3-l5-pflicht-line-up` gehört zu `m3-l5`).
 */
export function isCoreQuestion(module: Module, drillId: string): boolean {
  const lid = examLessonId(module, drillId)
  return !!lid && drillId.startsWith(`${lid}-${CORE_MARK}-`)
}

/** Pflichtfragen eines Moduls in Lehrplan-Reihenfolge (ohne Profil-Filter). */
export function corePool(index: ContentIndex, moduleId: string): string[] {
  const m = index.modules.get(moduleId)
  if (!m) return []
  return [...examPool(index, moduleId).values()].flat().filter((id) => isCoreQuestion(m, id))
}

export interface ExamQuestion {
  /** Übungs-ID. */
  id: string
  /** Lektion, zu der die Frage gehört. */
  lessonId: string
}

/** Lektion einer Prüfungsfrage: die Lektion des Moduls, mit deren ID die Übungs-ID beginnt. */
export function examLessonId(module: Module, drillId: string): string | undefined {
  return module.lessons.find((lid) => drillId.startsWith(`${lid}-`))
}

/** Pool eines Moduls: Prüfungsfragen je Lektion (in Lehrplan-Reihenfolge, nur Lektionen mit Fragen). */
export function examPool(index: ContentIndex, moduleId: string): Map<string, string[]> {
  const pool = new Map<string, string[]>()
  const m = index.modules.get(moduleId)
  if (!m) return pool
  for (const lid of m.lessons) {
    const ids = [...index.drills.values()]
      .filter((d) => d.exam && d.id.startsWith(`${lid}-`))
      .map((d) => d.id)
    if (ids.length > 0) pool.set(lid, ids)
  }
  return pool
}

/** Hat das Modul eine Prüfung (Eintrag im Lehrplan und mindestens eine Frage)? */
export function hasExam(index: ContentIndex, moduleId: string): boolean {
  const m = index.modules.get(moduleId)
  return !!m?.exam && m.status === 'available' && examPool(index, moduleId).size > 0
}

/**
 * Fragen des Einstufungstests für ein Profil, in Lehrplan-Reihenfolge. Wie bei `pickExam` bleiben Fragen draußen, die
 * nicht zum Profil passen (Sim, Flugzeug) oder aus Lektionen stammen, die für das Profil nur optional sind
 * (`requiredFor`, z. B. der Overhead ohne Jet). Fragen aus Vertiefungen (`isDeepDive`) fragt die Einstufung nie ab –
 * sie prüft, ob man das Modul überspringen kann, und dafür zählen Vertiefungen nicht. Ohne Profil: alle übrigen.
 */
export function placementDrills(
  index: ContentIndex,
  moduleId: string,
  profile?: ProfileFilter,
): string[] {
  const m = index.modules.get(moduleId)
  return (m?.placement?.drills ?? []).filter((id) => {
    const lid = drillLessonId(index, id, moduleId)
    if (lid && isDeepDive(index, lid)) return false
    if (!profile) return true
    const d = index.drills.get(id)
    const lesson = index.lessons.get(lid ?? '')
    return (
      !!d &&
      matchesProfile(d, profile) &&
      meetsRequirement(lesson?.requiredFor, profile.aircraft, index.aircraftTypes)
    )
  })
}

/**
 * Stellt eine Prüfung zusammen:
 * 1. alle Pflichtfragen (`isCoreQuestion`), je Kernziel eine;
 * 2. produzierende Aufgaben (`isProducingTask`), bis mindestens die Hälfte der Sollgröße erreicht ist
 *    (`minProducing`), möglichst aus verschiedenen Lektionen – eine weitere aus derselben Lektion nur, wenn danach noch
 *    jede Lektion eine Frage bekommt. Gibt der Pool das nicht her, geht die Hälfte vor;
 * 3. eine Frage je Lektion, die noch keine hat;
 * 4. (in zufälliger Lektionsfolge) eine weitere, bis die Sollgröße erreicht ist.
 * Höchstens `maxPerLesson` je Lektion – mehr nur für Pflichtfragen oder wenn die Hälfte sonst nicht zu schaffen ist (im
 * Inhalt kommt das nicht vor, ein Test prüft es). Passt eine Frage nicht zum Profil (Sim, Flugzeug), bleibt sie draußen, ebenso
 * Lektionen, die für das Profil nur optional sind (`requiredFor`) – samt ihren Pflichtfragen. Vertiefungen
 * (`isDeepDive`) bleiben draußen, solange `played` sie nicht als selbst gespielt meldet (ohne `played`: nie dabei). Am
 * Ende sind die Fragen gemischt, damit man nicht Lektion für Lektion durchgeht.
 */
export function pickExam(
  index: ContentIndex,
  moduleId: string,
  rng: Rng,
  profile?: ProfileFilter,
  played: (lessonId: string) => boolean = () => false,
): ExamQuestion[] {
  const m = index.modules.get(moduleId)
  if (!m?.exam) return []
  const size = m.exam.size
  const candidates = new Map<string, string[]>()
  for (const [lid, ids] of examPool(index, moduleId)) {
    if (isDeepDive(index, lid) && !played(lid)) continue
    if (
      profile &&
      !meetsRequirement(index.lessons.get(lid)?.requiredFor, profile.aircraft, index.aircraftTypes)
    )
      continue
    const ok = ids.filter((id) => !profile || matchesProfile(index.drills.get(id)!, profile))
    if (ok.length > 0) candidates.set(lid, rng.shuffle(ok))
  }
  const lessons = [...candidates.keys()]
  const cap = maxPerLesson(lessons.length, size)
  const picked: ExamQuestion[] = []
  const used = new Set<string>()
  const count = (lid: string) => picked.filter((q) => q.lessonId === lid).length
  const producing = (id: string) => isProducingTask(index.drills.get(id)!)
  let production = 0
  const take = (lid: string, ok: (id: string) => boolean = () => true) => {
    const id = candidates.get(lid)?.find((x) => !used.has(x) && ok(x))
    if (!id) return false
    used.add(id)
    picked.push({ id, lessonId: lid })
    if (producing(id)) production++
    return true
  }

  // 1. Pflichtfragen – auch über die Höchstzahl je Lektion hinaus
  for (const lid of lessons) {
    for (const id of candidates.get(lid)!) {
      if (picked.length < size && isCoreQuestion(m, id)) take(lid, (x) => x === id)
    }
  }
  // 2. Produzierende Aufgaben bis zur Hälfte
  const want = minProducing(size)
  const productive = rng.shuffle(lessons.filter((lid) => candidates.get(lid)!.some(producing)))
  const addProducing = (limit: number, keepSpread: boolean) => {
    for (let round = 0; round < limit; round++) {
      for (const lid of productive) {
        if (production >= want || picked.length >= size) return
        if (count(lid) !== round) continue
        // Eine weitere aus derselben Lektion darf keiner anderen Lektion den Platz nehmen
        const empty = lessons.filter((l) => count(l) === 0).length
        if (keepSpread && round > 0 && picked.length + 1 + empty > size) continue
        take(lid, producing)
      }
    }
  }
  addProducing(cap, true)
  // Gibt der Pool das so nicht her, geht die Hälfte vor – auch über die Höchstzahl je Lektion hinaus
  addProducing(size, false)
  // 3. Jede Lektion einmal
  for (const lid of lessons) {
    if (picked.length >= size) break
    if (count(lid) === 0) take(lid)
  }
  // 4. Auffüllen
  for (let round = 1; round < cap && picked.length < size; round++) {
    for (const lid of rng.shuffle(lessons)) {
      if (picked.length >= size) break
      if (count(lid) <= round) take(lid)
    }
  }
  return rng.shuffle(picked)
}
