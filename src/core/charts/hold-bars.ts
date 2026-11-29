/**
 * Haltelinien vor Pisten (Rollhalt) aus Rollwegen und Pisten – für das Platzrunden-Schema, die Platzkarte und die
 * Platzskizze.
 *
 * Wo ein Rollweg eine Piste kreuzt oder in sie einmündet, liegt davor ein Rollhalt: Das Schild „steht am Rollhalt auf
 * Rollwegen, die eine Piste kreuzen“ (FAA AIM 2-3-8 b.1), und dort hält man ohne Freigabe an (AIM 2-3-5).
 *
 * Regeln hier:
 * - Kreuzung: je ein Balken auf beiden Seiten der Piste, quer zum Rollweg, `margin` vom Pistenrand entfernt (quer zur
 *   Piste gemessen – bei schräger Kreuzung liegt er entlang des Rollwegs also margin / sin(Winkel) weiter draußen).
 * - Einmündung (der Rollweg endet auf der Piste): ein Balken.
 * - Geht der Rollweg auf einer Seite nicht weit genug weiter, fällt der Balken dort weg – er würde sonst auf dem Ende
 *   des Rollwegs liegen. Ebenso, wenn er auf einer (anderen) Piste läge.
 *
 * Reine Geometrie in beliebigen Einheiten; Pistenbreite, Abstand und Balkenlänge in denselben Einheiten.
 */

export interface Pt {
  x: number
  y: number
}

export interface HoldRunway {
  /** Pistenenden (Mittellinie). */
  a: Pt
  b: Pt
  /** Halbe Breite der Piste, wie gezeichnet. */
  half: number
}

export interface HoldBarOptions {
  /** Abstand des Balkens vom Pistenrand, quer zur Piste gemessen. */
  margin: number
  /** Halbe Länge des Balkens (quer zum Rollweg). */
  barHalf: number
  /** So weit muss der Rollweg hinter dem Balken noch weitergehen; sonst kein Balken auf dieser Seite. Standard 0. */
  tail?: number
}

export interface HoldBar {
  /** Enden des Balkens. */
  a: Pt
  b: Pt
  /** Mitte des Balkens (auf dem Rollweg). */
  at: Pt
  /** Richtung entlang des Rollwegs zur Piste hin (Einheitsvektor). */
  toward: Pt
  /** Index des Rollwegs und der Piste in den Eingabelisten. */
  taxiway: number
  runway: number
  /** Einmündung (der Rollweg endet auf der Piste) statt Kreuzung. */
  entrance: boolean
}

const EPS = 1e-9

/** Lage eines Punkts zur Piste: entlang der Mittellinie (ab a) und quer dazu. */
function frameOf(rw: HoldRunway) {
  const len = Math.hypot(rw.b.x - rw.a.x, rw.b.y - rw.a.y) || 1
  const d = { x: (rw.b.x - rw.a.x) / len, y: (rw.b.y - rw.a.y) / len }
  return {
    len,
    d,
    along: (p: Pt) => (p.x - rw.a.x) * d.x + (p.y - rw.a.y) * d.y,
    lat: (p: Pt) => (p.y - rw.a.y) * d.x - (p.x - rw.a.x) * d.y,
  }
}

/** Abstand eines Punkts vom Pistenrechteck (0 = auf der Piste). */
export function distanceToRunway(p: Pt, rw: HoldRunway): number {
  const f = frameOf(rw)
  const along = f.along(p)
  const lat = Math.abs(f.lat(p))
  return Math.hypot(Math.max(lat - rw.half, 0), Math.max(-along, along - f.len, 0))
}

/** Abstand eines Punkts von einer Strecke. */
function pointSegment(p: Pt, a: Pt, b: Pt): number {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  const t = len2
    ? Math.min(1, Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2))
    : 0
  return Math.hypot(a.x + (b.x - a.x) * t - p.x, a.y + (b.y - a.y) * t - p.y)
}

