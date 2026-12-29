/**
 * Gespeicherter Zustand (Profil + Fortschritt): Schema, Migrationen und abgesicherter Browser-Speicher.
 *
 * Beim Laden läuft der Zustand immer durch `restorePersisted` – nicht nur bei einem Versionswechsel:
 * - Fehlende Felder bekommen ihre Standardwerte.
 * - Ungültige Werte werden ersetzt, ungültige Einträge in Listen und Sammlungen verworfen.
 * - Unbekannte Felder in Profil und Fortschritt bleiben erhalten.
 * - Ausgemusterte Sims (RETIRED_SIMS) fallen still aus dem Profil.
 * - Verweise auf umbenannte Übungen (RENAMED_DRILLS) ziehen still auf die neue ID um.
 * Wurde dabei etwas ersetzt oder verworfen, landen die Originaldaten vorher unter BACKUP_KEY – ebenso ein Stand einer
 * älteren Version, bevor er migriert und zurückgeschrieben wird.
 *
 * Die Standardwerte kommen aus DEFAULT_PROFILE und EMPTY_PROGRESS (über `STORE_DEFAULTS` im Store).
 * Neue Felder dort sind automatisch abgedeckt: geprüft wird dann der Grundtyp des Standardwerts.
 * Felder mit Struktur (Sammlungen, Listen mit bestimmten Werten) bekommen unten ein eigenes Schema.
 * Zahlen mit festem Bereich (Ergebnisse 0–1, XP, Zähler, Lautstärke) werden auf ihren Bereich begrenzt.
 *
 * Ein Stand aus einer neueren Version der App wird nur gelesen und nicht überschrieben (`newerStoredState`).
 */
import { z } from 'zod'
import type { PersistStorage, StorageValue } from 'zustand/middleware'
import { aircraftSchema, simSchema } from '../core/content/schema'
import { t } from '../core/i18n'
import { PHRASEOLOGY_SETTINGS } from '../core/random/phraseology'
import { LISTEN_DIFFICULTIES } from '../core/audio/reveal'
import type {
  CheckrideRecord,
  LessonRecord,
  PlacementRecord,
  ExamRecord,
  ProgressState,
} from '../core/progress/progress'
import { isUsableCard, type DailyRecord, type ReviewCard } from '../core/progress/review'
import type { MistakeRecord } from '../core/progress/mistakes'
import { RENAMED_DRILLS } from '../core/released-ids'
import { APP_VERSION } from '../core/version'
import type { Profile } from './store'

export const STORE_KEY = 'fence-in-comms-training'
/** Hier landen gespeicherte Daten, bevor sie beim Laden ersetzt oder repariert werden. */
export const BACKUP_KEY = 'fence-in-comms-training-backup'
/** Version des gespeicherten Formats (zustand persist). */
export const STORE_VERSION = 7

/** Höchstens so viele XP – weit über allem, was Üben bringt (der höchste Rang braucht einige Tausend). */
export const MAX_XP = 10_000_000
/** Obergrenze für Zähler (Versuche, Serien, Abzeichen-Zähler, Wiederholungen). */
export const MAX_COUNT = 10_000_000
/** Eigenes Rufzeichen: nur Buchstaben, höchstens 14 (wie im Eingabefeld); leer, solange es getippt wird. */
export const CALLSIGN_NAME = /^[A-Za-z]{0,14}$/

/** Eingabe auf ein erlaubtes Rufzeichen kürzen (nur Buchstaben, höchstens 14). */
export function cleanCallsignName(input: string): string {
  return input.replace(/[^A-Za-z]/g, '').slice(0, 14)
}

/** Was im Browser gespeichert wird. */
export interface PersistedState {
  onboarded: boolean
  profile: Profile
  progress: ProgressState
}

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

// --- Schema-Bausteine --------------------------------------------------------------------------

/** Objekt mit den Feldern aus `defaults` (und `known`); unbekannte Felder bleiben erhalten. */
function shaped<T extends object>(
  defaults: T,
  known: { [K in keyof T]?: z.ZodType<T[K]> } = {},
): z.ZodType<T> {
  const schemas = known as Record<string, z.ZodType | undefined>
  const shape: Record<string, z.ZodType> = {}
  for (const key of new Set([...Object.keys(defaults), ...Object.keys(known)])) {
    shape[key] = schemas[key] ?? like((defaults as Record<string, unknown>)[key])
  }
  return z
    .looseObject(shape)
    .catch(() => defaults as Record<string, unknown>) as unknown as z.ZodType<T>
}

/** Wert vom selben Grundtyp wie der Standardwert – sonst gilt der Standardwert. */
function like(def: unknown): z.ZodType {
  if (typeof def === 'boolean') return z.boolean().catch(def)
  // z.number() lehnt NaN und Infinity ab
  if (typeof def === 'number') return z.number().catch(def)
  if (typeof def === 'string') return z.string().catch(def)
  if (Array.isArray(def)) {
    const type = def.length > 0 ? typeof def[0] : null
    return listOf(type ? z.custom((x) => typeof x === type) : z.unknown(), def)
  }
  if (isRecord(def)) return Object.keys(def).length > 0 ? shaped(def) : recordOf(z.unknown())
  return z.unknown()
}

/** Liste ohne ungültige Einträge; ist es gar keine Liste, gilt der Standardwert. */
function listOf<T>(item: z.ZodType<T>, def: T[]): z.ZodType<T[]> {
  return z
    .array(z.unknown())
    .catch(() => def)
    .transform((list) =>
      list.flatMap((x) => {
        const r = item.safeParse(x)
        return r.success ? [r.data] : []
      }),
    )
}

