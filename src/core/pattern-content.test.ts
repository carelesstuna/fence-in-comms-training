/**
 * Tests für die Einbindung des Platzrunden-Schemas: Baustein ::pattern, Szenario-Skizze kind: pattern und Übungstyp
 * pattern-tap (Validator, Auflösung, Lösungstext).
 */
import { describe, expect, it } from 'vitest'
import { stringify } from 'yaml'
import { contentResult } from '../content'
import type { ContentIndex } from './content/index'
import { rawContent } from './content/test-files'
import { parseAttributes } from './content/parse'
import { resolvePatternScene } from './charts/block'
import { VARIANT_POSITIONS } from './charts/pattern'
import { resolveDrill, resolveScenario } from './drills/resolve'
import { drillSolution } from './drills/solution'
import { createRng } from './random/rng'
import { runwayEnds } from './random/vars'
import { spokenRunway } from './phraseology/spoken'
import { buildMiniContent, miniIndex } from './test-fixtures/mini-content'

const index = contentResult.index!
/** Kleiner Testinhalt (test-fixtures/mini-content.ts) für Validator und Auflösung mit eigenen Übungen und Szenarien. */
const mini = miniIndex()
const env = (seed: string, content: ContentIndex = index) => ({
  rng: createRng(seed),
  content,
  self: { name: 'Pontiac', flight: 5, position: 1 },
})
/**
 * Texte des Schemas (content/sketches/pattern.yaml) für den kleinen Testinhalt: Inhalte mit Platzrunde verlangen sie.
 * Statt der Funksprüche der echten Inhalte, die es dort nicht gibt, zeigen die Beispiele reinen Text (plain).
 */
const PATTERN_TEXTS = rawContent['/content/sketches/pattern.yaml'].replace(
  /^(\s+)exchange: .+$/gm,
  '$1plain: true',
)
const build = (extra: Record<string, string>) =>
  buildMiniContent({ 'content/sketches/pattern.yaml': PATTERN_TEXTS, ...extra })
const messages = (extra: Record<string, string>) =>
  build(extra)
    .errors.map((e) => e.message)
    .join('\n')

const HANGAR = (body: string) =>
  `---\nid: zz\ntitle: T\ncategory: technik\nteaser: T\n---\n\n${body}\n`

const TAPS = [
  { id: 'zz-p1', type: 'pattern-tap', prompt: 'Tippe auf den Gegenanflug.', target: 'downwind' },
  {
    id: 'zz-p2',
    type: 'pattern-tap',
    prompt: 'Alles Zutreffende',
    target: ['base', 'final'],
    side: 'right',
    airfield: 'lakeside',
  },
  {
    id: 'zz-p3',
    type: 'pattern-tap',
    prompt: 'Initial?',
    target: 'initial',
    variant: 'overhead',
    atc: 'tower',
    airfield: 'af',
    vars: { af: { pool: 'airfields' }, wx: { weather: true, airfield: 'af' } },
  },
]

