/**
 * Tastenkürzel zum Blättern (reine Entscheidung, ohne DOM): Enter oder → = „Weiter“, ← = „Zurück“.
 *
 * - Nie beim Tippen in einem Textfeld und nie mit Strg/Alt/Meta/Umschalt oder gehaltener Taste.
 * - Enter nur, wenn kein Bedienelement den Fokus hat – sonst löst Enter wie gewohnt dieses Element aus.
 * - Pfeiltasten nicht in Elementen, die sie selbst brauchen (Schieberegler, Optionsfelder, Auswahllisten …).
 * - Hat schon jemand die Taste verarbeitet (z. B. die Sprechtaste), passiert nichts.
 */
export type StepKey = 'next' | 'back'

/** Was gerade den Fokus hat: Textfeld, Element mit eigenen Pfeiltasten, anderes Bedienelement oder nichts davon. */
export type FocusKind = 'text' | 'arrows' | 'control' | 'other'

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

export function stepKeyAction(e: StepKeyEvent): StepKey | null {
  if (e.defaultPrevented || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return null
  if (e.focus === 'text') return null
  if (e.key === 'Enter') return e.focus === 'other' ? 'next' : null
  if (e.focus === 'arrows') return null
  if (e.key === 'ArrowRight') return 'next'
  if (e.key === 'ArrowLeft') return 'back'
  return null
}
