/**
 * Version der App in der Ref-Zeile und auf der Fehlerseite – gemeldete Würfelstände lassen sich nur mit demselben Stand
 * nachbauen. Die Ref-Zeile ist gut lesbar (nicht zusätzlich abgedunkelt).
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { APP_VERSION } from '../core/version'
import { errorDetails } from './error-details'
import { RefTag } from './RefTag'

describe('Ref-Zeile', () => {
  const html = renderToStaticMarkup(
    createElement(RefTag, { parts: ['m1-l1', '3/13', false, 'm1-drill'], seed: 'ABCD' }),
  )

  it('nennt Ort, Würfel-Schlüssel und Version', () => {
    expect(html).toContain(`Ref m1-l1 · 3/13 · m1-drill · #ABCD · v${APP_VERSION}</span>`)
    expect(html).toContain(
      `aria-label="Ref m1-l1 · 3/13 · m1-drill · #ABCD · v${APP_VERSION} – kopieren"`,
    )
  })

  it('ist nicht abgedunkelt und wächst mit der Schriftgröße', () => {
    expect(html).toContain('text-muted')
    expect(html).not.toMatch(/text-muted\/\d+|opacity-\d+/)
    expect(html).not.toMatch(/text-\[\d+px\]/)
  })
})

describe('Fehlerseite', () => {
  it('die technischen Details nennen die Version', () => {
    const details = errorDetails({
      error: new Error('kaputt'),
      route: '/lesson/m1-l1',
      seed: 'ABCD',
      at: '2026-12-06T10:00:00Z',
      userAgent: 'Test',
    })
    expect(details).toContain(`Version: ${APP_VERSION}`)
    expect(details.split('\n').slice(0, 3)).toEqual([
      'Fehler: Error: kaputt',
      `Version: ${APP_VERSION}`,
      'Route: /lesson/m1-l1',
    ])
    expect(details).toContain('Seed (letzter Durchlauf): ABCD')
  })

  it('ohne Seed und Komponenten fehlen die Zeilen', () => {
    const details = errorDetails({
      error: new Error('x'),
      route: '/',
      seed: null,
      at: 't',
      userAgent: 'Test',
    })
    expect(details).not.toContain('Seed')
    expect(details).not.toContain('Komponenten')
  })
})
