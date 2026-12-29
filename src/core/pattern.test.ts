/**
 * Tests für das Platzrunden-Schema: Positionen je Variante, Texte, Lage der Abschnitte zur aktiven Piste,
 * Links-/Rechtsrunde, Overhead-Runde, Einpassen in die viewBox, Trefferflächen und die vorab gerechneten Lagen
 * kreuzender Bahnen.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { segmentDistanceToRunway } from './charts/hold-bars'
import {
  GROUND_POSITIONS,
  HIT_WIDTH,
  PATTERN_ATC,
  PATTERN_PLACEHOLDERS,
  PATTERN_PLACES,
  PATTERN_POSITIONS,
  PATTERN_VARIANTS,
  VARIANT_POSITIONS,
  activeRunway,
  choosePlaces,
  compass8,
  fillPatternCall,
  isPatternPos,
  patternLayout,
  patternMeta,
  patternPlaceKey,
  patternRadio,
  patternText,
  patternVars,
  runwayHeading,
  type PatternLayout,
  type PatternOptions,
  type PatternPos,
  type PatternSide,
  type PatternSpot,
  type Pt,
} from './charts/pattern'

const index = contentResult.index!
/** Erklärungen, Beispiel-Ansagen und Rundenhöhen aus content/sketches/pattern.yaml. */
const texts = index.sketches.pattern!

/** Bezugssystem der aktiven Piste: Mitte, Startrichtung, Normale nach links. */
function frame(layout: PatternLayout) {
  const rw = layout.runways.find((r) => r.active)!
  const c = { x: (rw.a.x + rw.b.x) / 2, y: (rw.a.y + rw.b.y) / 2 }
  const len = Math.hypot(rw.b.x - rw.a.x, rw.b.y - rw.a.y)
  const d = { x: (rw.b.x - rw.a.x) / len, y: (rw.b.y - rw.a.y) / len }
  const left = { x: d.y, y: -d.x }
  return {
    half: len / 2,
    /** Abstand entlang der Startrichtung von der Pistenmitte */
    along: (p: Pt) => (p.x - c.x) * d.x + (p.y - c.y) * d.y,
    /** seitlicher Abstand, positiv = links der Startrichtung */
    lateral: (p: Pt) => (p.x - c.x) * left.x + (p.y - c.y) * left.y,
  }
}

const spot = (layout: PatternLayout, pos: PatternPos) => {
  const s = layout.spots.find((x) => x.pos === pos)
  if (!s) throw new Error(`${pos} fehlt`)
  return s
}
const norm = (h: number) => ((h % 360) + 360) % 360
const turnFrom = (heading: number, delta: number) => norm(heading + delta)
const first = (pts: Pt[]) => pts[0]
const last = (pts: Pt[]) => pts[pts.length - 1]
const mid = (a: Pt, b: Pt) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
/** Punkte alle 1,5 Einheiten entlang einer Punktfolge. */
function sample(pts: Pt[]): Pt[] {
  const out: Pt[] = []
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const n = Math.max(1, Math.ceil(dist(a, b) / 1.5))
    for (let k = 0; k <= n; k++)
      out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n })
  }
  return out
}
const sides: PatternSide[] = ['left', 'right']

/** Jedes Schema der Flugplätze aus den Inhalten: jede Piste, Seite und Variante. */
function contentSchemas(filter: (runways: readonly string[]) => boolean = () => true) {
  const out: { opts: PatternOptions; tag: string }[] = []
  for (const a of index.airfields.filter((x) => filter(x.runways))) {
    for (const runway of a.runways.flatMap((p) => p.split('/'))) {
      for (const side of sides) {
        for (const variant of PATTERN_VARIANTS) {
          out.push({
            opts: { runways: a.runways, runway, side, variant },
            tag: `${a.id} ${runway} ${side} ${variant}`,
          })
        }
      }
    }
  }
  return out
}

/** Zwei Bahnpaare liegen parallel. */
const parallel = (a: string, b: string) =>
  runwayHeading(a.split('/')[0]) % 180 === runwayHeading(b.split('/')[0]) % 180
