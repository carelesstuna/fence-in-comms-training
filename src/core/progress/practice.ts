/**
 * Aufwärmen und Kurz-Check: eingeschobene Seiten einer Lektion, die Übungen aus dem Gedächtnis abfragen.
 *
 * - **Aufwärmen** („was weißt du noch?“) vor der ersten Seite: 2 (bei vielen früheren Lektionen 3) Übungen aus
 *   früheren Lektionen desselben Moduls, aus verschiedenen Lektionen. Mit Abstand: Zuerst kommen offene Fehler („Zum
 *   Nacharbeiten“), dann laut Wiederholungsplan fällige Übungen aus gespielten Lektionen, dann die übrigen aus gespielten
 *   Lektionen, zuletzt solche aus ungespielten. Was in den letzten `PRACTICE_SPACING_HOURS` Stunden beantwortet und
 *   kein offener Fehler ist, bleibt draußen – die Lektion direkt davor fragt das Aufwärmen also erst später ab.
 * - **Kurz-Check** („ohne Nachschauen“) vor der Seite „Merke“ (sonst vor der letzten Seite): 2 Übungen von früheren
 *   Übungsseiten derselben Lektion, aber nicht von den letzten zwei Seiten davor – damit Abstand bleibt. Nur Übungen,
 *   die beim Würfeln neue Werte bekommen (`rollsNewValues`): Eine Auswahl mit nur neu gemischten Antworten wäre
 *   dieselbe Aufgabe wie eben.
 *
 * Bevorzugt werden Produktionsübungen (`isProductionDrill`), danach gewürfelte Übungen; Prüfungsfragen und schwere Typen
 * bleiben draußen. Beide Seiten zählen nicht für Wertung und XP der Lektion, aktualisieren aber die Wiederholungskarten.
 * Die Auswahl hängt nur vom Würfel (Seed des Durchlaufs), dem Profil und dem Fortschritt zum Start ab. In den
 * Einstellungen lassen sich beide Seiten abschalten (`practicePages` im Profil, `warmupFor`, `recapFor`). Reine
 * Funktionen ohne React.
 */
import type { ContentIndex, Lesson, LessonStep } from '../content/index'
import type { Drill } from '../content/schema'
import { meetsRequirement } from '../content/aircraft'
import { matchesProfile, type ProfileFilter } from '../drills/resolve'
import { rollsNewValues } from '../drills/series'
import type { Rng } from '../random/rng'
import { isProductionDrill } from './exam'
import { isDeepDive, lessonPlayed, type ProgressState } from './progress'

export type PracticeMode = 'warmup' | 'recap'

/** Eingeschobene Seite im Lektionsspieler: mehrere Übungen nacheinander. */
export interface PracticeStep {
  kind: 'practice'
  mode: PracticeMode
  drillIds: string[]
}

export const WARMUP_SIZE = 2
export const WARMUP_SIZE_MANY = 3
/** Ab so vielen früheren Lektionen mit passenden Übungen gibt es drei statt zwei Übungen zum Aufwärmen. */
export const WARMUP_MANY_LESSONS = 4
export const RECAP_SIZE = 2
/** Kurz-Check erst ab so vielen Übungsschritten in der Lektion. */
export const RECAP_MIN_DRILLS = 4
/** Abstand: Übungen der letzten so vielen Seiten vor dem Kurz-Check kommen nicht dran. */
export const RECAP_GAP = 2
/**
 * Abstand im Aufwärmen: Was in den letzten so vielen Stunden beantwortet wurde (letzte Wiederholung der Karte), kommt
 * nicht dran – außer es ist ein offener Fehler. Etwa eine Übungssitzung am Abend.
 */
export const PRACTICE_SPACING_HOURS = 12

/**
 * Was der Fortschritt über eine Übung weiß – für die Reihenfolge im Aufwärmen. Ohne diese Angaben zählt nur, ob die
 * Lektion gespielt ist.
 */
