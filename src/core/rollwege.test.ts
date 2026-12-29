/**
 * Rollwege laut Platzkarte: Daten je Flugplatz, gewürfelte Rollfreigaben nur mit Rollwegen des Platzes und der aktiven
 * Bahn, Validator-Regeln und die Buchstaben in Platzkarte und Platzskizze.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { stringify } from 'yaml'
import { contentResult } from '../content'
import { AirfieldSketch } from '../components/AirfieldSketch'
import { Chart } from '../components/Chart'
import { buildChart } from './charts/chart'
import { patternExample } from './charts/pattern-example'
import { buildContentIndex } from './content/index'
import { airfieldSchema, type Airfield, type VarSpec } from './content/schema'
import { resolveExchange, resolveScenario } from './drills/resolve'
import type { ResolvedTransmission } from './drills/types'
import { createRng } from './random/rng'
import {
  departureEnds,
  routeValue,
  taxiFields,
  taxiInRoute,
  taxiRoute,
  taxiwaySign,
  wrongTaxiRoute,
} from './random/taxi'
import { fillTemplate } from './random/template'
import { resolveVars, type ResolveEnv } from './random/vars'
import { rawContent } from './content/test-files'
import { miniContentFiles } from './test-fixtures/mini-content'

const raw = rawContent

const index = contentResult.index!
const self = { name: 'Colt', flight: 4, position: 1 }
const env = (seed: string): ResolveEnv => ({ rng: createRng(seed), content: index, self })
const field = (id: string) => index.airfields.find((a) => a.id === id)!
const namesOf = (a: Airfield) => new Set<string>(Object.values(a.taxiways ?? {}).flat())
const withTaxiways = index.airfields.filter((a) => a.taxiways)
/** Plätze ohne Platzkarte oder Schilder mit Rollwegnamen (Begründung jeweils unter taxiwaysOpen). */
const OPEN = ['creech']

const segmentTexts = (list: ResolvedTransmission[]) =>
  list.flatMap((t) => t.segments.map((s) => s.text))
const usesTaxiways = (vars: Record<string, VarSpec> | undefined) =>
  Object.values(vars ?? {}).some(
    (s) => 'pool' in s && s.pool === 'airfields' && s.require?.includes('taxiways'),
  )