/** Ein Platz mit kreuzender Bahn (nicht nur Parallelbahnen). */
const hasCrossing = (runways: readonly string[]) =>
  runways.some((p, i) => runways.some((q, j) => j > i && !parallel(p, q)))

/** Abstand eines Punkts von einer Strecke. */
function segDist(p: Pt, a: Pt, b: Pt): number {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  const t = len2
    ? Math.min(1, Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2))
    : 0
  return dist(p, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
}

/** Liegt der Punkt im Vieleck? */
function inPolygon(p: Pt, poly: Pt[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x)
      inside = !inside
  }
  return inside
}

/**
 * Trifft ein Tippen auf p die Trefferfläche der Stelle – so, wie PatternSketch sie zeichnet: breiter Strich der Breite
 * HIT_WIDTH mit runden Enden, das Vorfeld als Fläche samt Rand?
 */
function inHit(s: PatternSpot, p: Pt): boolean {
  const w = s.area ? HIT_WIDTH.area : s.ground ? HIT_WIDTH.ground : HIT_WIDTH.air
  const line = s.area ? [...s.hitPoints, s.hitPoints[0]] : s.hitPoints
  for (let i = 1; i < line.length; i++) if (segDist(p, line[i - 1], line[i]) <= w / 2) return true
  return !!s.area && inPolygon(p, s.hitPoints)
}

/** Ränder eines Rechtecks als Strecken. */
const boxEdges = (b: { x: number; y: number; w: number; h: number }): [Pt, Pt][] => {
  const p = [
    { x: b.x, y: b.y },
    { x: b.x + b.w, y: b.y },
    { x: b.x + b.w, y: b.y + b.h },
    { x: b.x, y: b.y + b.h },
  ]
  return p.map((q, i) => [q, p[(i + 1) % 4]])
}

