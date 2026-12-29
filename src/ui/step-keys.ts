/**
 * Blättern mit der Tastatur: Enter oder → löst den sichtbaren, freigegebenen Knopf mit `data-step-next` aus,
 * ← den mit `data-step-back` (Lektionen, Szenarien, Einstufung, Prüfung, Tagesübung, Einstieg). Gibt es mehrere,
 * gilt der erste im Dokument – im Szenario innerhalb einer Lektion also das Szenario.
 * Solange irgendwo `data-step-busy` steht (ein laufendes Szenario), blättert ← nicht zurück.
 * Zifferntasten 1–9 lösen die Antwort mit `data-choice-key="<Ziffer>"` aus (Auswahlaufgaben).
 * Auf einem per Tastatur angesteuerten Wahlknopf (aria-pressed, Antworten) wandern ← und → zum Nachbarn in der Gruppe.
 * Die Entscheidung, ob eine Taste gilt, treffen `stepKeyAction`, `groupMove` und `choiceKey` (src/core/keys.ts).
 */
import { useEffect, useRef, type RefObject } from 'react'
import {
  choiceKey,
  focusedByPress,
  groupMove,
  stepKeyAction,
  takesFocus,
  type FocusKind,
  type StepKeyEvent,
} from '../core/keys'
import { isTextField } from '../platform/usePushToTalk'

const OWN_ARROWS =
  '[role=slider],[role=radiogroup],[role=listbox],[role=menu],[role=tablist],[role=grid],[data-own-arrows]'
const CONTROLS =
  'button,a[href],summary,select,input,textarea,[role=button],[tabindex]:not([tabindex="-1"])'
/** Wahlknöpfe einer Gruppe: umschaltbare Knöpfe, Antworten einer Auswahlaufgabe. */
const CHOICE =
  '[aria-pressed],[role=checkbox],[role=radio],[role=switch],[role=option],[data-choice-key]'

/**
 * Wie das fokussierte Element den Fokus bekam: Steht der Fokus nach einem Klick auf einem Knopf, hat der Klick ihn schon
 * ausgelöst – Enter soll ihn dann nicht noch einmal auslösen, sondern blättern. Gilt bis zur nächsten Fokusänderung.
 */
let viaPointer = false
let pressed: Node | null = null
let pointerFocused: EventTarget | null = null

const usable = (b: HTMLElement) =>
  !(b as HTMLButtonElement).disabled &&
  b.offsetParent !== null &&
  getComputedStyle(b).visibility !== 'hidden'

function firstUsable(selector: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(selector)].find(usable)
}

/**
 * Die Gruppe eines Wahlknopfs: alle Wahlknöpfe im selben Elternelement (bzw. im nächsten `data-choice-group`) – leer,
 * wenn der Knopf allein steht (dann ist er ein gewöhnlicher Knopf).
 */
function groupOf(target: Element): HTMLElement[] {
  const own = target.closest<HTMLElement>(CHOICE)
  const box = own?.closest('[data-choice-group]') ?? own?.parentElement
  if (!own || !box) return []
  const items = [...box.querySelectorAll<HTMLElement>(CHOICE)].filter(usable)
  return items.length > 1 && items.includes(own) ? items : []
}

function focusKind(target: EventTarget | null): FocusKind {
  if (!(target instanceof Element)) return 'other'
  if (isTextField(target)) return 'text'
  if (target instanceof HTMLInputElement || target.closest(OWN_ARROWS)) return 'arrows'
  if (!target.closest(CONTROLS)) return 'other'
  if (target === pointerFocused) return 'other'
  return groupOf(target).length > 0 ? 'choice' : 'control'
}

/** Fokus zum Nachbarn in der Gruppe (am Ende geht es vorne weiter). */
function moveInGroup(target: Element, delta: 1 | -1): boolean {
  const items = groupOf(target)
  const k = items.indexOf(target.closest<HTMLElement>(CHOICE)!)
  if (k < 0) return false
  items[(k + delta + items.length) % items.length].focus()
  return true
}

export function useStepKeys(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const info: StepKeyEvent = {
        key: e.key,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
        repeat: e.repeat,
        defaultPrevented: e.defaultPrevented,
        focus: focusKind(e.target),
      }
      const digit = choiceKey(info)
      if (digit !== null) {
        const option = firstUsable(`[data-choice-key="${digit}"]`)
        if (!option) return
        e.preventDefault()
        option.click()
        return
      }
      const move = groupMove(info)
      if (move !== null) {
        if (e.target instanceof Element && moveInGroup(e.target, move)) e.preventDefault()
        return
      }
      const action = stepKeyAction(info)
      if (!action) return
      if (action === 'back' && document.querySelector('[data-step-busy]')) return
      const button = firstUsable(action === 'next' ? '[data-step-next]' : '[data-step-back]')
      if (!button) return
      e.preventDefault()
      button.click()
    }
    // Vor allen anderen: merken, ob die nächste Fokusänderung von Maus/Finger oder von der Tastatur kommt
    const onPointer = (e: PointerEvent) => {
      viaPointer = true
      pressed = e.target instanceof Node ? e.target : null
    }
    const onAnyKey = () => {
      viaPointer = false
    }
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target instanceof Node ? e.target : null
      pointerFocused = viaPointer && focusedByPress(pressed, target) ? target : null
    }
    window.addEventListener('pointerdown', onPointer, true)
    window.addEventListener('keydown', onAnyKey, true)
    window.addEventListener('focusin', onFocusIn, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer, true)
      window.removeEventListener('keydown', onAnyKey, true)
      window.removeEventListener('focusin', onFocusIn, true)
      window.removeEventListener('keydown', onKey)
    }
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
 * Seite, und nicht aus einem Textfeld, in dem noch getippt werden kann (Regel: `takesFocus`).
 */
export function useFocusWhenReady(button: RefObject<HTMLElement | null>, ready: boolean): void {
  const was = useRef(ready)
  useEffect(() => {
    const before = was.current
    was.current = ready
    if (!ready || before) return
    const active = document.activeElement
    // Ein eben abgeschicktes (gesperrtes) Textfeld gibt den Fokus ab – sonst fiele er ins Leere
    const locked =
      active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement
        ? active.disabled || active.readOnly
        : active instanceof HTMLSelectElement && active.disabled
    const state = {
      none: !active || active === document.body,
      inMain: !!active?.closest('main'),
      text: isTextField(active),
      locked,
    }
    if (!takesFocus(state)) return
    button.current?.focus({ preventScroll: true })
  }, [ready, button])
}