/** Sammlung mit beliebigen Schlüsseln (z. B. je Lektions-ID) ohne ungültige Einträge. */
function recordOf<T>(entry: z.ZodType<T>): z.ZodType<Record<string, T>> {
  return z
    .record(z.string(), z.unknown())
    .catch(() => ({}))
    .transform((obj) => {
      const out: Record<string, T> = {}
      for (const [key, value] of Object.entries(obj)) {
        if (key === '__proto__') continue
        const r = entry.safeParse(value)
        if (r.success) out[key] = r.data
      }
      return out
    })
}

const isoDate = z.string().refine((s) => !Number.isNaN(Date.parse(s)))
const count = z.number().int().min(0).max(MAX_COUNT)
const clamp = (min: number, max: number) => (x: number) => Math.min(max, Math.max(min, x))
/** Zahl, die außerhalb von [min, max] auf die Grenze gesetzt wird; keine Zahl: `def`. */
const within = (min: number, max: number, def: number) =>
  z.number().catch(def).transform(clamp(min, max))
/** Ergebnis als Anteil 0–1. */
const score = within(0, 1, 0)
/** Zähler: ganze Zahl ab 0 bis MAX_COUNT; sonst `def`. */
const counter = (def: number) => count.catch(def)

// Einträge mit kaputten Einzelwerten bleiben erhalten (eine erledigte Lektion bleibt erledigt) …
const lessonRecord: z.ZodType<LessonRecord> = z.looseObject({
  completedAt: z.string().catch(''),
  bestScore: score,
  attempts: counter(1),
})
const placementRecord: z.ZodType<PlacementRecord> = z.looseObject({
  at: z.string().catch(''),
  score,
  passed: z.boolean().catch(false),
  // Seit „Weg für Erfahrene“ (wiederholbare Einstufung); ältere Stände haben sie nicht
  bestScore: z.number().transform(clamp(0, 1)).optional().catch(undefined),
  attempts: count.optional().catch(undefined),
  passedAt: z.string().optional().catch(undefined),
})
// Seit der Modulprüfung; ältere Stände haben sie nicht
const examRecord: z.ZodType<ExamRecord> = z.looseObject({
  at: z.string().catch(''),
  score,
  bestScore: score,
  attempts: counter(1),
  passed: z.boolean().catch(false),
  passedAt: z.string().optional().catch(undefined),
})
const checkrideRecord: z.ZodType<CheckrideRecord> = z.looseObject({
  at: z.string().catch(''),
  score,
  bestScore: score,
  attempts: counter(1),
  passed: z.boolean().catch(false),
  passedAt: z.string().optional().catch(undefined),
})
// … Wiederholungskarten dagegen nur vollständig: mit kaputtem Datum oder Werten außerhalb des Bereichs von FSRS
// (Stabilität ≤ 0, Schwierigkeit außerhalb 1–10) rechnet FSRS falsch oder gar nicht (`isUsableCard`).
// Eine verworfene Karte wird beim nächsten Üben neu angelegt.
const reviewCard: z.ZodType<ReviewCard> = z
  .looseObject({
    due: isoDate,
    stability: z.number(),
    difficulty: z.number(),
    elapsed_days: z.number().min(0).catch(0),
    scheduled_days: z.number(),
    learning_steps: z.number().int().min(0).catch(0),
    reps: count,
    lapses: count,
    state: z.number().int().min(0).max(3),
    last_review: isoDate.optional(),
  })
  .refine(isUsableCard)
const achievementRecord = z.looseObject({ at: z.string().catch('') })
// Seit „Zum Nacharbeiten“ (v7); ein Eintrag mit kaputtem Datum bleibt offen (sortiert nur ans Ende)
const mistakeRecord: z.ZodType<MistakeRecord> = z.looseObject({
  lesson: z.string().optional().catch(undefined),
  at: z.string().catch(''),
})

function profileSchema(def: Profile): z.ZodType<Profile> {
  return shaped(def, {
    sims: listOf(simSchema, def.sims),
    aircraft: listOf(aircraftSchema, def.aircraft),
    // Landet in Lektionstexten, die als Markdown erscheinen – nur Buchstaben, kein Link, kein Bild
    callsignName: z.string().regex(CALLSIGN_NAME).catch(def.callsignName),
    flightNum: z.number().int().min(1).max(9).catch(def.flightNum),
    // Seit der Profil-Einstellung zur Phraseologie; ältere Stände bekommen den Standard „Immer US“
    phraseology: z.enum(PHRASEOLOGY_SETTINGS).catch(def.phraseology),
    speech: shaped(def.speech, {
      input: z.enum(['type', 'speak']).catch(def.speech.input),
      pttMode: z.enum(['hold', 'toggle']).catch(def.speech.pttMode),
      pttKey: z.string().min(1).max(40).catch(def.speech.pttKey),
      model: z.string().min(1).max(120).catch(def.speech.model),
      desktopModel: z.string().min(1).max(60).catch(def.speech.desktopModel),
    }),
    audio: shaped(def.audio, {
      volume: within(0, 1, def.audio.volume),
      tempo: within(0.5, 2, def.audio.tempo),
      noise: z.enum(['realistic', 'clear']).catch(def.audio.noise),
      difficulty: z.enum(LISTEN_DIFFICULTIES).catch(def.audio.difficulty),
    }),
  })
}

function dailySchema(def: DailyRecord): z.ZodType<DailyRecord> {
  return shaped(def, {
    last: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .catch(undefined),
    streak: counter(def.streak),
    best: counter(def.best),
    days: counter(def.days ?? 0),
  })
}

