/**
 * Einstellungen (Server-Rendering, ohne Browser): Reiter „Anzeige“ mit Schriftgröße, Animationen und Kompaktmodus,
 * Version der App, Überschriften ohne Sprung, Regler mit gesprochenem Wert.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { FONT_SCALES } from '../../core/display'
import { SETTINGS_TABS } from '../../core/content/index'
import { APP_VERSION } from '../../core/version'
import { SettingsPage } from './SettingsPage'
import { tempoText, volumeText } from './audio-labels'

const render = (url: string) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: [url] },
      createElement(
        Routes,
        null,
        createElement(Route, { path: '/einstellungen', element: createElement(SettingsPage) }),
        createElement(Route, { path: '/einstellungen/:tab', element: createElement(SettingsPage) }),
      ),
    ),
  )

/** Überschriftenebenen in Reihenfolge – nach unten darf keine Ebene übersprungen werden. */
const levels = (html: string) => [...html.matchAll(/<h([1-6])/g)].map((m) => Number(m[1]))
const jumps = (html: string) => levels(html).filter((l, i, all) => i > 0 && l > all[i - 1] + 1)

describe('Einstellungen', () => {
  it('Reiter „Anzeige“: Schriftgröße in allen Stufen, Animationen aus, Kompaktmodus', () => {
    const html = render('/einstellungen/anzeige')
    expect(html).toContain('Schriftgröße')
    expect(count(html, 'name="font-scale"')).toBe(FONT_SCALES.length)
    expect(html).toMatch(/<input type="radio"[^>]*name="font-scale" checked=""\/>Standard/)
    expect(html).toContain('Animationen ausschalten')
    expect(html).toContain('Kompaktmodus für Lektionen')
    expect(html).toMatch(/aria-current="page"[^>]*>Anzeige</)
  })

  it('Reiter „Anzeige“: Aufwärmen und Kurz-Check lassen sich abschalten, Standard an', () => {
    const html = render('/einstellungen/anzeige')
    expect(html).toMatch(
      /<input type="checkbox"[^>]*checked=""[^>]*\/><span><span class="font-semibold">Aufwärmen und Kurz-Check</,
    )
  })

  it('Flugzeuge: Funkgeräte und Hinweis stehen nicht nur im Hover-Text', () => {
    const html = render('/einstellungen')
    const chips = [...html.matchAll(/<button[^>]*title="([^"]*)"[^>]*>(.*?)<\/button>/g)]
    expect(chips.length).toBeGreaterThan(5)
    for (const [, title, inner] of chips)
      expect(inner, title).toContain(`<span class="sr-only">: ${title}</span>`)
  })

  it('nennt die Version der App unter jedem Reiter', () => {
    for (const tab of ['flugprofil', 'anzeige'])
      expect(render(`/einstellungen/${tab}`)).toContain(`Version ${APP_VERSION}`)
  })

  it('Überschriften springen nicht von H1 auf H3', () => {
    for (const url of ['/einstellungen', '/einstellungen/anzeige']) {
      const html = render(url)
      expect(levels(html)[0], url).toBe(1)
      expect(jumps(html), url).toEqual([])
    }
  })

  it('die Reiter der Seite sind genau die, auf die Inhalte verlinken dürfen', () => {
    const tabs = [...render('/einstellungen').matchAll(/href="\/einstellungen\/([a-z]+)"/g)].map(
      (m) => m[1],
    )
    expect(tabs).toEqual([...SETTINGS_TABS])
    // „Hören“ und „Sprechen“ brauchen die Sprachausgabe und lassen sich hier nicht rendern
    for (const tab of ['flugprofil', 'anzeige'])
      expect(render(`/einstellungen/${tab}`), tab).toMatch(
        new RegExp(`aria-current="page"[^>]*href="/einstellungen/${tab}"`),
      )
  })

  it('ohne Reiter in der Adresse ist „Flugprofil“ der aktuelle', () => {
    expect(render('/einstellungen')).toMatch(/aria-current="page"[^>]*>Flugprofil</)
  })
})

describe('Regler unter „Hören“', () => {
  it('tragen den Wert als Text (aria-valuetext)', () => {
    const html = render('/einstellungen/hoeren')
    expect(html).toMatch(/id="audio-volume"[^>]*aria-valuetext="80 %"/)
    expect(html).toMatch(/id="audio-tempo"[^>]*aria-valuetext="normal \(1,00\)"/)
    expect(jumps(html)).toEqual([])
  })

  it('sagen Prozent bzw. Tempo in Worten an', () => {
    expect(volumeText(0.8)).toBe('80 %')
    expect(volumeText(0.05)).toBe('5 %')
    expect(tempoText(1)).toBe('normal (1,00)')
    expect(tempoText(0.85)).toBe('langsamer (0,85)')
    expect(tempoText(1.15)).toBe('schneller (1,15)')
  })
})

const count = (html: string, text: string) => html.split(text).length - 1