describe('Platzrunde: Positionen und Texte', () => {
  it('teilt die Positionen auf die Varianten auf', () => {
    const all = new Set([...VARIANT_POSITIONS.rect, ...VARIANT_POSITIONS.overhead])
    expect([...all].sort()).toEqual([...PATTERN_POSITIONS].sort())
    for (const v of PATTERN_VARIANTS) {
      const list = VARIANT_POSITIONS[v]
      expect(new Set(list).size).toBe(list.length)
      for (const g of GROUND_POSITIONS) expect(list).toContain(g)
    }
    expect(VARIANT_POSITIONS.rect).toEqual(
      expect.arrayContaining(['upwind', 'crosswind', 'entry', 'inbound']),
    )
    expect(VARIANT_POSITIONS.rect).not.toEqual(expect.arrayContaining(['initial']))
    expect(VARIANT_POSITIONS.overhead).toEqual(
      expect.arrayContaining(['initial', 'break', 'closed']),
    )
    for (const p of ['upwind', 'crosswind', 'entry', 'inbound'] as const)
      expect(VARIANT_POSITIONS.overhead).not.toContain(p)
    for (const p of ['initial', 'break', 'closed'] as const)
      expect(VARIANT_POSITIONS.rect).not.toContain(p)
    expect(isPatternPos('downwind')).toBe(true)
    expect(isPatternPos('overhead')).toBe(false)
  })

  it('hat zu jeder Position vollständige Texte mit bekannten Platzhaltern – ohne und mit Tower', () => {
    for (const v of PATTERN_VARIANTS) {
      for (const p of VARIANT_POSITIONS[v]) {
        const t = patternText(p, v)
        for (const key of ['de', 'en', 'where'] as const)
          expect(t[key].trim(), `${v}/${p}.${key}`).not.toBe('')
        for (const atc of PATTERN_ATC) {
          const r = patternRadio(texts, p, v, atc)
          const tag = `${v}/${p}/${atc}`
          expect(r.body.trim(), tag).not.toBe('')
          // Entweder ein Beispiel (mit Sprecher) oder ausdrücklich keins
          expect(!!r.call !== !!r.silent, `${tag}: call oder silent`).toBe(true)
          if (r.call) expect(r.by, tag).toBeDefined()
          for (const m of (r.call ?? '').matchAll(/\{([^}]+)\}/g)) {
            expect(PATTERN_PLACEHOLDERS as readonly string[], `${tag}: {${m[1]}}`).toContain(m[1])
          }
        }
        // Die neutrale Lagebeschreibung (Übungen) verrät den Begriff nicht
        expect(t.where.toLowerCase()).not.toContain(t.de.toLowerCase())
        expect(t.where.toLowerCase()).not.toContain(t.en.toLowerCase())
      }
    }
    for (const p of Object.keys(texts.overhead)) expect(VARIANT_POSITIONS.overhead).toContain(p)
    expect(patternText('upwind').de).toBe('Abflug')
    expect(patternText('crosswind').de).toBe('Querabflug')
    expect(patternText('downwind').de).toBe('Gegenanflug')
    expect(patternText('base').de).toBe('Queranflug')
    expect(patternText('final').de).toBe('Endanflug')
    // FAA AIM 4-3-3: Jets fliegen die Runde mindestens 1.500 ft über Grund
    expect(texts.altitude.rect).toMatch(/1\.000 ft.*mind\. 1\.500 ft/)
    expect(texts.altitude.overhead).toMatch(/2\.000 ft/)
  })

  it('ohne Tower nur Selbstansagen: „Platz Traffic, Rufzeichen, …, Platz“, kein Tower, kein Ground', () => {
    for (const v of PATTERN_VARIANTS) {
      for (const p of VARIANT_POSITIONS[v]) {
        const r = patternRadio(texts, p, v, 'none')
        const tag = `${v}/${p}`
        expect(r.body, tag).not.toMatch(/Tower sagt|Freigabe des Towers|bei Ground/)
        if (!r.call) continue
        expect(r.call, tag).not.toMatch(/Tower|Ground/)
        expect(r.by, tag).toBe('pilot')
        // Kein Komma vor „runway“ hinter der Position („entering left downwind runway 21L“)
        expect(r.call, tag).not.toMatch(/, runway/)
        expect(r.call, tag).toMatch(/^\{af\} Traffic, \{callsign\}, .+ \{af\}$/)
      }
    }
    // Overhead ohne Tower ist Praxis, kein fester Wortlaut
    for (const p of ['initial', 'base', 'closed'] as const) {
      expect(patternRadio(texts, p, 'overhead', 'none').practice, p).toBe(true)
    }
    expect(patternRadio(texts, 'base', 'rect', 'none').practice).toBeUndefined()
    // Wo ohne Tower niemand funkt, sagt das Kärtchen es ausdrücklich
    for (const p of ['upwind', 'crosswind', 'landed'] as const) {
      expect(patternRadio(texts, p, 'rect', 'none').silent, p).toMatch(/^Keine Ansage/)
    }
    // Im Break allein Schweigen (wie im Szenario m3-s3); der Ruf im Flight ist nur als Praxis erwähnt
    const brk = patternRadio(texts, 'break', 'overhead', 'none')
    expect(brk.call).toBeUndefined()
    expect(brk.silent).toMatch(/^Allein keine Ansage/)
    expect(brk.silent).toMatch(/in the break.*Praxis/)
    // Mit Tower bleiben die Tower-Texte
    expect(patternRadio(texts, 'downwind', 'rect', 'tower').call).toContain('{af} Tower')
    expect(patternRadio(texts, 'downwind', 'rect').call).toBe(texts.positions.downwind.none.call)
  })

  it('setzt Platzhalter ein, Werte aus den Props haben Vorrang', () => {
    const layout = patternLayout({ runways: ['13/31'], runway: '31', side: 'right' })
    const vars = patternVars('Batumi', layout, 33)
    expect(vars).toMatchObject({
      af: 'Batumi',
      runway: '31',
      side: 'right',
      apronSide: 'left',
      alt: '3,000',
    })
    expect(patternVars('Nellis', layout, 1870).alt).toBe('4,500')
    expect(fillPatternCall(texts.positions.downwind.tower.call!, vars)).toBe(
      'Batumi Tower, Viper 1-1, midfield right downwind, runway 31, full stop.',
    )
    expect(fillPatternCall(texts.positions.entry.none.call!, vars)).toBe(
      'Batumi Traffic, Viper 1-1, entering right downwind runway 31, full stop, Batumi',
    )
    expect(
      fillPatternCall('{af} Tower, {callsign}', { ...vars, callsign: { text: 'Enfield 1-1' } }),
    ).toBe('Batumi Tower, Enfield 1-1')
    expect(fillPatternCall('{unbekannt} bleibt', vars)).toBe('{unbekannt} bleibt')
    for (const v of PATTERN_VARIANTS) {
      for (const p of VARIANT_POSITIONS[v])
        for (const atc of PATTERN_ATC)
          expect(fillPatternCall(patternRadio(texts, p, v, atc).call ?? '', vars)).not.toMatch(
            /[{}]/,
          )
    }
  })

  it('nennt Himmelsrichtungen', () => {
    expect(compass8(0)).toBe('north')
    expect(compass8(359)).toBe('north')
    expect(compass8(44)).toBe('northeast')
    expect(compass8(180)).toBe('south')
    expect(compass8(-90)).toBe('west')
    expect(compass8(300)).toBe('northwest')
  })

  it('findet das aktive Pistenende', () => {
    expect(activeRunway(['13/31'], '31')).toMatchObject({
      active: '31',
      opposite: '13',
      heading: 310,
    })
    expect(activeRunway(['13/31'], '13')).toMatchObject({
      active: '13',
      opposite: '31',
      heading: 130,
    })
    expect(activeRunway(['09/27', '18/36'], '36')).toMatchObject({ pair: '18/36', heading: 0 })
    expect(activeRunway(['06L/24R', '06R/24L'], '24L')).toMatchObject({
      pair: '06R/24L',
      heading: 240,
    })
    expect(activeRunway(['13/31'], '22')).toMatchObject({ active: '13' })
    expect(activeRunway(['13/31'])).toMatchObject({ active: '13' })
  })
})

