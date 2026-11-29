/**
 * Kompaktmodus für Lektionen: Leseseiten eingeklappt, Übungen und Szenarien bleiben.
 */
import type { LessonStep } from './index'
import type { PracticeStep } from '../progress/practice'

/**
 * Schritt im Lektionsspieler: Seite der Lektion oder eingeschobene Seite (Aufwärmen, Kurz-Check) – im Kompaktmodus mit
 * eingeklappten Leseseiten davor bzw. danach.
 */
export type PlayStep = (LessonStep | PracticeStep) & { theory?: string[]; after?: string[] }

/**
 * Leseseiten hängen an der nächsten Übung (die letzten an der letzten), Hangar-Karten entfallen.
 * Eingeschobene Seiten (Aufwärmen, Kurz-Check) bleiben, ohne Leseseiten davor – die gehören zur nächsten Übung. Auch
 * die letzten Leseseiten hängen nie an einer eingeschobenen Seite (z. B. „Merke“ hinter dem Kurz-Check „ohne
 * Nachschauen“), sondern an der letzten Übung davor.
 * Eine Lektion ohne Übungen bleibt, wie sie ist.
 */
export function compactSteps(steps: readonly (LessonStep | PracticeStep)[]): PlayStep[] {
  if (!steps.some((s) => s.kind === 'drill' || s.kind === 'scenario')) return [...steps]
  const out: PlayStep[] = []
  let pending: string[] = []
  for (const s of steps) {
    if (s.kind === 'read') pending.push(s.markdown)
    else if (s.kind === 'practice') out.push(s)
    else if (s.kind !== 'hangar') {
      out.push({ ...s, theory: pending })
      pending = []
    }
  }
  if (pending.length) {
    const last = out.findLastIndex((s) => s.kind !== 'practice')
    out[last] = { ...out[last], after: pending }
  }
  return out
}