describe('Platzrunden-Schema im Inhalt', () => {
  it('liest Attribute ohne Wert (annotate) mit', () => {
    expect(parseAttributes('variant=overhead annotate pos=break')).toEqual({
      variant: 'overhead',
      annotate: '',
      pos: 'break',
    })
    expect(parseAttributes('label="mit Leerzeichen" id=x')).toEqual({
      label: 'mit Leerzeichen',
      id: 'x',
    })
  })

  it('prüft den Baustein ::pattern', () => {
    expect(
      messages({
        'content/hangar/zz.md': HANGAR(
          '::pattern{variant=overhead side=right atc=tower pos=break annotate}',
        ),
      }),
    ).not.toContain('::pattern')
    expect(messages({ 'content/hangar/zz.md': HANGAR('::pattern') })).not.toContain('::pattern')
    const msgs = messages({
      'content/hangar/zz.md': HANGAR(
        [
          '::pattern{variant=oval}',
          '::pattern{side=up}',
          '::pattern{pos=initial}',
          '::pattern{variant=overhead pos=crosswind}',
          '::pattern{pos=banana}',
          '::pattern{annotate=yes}',
          '::pattern{atc=ground}',
          '::pattern{airfield=atlantis}',
          '::pattern{kind=rect}',
        ].join('\n\n'),
      ),
    })
    expect(msgs).toContain('::pattern: variant muss rect oder overhead sein')
    expect(msgs).toContain('::pattern: side muss left oder right sein')
    expect(msgs).toContain('Position "initial" gibt es in der Variante rect nicht')
    expect(msgs).toContain('Position "crosswind" gibt es in der Variante overhead nicht')
    expect(msgs).toContain('unbekannte Position "banana"')
    expect(msgs).toContain('annotate steht ohne Wert')
    expect(msgs).toContain('::pattern: atc muss none oder tower sein')
    expect(msgs).toContain('::pattern: Flugplatz "atlantis" existiert nicht')
    expect(msgs).toContain('unbekanntes Attribut "kind"')
  })

  it('prüft pattern-tap: Ziele je Variante, Doppelungen, Flugplatz', () => {
    expect(messages({ 'content/drills/zz.yaml': stringify(TAPS) })).not.toMatch(/zz-p\d/)
    const msgs = messages({
      'content/drills/zz.yaml': stringify([
        { id: 'zz-b1', type: 'pattern-tap', prompt: 'x', target: 'break' },
        { id: 'zz-b2', type: 'pattern-tap', prompt: 'x', variant: 'overhead', target: ['entry'] },
        { id: 'zz-b3', type: 'pattern-tap', prompt: 'x', target: ['base', 'base'] },
        { id: 'zz-b4', type: 'pattern-tap', prompt: 'x', target: 'base', airfield: 'atlantis' },
        {
          id: 'zz-b5',
          type: 'pattern-tap',
          prompt: 'x',
          target: 'base',
          airfield: 'n',
          vars: { n: { int: [1, 2] } },
        },
      ]),
    })
    expect(msgs).toContain('Übung "zz-b1": Position "break" gibt es in der Variante rect nicht')
    expect(msgs).toContain('Übung "zz-b2": Position "entry" gibt es in der Variante overhead nicht')
    expect(msgs).toContain('Übung "zz-b3": target enthält Doppelungen')
    expect(msgs).toContain('Übung "zz-b4": airfield "atlantis" ist weder')
    expect(msgs).toContain('Übung "zz-b5": "n" ist keine Flugplatz-Variable')
    // Unbekannte Positionen lehnt schon das Schema ab
    expect(
      build({
        'content/drills/zz.yaml': stringify([
          { id: 'zz-b6', type: 'pattern-tap', prompt: 'x', target: 'banana' },
        ]),
      }).errors.length,
    ).toBeGreaterThan(0)
  })

  it('löst pattern-tap auf: Platz gewürfelt, fest oder aus der Variable, Piste gegen den Wind', () => {
    const idx = build({ 'content/drills/zz.yaml': stringify(TAPS) }).index!
    for (let i = 0; i < 20; i++) {
      const [d1, d2, d3] = TAPS.map((t) => resolveDrill(idx.drills.get(t.id)!, env(`pt${i}`, idx)))
      if (d1.kind !== 'pattern-tap' || d2.kind !== 'pattern-tap' || d3.kind !== 'pattern-tap')
        throw new Error('falscher Typ')
      expect(d1).toMatchObject({
        targets: ['downwind'],
        multi: false,
        variant: 'rect',
        side: 'left',
        atc: 'none',
        callsign: 'Pontiac 5-1',
      })
      const a1 = idx.airfields.find((a) => a.name === d1.scene.airfield.name)!
      expect(runwayEnds(a1)).toContain(d1.scene.runway)
      expect(d1.scene.wind).toBeDefined()

      expect(d2).toMatchObject({ targets: ['base', 'final'], multi: true, side: 'right' })
      expect(d2.scene.airfield.name).toBe('Lakeside')
      expect(['09', '27']).toContain(d2.scene.runway)

      expect(d3).toMatchObject({ targets: ['initial'], variant: 'overhead', atc: 'tower' })
      const a3 = idx.airfields.find((a) => a.name === d3.scene.airfield.name)!
      expect(runwayEnds(a3)).toContain(d3.scene.runway)
      expect(d3.scene.wind).toBeDefined()
    }
    const d = resolveDrill(idx.drills.get('zz-p2')!, env('sol', idx))
    expect(drillSolution(d)).toEqual(['Queranflug (base)', 'Endanflug (final)'])
  })

  it('::pattern würfelt Platz und Piste gegen den Wind', () => {
    const fixed = resolvePatternScene('lakeside', env('blk', mini))
    expect(fixed.airfield.name).toBe('Lakeside')
    for (let i = 0; i < 20; i++) {
      const s = resolvePatternScene(undefined, env(`blk${i}`))
      const a = index.airfields.find((x) => x.name === s.airfield.name)!
      expect(runwayEnds(a)).toContain(s.runway)
      if (s.wind && s.wind.speed >= 10) {
        // Bei kräftigem Wind liegt die Piste nicht mit Rückenwind
        const diff = Math.abs(
          ((Number(s.runway!.replace(/[LRC]/, '')) * 10 - s.wind.dir + 540) % 360) - 180,
        )
        expect(diff, `${s.airfield.name} ${s.runway} bei ${s.wind.text}`).toBeLessThanOrEqual(90)
      }
    }
  })

  it('Szenario-Skizze kind: pattern – Positionen je Art und Variante', () => {
    const scenario = (id: string, sketch: Record<string, unknown>, pos: string[]) =>
      stringify({
        id,
        title: 'T',
        summary: 'S',
        place: '{af.name}',
        vars: { af: { pool: 'airfields' }, wx: { weather: true, airfield: 'af' } },
        sketch,
        steps: pos.map((p) => ({ stage: 'Runde', situation: 'Du fliegst.', pos: p })),
      })
    const ok = {
      'content/scenarios/zz-ok.yaml': scenario(
        'zz-ok',
        { airfield: 'af', weather: 'wx', kind: 'pattern', side: 'right', atc: 'tower' },
        ['holdshort', 'crosswind', 'downwind'],
      ),
      'content/scenarios/zz-oh.yaml': scenario(
        'zz-oh',
        { airfield: 'af', kind: 'pattern', variant: 'overhead' },
        ['initial', 'break'],
      ),
      'content/scenarios/zz-af.yaml': scenario('zz-af', { airfield: 'af' }, [
        'parking',
        'airborne',
      ]),
    }
    const good = build(ok)
    expect(good.errors.map((e) => e.message).join('\n')).not.toMatch(/zz-(ok|oh|af)/)
    const sc = resolveScenario(good.index!.scenarios.get('zz-ok')!, env('sc', good.index!))
    expect(sc.sketch).toMatchObject({
      kind: 'pattern',
      variant: 'rect',
      side: 'right',
      atc: 'tower',
    })
    expect(
      resolveScenario(good.index!.scenarios.get('zz-oh')!, env('sc1', good.index!)).sketch?.atc,
    ).toBe('none')
    expect(sc.sketch?.wind).toBeDefined()
    expect(sc.steps.map((s) => s.pos)).toEqual(['holdshort', 'crosswind', 'downwind'])
    expect(
      resolveScenario(good.index!.scenarios.get('zz-af')!, env('sc2', good.index!)).sketch?.kind,
    ).toBe('airfield')

    const msgs = messages({
      'content/scenarios/zz-b1.yaml': scenario('zz-b1', { airfield: 'af' }, ['downwind']),
      'content/scenarios/zz-b2.yaml': scenario('zz-b2', { airfield: 'af', kind: 'pattern' }, [
        'airborne',
      ]),
      'content/scenarios/zz-b3.yaml': scenario(
        'zz-b3',
        { airfield: 'af', kind: 'pattern', variant: 'overhead' },
        ['entry'],
      ),
      'content/scenarios/zz-b4.yaml': scenario('zz-b4', { airfield: 'af', side: 'right' }, [
        'parking',
      ]),
    })
    expect(msgs).toContain('Position "downwind" gibt es in der Platzskizze nicht')
    expect(msgs).toContain('Szenario "zz-b2", Schritt 1: unbekannte Position "airborne"')
    expect(msgs).toContain('Position "entry" gibt es in der Variante overhead nicht')
    expect(msgs).toContain(
      'sketch.variant, sketch.side und sketch.atc gelten nur mit kind: pattern',
    )
  })

  it('prüft pattern-tap mit hear: target oder hear, Funkspruch an jeder Stelle', () => {
    const msgs = messages({
      'content/drills/zz.yaml': stringify([
        { id: 'zz-h1', type: 'pattern-tap', prompt: 'x', target: 'base', hear: ['base'] },
        { id: 'zz-h2', type: 'pattern-tap', prompt: 'x' },
        { id: 'zz-h3', type: 'pattern-tap', prompt: 'x', hear: ['crosswind'] },
        {
          id: 'zz-h4',
          type: 'pattern-tap',
          prompt: 'x',
          hear: [{ at: 'upwind', call: 'gibt-es-nicht' }],
        },
        {
          id: 'zz-h5',
          type: 'pattern-tap',
          prompt: 'x',
          hear: ['downwind', { at: 'upwind', call: 'radio-check' }],
        },
      ]),
    })
    expect(msgs).toContain('Übung "zz-h1": entweder target oder hear')
    expect(msgs).toContain('Übung "zz-h2": entweder target oder hear')
    expect(msgs).toContain('Übung "zz-h3": hear: An der Stelle "crosswind" funkt im Schema niemand')
    expect(msgs).toContain('Übung "zz-h4": hear: Funkspruch "gibt-es-nicht" existiert nicht')
    expect(msgs).not.toMatch(/zz-h5/)
  })

  it('pattern-tap mit hear: Funkspruch der gewürfelten Stelle, mit Piste und Seite der Zeichnung', () => {
    const drill = index.drills.get('m3-l7-tap-hear')!
    const seen = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const d = resolveDrill(drill, env(`h${i}`))
      if (d.kind !== 'pattern-tap' || !d.hear) throw new Error('keine Hörprobe')
      expect(d.targets).toHaveLength(1)
      seen.add(d.targets[0])
      const t = d.hear.exchange.transmissions[d.hear.transmission]
      // Ein anderer Pilot: eigenes Rufzeichen, nicht „Du“
      expect(t.you, `h${i}`).toBe(false)
      expect(t.speaker).not.toMatch(/^Pontiac/)
      const text = t.segments.map((s) => s.text).join(' ')
      // Piste der Zeichnung (gegen den Wind gewählt) und Seite der Runde im Funkspruch
      if (d.scene.runway && /runway/.test(text))
        expect(text, `h${i}`).toContain(`runway ${spokenRunway(d.scene.runway)}`)
      if (/downwind|base/.test(text)) expect(text, `h${i}`).toContain(`${d.side} `)
      expect(['left', 'right']).toContain(d.side)
    }
    // Abwechslung: Runde, Boden, Durchstarten
    for (const p of ['parking', 'holdshort', 'downwind', 'base', 'final', 'upwind', 'clear'])
      expect(seen).toContain(p)
    // Eigene Ansage (from: self): „Du“
    const self = resolveDrill(index.drills.get('m3-l7-tap-say-base')!, env('s1'))
    if (self.kind !== 'pattern-tap' || !self.hear) throw new Error('keine Hörprobe')
    expect(self.hear.exchange.transmissions[self.hear.transmission].you).toBe(true)
  })

  it('alle pattern-tap-Übungen im Inhalt lösen sich auf und zielen auf Stellen ihrer Variante', () => {
    const taps = [...index.drills.values()].filter((d) => d.type === 'pattern-tap')
    for (const t of taps) {
      for (let i = 0; i < 5; i++) {
        const d = resolveDrill(t, env(`c${i}`))
        if (d.kind !== 'pattern-tap') throw new Error('falscher Typ')
        for (const p of d.targets) expect(VARIANT_POSITIONS[d.variant], t.id).toContain(p)
        expect(d.scene.airfield.runways.length).toBeGreaterThan(0)
        expect(drillSolution(d)?.length).toBe(d.targets.length)
      }
    }
  })
})
