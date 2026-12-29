/**
 * Tests für die Beispiel-Funksprüche im Erklärkärtchen des Platzrunden-Schemas: Jede Stelle mit Beispiel hat einen
 * Funkspruch aus den Inhalten oder ist ausdrücklich reiner Text; aufgelöst wird mit Platz, Piste und Seite der Zeichnung.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { PatternSketch } from '../components/PatternSketch'
import { RadioAudioContext, type RadioAudioValue } from '../platform/audio-context'
import { DEFAULT_PROFILE } from '../state/store'
import { makeRun, RunContext } from '../ui/run'
import { patternExample } from './charts/pattern-example'
import {
  PATTERN_ATC,
  PATTERN_VARIANTS,
  VARIANT_POSITIONS,
  fillPatternCall,
  patternLayout,
  patternRadio,
  patternVars,
  type PatternSide,
} from './charts/pattern'
import { spokenAltitude, spokenRunway } from './phraseology/spoken'
import { createRng } from './random/rng'

const index = contentResult.index!
const texts = index.sketches.pattern!
const env = (seed = 'x') => ({
  rng: createRng(seed),
  content: index,
  self: { name: 'Pontiac', flight: 5, position: 1 },
})
const norm = (s: string) => s.toLowerCase().replace(/[,.]/g, ' ').replace(/\s+/g, ' ').trim()

describe('Platzrunde: Beispiel-Funksprüche im Kärtchen', () => {
  it('jede Stelle mit Beispiel hat einen Funkspruch aus den Inhalten oder ist ausdrücklich reiner Text', () => {
    let linked = 0
    for (const v of PATTERN_VARIANTS) {
      for (const p of VARIANT_POSITIONS[v]) {
        for (const atc of PATTERN_ATC) {
          const r = patternRadio(texts, p, v, atc)
          const tag = `${v}/${p}/${atc}`
          if (!r.call) {
            expect(r.exchange, tag).toBeUndefined()
            expect(r.plain, tag).toBeUndefined()
            continue
          }
          expect(!!r.exchange !== !!r.plain, `${tag}: exchange oder plain`).toBe(true)
          if (r.exchange) {
            expect(index.exchanges.has(r.exchange), `${tag}: ${r.exchange} fehlt`).toBe(true)
            linked++
          }
        }
      }
    }
    // Ohne Tower sind alle festen Ansagen verknüpft (nur das Closed ohne Tower bleibt Text)
    expect(linked).toBeGreaterThanOrEqual(10)
    expect(patternRadio(texts, 'closed', 'overhead', 'none').plain).toBe(true)
  })

  it('der Funkspruch hat denselben Wortlaut wie das Beispiel – mit Platz, Piste, Seite und Anflug der Zeichnung', () => {
    const fields: [string, string[], string, PatternSide][] = [
      ['creech', ['13/31', '08/26'], '08', 'left'],
      ['creech', ['13/31', '08/26'], '08', 'right'],
      ['nellis', ['03L/21R', '03R/21L'], '21L', 'right'],
      ['batumi', ['13/31'], '31', 'left'],
    ]
    for (const [id, runways, runway, side] of fields) {
      const a = index.airfields.find((x) => x.id === id)!
      for (const variant of PATTERN_VARIANTS) {
        const layout = patternLayout({ runways, runway, side, variant })
        for (const pos of VARIANT_POSITIONS[variant]) {
          const r = patternRadio(texts, pos, variant, 'none')
          if (!r.exchange) continue
          const tag = `${id} ${runway} ${side} ${variant} ${pos}`
          // Mehrere Würfe: Wetter, Platz und Seite des Funkspruchs würfeln nichts Eigenes mehr
          for (const seed of ['a', 'b', 'c']) {
            const x = patternExample(
              {
                pos,
                variant,
                atc: 'none',
                airfield: {
                  id: a.id,
                  name: a.name,
                  runways: a.runways,
                  elevationFt: a.elevationFt,
                },
                layout,
              },
              env(seed),
            )!
            expect(x.id, tag).toBe(r.exchange)
            const own = x.transmissions.find((t) => t.you && !t.skip)!
            const said = own.segments.map((s) => s.text).join(', ')
            const vars = patternVars(a.name, layout, a.elevationFt)
            const alt = Math.ceil(((a.elevationFt ?? 0) + 2500) / 500) * 500
            const expected = fillPatternCall(r.call!, {
              ...vars,
              callsign: 'Pontiac five one',
              runway: spokenRunway(runway),
              alt: spokenAltitude(alt),
            })
            expect(norm(said), tag).toBe(norm(expected))
            expect(own.speaker, tag).toBe('Pontiac 5-1')
            if (r.call!.includes('{runway}'))
              expect(said, tag).toContain(`runway ${spokenRunway(runway)}`)
            expect(said, tag).not.toMatch(/[{}]/)
          }
        }
      }
    }
  })

  it('ohne Funkspruch in den Inhalten: ein Stück (info) mit Sprechform, Sprecher Tower oder du', () => {
    const layout = patternLayout({ runways: ['13/31'], runway: '31', side: 'right' })
    const airfield = { id: 'batumi', name: 'Batumi', runways: ['13/31'], elevationFt: 33 }
    const tower = patternExample(
      { pos: 'final', variant: 'rect', atc: 'tower', airfield, layout },
      env(),
    )!
    expect(tower.transmissions).toHaveLength(1)
    const t = tower.transmissions[0]
    expect(t.you).toBe(false)
    expect(t.speaker).toBe('Batumi Tower')
    expect(t.segments).toEqual([
      {
        text: 'Pontiac 5-1, runway 31, cleared to land.',
        role: 'info',
        spoken: 'Pontiac five one, runway three one, cleared to land.',
      },
    ])
    const pilot = patternExample(
      {
        pos: 'holdshort',
        variant: 'rect',
        atc: 'tower',
        airfield,
        layout,
        vars: { callsign: 'Hawg 2-1' },
      },
      env(),
    )!
    expect(pilot.transmissions[0]).toMatchObject({ you: true, speaker: 'Hawg 2-1' })
    expect(pilot.transmissions[0].segments[0].spoken).toBe(
      'Batumi Tower, Hawg two one, holding short runway three one, ready for departure.',
    )
    // Wo niemand funkt, gibt es kein Beispiel
    expect(
      patternExample({ pos: 'upwind', variant: 'rect', atc: 'none', airfield, layout }, env()),
    ).toBeUndefined()
    // Ohne Durchlauf, nur mit den Texten des Schemas: auch eine verknüpfte Stelle als ein Stück
    const bare = patternExample(
      {
        pos: 'downwind',
        variant: 'rect',
        atc: 'none',
        airfield,
        layout,
      },
      undefined,
      texts,
    )!
    expect(bare.transmissions[0].segments[0].text).toBe(
      'Batumi Traffic, Viper 1-1, right downwind runway 31, touch-and-go, Batumi',
    )
  })

  it('ein Rufzeichen aus den Props gilt auch im verknüpften Funkspruch; ein Platz ohne Daten behält seinen Namen', () => {
    const layout = patternLayout({ runways: ['09/27'], runway: '27', side: 'left' })
    const x = patternExample(
      {
        pos: 'base',
        variant: 'rect',
        atc: 'none',
        airfield: { name: 'Testfeld', runways: ['09/27'] },
        layout,
        vars: { callsign: 'Hawg 2-1' },
      },
      env(),
    )!
    const said = x.transmissions[0].segments.map((s) => s.text)
    expect(said).toEqual([
      'Testfeld Traffic',
      'Hawg two one',
      'left base',
      'runway two seven',
      'full stop',
      'Testfeld',
    ])
    expect(x.transmissions[0].speaker).toBe('Hawg 2-1')
  })

  it('das Kärtchen zeigt das Beispiel als antippbare Teile mit ▶', () => {
    const run = makeRun(
      { ...DEFAULT_PROFILE, randomCallsign: false, callsignName: 'Viper', flightNum: 3 },
      'seed',
    )
    const audio = {
      enabled: true,
      available: true,
      current: null,
      prefetch: () => undefined,
      release: () => undefined,
      stop: () => undefined,
    } as unknown as RadioAudioValue
    const html = renderToStaticMarkup(
      createElement(
        RadioAudioContext.Provider,
        { value: audio },
        createElement(
          RunContext.Provider,
          { value: run },
          createElement(PatternSketch, {
            airfield: {
              id: 'creech',
              name: 'Creech',
              runways: ['13/31', '08/26'],
              elevationFt: 3126,
            },
            runway: '08',
            side: 'right',
            annotate: true,
            note: 'downwind',
          }),
        ),
      ),
    )
    // Teile als Knöpfe (SegmentChip), Piste der Zeichnung, Rufzeichen des Durchlaufs
    for (const part of [
      'Creech Traffic',
      'Viper three one',
      'right downwind',
      'runway zero eight',
      'touch-and-go',
    ]) {
      expect(html).toContain(`<span lang="en">${part}</span></button>`)
    }
    expect(html).toContain('aria-label="Funkspruch von dir abspielen"')
    expect(html).toContain('▶')
    expect(html).not.toMatch(/\{[a-z]+[|.}]/i)
  })
})
