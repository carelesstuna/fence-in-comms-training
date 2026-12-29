/**
 * Tests für den Ablauf des Demo-Modus: Jede Übungsart kommt vor, alle Verweise auf Inhalte stimmen, jede Seite lässt
 * sich würfeln und zeichnen.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { contentResult } from '../../content'
import type { Drill } from '../../core/content/schema'
import { t } from '../../core/i18n'
import { SKETCHES } from '../../core/content/schema'
import { SAMPLE_DOCS } from '../../core/docs/kinds'
import { resolveDrill, resolveScenario } from '../../core/drills/resolve'
import type { ResolvedDrill } from '../../core/drills/types'
import { buildGlossary, lookupTerm } from '../../core/glossary/glossary'
import { DEFAULT_PROFILE } from '../../state/store'
import { makeRun } from '../../ui/run'
import { DemoPage } from './DemoPage'
import { suspendRecording } from './no-record'
import { DEMO_STEPS, demoIndex, lessonPage } from './steps'

const index = contentResult.index!

/** Alle Übungsarten der Inhalte bzw. der Anzeige – fehlt eine neue Art hier, meldet TypeScript das. */
const CONTENT_TYPES: Record<Drill['type'], true> = {
  choice: true,
  match: true,
  build: true,
  anatomy: true,
  input: true,
  generated: true,
  memory: true,
  cloze: true,
  call: true,
  plot: true,
  'chart-tap': true,
  'pattern-tap': true,
  sequence: true,
  form: true,
  nineline: true,
}
const VIEW_KINDS: Record<ResolvedDrill['kind'], true> = {
  choice: true,
  match: true,
  build: true,
  anatomy: true,
  input: true,
  cloze: true,
  memory: true,
  sequence: true,
  form: true,
  call: true,
  plot: true,
  'chart-tap': true,
  'pattern-tap': true,
  nineline: true,
}

/** Übungen der Demo (einzeln und als Serie). */
const drillIds = DEMO_STEPS.flatMap((s) =>
  s.body.kind === 'drill' || s.body.kind === 'series' ? [s.body.drill] : [],
)
const drills = drillIds.map((id) => index.drills.get(id))
/** Markdown der Demo: Bausteine, Texte aus dem Katalog und die Erklärtexte (die dürfen Glossar-Begriffe enthalten). */
const markdown = DEMO_STEPS.flatMap((s) => [
  t(s.aboutKey),
  ...(s.body.kind === 'markdown' ? [s.body.markdown] : []),
  ...(s.body.kind === 'text' ? [t(s.body.textKey)] : []),
]).join('\n\n')
const directives = (name: string) =>
  [...markdown.matchAll(new RegExp(`::${name}\\{([^}]*)\\}`, 'g'))].map((m) => m[1])
const attr = (attrs: string, key: string) => new RegExp(`(?:^|\\s)${key}=(\\S+)`).exec(attrs)?.[1]