describe('Rollwege je Flugplatz', () => {
  it('jeder Platz hat Rollwege mit Quelle oder einen Grund, warum sie offen sind', () => {
    for (const a of index.airfields) {
      if (a.taxiways) {
        expect(a.taxiwaySource, a.id).toBeTruthy()
        expect(a.taxiwaysOpen, a.id).toBeUndefined()
      } else expect(a.taxiwaysOpen, a.id).toBeTruthy()
    }
    expect(
      index.airfields
        .filter((a) => !a.taxiways)
        .map((a) => a.id)
        .sort(),
    ).toEqual(OPEN)
  })

  it('Schlüssel sind Bahnenden, jede Bahnrichtung hat ein Ende mit Weg samt Weg am Gegenende', () => {
    for (const a of withTaxiways) {
      const ends = a.runways.flatMap((r) => r.split('/'))
      for (const end of Object.keys(a.taxiways!)) expect(ends, `${a.id} ${end}`).toContain(end)
      for (const end of departureEnds(a))
        expect(taxiInRoute(a, end), `${a.id} ${end}`).toBeDefined()
      for (const dir of new Set(ends.map((e) => e.replace(/[LRC]$/, '')))) {
        expect(
          departureEnds(a).some((e) => e.replace(/[LRC]$/, '') === dir),
          `${a.id} ${dir}`,
        ).toBe(true)
      }
    }
  })

  it('Gwangju: kein Rollweg Alfa, gestartet wird von 04L und 22R', () => {
    const gwangju = field('gwangju')
    expect(namesOf(gwangju).has('Alfa')).toBe(false)
    expect(departureEnds(gwangju)).toEqual(['04L', '22R'])
    expect(departureEnds(field('osan'))).toEqual(['09R', '27L'])
    // Al Dhafra: 13R hat einen Weg, 31L nicht – gestartet wird von der Bahn mit Weg an beiden Enden
    expect(departureEnds(field('al-dhafra'))).toEqual(['13L', '31R'])
    // Ohne Rollwegdaten alle Bahnenden
    expect(departureEnds(field('creech'))).toEqual(
      field('creech').runways.flatMap((r) => r.split('/')),
    )
  })

  it('Schema: Rollwege nur mit Quelle, offene Plätze nur mit Grund, keine Lücken und keine fremden Bahnenden', () => {
    const base = {
      id: 'x',
      name: 'Testfeld',
      map: 'kto',
      runways: ['18/36'],
      verified: 'community',
      atc: { vhf: 126.2 },
    }
    const source = { taxiwaySource: 'Testkarte' }
    const ok = (extra: object) => airfieldSchema.safeParse({ ...base, ...extra }).success
    expect(ok({})).toBe(false)
    expect(ok({ taxiwaysOpen: 'Keine Platzkarte mit Rollwegnamen' })).toBe(true)
    expect(ok({ taxiways: { '18': ['Alfa'], '36': ['Bravo'] } })).toBe(false)
    expect(ok({ taxiways: { '18': ['Alfa'], '36': ['Bravo'] }, ...source })).toBe(true)
    expect(ok({ taxiways: { '18': ['Alfa'] }, ...source })).toBe(false)
    expect(ok({ taxiways: { '18': ['Alfa'], '36': ['Bravo'], '09': ['Echo'] }, ...source })).toBe(
      false,
    )
    expect(ok({ taxiways: { '18': ['A'], '36': ['Bravo'] }, ...source })).toBe(false)
    expect(
      ok({
        taxiways: { '18': ['Alfa'], '36': ['Bravo'] },
        ...source,
        taxiwaysOpen: 'Keine Platzkarte vorhanden',
      }),
    ).toBe(false)
    expect(ok({ ...source, taxiwaysOpen: 'Keine Platzkarte vorhanden' })).toBe(false)
    // Ziffern wie auf den Schildern, in YAML als Zahl oder Text
    expect(ok({ taxiways: { '18': [1], '36': ['2'] }, ...source })).toBe(true)
    expect(
      airfieldSchema.parse({ ...base, taxiways: { '18': [1], '36': ['2'] }, ...source }).taxiways,
    ).toEqual({
      '18': ['1'],
      '36': ['2'],
    })
    expect(ok({ taxiways: { '18': ['1A'], '36': ['2'] }, ...source })).toBe(false)
    // Parallelbahnen: eine Bahn mit Weg an beiden Enden genügt, je ein Ende zweier Bahnen nicht
    const parallel = { ...base, runways: ['18L/36R', '18R/36L'], ...source }
    const okParallel = (taxiways: object) =>
      airfieldSchema.safeParse({ ...parallel, taxiways }).success
    expect(okParallel({ '18L': ['Alfa'], '36R': ['Bravo'], '18R': ['Charlie'] })).toBe(true)
    expect(okParallel({ '18L': ['Alfa'], '36L': ['Bravo'] })).toBe(false)
  })
})

