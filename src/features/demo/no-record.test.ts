/**
 * Demo-Modus ohne Aufzeichnung: Alles, was Übungen, Szenarien und Lektionen am Fortschritt festhalten, läuft ins Leere –
 * im Store wie im Speicher. Danach zählt wieder alles.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { contentResult } from '../../content'
import { applyLessonResult } from '../../core/progress/progress'
import { applyReviews } from '../../core/progress/review'
import { applyMistakes } from '../../core/progress/mistakes'
import { browserStore, STORE_KEY } from '../../state/persisted'
import { useApp } from '../../state/store'
import { suspendRecording } from './no-record'

const index = contentResult.index!

/** Gespeicherter Stand im Store und im Browser-Speicher. */
function snapshot() {
  const s = useApp.getState()
  return {
    state: JSON.stringify({ onboarded: s.onboarded, profile: s.profile, progress: s.progress }),
    stored: browserStore().getItem(STORE_KEY),
    toasts: [...s.toasts],
  }
}

/** Was beim Üben passiert: Abzeichen-Zähler, Merk-Stufe, Hangar, Lektion samt XP, Wiederholungen und Nacharbeiten. */
function practice() {
  const s = useApp.getState()
  s.track({ kind: 'call', correct: true, clean: true })
  s.track({ kind: 'silence', correct: true })
  s.track({ kind: 'tune', correct: true })
  s.track({ kind: 'scenario', score: 1 })
  s.passMemoryLevel('m1-l6-memory-readback', 4)
  s.markHangarSeen('erster-sprechfunk')
  const now = new Date()
  const { progress } = applyLessonResult(index, useApp.getState().progress, 'm1-l1', 1, now)
  const reviewed = applyReviews(progress, [{ drillId: 'm1-l1-anatomy-intent', correct: true }], now)
  s.setProgress(
    applyMistakes(
      reviewed,
      { correct: [], wrong: [{ drillId: 'm1-l1-build-clear', lesson: 'm1-l1' }] },
      now,
    ),
  )
  s.refreshAchievements()
}

describe('Demo-Modus ohne Aufzeichnung', () => {
  afterEach(() => useApp.getState().resetAll())

  it('lässt Store und Speicher unverändert, solange die Aufzeichnung angehalten ist', () => {
    useApp.getState().setProfile({ callsignName: 'Demo' })
    const before = snapshot()
    expect(before.stored).not.toBeNull()
    const release = suspendRecording()
    practice()
    expect(snapshot()).toEqual(before)
    release()
    expect(snapshot()).toEqual(before)
  })

  it('zeichnet nach dem Freigeben wieder auf', () => {
    const before = snapshot()
    suspendRecording()()
    practice()
    const p = useApp.getState().progress
    expect(p.lessons['m1-l1']).toBeDefined()
    expect(p.xp).toBeGreaterThan(0)
    expect(p.hangarSeen).toContain('erster-sprechfunk')
    expect(p.memory?.['m1-l6-memory-readback']).toBe(4)
    expect(snapshot().stored).not.toBe(before.stored)
  })

  it('lässt Einstellungen zu (Tippen oder Sprechen ist kein Fortschritt)', () => {
    const release = suspendRecording()
    useApp.getState().setProfile({ compact: true })
    expect(useApp.getState().profile.compact).toBe(true)
    release()
  })

  it('gibt erst mit dem letzten Halter frei – wie beim doppelten Einbinden im StrictMode', () => {
    const first = suspendRecording()
    const second = suspendRecording()
    first()
    first() // doppelt freigeben schadet nicht
    const before = snapshot()
    practice()
    expect(snapshot()).toEqual(before)
    second()
    practice()
    expect(useApp.getState().progress.lessons['m1-l1']).toBeDefined()
  })
})