function progressSchema(def: ProgressState): z.ZodType<ProgressState> {
  const stats = def.stats as unknown as Record<string, number>
  return shaped(def, {
    xp: within(0, MAX_XP, def.xp),
    // Fehlt in älteren Ständen (siehe ProgressState)
    testXp: z.number().transform(clamp(0, MAX_XP)).optional().catch(undefined),
    stats: shaped(
      def.stats,
      Object.fromEntries(Object.keys(stats).map((k) => [k, counter(stats[k])])),
    ),
    lessons: recordOf(lessonRecord),
    placements: recordOf(placementRecord),
    exams: recordOf(examRecord),
    checkrides: recordOf(checkrideRecord),
    reviews: recordOf(reviewCard),
    daily: dailySchema(def.daily),
    hangarSeen: listOf(z.string(), def.hangarSeen),
    achievements: recordOf(achievementRecord),
    memory: recordOf(z.number().int().min(1).max(8)),
    modulesDone: listOf(z.string(), def.modulesDone),
    openedByUpdate: listOf(z.string(), def.openedByUpdate),
    mistakes: recordOf(mistakeRecord),
    // alle neuen Felder: nach dem Grundtyp des Standardwerts
  })
}

/** Schema für den gespeicherten Zustand; Standardwerte aus `defaults`. Scheitert nie. */
export function persistedSchema(defaults: PersistedState): z.ZodType<PersistedState> {
  return shaped(defaults, {
    profile: profileSchema(defaults.profile),
    progress: progressSchema(defaults.progress),
  })
}

// --- Prüfen und Migrieren ----------------------------------------------------------------------

/**
 * Pfade, an denen ein vorhandener Wert ersetzt oder verworfen wurde.
 * Fehlende Felder, die einen Standardwert bekommen, zählen nicht.
 */
export function changedPaths(before: unknown, after: unknown, path: string[] = []): string[] {
  if (before === undefined || Object.is(before, after)) return []
  const here = path.join('.') || '(alles)'
  if (Array.isArray(before) && Array.isArray(after)) {
    if (before.length !== after.length) return [here]
    return before.flatMap((b, i) => changedPaths(b, after[i], [...path, String(i)]))
  }
  if (isRecord(before) && isRecord(after)) {
    return Object.keys(before).flatMap((k) =>
      Object.hasOwn(after, k)
        ? changedPaths(before[k], after[k], [...path, k])
        : before[k] === undefined
          ? []
          : [[...path, k].join('.')],
    )
  }
  return [here]
}

/**
 * Sims, die es nicht mehr gibt. Sie fallen beim Laden aus `profile.sims`, ohne dass das als
 * beschädigte Daten gilt (keine Sicherung, kein Hinweis). Kommt ein Sim zurück, hier austragen.
 */
const RETIRED_SIMS: readonly unknown[] = ['msfs']

function dropRetiredSims(input: unknown): unknown {
  if (!isRecord(input) || !isRecord(input.profile) || !Array.isArray(input.profile.sims))
    return input
  const sims: unknown[] = input.profile.sims
  if (!sims.some((x) => RETIRED_SIMS.includes(x))) return input
  const kept = sims.filter((x) => !RETIRED_SIMS.includes(x))
  return { ...input, profile: { ...input.profile, sims: kept } }
}

/**
 * Bis 0.5.0 gab es statt der Schwierigkeit nur „Text immer gleich zeigen“ (`audio.alwaysText`). War es an, gilt
 * „Einfach“; sonst der Standard. Das alte Feld bleibt stehen (unbekannte Felder bleiben erhalten).
 */
function adoptAlwaysText(input: unknown): unknown {
  if (!isRecord(input) || !isRecord(input.profile) || !isRecord(input.profile.audio)) return input
  const audio = input.profile.audio
  if (audio.difficulty !== undefined || audio.alwaysText !== true) return input
  return { ...input, profile: { ...input.profile, audio: { ...audio, difficulty: 'easy' } } }
}

/** Sammlungen im Fortschritt, deren Schlüssel Übungs-IDs sind. */
const DRILL_KEYED: readonly (keyof ProgressState)[] = ['reviews', 'mistakes', 'memory']

/**
 * Verweise auf umbenannte Übungen auf die neue ID umziehen (`RENAMED_DRILLS` in src/core/released-ids.ts):
 * Wiederholungskarten, „Zum Nacharbeiten“ und Merk-Übungen. Wie bei RETIRED_SIMS gilt das nicht als Reparatur (keine
 * Sicherung, kein Hinweis). Gibt es unter der neuen ID schon einen Eintrag, bleibt der – er ist neuer. Läuft bei jedem
 * Laden und Einlesen, unabhängig von der Version. Ohne alte IDs: dasselbe Objekt.
 */
function moveRenamedDrills(input: unknown): unknown {
  if (!isRecord(input) || !isRecord(input.progress)) return input
  let progress: Record<string, unknown> | null = null
  for (const key of DRILL_KEYED) {
    const entries = input.progress[key]
    if (!isRecord(entries)) continue
    let moved: Record<string, unknown> | null = null
    for (const [from, to] of Object.entries(RENAMED_DRILLS)) {
      if (!Object.hasOwn(entries, from)) continue
      moved ??= { ...entries }
      if (!Object.hasOwn(moved, to)) moved[to] = moved[from]
      delete moved[from]
    }
    if (moved) (progress ??= { ...input.progress })[key] = moved
  }
  return progress ? { ...input, progress } : input
}

/** Gespeicherten Zustand prüfen und vervollständigen. Nur die drei gespeicherten Felder kommen zurück. */
export function sanitizePersisted(
  input: unknown,
  defaults: PersistedState,
): { state: PersistedState; repaired: string[] } {
  const stored = moveRenamedDrills(adoptAlwaysText(dropRetiredSims(input)))
  const r = persistedSchema(defaults).safeParse(stored)
  const s = r.success ? r.data : defaults
  const state = { onboarded: s.onboarded, profile: s.profile, progress: s.progress }
  return { state, repaired: changedPaths(stored, r.success ? r.data : undefined) }
}