/** Schneiden sich zwei Strecken (echt, ohne bloßes Berühren)? */
function crosses(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const side = (p: Pt, q: Pt, r: Pt) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
}

/** Kleinster Abstand zweier Strecken. */
export function segmentGap(a: Pt, b: Pt, c: Pt, d: Pt): number {
  if (crosses(a, b, c, d)) return 0
  return Math.min(
    pointSegment(a, c, d),
    pointSegment(b, c, d),
    pointSegment(c, a, b),
    pointSegment(d, a, b),
  )
}

/** Ecken des Pistenrechtecks. */
function cornersOf(rw: HoldRunway): Pt[] {
  const f = frameOf(rw)
  const n = { x: -f.d.y * rw.half, y: f.d.x * rw.half }
  return [
    { x: rw.a.x + n.x, y: rw.a.y + n.y },
    { x: rw.b.x + n.x, y: rw.b.y + n.y },
    { x: rw.b.x - n.x, y: rw.b.y - n.y },
    { x: rw.a.x - n.x, y: rw.a.y - n.y },
  ]
}

/** Kleinster Abstand einer Strecke vom Pistenrechteck (0 = berührt oder schneidet sie). */
export function segmentDistanceToRunway(p: Pt, q: Pt, rw: HoldRunway): number {
  const dp = distanceToRunway(p, rw)
  const dq = distanceToRunway(q, rw)
  if (dp === 0 || dq === 0) return 0
  // Beide Enden draußen: Entweder die Strecke schneidet einen Rand, oder der kleinste Abstand liegt an einer Ecke
  const c = cornersOf(rw)
  let min = Math.min(dp, dq)
  for (let i = 0; i < 4; i++) {
    const e0 = c[i]
    const e1 = c[(i + 1) % 4]
    if (crosses(p, q, e0, e1)) return 0
    min = Math.min(min, pointSegment(e0, p, q))
  }
  return min
}

/** Rollweg als Punktfolge mit Bogenlänge. */
function pathOf(pts: readonly Pt[]) {
  const acc = [0]
  for (let i = 1; i < pts.length; i++) {
    acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y))
  }
  const total = acc[acc.length - 1]
  /** Segment, in dem die Bogenlänge s liegt (beim Gehen in Richtung dir: das Segment, das dort weitergeht). */
  const segAt = (s: number, dir: 1 | -1) => {
    for (let i = 1; i < pts.length; i++) {
      if (dir > 0 ? s < acc[i] - EPS : s <= acc[i] + EPS) return i
    }
    return pts.length - 1
  }
  const point = (s: number): Pt => {
    const i = segAt(Math.min(Math.max(s, 0), total), 1)
    const len = acc[i] - acc[i - 1]
    const t = len > EPS ? (s - acc[i - 1]) / len : 0
    return {
      x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t,
      y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t,
    }
  }
  const direction = (s: number, dir: 1 | -1): Pt => {
    const i = segAt(s, dir)
    const len = acc[i] - acc[i - 1] || 1
    return { x: (pts[i].x - pts[i - 1].x) / len, y: (pts[i].y - pts[i - 1].y) / len }
  }
  return { pts, acc, total, point, direction }
}

/**
 * Abschnitte des Rollwegs auf der Piste als Bogenlängen [s0, s1]: je Segment exakt (quer innerhalb der halben Breite,
 * entlang zwischen den Enden), aneinanderstoßende zusammengefasst.
 */
