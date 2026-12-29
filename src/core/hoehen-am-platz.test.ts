/**
 * Höhen mit Platzbezug: Übergangshöhe als Eigenschaft von Karte und Platz (Flight Level ab der Übergangsfläche) und
 * VFR-Reiseflughöhen nach der Halbkreisregel (14 CFR 91.159).
 */
import { describe, expect, it } from 'vitest'
import { stringify } from 'yaml'
import { contentResult } from '../content'
import { buildContentIndex } from './content/index'
import { mapSchema, type VarSpec } from './content/schema'
import { createRng } from './random/rng'
import { resolveVars } from './random/vars'
import {
  altitudeValue,
  clearTransitionLayer,
  isVfrCruiseAltitude,
  magneticCourse,
  transitionOf,
  trueCourse,
  vfrCruiseAltitudes,
} from './random/altitude'
import { miniContentFiles } from './test-fixtures/mini-content'

const index = contentResult.index!
const env = (seed: string) => ({
  rng: createRng(seed),
  content: index,
  self: { name: 'Colt', flight: 4, position: 1 },
})
const af = (id: string) => index.airfields.find((a) => a.id === id)!
const at = (id: string): VarSpec => ({ pool: 'airfields', where: { id } })

describe('Übergangshöhe', () => {
  it('Korea: Übergangshöhe 14,000 ft, Übergangsfläche FL140 an jedem KTO-Platz', () => {
    for (const a of index.airfields.filter((x) => x.map === 'kto')) {
      expect(transitionOf(a, index), a.id).toMatchObject({ altitude: 14000, level: 140 })
    }
    // In den USA 18,000 ft; auf den ICAO-Karten ohne belegten Wert keine Angabe
    expect(transitionOf(af('nellis'), index)).toMatchObject({ altitude: 18000, level: 180 })
    expect(transitionOf(af('batumi'), index)).toBeUndefined()
  })

  it('ab der Übergangsfläche Flight Level, darunter Fuß', () => {
    const t = { altitude: 14000, level: 140, source: 'Test' }
    expect(altitudeValue(15000, t)).toMatchObject({
      text: 'FL150',
      spoken: 'flight level one five zero',
      num: 15000,
    })
    expect(altitudeValue(14000, t).text).toBe('FL140')
    expect(altitudeValue(13000, t)).toMatchObject({
      text: '13,000',
      spoken: 'one three thousand',
      num: 13000,
    })
    expect(altitudeValue(15000, t).fields!.feet.text).toBe('15,000')
    expect(altitudeValue(15000, t).fields!.level.text).toBe('yes')
    expect(altitudeValue(13000, t).fields!.level.text).toBe('')
    // Ohne Übergangshöhe bleibt jede Höhe in Fuß
    expect(altitudeValue(25000, undefined).text).toBe('25,000')
  })

  it('Höhen in der Übergangsschicht rücken auf die Übergangsfläche', () => {
    const t = { altitude: 5000, level: 70, source: 'Test' }
    expect(clearTransitionLayer(6000, t)).toBe(7000)
    expect(clearTransitionLayer(5000, t)).toBe(5000)
    expect(altitudeValue(6500, t).text).toBe('FL070')
    expect(altitudeValue(4500, t).text).toBe('4,500')
  })

  it('number: altitude mit airfield würfelt am KTO-Platz ab 14,000 ft Flight Levels', () => {
    let fl = 0
    let feet = 0
    for (let i = 0; i < 40; i++) {
      const v = resolveVars(
        {
          af: at('osan'),
          alt: { number: 'altitude', range: [10000, 16000], step: 1000, airfield: 'af' },
          alt2: { number: 'altitude', range: [10000, 16000], step: 1000 },
        },
        env(`fl${i}`),
      )
      const n = v.alt.num!
      if (n >= 14000) {
        fl++
        expect(v.alt.text).toBe(`FL${n / 100}`)
        expect(v.alt.spoken).toMatch(/^flight level one (four|five|six) zero$/)
      } else {
        feet++
        expect(v.alt.text).toBe(n.toLocaleString('en-US'))
      }
      // Ohne airfield bleibt es bei Fuß
      expect(v.alt2.text).toMatch(/^\d{2},\d{3}$/)
    }
    expect(fl).toBeGreaterThan(0)
    expect(feet).toBeGreaterThan(0)
    // Platz ohne Übergangshöhe: Fuß
    const g = resolveVars(
      {
        af: at('batumi'),
        alt: { number: 'altitude', range: [15000, 16000], step: 1000, airfield: 'af' },
      },
      env('bat'),
    )
    expect(g.alt.text).toMatch(/^1[56],000$/)
  })

  it('Platzfelder ta und tl', () => {
    const v = resolveVars({ af: at('kunsan'), us: at('nellis'), ge: at('kutaisi') }, env('ta'))
    expect(v.af.fields!.ta).toMatchObject({
      text: '14,000',
      spoken: 'one four thousand',
      num: 14000,
    })
    expect(v.af.fields!.tl).toMatchObject({
      text: 'FL140',
      spoken: 'flight level one four zero',
      num: 140,
    })
    expect(v.us.fields!.tl.text).toBe('FL180')
    expect(v.ge.fields!.ta.text).toBe('—')
  })

  it('Schema: Übergangsfläche nicht unter der Übergangshöhe', () => {
    const map = { id: 'x', name: 'X', era: 'modern', phraseology: 'faa' }
    expect(
      mapSchema.safeParse([
        { ...map, transition: { altitude: 14000, level: 140, source: 'Quelle' } },
      ]).success,
    ).toBe(true)
    expect(
      mapSchema.safeParse([
        { ...map, transition: { altitude: 14000, level: 130, source: 'Quelle' } },
      ]).success,
    ).toBe(false)
  })
})