/** Felder im Fortschritt, die mit einer Version dazukamen (Standardwerte aus den Defaults). */
const ADDED_IN_VERSION: Record<number, readonly (keyof ProgressState)[]> = {
  2: ['checkrides'],
  3: ['reviews', 'daily'],
  4: ['stats', 'achievements'],
  5: ['memory', 'modulesDone'],
  6: ['openedByUpdate'],
  7: ['mistakes'],
}

/**
 * Lektionslisten bis v4 (0.2.0) von Modulen, die seither Lektionen dazubekommen haben. Wer so ein Modul damals
 * über alle Lektionen erledigt hatte, behält es erledigt: v5 trägt es in `modulesDone` ein. Module ohne neue
 * Lektionen trägt der Store beim Start selbst ein (`recordModulesDone`).
 * - m2: m2-l10 (Bullseye) kam mit 0.3.0 dazu.
 */
const LESSONS_UNTIL_V4: Readonly<Record<string, readonly string[]>> = {
  m2: ['m2-l1', 'm2-l2', 'm2-l3', 'm2-l4', 'm2-l5', 'm2-l6', 'm2-l7', 'm2-l8', 'm2-l9'],
}

/**
 * v5: Module, die mit den Lektionen von v4 erledigt waren, zu `modulesDone` hinzufügen. Lektionen, die erst v6 ergänzt
 * hat (`attempts: 0`), zählen nicht – sonst änderte ein zweiter Lauf über schon migrierte Daten das Ergebnis.
 */
function keepModulesDone(progress: Record<string, unknown>): Record<string, unknown> {
  const lessons = isRecord(progress.lessons) ? progress.lessons : {}
  const have = Array.isArray(progress.modulesDone) ? progress.modulesDone : []
  const played = (l: string) => {
    const r = lessons[l]
    return isRecord(r) && r.attempts !== 0
  }
  const done = Object.entries(LESSONS_UNTIL_V4)
    .filter(([id, ids]) => !have.includes(id) && ids.every(played))
    .map(([id]) => id)
  return done.length > 0 ? { ...progress, modulesDone: [...have, ...done] } : progress
}

/**
 * Module bis v5 (0.3.0) mit ihren Lektionen – fest, damit die Migration nicht vom heutigen Lehrplan abhängt. Seit v6
 * gilt der Lehrplan nach Flugschul-Logik (g1 … g5, z-…, e1 … e3, gm); die Lektionen behielten ihre IDs, liegen aber
 * in anderen Modulen.
 */
const MODULES_UNTIL_V5: Readonly<Record<string, readonly string[]>> = {
  m1: ['m1-l1', 'm1-l2', 'm1-l3', 'm1-l4', 'm1-l7', 'm1-l5', 'm1-l6'],
  m2: ['m2-l1', 'm2-l2', 'm2-l3', 'm2-l4', 'm2-l5', 'm2-l6', 'm2-l7', 'm2-l8', 'm2-l10', 'm2-l9'],
  m3: ['m3-l1', 'm3-l2', 'm3-l3', 'm3-l4', 'm3-l5', 'm3-l6', 'm3-l7'],
  m4: ['m4-l1', 'm4-l2', 'm4-l3', 'm4-l4', 'm4-l5', 'm4-l7', 'm4-l6'],
  m5: ['m5-l1', 'm5-l2', 'm5-l3', 'm5-l4', 'm5-l5', 'm5-l6'],
  'track-c': [
    'track-c-l1',
    'track-c-l2',
    'track-c-l3',
    'track-c-l4',
    'track-c-l5',
    'track-c-l6',
    'track-c-l7',
    'track-c-l8',
  ],
  'track-w': ['w-l1', 'w-l2', 'w-l3'],
}

/** Kernmodule bis v5 in Lehrplan-Reihenfolge. */
const CORE_UNTIL_V5: readonly string[] = ['m1', 'm2', 'm3', 'm4', 'm5']

/** Spuren bis v5 und die Kernmodule, die erledigt sein mussten, damit sie aufgingen (Spur W schon nach Modul 2). */
const TRACKS_UNTIL_V5: Readonly<Record<string, readonly string[]>> = {
  'track-c': CORE_UNTIL_V5,
  'track-w': ['m1', 'm2'],
}

/**
 * Freischaltungen („Direkt zu Modul X“) bis v5 und die Module, die sie seit v6 öffnen. Wer bis Modul 4 oder 5
 * gesprungen war, hatte die Kernmodule davor offen: g4 öffnet die Grundausbildung bis Modul 4, e1 das AWACS-Modul
 * (darin auch fence in/out aus dem alten Modul 4, m4-l3, das der Wingman-Checkride verlangt).
 */
const UNLOCKED_UNTIL_V5: Readonly<Record<string, readonly string[]>> = {
  m1: ['g1'],
  m2: ['g2'],
  m3: ['g2'],
  m4: ['g4', 'e1'],
  m5: ['g4', 'e1'],
  'track-c': ['e3'],
  'track-w': ['z-warbirds'],
}

/**
 * Spielbare Module des Lehrplans nach Flugschul-Logik, wie v6 sie einführt – fest wie `MODULES_UNTIL_V5`. Nur dafür,
 * welche Module nach dem Umzug offen bleiben müssen und ob eins davon schon erledigt ist; später dazukommende Lektionen
 * kann noch niemand gespielt haben.
 */
