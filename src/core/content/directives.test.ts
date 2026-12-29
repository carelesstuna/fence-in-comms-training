import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DIRECTIVES, directiveProblems, directiveProps, type DirectiveSpec } from './directives'
import { findDirectives } from './parse'
import { buildMiniContent, miniContentFiles } from '../test-fixtures/mini-content'

const HANGAR = (body: string) =>
  `---\nid: zz-karte\ntitle: T\ncategory: technik\nteaser: T\n---\n\n${body}\n`

/**
 * Fehlermeldungen mit einer zusätzlichen Hangar-Karte (Bausteine im Text werden dort wie auf Leseseiten geprüft), am
 * kleinen Testinhalt (test-fixtures/mini-content.ts) – der selbst fehlerfrei ist.
 */
function cardErrors(body: string): string[] {
  return buildMiniContent({ 'content/hangar/zz-karte.md': HANGAR(body) }).errors.map(
    (e) => `${e.file}: ${e.message}`,
  )
}

describe('Bausteine: eine Liste für Validator und Darstellung', () => {
  it('ein Tippfehler im Attribut ist ein Fehler, auch bei ::chart (sonst fiele die Karte still auf einen Zufallsplatz zurück)', () => {
    expect(cardErrors('::chart{kind=airport airfeld=lakeside}')).toEqual([
      'content/hangar/zz-karte.md: ::chart: unbekanntes Attribut "airfeld" (erlaubt: kind, airfield, freqs, annotate)',
    ])
  })

  it('unbekannte Attribute an Kästen und Seiten-Bausteinen', () => {
    expect(cardErrors(':::sim{sim=dcs simm=bms}\nText\n:::')).toEqual([
      'content/hangar/zz-karte.md: :::sim: unbekanntes Attribut "simm" (erlaubt: sim)',
    ])
    const files = miniContentFiles()
    const lesson = Object.keys(files).find(
      (f) => f.startsWith('content/lessons/') && files[f].includes('::hangar{id='),
    )!
    const changed = files[lesson].replace(/::hangar\{id=([a-z0-9-]+)\}/, '::hangar{id=$1 karte=1}')
    expect(changed).not.toBe(files[lesson])
    expect(buildMiniContent({ [lesson]: changed }).errors.map((e) => e.message)).toEqual([
      '::hangar: unbekanntes Attribut "karte" (erlaubt: id)',
    ])
  })

  it('Kasten und Blatt-Baustein stehen in ihrer Form', () => {
    expect(cardErrors('::sim{sim=dcs}')).toEqual([
      'content/hangar/zz-karte.md: :::sim: ist ein Kasten: :::sim{…}, Text, dann eine Zeile :::',
    ])
    expect(cardErrors(':::sketch{kind=bullseye}\nx\n:::')).toEqual([
      'content/hangar/zz-karte.md: ::sketch: steht mit zwei Doppelpunkten (::sketch{…}), nicht als Kasten',
    ])
  })

  it('Übung, Hangar-Karte und Szenario gibt es nur als eigene Lektionsseite, nicht in einer Hangar-Karte', () => {
    expect(cardErrors('::drill{id=basis-l1-choice}')).toEqual([
      'content/hangar/zz-karte.md: ::drill gibt es nur auf Lektionsseiten, nicht in Hangar-Karten',
    ])
  })

  it('Schalter: annotate ohne Wert, an ::chart wie an ::pattern', () => {
    expect(cardErrors('::chart{kind=airport annotate=yes}')).toEqual([
      'content/hangar/zz-karte.md: ::chart: annotate steht ohne Wert (::chart{… annotate})',
    ])
    // Allein in der Klammer ist er kein Platzhalter {annotate}
    expect(cardErrors('::pattern{annotate}').filter((e) => e.includes('Platzhalter'))).toEqual([])
    expect(cardErrors('Text mit {annotate}').filter((e) => e.includes('Platzhalter'))).toHaveLength(
      1,
    )
    expect(directiveProblems('chart', { kind: 'airport', annotate: '' }, false)).toEqual([])
    expect(directiveProblems('chart', { kind: 'airport', annotate: 'true' }, false)).toEqual([])
  })

  it('die Darstellung bekommt nur erlaubte Attribute, Schalter als "true", Hinweiskästen ihre Art', () => {
    expect(directiveProps('call', { id: 'm1-radio-check', as: 'two', airfeld: 'x' })).toEqual({
      id: 'm1-radio-check',
      as: 'two',
    })
    expect(directiveProps('chart', { kind: 'airport', annotate: '' })).toEqual({
      kind: 'airport',
      airfield: undefined,
      freqs: undefined,
      annotate: 'true',
    })
    expect(directiveProps('pattern', { annotate: 'false' })?.annotate).toBeUndefined()
    expect(directiveProps('warn', {})).toEqual({ kind: 'warn' })
    expect(directiveProps('drill', { id: 'x' })).toBeNull()
    expect(directiveProps('gibts-nicht', {})).toBeNull()
  })

  it('der Text-Parser des Validators erkennt Kasten und Blatt', () => {
    expect(
      findDirectives('::call{id=a}\n\n:::sim{sim=dcs}\nx\n:::\n\n::::era{era=ww2}\n:::'),
    ).toEqual([
      { name: 'call', attributes: { id: 'a' }, container: false },
      { name: 'sim', attributes: { sim: 'dcs' }, container: true },
      { name: 'era', attributes: { era: 'ww2' }, container: true },
    ])
  })
})

describe('content/README.md nennt dieselben Bausteine', () => {
  const readme = readFileSync(new URL('../../../content/README.md', import.meta.url), 'utf8')
  /** Zeilen der Baustein-Tabelle: `| \`::name{…}\` | … |` bzw. `| \`:::name{…}\` … \`:::\` | … |` */
  const rows = new Map(
    [...readme.matchAll(/^\| `(:{2,3})([a-z]+)[{`][^\n]*$/gm)].map(
      (m) => [m[2], { colons: m[1].length, text: m[0] }] as const,
    ),
  )

  it('jeder Baustein im Text steht in der Tabelle, mit seiner Form und allen Attributen', () => {
    for (const [name, spec] of Object.entries(DIRECTIVES) as [string, DirectiveSpec][]) {
      if (spec.form === 'page') continue
      const row = rows.get(name)
      expect(row, `::${name} fehlt in der Tabelle`).toBeDefined()
      expect(row!.colons, name).toBe(spec.form === 'container' ? 3 : 2)
      for (const attr of spec.attrs) expect(row!.text, `${name}: Attribut ${attr}`).toContain(attr)
    }
  })

  it('die Tabelle nennt keine Bausteine, die es nicht gibt', () => {
    expect([...rows.keys()].filter((name) => !(name in DIRECTIVES))).toEqual([])
  })

  it('die Seiten-Bausteine stehen mit ihren Attributen im Abschnitt „Lektionen“', () => {
    const section = readme.slice(readme.indexOf('## Lektionen'), readme.indexOf('### Lernziele'))
    for (const [name, spec] of Object.entries(DIRECTIVES) as [string, DirectiveSpec][]) {
      if (spec.form !== 'page') continue
      expect(section).toContain(`::${name}{`)
      for (const attr of spec.attrs)
        expect(section, `${name}: Attribut ${attr}`).toMatch(
          new RegExp(`::${name}\\{[^}]*\\b${attr}\\b`),
        )
    }
  })
})
