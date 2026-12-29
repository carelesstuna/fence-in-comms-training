/**
 * Fortschritt (Server-Rendering, ohne Browser): Der Kompaktmodus ist in die Einstellungen umgezogen – hier steht nur
 * ein Verweis. Abschnitte sind H2 unter der H1.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ProgressPage } from './ProgressPage'

const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(ProgressPage)))

describe('Fortschritt', () => {
  it('ohne Kompaktmodus-Schalter, aber mit Verweis auf die Einstellungen', () => {
    expect(html).not.toContain('Kompaktmodus für Lektionen')
    expect(html).toMatch(
      /<a[^>]*href="\/einstellungen\/anzeige"[^>]*>Kompaktmodus in den Einstellungen<\/a>/,
    )
  })

  it('Abschnitte sind H2', () => {
    for (const title of [
      'Stand',
      'Zum Nacharbeiten',
      'Abzeichen',
      'Einstufung &amp; Abkürzungen',
      'Neu anfangen',
    ])
      expect(html, title).toMatch(new RegExp(`<h2[^>]*>${title}</h2>`))
  })
})