const MODULES_V6: Readonly<Record<string, readonly string[]>> = {
  g1: [
    'm1-l1',
    'm2-l5',
    'm1-l3',
    'm1-l2',
    'g1-runde',
    'm3-l7',
    'g1-einflug',
    'm1-l7',
    'g1-checkride',
    'g1-overhead',
  ],
  g2: [
    'm2-l8',
    'm2-l7',
    'm2-l9',
    'm2-l6',
    'm3-l1',
    'm3-l2',
    'm1-l5',
    'm1-l6',
    'm3-l3',
    'm3-l4',
    'm3-l5',
    'm2-l4',
    'm3-l6',
  ],
  g3: ['m2-l3'],
  g4: ['m1-l4', 'm4-l1', 'm2-l1', 'm2-l2', 'm4-l2', 'm4-l5', 'm4-l4', 'm4-l7', 'm4-l6'],
  'z-warbirds': ['w-l1', 'w-l2', 'w-l3'],
  e1: ['m4-l3', 'm5-l1', 'm2-l10', 'm5-l2', 'm5-l3', 'm5-l4', 'm5-l5', 'm5-l6'],
  e3: [
    'track-c-l1',
    'track-c-l2',
    'track-c-l3',
    'track-c-l4',
    'track-c-l5',
    'track-c-l6',
    'track-c-l7',
    'track-c-l8',
  ],
}

/** Lektionen in `MODULES_V6`, die nur für Jets Pflicht sind (`requiredFor`) – sie zählen nicht für „erledigt“. */
const OPTIONAL_V6: ReadonlySet<string> = new Set(['m3-l2', 'm3-l4', 'g1-overhead'])

/**
 * Lektionen, die im Stand bis v5 spielbar waren – nach der damaligen Freischaltregel: Ein Kernmodul war offen, wenn das
 * Modul davor erledigt war oder ein späteres erreicht (erledigt oder „Direkt zu …“), Modul 1 immer; eine Spur, wenn
 * die Kernmodule davor erledigt waren (`TRACKS_UNTIL_V5`; ihre Freischaltung wirkte nicht). Dazu jede gespielte
 * Lektion.
 *
 * Ohne jede Spur im alten Lehrplan (keine Lektion, Einstufung, Prüfung, kein erledigtes oder freigeschaltetes Modul)
 * gilt nichts als spielbar: Wer nie angefangen hat, verliert nichts und beginnt im neuen Lehrplan vorn – sonst stünden
 * für ihn Modul 2 und 4 offen, nur weil das alte Modul 1 Standardwörter, Readback und Rufzeichen enthielt.
 */
function playableUntilV5(
  progress: Record<string, unknown>,
  lessons: Record<string, unknown>,
  isDone: (moduleId: string) => boolean,
): Set<string> {
  const unlocked: unknown[] = Array.isArray(progress.unlocked) ? progress.unlocked : []
  const entries = (key: string) => (isRecord(progress[key]) ? Object.keys(progress[key]).length : 0)
  const modulesDone = Array.isArray(progress.modulesDone) ? progress.modulesDone : []
  const touched =
    Object.keys(lessons).length +
      entries('placements') +
      entries('exams') +
      modulesDone.length +
      unlocked.length >
    0
  if (!touched) return new Set()
  const reached = (id: string) => isDone(id) || unlocked.includes(id)
  const open = [
    ...CORE_UNTIL_V5.filter(
      (_, i) => i === 0 || isDone(CORE_UNTIL_V5[i - 1]) || CORE_UNTIL_V5.slice(i).some(reached),
    ),
    ...Object.entries(TRACKS_UNTIL_V5)
      .filter(([id, before]) => isDone(id) || before.every(isDone))
      .map(([id]) => id),
  ]
  return new Set([...open.flatMap((id) => MODULES_UNTIL_V5[id] ?? []), ...Object.keys(lessons)])
}

/** Wann ein altes Modul erledigt wurde – für die ergänzten Lektionen (Einstufung, Prüfung, sonst die letzte Lektion). */
function doneAt(
  progress: Record<string, unknown>,
  moduleId: string,
  lessons: Record<string, unknown>,
): string {
  for (const key of ['placements', 'exams'] as const) {
    const all = progress[key]
    const r = isRecord(all) ? all[moduleId] : undefined
    if (isRecord(r) && r.passed === true) {
      const at = typeof r.passedAt === 'string' ? r.passedAt : r.at
      if (typeof at === 'string') return at
    }
  }
  const dates = (MODULES_UNTIL_V5[moduleId] ?? [])
    .map((id) => lessons[id])
    .flatMap((r) =>
      isRecord(r) && typeof r.completedAt === 'string' && r.completedAt ? [r.completedAt] : [],
    )
  return dates.sort().at(-1) ?? ''
}

/**
 * v6: Lehrplan nach Flugschul-Logik. Niemand verliert etwas:
 * - War ein altes Modul per Einstufung, Prüfung oder `modulesDone` erledigt, gelten alle seine Lektionen als erledigt.
 *   Die ergänzten Einträge bringen keine XP (`attempts: 0` = nie gespielt; beim ersten echten Spielen gibt es die vollen
 *   XP). Die neuen Module gelten danach über ihre Lektionen als erledigt (`recordModulesDone` im Store).
 * - Einstufungen, Prüfungen und `modulesDone` der alten Module bleiben stehen (Verlauf); als neue Module zählen sie
 *   nicht – ein altes „m1 erledigt“ ist keine erledigte Platzrunde.
 * - Freischaltungen wandern zum neuen Modul (`UNLOCKED_UNTIL_V5`).
 * - Kein Zwang: Jedes neue Modul mit einer Lektion, die im alten Stand spielbar war (`playableUntilV5`), kommt in
 *   `unlocked`, wenn es nicht erledigt ist – so bleibt alles offen, was vorher offen war (ein Kernmodul öffnet wie immer
 *   auch die davor). Sonst wäre z. B. nach einer bestandenen Einstufung ins alte Modul 3 das Modul 4 gesperrt, obwohl es
 *   vorher offen war. Was die Migration so öffnet, merkt sie sich in `openedByUpdate` (nur für die Anzeige).
 * - Kaputte Daten bleiben, wie sie sind: Ist `lessons` keine Sammlung oder ein Eintrag ungültig, ersetzt die Migration
 *   ihn nicht – das übernimmt die Prüfung danach, samt Sicherung der Originaldaten (`restorePersisted`).
 * XP, Checkrides, Abzeichen und Wiederholungskarten hängen nicht an Modul-IDs und bleiben, wie sie sind.
 */
