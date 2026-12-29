/**
 * Fortschritt, Freischaltung, XP und Ränge – reine Funktionen ohne React.
 */
import { meetsRequirement } from '../content/aircraft'
import type { ContentIndex } from '../content/index'
import type { LearningPath, Module, Rank } from '../content/schema'
import { t } from '../i18n'
import type { DailyRecord, ReviewCard } from './review'
import type { Stats } from './achievements'
import type { MistakeRecord } from './mistakes'

export interface LessonRecord {
  completedAt: string
  bestScore: number
  attempts: number
  /**
   * Lektion mit Checkride-Szenario: nach der Checkride-Regel bestanden (einmal bestanden bleibt bestanden). Fehlt bei
   * anderen Lektionen und in älteren Ständen – dann gilt die Lektion wie bisher als erledigt. Nicht bestanden sperrt
   * nichts: Die Lektion zählt als gespielt (auch für „Modul erledigt“), steht aber wieder offen (`lessonState`).
   */
  checkride?: boolean
}

export interface PlacementRecord {
  /** Letzter Versuch. */
  at: string
  score: number
  /** Einmal bestanden bleibt bestanden. */
  passed: boolean
  /** Ältere Stände haben die folgenden Felder noch nicht. */
  bestScore?: number
  attempts?: number
  passedAt?: string
}

export interface ExamRecord {
  /** Letzter Versuch. */
  at: string
  score: number
  bestScore: number
  attempts: number
  /** Einmal bestanden bleibt bestanden. */
  passed: boolean
  passedAt?: string
}

export interface CheckrideRecord {
  /** Letzter Versuch. */
  at: string
  score: number
  bestScore: number
  attempts: number
  /** Einmal bestanden bleibt bestanden. */
  passed: boolean
  passedAt?: string
}

export interface ProgressState {
  xp: number
  lessons: Record<string, LessonRecord>
  placements: Record<string, PlacementRecord>
  /** Modulprüfungen je Modul-ID. */
  exams: Record<string, ExamRecord>
  /** Checkrides je Rang-ID. */
  checkrides: Record<string, CheckrideRecord>
  /** Wiederholungskarten je Übungs-ID (Funk-Drill des Tages). */
  reviews: Record<string, ReviewCard>
  /** Serie des Funk-Drills. */
  daily: DailyRecord
  hangarSeen: string[]
  /** Zähler für Abzeichen (richtige Funksprüche, Schweigen, Einstellen …). */
  stats: Stats
  /** Erreichte Abzeichen je ID. */
  achievements: Record<string, { at: string }>
  /**
   * Module, die bewusst freigeschaltet wurden („Direkt zu Modul X“). Ein Kernmodul öffnet damit auch die Kernmodule
   * davor, ein Zusatz- oder Einsatzmodul nur sich selbst. Sie gelten nicht als erledigt – auch nicht für
   * Checkride-Voraussetzungen.
   */
  unlocked: string[]
  /** Merk-Übungen: höchste geschaffte Stufe (1–8) je Übungs-ID. */
  memory: Record<string, number>
  /**
   * Module, deren Lektionen einmal alle erledigt waren. Kommen später Lektionen dazu, bleibt das Modul erledigt –
   * die neuen Lektionen stehen offen, sperren aber nichts wieder (`recordModulesDone`). Module im Aufbau nie.
   */
  modulesDone: string[]
  /**
   * Module, die die Umstellung auf den Lehrplan nach Flugschul-Logik (Migration v6) in `unlocked` eingetragen hat, weil
   * sie vorher offen waren. Nur für die Anzeige („aus deinem bisherigen Stand geöffnet“ statt „direkt freigeschaltet“,
   * ohne „Freischaltung zurücknehmen“); ob ein Modul offen ist, entscheidet allein `unlocked`.
   */
  openedByUpdate: string[]
  /** „Zum Nacharbeiten“: falsch beantwortete Übungen je Übungs-ID, bis sie einmal richtig sind (`mistakes.ts`). */
  mistakes: Record<string, MistakeRecord>
  /**
   * XP aus Einstufungen und Modulprüfungen zusammen – für den Deckel (`testXpCap`). Fehlt in älteren Ständen und bis
   * zum ersten Test mit XP; dann gilt die Schätzung aus den bestandenen Tests (`testXpEarned`).
   */
  testXp?: number
}

export const EMPTY_PROGRESS: ProgressState = {
  xp: 0,
  lessons: {},
  placements: {},
  exams: {},
  checkrides: {},
  reviews: {},
  daily: { streak: 0, best: 0, days: 0 },
  hangarSeen: [],
  stats: { correctCalls: 0, cleanCalls: 0, silences: 0, tunes: 0, perfectScenarios: 0 },
  achievements: {},
  unlocked: [],
  memory: {},
  modulesDone: [],
  openedByUpdate: [],
  mistakes: {},
}

export type ModuleState = 'planned' | 'locked' | 'available' | 'done'
export type LessonState = 'locked' | 'available' | 'done'