function insideIntervals(path: ReturnType<typeof pathOf>, rw: HoldRunway): [number, number][] {
  const f = frameOf(rw)
  const out: [number, number][] = []
  for (let i = 1; i < path.pts.length; i++) {
    const p = path.pts[i - 1]
    const q = path.pts[i]
    let t0 = 0
    let t1 = 1
    // Bedingung lo ≤ v0 + (v1 − v0)·t ≤ hi auf [t0, t1] einschränken
    const clip = (v0: number, v1: number, lo: number, hi: number) => {
      const dv = v1 - v0
      if (Math.abs(dv) < EPS) {
        if (v0 < lo - EPS || v0 > hi + EPS) t1 = -1
        return
      }
      let a = (lo - v0) / dv
      let b = (hi - v0) / dv
      if (a > b) [a, b] = [b, a]
      t0 = Math.max(t0, a)
      t1 = Math.min(t1, b)
    }
    clip(f.lat(p), f.lat(q), -rw.half, rw.half)
    clip(f.along(p), f.along(q), 0, f.len)
    if (t1 < t0 - EPS) continue
    const len = path.acc[i] - path.acc[i - 1]
    const s0 = path.acc[i - 1] + len * Math.max(t0, 0)
    const s1 = path.acc[i - 1] + len * Math.min(t1, 1)
    const last = out[out.length - 1]
    if (last && s0 <= last[1] + EPS) last[1] = Math.max(last[1], s1)
    else out.push([s0, s1])
  }
  return out
}

/**
 * Vom Rand des Abschnitts auf der Piste (Bogenlänge from) in Richtung dir weitergehen, bis der Balken weit genug
 * draußen liegt (`clear`). undefined, wenn der Rollweg vorher endet.
 */
function walkOut(
  path: ReturnType<typeof pathOf>,
  from: number,
  dir: 1 | -1,
  clear: (s: number) => boolean,
): number | undefined {
  // Stützstellen in Gehrichtung: die Ecken des Rollwegs, zuletzt sein Ende
  const stops = path.acc.filter((s) => (dir > 0 ? s > from + EPS : s < from - EPS))
  if (dir < 0) stops.reverse()
  let prev = from
  for (const s of stops) {
    if (clear(s)) {
      // Weiter draußen wächst der Abstand nur noch: Halbierung findet die erste Stelle
      let lo = prev
      let hi = s
      for (let i = 0; i < 32; i++) {
        const m = (lo + hi) / 2
        if (clear(m)) hi = m
        else lo = m
      }
      return hi
    }
    prev = s
  }
  return undefined
}

/** Haltelinien an allen Kreuzungen und Einmündungen der Rollwege mit den Pisten. */
export function holdBars(
  taxiways: readonly (readonly Pt[])[],
  runways: readonly HoldRunway[],
  opts: HoldBarOptions,
): HoldBar[] {
  const tail = opts.tail ?? 0
  const out: HoldBar[] = []
  taxiways.forEach((pts, ti) => {
    if (pts.length < 2) return
    const path = pathOf(pts)
    runways.forEach((rw, ri) => {
      for (const [s0, s1] of insideIntervals(path, rw)) {
        const starts = s0 <= EPS
        const ends = s1 >= path.total - EPS
        // Liegt der ganze Rollweg auf der Piste, gibt es keinen Rollhalt
        if (starts && ends) continue
        const sides: { from: number; dir: 1 | -1 }[] = []
        if (!starts) sides.push({ from: s0, dir: -1 })
        if (!ends) sides.push({ from: s1, dir: 1 })
        for (const { from, dir } of sides) {
          const barAt = (s: number): HoldBar => {
            const at = path.point(s)
            const along = path.direction(s, dir)
            // Richtung zur Piste: entgegen der Gehrichtung
            const toward = { x: -along.x * dir, y: -along.y * dir }
            const n = { x: -toward.y * opts.barHalf, y: toward.x * opts.barHalf }
            return {
              a: { x: at.x + n.x, y: at.y + n.y },
              b: { x: at.x - n.x, y: at.y - n.y },
              at,
              toward,
              taxiway: ti,
              runway: ri,
              entrance: starts || ends,
            }
          }
          // Mitte `margin` vom Pistenrand; bei schräger Kreuzung ragt ein Ende des Balkens zur Piste hin – auch das
          // bleibt mindestens margin / 2 davon weg
          const s = walkOut(path, from, dir, (x) => {
            const bar = barAt(x)
            return (
              distanceToRunway(bar.at, rw) >= opts.margin &&
              segmentDistanceToRunway(bar.a, bar.b, rw) >= opts.margin / 2
            )
          })
          if (s === undefined) continue
          // Der Rollweg muss hinter dem Balken noch weitergehen
          if (dir > 0 ? path.total - s < tail : s < tail) continue
          const bar = barAt(s)
          // Nie auf eine Piste zeichnen (z. B. zu eng zwischen zwei Parallelbahnen)
          if (runways.some((r) => segmentDistanceToRunway(bar.a, bar.b, r) < EPS)) continue
          out.push(bar)
        }
      }
    })
  })
  return out
}