describe('VFR-Halbkreisregel (14 CFR 91.159)', () => {
  it('0–179° ungerade Tausender + 500, 180–359° gerade Tausender + 500', () => {
    expect(isVfrCruiseAltitude(5500, 13)).toBe(true)
    expect(isVfrCruiseAltitude(4500, 13)).toBe(false)
    expect(isVfrCruiseAltitude(4500, 193)).toBe(true)
    expect(isVfrCruiseAltitude(5500, 193)).toBe(false)
    expect(isVfrCruiseAltitude(3500, 0)).toBe(true)
    expect(isVfrCruiseAltitude(6500, 179)).toBe(false)
    expect(isVfrCruiseAltitude(5000, 90)).toBe(false)
    expect(vfrCruiseAltitudes([3500, 7500], 1000, 90)).toEqual([3500, 5500, 7500])
    expect(vfrCruiseAltitudes([3500, 7500], 1000, 270)).toEqual([4500, 6500])
    // Passt im Raster keine Höhe, gilt die nächste passende über der Untergrenze
    expect(vfrCruiseAltitudes([3000, 5000], 1000, 270)).toEqual([4500])
    expect(vfrCruiseAltitudes([3000, 4000], 1000, 90)).toEqual([3500])
  })

  it('missweisender Kurs aus Lage und Missweisung der Karte', () => {
    // Osan → Gwangju: rechtweisend etwa 185°, Missweisung 8° West → missweisend etwa 193°
    const tc = trueCourse(af('osan').pos!, af('gwangju').pos!)
    expect(tc).toBeGreaterThan(180)
    expect(tc).toBeLessThan(190)
    expect(magneticCourse(af('osan'), af('gwangju'), index)).toBe(Math.round(tc + 8) % 360)
    // Gwangju → Osan: missweisend etwa 13°, also Osthälfte
    expect(magneticCourse(af('gwangju'), af('osan'), index)).toBeLessThan(20)
    // Verschiedene Karten oder fehlende Lage: kein Kurs
    expect(magneticCourse(af('osan'), af('nellis'), index)).toBeUndefined()
    expect(magneticCourse({ ...af('osan'), pos: undefined }, af('gwangju'), index)).toBeUndefined()
    // Golf ohne Missweisung: Kurs etwa 37° liegt weit genug von 0° und 180°, er zählt rechtweisend
    expect(magneticCourse(af('al-dhafra'), af('khasab'), index)).toBeGreaterThan(20)
  })

  it('number: altitude mit vfr würfelt nur Höhen nach der Halbkreisregel', () => {
    const spec = (from: string, to: string): Record<string, VarSpec> => ({
      af: at(from),
      dest: at(to),
      alt: { number: 'altitude', range: [3500, 9500], step: 500, vfr: { from: 'af', to: 'dest' } },
    })
    for (let i = 0; i < 30; i++) {
      const south = resolveVars(spec('osan', 'gwangju'), env(`s${i}`))
      expect(Math.floor(south.alt.num! / 1000) % 2, south.alt.text).toBe(0)
      expect(south.alt.num! % 1000).toBe(500)
      expect(south.alt.fields!.course.num).toBeGreaterThanOrEqual(180)
      const north = resolveVars(spec('gwangju', 'osan'), env(`n${i}`))
      expect(Math.floor(north.alt.num! / 1000) % 2, north.alt.text).toBe(1)
      expect(north.alt.num! % 1000).toBe(500)
    }
  })

  it('Validator: airfield bei Höhen, vfr nur mit Flugplatz-Variablen', () => {
    // Kleiner Testinhalt (test-fixtures/mini-content.ts) mit einer zusätzlichen Datei
    const files = miniContentFiles()
    files['content/drills/zz-hoehe.yaml'] = stringify([
      {
        id: 'zz-h1',
        type: 'choice',
        prompt: 'x',
        options: ['a', 'b'],
        answer: 0,
        vars: { af: { pool: 'airfields' }, alt: { number: 'altitude', airfield: 'af' } },
      },
      {
        id: 'zz-h2',
        type: 'choice',
        prompt: 'x',
        options: ['a', 'b'],
        answer: 0,
        vars: { af: { pool: 'airfields' }, h: { number: 'heading', airfield: 'af' } },
      },
      {
        id: 'zz-h3',
        type: 'choice',
        prompt: 'x',
        options: ['a', 'b'],
        answer: 0,
        vars: { alt: { number: 'altitude', airfield: 'nope' } },
      },
      {
        id: 'zz-h4',
        type: 'choice',
        prompt: 'x',
        options: ['a', 'b'],
        answer: 0,
        vars: {
          af: { pool: 'airfields' },
          alt: { number: 'altitude', vfr: { from: 'af', to: 'dest' } },
        },
      },
      {
        id: 'zz-h5',
        type: 'choice',
        prompt: 'x',
        options: ['a', 'b'],
        answer: 0,
        vars: {
          af: { pool: 'airfields' },
          h: { number: 'heading', vfr: { from: 'af', to: 'af' } },
        },
      },
    ])
    const errors = buildContentIndex(files)
      .errors.filter((e) => e.file === 'content/drills/zz-hoehe.yaml')
      .map((e) => e.message)
    expect(errors.filter((m) => m.includes('zz-h1'))).toEqual([])
    expect(errors.join('\n')).toContain('airfield gibt es bei number nur für pressure und altitude')
    expect(errors.join('\n')).toContain(
      'airfield muss eine vorher definierte Flugplatz-Variable sein',
    )
    expect(errors.join('\n')).toContain(
      'vfr "dest" muss eine vorher definierte Flugplatz-Variable sein',
    )
    expect(errors.join('\n')).toContain('vfr gibt es nur bei number: altitude')
  })
})