/** Steht die Lektion in ihrem Modul unter `deepDive`? Ältere oder gebaute Indizes ohne das Feld: nein. */
const inDeepDive = (m: Module | undefined, lessonId: string) => !!m?.deepDive?.includes(lessonId)

/**
 * Lektion zur Vertiefung (`deepDive` am Modul): Stoff über den Funk hinaus, den es in den Sims so nicht gibt. Sie ist
 * für niemanden Pflicht – zählt nicht für „Modul erledigt“ und nicht im Fortschritt, wird nicht empfohlen und kommt
 * in Modulprüfung, Aufwärmen und Funk-Drill erst vor, wenn man sie selbst gespielt hat, in der Einstufung nie.
 */
export function isDeepDive(index: ContentIndex, lessonId: string): boolean {
  const moduleId = index.lessons.get(lessonId)?.module
  return !!moduleId && inDeepDive(index.modules.get(moduleId), lessonId)
}

/**
 * Lektionen, die für „Modul erledigt“ zählen: alle ohne `requiredFor`, ohne Vertiefung. Lektionen, die nur für manche
 * Profile Pflicht sind (der Overhead für Jets), zählen nie mit – so bleibt „erledigt“ unabhängig vom Profil.
 */
export function requiredLessons(index: ContentIndex, m: Module): string[] {
  return m.lessons.filter((id) => !index.lessons.get(id)?.requiredFor && !inDeepDive(m, id))
}

const allLessonsDone = (index: ContentIndex, m: Module, p: ProgressState) => {
  const ids = requiredLessons(index, m)
  return ids.length > 0 && ids.every((id) => p.lessons[id])
}

/**
 * Erledigt: Einstufung oder Modulprüfung bestanden, in `modulesDone` oder alle Pflichtlektionen gespielt. Ein Modul im
 * Aufbau (`building`) zählt nur über seine bisherigen Lektionen, nicht über `modulesDone` (siehe `recordModulesDone`).
 */
export function isModuleDone(index: ContentIndex, m: Module, p: ProgressState): boolean {
  if (m.status !== 'available') return false
  if (p.placements?.[m.id]?.passed) return true
  if (p.exams?.[m.id]?.passed) return true
  if (!m.building && (p.modulesDone ?? []).includes(m.id)) return true
  return allLessonsDone(index, m, p)
}

/**
 * Wie eine Lektion für ein Profil zählt: `all` = für alle Pflicht, `aircraft` = Pflicht für ein Flugzeug im Profil
 * (`requiredFor` erfüllt), `optional` = für dieses Profil freiwillig, `deepDive` = Vertiefung, für niemanden Pflicht
 * (geht `requiredFor` vor).
 */
export type LessonDuty = 'all' | 'aircraft' | 'optional' | 'deepDive'

export function lessonDuty(
  index: ContentIndex,
  lessonId: string,
  aircraft: readonly string[],
): LessonDuty {
  if (isDeepDive(index, lessonId)) return 'deepDive'
  const req = index.lessons.get(lessonId)?.requiredFor
  if (!req) return 'all'
  return meetsRequirement(req, aircraft, index.aircraftTypes) ? 'aircraft' : 'optional'
}

/**
 * Lektionen eines Moduls, die für dieses Profil Pflicht sind (`all` oder `aircraft`, ohne Vertiefung), in
 * Lehrplan-Reihenfolge – für die Fortschrittsanzeige des Moduls, die empfohlene nächste Lektion und „Weiter“. Ob das
 * Modul erledigt ist, entscheidet `requiredLessons`.
 */
export function profileLessons(
  index: ContentIndex,
  m: Module,
  aircraft: readonly string[],
): string[] {
  return m.lessons.filter((id) => {
    const duty = lessonDuty(index, id, aircraft)
    return duty === 'all' || duty === 'aircraft'
  })
}

/**
 * Module, deren Lektionen gerade alle erledigt sind, in `modulesDone` eintragen – so bleiben sie erledigt, wenn
 * später Lektionen dazukommen (z. B. m2-l10 Bullseye in 0.3.0). Der Store ruft das bei jeder Änderung des
 * Fortschritts und beim Start auf. Gibt es nichts Neues, kommt derselbe Stand zurück.
 *
 * Module im Aufbau (`building`) kommen nie hinein – ihre späteren Lektionen sollen zählen. Steht so ein Modul schon
 * dort (aus einer Version ohne diese Regel), fällt es heraus; erledigt bleibt es, solange alle bisherigen Lektionen
 * gespielt sind.
 */
export function recordModulesDone(index: ContentIndex, p: ProgressState): ProgressState {
  const building = new Set(index.curriculum.modules.filter((m) => m.building).map((m) => m.id))
  const before = p.modulesDone ?? []
  const have = before.filter((id) => !building.has(id))
  const added = index.curriculum.modules
    .filter(
      (m) =>
        m.status === 'available' &&
        !m.building &&
        !have.includes(m.id) &&
        allLessonsDone(index, m, p),
    )
    .map((m) => m.id)
  return added.length > 0 || have.length < before.length
    ? { ...p, modulesDone: [...have, ...added] }
    : p
}

