/**
 * ⚠ in den reinen Texten eines Funkspruchs (Erklärung, Regieanweisung, Notiz an einem Teil) trägt seine Erklärung
 * selbst – wie in Markdown.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ResolvedExchange, ResolvedTransmission } from '../core/drills/types'
import { RadioPanel, SegmentDetail, TransmissionLine } from './CallAnatomy'
import { UncertainText } from './Uncertain'
import { t } from '../core/i18n'

const title = `title="${t('drills.uncertain.title')}"`
const count = (html: string, text: string) => html.split(text).length - 1

const line: ResolvedTransmission = {
  speaker: 'Tower',
  you: false,
  channel: 'radio',
  segments: [{ text: 'cleared to land', role: 'instruction', note: 'Wortlaut ⚠, Reihenfolge ⚠.' }],
  note: 'Lesbarkeit 3 ⚠',
}
const exchange: ResolvedExchange = {
  id: 'test',
  title: 'Landefreigabe',
  context: 'Kurz vor dem Endanflug (Form ⚠).',
  layer: 'core',
  transmissions: [line],
}

describe('⚠ in Funksprüchen', () => {
  it('reiner Text: jedes Zeichen mit Titel, der Text drumherum bleibt', () => {
    const html = renderToStaticMarkup(createElement(UncertainText, { text: 'A ⚠ B ⚠' }))
    expect(count(html, title)).toBe(2)
    expect(html).toContain('A ')
    expect(html).toContain(' B ')
    expect(renderToStaticMarkup(createElement(UncertainText, { text: 'Nur Text' }))).toBe(
      'Nur Text',
    )
  })

  it('Regieanweisung an der Übertragung', () => {
    const html = renderToStaticMarkup(createElement(TransmissionLine, { t: line }))
    expect(count(html, title)).toBe(1)
    expect(html).toContain('Lesbarkeit 3 ')
  })

  it('Notiz an einem Teil', () => {
    const html = renderToStaticMarkup(createElement(SegmentDetail, { seg: line.segments[0] }))
    expect(count(html, title)).toBe(2)
    expect(html).toContain(', Reihenfolge ')
  })

  it('Erklärung zum Funkspruch', () => {
    const html = renderToStaticMarkup(createElement(RadioPanel, { exchange, children: null }))
    expect(count(html, title)).toBe(1)
    expect(html).toContain('Kurz vor dem Endanflug (Form ')
  })
})
