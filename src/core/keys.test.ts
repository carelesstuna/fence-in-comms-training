import { describe, expect, it } from 'vitest'
import {
  choiceKey,
  choiceKeyRange,
  focusAfterRemoval,
  focusedByPress,
  groupMove,
  pttButtonNote,
  stepKeyAction,
  takesFocus,
  type StepKeyEvent,
} from './keys'

const ev = (key: string, over: Partial<StepKeyEvent> = {}): StepKeyEvent => ({
  key,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  shiftKey: false,
  repeat: false,
  defaultPrevented: false,
  focus: 'other',
  ...over,
})

describe('Tastenkürzel zum Blättern', () => {
  it('Enter und → gehen weiter, ← zurück', () => {
    expect(stepKeyAction(ev('Enter'))).toBe('next')
    expect(stepKeyAction(ev('ArrowRight'))).toBe('next')
    expect(stepKeyAction(ev('ArrowLeft'))).toBe('back')
    expect(stepKeyAction(ev('ArrowDown'))).toBeNull()
    expect(stepKeyAction(ev(' '))).toBeNull()
  })

  it('nie beim Tippen in einem Textfeld', () => {
    for (const key of ['Enter', 'ArrowRight', 'ArrowLeft'])
      expect(stepKeyAction(ev(key, { focus: 'text' }))).toBeNull()
  })

  it('Enter auf einem Bedienelement löst nur dieses aus, Pfeiltasten blättern trotzdem', () => {
    expect(stepKeyAction(ev('Enter', { focus: 'control' }))).toBeNull()
    expect(stepKeyAction(ev('ArrowRight', { focus: 'control' }))).toBe('next')
  })

  it('Elemente mit eigenen Pfeiltasten behalten sie', () => {
    expect(stepKeyAction(ev('ArrowRight', { focus: 'arrows' }))).toBeNull()
    expect(stepKeyAction(ev('ArrowLeft', { focus: 'arrows' }))).toBeNull()
    expect(stepKeyAction(ev('Enter', { focus: 'arrows' }))).toBeNull()
  })

  it('nicht mit Zusatztasten, gehaltener Taste oder schon verarbeiteter Taste', () => {
    expect(stepKeyAction(ev('Enter', { ctrlKey: true }))).toBeNull()
    expect(stepKeyAction(ev('ArrowLeft', { altKey: true }))).toBeNull()
    expect(stepKeyAction(ev('ArrowRight', { shiftKey: true }))).toBeNull()
    expect(stepKeyAction(ev('Enter', { metaKey: true }))).toBeNull()
    expect(stepKeyAction(ev('ArrowRight', { repeat: true }))).toBeNull()
    expect(stepKeyAction(ev('Enter', { defaultPrevented: true }))).toBeNull()
  })

  it('Wahlknöpfe einer Gruppe (per Tastatur angesteuert): ← und → blättern nicht, sondern wandern in der Gruppe', () => {
    expect(stepKeyAction(ev('ArrowRight', { focus: 'choice' }))).toBeNull()
    expect(stepKeyAction(ev('ArrowLeft', { focus: 'choice' }))).toBeNull()
    expect(stepKeyAction(ev('Enter', { focus: 'choice' }))).toBeNull()
    expect(groupMove(ev('ArrowRight', { focus: 'choice' }))).toBe(1)
    expect(groupMove(ev('ArrowLeft', { focus: 'choice' }))).toBe(-1)
    // ↑ und ↓ scrollen weiter, außerhalb einer Gruppe wandert nichts
    expect(groupMove(ev('ArrowDown', { focus: 'choice' }))).toBeNull()
    expect(groupMove(ev('ArrowRight', { focus: 'control' }))).toBeNull()
    expect(groupMove(ev('ArrowRight', { focus: 'other' }))).toBeNull()
    expect(groupMove(ev('ArrowRight', { focus: 'choice', shiftKey: true }))).toBeNull()
  })

  it('per Klick fokussierter Knopf zählt als „nichts fokussiert“: Enter blättert, statt ihn erneut auszulösen', () => {
    // Die Unterscheidung trifft step-keys.ts (focusKind): Klick-Fokus → 'other'
    expect(stepKeyAction(ev('Enter', { focus: 'other' }))).toBe('next')
    expect(stepKeyAction(ev('ArrowRight', { focus: 'other' }))).toBe('next')
  })
})

