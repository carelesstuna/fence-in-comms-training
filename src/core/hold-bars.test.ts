/**
 * Tests für die Haltelinien (Rollhalt vor einer Piste): Hilfsfunktion holdBars und ihr Einsatz im Platzrunden-Schema,
 * in der Platzkarte und in der Platzskizze. Grundlage: FAA AIM 2-3-8 b.1 (Rollhalt auf jedem Rollweg, der eine Piste
 * kreuzt) und AIM 2-3-5 (dort anhalten).
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import {
  distanceToRunway,
  holdBars,
  missingHoldBars,
  segmentDistanceToRunway,
  segmentGap,
  type HoldBar,
  type HoldRunway,
  type Pt,
} from './charts/hold-bars'
import {
  PATTERN_VARIANTS,
  RUNWAY_HALF,
  patternLayout,
  type PatternLayout,
  type PatternSide,
} from './charts/pattern'
import {
  AIRPORT_RUNWAY_HALF,
  airportHeadingLabels,
  airportHoldBars,
  airportLayout,
  airportTaxiways,
} from '../components/chart-geometry'
import { airfieldSketchLayout } from '../components/airfield-sketch-geometry'
import type { ChartData } from './charts/chart'

const index = contentResult.index!
const OPTS = { margin: 3, barHalf: 4, tail: 2 }
const RWY: HoldRunway = { a: { x: 0, y: 0 }, b: { x: 100, y: 0 }, half: 4 }
const len = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y

describe('Haltelinien: holdBars', () => {
  it('setzt an einer Kreuzung beiderseits einen Balken quer zum Rollweg, margin vom Pistenrand', () => {
    const bars = holdBars(
      [
        [
          { x: 50, y: -30 },
          { x: 50, y: 30 },
        ],
      ],
      [RWY],
      OPTS,
    )
    expect(bars).toHaveLength(2)
    for (const b of bars) {
      expect(b.entrance).toBe(false)
      expect(Math.abs(b.at.y)).toBeCloseTo(4 + 3, 3)
      expect(b.at.x).toBeCloseTo(50, 6)
      // quer zum Rollweg, zur Piste hin gerichtet
      expect(Math.abs(b.a.y - b.b.y)).toBeLessThan(1e-9)
      expect(len(b.a, b.b)).toBeCloseTo(8, 6)
      expect(Math.sign(b.toward.y)).toBe(-Math.sign(b.at.y))
    }
    expect(
      missingHoldBars(
        [
          [
            { x: 50, y: -30 },
            { x: 50, y: 30 },
          ],
        ],
        [RWY],
        bars,
      ),
    ).toEqual([])
  })

  it('setzt an einer Einmündung einen Balken', () => {
    const taxi = [
      { x: 30, y: 0 },
      { x: 30, y: 20 },
      { x: 80, y: 20 },
    ]
    const bars = holdBars([taxi], [RWY], OPTS)
    expect(bars).toHaveLength(1)
    expect(bars[0].entrance).toBe(true)
    expect(bars[0].at).toMatchObject({ x: 30 })
    expect(bars[0].at.y).toBeCloseTo(7, 3)
    expect(bars[0].toward.y).toBeCloseTo(-1, 6)
  })

  it('liegt bei schräger Kreuzung weiter draußen – um margin / sin(Winkel), und kein Ende ragt zur Piste', () => {
    const s = Math.SQRT1_2
    const taxi = [
      { x: 20, y: -30 },
      { x: 80, y: 30 },
    ]
    const bars = holdBars([taxi], [RWY], OPTS)
    expect(bars).toHaveLength(2)
    for (const b of bars) {
      // entlang des Rollwegs mindestens (halbe Breite + margin) / sin 45° von der Kreuzung (50, 0)
      expect(len(b.at, { x: 50, y: 0 })).toBeGreaterThanOrEqual((4 + 3) / s - 1e-6)
      expect(segmentDistanceToRunway(b.a, b.b, RWY)).toBeGreaterThanOrEqual(1.5 - 1e-6)
      // quer zum Rollweg
      expect(Math.abs(dot({ x: b.b.x - b.a.x, y: b.b.y - b.a.y }, { x: s, y: s }))).toBeLessThan(
        1e-6,
      )
    }
  })

  it('lässt den Balken weg, wo der Rollweg zu kurz ist – und meldet die Lücke', () => {
    // endet 5 Einheiten neben der Mittellinie: nur 1 vom Pistenrand, kein Platz für die Haltelinie
    const taxi = [
      { x: 50, y: -30 },
      { x: 50, y: 5 },
    ]
    const bars = holdBars([taxi], [RWY], OPTS)
    expect(bars).toHaveLength(1)
    expect(bars[0].at.y).toBeLessThan(0)
    expect(missingHoldBars([taxi], [RWY], bars)).toHaveLength(1)
  })

  it('meldet seitengenau: Kreuzt ein Rollweg dieselbe Piste zweimal, verdeckt keine Kreuzung eine Lücke der anderen', () => {
    // U-förmig: hinunter über die Piste, unten wenden, wieder hinauf
    const taxi = [
      { x: 20, y: -30 },
      { x: 20, y: 30 },
      { x: 80, y: 30 },
      { x: 80, y: -30 },
    ]
    const bars = holdBars([taxi], [RWY], OPTS)
    expect(bars).toHaveLength(4)
    expect(missingHoldBars([taxi], [RWY], bars)).toEqual([])
    // Je ein Balken weg: vor der ersten Kreuzung, zwischen beiden (hinter der ersten, vor der zweiten), hinter der zweiten
    for (const gone of bars) {
      const missing = missingHoldBars(
        [taxi],
        [RWY],
        bars.filter((b) => b !== gone),
      )
      const tag = `ohne Balken bei ${gone.at.x}/${gone.at.y}`
      expect(missing, tag).toHaveLength(1)
      // gemeldet an der Kreuzung, zu der der Balken gehört
      expect(missing[0].at.x, tag).toBeCloseTo(gone.at.x, 6)
    }
    // Beide Balken zwischen den Kreuzungen (unterhalb der Piste) weg: zwei Lücken, auch wenn außen alles steht
    const outside = bars.filter((b) => b.at.y < 0)
    expect(outside).toHaveLength(2)
    expect(missingHoldBars([taxi], [RWY], outside)).toHaveLength(2)
  })

  it('zeichnet nie auf eine Piste und nichts, wo der Rollweg die Piste nicht berührt', () => {
    // zwei Parallelbahnen, zwischen ihnen kein Platz
    const other: HoldRunway = { a: { x: 0, y: 10 }, b: { x: 100, y: 10 }, half: 4 }
    const taxi = [
      { x: 50, y: -30 },
      { x: 50, y: 40 },
    ]
    const bars = holdBars([taxi], [RWY, other], OPTS)
    for (const b of bars)
      for (const r of [RWY, other]) expect(segmentDistanceToRunway(b.a, b.b, r)).toBeGreaterThan(0)
    expect(bars).toHaveLength(2)
    expect(missingHoldBars([taxi], [RWY, other], bars)).toHaveLength(2)
    // am Pistenende vorbei
    expect(
      holdBars(
        [
          [
            { x: 110, y: -30 },
            { x: 110, y: 30 },
          ],
        ],
        [RWY],
        OPTS,
      ),
    ).toEqual([])
  })

  it('misst Abstände zur Piste', () => {
    expect(distanceToRunway({ x: 50, y: 2 }, RWY)).toBe(0)
    expect(distanceToRunway({ x: 50, y: 10 }, RWY)).toBeCloseTo(6)
    expect(distanceToRunway({ x: 103, y: 8 }, RWY)).toBeCloseTo(5)
    expect(segmentDistanceToRunway({ x: 50, y: -10 }, { x: 50, y: 10 }, RWY)).toBe(0)
    expect(segmentDistanceToRunway({ x: -10, y: -10 }, { x: 110, y: -10 }, RWY)).toBeCloseTo(6)
    expect(segmentGap({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: -5 }, { x: 5, y: 5 })).toBe(0)
    expect(
      segmentGap({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 3 }, { x: 10, y: 3 }),
    ).toBeCloseTo(3)
  })
})

// ---------------------------------------------------------------------------
// Platzrunden-Schema
// ---------------------------------------------------------------------------

/** Alle Flugplätze mit mehr als einer Bahn. */
const multi = index.airfields.filter((a) => a.runways.length > 1)
const sides: PatternSide[] = ['left', 'right']

