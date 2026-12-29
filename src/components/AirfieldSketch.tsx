/**
 * Schematische Platzskizze aus den Flugplatzdaten: Bahnen nach Kurs, aktive Bahn, Rollweg mit den Buchstaben laut
 * Platzkarte, Wind, eigene Position. Ausdrücklich keine Navigationskarte. Beschriftung und Hinweiszeile englisch wie
 * auf echten Karten.
 */
import { NOT_FOR_NAVIGATION } from '../core/charts/chart'
import { distanceToRunway, type HoldRunway, type Pt } from '../core/charts/hold-bars'
import type { ScenarioSketch } from '../core/drills/types'
import { t } from '../core/i18n'
import { taxiRoute, taxiwaySign } from '../core/random/taxi'
import { airfieldSketchLayout, RWY_HALF, vec } from './airfield-sketch-geometry'

/**
 * Lage der Rollweg-Buchstaben: neben der Linie Vorfeld → Rollhalt in Rollreihenfolge (der erste am Vorfeld), möglichst
 * frei von Bahnen, Bahnbeschriftung, Haltelinien, Vorfeld und den anderen Buchstaben. Ist nirgends frei (enge Parallelbahnen), dort,
 * wo am meisten Platz ist. Ohne Rollwegdaten keine.
 */
function taxiLabels(
  route: string[] | undefined,
  from: Pt,
  to: Pt,
  strips: HoldRunway[],
  blocked: Pt[],
) {
  if (!route?.length) return []
  const len = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const normal = { x: -(to.y - from.y) / len, y: (to.x - from.x) / len }
  const candidates = Array.from({ length: 18 }, (_, i) => 0.1 + i * 0.05).flatMap((t) =>
    [7, -7, 11, -11].map((off, k) => ({
      t,
      k,
      p: {
        x: from.x + (to.x - from.x) * t + normal.x * off,
        y: from.y + (to.y - from.y) * t + normal.y * off,
      },
    })),
  )
  const placed: { name: string; p: Pt; t: number }[] = []
  // Abstand zum nächsten Hindernis, abzüglich des nötigen Mindestabstands: > 0 heißt frei
  const room = (p: Pt) =>
    Math.min(
      ...strips.map((s) => distanceToRunway(p, s) - 6),
      ...blocked.map((q) => Math.hypot(q.x - p.x, q.y - p.y) - 9),
      ...placed.map((q) => Math.hypot(q.p.x - p.x, q.p.y - p.y) - 9),
      Math.max(Math.abs(p.x - from.x) - 18, from.y - 12 - p.y, p.y - from.y - 18),
    )
  route.forEach((name, i) => {
    const want = (i + 1) / (route.length + 1)
    const after = placed.length ? placed[placed.length - 1].t : 0
    const inOrder = candidates.filter((c) => c.t > after)
    const pool = inOrder.length ? inOrder : candidates
    const free = pool.filter((c) => room(c.p) > 0)
    const best = free.length
      ? free.reduce((a, b) =>
          Math.abs(b.t - want) + b.k * 0.03 < Math.abs(a.t - want) + a.k * 0.03 ? b : a,
        )
      : pool.reduce((a, b) => (room(b.p) > room(a.p) ? b : a))
    placed.push({ name, p: best.p, t: best.t })
  })
  return placed
}