/**
 * Womit ein Modul erledigt ist – für Meldungen wie „das Modul hattest du schon per Einstufung erledigt“.
 * Mehreres zugleich: Einstufung vor Prüfung vor Lektionen. null, wenn es nicht erledigt ist.
 */
export function doneVia(
  index: ContentIndex,
  m: Module,
  p: ProgressState,
): 'placement' | 'exam' | 'lessons' | null {
  if (!isModuleDone(index, m, p)) return null
  if (p.placements?.[m.id]?.passed) return 'placement'
  if (p.exams?.[m.id]?.passed) return 'exam'
  return 'lessons'
}

/** Spielbare Module der Grundausbildung in Lehrplan-Reihenfolge. */
function coreModules(index: ContentIndex): Module[] {
  return index.curriculum.modules.filter((x) => x.group === 'core' && x.status === 'available')
}

/** Spielbare Module mit Einstufungstest in Lehrplan-Reihenfolge – fürs Onboarding, die Modulkarten und das Profil. */
export function placeableModules(index: ContentIndex): Module[] {
  return index.curriculum.modules.filter(
    (m) => m.status === 'available' && m.placement && m.placement.drills.length > 0,
  )
}

/** Bewusst freigeschaltet („Direkt zu Modul X“)? Ältere Stände haben das Feld nicht. */
export function isUnlocked(p: ProgressState, moduleId: string): boolean {
  return (p.unlocked ?? []).includes(moduleId)
}

/** Erreicht: erledigt oder bewusst freigeschaltet. Alles davor ist dann offen. */
const reached = (index: ContentIndex, m: Module, p: ProgressState) =>
  isModuleDone(index, m, p) || isUnlocked(p, m.id)

/**
 * Module, nach denen ein Zusatz-, Einsatz- oder Abschlussmodul empfohlen ist: `opensAfter` aus dem Lehrplan, ohne
 * Angabe die ganze Grundausbildung. Geplante Module fallen weg – sie lassen sich noch nicht erledigen. Kernmodule
 * haben keine (sie gehen der Reihe nach).
 */
export function modulePrerequisites(index: ContentIndex, moduleId: string): Module[] {
  const m = index.modules.get(moduleId)
  if (!m || m.group === 'core') return []
  if (!m.opensAfter) return coreModules(index)
  return m.opensAfter.flatMap((id) => {
    const x = index.modules.get(id)
    return x && x.status === 'available' ? [x] : []
  })
}

/**
 * Kernmodule schalten nacheinander frei – und alle bis zum am weitesten erreichten Modul (per Einstufung erledigt oder
 * bewusst freigeschaltet). Andere Module öffnen sich, wenn ihre empfohlenen Module (`modulePrerequisites`) erledigt sind
 * oder wenn sie selbst bewusst freigeschaltet sind; das Freischalten eines anderen Moduls zählt dafür nicht.
 */
export function moduleState(index: ContentIndex, p: ProgressState, moduleId: string): ModuleState {
  const m = index.modules.get(moduleId)
  if (!m || m.status !== 'available') return 'planned'
  if (isModuleDone(index, m, p)) return 'done'
  if (m.group === 'core') {
    const core = coreModules(index)
    const i = core.findIndex((x) => x.id === m.id)
    if (i <= 0 || isModuleDone(index, core[i - 1], p)) return 'available'
    return core.slice(i).some((x) => reached(index, x, p)) ? 'available' : 'locked'
  }
  if (isUnlocked(p, m.id)) return 'available'
  return modulePrerequisites(index, m.id).every((x) => isModuleDone(index, x, p))
    ? 'available'
    : 'locked'
}

/** Begonnen: mindestens eine Lektion des Moduls ist erledigt (gespielt oder aus einem früheren Stand übernommen). */
export function isModuleStarted(m: Module, p: ProgressState): boolean {
  return m.lessons.some((id) => !!p.lessons[id])
}

/**
 * Übersprungen: ein Kernmodul, nicht erledigt und noch nicht begonnen, aber ein späteres Kernmodul ist schon erreicht.
 * Ein begonnenes Modul heißt nie „übersprungen“ – es zeigt, wie viele Lektionen gespielt sind. Zählt erst als erledigt,
 * wenn alle Pflichtlektionen gespielt sind (`requiredLessons`) oder die Einstufung bzw. Modulprüfung bestanden ist.
 */
export function isModuleSkipped(index: ContentIndex, p: ProgressState, moduleId: string): boolean {
  const core = coreModules(index)
  const i = core.findIndex((x) => x.id === moduleId)
  if (i < 0 || isModuleDone(index, core[i], p) || isModuleStarted(core[i], p)) return false
  return core.slice(i + 1).some((x) => reached(index, x, p))
}

