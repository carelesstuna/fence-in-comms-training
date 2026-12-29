/**
 * Ausbildungsweg und „Einstufung & Abkürzungen“ (Server-Rendering, ohne Browser): Hinweise an freigeschalteten und
 * übersprungenen Modulen, Text der Zusatzqualifikationen.
 */
import { createElement, type FunctionComponent } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { t } from '../../core/i18n'
import {
  EMPTY_PROGRESS,
  requiredLessons,
  unlockModule,
  type ProgressState,
} from '../../core/progress/progress'
import { content } from '../../ui/run'
import { FastTrackSection } from './FastTrackSection'
import { PathPage } from './PathPage'
import { moduleHeadingId, skipConfirmLabel } from './skip'

const OPENED_BY_UPDATE = t('drills.path.openedByUpdate')

const DEEP_DIVE_LABEL = t('learn.path.deepDiveLabel')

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
/** Ohne die Trenner, die React beim Server-Rendering zwischen Textstücke setzt. */
const plain = (html: string) => html.replace(/<!-- -->/g, '')
const played = (p: ProgressState, ...ids: string[]): ProgressState => ({
  ...p,
  lessons: {
    ...p.lessons,
    ...Object.fromEntries(
      ids.map((id) => [id, { completedAt: '2026-12-06T18:00:00.000Z', bestScore: 1, attempts: 1 }]),
    ),
  },
})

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
    // G3 hat Einstufung und Prüfung, aber keine Lektionen nur für Jets
    expect(g3).toBe(
      'Ein späteres Modul ist schon erreicht. Dieses zählt erst als erledigt, wenn alle Pflichtlektionen gespielt sind oder die Einstufung oder die Modulprüfung bestanden ist.',
    )
  })

  it('ein begonnenes Modul heißt nie „übersprungen“ – auch nicht unter „Einstufung & Abkürzungen“', () => {
    const g1 = content.modules.get('g1')!
    const p = played(unlockModule(content, EMPTY_PROGRESS, 'g4'), g1.lessons[0])
    const titles = [...render(PathPage, p).matchAll(/title="(Ein späteres Modul[^"]*)"/g)]
    // Nur Modul 2 und 3
    expect(titles).toHaveLength(2)
    const fast = plain(render(FastTrackSection, p))
    expect(count(fast, 'übersprungen')).toBe(2)
    expect(fast).toContain(`1 von ${requiredLessons(content, g1).length} Lektionen gespielt`)
  })
})

describe('Ausbildungsweg: Aufbau und Wortwahl', () => {
  const levels = (html: string) => [...html.matchAll(/<h([1-6])/g)].map((m) => Number(m[1]))

  it('eine Überschrift erster Ebene, danach kein Sprung nach unten', () => {
    for (const p of [EMPTY_PROGRESS, unlockModule(content, EMPTY_PROGRESS, 'g4')]) {
      const all = levels(render(PathPage, p))
      expect(all[0]).toBe(1)
      expect(all.filter((l) => l === 1)).toHaveLength(1)
      expect(all.filter((l, i) => i > 0 && l > all[i - 1] + 1)).toEqual([])
    }
  })

  it('noch nicht offene Module sind „empfohlen nach …“, nicht „gesperrt“ – ohne Warnzeichen', () => {
    const html = plain(render(PathPage, EMPTY_PROGRESS))
    expect(html).not.toMatch(/gesperrt/i)
    expect(html).not.toContain('⚠')
    expect(html).toContain('empfohlen nach Modul 1')
    expect(html).toContain('Empfohlen nach Modul 1 – es öffnet sich von selbst')
    const fast = plain(render(FastTrackSection, EMPTY_PROGRESS))
    expect(fast).not.toMatch(/gesperrt/i)
    expect(fast).toContain('empfohlen nach Modul 1')
  })

  it('die nächste Lektion ist als aktueller Schritt markiert, die Dauer steht sichtbar daneben', () => {
    const html = render(PathPage, EMPTY_PROGRESS)
    const first = content.modules.get('g1')!.lessons[0]
    const steps = [
      ...html.matchAll(/<a [^>]*aria-current="step"[^>]*href="\/lesson\/([^"]+)"/g),
    ].map((m) => m[1])
    expect(steps).toContain(first)
    // Nicht nur im Hover-Text: ein eigenes Textstück „~N min“
    const minutes = content.lessons.get(first)!.minutes
    expect(plain(html)).toMatch(new RegExp(`>~${minutes} min<`))
  })
})