export function AirfieldSketch({ sketch, pos }: { sketch: ScenarioSketch; pos?: string }) {
  const { rwys, active, activeEnd, d, center, apron, taxiway, holds, positions } =
    airfieldSketchLayout(sketch)
  const me = pos ? positions[pos] : undefined
  const strips = rwys.map((r) => ({ a: r.a, b: r.b, half: RWY_HALF }))
  const endLabels = rwys.flatMap((r) => {
    const v = vec(r.heading)
    return [
      { x: r.a.x - v.x * 8, y: r.a.y - v.y * 8 },
      { x: r.b.x + v.x * 8, y: r.b.y + v.y * 8 },
    ]
  })
  const labels = taxiLabels(taxiRoute(sketch.airfield, activeEnd), taxiway[0], taxiway[1], strips, [
    ...endLabels,
    ...holds.map((h) => h.at),
  ])

  return (
    <figure className="rounded-xl border border-line bg-[#07100c] p-2">
      <svg
        viewBox="0 0 200 200"
        className="w-full"
        role="img"
        aria-label={t('sketch.airfield.label', sketch.airfield.name)}
      >
        <text x={6} y={11} fontSize={7} fill="#9fb8a9" fontFamily="monospace">
          {sketch.airfield.name.toUpperCase()}
        </text>
        {/* Vorfeld */}
        <rect
          x={apron.x - 14}
          y={apron.y - 8}
          width={28}
          height={16}
          rx={2}
          fill="#14231c"
          stroke="#24382e"
          strokeWidth={0.6}
        />
        <text
          x={apron.x}
          y={apron.y + 13}
          fontSize={4.5}
          fill="#5d7a69"
          textAnchor="middle"
          fontFamily="monospace"
        >
          {'APRON'}
        </text>
        {/* Rollweg Vorfeld → Rollhalt → Pistenanfang (unter den Bahnen) */}
        <polyline
          points={taxiway.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
          fill="none"
          stroke="#3a4f43"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Bahnen */}
        {rwys.map((r, i) => {
          const v = vec(r.heading)
          const isActive = r === active
          return (
            <g key={i}>
              <line
                x1={r.a.x}
                y1={r.a.y}
                x2={r.b.x}
                y2={r.b.y}
                stroke={isActive ? '#2f4a3a' : '#25332c'}
                strokeWidth={RWY_HALF * 2}
              />
              <line
                x1={r.a.x}
                y1={r.a.y}
                x2={r.b.x}
                y2={r.b.y}
                stroke={isActive ? '#7dd87d' : '#4b5d53'}
                strokeWidth={0.6}
                strokeDasharray="3 2"
              />
              <text
                x={r.a.x - v.x * 8}
                y={r.a.y - v.y * 8 + 2}
                fontSize={6}
                fill={isActive && r.ends[0] === activeEnd ? '#7dd87d' : '#8aa595'}
                textAnchor="middle"
                fontFamily="monospace"
              >
                {r.ends[0]}
              </text>
              <text
                x={r.b.x + v.x * 8}
                y={r.b.y + v.y * 8 + 2}
                fontSize={6}
                fill={isActive && r.ends[1] === activeEnd ? '#7dd87d' : '#8aa595'}
                textAnchor="middle"
                fontFamily="monospace"
              >
                {r.ends[1]}
              </text>
            </g>
          )
        })}
        {/* Richtungspfeil der aktiven Bahn */}
        <path
          d={`M${center.x - d.x * 18},${center.y - d.y * 18} L${center.x + d.x * 18},${center.y + d.y * 18}`}
          stroke="#7dd87d"
          strokeWidth={1}
          markerEnd="url(#arrow)"
        />
        {/* Haltelinien: vor jeder Bahn, die der Rollweg kreuzt, und vor der aktiven */}
        {holds.map((h, i) => (
          <line
            key={i}
            x1={h.a.x}
            y1={h.a.y}
            x2={h.b.x}
            y2={h.b.y}
            stroke="#f2c14e"
            strokeWidth={1.2}
          />
        ))}
        {/* Rollwege zur aktiven Bahn laut Platzkarte, wie Standortschilder: gelber Buchstabe auf Schwarz */}
        {labels.map(({ name, p }, i) => (
          <g key={name + i}>
            <title>{`Taxiway ${name}`}</title>
            <rect
              x={p.x - 3.5}
              y={p.y - 3.5}
              width={7}
              height={7}
              rx={0.6}
              fill="#050806"
              stroke="#f2c14e"
              strokeWidth={0.5}
            />
            <text
              x={p.x}
              y={p.y + 1.8}
              fontSize={5}
              fill="#f2c14e"
              textAnchor="middle"
              fontFamily="monospace"
            >
              {taxiwaySign(name)}
            </text>
          </g>
        ))}
        {/* Wind */}
        {sketch.wind && sketch.wind.speed > 0 && (
          <g transform={`translate(176 26) rotate(${sketch.wind.dir + 180})`}>
            <line
              x1={0}
              y1={9}
              x2={0}
              y2={-9}
              stroke="#9fd0ff"
              strokeWidth={1.2}
              markerEnd="url(#arrowBlue)"
            />
          </g>
        )}
        {sketch.wind && (
          <text
            x={176}
            y={46}
            fontSize={5}
            fill="#9fd0ff"
            textAnchor="middle"
            fontFamily="monospace"
          >
            {sketch.wind.speed > 0
              ? sketch.wind.text.replace(' at ', '/').replace(/ gusting /, 'G')
              : 'calm'}
          </text>
        )}
        {/* Eigenes Flugzeug */}
        {me && (
          <g transform={`translate(${me.x} ${me.y}) rotate(${me.heading ?? 0})`}>
            {me.heading === undefined ? (
              <circle r={3.2} fill="#f2c14e" />
            ) : (
              <path d="M0,-5 L3.5,4 L0,2.2 L-3.5,4 Z" fill="#f2c14e" />
            )}
          </g>
        )}
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 Z" fill="#7dd87d" />
          </marker>
          <marker
            id="arrowBlue"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 Z" fill="#9fd0ff" />
          </marker>
        </defs>
      </svg>
      <figcaption className="px-1 pb-1 text-[0.6875rem] tracking-wider text-muted uppercase">
        {NOT_FOR_NAVIGATION}
      </figcaption>
    </figure>
  )
}