/**
 * Module, nach denen ein Modul empfohlen ist – für den Hinweis an einem noch nicht offenen Modul („empfohlen nach Modul
 * 1“): bei Kernmodulen das Kernmodul davor, sonst `modulePrerequisites`.
 */
export function recommendedAfter(index: ContentIndex, moduleId: string): Module[] {
  const m = index.modules.get(moduleId)
  if (!m) return []
  if (m.group !== 'core') return modulePrerequisites(index, moduleId)
  const core = coreModules(index)
  const i = core.findIndex((x) => x.id === moduleId)
  return i > 0 ? [core[i - 1]] : []
}

/**
 * Kurzer Hinweis statt „gesperrt“: „empfohlen nach Modul 1“ bzw. „empfohlen nach Modul 4 und E1“. Ohne empfohlene
 * Module: „später empfohlen“.
 */
export function recommendedAfterLabel(index: ContentIndex, moduleId: string): string {
  const codes = recommendedAfter(index, moduleId).map((x) => x.code)
  return codes.length
    ? t('feedback.path.recommendedAfter', codes)
    : t('feedback.path.recommendedLater')
}

/** Kernmodule, die man mit „Direkt zu Modul X“ überspringt (nicht erledigt, davor). Für andere Module: keine. */
export function modulesSkippedBy(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
): Module[] {
  const core = coreModules(index)
  const i = core.findIndex((x) => x.id === moduleId)
  return i < 0 ? [] : core.slice(0, i).filter((x) => !isModuleDone(index, x, p))
}

/**
 * Noch nicht erledigte Module, die vor einem Zusatz-, Einsatz- oder Abschlussmodul empfohlen sind – samt allem, was vor
 * ihnen empfohlen ist (vor E3 also E1 und die Grundausbildung bis Modul 4). In Lehrplan-Reihenfolge; für „Direkt zu …“.
 */
export function recommendedBefore(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
): Module[] {
  const core = coreModules(index)
  const want = new Set<string>()
  const visit = (id: string) => {
    for (const x of modulePrerequisites(index, id)) {
      if (want.has(x.id)) continue
      want.add(x.id)
      if (x.group === 'core')
        for (const c of core.slice(
          0,
          core.findIndex((c) => c.id === x.id),
        ))
          want.add(c.id)
      else visit(x.id)
    }
  }
  visit(moduleId)
  return index.curriculum.modules.filter(
    (x) => x.id !== moduleId && want.has(x.id) && !isModuleDone(index, x, p),
  )
}

/** Ränge, deren Checkride dieses Modul (oder eine seiner Lektionen) voraussetzt. */
export function checkridesRequiring(index: ContentIndex, moduleId: string): Rank[] {
  const m = index.modules.get(moduleId)
  return index.curriculum.ranks.filter((r) =>
    r.checkride?.requires.some((id) => id === moduleId || !!m?.lessons.includes(id)),
  )
}

/**
 * „Direkt zu Modul X“: schaltet ein gesperrtes Modul frei, ohne etwas als erledigt zu werten – ein Kernmodul samt den
 * Kernmodulen davor, ein Zusatz-, Einsatz- oder Abschlussmodul für sich. Für offene, erledigte, geplante oder
 * unbekannte Module ändert sich nichts.
 */
export function unlockModule(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
): ProgressState {
  const m = index.modules.get(moduleId)
  if (!m || moduleState(index, p, moduleId) !== 'locked') return p
  const next: ProgressState = { ...p, unlocked: [...(p.unlocked ?? []), moduleId] }
  // Selbst freigeschaltet: zählt nicht mehr als von der Migration geöffnet (das ließe sich nicht zurücknehmen)
  if ((p.openedByUpdate ?? []).includes(moduleId))
    next.openedByUpdate = p.openedByUpdate.filter((id) => id !== moduleId)
  return next
}

/** Nur dank „Direkt zu Modul X“ offen – ohne die Freischaltung wäre es gesperrt. */
export function isOpenedBySkip(index: ContentIndex, p: ProgressState, moduleId: string): boolean {
  return (
    isUnlocked(p, moduleId) && moduleState(index, relockModule(p, moduleId), moduleId) === 'locked'
  )
}

/**
 * Woher die Freischaltung eines Moduls kommt, das nur dank ihr offen ist (`isOpenedBySkip`): `skip` = selbst mit
 * „Direkt zu …“ (lässt sich zurücknehmen), `update` = von der Umstellung auf den neuen Lehrplan aus dem bisherigen
 * Stand übernommen (`openedByUpdate`). null, wenn das Modul nicht nur dank einer Freischaltung offen ist.
 */
export function openedBy(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
): 'skip' | 'update' | null {
  if (!isOpenedBySkip(index, p, moduleId)) return null
  return (p.openedByUpdate ?? []).includes(moduleId) ? 'update' : 'skip'
}

