/**
 * Glossar-Seite (Server-Rendering, ohne Browser): Filterknöpfe statt halber Reiter, Begriffe als Überschriften,
 * Trefferzahl mit Ansage, englische Begriffe als Englisch ausgezeichnet.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { GlossaryPage } from './GlossaryPage'

const render = (url: string) =>
  renderToStaticMarkup(
    createElement(MemoryRouter, { initialEntries: [url] }, createElement(GlossaryPage)),
  )
const count = (html: string, text: string) => html.split(text).length - 1

describe('Glossar-Seite', () => {
  const html = render('/glossary?q=bogey')

  it('Bereiche sind Filterknöpfe mit aria-pressed, keine Reiter ohne Reiter-Verhalten', () => {
    expect(html).not.toContain('role="tablist"')
    expect(html).not.toContain('role="tab"')
    expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*>Alle<\/button>/)
    expect(html).toMatch(/<button[^>]*aria-pressed="false"[^>]*>Brevity<\/button>/)
  })

  it('jeder Eintrag hat eine Überschrift unter der Seitenüberschrift', () => {
    const cards = count(html, '<li id="')
    expect(cards).toBeGreaterThan(1)
    expect(count(html, '<h1')).toBe(1)
    expect(count(html, '<h2')).toBe(cards)
    expect(html).not.toContain('<h3')
  })

  it('die Trefferzahl steht sichtbar und in einer Live-Region', () => {
    expect(html).toMatch(/<p class="text-xs text-muted">\d+ Einträge für „bogey“<\/p>/)
    expect(html).toMatch(/<p class="sr-only" aria-live="polite">\d+ Einträge für „bogey“<\/p>/)
  })

  it('englische Begriffe tragen lang="en"', () => {
    expect(html).toMatch(/<h2 lang="en"[^>]*>BOGEY<\/h2>/)
  })

  it('auf dem Reiter Alphabet bleibt die Live-Region stehen (leer)', () => {
    expect(render('/glossary?tab=alphabet')).toContain('<p class="sr-only" aria-live="polite"></p>')
  })
})