function toFlightSchoolCurriculum(progress: Record<string, unknown>): Record<string, unknown> {
  const passed = (key: 'placements' | 'exams', id: string) => {
    const all = progress[key]
    const r = isRecord(all) ? all[id] : undefined
    return isRecord(r) && r.passed === true
  }
  const modulesDone = Array.isArray(progress.modulesDone) ? progress.modulesDone : []
  const before = isRecord(progress.lessons) ? progress.lessons : {}
  const lessons: Record<string, unknown> = { ...before }
  const out: Record<string, unknown> = { ...progress }
  // Nur eine echte Sammlung ergänzen, und nur fehlende Einträge
  if (isRecord(progress.lessons)) {
    for (const [moduleId, ids] of Object.entries(MODULES_UNTIL_V5)) {
      if (
        !passed('placements', moduleId) &&
        !passed('exams', moduleId) &&
        !modulesDone.includes(moduleId)
      )
        continue
      const completedAt = doneAt(progress, moduleId, before)
      for (const id of ids)
        if (lessons[id] === undefined) lessons[id] = { completedAt, bestScore: 0, attempts: 0 }
    }
    out.lessons = lessons
  }
  const has = (id: string) => isRecord(lessons[id])
  const oldDone = (id: string) =>
    passed('placements', id) ||
    passed('exams', id) ||
    modulesDone.includes(id) ||
    !!MODULES_UNTIL_V5[id]?.every((l) => isRecord(before[l]))
  const playable = playableUntilV5(progress, before, oldDone)
  const before6: unknown[] = Array.isArray(progress.unlocked) ? progress.unlocked : []
  const translated = before6.flatMap((id): unknown[] =>
    typeof id === 'string' ? [...(UNLOCKED_UNTIL_V5[id] ?? [id])] : [id],
  )
  const keptOpen = Object.entries(MODULES_V6)
    .filter(([id, ids]) => {
      const done =
        passed('placements', id) ||
        passed('exams', id) ||
        modulesDone.includes(id) ||
        ids.every((l) => OPTIONAL_V6.has(l) || has(l))
      return !done && ids.some((l) => playable.has(l))
    })
    .map(([id]) => id)
  // Ohne alte Freischaltungen und ohne offene Module bleibt das Feld, wie es war (fehlt es, ergänzt es der Standardwert)
  if (Array.isArray(progress.unlocked) || keptOpen.length > 0) {
    const unlocked = [...new Set([...translated, ...keptOpen])]
    out.unlocked = unlocked
    const opened = unlocked.filter((id) => typeof id === 'string' && !before6.includes(id))
    if (opened.length > 0) out.openedByUpdate = opened
  }
  return out
}

/**
 * Gespeicherten Zustand einer älteren Version auf STORE_VERSION bringen. Rein und ohne Prüfung –
 * die übernimmt danach `sanitizePersisted`. Neuere Versionen bleiben unverändert.
 *
 * Jeder Schritt muss idempotent sein: Über schon migrierte Daten noch einmal laufen lassen ändert nichts. Das passiert
 * z. B. mit einer Sicherung aus einer neueren Version, die eingelesen und mit dieser Version gespeichert wurde
 * (Test „Migration idempotent“ in persisted.test.ts).
 *
 * - v1: onboarded, profile, progress mit xp, lessons, placements, hangarSeen
 * - v2: + progress.checkrides
 * - v3: + progress.reviews, progress.daily (Funk-Drill)
 * - v4: + progress.stats, progress.achievements, daily.days
 * - v5: + progress.memory (Merk-Übungen), progress.modulesDone; Module, die mit den Lektionen von v4 erledigt
 *   waren, bleiben erledigt (`LESSONS_UNTIL_V4`)
 * - v6: + progress.openedByUpdate; Lehrplan nach Flugschul-Logik – Lektionen erledigter alter Module ergänzen,
 *   Freischaltungen übersetzen, offene Module offen lassen (`toFlightSchoolCurriculum`)
 * - v7: + progress.mistakes („Zum Nacharbeiten“), anfangs leer
 */
export function migratePersisted(
  state: unknown,
  fromVersion: number,
  defaults: PersistedState,
): unknown {
  if (!isRecord(state)) return state
  let s = state
  for (let v = fromVersion + 1; v <= STORE_VERSION; v++) {
    if (!isRecord(s.progress)) continue
    const added = ADDED_IN_VERSION[v] ?? []
    let progress: Record<string, unknown> = {
      ...Object.fromEntries(added.map((k) => [k, defaults.progress[k]])),
      ...s.progress,
    }
    if (v === 5) progress = keepModulesDone(progress)
    if (v === 6) progress = toFlightSchoolCurriculum(progress)
    s = { ...s, progress }
  }
  return s
}

// --- Browser-Speicher und Sicherung ------------------------------------------------------------

/** Schlüssel-Wert-Speicher wie localStorage (in Tests austauschbar). */
export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const memory = new Map<string, string>()
const memoryStore: KeyValueStore = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
  removeItem: (k) => void memory.delete(k),
}

let backend: KeyValueStore | null = null

/**
 * Speicher ersetzen – in der Desktop-App localStorage mit Datei-Spiegel. Muss vor dem Laden des
 * Stores passieren (siehe main.tsx).
 */