/** Prüfungen, die für jedes Schema gelten. */
function checkPattern(layout: PatternLayout, tag: string) {
  const strips = layout.runways
  // Jede Kreuzung und Einmündung hat ihre Balken
  expect(
    missingHoldBars(layout.taxiwayPoints, strips, layout.holds),
    `${tag}: fehlende Haltelinien`,
  ).toEqual([])
  // Kein Balken liegt auf einer Piste
  for (const h of layout.holds) {
    for (const r of strips) {
      expect(
        segmentDistanceToRunway(h.a, h.b, r),
        `${tag}: Balken auf einer Piste`,
      ).toBeGreaterThan(1)
    }
  }
  // Genau ein Rollhalt vor dem Start, an der aktiven Bahn; das Flugzeug am Rollhalt steht dahinter
  const dep = layout.holds.filter((h) => h.departure)
  expect(dep, `${tag}: Rollhalt vor dem Start`).toHaveLength(1)
  const active = strips.find((r) => r.active)!
  expect(strips[dep[0].runway]).toBe(active)
  const hs = layout.spots.find((s) => s.pos === 'holdshort')!
  const depGap = distanceToRunway(dep[0].at, active)
  expect(distanceToRunway(hs.plane, active), tag).toBeGreaterThan(depGap)
  // … und die Stelle „Rollhalt“ (Antippen) liegt gleich dahinter auf demselben Rollweg: näher am Balken, als sie lang ist
  const spotEnd = hs.points.reduce((a, b) =>
    distanceToRunway(a, active) < distanceToRunway(b, active) ? a : b,
  )
  expect(distanceToRunway(spotEnd, active), tag).toBeGreaterThan(depGap)
  expect(len(spotEnd, dep[0].at), `${tag}: Rollhalt-Stelle am Balken`).toBeLessThan(
    len(hs.points[0], hs.points[1]),
  )
  expect(segmentGap(hs.points[0], hs.points[1], dep[0].at, dep[0].at), tag).toBeLessThan(
    len(hs.points[0], hs.points[1]),
  )
  // Balken überlappen sich nicht, liegen nicht unter Beschriftungen und nicht auf dem Flugzeug einer anderen Stelle
  const labels = [...layout.spots.flatMap((s) => (s.label ? [s.label] : [])), ...layout.numbers]
  layout.holds.forEach((h, i) => {
    for (const o of layout.holds.slice(i + 1))
      expect(segmentGap(h.a, h.b, o.a, o.b), `${tag}: Balken übereinander`).toBeGreaterThan(2)
    for (const lb of labels) {
      const b = lb.box
      const inside = (p: Pt) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h
      expect(inside(h.a) || inside(h.b) || inside(h.at), `${tag}: Balken unter ${lb.text}`).toBe(
        false,
      )
    }
    for (const s of layout.spots) {
      if (!s.ground || s.pos === 'holdshort' || s.pos === 'parking') continue
      expect(segmentGap(h.a, h.b, s.plane, s.plane), `${tag}: Balken an ${s.pos}`).toBeGreaterThan(
        2,
      )
    }
  })
}

