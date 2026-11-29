/**
 * Aufwärmen und Kurz-Check: eingeschobene Seiten einer Lektion, die Übungen neu gewürfelt aus dem Gedächtnis abfragen.
 *
 * - **Aufwärmen** („was weißt du noch?“) vor der ersten Seite: 2 (bei vielen früheren Lektionen 3) Übungen aus
 *   früheren Lektionen desselben Moduls, bevorzugt aus gespielten Lektionen und aus verschiedenen Lektionen.
 * - **Kurz-Check** („ohne Nachschauen“) vor der Seite „Merke“ (sonst vor der letzten Seite): 2 Übungen von früheren
 *   Übungsseiten derselben Lektion, aber nicht von den letzten zwei Seiten davor – damit Abstand bleibt.
 *
 * Bevorzugt werden Produktionsübungen (`isProductionDrill`); Prüfungsfragen und schwere Typen bleiben draußen. Beide
 * Seiten zählen nicht für Wertung und XP der Lektion, aktualisieren aber die Wiederholungskarten. Die Auswahl hängt
 * nur vom Würfel (Seed des Durchlaufs), dem Profil und den gespielten Lektionen ab. Reine Funktionen ohne React.
 */
import type { ContentIndex, Lesson, LessonStep } from '../content/index'
import type { Drill } from '../content/schema'
import { meetsRequirement } from '../content/aircraft'
import { matchesProfile, type ProfileFilter } from '../drills/resolve'
import type { Rng } from '../random/rng'
import { isProductionDrill } from './exam'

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
  /** 0 = bevorzugt (gespielte Lektion), 1 = nur zum Auffüllen. */
  tier: number
}

/**
 * Wählt `count` Übungen: Stufe für Stufe (bevorzugte zuerst), darin erst je Herkunft eine, dann auffüllen –
 * Produktionsübungen jeweils vor den anderen, sonst nach Würfel. Das Ergebnis ist gemischt.
 */
function pickSpread(candidates: readonly Candidate[], count: number, rng: Rng): string[] {
  const order = rng
    .shuffle(candidates)
    .sort((a, b) => a.tier - b.tier || Number(b.production) - Number(a.production))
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
 * curriculum.yaml. Lektionen mit `requiredFor`, die nicht zum Profil passen, bleiben draußen, ebenso Übungen, die nicht
 * zum Profil passen oder in dieser Lektion selbst vorkommen. Gibt es weniger als zwei Kandidaten, entfällt die Seite.
 */
export function pickWarmup(
  index: ContentIndex,
  lesson: Lesson,
  profile: ProfileFilter,
  played: (lessonId: string) => boolean,
  rng: Rng,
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
    for (const s of source.steps) {
      if (
        s.kind !== 'drill' ||
        own.has(s.drillId) ||
        candidates.some((c) => c.drillId === s.drillId)
      )
        continue
      const d = index.drills.get(s.drillId)
      if (!d || !isPracticeDrill(d) || !matchesProfile(d, profile)) continue
      candidates.push({
        drillId: d.id,
        origin: lid,
        production: isProductionDrill(d),
        tier: played(lid) ? 0 : 1,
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
 * gefiltert, ohne eingeschobene Seiten). Gibt es weniger als zwei Kandidaten, entfällt die Seite.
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
    if (!d || !isPracticeDrill(d)) continue
    candidates.push({ drillId: d.id, origin: d.id, production: isProductionDrill(d), tier: 0 })
  }
  if (candidates.length < RECAP_SIZE) return null
  return { before, drillIds: pickSpread(candidates, RECAP_SIZE, rng) }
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