/** Freischaltung zurücknehmen – erledigte Lektionen und Einstufungen bleiben. */
export function relockModule(p: ProgressState, moduleId: string): ProgressState {
  if (!isUnlocked(p, moduleId)) return p
  return { ...p, unlocked: (p.unlocked ?? []).filter((id) => id !== moduleId) }
}

/**
 * Checkride einer Lektion gespielt, aber nach der Checkride-Regel noch nicht bestanden? Dann steht die Lektion wieder
 * offen (Empfehlung zum Wiederholen), gesperrt wird nichts.
 */
export function lessonCheckrideOpen(p: ProgressState, lessonId: string): boolean {
  return p.lessons[lessonId]?.checkride === false
}

/**
 * In offenen Modulen ist jede Lektion frei wählbar; gesperrt sind nur Lektionen gesperrter Module. Ein gespielter, aber
 * nicht bestandener Lektions-Checkride steht wieder offen – ohne ✓, als Empfehlung (`nextLesson`).
 */
export function lessonState(index: ContentIndex, p: ProgressState, lessonId: string): LessonState {
  if (p.lessons[lessonId]) return lessonCheckrideOpen(p, lessonId) ? 'available' : 'done'
  const lesson = index.lessons.get(lessonId)
  if (!lesson) return 'locked'
  const ms = moduleState(index, p, lesson.module)
  return ms === 'available' || ms === 'done' ? 'available' : 'locked'
}

/**
 * Empfohlene nächste Lektion eines offenen Moduls: die erste noch nicht gespielte, die für das Profil Pflicht ist (oder
 * null). Lektionen, die für die Flugzeuge im Profil nur optional sind (`requiredFor`), und Vertiefungen empfiehlt sie
 * nicht.
 */
export function nextLesson(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
  aircraft: readonly string[] = [],
): string | null {
  const m = index.modules.get(moduleId)
  if (!m) return null
  return (
    profileLessons(index, m, aircraft).find((id) => lessonState(index, p, id) === 'available') ??
    null
  )
}

/**
 * Wie es nach einer Lektion weitergeht: die nächste noch offene Lektion danach, sonst eine offene
 * davor. Ist das Modul fertig, die nächste Lektion zum Auffrischen – nach der letzten die erste
 * offene Lektion des nächsten Kernmoduls. Optionale Lektionen (`requiredFor`, Profil passt nicht) und Vertiefungen
 * überspringt sie – auch nach einer Vertiefung geht es auf dem Weg weiter.
 */
export function lessonAfter(
  index: ContentIndex,
  p: ProgressState,
  lessonId: string,
  aircraft: readonly string[] = [],
): string | null {
  const lesson = index.lessons.get(lessonId)
  const m = lesson && index.modules.get(lesson.module)
  if (!m) return null
  const i = m.lessons.indexOf(lessonId)
  const counted = new Set(profileLessons(index, m, aircraft))
  const later = m.lessons.slice(i + 1).filter((id) => counted.has(id))
  const earlier = m.lessons.slice(0, Math.max(0, i)).filter((id) => counted.has(id))
  const open = (id: string) => lessonState(index, p, id) === 'available'
  const after = later.find(open) ?? earlier.find(open)
  if (after) return after
  if (i >= 0 && later.length > 0) return later[0]
  const core = coreModules(index)
  const k = core.findIndex((x) => x.id === m.id)
  const following = k >= 0 ? core[k + 1] : undefined
  return following ? nextLesson(index, p, following.id, aircraft) : null
}

/** Stand eines empfohlenen Pfads (`paths` im Lehrplan) für die Anzeige auf dem Ausbildungsweg. */
export interface LearningPathStatus {
  path: LearningPath
  /** Lektionen des Pfads, die es gibt, in seiner Reihenfolge. */
  lessons: string[]
  /** Davon erledigt (ein nicht bestandener Lektions-Checkride zählt nicht). */
  done: string[]
  /** Empfohlene nächste: die erste noch nicht erledigte – auch wenn ihr Modul erst später empfohlen ist. */
  next: string | null
  /** Geschätzte Dauer aller Lektionen in Minuten. */
  minutes: number
}

export function learningPathStatus(
  index: ContentIndex,
  p: ProgressState,
  pathId: string,
): LearningPathStatus | null {
  const path = (index.curriculum.paths ?? []).find((x) => x.id === pathId)
  if (!path) return null
  const lessons = path.lessons.filter((id) => index.lessons.has(id))
  const isDone = (id: string) => !!p.lessons[id] && !lessonCheckrideOpen(p, id)
  return {
    path,
    lessons,
    done: lessons.filter(isDone),
    next: lessons.find((id) => !isDone(id)) ?? null,
    minutes: lessons.reduce((sum, id) => sum + (index.lessons.get(id)?.minutes ?? 0), 0),
  }
}

/**
 * Einen empfohlenen Pfad auf dem Ausbildungsweg zeigen? Er ist für den Anfang gedacht: nicht mehr, sobald alle seine
 * Lektionen erledigt sind, ein Rang über dem ersten erreicht ist oder alle Module seiner Lektionen erledigt sind (z. B. per
 * Einstufung).
 */