describe('Haltelinien im Platzrunden-Schema', () => {
  it('Creech, jede Richtung und Seite: Der Weg zur Piste kreuzt die andere Bahn einmal, mit Haltelinien beiderseits', () => {
    for (const runway of ['08', '26', '13', '31']) {
      for (const side of sides) {
        for (const variant of PATTERN_VARIANTS) {
          const layout = patternLayout({ runways: ['13/31', '08/26'], runway, side, variant })
          const tag = `Creech ${runway} ${side} ${variant}`
          checkPattern(layout, tag)
          expect(layout.runways).toHaveLength(2)
          const otherIndex = layout.runways.findIndex((r) => !r.active)
          const other = layout.runways[otherIndex]
          // Genau eine Kreuzung: zwei Balken, keiner davon an einer Einmündung, beide auf dem Parallelrollweg
          const crossing = layout.holds.filter((h) => h.runway === otherIndex)
          expect(crossing, `${tag}: Kreuzung`).toHaveLength(2)
          expect(
            crossing.every((h) => !h.entrance && h.taxiway === 0),
            tag,
          ).toBe(true)
          // Die Bahn endet nicht unter dem Rollweg, sondern reicht deutlich darüber hinaus
          for (const end of [other.a, other.b]) {
            for (const pts of layout.taxiwayPoints) {
              const gap = Math.min(
                ...pts
                  .slice(1)
                  .map((p, i) => distanceToRunway(end, { a: pts[i], b: p, half: 1.6 })),
              )
              expect(gap, `${tag}: Bahnende am Rollweg`).toBeGreaterThan(8)
            }
          }
          // Kein Rollweg läuft dicht an ihr vorbei, ohne sie zu kreuzen (wie früher der Parallelrollweg)
          for (const pts of layout.taxiwayPoints) {
            const gap = Math.min(
              ...pts.slice(1).map((p, i) => segmentDistanceToRunway(pts[i], p, other)),
            )
            expect(gap === 0 || gap > 6, `${tag}: Rollweg dicht neben der anderen Bahn`).toBe(true)
          }
          // Vorfeld und Bodenpositionen liegen nicht auf ihr
          for (const s of layout.spots.filter(
            (x) => x.ground && x.pos !== 'runway' && x.pos !== 'landed',
          )) {
            expect(
              distanceToRunway(s.plane, other),
              `${tag}: ${s.pos} auf der anderen Bahn`,
            ).toBeGreaterThan(5)
          }
          for (const p of layout.apronPoints)
            expect(distanceToRunway(p, other), tag).toBeGreaterThan(0)
          // Die Flugzeuge am Boden überdecken sich nicht
          const planes = layout.spots.filter((s) => s.ground && s.pos !== 'parking')
          planes.forEach((s, i) => {
            for (const o of planes.slice(i + 1))
              expect(len(s.plane, o.plane), `${tag}: ${s.pos}/${o.pos}`).toBeGreaterThan(12)
          })
        }
      }
    }
  })

  it('Parallelbahn auf der Seite des Vorfelds: Haltelinien beiderseits auf dem Weg zum Vorfeld', () => {
    for (const [runways, runway, side] of [
      [['06L/24R', '06R/24L'], '24L', 'left'],
      [['03L/21R', '03R/21L'], '03R', 'right'],
    ] as const) {
      const layout = patternLayout({ runways, runway, side })
      const tag = `${runway} ${side}`
      checkPattern(layout, tag)
      const otherIndex = layout.runways.findIndex((r) => !r.active)
      const other = layout.runways[otherIndex]
      const onOther = layout.holds.filter((h) => h.runway === otherIndex)
      expect(onOther, tag).toHaveLength(2)
      expect(onOther.every((h) => !h.entrance)).toBe(true)
      // Die Parallelbahn liegt zwischen Parallelrollweg und Vorfeld; das Vorfeld liegt frei dahinter
      for (const p of layout.apronPoints) expect(distanceToRunway(p, other), tag).toBeGreaterThan(3)
      const f = (p: Pt) => {
        const a = layout.runways.find((r) => r.active)!
        const l = len(a.a, a.b)
        return ((p.y - a.a.y) * (a.b.x - a.a.x) - (p.x - a.a.x) * (a.b.y - a.a.y)) / l
      }
      const lat = (p: Pt) => Math.abs(f(p))
      const apronMin = Math.min(...layout.apronPoints.map(lat))
      expect(lat({ x: (other.a.x + other.b.x) / 2, y: (other.a.y + other.b.y) / 2 })).toBeLessThan(
        apronMin,
      )
    }
    // Liegt die Parallelbahn auf der Seite der Runde, kreuzt kein Rollweg sie
    const layout = patternLayout({ runways: ['06L/24R', '06R/24L'], runway: '24L', side: 'right' })
    checkPattern(layout, '24L right')
    expect(layout.holds.filter((h) => !layout.runways[h.runway].active)).toEqual([])
  })

  it('alle Plätze mit mehreren Bahnen, jede Richtung und Seite: keine Kreuzung ohne Haltelinie', () => {
    expect(multi.length).toBeGreaterThanOrEqual(9)
    let crossings = 0
    for (const a of multi) {
      for (const runway of a.runways.flatMap((p) => p.split('/'))) {
        for (const side of sides) {
          for (const variant of PATTERN_VARIANTS) {
            const layout = patternLayout({ runways: a.runways, runway, side, variant })
            checkPattern(layout, `${a.id} ${runway} ${side} ${variant}`)
            crossings += layout.holds.filter((h) => !layout.runways[h.runway].active).length
          }
        }
      }
    }
    // Es gibt Kreuzungen mit anderen Bahnen – und sie haben ihre Balken
    expect(crossings).toBeGreaterThan(0)
  })

  it('eine Bahn, jede Richtung: Rollhalt vor dem Start und am Schnellabrollweg', () => {
    for (let n = 1; n <= 36; n++) {
      const end = String(n).padStart(2, '0')
      const opp = String(((n + 17) % 36) + 1).padStart(2, '0')
      for (const side of sides) {
        const layout = patternLayout({ runways: [`${end}/${opp}`], runway: end, side })
        checkPattern(layout, `${end} ${side}`)
        expect(layout.holds).toHaveLength(2)
        expect(layout.holdLines).toHaveLength(2)
        expect(layout.runways[0].half).toBe(RUNWAY_HALF.active)
      }
    }
  })
})