export interface PracticeMemory {
  /** Offener Fehler auf der Liste „Zum Nacharbeiten“. */
  mistake: (drillId: string) => boolean
  /** Vor Kurzem beantwortet (letzte Wiederholung vor weniger als `PRACTICE_SPACING_HOURS` Stunden). */
  recent: (drillId: string) => boolean
  /** Laut Wiederholungsplan heute fällig oder noch ohne Karte. */
  due: (drillId: string) => boolean
}

/** Liest offene Fehler und Wiederholungskarten aus dem Fortschritt zum Start eines Durchlaufs. */
export function practiceMemory(p: ProgressState, now: Date): PracticeMemory {
  const reviews = p.reviews ?? {}
  const mistakes = p.mistakes ?? {}
  const t = now.getTime()
  const time = (iso: string | undefined) => (iso ? Date.parse(iso) : NaN)
  // Ende des heutigen Tages (lokal): fällig ist, was bis dahin dran ist – wie im Funk-Drill des Tages
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime()
  return {
    mistake: (id) => Object.hasOwn(mistakes, id),
    recent: (id) => {
      const last = time(reviews[id]?.last_review)
      return Number.isFinite(last) && t - last < PRACTICE_SPACING_HOURS * 3_600_000
    },
    due: (id) => {
      if (!Object.hasOwn(reviews, id)) return true
      const due = time(reviews[id]?.due)
      return !Number.isFinite(due) || due < endOfDay
    },
  }
}

/**
 * Profil, wie Aufwärmen und Kurz-Check es lesen: Sims und Flugzeuge filtern die Übungen, `practicePages: false`
 * (Einstellungen → Anzeige) schaltet beide Seiten ab. Fehlt die Angabe, sind sie an.
 */
export type PracticeProfile = ProfileFilter & { practicePages?: boolean }

/** Aufwärmen und Kurz-Check an? Standard: ja. */
export function practicePagesOn(profile: { practicePages?: boolean }): boolean {
  return profile.practicePages !== false
}

/** Zu schwer oder zu lang für eine schnelle Abfrage: Gedächtnis-Übung, 9-Line, Formulare. */
const HEAVY: readonly Drill['type'][] = ['memory', 'nineline', 'form']

/** Eignet sich die Übung zum Aufwärmen bzw. für den Kurz-Check? Keine Prüfungsfragen, keine schweren Typen. */
export function isPracticeDrill(d: Drill): boolean {
  return !d.exam && !HEAVY.includes(d.type)
}

/** Lektion, die nur aus einem Szenario besteht (z. B. ein Checkride): ohne Aufwärmen und Kurz-Check. */
export function isScenarioOnly(steps: readonly LessonStep[]): boolean {
  return steps.some((s) => s.kind === 'scenario') && !steps.some((s) => s.kind === 'drill')
}

interface Candidate {
  drillId: string
  /** Herkunft: Lektion (Aufwärmen) – je Herkunft zuerst nur eine Übung. */
  origin: string
  production: boolean
  /** Bekommt beim Würfeln neue Werte (`rollsNewValues`). */
  rolls: boolean
  /** Kleiner = bevorzugt (`warmupTier`); höhere Stufen nur zum Auffüllen. */
  tier: number
}

/**
 * Stufe einer Übung im Aufwärmen (kleiner = früher dran): 0 offener Fehler, 1 aus gespielter Lektion und fällig, 2 aus
 * gespielter Lektion, 3 aus ungespielter Lektion. null = bleibt draußen (vor Kurzem beantwortet, kein offener Fehler).
 * Ohne `memory` zählt nur, ob die Lektion gespielt ist (Stufe 1 bzw. 3).
 */
export function warmupTier(
  drillId: string,
  played: boolean,
  memory?: PracticeMemory,
): number | null {
  if (!memory) return played ? 1 : 3
  if (memory.mistake(drillId)) return 0
  if (memory.recent(drillId)) return null
  if (!played) return 3
  return memory.due(drillId) ? 1 : 2
}

/**
 * Wählt `count` Übungen: Stufe für Stufe (bevorzugte zuerst), darin erst je Herkunft eine, dann auffüllen –
 * Produktionsübungen jeweils vor den anderen, dann gewürfelte, sonst nach Würfel. Das Ergebnis ist gemischt.
 */