export function showLearningPath(index: ContentIndex, p: ProgressState, pathId: string): boolean {
  const s = learningPathStatus(index, p, pathId)
  if (!s || s.lessons.length === 0 || s.next === null) return false
  if (rankFor(index, p).current !== index.curriculum.ranks[0]) return false
  const modules = [...new Set(s.lessons.map((id) => index.lessons.get(id)?.module ?? ''))].map(
    (id) => index.modules.get(id),
  )
  return !modules.every((m) => !!m && isModuleDone(index, m, p))
}

/**
 * Lektion, aus der eine Übung stammt – bevorzugt im angegebenen Modul. Übungen, die nur in der
 * Einstufung vorkommen, gehören nach ihrem Namen zur Lektion (m3-l5-line-up → m3-l5).
 */
export function drillLessonId(
  index: ContentIndex,
  drillId: string,
  moduleId?: string,
): string | undefined {
  const m = moduleId ? index.modules.get(moduleId) : undefined
  const candidates = m ? m.lessons : [...index.lessons.keys()]
  const found = candidates.find((lid) =>
    index.lessons.get(lid)?.steps.some((s) => s.kind === 'drill' && s.drillId === drillId),
  )
  return found ?? candidates.find((lid) => drillId.startsWith(`${lid}-`))
}

/** XP für einen Lektionsdurchgang: beim ersten Mal 50–100 % je nach Ergebnis, danach 20 %. */
export function lessonXp(baseXp: number, score: number, firstTime: boolean): number {
  const s = Math.max(0, Math.min(1, score))
  return Math.round(firstTime ? baseXp * (0.5 + 0.5 * s) : baseXp * 0.2 * s)
}

/** XP für einen bestandenen Einstufungstest: 60 % der Lektions-XP des Moduls – höchstens bis zum Deckel (`testXpCap`). */
export function placementXp(index: ContentIndex, moduleId: string): number {
  const m = index.modules.get(moduleId)
  if (!m) return 0
  const total = m.lessons.reduce((sum, id) => sum + (index.lessons.get(id)?.xp ?? 0), 0)
  return Math.round(total * 0.6)
}

/** XP für eine bestandene Modulprüfung (nur beim ersten Mal): 20 % der Lektions-XP des Moduls – höchstens bis zum Deckel. */
export function examXp(index: ContentIndex, moduleId: string): number {
  const m = index.modules.get(moduleId)
  if (!m) return 0
  const total = m.lessons.reduce((sum, id) => sum + (index.lessons.get(id)?.xp ?? 0), 0)
  return Math.round(total * 0.2)
}

/**
 * XP-Deckel für Tests: Einstufungen und Modulprüfungen bringen zusammen höchstens diesen Anteil der XP des nächsten
 * Rangs mit Checkride. So reichen Tests allein nie für die XP eines solchen Rangs – der Rest kommt aus Lektionen und
 * Drills. Bestanden bleibt bestanden, auch wenn der Deckel erreicht ist (das Modul gilt als erledigt).
 */
export const TEST_XP_SHARE = 0.5

/** Der nächste noch nicht erreichte Rang mit Checkride – null, wenn keiner mehr kommt. */
function nextCheckrideRank(index: ContentIndex, p: ProgressState): Rank | null {
  const ranks = index.curriculum.ranks
  const current = ranks.indexOf(rankFor(index, p).current)
  return ranks.slice(current + 1).find((r) => r.checkride) ?? null
}

/** Höchstens so viele XP bringen Einstufungen und Modulprüfungen zusammen (null: kein Deckel mehr, alle Ränge erreicht). */
export function testXpCap(
  index: ContentIndex,
  p: ProgressState,
): { xp: number; rank: Rank } | null {
  const rank = nextCheckrideRank(index, p)
  return rank ? { xp: Math.floor(rank.xp * TEST_XP_SHARE), rank } : null
}

/**
 * XP, die Einstufungen und Modulprüfungen bisher gebracht haben. Ältere Stände ohne `testXp`: geschätzt mit den vollen
 * XP jedes bestandenen Tests – lieber zu viel als zu wenig, damit der Deckel auch dort greift.
 */
export function testXpEarned(index: ContentIndex, p: ProgressState): number {
  const stored = p.testXp
  if (typeof stored === 'number' && Number.isFinite(stored) && stored >= 0) return stored
  const placed = Object.entries(p.placements ?? {}).filter(([, r]) => r?.passed)
  const examined = Object.entries(p.exams ?? {}).filter(([, r]) => r?.passed)
  return (
    placed.reduce((sum, [id]) => sum + placementXp(index, id), 0) +
    examined.reduce((sum, [id]) => sum + examXp(index, id), 0)
  )
}