/**
 * Beschriftungen: in der viewBox, ohne Überlappung, nicht auf den Linien der Runde, Rollwegen und Vorfeld, auf keiner
 * Bahn und nicht an einem Flugzeug. Pistennummern über einer kreuzenden Bahn sind geduldet (sie haben einen Halo).
 */
function checkLabels(layout: PatternLayout, tag: string) {
  const inside = (p: Pt, l: PatternLayout) =>
    p.x >= 0 && p.x <= l.w && p.y >= l.header - 0.5 && p.y <= l.h
  const labels = [...layout.spots.flatMap((s) => (s.label ? [s.label] : [])), ...layout.numbers]
  for (const lb of labels) {
    const b = lb.box
    expect(
      inside({ x: b.x, y: b.y }, layout) && inside({ x: b.x + b.w, y: b.y + b.h }, layout),
      `${tag} ${lb.text}`,
    ).toBe(true)
  }
  // Beschriftungen überlappen sich nicht
  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) {
      const a = labels[i].box
      const b = labels[j].box
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
      expect(overlap, `${tag}: ${labels[i].text} / ${labels[j].text}`).toBe(false)
    }
  }
  // … liegen weder auf den Linien der Runde noch auf Pisten, Rollwegen und Vorfeld noch auf einem Flugzeug
  const parsePath = (d: string) =>
    d
      .slice(1)
      .replace('Z', '')
      .split('L')
      .map((p) => ({ x: Number(p.split(',')[0]), y: Number(p.split(',')[1]) }))
  const apronPts = parsePath(layout.apron)
  const apron = [...apronPts, apronPts[0]]
  const active = layout.runways.find((r) => r.active)!
  const crossing = (r: PatternLayout['runways'][number]) => {
    const cross =
      (r.b.x - r.a.x) * (active.b.y - active.a.y) - (r.b.y - r.a.y) * (active.b.x - active.a.x)
    return Math.abs(cross) > 1e-6
  }
  const crossingLines = layout.runways.filter(crossing).map((r) => [r.a, r.b])
  const lines = [
    ...layout.spots.filter((s) => !s.ground || s.pos === 'landed').map((s) => s.points),
    ...layout.runways.filter((r) => !crossing(r)).map((r) => [r.a, r.b]),
    ...crossingLines,
    apron,
    ...layout.taxiways.map(parsePath),
  ]
  for (const lb of labels) {
    const b = lb.box
    const parking = lb === spot(layout, 'parking').label
    const own = layout.spots.find((s) => s.label === lb)?.points
    const number = layout.numbers.includes(lb)
    for (const line of lines) {
      if (line === own || (parking && line === apron)) continue
      if (number && crossingLines.includes(line)) continue
      const hit = sample(line).some(
        (p) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h,
      )
      expect(hit, `${tag}: Linie unter ${lb.text}`).toBe(false)
    }
    // Auch nicht auf dem Rand einer Bahn (so breit wie gezeichnet)
    for (const r of layout.runways) {
      if (number && crossing(r)) continue
      const gap = Math.min(...boxEdges(b).map(([p, q]) => segmentDistanceToRunway(p, q, r)))
      expect(gap, `${tag}: ${lb.text} auf einer Bahn`).toBeGreaterThan(0)
    }
    for (const s of layout.spots) {
      const gap = Math.hypot(
        Math.max(b.x - s.plane.x, 0, s.plane.x - b.x - b.w),
        Math.max(b.y - s.plane.y, 0, s.plane.y - b.y - b.h),
      )
      expect(gap, `${tag}: Flugzeug ${s.pos} an ${lb.text}`).toBeGreaterThan(5.5)
    }
  }
}

