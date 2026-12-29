/**
 * Falcon BMS und Korea: fester Comm Plan je Rolle (Start-, Ziel-, Ausweichplatz), Ziel-ATIS und Approach mit
 * demselben Luftdruck, Skizze des Zielplatzes im Anflug, Anlassen ohne Freigabe, Flight Levels ab FL140,
 * VFR-Reiseflughöhen nach der Halbkreisregel und die Beschriftung der Anflugkarten.
 */
import { createElement, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { Chart } from '../components/Chart'
import { approachNotes } from '../components/chart-notes'
import {
  buildChart,
  chartFooter,
  fixLabel,
  profileAngleLabel,
  straightInLabel,
  thresholdLabel,
  type ChartData,
} from './charts/chart'
import type { Drill, Scenario, VarSpec } from './content/schema'
import { resolveDrill, resolveScenario } from './drills/resolve'
import type { ResolvedScenario } from './drills/types'
import { isVfrCruiseAltitude, magneticCourse } from './random/altitude'
import { createRng } from './random/rng'
import { resolveVars } from './random/vars'
import { scoreCall } from './scoring/score'
import { checkTune } from './scoring/tune'
import { pickContent as pick } from './content/test-files'

const index = contentResult.index!
const env = (seed: string) => ({
  rng: createRng(seed),
  content: index,
  self: { name: 'Colt', flight: 4, position: 1 },
})
const af = (id: string) => index.airfields.find((a) => a.id === id)!
const at = (id: string): VarSpec => ({ pool: 'airfields', where: { id } })
const raw = pick((p) => p.endsWith('.md'))

/** Szenario mit festen Plätzen (die übrigen vars bleiben in ihrer Reihenfolge). */
function pinned(id: string, places: Record<string, string>): Scenario {
  const sc = index.scenarios.get(id)!
  const vars = { ...sc.vars }
  for (const [k, airfield] of Object.entries(places)) vars[k] = at(airfield)
  return { ...sc, vars }
}
const tuneOf = (r: ResolvedScenario, name: string) =>
  r.steps.find((s) => s.tune?.name === name)!.tune!
const html = (data: ChartData) => renderToStaticMarkup(createElement(Chart, { data }))
const noteHtml = (data: ChartData, id: string) =>
  renderToStaticMarkup(createElement(Fragment, null, approachNotes(data)[id].body))

// ---------------------------------------------------------------------------
// Comm Plan
// ---------------------------------------------------------------------------

describe('BMS-Comm-Plan je Rolle', () => {
  const chOf = (
    plan: { fields?: Record<string, { fields?: Record<string, { text: string }> }> },
    key: string,
  ) => plan.fields![key].fields!.channel.text
  const presetOf = (
    plan: { fields?: Record<string, { fields?: Record<string, { text: string }> }> },
    key: string,
  ) => plan.fields![key].fields!.preset.text

  it('Startplatz 2/3/4, Zielplatz 7/8/9 mit ATIS auf VHF 7, Ausweichplatz 10/11/12', () => {
    const v = resolveVars(
      {
        a: at('osan'),
        b: at('gwangju'),
        c: at('kunsan'),
        cp: { commplan: true, airfield: 'a' },
        cpb: { commplan: true, airfield: 'b' },
        cpc: { commplan: true, airfield: 'c' },
      },
      env('rollen'),
    )
    expect([
      chOf(v.cp, 'ground'),
      chOf(v.cp, 'tower'),
      chOf(v.cp, 'departure'),
      chOf(v.cp, 'atis'),
    ]).toEqual(['2', '3', '4', '2'])
    expect([
      chOf(v.cpb, 'approach'),
      chOf(v.cpb, 'tower'),
      chOf(v.cpb, 'ground'),
      chOf(v.cpb, 'atis'),
    ]).toEqual(['7', '8', '9', '7'])
    expect(v.cpb.fields!.atis.fields!.band.text).toBe('VHF')
    expect([
      chOf(v.cpc, 'approach'),
      chOf(v.cpc, 'tower'),
      chOf(v.cpc, 'ground'),
      chOf(v.cpc, 'atis'),
    ]).toEqual(['10', '11', '12', '10'])
    // Der feste Kanal steht auch als `preset` bereit
    expect(presetOf(v.cpb, 'tower')).toBe('8')
  })

  it('Ziel- und Ausweichplatz stehen mit Namen im Comm Plan des Startplatzes (wie im DTC)', () => {
    const v = resolveVars(
      {
        a: at('osan'),
        b: at('gwangju'),
        c: at('kunsan'),
        cp: { commplan: true, airfield: 'a' },
        cpb: { commplan: true, airfield: 'b' },
        cpc: { commplan: true, airfield: 'c' },
      },
      env('dtc'),
    )
    const st = (k: string) => v.cp.fields![k].fields!
    expect(st('arrivalApproach').name.text).toBe('Gwangju Approach')
    expect(st('arrivalApproach').channel.text).toBe('7')
    expect(st('arrivalApproach').freq.text).toBe(v.cpb.fields!.approach.fields!.freq.text)
    expect(st('arrivalAtis').name.text).toBe('Gwangju ATIS (VHF)')
    expect(st('alternateTower').channel.text).toBe('11')
  })

  it('ist der Zielplatz der Startplatz, gelten dessen Presets', () => {
    const v = resolveVars(
      {
        a: at('osan'),
        b: at('osan'),
        cp: { commplan: true, airfield: 'a' },
        cpb: { commplan: true, airfield: 'b' },
      },
      env('rueck'),
    )
    expect([chOf(v.cpb, 'ground'), chOf(v.cpb, 'tower'), chOf(v.cpb, 'approach')]).toEqual([
      '2',
      '3',
      '4',
    ])
    expect(v.cp.fields!.arrivalTower).toBeUndefined()
  })

  it('außerhalb von BMS kein festes Preset und keine Zielplatz-Stellen im Comm Plan', () => {
    const v = resolveVars(
      {
        a: at('batumi'),
        b: at('kutaisi'),
        cp: { commplan: true, airfield: 'a' },
        cpb: { commplan: true, airfield: 'b' },
      },
      env('dcs'),
    )
    expect(presetOf(v.cpb, 'tower')).toBe('')
    expect(presetOf(v.cp, 'tower')).toBe('')
    expect(v.cp.fields!.arrivalTower).toBeUndefined()
  })
})

describe('Szenarien mit Zielplatz in BMS', () => {
  it('Von A nach B: Kanal 7 erreicht Approach am Ziel, 8 den Tower, 9 Ground, VHF 7 die ATIS', () => {
    for (let i = 0; i < 5; i++) {
      const r = resolveScenario(
        pinned('g2-s1-von-a-nach-b', { af: 'osan', dest: 'gwangju' }),
        env(`g2-kto-${i}`),
      )
      for (const [name, ch] of [
        ['Gwangju Approach', '7'],
        ['Gwangju Tower', '8'],
        ['Gwangju Ground', '9'],
        ['Gwangju ATIS', '7'],
      ]) {
        const t = tuneOf(r, name)
        expect(t.channel, name).toBe(ch)
        expect(checkTune(`Kanal ${ch}`, t, r.stations).correct, name).toBe(true)
      }
      // Kanal 4 ist Departure des Startplatzes, nicht Approach am Ziel
      expect(checkTune('Kanal 4', tuneOf(r, 'Gwangju Approach'), r.stations).correct).toBe(false)
      const kb = r.kneeboard!.stations
      expect(kb).toContainEqual(expect.objectContaining({ name: 'Gwangju Approach', channel: '7' }))
      expect(kb).toContainEqual(expect.objectContaining({ name: 'Gwangju Tower', channel: '8' }))
      expect(kb).toContainEqual(expect.objectContaining({ name: 'Gwangju Ground', channel: '9' }))
      expect(r.kneeboard!.where?.bms).toContain('UHF 7 Approach, 8 Tower, 9 Ground')
      expect(r.kneeboard!.where?.bms).not.toMatch(/an jedem Platz/)
    }
  })

  it('IFR-Verband und Verbandsflüge: Ziel-Tower auf Kanal 8', () => {
    for (const id of ['g5-s1-ifr-verband', 'g4-s1-verband-two', 'g4-s2-verband-lead']) {
      const r = resolveScenario(pinned(id, { af: 'osan', dest: 'gwangju' }), env(`${id}-kto`))
      const t = tuneOf(r, 'Gwangju Tower')
      expect(t.channel, id).toBe('8')
      expect(checkTune('Kanal 8', t, r.stations).correct, id).toBe(true)
    }
  })

  it('in DCS fragt die App am Zielplatz nur die Frequenz ab – die Comm Card nennt dort keinen Kanal', () => {
    const r = resolveScenario(
      pinned('g2-s1-von-a-nach-b', { af: 'batumi', dest: 'kutaisi' }),
      env('g2-dcs'),
    )
    const t = tuneOf(r, 'Kutaisi Tower')
    expect(t.channel).toBeFalsy()
    expect(checkTune(t.freq, t, r.stations).correct).toBe(true)
    expect(r.kneeboard!.stations.some((s) => s.name.startsWith('Kutaisi'))).toBe(false)
  })

  it('Notfälle am Zielplatz: Approach auf 7, Tower auf 8', () => {
    for (const id of ['g3-s1-treibstoff', 'g3-s2-funkausfall', 'g3-s3-triebwerk', 'g3-s4-relais']) {
      const r = resolveScenario(pinned(id, { af: 'osan', dest: 'gwangju' }), env(`${id}-kto`))
      const tunes = r.steps.flatMap((s) => (s.tune ? [s.tune] : []))
      expect(tunes.length, id).toBeGreaterThan(0)
      for (const t of tunes) {
        const want = t.name.endsWith('Approach') ? '7' : t.name.endsWith('Tower') ? '8' : '9'
        expect(t.channel, `${id}: ${t.name}`).toBe(want)
        expect(r.kneeboard!.stations).toContainEqual(
          expect.objectContaining({ freq: t.freq, channel: want }),
        )
      }
    }
  })

  it('am Zielplatz nennen Approach und ATIS denselben Luftdruck', () => {
    const pressure = (texts: string[]) => texts.find((t) => /^(altimeter|QNH) /.test(t))
    for (let i = 0; i < 20; i++) {
      const r = resolveScenario(index.scenarios.get('g2-s1-von-a-nach-b')!, env(`g2-druck-${i}`))
      const approach = r.steps.find((s) => s.tune?.name.endsWith(' Approach'))!
      const atis = r.steps.filter((s) => s.tune?.name.endsWith(' ATIS'))[1]
      const fromApproach = pressure(approach.reply.flatMap((t) => t.segments.map((s) => s.text)))
      const fromAtis = pressure(atis.hear.flatMap((t) => t.segments.map((s) => s.text)))
      expect(fromApproach, `Seed ${i}`).toBeDefined()
      expect(fromApproach, `Seed ${i}`).toBe(fromAtis)
    }
  })

  it('IFR-Verband: ab der Ziel-ATIS zeigt die Skizze den Zielplatz mit der Bahn der Anflugkarte', () => {
    for (let i = 0; i < 5; i++) {
      const r = resolveScenario(
        pinned('g5-s1-ifr-verband', { af: 'osan', dest: 'gwangju' }),
        env(`g5-skizze-${i}`),
      )
      const runway = r.kneeboard!.chart!.approach!.runway
      const first = r.steps.findIndex((s) => s.tune?.name === 'Gwangju ATIS')
      expect(first).toBeGreaterThan(0)
      for (let k = first; k < r.steps.length; k++) {
        // wie im Player: die letzte Skizze bis zu diesem Schritt, sonst die des Szenarios
        const sketch =
          [...r.steps.slice(0, k + 1)].reverse().find((s) => s.sketch)?.sketch ?? r.sketch
        expect(sketch?.airfield.id, `${r.steps[k].stage}`).toBe('gwangju')
        expect(sketch?.runway, `${r.steps[k].stage}`).toBe(runway)
      }
    }
  })
})

// ---------------------------------------------------------------------------
// Anlassen
// ---------------------------------------------------------------------------

describe('Kaltstart: Anlassen ohne Freigabe in BMS', () => {
  const requestCall = (airfield: string) => {
    const r = resolveScenario(pinned('m3-s1-kaltstart', { af: airfield }), env(`m3-${airfield}`))
    const step = r.steps.find((s) => s.tune?.name.endsWith(' Ground'))!
    return step.you!.transmission.segments
  }
  const asked = (segments: ReturnType<typeof requestCall>, request: string) =>
    segments
      .filter((s) => !s.optional)
      .map((s) => (s.role === 'request' ? request : s.text))
      .join(', ')

  it('an einem BMS-Platz zählt „request taxi“ wie „request startup“', () => {
    const segments = requestCall('osan')
    expect(segments.filter((s) => s.role === 'request')).toHaveLength(1)
    expect(scoreCall(asked(segments, 'request taxi'), segments).correct).toBe(true)
    expect(scoreCall(asked(segments, 'request startup'), segments).correct).toBe(true)
    expect(segments.find((s) => s.role === 'request')!.note).toContain('Falcon BMS')
  })

  it('anderswo bleibt es bei der Anlassfreigabe', () => {
    const segments = requestCall('batumi')
    expect(segments.filter((s) => s.role === 'request')).toHaveLength(1)
    expect(scoreCall(asked(segments, 'request taxi'), segments).correct).toBe(false)
    expect(scoreCall(asked(segments, 'request startup'), segments).correct).toBe(true)
  })

  it('Anlassen heißt Anlassfreigabe, nicht Startfreigabe (die gibt der Tower)', () => {
    expect(index.exchanges.get('m3-crew-chief-start')!.context).toContain('Anlassfreigabe')
    expect(index.exchanges.get('m3-crew-chief-start')!.context).not.toContain('Startfreigabe')
    const lesson = raw['/content/lessons/g2/06-crew-chief.md']
    expect(lesson).not.toContain('Startfreigabe')
    expect(lesson).toMatch(/:::sim\{sim=bms\}\nFalcon BMS kennt keine Anlassfreigabe/)
  })
})

// ---------------------------------------------------------------------------
// Platzinfos: ein Beispiel je Sim
// ---------------------------------------------------------------------------

describe('Platzinfos in deiner Sim', () => {
  const lesson = raw['/content/lessons/g2/03-platzinfos-sim.md']
  const box = (sim: string) =>
    lesson.match(new RegExp(String.raw`:::sim\{sim=${sim}\}\n(?!\*\*)([\s\S]*?)\n:::`))?.[1] ?? ''
  // Lektionstext ist deutsch: Dezimalkomma
  const mhz = (n: number | undefined) => (n === undefined ? '—' : n.toFixed(1).replace('.', ','))

  it('BMS-Beispiel Daegu mit den Werten der BMS-Platzdaten', () => {
    const daegu = af('daegu')
    const text = box('bms')
    expect(text).toContain('Daegu')
    expect(text).toContain(mhz(daegu.atc.uhf))
    expect(text).toContain(mhz(daegu.freqs?.approach))
  })

  it('DCS-Beispiel Kutaisi mit echten und DCS-Frequenzen aus den Platzdaten', () => {
    const kutaisi = af('kutaisi')
    const text = box('dcs')
    expect(text).toContain('Kutaisi')
    for (const f of [
      kutaisi.realFreqs?.tower,
      kutaisi.realFreqs?.approach,
      kutaisi.atc.vhf,
      kutaisi.atc.uhf,
    ])
      expect(text).toContain(mhz(f))
  })

  it('auch IL-2 hat ein Beispiel', () => {
    expect(box('il2')).toContain('Briefing')
  })
})

// ---------------------------------------------------------------------------
// Flight Levels in Korea
// ---------------------------------------------------------------------------

describe('Flight Levels ab FL140 in Korea', () => {
  it('Erstanruf bei RAPCON: in Korea ab 14.000 ft als Flight Level', () => {
    const call = index.exchanges.get('g5-rapcon-checkin')!
    let fl = 0
    for (let i = 0; i < 30; i++) {
      const v = resolveVars({ ...call.vars, af: at('osan') }, env(`rapcon-${i}`))
      if (v.alt.num! >= 14000) {
        fl++
        expect(v.alt.text).toMatch(/^FL1[4-6]0$/)
      } else expect(v.alt.text).toMatch(/^1[0-3],000$/)
    }
    expect(fl).toBeGreaterThan(0)
  })

  it('Sinkflug mit Luftdruck: die Höhe liegt auch in Korea unter der Übergangshöhe', () => {
    const call = index.exchanges.get('g5-center-descent')!
    for (let i = 0; i < 30; i++) {
      const v = resolveVars(
        { ...call.vars, af: at('osan'), dest: at('gwangju') },
        env(`descent-${i}`),
      )
      expect(v.dalt.num!).toBeLessThan(14000)
      expect(v.dalt.fields!.level.text).toBe('')
    }
  })

  it('angels beim AWACS, bei Approach in Korea ab 14.000 ft „flight level …“', () => {
    const d = index.drills.get('g5-rapcon-par-angels')!
    const at2 = (id: string) =>
      ({
        ...d,
        vars: { ...(d as Drill & { vars: Record<string, VarSpec> }).vars, af: at(id) },
      }) as Drill
    let fl = 0
    for (let i = 0; i < 30; i++) {
      const r = resolveDrill(at2('osan'), env(`angels-${i}`)) as {
        prompt: string
        accept: string[]
      }
      if (r.accept[0].startsWith('flight level')) {
        fl++
        expect(r.accept[0]).toMatch(/^flight level one (four|five|six|seven) zero$/)
      } else expect(r.accept[0]).toMatch(/^one (zero|one|two|three) thousand$/)
      expect(r.prompt).toMatch(/angels one/)
    }
    expect(fl).toBeGreaterThan(0)
    for (let i = 0; i < 10; i++) {
      const r = resolveDrill(at2('nellis'), env(`angels-us-${i}`)) as { accept: string[] }
      expect(r.accept[0]).toMatch(/thousand$/)
    }
  })

  it('Abflug nach Instrumenten: die Lektion nennt die Übergangshöhe in Korea mit Fundstelle', () => {
    const lesson = raw['/content/lessons/g5/02-abflug.md']
    expect(lesson).toMatch(
      /Korea \(Falcon BMS\):\*\* Übergangshöhe \*\*14\.000 ft\*\*, Übergangsfläche \*\*FL 140\*\*/,
    )
    expect(lesson).toContain('Comms & Nav Book 4.38.2, S. 80')
  })
})

// ---------------------------------------------------------------------------
// VFR-Reiseflughöhen
// ---------------------------------------------------------------------------

describe('VFR-Reiseflughöhen nach der Halbkreisregel', () => {
  const cases: {
    name: string
    vars: Record<string, VarSpec>
    alt: string
    feet?: (v: ReturnType<typeof resolveVars>) => number
  }[] = [
    { name: 'g2-s1', vars: index.scenarios.get('g2-s1-von-a-nach-b')!.vars!, alt: 'alt' },
    { name: 'g2-ff-request', vars: index.exchanges.get('g2-ff-request')!.vars!, alt: 'alt' },
    { name: 'g2-ff-handoff', vars: index.exchanges.get('g2-ff-handoff')!.vars!, alt: 'alt' },
    { name: 'g3-lost-pan', vars: index.exchanges.get('g3-lost-pan')!.vars!, alt: 'alt' },
    { name: 'g3-s1', vars: index.scenarios.get('g3-s1-treibstoff')!.vars!, alt: 'alt' },
    { name: 'g3-s4', vars: index.scenarios.get('g3-s4-relais')!.vars!, alt: 'alt' },
    {
      name: 'g4-s1',
      vars: index.scenarios.get('g4-s1-verband-two')!.vars!,
      alt: 'crAlt',
      feet: (v) => Math.round(v.cruise.num! * 1000),
    },
    {
      name: 'g4-s2',
      vars: index.scenarios.get('g4-s2-verband-lead')!.vars!,
      alt: 'crAlt',
      feet: (v) => Math.round(v.cruise.num! * 1000),
    },
  ]

  it('mit bekanntem Kurs passt die Höhe zur Kurshälfte und liegt mindestens 2.000 ft über beiden Plätzen', () => {
    for (const c of cases) {
      let withCourse = 0
      for (let i = 0; i < 30; i++) {
        const v = resolveVars(c.vars, env(`vfr-${c.name}-${i}`))
        const from = v.af.data as Parameters<typeof magneticCourse>[0]
        const to = v.dest.data as Parameters<typeof magneticCourse>[0]
        const ft = v[c.alt].num!
        if (c.feet) expect(c.feet(v), c.name).toBe(ft)
        const course = magneticCourse(from, to, index)
        if (course === undefined) continue
        withCourse++
        expect(isVfrCruiseAltitude(ft, course), `${c.name}: ${ft} ft auf Kurs ${course}°`).toBe(
          true,
        )
        expect(ft, c.name).toBeGreaterThanOrEqual(
          Math.max(from.elevationFt ?? 0, to.elevationFt ?? 0) + 2000,
        )
      }
      expect(withCourse, c.name).toBeGreaterThan(0)
    }
  })
})

// ---------------------------------------------------------------------------
// Anflugkarten
// ---------------------------------------------------------------------------

describe('Anflugkarte: Beschriftung nach Herkunft und Art', () => {
  const daeguVor = () =>
    buildChart('approach', af('daegu'), { rng: createRng('vor'), runway: '31R' })
  const invented = () => buildChart('approach', af('batumi'), { rng: createRng('erf') })

  it('Fußzeile nennt die Herkunft der Anflugwerte', () => {
    expect(html(daeguVor())).toContain(chartFooter('sim', 'published'))
    expect(html(invented())).toContain(chartFooter('sim', 'invented'))
    // Platzkarten bleiben ohne Anflugwerte
    expect(html(buildChart('airport', af('daegu'), { rng: createRng('apt') }))).toContain(
      `${chartFooter('sim')}</text>`,
    )
  })

  it('Minima-Zeile nach der Art des Anflugs: S-VOR/DME, S-ILS, S-TACAN', () => {
    const vor = daeguVor()
    expect(vor.approach!.type).toBe('VOR/DME')
    expect(straightInLabel(vor.approach!)).toBe('S-VOR/DME 31R')
    expect(html(vor)).toContain('S-VOR/DME 31R')
    expect(html(vor)).not.toContain('S-TACAN')
  })

  it('3°-Winkel und TCH 50 nur bei erfundenen Anflügen', () => {
    const vor = daeguVor()
    expect(profileAngleLabel(vor.approach!)).toBeUndefined()
    expect(thresholdLabel(vor.approach!)).toBe('RWY 31R')
    expect(html(vor)).not.toContain('3.00°')
    expect(html(vor)).not.toContain('TCH 50')
    const inv = invented()
    expect(html(inv)).toContain(profileAngleLabel(inv.approach!)!)
    expect(html(inv)).toContain('TCH 50')
  })

  it('Draufsicht nennt IAF und FAF beim Namen, wenn die Karte sie nennt', () => {
    const vor = daeguVor()
    expect(fixLabel('IAF', vor.approach!.iafFix)).toBe('IAF UKBAT DOC D15')
    expect(html(vor)).toContain('IAF UKBAT DOC D15')
    expect(html(vor)).toContain('FAF DOC D8')
    expect(fixLabel('FAF', undefined)).toBe('FAF')
  })

  it('Erklärkärtchen: Fehlanflug aus dem Text der Karte, Fixnamen, kein 3°-Gleitpfad bei veröffentlichten Nichtpräzisionsanflügen', () => {
    const vor = daeguVor()
    const missed = noteHtml(vor, 'head-missed')
    expect(missed).toContain(vor.approach!.missedText)
    expect(missed).not.toMatch(/zum TACAN|zum IAF/)
    const plan = noteHtml(vor, 'plan')
    expect(plan).toContain('UKBAT DOC D15')
    expect(plan).toContain('DOC D8')
    expect(noteHtml(vor, 'profile')).not.toContain('3°')
    expect(noteHtml(invented(), 'profile')).toContain('3°-Gleitpfad')
  })
})