/**
 * Kreuzungen und Einmündungen ohne Haltelinie – für Tests und zum Prüfen von Zeichnungen: je Rollweg, Piste und
 * Abschnitt auf der Piste die Seiten, auf denen der Rollweg weitergeht, aber kein Balken steht.
 *
 * Seitengenau: Vor dem Abschnitt muss ein Balken liegen, der zu ihm hin zeigt – zwischen ihm und dem vorigen Abschnitt
 * derselben Piste –, dahinter einer, der zurück zu ihm zeigt – bis zum nächsten Abschnitt. Kreuzt ein Rollweg dieselbe
 * Piste zweimal, verdecken die Balken der einen Kreuzung so keine fehlenden der anderen.
 */
export function missingHoldBars(
  taxiways: readonly (readonly Pt[])[],
  runways: readonly HoldRunway[],
  bars: readonly HoldBar[],
): { taxiway: number; runway: number; at: Pt }[] {
  const missing: { taxiway: number; runway: number; at: Pt }[] = []
  taxiways.forEach((pts, ti) => {
    if (pts.length < 2) return
    const path = pathOf(pts)
    runways.forEach((rw, ri) => {
      const parts = insideIntervals(path, rw)
      // Balken dieses Rollwegs an dieser Piste: Lage auf dem Rollweg (Bogenlänge) und ob die Piste in Gehrichtung vor
      // ihnen liegt – so setzt holdBars sie: davor toward = Richtung des Rollwegs (beim Zurückgehen), dahinter die
      // Gegenrichtung
      const own = bars.flatMap((b) => {
        if (b.taxiway !== ti || b.runway !== ri) return []
        const s = arcOf(b.at, path)
        if (s === undefined) return []
        const back = path.direction(s, -1)
        return [{ s, ahead: b.toward.x * back.x + b.toward.y * back.y > 1 - 1e-6 }]
      })
      parts.forEach(([s0, s1], k) => {
        const starts = s0 <= EPS
        const ends = s1 >= path.total - EPS
        if (starts && ends) return
        const prev = k > 0 ? parts[k - 1][1] : 0
        const next = k < parts.length - 1 ? parts[k + 1][0] : path.total
        const before = starts || own.some((b) => b.ahead && b.s >= prev && b.s < s0)
        const after = ends || own.some((b) => !b.ahead && b.s > s1 && b.s <= next)
        if (!before || !after)
          missing.push({ taxiway: ti, runway: ri, at: path.point((s0 + s1) / 2) })
      })
    })
  })
  return missing
}

/** Bogenlänge eines Punkts auf dem Rollweg – undefined, wenn er nicht darauf liegt. */
function arcOf(p: Pt, path: ReturnType<typeof pathOf>): number | undefined {
  // Nächstgelegene Bogenlänge suchen
  let best = Infinity
  let bestS = 0
  for (let i = 1; i < path.pts.length; i++) {
    const a = path.pts[i - 1]
    const b = path.pts[i]
    const len = path.acc[i] - path.acc[i - 1]
    if (len < EPS) continue
    const t = Math.min(
      1,
      Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len)),
    )
    const d = Math.hypot(a.x + (b.x - a.x) * t - p.x, a.y + (b.y - a.y) * t - p.y)
    if (d < best) {
      best = d
      bestS = path.acc[i - 1] + len * t
    }
  }
  return best < 1e-6 ? bestS : undefined
}
