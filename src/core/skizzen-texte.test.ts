/**
 * Texte der Skizzen (content/sketches/) und der Musterdokumente (content/pools/sample-docs.yaml): Der Validator prüft
 * sie wie andere Inhalte und verlangt sie, sobald Inhalte die Skizze zeigen; Skizzen und Musterdokumente lesen sie aus
 * dem Inhaltsindex.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { parse, stringify } from 'yaml'
import { contentResult } from '../content'
import { BullseyeSketch } from '../components/BullseyeSketch'
import { PATTERN_POSITIONS, PATTERN_VARIANTS } from './charts/pattern'
import { SAMPLE_DOC_HINTS, SKETCH_SPOTS, type SketchKind, type SpotSketch } from './content/schema'
import { rawContent } from './content/test-files'
import { buildSampleDoc, SAMPLE_DOCS } from './docs/sample'
import { createRng } from './random/rng'
import { buildMiniContent, miniIndex } from './test-fixtures/mini-content'

const index = contentResult.index!
/** Eine Datei der echten Inhalte als Daten, zum Verändern. */
const data = <T>(path: string) => parse(rawContent[`/${path}`]) as T
const HANGAR = (body: string) =>
  `---\nid: zz\ntitle: T\ncategory: technik\nteaser: T\n---\n\n${body}\n`
/** Fehler des kleinen Testinhalts mit diesen Dateien, als „Datei: Meldung“. */
const errorsWith = (changes: Record<string, unknown>) =>
  buildMiniContent(changes)
    .errors.map((e) => `${e.file}: ${e.message}`)
    .join('\n')
/** content/sketches/pattern.yaml ohne Verweise auf Funksprüche, die es im kleinen Testinhalt nicht gibt. */
const patternTexts = () =>
  parse(
    rawContent['/content/sketches/pattern.yaml'].replace(/^(\s+)exchange: .+$/gm, '$1plain: true'),
  ) as {
    positions: Record<string, Record<string, Record<string, unknown>>>
  }
const env = (seed: string) => ({
  rng: createRng(seed),
  content: index,
  self: { name: 'Colt', flight: 3, position: 1 },
})
const render = (kind: SketchKind) => renderToStaticMarkup(createElement(BullseyeSketch, { kind }))

type SpotFile = { id: string; de: string; en: string }[]
type SamplePools = {
  missions: Record<string, string>
  roleMissions: Record<string, string[]>
  docs: Record<string, { title: string; hints: Record<string, string> }>
}

describe('Skizzen-Texte in den Inhalten', () => {
  it('jede Skizze mit Stellen hat zu jeder gezeichneten Stelle genau einen Text', () => {
    for (const kind of Object.keys(SKETCH_SPOTS) as SpotSketch[]) {
      const ids = (index.sketches[kind] ?? []).map((s) => s.id)
      expect([...ids].sort(), kind).toEqual([...SKETCH_SPOTS[kind]].sort())
    }
  })

  it('Platzrunde: Rundenhöhe je Variante und jede Stelle ohne und mit Tower', () => {
    const p = index.sketches.pattern!
    for (const v of PATTERN_VARIANTS) expect(p.altitude[v]).toMatch(/ft/)
    for (const pos of PATTERN_POSITIONS)
      for (const atc of ['none', 'tower'] as const)
        expect(p.positions[pos][atc].body, `${pos}/${atc}`).not.toBe('')
  })

  it('Musterdokumente: jede Zeile hat ihre Erklärung, jede Rolle passende Aufträge', () => {
    const s = index.sampleDocs!
    for (const kind of SAMPLE_DOCS)
      expect(Object.keys(s.docs[kind].hints).sort(), kind).toEqual(
        [...SAMPLE_DOC_HINTS[kind]].sort(),
      )
    for (const codes of Object.values(s.roleMissions))
      for (const c of codes) expect(s.missions[c], c).toBeTruthy()
  })
})

