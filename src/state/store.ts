/**
 * Globaler Zustand (Profil + Fortschritt), im Browser-Speicher persistiert.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Aircraft, Sim } from '../core/content/schema'
import { EMPTY_PROGRESS, recordModulesDone, type ProgressState } from '../core/progress/progress'
import { applyEvent, awardAchievements, type TrackEvent } from '../core/progress/achievements'
import type { PhraseologySetting } from '../core/random/phraseology'
import type { ListenDifficulty } from '../core/audio/reveal'
import { contentResult } from '../content'
import { DEFAULT_TRANSFORMERS_MODEL, DEFAULT_WHISPER_MODEL } from '../core/model-defaults'
import {
  cleanCallsignName,
  createSafeStorage,
  migratePersisted,
  overwriteNewerState,
  restorePersisted,
  STORE_KEY,
  STORE_VERSION,
  type PersistedState,
} from './persisted'

export interface Profile {
  sims: Sim[]
  aircraft: Aircraft[]
  /** Bei jeder Übung ein neues Rufzeichen würfeln. */
  randomCallsign: boolean
  callsignName: string
  flightNum: number
  /** Kompaktmodus: Leseseiten in Lektionen eingeklappt, Übungen und Szenarien bleiben. */
  compact: boolean
  /**
   * Aufwärmen am Lektionsanfang und Kurz-Check vor „Merke“ (`core/progress/practice.ts`). Standard an; ältere Stände
   * ohne das Feld bekommen beim Laden den Standard.
   */
  practicePages: boolean
  /** Schriftgröße der ganzen Oberfläche als Faktor (1 = Standard), erlaubt sind die Stufen in `core/display.ts`. */
  fontScale: number
  /** Animationen aus: Puls und Blinken in Karten und Skizzen bleiben ruhig, auch ohne Systemeinstellung. */
  reduceMotion: boolean
  /**
   * Phraseologie der Lotsen: `us` = immer die US-Form (FAA), wie in den meisten Sim-Staffeln (Standard); `map` = je
   * nach Karte (ICAO in Georgien und am Golf). Mindesthöhen richten sich immer nach dem Platz.
   */
  phraseology: PhraseologySetting
  /** Eigene Funksprüche sprechen statt tippen. */
  speech: SpeechSettings
  /** Gegenstellen hörbar machen (Sprachausgabe mit Funkklang). */
  audio: AudioSettings
}

export interface AudioSettings {
  /** Funksprüche der Gegenstellen abspielen (sobald die Sprachausgabe geladen ist). */
  enabled: boolean
  /** Lautstärke 0–1. */
  volume: number
  /** Sprechtempo der Gegenstellen, 1 = normal. */
  tempo: number
  /**
   * Schwierigkeit der Funkübungen (nur mit geladener Sprachausgabe): 'easy' = Text steht sofort da; 'medium' = Text
   * erscheint beim Abspielen Wort für Wort und verschwindet kurz danach wieder; 'hard' = Text erst nach der Antwort.
   * Siehe `core/audio/reveal.ts`.
   */
  difficulty: ListenDifficulty
  /**
   * Empfang der Funksprüche: 'realistic' = gewürfelt vier oder fünf auf fünf, mal mit Störungen; 'clear' = immer fünf
   * auf fünf ohne Störungen. Übungen, in denen es um schlechten Empfang geht, klingen in beiden Fällen so schlecht wie nötig.
   */
  noise: 'realistic' | 'clear'
  /** Funksprüche im Szenario abspielen, sobald sie kommen. */
  autoplay: boolean
}

export const DEFAULT_AUDIO: AudioSettings = {
  enabled: true,
  volume: 0.8,
  tempo: 1,
  difficulty: 'medium',
  noise: 'realistic',
  autoplay: true,
}

export interface SpeechSettings {
  /** Eingabe eigener Funksprüche: tippen oder sprechen (Tippen bleibt immer möglich). */
  input: 'type' | 'speak'
  /** Sprechtaste (`KeyboardEvent.code`). */
  pttKey: string
  /** Halten (Standard) oder Umschalten. */
  pttMode: 'hold' | 'toggle'
  /** Mikrofon (`deviceId`); leer = Standardmikrofon. */
  micId: string
  /** Echo-/Rauschunterdrückung und automatische Lautstärke des Browsers. */
  micFilters: boolean
  /** Modell der Erkennung im Browser (transformers.js). */
  model: string
  /** Grafikkarte nutzen (WebGPU), sonst CPU. */
  gpu: boolean
  /** Modell der Erkennung in der Desktop-App (whisper.cpp), z. B. „small.en“. */
  desktopModel: string
  /** Desktop-App: Grafikkarte nutzen (Vulkan), sonst CPU. */
  desktopGpu: boolean
  /** Squelch-Klick beim Drücken und Loslassen der Sprechtaste. */
  squelch: boolean
}

export const DEFAULT_SPEECH: SpeechSettings = {
  input: 'type',
  pttKey: 'Space',
  pttMode: 'hold',
  micId: '',
  micFilters: false,
  model: DEFAULT_TRANSFORMERS_MODEL,
  gpu: false,
  desktopModel: DEFAULT_WHISPER_MODEL,
  desktopGpu: true,
  squelch: true,
}

