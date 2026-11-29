/**
 * Ausbildungsweg und „Einstufung & Abkürzungen“ (Server-Rendering, ohne Browser): Hinweise an freigeschalteten und
 * übersprungenen Modulen, Text der Zusatzqualifikationen.
 */
import { createElement, type FunctionComponent } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_PROGRESS, unlockModule, type ProgressState } from '../../core/progress/progress'
import { OPENED_BY_UPDATE } from '../../ui/labels'
import { content } from '../../ui/run'
import { FastTrackSection } from './FastTrackSection'
import { PathPage } from './PathPage'

// Beim Server-Rendering liest zustand den Anfangszustand – der Fortschritt kommt deshalb über einen Ersatz für useApp
const view = vi.hoisted(() => ({ progress: null as ProgressState | null }))
vi.mock('../../state/store', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../state/store')>()
  type State = ReturnType<typeof real.useApp.getState>
  const useApp = (select: (s: State) => unknown) =>
    select({ ...real.useApp.getState(), ...(view.progress ? { progress: view.progress } : {}) })
  return { ...real, useApp: Object.assign(useApp, real.useApp) }
})

const render = (component: FunctionComponent, progress: ProgressState) => {
  view.progress = progress
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(component)))
}
const count = (html: string, text: string) => html.split(text).length - 1

afterEach(() => {
  view.progress = null
})

describe('Freischaltungen: selbst oder aus dem bisherigen Stand', () => {
  // So trägt es die Migration v6 ein (z. B. früher „Direkt zu Modul 4“)
  const byUpdate: ProgressState = {
    ...EMPTY_PROGRESS,
    unlocked: ['g4', 'e1'],
    openedByUpdate: ['g4', 'e1'],
  }

  it('von der Umstellung geöffnet: neutraler Hinweis, nicht „direkt freigeschaltet“', () => {
    const html = render(PathPage, byUpdate)
    expect(count(html, OPENED_BY_UPDATE)).toBe(2)
    expect(html).not.toContain('direkt freigeschaltet')
  })

  it('von der Umstellung geöffnet: ohne „Freischaltung zurücknehmen“', () => {
    const html = render(FastTrackSection, byUpdate)
    expect(html).toContain(OPENED_BY_UPDATE)
    expect(html).not.toContain('Freischaltung zurücknehmen')
    expect(html).not.toContain('direkt freigeschaltet')
  })

  it('selbst freigeschaltet: „direkt freigeschaltet“ samt Zurücknehmen', () => {
    const p = unlockModule(content, byUpdate, 'e3')
    const path = render(PathPage, p)
    expect(count(path, 'direkt freigeschaltet')).toBe(1)
    expect(count(path, OPENED_BY_UPDATE)).toBe(2)
    const fast = render(FastTrackSection, p)
    expect(count(fast, 'Freischaltung zurücknehmen')).toBe(1)
  })
})

describe('Übersprungene Module', () => {
  it('der Hinweis nennt nur die Wege, die das Modul hat – und dass Lektionen nur für Jets nicht zählen', () => {
    const html = render(PathPage, unlockModule(content, EMPTY_PROGRESS, 'g4'))
    const titles = [...html.matchAll(/title="(Ein späteres Modul[^"]*)"/g)].map((m) => m[1])
    // Modul 1–3 sind übersprungen
    expect(titles).toHaveLength(3)
    const [g1, g2, g3] = titles
    expect(g1).toContain(
      'alle Pflichtlektionen gespielt sind (die Lektionen nur für Jets zählen nicht mit)',
    )
    expect(g2).toContain(
      '(die Lektionen nur für Jets zählen nicht mit) oder die Einstufung oder die Modulprüfung bestanden ist.',
    )
    // G3 hat eine Prüfung, aber keine Einstufung
    expect(g3).toBe(
      'Ein späteres Modul ist schon erreicht. Dieses zählt erst als erledigt, wenn alle Pflichtlektionen gespielt sind oder die Modulprüfung bestanden ist.',
    )
  })
})

describe('Zusatzqualifikationen', () => {
  it('bringen XP und Abzeichen, sind aber keine Voraussetzung für Checkrides', () => {
    const html = render(PathPage, EMPTY_PROGRESS)
    expect(html).toContain(
      'Sie bringen XP und Abzeichen, sind aber keine Voraussetzung für Checkrides.',
    )
    expect(html).not.toContain('nicht für Ränge')
  })
})
