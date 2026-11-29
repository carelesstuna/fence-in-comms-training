/**
 * Blättern mit der Tastatur: Enter oder → löst den sichtbaren, freigegebenen Knopf mit `data-step-next` aus,
 * ← den mit `data-step-back` (Lektionen, Szenarien, Einstufung, Prüfung, Tagesübung, Einstieg). Gibt es mehrere,
 * gilt der erste im Dokument – im Szenario innerhalb einer Lektion also das Szenario.
 * Solange irgendwo `data-step-busy` steht (ein laufendes Szenario), blättert ← nicht zurück.
 * Die Entscheidung, ob eine Taste gilt, trifft `stepKeyAction` (src/core/keys.ts).
 */
import { useEffect, useRef, type RefObject } from 'react'
import { stepKeyAction, type FocusKind } from '../core/keys'
import { isTextField } from '../platform/usePushToTalk'

const OWN_ARROWS = '[role=slider],[role=radiogroup],[role=listbox],[role=menu],[role=tablist],[role=grid],[data-own-arrows]'
const CONTROLS = 'button,a[href],summary,select,input,textarea,[role=button],[tabindex]:not([tabindex="-1"])'

function focusKind(target: EventTarget | null): FocusKind {
  if (!(target instanceof Element)) return 'other'
  if (isTextField(target)) return 'text'
  if (target instanceof HTMLInputElement || target.closest(OWN_ARROWS)) return 'arrows'
  if (target.closest(CONTROLS)) return 'control'
  return 'other'
}

function firstUsable(selector: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(selector)].find(
    (b) => !(b as HTMLButtonElement).disabled && b.offsetParent !== null && getComputedStyle(b).visibility !== 'hidden',
  )
}

export function useStepKeys(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = stepKeyAction({
        key: e.key,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
        repeat: e.repeat,
        defaultPrevented: e.defaultPrevented,
        focus: focusKind(e.target),
      })
      if (!action) return
      if (action === 'back' && document.querySelector('[data-step-busy]')) return
      const button = firstUsable(action === 'next' ? '[data-step-next]' : '[data-step-back]')
      if (!button) return
      e.preventDefault()
      button.click()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/**
 * Nach einem Seitenwechsel den Fokus an den Anfang der neuen Seite setzen (auf ein Element mit tabIndex -1), damit
 * Tab beim ersten Feld weitermacht. Steht der Cursor schon in einem Textfeld (z. B. automatisch fokussiert), bleibt er dort.
 */
export function focusStepStart(el: HTMLElement | null): void {
  if (!el || isTextField(document.activeElement)) return
  el.focus({ preventScroll: true })
}

/**
 * Wird „Weiter“ frei (Übung beantwortet), wandert der Fokus auf den Knopf – dann führt Enter direkt weiter, statt die
 * gerade gewählte Antwort noch einmal auszulösen. Nur beim Wechsel von gesperrt zu frei, nicht beim Öffnen einer
 * Seite, und nicht aus einem Textfeld heraus.
 */
export function useFocusWhenReady(button: RefObject<HTMLElement | null>, ready: boolean): void {
  const was = useRef(ready)
  useEffect(() => {
    const before = was.current
    was.current = ready
    if (!ready || before) return
    const active = document.activeElement
    if (isTextField(active)) return
    if (active && active !== document.body && !active.closest('main')) return
    button.current?.focus({ preventScroll: true })
  }, [ready, button])
}