describe('Empfohlener Weg „Mein erster Serverabend“', () => {
  const path = content.curriculum.paths.find((x) => x.id === 'erster-serverabend')!
  const title = (id: string) => content.lessons.get(id)!.title

  it('steht für Einsteiger über den Modulen: Stand, Dauer und der erste Schritt', () => {
    const html = plain(render(PathPage, EMPTY_PROGRESS))
    expect(html).toContain('Mein erster Serverabend')
    expect(html).toContain(`0 von ${path.lessons.length} gespielt`)
    expect(html).toContain(`Starten mit „${title(path.lessons[0])}“`)
    expect(html.indexOf('Mein erster Serverabend')).toBeLessThan(html.indexOf('>Grundausbildung<'))
    // Lektionen aus späteren Modulen sind verlinkt – eine Empfehlung sperrt nichts
    for (const id of path.lessons) expect(html).toContain(`href="/lesson/${id}"`)
  })

  it('zählt gespielte Lektionen und führt zur nächsten', () => {
    const html = plain(render(PathPage, played(EMPTY_PROGRESS, path.lessons[0])))
    expect(html).toContain(`1 von ${path.lessons.length} gespielt`)
    expect(html).toContain(`Weiter mit „${title(path.lessons[1])}“`)
  })

  it('verschwindet, wenn alle Lektionen gespielt sind', () => {
    const html = render(PathPage, played(EMPTY_PROGRESS, ...path.lessons))
    expect(html).not.toContain('Mein erster Serverabend')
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

describe('Lektionen zur Vertiefung', () => {
  // Modul 1 fertig, in Modul 2 bis zur ATIS-Lektion (m3-l1) gespielt; leeres Flugzeugprofil zählt wie „mit Jet“
  const played = { completedAt: '', bestScore: 1, attempts: 1 }
  const g2 = content.modules.get('g2')!.lessons
  const ids = [...content.modules.get('g1')!.lessons, ...g2.slice(0, g2.indexOf('m3-l1') + 1)]
  const p: ProgressState = {
    ...EMPTY_PROGRESS,
    lessons: Object.fromEntries(ids.map((id) => [id, played])),
  }
  const title = (id: string) => content.lessons.get(id)!.title

  it('heißen „Vertiefung“ statt „Pflicht für dein Flugzeug“', () => {
    const html = render(PathPage, p)
    expect(count(html, `>${DEEP_DIVE_LABEL}</span>`)).toBe(2)
    for (const id of ['m3-l2', 'm3-l4']) {
      const row = html.slice(
        html.indexOf(title(id)),
        html.indexOf('</li>', html.indexOf(title(id))),
      )
      expect(row).toContain(DEEP_DIVE_LABEL)
      expect(row).not.toContain('Pflicht für dein Flugzeug')
    }
  })

  it('der Ausbildungsweg empfiehlt die nächste Lektion auf dem Weg, nicht die Vertiefung', () => {
    const html = render(PathPage, p)
    expect(html).toContain(`Weiter: ${title('m1-l5')}`)
    expect(html).not.toContain(`Weiter: ${title('m3-l2')}`)
  })
})

describe('„Direkt zu Modul …“', () => {
  it('die Bestätigung sagt „öffnen“, die Überschrift des Moduls nimmt danach den Fokus', () => {
    expect(skipConfirmLabel('4')).toBe('Ja, Modul 4 öffnen')
    const html = render(PathPage, EMPTY_PROGRESS)
    for (const id of ['g1', 'g4', 'e2'])
      expect(html).toMatch(new RegExp(`id="${moduleHeadingId(id)}" tabindex="-1"`))
  })
})
