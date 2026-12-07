/**
 * Tests für die Bedienbarkeit der Karten (Chart, Übung chart-tap) per Tastatur und Bildschirmleser: Jedes antippbare
 * Ziel hat einen Namen, und jedes Element ist nur einmal per Tab erreichbar – weitere Ziele desselben Elements (FAF und
 * Fehlanflug in Draufsicht und Profil) bleiben für Maus und Finger.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { Chart } from '../components/Chart'
import { buildChart } from './charts/chart'
import { createRng } from './random/rng'
import { stripTags } from './test-html'

const index = contentResult.index!

/** Antippbare Ziele (role="button") mit ihren Attributen und ihrem Text. */
function targets(html: string) {
  return [...html.matchAll(/<g ([^>]*role="button"[^>]*)>(.*?)<\/g>/g)].map(([, attrs, inner]) => {
    const attr = (name: string) => new RegExp(`${name}="([^"]*)"`).exec(attrs)?.[1]
    return {
      id: attr('data-id'),
      tabIndex: attr('tabindex'),
      label: attr('aria-label'),
      hidden: attr('aria-hidden') === 'true',
      text: stripTags(inner).trim(),
    }
  })
}

describe('Karten: Tastatur und Bildschirmleser', () => {
  it('Anflug- und Platzkarte: jedes Ziel mit Namen, jedes Element nur einmal per Tab', () => {
    for (const a of index.airfields) {
      for (const kind of ['approach', 'airport'] as const) {
        const data = buildChart(kind, a, { rng: createRng(a.id) })
        const html = renderToStaticMarkup(createElement(Chart, { data, onTap: () => undefined }))
        const all = targets(html)
        const tag = `${a.id} ${kind}`
        expect(all.length, tag).toBeGreaterThan(3)
        const reachable = all.filter((t) => !t.hidden)
        for (const t of reachable) {
          expect(t.tabIndex, `${tag} ${t.id}`).toBe('0')
          expect(!!t.label || t.text !== '', `${tag} ${t.id}: ohne Namen`).toBe(true)
        }
        // Weitere Ziele desselben Elements: nicht per Tab, nicht im Bildschirmleser
        for (const t of all.filter((x) => x.hidden)) expect(t.tabIndex, `${tag} ${t.id}`).toBe('-1')
        const ids = reachable.map((t) => t.id)
        expect(new Set(ids).size, `${tag}: doppelt per Tab ${ids.join(' ')}`).toBe(ids.length)
        // Jedes Element bleibt per Tab erreichbar
        expect(new Set(ids), tag).toEqual(new Set(all.map((t) => t.id)))
        if (kind === 'approach') {
          expect(
            all.filter((t) => t.id === 'faf'),
            tag,
          ).toHaveLength(3)
          expect(
            all.filter((t) => t.id === 'missed'),
            tag,
          ).toHaveLength(2)
          expect(reachable.find((t) => t.id === 'iaf')?.label, tag).toMatch(
            /^Initial Approach Fix \(IAF\), [\d,]+ ft$/,
          )
        }
      }
    }
  })
})
