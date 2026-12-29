/**
 * Tastenkürzel und Fokus (reine Entscheidungen, ohne DOM): Blättern, Zifferntasten für Antworten, Pfeiltasten in
 * Knopfgruppen, Fokus nach dem Antworten.
 *
 * Blättern: Enter oder → = „Weiter“, ← = „Zurück“.
 * - Nie beim Tippen in einem Textfeld und nie mit Strg/Alt/Meta/Umschalt oder gehaltener Taste.
 * - Enter nur, wenn kein per Tastatur angesteuertes Bedienelement den Fokus hat – sonst löst Enter wie gewohnt dieses
 *   Element aus. Hat ein Knopf den Fokus nur, weil er angeklickt wurde, blättert Enter: Der Klick hat ihn schon ausgelöst.
 * - Pfeiltasten nicht in Elementen, die sie selbst brauchen (Schieberegler, Optionsfelder, Auswahllisten …), und nicht auf
 *   per Tastatur angesteuerten Wahlknöpfen einer Gruppe (Flugzeuge, Antworten): Dort wandern ← und → zum Nachbarn.
 * - Hat schon jemand die Taste verarbeitet (z. B. die Sprechtaste), passiert nichts.
 */
import { t } from './i18n'

export type StepKey = 'next' | 'back'

/**
 * Was gerade den Fokus hat: Textfeld, Element mit eigenen Pfeiltasten, per Tastatur angesteuerter Wahlknopf einer Gruppe,
 * anderes per Tastatur angesteuertes Bedienelement – oder nichts davon (dazu zählt ein Knopf, der nur durch einen Klick
 * den Fokus hat).
 */
export type FocusKind = 'text' | 'arrows' | 'choice' | 'control' | 'other'

export interface StepKeyEvent {
  key: string
  ctrlKey: boolean
  altKey: boolean
  metaKey: boolean
  shiftKey: boolean
  repeat: boolean
  defaultPrevented: boolean
  focus: FocusKind
}

const plain = (e: StepKeyEvent) =>
  !(e.defaultPrevented || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey)

export function stepKeyAction(e: StepKeyEvent): StepKey | null {
  if (!plain(e) || e.focus === 'text') return null
  if (e.key === 'Enter') return e.focus === 'other' ? 'next' : null
  if (e.focus === 'arrows' || e.focus === 'choice') return null
  if (e.key === 'ArrowRight') return 'next'
  if (e.key === 'ArrowLeft') return 'back'
  return null
}

/** ← oder → auf einem Wahlknopf einer Gruppe: zum nächsten (+1) bzw. vorigen (−1) Knopf. ↑ und ↓ scrollen weiter. */
export function groupMove(e: StepKeyEvent): 1 | -1 | null {
  if (!plain(e) || e.focus !== 'choice') return null
  if (e.key === 'ArrowRight') return 1
  if (e.key === 'ArrowLeft') return -1
  return null
}

/**
 * Zifferntaste 1–9: Nummer der Antwort, die gewählt werden soll (Auswahlaufgaben) – nie beim Tippen in einem Textfeld.
 * Umschalt ist erlaubt (auf manchen Tastaturen liegen die Ziffern darauf), Strg/Alt/Meta nicht.
 */
export function choiceKey(e: StepKeyEvent): number | null {
  if (e.defaultPrevented || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.focus === 'text')
    return null
  return /^[1-9]$/.test(e.key) ? Number(e.key) : null
}

/** Höchstens so viele Antworten lassen sich mit Zifferntasten wählen. */
export const CHOICE_KEYS = 9

/** Tastenhinweis für Auswahlaufgaben mit `options` Antworten, z. B. „1–4“ (null: keine Ziffern). */
export function choiceKeyRange(options: number): string | null {
  const n = Math.min(options, CHOICE_KEYS)
  if (n < 1) return null
  return n === 1 ? '1' : `1–${n}`
}

/** Wo der Fokus steht, wenn „Weiter“ frei wird. */
export interface FocusState {
  /** Nichts fokussiert (body). */
  none: boolean
  /** Im Hauptbereich der Seite. */
  inMain: boolean
  /** Ein Textfeld. */
  text: boolean
  /** Das Textfeld ist gesperrt (disabled oder schreibgeschützt) – die Eingabe ist abgeschickt. */
  locked: boolean
}

/**
 * Darf „Weiter“ den Fokus übernehmen? Nur aus dem Hauptbereich (oder von nirgends) – und nie aus einem Textfeld, in dem
 * noch getippt werden kann. Ein gesperrtes Feld (eben abgeschickt) gibt den Fokus ab, sonst fiele er ins Leere.
 */
export function takesFocus(f: FocusState): boolean {
  if (f.text && !f.locked) return false
  return f.none || f.inMain
}

/**
 * Kam der Fokus vom Druck auf genau dieses Element (Klick auf den Knopf selbst oder auf etwas darin)? Dann hat der Klick
 * den Knopf schon ausgelöst, und Enter blättert weiter. Setzt ein Skript den Fokus nach dem Klick woanders hin (z. B. auf
 * „Prüfen“ nach einem Klick auf die Karte), löst Enter den Knopf dort ganz normal aus.
 */
export function focusedByPress<T>(
  pressed: T | null,
  focused: { contains(other: T): boolean } | null,
): boolean {
  return pressed !== null && focused !== null && focused.contains(pressed)
}

/**
 * Nach dem Entfernen des Eintrags an `index` aus einer Liste: welcher der `remaining` übrigen den Fokus bekommt – der
 * Nachfolger (jetzt an derselben Stelle), am Ende der Vorgänger; −1, wenn die Liste leer ist.
 */
export function focusAfterRemoval(index: number, remaining: number): number {
  if (remaining <= 0) return -1
  return Math.max(0, Math.min(index, remaining - 1))
}

/**
 * Hinweis neben der Sprechtaste, wenn sie eine Taste belegt, die sonst Knöpfe auslöst: Solange gesprochen werden kann,
 * gehört die Taste dem Funk – Knöpfe gehen dann mit der anderen Taste (oder der Maus).
 */
export function pttButtonNote(code: string): string | null {
  if (code === 'Space') return t('feedback.key.pttIsSpace')
  if (code === 'Enter' || code === 'NumpadEnter') return t('feedback.key.pttIsEnter')
  return null
}