export function setStorageBackend(store: KeyValueStore | null): void {
  backend = store
}

/** localStorage, falls nutzbar – sonst (z. B. blockierter Speicher im privaten Modus) nur im Arbeitsspeicher. */
export function browserStore(): KeyValueStore {
  if (backend) return backend
  try {
    if (globalThis.localStorage) return globalThis.localStorage
  } catch {
    // Zugriff verweigert
  }
  return memoryStore
}

/** JSON lesen; `__proto__`-Schlüssel fallen weg, damit manipulierte Daten keine Prototypen setzen. */
export function parseJson(text: string): unknown {
  return JSON.parse(text, (key, value: unknown) => (key === '__proto__' ? undefined : value))
}

export interface Backup {
  /** Zeitpunkt der Sicherung (ISO). */
  at: string
  /** Warum gesichert wurde. */
  reason: string
  /** Die gespeicherten Daten, unverändert als Text. */
  raw: string
}

export function readBackup(store: KeyValueStore = browserStore()): Backup | null {
  try {
    const text = store.getItem(BACKUP_KEY)
    if (text === null) return null
    try {
      const b = parseJson(text)
      if (isRecord(b) && typeof b.raw === 'string') {
        return {
          at: typeof b.at === 'string' ? b.at : '',
          reason: typeof b.reason === 'string' ? b.reason : '',
          raw: b.raw,
        }
      }
    } catch {
      // kein JSON – dann ist der Text selbst die Sicherung
    }
    return { at: '', reason: '', raw: text }
  } catch {
    return null
  }
}

/** Daten sichern, bevor sie überschrieben werden. Dieselben Daten werden nicht doppelt gesichert. */
export function writeBackup(
  raw: string,
  reason: string,
  store: KeyValueStore = browserStore(),
  now = new Date(),
): void {
  try {
    if (readBackup(store)?.raw === raw) return
    store.setItem(
      BACKUP_KEY,
      JSON.stringify({ at: now.toISOString(), reason, raw } satisfies Backup),
    )
    console.warn(
      `Fence In Comms Training: ${reason}. Die Originaldaten liegen unter „${BACKUP_KEY}“.`,
    )
  } catch (e) {
    console.warn('Fence In Comms Training: Sicherung konnte nicht gespeichert werden.', e)
  }
}

export function clearBackup(store: KeyValueStore = browserStore()): void {
  try {
    store.removeItem(BACKUP_KEY)
  } catch {
    // nichts zu tun
  }
}

/**
 * Liegt unter BACKUP_KEY schon das Original genau dieses Stands von vor der Migration (`createSafeStorage`)? Dann
 * bleibt es liegen: Es enthält alles, auch was die Prüfung danach ersetzt – eine Sicherung des migrierten Stands würde
 * es nur verdrängen.
 */
function backedUpBeforeMigration(
  input: unknown,
  defaults: PersistedState,
  store: KeyValueStore,
): boolean {
  const raw = readBackup(store)?.raw
  if (!raw) return false
  try {
    const b = parseJson(raw)
    return (
      isRecord(b) &&
      typeof b.version === 'number' &&
      b.version !== STORE_VERSION &&
      JSON.stringify(migratePersisted(b.state, b.version, defaults)) === JSON.stringify(input)
    )
  } catch {
    return false
  }
}

/** Ein gespeicherter Stand aus einer neueren Version der App. */
export interface NewerStoredState {
  /** Version des gespeicherten Formats (größer als STORE_VERSION). */
  version: number
  /** Version der App, die ihn geschrieben hat – fehlt bei Ständen von vor dieser Angabe. */
  appVersion?: string
}

/**
 * Zuletzt geladener Stand, falls er aus einer neueren Version stammt (`createSafeStorage`). Solange er gesetzt ist,
 * wird nichts gespeichert: Diese Version würde ihn sonst mit ihrer älteren Versionsnummer überschreiben, und die
 * neuere Version migrierte ihn danach ein zweites Mal.
 */
let newerStored: NewerStoredState | null = null

/** Stammt der geladene Stand aus einer neueren Version? Dann liest diese Version ihn nur (null: nein). */
export function newerStoredState(): NewerStoredState | null {
  return newerStored
}

/**
 * Den Stand aus einer neueren Version doch überschreiben – beim Einlesen einer Sicherung, beim Zurücksetzen oder auf
 * ausdrücklichen Wunsch („mit dieser Version weiterspeichern“). Das Original kommt vorher unter BACKUP_KEY; danach
 * speichert die App wieder.
 */
export function overwriteNewerState(store: KeyValueStore = browserStore()): void {
  if (!newerStored) return
  const raw = tryGet(store, STORE_KEY)
  if (raw !== null)
    writeBackup(
      raw,
      t(
        'app.backup.newerOverwritten',
        newerStored.version,
        newerStored.appVersion,
        STORE_VERSION,
        APP_VERSION,
      ),
      store,
    )
  newerStored = null
}

/**
 * Geladenen (und ggf. migrierten) Zustand prüfen. Musste dabei etwas ersetzt oder verworfen werden,
 * werden die Daten vorher gesichert (es sei denn, das Original von vor der Migration liegt schon dort oder der Stand
 * stammt aus einer neueren Version – den überschreibt diese Version nicht, das Original bleibt also ohnehin).
 */
export function restorePersisted(
  input: unknown,
  defaults: PersistedState,
  store: KeyValueStore = browserStore(),
): PersistedState {
  const { state, repaired } = sanitizePersisted(input, defaults)
  if (repaired.length > 0 && !newerStored && !backedUpBeforeMigration(input, defaults, store)) {
    writeBackup(
      JSON.stringify({ state: input, version: STORE_VERSION }),
      // Höchstens acht Stellen, damit der Grund kurz bleibt
      t('app.backup.invalidReplaced', repaired, 8),
      store,
    )
  }
  return state
}