function pickSpread(candidates: readonly Candidate[], count: number, rng: Rng): string[] {
  const order = rng
    .shuffle(candidates)
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        Number(b.production) - Number(a.production) ||
        Number(b.rolls) - Number(a.rolls),
    )
  const picked: Candidate[] = []
  const taken = (c: Candidate) => picked.some((p) => p.drillId === c.drillId)
  for (const tier of [...new Set(order.map((c) => c.tier))]) {
    const pool = order.filter((c) => c.tier === tier)
    for (const c of pool)
      if (picked.length < count && !taken(c) && !picked.some((p) => p.origin === c.origin))
        picked.push(c)
    for (const c of pool) if (picked.length < count && !taken(c)) picked.push(c)
  }
  return rng.shuffle(picked).map((c) => c.drillId)
}

/**
 * Übungen zum Aufwärmen vor einer Lektion (leer = keine Aufwärmseite): nicht bei der ersten Lektion eines Moduls, nicht
 * bei Lektionen aus nur einem Szenario, nicht mit `warmup: false`. Früher heißt: vorher in `lessons` des Moduls laut
 * curriculum.yaml. Lektionen mit `requiredFor`, die nicht zum Profil passen, bleiben draußen, ebenso Vertiefungen
 * (`isDeepDive`), die `played` nicht als gespielt meldet, und Übungen, die nicht zum Profil passen oder in dieser
 * Lektion selbst vorkommen. Mit `memory` gilt die Reihenfolge nach `warmupTier` (offene Fehler zuerst, vor Kurzem
 * Beantwortetes nie). Gibt es weniger als zwei Kandidaten, entfällt die Seite.
 */
export function pickWarmup(
  index: ContentIndex,
  lesson: Lesson,
  profile: ProfileFilter,
  played: (lessonId: string) => boolean,
  rng: Rng,
  memory?: PracticeMemory,
): string[] {
  if (lesson.warmup === false || isScenarioOnly(lesson.steps)) return []
  const module = index.modules.get(lesson.module)
  const at = module?.lessons.indexOf(lesson.id) ?? -1
  if (!module || at <= 0) return []
  const own = new Set(lesson.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : [])))
  const candidates: Candidate[] = []
  for (const lid of module.lessons.slice(0, at)) {
    const source = index.lessons.get(lid)
    if (!source || !meetsRequirement(source.requiredFor, profile.aircraft, index.aircraftTypes))
      continue
    if (isDeepDive(index, lid) && !played(lid)) continue
    for (const s of source.steps) {
      if (
        s.kind !== 'drill' ||
        own.has(s.drillId) ||
        candidates.some((c) => c.drillId === s.drillId)
      )
        continue
      const d = index.drills.get(s.drillId)
      if (!d || !isPracticeDrill(d) || !matchesProfile(d, profile)) continue
      const tier = warmupTier(d.id, played(lid), memory)
      if (tier === null) continue
      candidates.push({
        drillId: d.id,
        origin: lid,
        production: isProductionDrill(d),
        rolls: rollsNewValues(d, index.exchanges),
        tier,
      })
    }
  }
  if (candidates.length < WARMUP_SIZE) return []
  const lessons = new Set(candidates.map((c) => c.origin)).size
  return pickSpread(
    candidates,
    lessons >= WARMUP_MANY_LESSONS ? WARMUP_SIZE_MANY : WARMUP_SIZE,
    rng,
  )
}

const MERKE = /^#{1,6}\s*Merke\b/

/** Wo der Kurz-Check hinkommt: vor die Seite, die mit der Überschrift „Merke“ beginnt, sonst vor die letzte Seite. */
export function recapPosition(steps: readonly LessonStep[]): number {
  const merke = steps.findIndex((s) => s.kind === 'read' && MERKE.test(s.markdown.trim()))
  return merke >= 0 ? merke : Math.max(0, steps.length - 1)
}