/** Die XP eines Tests nach dem Deckel – `capped`, wenn er weniger bringt als ohne Deckel. */
function capTestXp(
  index: ContentIndex,
  p: ProgressState,
  full: number,
): { xp: number; capped: boolean } {
  const cap = testXpCap(index, p)
  if (full <= 0 || !cap) return { xp: Math.max(0, full), capped: false }
  const xp = Math.max(0, Math.min(full, cap.xp - testXpEarned(index, p)))
  return { xp, capped: xp < full }
}

/** Fortschritt mit den XP eines Tests – samt Zähler für den Deckel. */
function withTestXp(
  index: ContentIndex,
  p: ProgressState,
  xp: number,
): Pick<ProgressState, 'xp' | 'testXp'> {
  return xp > 0 ? { xp: p.xp + xp, testXp: testXpEarned(index, p) + xp } : { xp: p.xp }
}

/**
 * Hinweis zum nächsten Rang, sobald dessen XP reichen und nur noch der Checkride fehlt: Er ist offen (`ready`) oder es
 * fehlt noch etwas dafür (`missing`). null, solange die XP nicht reichen oder kein Rang mit Checkride mehr kommt.
 */
export type RankNotice =
  { kind: 'ready'; rank: Rank } | { kind: 'missing'; rank: Rank; missing: string[] }

export function rankNotice(index: ContentIndex, p: ProgressState): RankNotice | null {
  const { next, checkrideDue } = rankFor(index, p)
  if (!next || !checkrideDue) return null
  const status = checkrideStatus(index, p, next.id)
  return status?.state === 'available'
    ? { kind: 'ready', rank: next }
    : { kind: 'missing', rank: next, missing: status?.missing ?? [] }
}

/**
 * Für Debriefings: den Rang-Hinweis nur zeigen, wenn er durch diesen Durchgang neu ist oder sich geändert hat (anderer
 * Rang, Checkride jetzt offen, andere Voraussetzungen offen) – nicht in jedem Debriefing denselben Satz.
 */
export function rankNoticeChanged(
  index: ContentIndex,
  before: ProgressState,
  after: ProgressState,
): boolean {
  const now = rankNotice(index, after)
  if (!now) return false
  const was = rankNotice(index, before)
  if (!was || was.kind !== now.kind || was.rank.id !== now.rank.id) return true
  return (
    was.kind === 'missing' &&
    now.kind === 'missing' &&
    was.missing.join('\n') !== now.missing.join('\n')
  )
}

/** Ein Rang gilt, wenn die XP reichen und – falls verlangt – der Checkride bestanden ist. */
function rankMet(r: Rank, p: ProgressState): boolean {
  return p.xp >= r.xp && (!r.checkride || !!p.checkrides?.[r.id]?.passed)
}

/**
 * Aktueller Dienstgrad: Ränge gelten der Reihe nach – wer den Checkride für Wingman nicht hat,
 * bleibt Kadett, auch mit genug XP für spätere Ränge.
 */
export function rankFor(index: ContentIndex, p: ProgressState) {
  const ranks = index.curriculum.ranks
  let i = 0
  while (i + 1 < ranks.length && rankMet(ranks[i + 1], p)) i++
  const current = ranks[i]
  const next = ranks[i + 1] ?? null
  const span = next ? next.xp - current.xp : 0
  const progress = next ? (span > 0 ? Math.max(0, Math.min(1, (p.xp - current.xp) / span)) : 1) : 1
  /** XP für den nächsten Rang reichen, es fehlt nur noch der Checkride. */
  const checkrideDue = !!next?.checkride && p.xp >= next.xp
  return { current, next, progress, checkrideDue }
}

export type CheckrideState = 'locked' | 'available' | 'passed'

/** Ist der Checkride für einen Rang offen – und wenn nicht, was fehlt noch? */
export function checkrideStatus(
  index: ContentIndex,
  p: ProgressState,
  rankId: string,
): { state: CheckrideState; missing: string[] } | null {
  const ranks = index.curriculum.ranks
  const k = ranks.findIndex((r) => r.id === rankId)
  const r = ranks[k]
  if (!r?.checkride) return null
  if (p.checkrides?.[r.id]?.passed) return { state: 'passed', missing: [] }
  const missing: string[] = []
  const current = ranks.indexOf(rankFor(index, p).current)
  if (current < k - 1) missing.push(t('feedback.path.needsRank', ranks[k - 1].name))
  if (p.xp < r.xp) missing.push(t('feedback.path.needsXp', r.xp, p.xp))
  for (const id of r.checkride.requires) {
    const m = index.modules.get(id)
    if (m) {
      if (!isModuleDone(index, m, p)) missing.push(t('feedback.path.needsModule', m.code, m.title))
      continue
    }
    if (!p.lessons[id])
      missing.push(t('feedback.path.needsLesson', index.lessons.get(id)?.title ?? id))
  }
  return { state: missing.length ? 'locked' : 'available', missing }
}

