/**
 * Demo-Modus ohne Aufzeichnung: Solange die Demo läuft, laufen die Store-Aktionen ins Leere, die Fortschritt festhalten –
 * Zähler für Abzeichen (`track`), Stufen der Merk-Übung, gesehene Hangar-Karten und alles, was über `setProgress` geht
 * (Lektionen samt XP, Wiederholungen, Nacharbeiten, Serie der Tagesübung). Übungen und Szenarien bleiben unverändert:
 * Sie rufen ihre Aktionen wie immer über den Store auf und treffen dabei auf die Platzhalter. Einstellungen (`setProfile`,
 * z. B. Tippen oder Sprechen) bleiben echt – sie sind kein Fortschritt.
 *
 * Gespeichert werden nur Profil und Fortschritt (siehe `partialize` im Store); die ausgetauschten Aktionen selbst landen
 * nie im Speicher. Das Austauschen schreibt den Stand allerdings einmal unverändert neu (persist speichert bei jedem
 * setState) – inhaltlich bleibt er gleich, das prüft no-record.test.ts. Mehrfach aufrufbar (StrictMode bindet Effekte
 * doppelt): Erst das letzte Freigeben stellt die echten Aktionen wieder her.
 */
import { useLayoutEffect, useSyncExternalStore } from 'react'
import { useApp } from '../../state/store'

type AppState = ReturnType<typeof useApp.getState>

/** Aktionen, die etwas am gespeicherten Fortschritt ändern. */
type RecordingActions = Pick<
  AppState,
  'setProgress' | 'markHangarSeen' | 'passMemoryLevel' | 'track' | 'refreshAchievements'
>

const NOOP: RecordingActions = {
  setProgress: () => {},
  markHangarSeen: () => {},
  passMemoryLevel: () => {},
  track: () => {},
  refreshAchievements: () => {},
}

let holders = 0
let real: RecordingActions | null = null

/** Aufzeichnung anhalten; die zurückgegebene Funktion gibt sie wieder frei (mehrfacher Aufruf schadet nicht). */
export function suspendRecording(): () => void {
  if (holders++ === 0) {
    const s = useApp.getState()
    real = {
      setProgress: s.setProgress,
      markHangarSeen: s.markHangarSeen,
      passMemoryLevel: s.passMemoryLevel,
      track: s.track,
      refreshAchievements: s.refreshAchievements,
    }
    useApp.setState(NOOP)
  }
  let released = false
  return () => {
    if (released) return
    released = true
    if (--holders === 0 && real) {
      useApp.setState(real)
      real = null
    }
  }
}

const isSuspended = () => useApp.getState().track === NOOP.track

/**
 * Läuft gerade nichts in die Aufzeichnung? Folgt dem Store, damit sich Komponenten beim Umschalten neu zeichnen – auch
 * beim Zeichnen auf dem Server (Tests), wo `useApp` sonst den Anfangszustand liefert.
 */
export const useRecordingSuspended = (): boolean =>
  useSyncExternalStore(useApp.subscribe, isSuspended, isSuspended)

/**
 * Hält die Aufzeichnung an, solange die Komponente steht. Gibt true zurück, sobald das gilt – vorher darf nichts
 * gezeigt werden, was etwas aufzeichnen könnte (der Effekt läuft erst nach dem ersten Zeichnen).
 */
export function useNoRecording(): boolean {
  useLayoutEffect(() => suspendRecording(), [])
  return useRecordingSuspended()
}
