/**
 * Modelle der Spracherkennung in der Desktop-App (whisper.cpp). Die Dateien und Größen stehen in
 * `src-tauri/src/asr.rs` und `scripts/fetch-asr.ts`; Einrichten und Grafikkarte in `docs/spracherkennung.md`.
 */
import type { MessageKey } from '../core/i18n'

export interface WhisperModel {
  id: string
  label: string
  sizeMb: number
  /** Kurzer Hinweis in der Auswahl (Katalogtext). */
  noteKey: MessageKey
}

export const WHISPER_MODELS: readonly WhisperModel[] = [
  {
    id: 'small.en',
    label: 'Whisper small.en',
    sizeMb: 190,
    noteKey: 'settings.speechModel.recommended',
  },
  {
    id: 'base.en',
    label: 'Whisper base.en',
    sizeMb: 60,
    noteKey: 'settings.speechModel.fasterRejects',
  },
  {
    id: 'large-v3-turbo',
    label: 'Whisper large-v3-turbo',
    sizeMb: 574,
    noteKey: 'settings.speechModel.preciseGpu',
  },
]

export const whisperModel = (id: string): WhisperModel | undefined =>
  WHISPER_MODELS.find((m) => m.id === id)
