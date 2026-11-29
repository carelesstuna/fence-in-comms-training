/**
 * Fortschritt, Freischaltung, XP und Ränge – reine Funktionen ohne React.
 */
import { meetsRequirement } from '../content/aircraft'
import type { ContentIndex } from '../content/index'
import type { Module, Rank } from '../content/schema'
import type { DailyRecord, ReviewCard } from './review'
import type { Stats } from './achievements'
import type { MistakeRecord } from './mistakes'

export interface LessonRecord {
  completedAt: string
  bestScore: number
  attempts: number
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

/**
 * Lektionen, die für „Modul erledigt“ zählen: alle ohne `requiredFor`. Lektionen, die nur für manche Profile Pflicht
 * sind (Crew Chief und EOR für Jets), zählen nie mit – so bleibt „erledigt“ unabhängig vom Profil.
 */
export function requiredLessons(index: ContentIndex, m: Module): string[] {
  return m.lessons.filter((id) => !index.lessons.get(id)?.requiredFor)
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
 * Wie eine Lektion für ein Profil zählt (nur für die Oberfläche): `all` = für alle Pflicht, `aircraft` = Pflicht für
 * ein Flugzeug im Profil (`requiredFor` erfüllt), `optional` = für dieses Profil freiwillig.
 */
export type LessonDuty = 'all' | 'aircraft' | 'optional'

export function lessonDuty(index: ContentIndex, lessonId: string, aircraft: readonly string[]): LessonDuty {
  const req = index.lessons.get(lessonId)?.requiredFor
  if (!req) return 'all'
  return meetsRequirement(req, aircraft, index.aircraftTypes) ? 'aircraft' : 'optional'
}

/**
 * Lektionen eines Moduls, die für dieses Profil Pflicht sind, in Lehrplan-Reihenfolge – für die Fortschrittsanzeige
 * des Moduls und die empfohlene nächste Lektion. Ob das Modul erledigt ist, entscheidet `requiredLessons`.
 */
export function profileLessons(index: ContentIndex, m: Module, aircraft: readonly string[]): string[] {
  return m.lessons.filter((id) => lessonDuty(index, id, aircraft) !== 'optional')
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
    .filter((m) => m.status === 'available' && !m.building && !have.includes(m.id) && allLessonsDone(index, m, p))
    .map((m) => m.id)
  return added.length > 0 || have.length < before.length ? { ...p, modulesDone: [...have, ...added] } : p
}

/**
 * Womit ein Modul erledigt ist – für Meldungen wie „das Modul hattest du schon per Einstufung erledigt“ (P1-19).
 * Mehreres zugleich: Einstufung vor Prüfung vor Lektionen. null, wenn es nicht erledigt ist.
 */
export function doneVia(index: ContentIndex, m: Module, p: ProgressState): 'placement' | 'exam' | 'lessons' | null {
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
  return index.curriculum.modules.filter((m) => m.status === 'available' && m.placement && m.placement.drills.length > 0)
}

/** Bewusst freigeschaltet („Direkt zu Modul X“)? Ältere Stände haben das Feld nicht. */
export function isUnlocked(p: ProgressState, moduleId: string): boolean {
  return (p.unlocked ?? []).includes(moduleId)
}

/** Erreicht: erledigt oder bewusst freigeschaltet. Alles davor ist dann offen. */
const reached = (index: ContentIndex, m: Module, p: ProgressState) => isModuleDone(index, m, p) || isUnlocked(p, m.id)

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
  return modulePrerequisites(index, m.id).every((x) => isModuleDone(index, x, p)) ? 'available' : 'locked'
}

/**
 * Übersprungen: ein Kernmodul, nicht erledigt, aber ein späteres Kernmodul ist schon erreicht. Zählt erst als
 * erledigt, wenn alle Pflichtlektionen gespielt sind (`requiredLessons`) oder die Einstufung bzw. Modulprüfung bestanden
 * ist.
 */
export function isModuleSkipped(index: ContentIndex, p: ProgressState, moduleId: string): boolean {
  const core = coreModules(index)
  const i = core.findIndex((x) => x.id === moduleId)
  if (i < 0 || isModuleDone(index, core[i], p)) return false
  return core.slice(i + 1).some((x) => reached(index, x, p))
}

/** Kernmodule, die man mit „Direkt zu Modul X“ überspringt (nicht erledigt, davor). Für andere Module: keine. */
export function modulesSkippedBy(index: ContentIndex, p: ProgressState, moduleId: string): Module[] {
  const core = coreModules(index)
  const i = core.findIndex((x) => x.id === moduleId)
  return i < 0 ? [] : core.slice(0, i).filter((x) => !isModuleDone(index, x, p))
}

/**
 * Noch nicht erledigte Module, die vor einem Zusatz-, Einsatz- oder Abschlussmodul empfohlen sind – samt allem, was vor
 * ihnen empfohlen ist (vor E3 also E1 und die Grundausbildung bis Modul 4). In Lehrplan-Reihenfolge; für „Direkt zu …“.
 */
export function recommendedBefore(index: ContentIndex, p: ProgressState, moduleId: string): Module[] {
  const core = coreModules(index)
  const want = new Set<string>()
  const visit = (id: string) => {
    for (const x of modulePrerequisites(index, id)) {
      if (want.has(x.id)) continue
      want.add(x.id)
      if (x.group === 'core') for (const c of core.slice(0, core.findIndex((c) => c.id === x.id))) want.add(c.id)
      else visit(x.id)
    }
  }
  visit(moduleId)
  return index.curriculum.modules.filter((x) => x.id !== moduleId && want.has(x.id) && !isModuleDone(index, x, p))
}

/** Ränge, deren Checkride dieses Modul (oder eine seiner Lektionen) voraussetzt. */
export function checkridesRequiring(index: ContentIndex, moduleId: string): Rank[] {
  const m = index.modules.get(moduleId)
  return index.curriculum.ranks.filter((r) => r.checkride?.requires.some((id) => id === moduleId || !!m?.lessons.includes(id)))
}

/**
 * „Direkt zu Modul X“: schaltet ein gesperrtes Modul frei, ohne etwas als erledigt zu werten – ein Kernmodul samt den
 * Kernmodulen davor, ein Zusatz-, Einsatz- oder Abschlussmodul für sich. Für offene, erledigte, geplante oder
 * unbekannte Module ändert sich nichts.
 */
export function unlockModule(index: ContentIndex, p: ProgressState, moduleId: string): ProgressState {
  const m = index.modules.get(moduleId)
  if (!m || moduleState(index, p, moduleId) !== 'locked') return p
  const next: ProgressState = { ...p, unlocked: [...(p.unlocked ?? []), moduleId] }
  // Selbst freigeschaltet: zählt nicht mehr als von der Migration geöffnet (das ließe sich nicht zurücknehmen)
  if ((p.openedByUpdate ?? []).includes(moduleId)) next.openedByUpdate = p.openedByUpdate.filter((id) => id !== moduleId)
  return next
}

/** Nur dank „Direkt zu Modul X“ offen – ohne die Freischaltung wäre es gesperrt. */
export function isOpenedBySkip(index: ContentIndex, p: ProgressState, moduleId: string): boolean {
  return isUnlocked(p, moduleId) && moduleState(index, relockModule(p, moduleId), moduleId) === 'locked'
}

/**
 * Woher die Freischaltung eines Moduls kommt, das nur dank ihr offen ist (`isOpenedBySkip`): `skip` = selbst mit
 * „Direkt zu …“ (lässt sich zurücknehmen), `update` = von der Umstellung auf den neuen Lehrplan aus dem bisherigen
 * Stand übernommen (`openedByUpdate`). null, wenn das Modul nicht nur dank einer Freischaltung offen ist.
 */
export function openedBy(index: ContentIndex, p: ProgressState, moduleId: string): 'skip' | 'update' | null {
  if (!isOpenedBySkip(index, p, moduleId)) return null
  return (p.openedByUpdate ?? []).includes(moduleId) ? 'update' : 'skip'
}

/** Freischaltung zurücknehmen – erledigte Lektionen und Einstufungen bleiben. */
export function relockModule(p: ProgressState, moduleId: string): ProgressState {
  if (!isUnlocked(p, moduleId)) return p
  return { ...p, unlocked: (p.unlocked ?? []).filter((id) => id !== moduleId) }
}

/** In offenen Modulen ist jede Lektion frei wählbar; gesperrt sind nur Lektionen gesperrter Module. */
export function lessonState(index: ContentIndex, p: ProgressState, lessonId: string): LessonState {
  if (p.lessons[lessonId]) return 'done'
  const lesson = index.lessons.get(lessonId)
  if (!lesson) return 'locked'
  const ms = moduleState(index, p, lesson.module)
  return ms === 'available' || ms === 'done' ? 'available' : 'locked'
}

/**
 * Empfohlene nächste Lektion eines offenen Moduls: die erste noch nicht gespielte, die für das Profil Pflicht ist (oder
 * null). Lektionen, die für die Flugzeuge im Profil nur optional sind (`requiredFor`), empfiehlt sie nicht.
 */
export function nextLesson(index: ContentIndex, p: ProgressState, moduleId: string, aircraft: readonly string[] = []): string | null {
  const m = index.modules.get(moduleId)
  if (!m) return null
  return profileLessons(index, m, aircraft).find((id) => lessonState(index, p, id) === 'available') ?? null
}

/**
 * Wie es nach einer Lektion weitergeht: die nächste noch offene Lektion danach, sonst eine offene
 * davor. Ist das Modul fertig, die nächste Lektion zum Auffrischen – nach der letzten die erste
 * offene Lektion des nächsten Kernmoduls. Optionale Lektionen (`requiredFor`, Profil passt nicht) überspringt sie.
 */
export function lessonAfter(index: ContentIndex, p: ProgressState, lessonId: string, aircraft: readonly string[] = []): string | null {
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

/**
 * Lektion, aus der eine Übung stammt – bevorzugt im angegebenen Modul. Übungen, die nur in der
 * Einstufung vorkommen, gehören nach ihrem Namen zur Lektion (m3-l5-line-up → m3-l5).
 */
export function drillLessonId(index: ContentIndex, drillId: string, moduleId?: string): string | undefined {
  const m = moduleId ? index.modules.get(moduleId) : undefined
  const candidates = m ? m.lessons : [...index.lessons.keys()]
  const found = candidates.find((lid) => index.lessons.get(lid)?.steps.some((s) => s.kind === 'drill' && s.drillId === drillId))
  return found ?? candidates.find((lid) => drillId.startsWith(`${lid}-`))
}

/** XP für einen Lektionsdurchgang: beim ersten Mal 50–100 % je nach Ergebnis, danach 20 %. */
export function lessonXp(baseXp: number, score: number, firstTime: boolean): number {
  const s = Math.max(0, Math.min(1, score))
  return Math.round(firstTime ? baseXp * (0.5 + 0.5 * s) : baseXp * 0.2 * s)
}

/** XP für einen bestandenen Einstufungstest: 60 % der Lektions-XP des Moduls. */
export function placementXp(index: ContentIndex, moduleId: string): number {
  const m = index.modules.get(moduleId)
  if (!m) return 0
  const total = m.lessons.reduce((sum, id) => sum + (index.lessons.get(id)?.xp ?? 0), 0)
  return Math.round(total * 0.6)
}

/** XP für eine bestandene Modulprüfung (nur beim ersten Mal): 20 % der Lektions-XP des Moduls. */
export function examXp(index: ContentIndex, moduleId: string): number {
  const m = index.modules.get(moduleId)
  if (!m) return 0
  const total = m.lessons.reduce((sum, id) => sum + (index.lessons.get(id)?.xp ?? 0), 0)
  return Math.round(total * 0.2)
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
export function checkrideStatus(index: ContentIndex, p: ProgressState, rankId: string): { state: CheckrideState; missing: string[] } | null {
  const ranks = index.curriculum.ranks
  const k = ranks.findIndex((r) => r.id === rankId)
  const r = ranks[k]
  if (!r?.checkride) return null
  if (p.checkrides?.[r.id]?.passed) return { state: 'passed', missing: [] }
  const missing: string[] = []
  const current = ranks.indexOf(rankFor(index, p).current)
  if (current < k - 1) missing.push(`Dienstgrad ${ranks[k - 1].name}`)
  if (p.xp < r.xp) missing.push(`${r.xp} XP (du hast ${p.xp})`)
  for (const id of r.checkride.requires) {
    const m = index.modules.get(id)
    if (m) {
      if (!isModuleDone(index, m, p)) missing.push(`Modul ${m.code}: ${m.title}`)
      continue
    }
    if (!p.lessons[id]) missing.push(`Lektion „${index.lessons.get(id)?.title ?? id}“`)
  }
  return { state: missing.length ? 'locked' : 'available', missing }
}

/** Ergebnis eines Checkride-Versuchs übernehmen. Ein bestandener Checkride bleibt bestanden. */
export function applyCheckrideResult(p: ProgressState, rankId: string, score: number, passed: boolean, now = new Date()): ProgressState {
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

/** Ergebnis eines Lektionsdurchgangs in den Fortschritt übernehmen. */
export function applyLessonResult(
  index: ContentIndex,
  p: ProgressState,
  lessonId: string,
  score: number,
  now = new Date(),
): { progress: ProgressState; xpGained: number } {
  const lesson = index.lessons.get(lessonId)
  if (!lesson) return { progress: p, xpGained: 0 }
  const prev = p.lessons[lessonId]
  // Von der Migration ergänzte Einträge (`attempts: 0`) sind nie gespielt: Das erste echte Spielen zählt als erstes Mal
  const firstTime = !prev || prev.attempts === 0
  const xpGained = lessonXp(lesson.xp, score, firstTime)
  return {
    xpGained,
    progress: {
      ...p,
      xp: p.xp + xpGained,
      lessons: {
        ...p.lessons,
        [lessonId]: {
          completedAt: prev?.completedAt ?? now.toISOString(),
          bestScore: Math.max(prev?.bestScore ?? 0, score),
          attempts: (prev?.attempts ?? 0) + 1,
        },
      },
    },
  }
}

export function applyPlacementResult(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
  score: number,
  now = new Date(),
): { progress: ProgressState; xpGained: number; passed: boolean } {
  const m = index.modules.get(moduleId)
  const passed = !!m?.placement && score >= m.placement.passScore
  const prev = p.placements?.[moduleId]
  const already = !!prev?.passed
  // XP nur, wenn die Einstufung das Modul erst erledigt – nicht für Wiederholungen oder nach allen Lektionen
  const xpGained = passed && !already && !!m && !isModuleDone(index, m, p) ? placementXp(index, moduleId) : 0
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
    progress: { ...p, xp: p.xp + xpGained, placements: { ...p.placements, [moduleId]: record } },
  }
}

/** Ergebnis einer Modulprüfung übernehmen. Bestanden heißt: Das Modul ist abgeschlossen; XP gibt es nur beim ersten Bestehen. */
export function applyExamResult(
  index: ContentIndex,
  p: ProgressState,
  moduleId: string,
  score: number,
  now = new Date(),
): { progress: ProgressState; xpGained: number; passed: boolean } {
  const m = index.modules.get(moduleId)
  const passed = !!m?.exam && score >= m.exam.passScore
  const prev = p.exams?.[moduleId]
  const already = !!prev?.passed
  const xpGained = passed && !already ? examXp(index, moduleId) : 0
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
    progress: { ...p, xp: p.xp + xpGained, exams: { ...p.exams, [moduleId]: record } },
  }
}
