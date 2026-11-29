import { describe, expect, it } from 'vitest'
import { stepKeyAction, type StepKeyEvent } from './keys'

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
    for (const key of ['Enter', 'ArrowRight', 'ArrowLeft']) expect(stepKeyAction(ev(key, { focus: 'text' }))).toBeNull()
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
})
