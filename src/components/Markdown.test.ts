/**
 * Das Zeichen ⚠ in Inhaltstexten trägt seine Erklärung selbst (beim Darüberfahren) – in Leseseiten und Hangar-Karten
 * (`Markdown`) wie in Erklärungen und Lagen (`InlineMarkdown`).
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { DEFAULT_PROFILE } from '../state/store'
import { makeRun, RunContext } from '../ui/run'
import { InlineMarkdown, Markdown } from './Markdown'
import { t } from '../core/i18n'

const title = `title="${t('drills.uncertain.title')}"`
const count = (html: string, text: string) => html.split(text).length - 1

const page = (text: string) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(
        RunContext.Provider,
        { value: makeRun(DEFAULT_PROFILE, 'warnzeichen') },
        createElement(Markdown, { text }),
      ),
    ),
  )

describe('⚠ mit Erklärung', () => {
  it('in Erklärungen: jedes Zeichen mit Titel, der Text drumherum bleibt', () => {
    const html = renderToStaticMarkup(
      createElement(InlineMarkdown, { text: 'Wortlaut als Praxis ⚠. Die Form ⚠ ist offen.' }),
    )
    expect(count(html, title)).toBe(2)
    expect(html).toContain('Wortlaut als Praxis ')
    expect(html).toContain(' ist offen.')
    expect(html).toContain('aria-label="nicht eindeutig belegt"')
  })

  it('in Leseseiten, auch in Tabellen und neben Begriffen', () => {
    const html = page('Text mit :term[QNH] ⚠\n\n| a | b |\n|---|---|\n| ⚠ Zelle | x |')
    expect(count(html, title)).toBe(2)
    // Der Begriff bekommt seinen Text unverändert
    expect(html).toContain('QNH')
  })

  it('ohne Zeichen bleibt alles, wie es war', () => {
    expect(
      renderToStaticMarkup(createElement(InlineMarkdown, { text: 'Nur **Text**.' })),
    ).not.toContain(title)
  })
})

describe('Bausteine in der Darstellung', () => {
  it('::call bekommt den Funkspruch über sein Attribut id', () => {
    const html = page('::call{id=m1-radio-check}')
    expect(html).toContain('Radio Check beim Tower')
    expect(html).not.toContain('undefined')
  })

  it('Hinweiskästen bekommen ihre Art, unbekannte Bausteine bleiben ein schlichter Block', () => {
    expect(page(':::warn\nVorsicht\n:::')).toContain('Vorsicht')
    expect(page('::gibtsnicht{x=1}')).toBe(page('::andersnicht{y=2}'))
  })
})