describe('Zifferntasten bei Auswahlaufgaben', () => {
  it('1–9 wählen die Antwort mit dieser Nummer', () => {
    expect(choiceKey(ev('1'))).toBe(1)
    expect(choiceKey(ev('4'))).toBe(4)
    expect(choiceKey(ev('9'))).toBe(9)
    expect(choiceKey(ev('0'))).toBeNull()
    expect(choiceKey(ev('a'))).toBeNull()
    expect(choiceKey(ev('Enter'))).toBeNull()
  })

  it('auch mit Fokus auf einem Knopf, aber nie beim Tippen, mit Strg/Alt/Meta oder gehaltener Taste', () => {
    expect(choiceKey(ev('2', { focus: 'control' }))).toBe(2)
    expect(choiceKey(ev('2', { focus: 'choice' }))).toBe(2)
    expect(choiceKey(ev('2', { focus: 'text' }))).toBeNull()
    expect(choiceKey(ev('2', { ctrlKey: true }))).toBeNull()
    expect(choiceKey(ev('2', { altKey: true }))).toBeNull()
    expect(choiceKey(ev('2', { metaKey: true }))).toBeNull()
    expect(choiceKey(ev('2', { repeat: true }))).toBeNull()
    expect(choiceKey(ev('2', { defaultPrevented: true }))).toBeNull()
    // Ziffern auf der Umschaltebene (z. B. französische Tastatur)
    expect(choiceKey(ev('2', { shiftKey: true }))).toBe(2)
  })

  it('Tastenhinweis nach Anzahl der Antworten', () => {
    expect(choiceKeyRange(4)).toBe('1–4')
    expect(choiceKeyRange(3)).toBe('1–3')
    expect(choiceKeyRange(12)).toBe('1–9')
    expect(choiceKeyRange(1)).toBe('1')
    expect(choiceKeyRange(0)).toBeNull()
  })
})

describe('Fokus', () => {
  const at = (over: Partial<Parameters<typeof takesFocus>[0]>) =>
    takesFocus({ none: false, inMain: true, text: false, locked: false, ...over })

  it('„Weiter“ übernimmt den Fokus aus dem Hauptbereich oder von nirgends', () => {
    expect(at({})).toBe(true)
    expect(at({ none: true, inMain: false })).toBe(true)
    // Kopfzeile, Navigation: bleibt
    expect(at({ inMain: false })).toBe(false)
  })

  it('nicht aus einem Textfeld, in dem noch getippt werden kann – wohl aber aus einem eben abgeschickten', () => {
    expect(at({ text: true })).toBe(false)
    expect(at({ text: true, locked: true })).toBe(true)
  })

  it('nach dem Entfernen eines Bausteins: Nachfolger, am Ende der Vorgänger, sonst niemand', () => {
    expect(focusAfterRemoval(0, 3)).toBe(0)
    expect(focusAfterRemoval(2, 3)).toBe(2)
    expect(focusAfterRemoval(3, 3)).toBe(2)
    expect(focusAfterRemoval(0, 0)).toBe(-1)
  })

  it('Fokus durch Klick nur auf dem angeklickten Element (oder um das Angeklickte herum), nicht dort, wo ein Skript ihn danach hinsetzt', () => {
    const el = (name: string, kids: string[] = []) => ({
      name,
      contains: (o: string) => o === name || kids.includes(o),
    })
    expect(focusedByPress('chip', el('chip'))).toBe(true)
    // Klick auf den Text im Knopf
    expect(focusedByPress('span', el('button', ['span']))).toBe(true)
    // Klick auf die Karte, Fokus danach auf „Prüfen“
    expect(focusedByPress('map', el('pruefen'))).toBe(false)
    expect(focusedByPress(null, el('pruefen'))).toBe(false)
    expect(focusedByPress('map', null)).toBe(false)
  })

  it('Hinweis zur Sprechtaste, wenn sie eine Knopf-Taste belegt', () => {
    expect(pttButtonNote('Space')).toContain('Enter')
    expect(pttButtonNote('Enter')).toContain('Leertaste')
    expect(pttButtonNote('ControlRight')).toBeNull()
  })
})