export const DEFAULT_PROFILE: Profile = {
  sims: ['dcs', 'srs'],
  aircraft: [],
  randomCallsign: true,
  callsignName: 'Viper',
  flightNum: 1,
  compact: false,
  practicePages: true,
  fontScale: 1,
  reduceMotion: false,
  phraseology: 'us',
  speech: DEFAULT_SPEECH,
  audio: DEFAULT_AUDIO,
}

/**
 * Standardwerte für alles Gespeicherte. Das Speicher-Schema leitet sich daraus ab –
 * neue Felder in DEFAULT_PROFILE oder EMPTY_PROGRESS sind damit automatisch abgedeckt.
 */
export const STORE_DEFAULTS: PersistedState = {
  onboarded: false,
  profile: DEFAULT_PROFILE,
  progress: EMPTY_PROGRESS,
}

interface AppState {
  onboarded: boolean
  profile: Profile
  progress: ProgressState
  setProfile: (patch: Partial<Profile>) => void
  finishOnboarding: () => void
  setProgress: (progress: ProgressState) => void
  markHangarSeen: (id: string) => void
  /** Merk-Übung: Stufe geschafft (merkt sich die höchste). */
  passMemoryLevel: (drillId: string, level: number) => void
  /** Etwas beim Üben ist passiert (Funkspruch, Schweigen, Einstellen, Szenario) – für Abzeichen. */
  track: (ev: TrackEvent) => void
  /** Abzeichen neu prüfen (z. B. beim Start für Fortschritt von vor den Abzeichen). */
  refreshAchievements: () => void
  /** Frisch erreichte Abzeichen, die noch gemeldet werden (nicht gespeichert). */
  toasts: string[]
  dismissToast: (id: string) => void
  resetAll: () => void
  /** Gesicherten Stand übernehmen (Import); muss vorher mit dem Schema geprüft sein. */
  importState: (state: PersistedState) => void
}

/**
 * Fortschritt übernehmen: erledigte Module festhalten (bleiben erledigt, wenn Lektionen dazukommen), neu erreichte
 * Abzeichen eintragen und melden.
 */
function withAwards(s: AppState, progress: ProgressState): Partial<AppState> {
  const index = contentResult.index
  if (!index) return { progress }
  const r = awardAchievements(index, recordModulesDone(index, progress))
  return r.newly.length
    ? { progress: r.progress, toasts: [...s.toasts, ...r.newly.map((a) => a.id)] }
    : { progress: r.progress }
}

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      ...STORE_DEFAULTS,
      toasts: [],
      // Das Rufzeichen landet in Markdown-Texten – nur Buchstaben, wie beim Laden einer Sicherung
      setProfile: (patch) =>
        set((s) => ({
          profile: {
            ...s.profile,
            ...patch,
            ...(patch.callsignName !== undefined && {
              callsignName: cleanCallsignName(patch.callsignName),
            }),
          },
        })),
      finishOnboarding: () => set({ onboarded: true }),
      setProgress: (progress) => set((s) => withAwards(s, progress)),
      markHangarSeen: (id) =>
        set((s) =>
          s.progress.hangarSeen.includes(id)
            ? s
            : withAwards(s, { ...s.progress, hangarSeen: [...s.progress.hangarSeen, id] }),
        ),
      passMemoryLevel: (drillId, level) =>
        set((s) =>
          (s.progress.memory?.[drillId] ?? 0) >= level
            ? s
            : { progress: { ...s.progress, memory: { ...s.progress.memory, [drillId]: level } } },
        ),
      track: (ev) =>
        set((s) => withAwards(s, { ...s.progress, stats: applyEvent(s.progress.stats, ev) })),
      refreshAchievements: () => set((s) => withAwards(s, s.progress)),
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t !== id) })),
      // Zurücksetzen speichert auch über einem Stand aus einer neueren Version (das Original kommt in die Sicherung)
      resetAll: () => {
        overwriteNewerState()
        set({ ...STORE_DEFAULTS, toasts: [] })
      },
      importState: (state) =>
        set((s) => ({
          onboarded: state.onboarded,
          profile: state.profile,
          toasts: [],
          ...withAwards({ ...s, toasts: [] }, state.progress),
        })),
    }),
    {
      name: STORE_KEY,
      version: STORE_VERSION,
      // Ältere Stände ergänzen (v2: checkrides, v3: reviews und daily, v4: stats und achievements,
      // v5: memory und modulesDone, v6: Lehrplan nach Flugschul-Logik, v7: mistakes; das Original sichert vorher
      // createSafeStorage) …
      migrate: (persisted, version) =>
        migratePersisted(persisted, version, STORE_DEFAULTS) as PersistedState,
      // … und jeden geladenen Stand prüfen: Standardwerte ergänzen, Ungültiges ersetzen (vorher sichern).
      // Nur die gespeicherten Felder übernehmen – gespeicherte Daten dürfen keine Aktionen überschreiben.
      merge: (persisted, current) => ({
        ...current,
        ...restorePersisted(persisted, STORE_DEFAULTS),
      }),
      // Meldungen sind flüchtig – gespeichert werden nur Profil und Fortschritt
      partialize: (s): PersistedState => ({
        onboarded: s.onboarded,
        profile: s.profile,
        progress: s.progress,
      }),
      // Übersteht ungültiges JSON (wird gesichert), vollen und gesperrten Speicher
      storage: createSafeStorage(),
    },
  ),
)