/** Ergebnis eines Checkride-Versuchs übernehmen. Ein bestandener Checkride bleibt bestanden. */
export function applyCheckrideResult(
  p: ProgressState,
  rankId: string,
  score: number,
  passed: boolean,
  now = new Date(),
): ProgressState {
  const prev = p.checkrides?.[rankId]
  const at = now.toISOString()
  return {
    ...p,
    checkrides: {
      ...p.checkrides,
      [rankId]: {
        at,
        score,
        bestScore: Math.max(prev?.bestScore ?? 0, score),
        attempts: (prev?.attempts ?? 0) + 1,
        passed: passed || !!prev?.passed,
        passedAt: prev?.passedAt ?? (passed ? at : undefined),
      },
    },
  }
}

/**
 * Lektion schon einmal gespielt? Von der Migration ergänzte Einträge (`attempts: 0`, altes Modul per Einstufung o. Ä.
 * erledigt) gelten als erledigt, aber nicht als gespielt.
 */
export function lessonPlayed(p: ProgressState, lessonId: string): boolean {
  return (p.lessons[lessonId]?.attempts ?? 0) > 0
}

/**
 * Ergebnis eines Lektionsdurchgangs in den Fortschritt übernehmen. `checkride`: Lektion mit Checkride-Szenario – nach
 * der Checkride-Regel bestanden? Einmal bestanden bleibt bestanden; XP gibt es wie immer nach dem Ergebnis.
 */
export function applyLessonResult(
  index: ContentIndex,
  p: ProgressState,
  lessonId: string,
  score: number,
  now = new Date(),
  checkride?: boolean,
): { progress: ProgressState; xpGained: number } {
  const lesson = index.lessons.get(lessonId)
  if (!lesson) return { progress: p, xpGained: 0 }
  const prev = p.lessons[lessonId]
  // Von der Migration ergänzte Einträge (`attempts: 0`) sind nie gespielt: Das erste echte Spielen zählt als erstes Mal
  const firstTime = !prev || prev.attempts === 0
  const xpGained = lessonXp(lesson.xp, score, firstTime)
  const record: LessonRecord = {
    completedAt: prev?.completedAt ?? now.toISOString(),
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    attempts: (prev?.attempts ?? 0) + 1,
  }
  if (checkride !== undefined) record.checkride = prev?.checkride === true || checkride
  else if (prev?.checkride !== undefined) record.checkride = prev.checkride
  return {
    xpGained,
    progress: {
      ...p,
      xp: p.xp + xpGained,
      lessons: { ...p.lessons, [lessonId]: record },
    },
  }
}

export function applyPlacementResult(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
  score: number,
  now = new Date(),
): { progress: ProgressState; xpGained: number; passed: boolean; capped: boolean } {
  const m = index.modules.get(moduleId)
  const passed = !!m?.placement && score >= m.placement.passScore
  const prev = p.placements?.[moduleId]
  const already = !!prev?.passed
  // XP nur, wenn die Einstufung das Modul erst erledigt – nicht für Wiederholungen oder nach allen Lektionen – und nur
  // bis zum Deckel für Tests
  const full =
    passed && !already && !!m && !isModuleDone(index, m, p) ? placementXp(index, moduleId) : 0
  const { xp: xpGained, capped } = capTestXp(index, p, full)
  const at = now.toISOString()
  const passedAt = prev?.passedAt ?? (already ? prev?.at : passed ? at : undefined)
  const record: PlacementRecord = {
    at,
    score,
    passed: passed || already,
    bestScore: Math.max(prev?.bestScore ?? prev?.score ?? 0, score),
    attempts: (prev?.attempts ?? (prev ? 1 : 0)) + 1,
    ...(passedAt ? { passedAt } : {}),
  }
  return {
    passed,
    xpGained,
    capped,
    progress: {
      ...p,
      ...withTestXp(index, p, xpGained),
      placements: { ...p.placements, [moduleId]: record },
    },
  }
}

/**
 * Ergebnis einer Modulprüfung übernehmen. Bestanden heißt: Das Modul ist abgeschlossen; XP gibt es nur beim ersten
 * Bestehen und nur bis zum Deckel für Tests (`testXpCap`).
 */
export function applyExamResult(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
  score: number,
  now = new Date(),
): { progress: ProgressState; xpGained: number; passed: boolean; capped: boolean } {
  const m = index.modules.get(moduleId)
  const passed = !!m?.exam && score >= m.exam.passScore
  const prev = p.exams?.[moduleId]
  const already = !!prev?.passed
  const { xp: xpGained, capped } = capTestXp(
    index,
    p,
    passed && !already ? examXp(index, moduleId) : 0,
  )
  const at = now.toISOString()
  const record: ExamRecord = {
    at,
    score,
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    attempts: (prev?.attempts ?? 0) + 1,
    passed: passed || already,
    ...(prev?.passedAt || passed ? { passedAt: prev?.passedAt ?? at } : {}),
  }
  return {
    passed,
    xpGained,
    capped,
    progress: {
      ...p,
      ...withTestXp(index, p, xpGained),
      exams: { ...p.exams, [moduleId]: record },
    },
  }
}
