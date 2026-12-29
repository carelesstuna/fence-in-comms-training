/**
 * Seitenrahmen (Server-Rendering, ohne Browser): Die Kopfzeile bricht in schmalen Fenstern um, statt quer zu scrollen;
 * die Abzeichen-Meldung hat eine Live-Region, die schon vor der ersten Meldung steht.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { Layout } from './Layout'

const html = renderToStaticMarkup(
  createElement(
    MemoryRouter,
    null,
    createElement(Layout, null, createElement('p', null, 'Inhalt')),
  ),
)
const classOf = (tag: string, marker: string) =>
  new RegExp(`<${tag} class="([^"]*)"[^>]*${marker}`).exec(html)?.[1] ?? ''

describe('Kopfzeile', () => {
  it('Zeile und Navigation brechen um', () => {
    const row = /<header[^>]*><div class="([^"]*)"/.exec(html)?.[1] ?? ''
    expect(row.split(' ')).toContain('flex-wrap')
    expect(classOf('nav', 'aria-label="Hauptnavigation"').split(' ')).toContain('flex-wrap')
  })

  it('der Dienstgrad fällt in sehr schmalen Fenstern weg', () => {
    expect(html).toMatch(/<div class="ml-auto hidden min-\[30rem\]:block">/)
  })

  it('das Logo hat einen Namen, auch wenn der Schriftzug ausgeblendet ist', () => {
    expect(html).toMatch(/<a[^>]*aria-label="Fence In Comms Training – Ausbildungsweg"/)
  })
})

describe('Abzeichen-Meldung', () => {
  it('die Live-Region steht auch ohne Meldung', () => {
    expect(html).toMatch(
      /<div class="pointer-events-none fixed[^"]*" role="status" aria-live="polite"><\/div>/,
    )
  })
})