/**
 * Speicher für zustand persist. Ungültiges JSON oder ein unbekanntes Format wird gesichert und
 * führt zu einem frischen Start statt zum Absturz; ein voller oder gesperrter Speicher ebenso.
 * Ein Stand einer älteren Version wird vor der Migration gesichert: zustand schreibt ihn danach sofort zurück.
 * Ein Stand aus einer neueren Version wird nur gelesen: Gespeichert wird dann nichts, bis `overwriteNewerState` es
 * erlaubt. Mitgespeichert wird die Version der App (`appVersion`), damit sich ein gemeldeter Stand nachbauen lässt.
 */
export function createSafeStorage(
  store: () => KeyValueStore = browserStore,
): PersistStorage<PersistedState> {
  return {
    getItem: (name) => {
      newerStored = null
      const s = store()
      let raw: string | null
      try {
        raw = s.getItem(name)
      } catch {
        return null
      }
      if (raw === null) return null
      try {
        const value = parseJson(raw)
        if (isRecord(value) && isRecord(value.state)) {
          if (typeof value.version === 'number' && value.version > STORE_VERSION) {
            const appVersion =
              typeof value.appVersion === 'string' ? value.appVersion.slice(0, 40) : undefined
            newerStored = appVersion
              ? { version: value.version, appVersion }
              : { version: value.version }
            console.warn(
              `Fence In Comms Training: Der gespeicherte Stand stammt aus einer neueren Version (${appVersion ?? `Format ${value.version}`}). ` +
                `Version ${APP_VERSION} liest ihn nur und speichert nichts.`,
            )
          } else if (typeof value.version === 'number' && value.version !== STORE_VERSION) {
            // Älterer Stand: Das Original bleibt als Text erhalten, einmal
            writeBackup(raw, t('app.backup.olderMigrated', value.version, STORE_VERSION), s)
          }
          return value as StorageValue<PersistedState>
        }
        writeBackup(raw, t('app.backup.unknownFormat'), s)
      } catch {
        writeBackup(raw, t('app.backup.invalidJson'), s)
      }
      return null
    },
    setItem: (name, value) => {
      // Stand aus einer neueren Version: nicht mit der älteren Versionsnummer überschreiben
      if (newerStored) return
      try {
        store().setItem(name, JSON.stringify({ ...value, appVersion: APP_VERSION }))
      } catch (e) {
        // Speicher voll oder gesperrt: weiterüben geht, nur gespeichert wird nicht
        console.warn('Fence In Comms Training: Fortschritt konnte nicht gespeichert werden.', e)
      }
    },
    removeItem: (name) => {
      try {
        store().removeItem(name)
      } catch {
        // nichts zu tun
      }
    },
  }
}

// --- Datei-Spiegel (Desktop-App) ---------------------------------------------------------------

/** Diese Schlüssel werden zusätzlich als Datei gespiegelt. */
export const MIRROR_KEYS: readonly string[] = [STORE_KEY, BACKUP_KEY]
export const MIRROR_FORMAT = 'fence-in-comms-training-spiegel'

export interface MirrorFile {
  format: typeof MIRROR_FORMAT
  version: 1
  savedAt: string
  /** Schlüssel → gespeicherter Text, genau wie im Browser-Speicher. */
  data: Record<string, string>
}

function tryGet(store: KeyValueStore, key: string): string | null {
  try {
    return store.getItem(key)
  } catch {
    return null
  }
}

/** Inhalt der Spiegel-Datei: die gespiegelten Schlüssel, unverändert als Text. */
export function mirrorSnapshot(store: KeyValueStore, now = new Date()): string {
  const data: Record<string, string> = {}
  for (const key of MIRROR_KEYS) {
    const value = tryGet(store, key)
    if (value !== null) data[key] = value
  }
  return JSON.stringify({
    format: MIRROR_FORMAT,
    version: 1,
    savedAt: now.toISOString(),
    data,
  } satisfies MirrorFile)
}

/**
 * Beim Start: Ist der Browser-Speicher leer (neue App-Kennung, zurückgesetztes WebView2-Profil,
 * Neuinstallation), kommt der Stand aus der Spiegel-Datei zurück. Geprüft wird er danach wie jeder
 * gespeicherte Stand (`restorePersisted`). Gibt zurück, ob etwas übernommen wurde.
 */
export function restoreFromMirror(store: KeyValueStore, text: string | null): boolean {
  if (!text || tryGet(store, STORE_KEY) !== null) return false
  let file: unknown
  try {
    file = parseJson(text)
  } catch {
    return false
  }
  if (!isRecord(file) || file.format !== MIRROR_FORMAT || !isRecord(file.data)) return false
  const state = file.data[STORE_KEY]
  if (typeof state !== 'string') return false
  try {
    store.setItem(STORE_KEY, state)
    const backup = file.data[BACKUP_KEY]
    if (typeof backup === 'string' && tryGet(store, BACKUP_KEY) === null)
      store.setItem(BACKUP_KEY, backup)
    return true
  } catch {
    return false
  }
}

/** Speicher, der jede Änderung an gespiegelten Schlüsseln meldet – das Schreiben bündelt der Aufrufer. */
export function mirroredStore(base: KeyValueStore, onChange: () => void): KeyValueStore {
  const keys = new Set(MIRROR_KEYS)
  return {
    getItem: (key) => base.getItem(key),
    setItem: (key, value) => {
      base.setItem(key, value)
      if (keys.has(key)) onChange()
    },
    removeItem: (key) => {
      base.removeItem(key)
      if (keys.has(key)) onChange()
    },
  }
}