describe('Platzrunde: Geometrie', () => {
  it('legt die Rechteckrunde auf die richtige Seite und fliegt sie in der richtigen Richtung', () => {
    for (const side of sides) {
      const layout = patternLayout({ runways: ['13/31'], runway: '31', side, variant: 'rect' })
      const f = frame(layout)
      const sign = side === 'left' ? 1 : -1
      const turn = side === 'left' ? -90 : 90
      expect(layout.heading).toBe(310)

      // Gegenanflug: parallel zur Piste auf der Rundenseite, entgegen der Landerichtung
      const dw = spot(layout, 'downwind')
      const lat = f.lateral(dw.points[0])
      expect(lat * sign).toBeGreaterThan(f.half * 0.8)
      for (const p of dw.points) expect(f.lateral(p)).toBeCloseTo(lat, 0)
      expect(f.along(last(dw.points))).toBeLessThan(f.along(first(dw.points)))
      expect(dw.plane.heading).toBe(130)

      // Kurven: alle zur Rundenseite
      expect(spot(layout, 'upwind').plane.heading).toBe(310)
      expect(spot(layout, 'crosswind').plane.heading).toBe(turnFrom(310, turn))
      expect(spot(layout, 'base').plane.heading).toBe(turnFrom(310, -turn))
      expect(spot(layout, 'final').plane.heading).toBe(310)

      // Abflug hinter dem Pistenende, Endanflug vor der Schwelle, beide auf der Pistenachse
      for (const p of spot(layout, 'upwind').points) {
        expect(f.along(p)).toBeGreaterThanOrEqual(f.half - 0.5)
        expect(Math.abs(f.lateral(p))).toBeLessThan(0.5)
      }
      for (const p of spot(layout, 'final').points) {
        expect(f.along(p)).toBeLessThanOrEqual(-f.half + 0.5)
        expect(Math.abs(f.lateral(p))).toBeLessThan(0.5)
      }
      // Querabflug hinter dem Pistenende, Queranflug davor
      for (const p of spot(layout, 'crosswind').points) expect(f.along(p)).toBeGreaterThan(f.half)
      for (const p of spot(layout, 'base').points) expect(f.along(p)).toBeLessThan(-f.half)

      // Bodenpositionen auf der anderen Seite
      for (const g of ['parking', 'taxi', 'holdshort', 'clear'] as const) {
        expect(f.lateral(spot(layout, g).plane) * sign, g).toBeLessThan(0)
      }
      expect(f.along(spot(layout, 'runway').plane)).toBeLessThan(
        f.along(spot(layout, 'landed').plane),
      )
      expect(spot(layout, 'runway').plane.heading).toBe(310)
    }
  })

  it('führt den Einflug unter 45° in die Mitte des Gegenanflugs', () => {
    for (const side of sides) {
      const layout = patternLayout({ runways: ['09/27'], runway: '27', side })
      const f = frame(layout)
      const dw = spot(layout, 'downwind')
      const entry = spot(layout, 'entry')
      const inbound = spot(layout, 'inbound')
      expect(dist(last(entry.points), mid(first(dw.points), last(dw.points)))).toBeLessThan(0.5)
      // Mitte des Gegenanflugs liegt querab der Pistenmitte
      expect(Math.abs(f.along(last(entry.points)))).toBeLessThan(0.5)
      // von außen kommend
      expect(Math.abs(f.lateral(first(entry.points)))).toBeGreaterThan(
        Math.abs(f.lateral(dw.points[0])),
      )
      const diff = norm(entry.plane.heading - dw.plane.heading)
      expect(Math.min(diff, 360 - diff)).toBe(45)
      // Der Anflugpfeil endet am Beginn des Einflugs und kommt von weiter draußen
      expect(dist(last(inbound.points), first(entry.points))).toBeLessThan(10)
      expect(Math.abs(f.lateral(first(inbound.points)))).toBeGreaterThan(
        Math.abs(f.lateral(first(entry.points))),
      )
      expect(inbound.arrow).toBeDefined()
      expect(inbound.far).toBeDefined()
    }
  })

  it('spiegelt die Rechtsrunde an der Pistenachse', () => {
    const l = patternLayout({ runways: ['18/36'], runway: '36', side: 'left' })
    const r = patternLayout({ runways: ['18/36'], runway: '36', side: 'right' })
    const fl = frame(l)
    const fr = frame(r)
    for (const pos of VARIANT_POSITIONS.rect) {
      const a = spot(l, pos).plane
      const b = spot(r, pos).plane
      expect(fl.lateral(a), pos).toBeCloseTo(-fr.lateral(b) * (fl.half / fr.half), 0)
    }
    // Piste 36, Linksrunde: Runde im Westen, Anflug aus Nordwesten
    expect(spot(l, 'downwind').plane.x).toBeLessThan(l.runways[0].a.x)
    expect(compass8(l.approachFrom)).toBe('northwest')
    expect(compass8(r.approachFrom)).toBe('northeast')
  })

  it('baut die Overhead-Runde: Initial auf der Achse, Break über der Piste, Closed hinter dem Pistenende', () => {
    for (const side of sides) {
      const layout = patternLayout({ runways: ['13/31'], runway: '13', side, variant: 'overhead' })
      const f = frame(layout)
      const sign = side === 'left' ? 1 : -1
      const dwLat = f.lateral(spot(layout, 'downwind').points[0])
      expect(dwLat * sign).toBeGreaterThan(0)

      const initial = spot(layout, 'initial')
      for (const p of initial.points) expect(Math.abs(f.lateral(p))).toBeLessThan(0.5)
      expect(f.along(first(initial.points))).toBeLessThan(-f.half * 2)
      expect(initial.plane.heading).toBe(130)
      expect(initial.far).toBeDefined()

      const brk = spot(layout, 'break')
      expect(Math.abs(f.along(first(brk.points)))).toBeLessThan(f.half)
      expect(Math.abs(f.lateral(first(brk.points)))).toBeLessThan(0.5)
      expect(f.lateral(last(brk.points))).toBeCloseTo(dwLat, 0)
      for (const p of brk.points) expect(f.lateral(p) * sign).toBeGreaterThanOrEqual(-0.5)
      expect(brk.plane.heading).toBe(turnFrom(130, side === 'left' ? -90 : 90))

      const closed = spot(layout, 'closed')
      expect(f.along(first(closed.points))).toBeGreaterThan(f.half * 0.6)
      expect(f.lateral(last(closed.points))).toBeCloseTo(dwLat, 0)
      for (const p of closed.points.slice(2)) expect(f.along(p)).toBeGreaterThan(f.half)

      // Base: durchgehende Kurve vom Gegenanflug auf den Endanflug, vor der Schwelle
      const base = spot(layout, 'base')
      expect(f.lateral(first(base.points))).toBeCloseTo(dwLat, 0)
      expect(Math.abs(f.lateral(last(base.points)))).toBeLessThan(0.5)
      for (const p of base.points) expect(f.along(p)).toBeLessThan(-f.half)
      expect(spot(layout, 'final').plane.heading).toBe(130)
      expect(compass8(layout.approachFrom)).toBe('northwest')
    }
  })

  it('kennt Flugzeug, Richtung und Trefferfläche zu jeder Position', () => {
    for (const variant of PATTERN_VARIANTS) {
      const layout = patternLayout({ runways: ['04/22'], runway: '22', variant })
      expect(layout.spots.map((s) => s.pos)).toEqual(VARIANT_POSITIONS[variant])
      for (const s of layout.spots) {
        expect(s.points.length, s.pos).toBeGreaterThanOrEqual(2)
        expect(s.d).toMatch(/^M/)
        expect(s.hit).toMatch(/^M/)
        expect(Number.isFinite(s.plane.heading)).toBe(true)
        expect(s.ground).toBe((GROUND_POSITIONS as readonly string[]).includes(s.pos))
        if (!s.ground) expect(s.label, s.pos).toBeDefined()
      }
    }
  })

  it('passt bei jeder Pistenrichtung alles in die viewBox', () => {
    const inside = (p: Pt, l: PatternLayout) =>
      p.x >= 0 && p.x <= l.w && p.y >= l.header - 0.5 && p.y <= l.h
    for (const variant of PATTERN_VARIANTS) {
      for (const side of sides) {
        for (let n = 1; n <= 36; n++) {
          const end = String(n).padStart(2, '0')
          const opp = String(((n + 17) % 36) + 1).padStart(2, '0')
          const layout = patternLayout({ runways: [`${end}/${opp}`], runway: end, side, variant })
          const tag = `${variant} ${side} ${end}`
          expect(layout.h, tag).toBeGreaterThanOrEqual(210)
          expect(layout.h, tag).toBeLessThanOrEqual(340)
          for (const s of layout.spots) {
            for (const p of [...s.points, s.plane])
              expect(inside(p, layout), `${tag} ${s.pos}`).toBe(true)
          }
          checkLabels(layout, tag)
        }
      }
    }
  })

  it('Plätze mit mehreren Bahnen: Beschriftungen auf keiner Bahn – „BREAK“ rückt über eine Parallelbahn hinaus', () => {
    const schemas = contentSchemas((r) => r.length > 1)
    expect(schemas.length).toBeGreaterThanOrEqual(9 * 16)
    for (const { opts, tag } of schemas) checkLabels(patternLayout(opts), tag)
    // Nellis 03R, Linksrunde, overhead: Die Parallelbahn 03L liegt auf der Seite der Runde, „BREAK“ außerhalb davon
    const layout = patternLayout({
      runways: ['03L/21R', '03R/21L'],
      runway: '03R',
      side: 'left',
      variant: 'overhead',
    })
    const f = frame(layout)
    const other = layout.runways.find((r) => !r.active)!
    const brk = spot(layout, 'break').label!
    const center = { x: brk.box.x + brk.box.w / 2, y: brk.box.y + brk.box.h / 2 }
    expect(f.lateral(mid(other.a, other.b))).toBeGreaterThan(0)
    expect(f.lateral(center)).toBeGreaterThan(f.lateral(mid(other.a, other.b)))
  })

  it('an Ring und Flugzeug jeder Stelle liegt ihre eigene Trefferfläche oben – der Endanflug reicht nicht auf die Piste', () => {
    for (const { opts, tag } of contentSchemas()) {
      const layout = patternLayout(opts)
      for (const s of layout.spots) {
        // Wie im SVG: Die zuletzt gezeichnete Trefferfläche (Reihenfolge der spots) liegt oben
        const top = layout.spots.findLast((o) => inHit(o, s.plane))
        expect(top?.pos, `${tag}: an ${s.pos}`).toBe(s.pos)
      }
      // Der Endanflug endet samt runder Kappe vor der Schwelle
      const f = frame(layout)
      const final = spot(layout, 'final')
      const reach = f.along(last(final.hitPoints)) + HIT_WIDTH.air / 2
      expect(reach, tag).toBeLessThanOrEqual(-f.half + 0.01)
    }
  })

  it('zeichnet parallele und kreuzende Bahnen mit, die aktive in der Mitte', () => {
    const layout = patternLayout({ runways: ['06L/24R', '06R/24L', '13/31'], runway: '24L' })
    expect(layout.runways).toHaveLength(3)
    expect(layout.runways.filter((r) => r.active)).toHaveLength(1)
    const f = frame(layout)
    const other = layout.runways[0]
    // 24R liegt in Landerichtung 24L rechts
    expect(f.lateral(mid(other.a, other.b))).toBeLessThan(0)
    expect(layout.numbers.map((n) => n.text)).toEqual(['24L', '06R'])
  })
})

