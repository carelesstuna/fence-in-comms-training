/**
 * Geometrie der Platzskizze (AirfieldSketch.tsx): Bahnen nach Kurs, Vorfeld, Rollweg (Vorfeld → Rollhalt →
 * Pistenanfang), Haltelinien an jeder Kreuzung und Einmündung (holdBars) und die Positionen fürs eigene Flugzeug.
 * Koordinaten in der viewBox 0 0 200 200.
 */
import type { ScenarioSketch } from '../core/drills/types'
import { distanceToRunway, holdBars, type HoldBar, type Pt } from '../core/charts/hold-bars'

const C = 100
const HALF = 62
/** Halbe Breite der gezeichneten Bahnen. */
export const RWY_HALF = 3.5
/**
 * Versatz paralleler Bahnen (L/R) von ihrer gemeinsamen Mitte – so weit, dass zwischen ihnen beiderseits eine
 * Haltelinie Platz hat und das Flugzeug am Rollhalt nicht auf der anderen Bahn steht.
 */
const PARALLEL = 14

export function vec(headingDeg: number) {
  const r = (headingDeg * Math.PI) / 180
  return { x: Math.sin(r), y: -Math.cos(r) }
}

interface Rwy {
  ends: [string, string]
  heading: number
  offset: number
  a: Pt
  b: Pt
  center: Pt
}

function runwaysOf(pairs: string[]): Rwy[] {
  return pairs.map((pair) => {
    const ends = pair.split('/') as [string, string]
    const side = ends[0].match(/[LRC]$/)?.[0]
    const heading = Number(ends[0].replace(/[LRC]/, '')) * 10
    // "left" zeigt in Blickrichtung des ersten Bahnendes nach links: L liegt dort, R gegenüber
    const offset = side === 'L' ? PARALLEL : side === 'R' ? -PARALLEL : 0
    const v = vec(heading)
    const center = { x: C + v.y * offset, y: C - v.x * offset }
    return {
      ends,
      heading,
      offset,
      center,
      a: { x: center.x - v.x * HALF, y: center.y - v.y * HALF },
      b: { x: center.x + v.x * HALF, y: center.y + v.y * HALF },
    }
  })
}

/**
 * Lage aller Elemente der Skizze: Bahnen, Vorfeld, Rollweg (Vorfeld → Rollhalt → Pistenanfang), Haltelinien an jeder
 * Kreuzung und Einmündung (holdBars) und die Positionen fürs eigene Flugzeug.
 */
export function airfieldSketchLayout(sketch: Pick<ScenarioSketch, 'airfield' | 'runway'>) {
  const rwys = runwaysOf(sketch.airfield.runways)
  const active = rwys.find((r) => r.ends.includes(sketch.runway ?? '')) ?? rwys[0]
  const activeEnd =
    sketch.runway && active.ends.includes(sketch.runway) ? sketch.runway : active.ends[0]
  const activeHeading = Number(activeEnd.replace(/[LRC]/, '')) * 10
  const d = vec(activeHeading)
  const left = { x: d.y, y: -d.x }
  // Mitte der aktiven Bahn – aus ihrer eigenen Lage, nicht aus dem Kurs des aktiven Endes (sonst bei 24L die falsche)
  const center = active.center
  const threshold = { x: center.x - d.x * HALF, y: center.y - d.y * HALF }
  const depEnd = { x: center.x + d.x * HALF, y: center.y + d.y * HALF }
  const apron = { x: C - left.x * 38, y: C - left.y * 38 }
  const hold = { x: threshold.x - left.x * 13 + d.x * 4, y: threshold.y - left.y * 13 + d.y * 4 }
  const entry = { x: threshold.x + d.x * 4, y: threshold.y + d.y * 4 }
  const taxiway = [apron, hold, entry]
  const strips = rwys.map((r) => ({ a: r.a, b: r.b, half: RWY_HALF }))
  const holds: HoldBar[] = holdBars([taxiway], strips, { margin: 3, barHalf: 4, tail: 2 })
  // Rollen: auf dem Weg vom Vorfeld zum Rollhalt dort, wo es am weitesten von Bahnen und Haltelinien weg ist – nicht
  // mitten auf einer Bahn, die der Rollweg kreuzt
  const room = (p: Pt) =>
    Math.min(
      ...strips.map((s) => distanceToRunway(p, s)),
      ...holds.map((h) => Math.hypot(h.at.x - p.x, h.at.y - p.y)),
    )
  const taxi = Array.from({ length: 13 }, (_, i) => 0.2 + i * 0.05)
    .map((t) => ({ x: apron.x + (hold.x - apron.x) * t, y: apron.y + (hold.y - apron.y) * t }))
    .reduce((best, p) => (room(p) > room(best) + 0.5 ? p : best))
  const positions: Record<string, { x: number; y: number; heading?: number }> = {
    parking: { ...apron },
    taxi,
    holdshort: hold,
    runway: { x: threshold.x + d.x * 8, y: threshold.y + d.y * 8, heading: activeHeading },
    airborne: { x: depEnd.x + d.x * 16, y: depEnd.y + d.y * 16, heading: activeHeading },
    pattern: {
      x: center.x + left.x * 34,
      y: center.y + left.y * 34,
      heading: (activeHeading + 180) % 360,
    },
    final: { x: threshold.x - d.x * 22, y: threshold.y - d.y * 22, heading: activeHeading },
    landed: { x: center.x + d.x * 10, y: center.y + d.y * 10, heading: activeHeading },
  }
  return { rwys, active, activeEnd, d, center, apron, taxiway, holds, positions }
}