describe('Gewürfelte Rollwege', () => {
  it('gehören zum Platz und zur aktiven Bahn, auch mit Wetter – über viele Würfe', () => {
    const spec: Record<string, VarSpec> = {
      af: { pool: 'airfields', require: ['taxiways'] },
      wx: { weather: true, airfield: 'af', wind: 'any', sky: 'any' },
    }
    const seen = new Set<string>()
    for (let i = 0; i < 400; i++) {
      const v = resolveVars(spec, env(`rollweg${i}`))
      const a = v.af.data as Airfield
      const runway = v.af.fields!.runway.text
      seen.add(a.id)
      expect(v.wx.fields!.runway.text).toBe(runway)
      expect(v.af.fields!.taxi.text, `${a.id} ${runway}`).toBe(routeValue(a.taxiways![runway]).text)
      expect(v.af.fields!.taxiIn.text).toBe(routeValue(taxiInRoute(a, runway)).text)
      expect(v.wx.fields!.taxi.text).toBe(v.af.fields!.taxi.text)
      for (const name of taxiInRoute(a, runway)!)
        expect(namesOf(a).has(name), `${a.id}: ${name}`).toBe(true)
    }
    expect([...seen].sort()).toEqual(withTaxiways.map((a) => a.id).sort())
  })

  it('Strecken von A nach B: Nachbarplätze mit Rollwegen, auch am Persischen Golf', () => {
    const spec: Record<string, VarSpec> = {
      af: { pool: 'airfields', neighbor: true, require: ['taxiways'] },
      dest: { pool: 'airfields', sameMap: 'af', distinctFrom: ['af'], require: ['taxiways'] },
    }
    const maps = new Set<string>()
    for (let i = 0; i < 200; i++) {
      const v = resolveVars(spec, env(`strecke${i}`))
      const [a, b] = [v.af.data as Airfield, v.dest.data as Airfield]
      maps.add(a.map)
      expect(a.id).not.toBe(b.id)
      expect(b.map).toBe(a.map)
      expect(b.taxiways, b.id).toBeDefined()
    }
    expect(maps.has('persian-gulf')).toBe(true)
    // Nevada hat nur einen Platz mit Rollwegen (Creech offen), die Marianen nur einen Platz
    expect(maps.has('nttr')).toBe(false)
    expect(maps.has('marianas')).toBe(false)
  })

  it('Gwangju bekommt nie Alfa – weder gewürfelt noch in Funksprüchen und Szenarien', () => {
    const only = { ...index, airfields: [field('gwangju')] }
    for (let i = 0; i < 100; i++) {
      const g = resolveVars(
        { af: { pool: 'airfields', where: { id: 'gwangju' } } },
        { ...env(`gw${i}`), content: only },
      )
      expect(g.af.fields!.taxi.text).not.toContain('Alfa')
      expect(g.af.fields!.taxiIn.text).not.toContain('Alfa')
    }
    const via: string[] = []
    for (const x of index.exchanges.values()) {
      if (!usesTaxiways(x.vars)) continue
      for (let i = 0; i < 5; i++)
        via.push(
          ...segmentTexts(
            resolveExchange(x, { ...env(`gwx${x.id}${i}`), content: only }).transmissions,
          ),
        )
    }
    for (const sc of index.scenarios.values()) {
      if (!usesTaxiways(sc.vars)) continue
      for (let i = 0; i < 5; i++) {
        const r = resolveScenario(sc, { ...env(`gws${sc.id}${i}`), content: only })
        for (const st of r.steps)
          via.push(
            ...segmentTexts([...st.hear, ...st.reply, ...(st.you ? [st.you.transmission] : [])]),
          )
      }
    }
    const taxi = via.filter((t) => /\bvia\b|taxiway/.test(t))
    expect(taxi.length).toBeGreaterThan(20)
    expect(taxi.filter((t) => t.includes('Alfa'))).toEqual([])
  })

  it('falscher Weg für Ablenker unterscheidet sich an jedem Startende vom richtigen', () => {
    for (const a of withTaxiways) {
      for (const end of departureEnds(a)) {
        const right = taxiRoute(a, end)!
        const wrong = wrongTaxiRoute(a, end)
        expect(wrong, `${a.id} ${end}`).toBeDefined()
        expect(wrong!.join(), `${a.id} ${end}`).not.toBe(right.join())
        expect(taxiFields(a, end).taxi.fields!.wrong.text).toBe(routeValue(wrong).text)
      }
    }
  })

  it('Weg nach der Landung: der Weg des Gegenendes rückwärts', () => {
    expect(taxiInRoute(field('kutaisi'), '07')).toEqual(['Delta', 'November'])
    expect(taxiInRoute(field('kunsan'), '18')).toEqual(['Alfa', 'Papa', 'Foxtrot'])
    expect(taxiInRoute(field('gwangju'), '22R')).toEqual(['Bravo', 'Golf'])
  })

  it('Khasab: über A zur 19, über B zur 01; Al Dhafra: über 1 zu 13L und 31R', () => {
    const khasab = field('khasab')
    expect(departureEnds(khasab)).toEqual(['01', '19'])
    expect(taxiRoute(khasab, '19')).toEqual(['Alfa'])
    expect(taxiRoute(khasab, '01')).toEqual(['Bravo'])
    expect(taxiInRoute(khasab, '19')).toEqual(['Bravo'])
    const dhafra = field('al-dhafra')
    expect(taxiRoute(dhafra, '13L')).toEqual(['1'])
    expect(taxiRoute(dhafra, '31R')).toEqual(['1'])
    expect(taxiRoute(dhafra, '31L')).toBeUndefined()
    // Ablenker: ein anderer Rollweg des Platzes, nicht derselbe
    expect(wrongTaxiRoute(dhafra, '13L')).toEqual(['0'])
  })

  it('Rollwege mit Ziffern: im Funk „taxiway one“, im deutschen Text „Rollweg 1“, auf dem Schild „1“', () => {
    const v = routeValue(['Golf', '3'])
    expect(v.text).toBe('Golf, taxiway three')
    expect(v.spoken).toBe('Golf, taxiway three')
    expect(v.de).toBe('Golf und Rollweg 3')
    const last = v.fields!.last
    expect([last.text, last.spoken, last.de]).toEqual(['three', 'three', '3'])
    expect(last.fields!.letter.text).toBe('3')
    expect([last.fields!.full.text, last.fields!.full.de]).toEqual(['taxiway three', 'Rollweg 3'])
    expect(v.fields!.first.fields!.full.text).toBe('Golf')
    expect(routeValue(['9']).text).toBe('taxiway niner')
    expect(taxiwaySign('Alfa')).toBe('A')
    expect(taxiwaySign('10')).toBe('10')
    // In Funksprüchen und Lagetexten am Platz mit Ziffern-Rollwegen
    const only = { ...index, airfields: [field('al-dhafra')] }
    const texts = (id: string) =>
      segmentTexts(
        resolveExchange(index.exchanges.get(id)!, { ...env(`ziffer-${id}`), content: only })
          .transmissions,
      )
    expect(texts('g4-flight-taxi')).toContain('taxi via taxiway one')
    expect(
      texts('m3-progressive-taxi').some((t) => /^(turn )?(left|right) on taxiway one$/.test(t)),
    ).toBe(true)
    const progressive = texts('m3-progressive-taxi').join(' | ')
    expect(progressive).not.toMatch(/on one\b|taxiway taxiway/)
    const m3s2 = resolveScenario(index.scenarios.get('m3-s2-taxi-departure')!, {
      ...env('ziffer-szenario'),
      content: only,
    })
    const situations = m3s2.steps.map((st) => st.situation ?? '').join(' ')
    expect(situations).toContain('**Rollweg 1**')
    expect(situations).not.toMatch(/Rollweg Rollweg|taxiway/)
  })

  it('Werte: „November, Alfa“, deutsch „November und Alfa“, Unterfelder mit Buchstaben', () => {
    const v = routeValue(['November', 'Alfa'])
    expect(v.text).toBe('November, Alfa')
    expect(v.spoken).toBe('November, Alfa')
    expect(v.de).toBe('November und Alfa')
    expect(v.fields!.first.text).toBe('November')
    expect(v.fields!.first.fields!.letter.text).toBe('N')
    expect(v.fields!.last.fields!.letter.text).toBe('A')
    expect(routeValue(['Whiskey']).de).toBe('Whiskey')
    const vars = resolveVars(
      { af: { pool: 'airfields', where: { id: 'kutaisi' } } },
      env('rollweg-de'),
    )
    expect(fillTemplate('über {af.taxi}', vars, 'de')).toMatch(/^über November und (Alfa|Delta)$/)
  })

  it('ohne Rollwegdaten „—“ statt erfundener Buchstaben, auch an einem fest gewählten Platz', () => {
    const creech = field('creech')
    expect(taxiFields(creech, '08').taxi.text).toBe('—')
    expect(taxiFields(creech, '08').taxiIn.text).toBe('—')
    expect(routeValue(undefined).text).toBe('—')
    const v = resolveVars(
      { af: { pool: 'airfields', require: ['taxiways'], where: { id: 'creech' } } },
      env('creech-fest'),
    )
    expect(v.af.fields!.name.text).toBe('Creech')
    expect(v.af.fields!.taxi.text).toBe('—')
  })

  it('Platzrunden-Beispiel: Rollwege zur Bahn der Zeichnung', () => {
    const gwangju = field('gwangju')
    for (const [end, route] of [
      ['04L', 'Golf, Bravo'],
      ['22R', 'Golf, Echo'],
    ]) {
      const x = patternExample(
        {
          pos: 'parking',
          variant: 'rect',
          atc: 'tower',
          airfield: { id: gwangju.id, name: gwangju.name, runways: gwangju.runways },
          layout: { activeEnd: end, side: 'left', approachFrom: 0 },
          exchange: 'g4-flight-taxi',
        },
        env('muster-rollweg'),
      )!
      expect(segmentTexts(x.transmissions).join(' | '), end).toContain(`taxi via ${route}`)
    }
  })
})

