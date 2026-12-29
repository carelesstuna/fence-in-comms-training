/**
 * Darstellung: Stufen der Schriftgröße, Wert für die Wurzel und Zoom in der Desktop-App.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_FONT_SCALE,
  FONT_SCALES,
  formatScale,
  normalizeFontScale,
  rootFontSize,
} from './display'
import { DEFAULT_PROFILE } from '../state/store'

describe('Schriftgröße', () => {
  it('beginnt bei Standard, die Stufen steigen', () => {
    expect(DEFAULT_PROFILE.fontScale).toBe(DEFAULT_FONT_SCALE)
    expect(FONT_SCALES[0].value).toBe(1)
    const values = FONT_SCALES.map((s) => s.value)
    expect([...values].sort((a, b) => a - b)).toEqual(values)
    expect(Math.max(...values)).toBeGreaterThanOrEqual(1.5)
  })

  it('rundet gespeicherte Werte auf die nächste Stufe, Unsinn wird Standard', () => {
    expect(normalizeFontScale(1.25)).toBe(1.25)
    expect(normalizeFontScale(1.2)).toBe(1.25)
    expect(normalizeFontScale(7)).toBe(1.5)
    expect(normalizeFontScale(0.5)).toBe(1)
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, '1.25', null, undefined])
      expect(normalizeFontScale(bad)).toBe(1)
  })

  it('setzt die Wurzel in Prozent der Browsergröße, bei Standard gar nicht', () => {
    expect(rootFontSize(1)).toBe('')
    expect(rootFontSize(1.125)).toBe('112.5%')
    expect(rootFontSize(1.5)).toBe('150%')
    expect(rootFontSize('kaputt')).toBe('')
  })

  it('zeigt die Stufe deutsch an', () => {
    expect(formatScale(1.125)).toBe('112,5 %')
    expect(formatScale(1)).toBe('100 %')
  })

  it('Animationen sind standardmäßig an', () => {
    expect(DEFAULT_PROFILE.reduceMotion).toBe(false)
  })
})

describe('Desktop-App', () => {
  it('erlaubt Zoom mit Strg +/−/0 und Mausrad im Hauptfenster', () => {
    const conf = JSON.parse(
      readFileSync(new URL('../../src-tauri/tauri.conf.json', import.meta.url), 'utf8'),
    ) as {
      app: { windows: { label: string; zoomHotkeysEnabled?: boolean }[] }
    }
    const main = conf.app.windows.find((w) => w.label === 'main')
    expect(main?.zoomHotkeysEnabled).toBe(true)
  })
})
