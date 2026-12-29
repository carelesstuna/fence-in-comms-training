/**
 * Umgebung der App: Desktop (Tauri) oder Browser. Ohne Abhängigkeiten, damit Speicher, Spracherkennung und Oberfläche
 * es gleichermaßen fragen können.
 */

/** Läuft die App in Tauri? (`@tauri-apps/api` wird erst bei Bedarf geladen.) */
export const isTauri = (): boolean =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