export interface RecapPlan {
  /** Index des Schritts, vor dem der Kurz-Check steht. */
  before: number
  drillIds: string[]
}

/**
 * Kurz-Check einer Lektion (null = keiner): nur bei mindestens `RECAP_MIN_DRILLS` Übungsschritten, nicht bei Lektionen
 * aus nur einem Szenario, nicht mit `recap: false`. `steps` sind die Schritte, wie sie gespielt werden (schon nach Profil
 * gefiltert, ohne eingeschobene Seiten). Kandidaten sind nur Übungen, die beim Würfeln neue Werte bekommen
 * (`rollsNewValues`) – „neu gewürfelt“ heißt eine neue Aufgabe, nicht nur neu gemischte Antworten. Gibt es weniger als
 * zwei Kandidaten, entfällt die Seite.
 */
export function planRecap(
  index: ContentIndex,
  lesson: Lesson,
  steps: readonly LessonStep[],
  rng: Rng,
): RecapPlan | null {
  if (lesson.recap === false || isScenarioOnly(steps)) return null
  if (steps.filter((s) => s.kind === 'drill').length < RECAP_MIN_DRILLS) return null
  const before = recapPosition(steps)
  const cut = Math.max(0, before - RECAP_GAP)
  // Was eben erst dran war (auch als Wiederholung derselben Übung), bleibt draußen
  const recent = new Set(
    steps.slice(cut, before).flatMap((s) => (s.kind === 'drill' ? [s.drillId] : [])),
  )
  const candidates: Candidate[] = []
  for (const s of steps.slice(0, cut)) {
    if (
      s.kind !== 'drill' ||
      recent.has(s.drillId) ||
      candidates.some((c) => c.drillId === s.drillId)
    )
      continue
    const d = index.drills.get(s.drillId)
    if (!d || !isPracticeDrill(d) || !rollsNewValues(d, index.exchanges)) continue
    candidates.push({
      drillId: d.id,
      origin: d.id,
      production: isProductionDrill(d),
      rolls: true,
      tier: 0,
    })
  }
  if (candidates.length < RECAP_SIZE) return null
  return { before, drillIds: pickSpread(candidates, RECAP_SIZE, rng) }
}

/**
 * Aufwärmen zum Start eines Durchlaufs, wie der Lektionsspieler es braucht: gespielte Lektionen, offene Fehler und
 * Wiederholungskarten aus dem Fortschritt (`practiceMemory`). Leer, wenn Aufwärmen und Kurz-Check in den Einstellungen
 * aus sind.
 */
export function warmupFor(
  index: ContentIndex,
  lesson: Lesson,
  profile: PracticeProfile,
  p: ProgressState,
  rng: Rng,
  now: Date = new Date(),
): string[] {
  if (!practicePagesOn(profile)) return []
  return pickWarmup(
    index,
    lesson,
    profile,
    (lid) => lessonPlayed(p, lid),
    rng,
    practiceMemory(p, now),
  )
}

/** Kurz-Check eines Durchlaufs (`planRecap`) – null, wenn Aufwärmen und Kurz-Check in den Einstellungen aus sind. */
export function recapFor(
  index: ContentIndex,
  lesson: Lesson,
  steps: readonly LessonStep[],
  profile: { practicePages?: boolean },
  rng: Rng,
): RecapPlan | null {
  return practicePagesOn(profile) ? planRecap(index, lesson, steps, rng) : null
}

/** Fügt die Seiten ein: Aufwärmen vorn, Kurz-Check vor dem Schritt `recap.before`. */
export function withPracticePages<T extends LessonStep>(
  steps: readonly T[],
  warmup: readonly string[],
  recap: RecapPlan | null,
): (T | PracticeStep)[] {
  const out: (T | PracticeStep)[] = []
  if (warmup.length) out.push({ kind: 'practice', mode: 'warmup', drillIds: [...warmup] })
  steps.forEach((s, i) => {
    if (recap && i === recap.before)
      out.push({ kind: 'practice', mode: 'recap', drillIds: recap.drillIds })
    out.push(s)
  })
  return out
}