describe('Platzrunde: vorab gerechnete Lagen kreuzender Bahnen', () => {
  const crossing = contentSchemas(hasCrossing)

  it('PATTERN_PLACES enthält genau die Schemata der Plätze mit kreuzender Bahn', () => {
    expect(crossing.length).toBeGreaterThanOrEqual(16)
    const keys = [...new Set(crossing.map((c) => patternPlaceKey(c.opts)))].sort()
    expect(Object.keys(PATTERN_PLACES).sort()).toEqual(keys)
  })

  // Je Schema ein Test – die Suche braucht dafür jeweils über eine halbe Sekunde
  for (const { opts, tag } of crossing) {
    it(`${tag}: Tabelle = Ergebnis der Suche`, () => {
      const found = choosePlaces(opts)
      expect(
        PATTERN_PLACES[patternPlaceKey(opts)],
        `${tag}: in PATTERN_PLACES eintragen: ${JSON.stringify(found)}`,
      ).toEqual(found)
    })
  }

  it('patternMeta liefert dieselben Werte wie die Zeichnung – ohne sie zu bauen', () => {
    const odd: { opts: PatternOptions; tag: string }[] = [
      { opts: { runways: [] }, tag: 'ohne Bahnen' },
      { opts: { runways: ['13/31'], runway: '22' }, tag: 'Piste passt nicht' },
      { opts: { runways: ['09/27'], side: 'right', variant: 'overhead' }, tag: 'ohne Piste' },
    ]
    for (const { opts, tag } of [...contentSchemas(), ...odd]) {
      const layout = patternLayout(opts)
      expect(patternMeta(opts), tag).toEqual({
        variant: layout.variant,
        side: layout.side,
        heading: layout.heading,
        activeEnd: layout.activeEnd,
        oppositeEnd: layout.oppositeEnd,
        approachFrom: layout.approachFrom,
      })
    }
    // Schlüssel: Standardwerte eingesetzt, unpassende Piste wie das erste Ende
    expect(patternPlaceKey({ runways: ['13/31', '08/26'] })).toBe('13/31 08/26|13|left|rect')
    expect(patternPlaceKey({ runways: ['13/31', '08/26'], runway: '22' })).toBe(
      '13/31 08/26|13|left|rect',
    )
  })
})