describe('Validator: Skizzen und Musterdokumente', () => {
  it('ohne Skizze im Inhalt fehlt keine Datei', () => {
    expect(errorsWith({ 'content/hangar/zz.md': HANGAR('::sketch{kind=bullseye}') })).toBe('')
  })

  it('verlangt die Datei, sobald Inhalte die Skizze oder ein Musterdokument zeigen', () => {
    const page = HANGAR(
      '::sketch{kind=light-signals}\n\n::pattern{variant=rect}\n\n::muster{doc=frag}',
    )
    const msgs = errorsWith({ 'content/hangar/zz.md': page })
    expect(msgs).toContain(
      'content/sketches/light-signals.yaml: Datei fehlt – content/hangar/zz.md zeigt diese Skizze',
    )
    expect(msgs).toContain(
      'content/sketches/pattern.yaml: Datei fehlt – content/hangar/zz.md zeigt diese Skizze',
    )
    expect(msgs).toContain(
      'content/pools/sample-docs.yaml: Datei fehlt – content/hangar/zz.md zeigt ein Musterdokument (::muster)',
    )
    // Mit den Dateien ist alles da
    expect(
      errorsWith({
        'content/hangar/zz.md': page,
        'content/sketches/light-signals.yaml': rawContent['/content/sketches/light-signals.yaml'],
        'content/sketches/pattern.yaml': stringify(patternTexts()),
        'content/pools/sample-docs.yaml': rawContent['/content/pools/sample-docs.yaml'],
      }),
    ).toBe('')
  })

  it('meldet unbekannte Dateien unter content/sketches/', () => {
    expect(errorsWith({ 'content/sketches/radar.yaml': '- id: x' })).toContain(
      'content/sketches/radar.yaml: Unbekannte Skizze',
    )
  })

  it('pattern.yaml: fehlende Stelle und Beispiel ohne Sprecher', () => {
    const p = patternTexts()
    delete p.positions.final
    delete p.positions.downwind.tower.by
    const msgs = errorsWith({ 'content/sketches/pattern.yaml': stringify(p) })
    expect(msgs).toMatch(/content\/sketches\/pattern\.yaml: positions\.final: /)
    expect(msgs).toContain(
      'content/sketches/pattern.yaml: positions.downwind.tower: call braucht by (pilot oder atc)',
    )
  })

  it('pattern.yaml: unbekannter Platzhalter, fehlender Funkspruch, Platzhalter in der Erklärung', () => {
    const p = patternTexts()
    p.positions.downwind.none.call = '{af} Traffic, {callsign}, {wingman}, {af}'
    p.positions.base.none.exchange = 'gibt-es-nicht'
    delete p.positions.base.none.plain
    p.positions.final.tower.body = 'Der Tower {af} sagt …'
    const msgs = errorsWith({ 'content/sketches/pattern.yaml': stringify(p) })
    expect(msgs).toContain('positions.downwind.none: unbekannter Platzhalter "{wingman}"')
    expect(msgs).toContain('positions.base.none: Funkspruch "gibt-es-nicht" existiert nicht')
    expect(msgs).toContain('positions.final.tower: Platzhalter gibt es nur in call')
  })

  it('Lichtsignale, Tanker und Träger: fehlende, doppelte und unbekannte Stellen, fehlende Felder', () => {
    const signals = data<SpotFile>('content/sketches/light-signals.yaml').filter(
      (s) => s.id !== 'alternating',
    )
    signals.push({ ...signals[0] }, { ...signals[1], id: 'purple' })
    const boom = data<Record<string, unknown>[]>('content/sketches/tanker-boom.yaml')
    delete boom[0].radio
    const msgs = errorsWith({
      'content/sketches/light-signals.yaml': stringify(signals),
      'content/sketches/tanker-boom.yaml': stringify(boom),
    })
    expect(msgs).toContain(
      'content/sketches/light-signals.yaml: Stelle "alternating" fehlt – die Skizze zeichnet sie',
    )
    expect(msgs).toContain('content/sketches/light-signals.yaml: Stelle "steady-green" ist doppelt')
    expect(msgs).toContain(
      'content/sketches/light-signals.yaml: Stelle "purple" gibt es in der Skizze nicht',
    )
    expect(msgs).toMatch(/content\/sketches\/tanker-boom\.yaml: 0\.radio: /)
  })

  it('sample-docs.yaml: Auftrag ohne Erklärung, Auftrag ohne Rolle, Platzhalter in den Erklärungen, fehlende Zeile', () => {
    const s = data<SamplePools>('content/pools/sample-docs.yaml')
    s.roleMissions.fighter = ['DCA', 'ESCORT']
    s.missions.ORPHAN = 'gehört zu keiner Rolle'
    s.docs.frag.hints.tasking = 'Auftrag'
    s.docs.sop.hints.fuel = 'Ab {joker} umkehren'
    const msgs = errorsWith({ 'content/pools/sample-docs.yaml': stringify(s) })
    expect(msgs).toContain('roleMissions.fighter: Auftrag "ESCORT" steht nicht in missions')
    expect(msgs).toContain('missions: Auftrag "ORPHAN" passt zu keiner Rolle (roleMissions)')
    expect(msgs).toContain('docs.frag.hints.tasking: {meaning} fehlt')
    expect(msgs).toContain('docs.sop.hints.fuel: Platzhalter "{joker}" gibt es hier nicht')

    const missing = data<SamplePools>('content/pools/sample-docs.yaml')
    delete missing.docs.spins.hints.guard
    expect(errorsWith({ 'content/pools/sample-docs.yaml': stringify(missing) })).toMatch(
      /docs\.spins\.hints\.guard: /,
    )
  })
})