describe('Demo-Modus: Ablauf', () => {
  it('beginnt mit der Übersicht, endet mit dem Abschluss und hat eindeutige IDs mit Erklärung', () => {
    expect(DEMO_STEPS[0].body.kind).toBe('intro')
    expect(DEMO_STEPS.at(-1)?.body.kind).toBe('outro')
    expect(new Set(DEMO_STEPS.map((s) => s.id)).size).toBe(DEMO_STEPS.length)
    for (const s of DEMO_STEPS) {
      expect(t(s.titleKey).trim(), s.id).not.toBe('')
      expect(t(s.aboutKey).trim(), s.id).not.toBe('')
      // Die ID steht in der Adresse
      expect(s.id, s.id).toMatch(/^[a-z0-9-]+$/)
    }
    expect(demoIndex(undefined)).toBe(0)
    expect(demoIndex('gibt-es-nicht')).toBe(0)
    expect(demoIndex('szenario')).toBe(DEMO_STEPS.findIndex((s) => s.id === 'szenario'))
  })

  it('zeigt jede Übungsart der Inhalte und der Anzeige mindestens einmal', () => {
    drills.forEach((d, i) => expect(d, drillIds[i]).toBeDefined())
    const types = new Set(drills.map((d) => d!.type))
    expect([...types].sort()).toEqual(Object.keys(CONTENT_TYPES).sort())
    const run = makeRun(DEFAULT_PROFILE, 'demo-test')
    const kinds = new Set(drills.map((d, i) => resolveDrill(d!, run.envFor(i)).kind))
    expect([...kinds].sort()).toEqual(Object.keys(VIEW_KINDS).sort())
  })

  it('zeigt die Spielarten: Hörprobe, Schweigen, Platzrunde nach Gehör, Serie, Szenario', () => {
    const has = (pred: (d: Drill) => boolean) => drills.some((d) => !!d && pred(d))
    expect(
      has((d) => d.type === 'choice' && !!d.call),
      'Auswahl mit Hörprobe',
    ).toBe(true)
    expect(
      has((d) => d.type === 'call' && d.expect === 'silence'),
      'Schweigen',
    ).toBe(true)
    expect(
      has((d) => d.type === 'call' && d.expect === 'call'),
      'selbst funken',
    ).toBe(true)
    expect(
      has((d) => d.type === 'pattern-tap' && !!d.hear),
      'Platzrunde nach Gehör',
    ).toBe(true)
    expect(
      has((d) => d.type === 'pattern-tap' && !d.hear),
      'Platzrunde antippen',
    ).toBe(true)
    expect(DEMO_STEPS.some((s) => s.body.kind === 'series')).toBe(true)
    expect(DEMO_STEPS.some((s) => s.body.kind === 'scenario')).toBe(true)
  })

  it('zeigt jeden Baustein des Lernmaterials', () => {
    const kinds = new Set(DEMO_STEPS.map((s) => s.body.kind))
    for (const k of ['lesson-page', 'hangar', 'topic'] as const) expect(kinds.has(k), k).toBe(true)
    for (const name of ['call', 'pattern', 'chart', 'sketch', 'muster'])
      expect(directives(name).length, name).toBeGreaterThan(0)
    expect(markdown, 'Glossar-Begriffe').toMatch(/:term\[/)
    // Hinweiskästen stecken in einer echten Lektionsseite
    const pages = DEMO_STEPS.flatMap((s) =>
      s.body.kind === 'lesson-page' ? [lessonPage(index, s.body.lesson, s.body.heading) ?? ''] : [],
    )
    for (const box of ['example', 'sim', 'layer'])
      expect(
        pages.some((p) => p.includes(`:::${box}`)),
        box,
      ).toBe(true)
  })

  it('verweist nur auf vorhandene Inhalte', () => {
    for (const s of DEMO_STEPS) {
      const b = s.body
      if (b.kind === 'lesson-page')
        expect(lessonPage(index, b.lesson, b.heading), `${b.lesson}: ## ${b.heading}`).toBeDefined()
      if (b.kind === 'hangar') expect(index.hangar.has(b.card), b.card).toBe(true)
      if (b.kind === 'topic') expect(index.topics.has(b.topic), b.topic).toBe(true)
      if (b.kind === 'scenario') expect(index.scenarios.has(b.scenario), b.scenario).toBe(true)
    }
    for (const a of directives('call'))
      expect(index.exchanges.has(attr(a, 'id') ?? ''), a).toBe(true)
    for (const a of directives('muster'))
      expect(SAMPLE_DOCS as readonly string[], a).toContain(attr(a, 'doc'))
    for (const a of directives('sketch'))
      expect(SKETCHES as readonly string[], a).toContain(attr(a, 'kind'))
    const glossary = buildGlossary(index.brevity, index.prowords, index.basics)
    for (const m of markdown.matchAll(/:term\[([^\]]+)\]/g))
      expect(lookupTerm(glossary, m[1]), m[1]).toBeDefined()
  })

  it('würfelt Übungen, Serien und Szenario mit vielen Seeds ohne Fehler', () => {
    for (let k = 0; k < 20; k++) {
      const run = makeRun(DEFAULT_PROFILE, `demo-${k}`)
      for (const s of DEMO_STEPS) {
        const b = s.body
        if (b.kind === 'drill') resolveDrill(index.drills.get(b.drill)!, run.envFor(s.id))
        if (b.kind === 'series')
          for (let r = 0; r < b.spec.max; r++)
            resolveDrill(index.drills.get(b.drill)!, run.envFor(`${s.id}/${r}`))
        if (b.kind === 'scenario')
          resolveScenario(index.scenarios.get(b.scenario)!, run.envFor(s.id))
      }
    }
  })
})

describe('Demo-Modus: Seiten zeichnen', () => {
  // Ohne angehaltene Aufzeichnung zeigt die Seite nichts (der Effekt dafür läuft beim Zeichnen auf dem Server nicht)
  let release: () => void
  beforeAll(() => {
    release = suspendRecording()
  })
  afterAll(() => release())

  const render = (path: string) =>
    renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: [path] },
        createElement(
          Routes,
          null,
          createElement(Route, { path: '/demo/:step?', element: createElement(DemoPage) }),
        ),
      ),
    )

  it.each(DEMO_STEPS.map((s) => [s.id]))('%s', (id) => {
    const step = DEMO_STEPS[demoIndex(id)]
    const html = render(id === 'start' ? '/demo' : `/demo/${id}`)
    expect(html).toContain(t(step.titleKey))
    expect(html).toContain('nichts wird gespeichert')
    expect(html).not.toContain('fehlt in den Inhalten')
  })
})
