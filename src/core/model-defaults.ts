/**
 * Standardmodelle der Spracherkennung. Steht im Kern, damit der Speicher (Standard im Profil, src/state/store.ts) sie
 * kennt, ohne die Plattform zu importieren; die Modelllisten selbst stehen in src/platform/*-config.ts (ein Test hält
 * beides gleich).
 */

/** Desktop-App (whisper.cpp), siehe `WHISPER_MODELS`. */
export const DEFAULT_WHISPER_MODEL = 'small.en'

/** Browser (transformers.js), der erste Eintrag in `TRANSFORMERS_MODELS`. */
export const DEFAULT_TRANSFORMERS_MODEL = 'onnx-community/whisper-base.en'