describe('Skizzen und Musterdokumente lesen die Texte aus dem Index', () => {
  it('Lichtsignale: Bezeichnungen aus den Inhalten, in deren Reihenfolge', () => {
    const html = render('light-signals')
    const names = index.sketches['light-signals']!.map((s) => s.de)
    const at = names.map((n) => html.indexOf(n))
    for (const [i, n] of names.entries()) expect(at[i], n).toBeGreaterThan(-1)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
  })

  it('Tanker und Träger: Namen und Beschriftungen aus den Inhalten', () => {
    for (const kind of [
      'tanker-boom',
      'tanker-korb',
      'traeger-case1',
      'traeger-case3',
      'abfangen',
    ] as const) {
      const html = render(kind)
      for (const s of index.sketches[kind]!) {
        expect(html, `${kind} ${s.id}`).toContain(`>${s.de}<`)
        expect(html, `${kind} ${s.id}`).toContain(`>${s.en}<`)
      }
    }
  })

  it('Musterdokumente: Titel und Erklärungen aus den Inhalten', () => {
    const s = index.sampleDocs!
    for (const kind of SAMPLE_DOCS) {
      const d = buildSampleDoc(kind, env(`titel-${kind}`))
      expect(d.title).toBe(s.docs[kind].title)
    }
    for (let i = 0; i < 10; i++) {
      const frag = buildSampleDoc('frag', env(`frag${i}`))
      const code = frag.rows.find((r) => r.label === 'Tasking')!.value
      expect(frag.rows.find((r) => r.label === 'Tasking')!.hint).toBe(
        s.docs.frag.hints.tasking.replace('{meaning}', s.missions[code]),
      )
      const sop = buildSampleDoc('sop', env(`sop${i}`))
      for (const r of sop.rows) expect(Object.values(s.docs.sop.hints), r.label).toContain(r.hint)
    }
  })

  it('ohne sample-docs.yaml sagt buildSampleDoc, welche Datei fehlt', () => {
    const mini = miniIndex()
    expect(mini.sampleDocs).toBeNull()
    expect(() => buildSampleDoc('frag', { ...env('ohne'), content: mini })).toThrow(
      'content/pools/sample-docs.yaml',
    )
  })
})