// ---------------------------------------------------------------------------
// Platzkarte und Platzskizze
// ---------------------------------------------------------------------------

const chartOf = (runways: string[], activeEnd: string): ChartData => ({
  kind: 'airport',
  name: 'Test',
  runways,
  activeEnd,
  freqs: [],
  freqSource: 'sim',
})

describe('Haltelinien in Platzkarte und Platzskizze', () => {
  it('Platzkarte: jede Kreuzung und Einmündung mit Haltelinie, nie auf einer Bahn, Kurs-Text frei', () => {
    for (const a of index.airfields) {
      for (const end of a.runways.flatMap((p) => p.split('/'))) {
        const data = chartOf(a.runways, end)
        const { rw } = airportLayout(data)
        const strips = rw.map((r) => ({ a: r.a, b: r.b, half: AIRPORT_RUNWAY_HALF }))
        const bars: HoldBar[] = airportHoldBars(data)
        const tag = `${a.id} ${end}`
        expect(missingHoldBars(airportTaxiways(data), strips, bars), tag).toEqual([])
        // An beiden Enden der aktiven Bahn ein Rollhalt
        expect(bars.filter((b) => b.entrance).length, tag).toBe(2)
        for (const b of bars)
          for (const r of strips)
            expect(segmentDistanceToRunway(b.a, b.b, r), tag).toBeGreaterThan(1)
        // Kurs-Text nicht auf einer Haltelinie
        for (const p of airportHeadingLabels(data)) {
          for (const b of bars) {
            const inBox = (q: Pt) => Math.abs(q.x - p.x) < 8 && Math.abs(q.y - p.y) < 3.5
            expect(inBox(b.a) || inBox(b.b) || inBox(b.at), `${tag}: Kurs auf Haltelinie`).toBe(
              false,
            )
          }
        }
      }
    }
    // Creech: Der Parallelrollweg kreuzt die andere Bahn – mit Balken beiderseits
    const creech = airportHoldBars(chartOf(['13/31', '08/26'], '08'))
    expect(creech.filter((b) => !b.entrance)).toHaveLength(2)
    // Parallelbahnen: Die Verbindungen kreuzen die äußere Bahn und münden in die innere
    const par = airportHoldBars(chartOf(['06L/24R', '06R/24L'], '24L'))
    expect(par).toHaveLength(6)
  })

  it('Platzskizze: Rollhalt vor der aktiven Bahn, Kreuzungen mit Haltelinien, Flugzeug nie auf einer Bahn', () => {
    for (const a of index.airfields) {
      for (const runway of a.runways.flatMap((p) => p.split('/'))) {
        const l = airfieldSketchLayout({ airfield: a, runway })
        const strips = l.rwys.map((r) => ({ a: r.a, b: r.b, half: 3.5 }))
        const tag = `${a.id} ${runway}`
        expect(missingHoldBars([l.taxiway], strips, l.holds), tag).toEqual([])
        expect(
          l.holds.filter((h) => h.entrance),
          tag,
        ).toHaveLength(1)
        for (const h of l.holds)
          for (const r of strips)
            expect(segmentDistanceToRunway(h.a, h.b, r), tag).toBeGreaterThan(1)
        for (const pos of ['parking', 'taxi', 'holdshort'] as const) {
          for (const r of strips)
            expect(distanceToRunway(l.positions[pos], r), `${tag}: ${pos}`).toBeGreaterThan(3)
        }
      }
    }
    // Die aktive Bahn ist die gezeichnete – auch beim zweiten Ende einer Parallelbahn (früher lag 24L auf 24R)
    const l = airfieldSketchLayout({
      airfield: { name: 'x', runways: ['06L/24R', '06R/24L'] } as never,
      runway: '24L',
    })
    expect(l.active.ends).toEqual(['06R', '24L'])
    const threshold = l.active.b
    expect(len(l.positions.runway, threshold)).toBeLessThan(10)
  })
})