describe('Inhalte mit Rollfreigabe', () => {
  /** Ein Rollweg ohne Daten („via —“, „taxiway —“, „über —“, „**—**“) oder doppelt benannt („taxiway taxiway one“). */
  const EMPTY_TAXI = /(via|taxiway|Rollweg|über|auf) —|\*\*—\*\*|taxiway taxiway|Rollweg Rollweg/
  const files = Object.entries(raw).filter(([p]) => /\/content\/(calls|drills|scenarios)\//.test(p))

  it('keine gewürfelten Rollweg-Buchstaben, jeder Weg kommt vom Platz', () => {
    for (const [path, text] of files) {
      expect(text, path).not.toMatch(/oneOf:\s*\[\s*(Alfa|Alpha),\s*Bravo/)
      expect(text, path).not.toMatch(/via \{(?![a-zA-Z]+\.taxi)/)
    }
  })

  it('Funksprüche und Szenarien zeigen über viele Würfe nie „—“ als Rollweg', () => {
    const leer: string[] = []
    for (const x of index.exchanges.values()) {
      if (!usesTaxiways(x.vars)) continue
      for (let i = 0; i < 12; i++) {
        for (const t of segmentTexts(resolveExchange(x, env(`leer${x.id}${i}`)).transmissions)) {
          if (EMPTY_TAXI.test(t)) leer.push(`${x.id}: ${t}`)
        }
      }
    }
    for (const sc of index.scenarios.values()) {
      if (!usesTaxiways(sc.vars)) continue
      for (let i = 0; i < 12; i++) {
        const r = resolveScenario(sc, env(`leer${sc.id}${i}`))
        for (const st of r.steps) {
          for (const t of [
            st.situation ?? '',
            ...segmentTexts([...st.hear, ...st.reply, ...(st.you ? [st.you.transmission] : [])]),
          ]) {
            if (EMPTY_TAXI.test(t)) leer.push(`${sc.id}: ${t}`)
          }
        }
      }
    }
    expect(leer).toEqual([])
  })

  it('Validator: Rollweg-Platzhalter brauchen require: [taxiways], Platzhalter in oneOf nur aus früheren Variablen', () => {
    // Kleiner Testinhalt (test-fixtures/mini-content.ts) mit einer zusätzlichen Datei
    const files = miniContentFiles()
    const drill = (id: string, vars: Record<string, unknown>) => ({
      id,
      type: 'choice',
      prompt: 'taxi via {af.taxi}',
      options: ['a', 'b'],
      answer: 0,
      vars,
    })
    files['content/drills/zz-rollweg.yaml'] = stringify([
      drill('zz-r1', { af: { pool: 'airfields' } }),
      drill('zz-r2', { af: { pool: 'airfields', require: ['taxiways'] } }),
      drill('zz-r3', {
        spot: {
          oneOf: [
            { text: 'am Rollweg {af.taxi.first.letter}', spoken: 'at taxiway {af.taxi.first}' },
          ],
        },
        af: { pool: 'airfields', require: ['taxiways'] },
      }),
    ])
    const errors = buildContentIndex(files)
      .errors.filter((e) => e.file === 'content/drills/zz-rollweg.yaml')
      .map((e) => e.message)
    expect(errors.filter((m) => m.includes('zz-r1')).join('\n')).toContain(
      'braucht af: { pool: airfields, require: [taxiways] }',
    )
    expect(errors.filter((m) => m.includes('zz-r2'))).toEqual([])
    expect(errors.filter((m) => m.includes('zz-r3')).join('\n')).toContain(
      'in oneOf von "spot" muss vorher definiert sein',
    )
  })
})

describe('Platzkarte und Platzskizze', () => {
  it('Platzkarte: Buchstaben des Wegs zur aktiven Bahn, ohne Rollwege keine', () => {
    const letters = (html: string) =>
      [...html.matchAll(/>([A-Z])<\/text>/g)].map((m) => m[1]).filter((l) => l !== 'N')
    const gwangju = buildChart('airport', field('gwangju'), {
      rng: createRng('karte-rollweg'),
      runway: '04L',
    })
    expect(gwangju.taxi).toEqual(['Golf', 'Bravo'])
    expect(letters(renderToStaticMarkup(createElement(Chart, { data: gwangju })))).toEqual([
      'G',
      'B',
    ])
    const creech = buildChart('airport', field('creech'), { rng: createRng('karte-rollweg') })
    expect(creech.taxi).toBeUndefined()
    expect(letters(renderToStaticMarkup(createElement(Chart, { data: creech })))).toEqual([])
    // Ziffern-Rollweg: das Schild „1“ im Kästchen
    const dhafra = buildChart('airport', field('al-dhafra'), {
      rng: createRng('karte-rollweg'),
      runway: '13L',
    })
    expect(dhafra.taxi).toEqual(['1'])
    const html = renderToStaticMarkup(createElement(Chart, { data: dhafra }))
    expect(html).toMatch(/width="12" height="10"[^>]*?(?:\/>|><\/rect>)<text[^>]*>1<\/text>/)
  })

  it('Platzkarte: der letzte Buchstabe liegt näher am Anschluss der aktiven Bahn als der erste', () => {
    const pos = (html: string, l: string) => {
      const m = new RegExp(
        `<rect x="([\\d.-]+)" y="([\\d.-]+)"[^>]*?(?:/>|></rect>)<text[^>]*>${l}</text>`,
      ).exec(html)!
      return { x: Number(m[1]), y: Number(m[2]) }
    }
    const kunsan = field('kunsan')
    for (const end of ['18', '36']) {
      const data = buildChart('airport', kunsan, {
        rng: createRng('karte-reihenfolge'),
        runway: end,
      })
      const html = renderToStaticMarkup(createElement(Chart, { data }))
      const [first, last] = [data.taxi![0], data.taxi![data.taxi!.length - 1]].map((n) =>
        pos(html, n.charAt(0)),
      )
      // 18 beginnt im Norden (oben), 36 im Süden (unten)
      if (end === '18') expect(last.y, end).toBeLessThan(first.y)
      else expect(last.y, end).toBeGreaterThan(first.y)
    }
  })

  it('Platzskizze: Buchstaben des Wegs in Rollreihenfolge, frei voneinander und in der Skizze', () => {
    for (const a of withTaxiways) {
      for (const end of departureEnds(a)) {
        const html = renderToStaticMarkup(
          createElement(AirfieldSketch, { sketch: { airfield: a, runway: end } }),
        )
        const labels = [
          ...html.matchAll(/<title>Taxiway (\w+)<\/title><rect x="([\d.-]+)" y="([\d.-]+)"/g),
        ].map((m) => ({
          name: m[1],
          x: Number(m[2]),
          y: Number(m[3]),
        }))
        expect(
          labels.map((l) => l.name),
          `${a.id} ${end}`,
        ).toEqual(a.taxiways![end])
        for (const l of labels) {
          expect(l.x >= 0 && l.x <= 193 && l.y >= 0 && l.y <= 193, `${a.id} ${end} ${l.name}`).toBe(
            true,
          )
        }
        for (let i = 0; i < labels.length; i++) {
          for (let j = i + 1; j < labels.length; j++) {
            const apart =
              Math.abs(labels[i].x - labels[j].x) >= 7 || Math.abs(labels[i].y - labels[j].y) >= 7
            expect(apart, `${a.id} ${end}: ${labels[i].name}/${labels[j].name}`).toBe(true)
          }
        }
      }
    }
    for (const id of OPEN) {
      const html = renderToStaticMarkup(
        createElement(AirfieldSketch, { sketch: { airfield: field(id) } }),
      )
      expect(html, id).not.toContain('<title>Taxiway')
    }
  })
})
