/**
 * Interaktives Platzrunden-Schema zur aktiven Piste eines Flugplatzes: zivile Rechteckrunde (Links- oder
 * Rechtsrunde) oder militärische Overhead-Runde. Schematisch, keine Navigationskarte.
 *
 * - annotate: Abschnitt beim Überfahren, per Tab oder Antippen hervorheben; ein Kärtchen daneben (schmal:
 *   darunter) erklärt ihn mit Beispiel-Ansage – wie überall als farbige, antippbare Teile mit ▶, aufgelöst mit Platz,
 *   Piste und Seite der Zeichnung. Antippen bzw. Enter heftet die Erklärung an; solange die Maus auf dem Kärtchen ist,
 *   bleibt es stehen. Mit atc (Standard none) Selbstansagen ohne Tower oder Funk mit Tower.
 * - onPick/picked/correct: Übung „Tippe auf die Stelle …“; hideLabels blendet die Abschnittsnamen aus.
 * - pos: eigenes Flugzeug mit Flugrichtung.
 *
 * Geometrie und Namen der Stellen: core/charts/pattern.ts; Erklärungen, Beispiel-Ansagen und Rundenhöhe:
 * content/sketches/pattern.yaml; Beispiel-Funksprüche: core/charts/pattern-example.ts.
 */
import {
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react'
import {
  HIT_WIDTH,
  TAXI_HALF,
  patternCaption,
  patternLayout,
  patternRadio,
  patternShowsAltitude,
  patternText,
  type PatternAtc,
  type PatternLayout,
  type PatternMark,
  type PatternPos,
  type PatternSide,
  type PatternSpot,
  type PatternTexts,
  type PatternVariant,
  type PatternVars,
} from '../core/charts/pattern'
import { patternExample } from '../core/charts/pattern-example'
import type { ResolvedExchange } from '../core/drills/types'
import { t } from '../core/i18n'
import { rich } from '../ui/rich'
import { content, RunContext } from '../ui/run'
import { CompactTransmissionLine, SegmentDetail } from './CallAnatomy'
import { ExchangeAudio } from './audio/ExchangeAudio'

const COL = {
  bg: '#07100c',
  text: '#9fb8a9',
  muted: '#5d7a69',
  leg: '#7dd87d',
  rwy: '#2f4a3a',
  rwyOther: '#25332c',
  rwyDash: '#4b5d53',
  number: '#8aa595',
  taxi: '#3a4f43',
  apron: '#14231c',
  apronLine: '#24382e',
  hold: '#f2c14e',
  plane: '#f2c14e',
  wind: '#9fd0ff',
  /** Hervorhebung (Überfahren, Fokus, gewählt) */
  hi: '#7ec8ff',
  right: '#4ade80',
  wrong: '#f87171',
}

/** Dunkler Rand um Beschriftungen, damit sie auch über Linien lesbar bleiben. */
const HALO = {
  stroke: COL.bg,
  strokeWidth: 3,
  strokeLinejoin: 'round',
  paintOrder: 'stroke',
} as const

type Mark = 'hi' | 'right' | 'wrong'
const markColor = (m: Mark | undefined) =>
  m === 'right' ? COL.right : m === 'wrong' ? COL.wrong : m === 'hi' ? COL.hi : undefined

export interface PatternSketchProps {
  /**
   * Flugplatz: Name und Pistenpaare wie "13/31" – ein Flugplatz aus den Inhalten passt direkt. Mit id lösen sich die
   * Beispiel-Funksprüche im Kärtchen mit genau diesem Platz auf (sonst über Name und Bahnen gesucht).
   */
  airfield: { id?: string; name: string; runways: readonly string[]; elevationFt?: number }
  /** Aktives Pistenende, z. B. "31". Fehlt es oder passt es nicht, gilt das erste Ende des ersten Paars. */
  runway?: string
  /** Links- oder Rechtsrunde (bei overhead: Richtung von Break und Kurven). Standard: left. */
  side?: PatternSide
  /** Zivile Rechteckrunde oder militärische Overhead-Runde. Standard: rect. */
  variant?: PatternVariant
  /** Funk am Platz: ohne Tower (Selbstansagen, Standard) oder mit Tower – bestimmt Erklärung und Beispiel im Kärtchen. */
  atc?: PatternAtc
  /** Eigene Position: Flugzeugsymbol mit Flugrichtung. */
  pos?: PatternPos
  /** Erklären: Abschnitte hervorheben und im Kärtchen mit Beispiel-Ansage erklären. */
  annotate?: boolean
  /** Übungen: Abschnittsnamen ausblenden (Pistennummern bleiben). */
  hideLabels?: boolean
  /** Übung „Tippe auf …“: Antippen bzw. Enter meldet die Stelle. */
  onPick?: (pos: PatternPos) => void
  /** Gewählte Stelle(n): hervorgehoben; nach der Auflösung rot, wenn sie nicht stimmen. */
  picked?: PatternPos | readonly PatternPos[]
  /** Auflösung: richtige Stelle(n) grün. */
  correct?: PatternPos | readonly PatternPos[]
  wind?: { dir: number; speed: number; text: string }
  /** Werte für die Platzhalter der Beispiel-Ansagen ({af}, {callsign}, …); fehlende ergänzt patternVars. */
  vars?: PatternVars
  /** Höhenangabe statt der Vorgabe der Variante (altitude in content/sketches/pattern.yaml). */
  altitude?: string
  /** Mit annotate: Stelle, die das Kärtchen ohne Zutun erklärt (Standard: pos). */
  note?: PatternPos
}

const listOf = (
  x: PatternPos | readonly PatternPos[] | undefined,
): readonly PatternPos[] | undefined =>
  x === undefined ? undefined : typeof x === 'string' ? [x] : x

/**
 * Mit Kärtchen (annotate) folgt es der Maus mit kurzer Verzögerung: Wer vom Abschnitt zum Kärtchen fährt, kreuzt
 * unterwegs oft andere Abschnitte – das Kärtchen soll dabei nicht umspringen (ms).
 */
const HOVER_SWITCH_MS = 140
const HOVER_LEAVE_MS = 180

export function PatternSketch({
  airfield,
  runway,
  side = 'left',
  variant = 'rect',
  atc = 'none',
  pos,
  annotate,
  hideLabels,
  onPick,
  picked,
  correct,
  wind,
  vars,
  altitude,
  note,
}: PatternSketchProps) {
  const layout = useMemo(
    () => patternLayout({ runways: airfield.runways, runway, side, variant }),
    [airfield.runways, runway, side, variant],
  )
  const [hover, setHover] = useState<PatternPos>()
  const [focus, setFocus] = useState<PatternPos>()
  const [pinned, setPinned] = useState<PatternPos>()
  const focusMask = `pattern-focus${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const interactive = !!annotate || !!onPick
  const active = focus ?? hover ?? pinned
  // Ohne Zutun erklärt das Kärtchen die vorgegebene Stelle bzw. die eigene Position
  const fallback = note ?? pos
  const shown =
    active ??
    (annotate && fallback && layout.spots.some((s) => s.pos === fallback) ? fallback : undefined)
  const texts = content.sketches.pattern
  const altText = altitude ?? texts?.altitude[variant] ?? ''
  const solution = listOf(correct)
  const chosen = listOf(picked) ?? []

  const markOf = (p: PatternPos): Mark | undefined => {
    if (solution) {
      if (solution.includes(p)) return 'right'
      if (chosen.includes(p)) return 'wrong'
    } else if (chosen.includes(p)) return 'hi'
    if (interactive && active === p) return 'hi'
    if (annotate && !active && shown === p) return 'hi'
    return undefined
  }

  // Beispiel-Funkspruch der erklärten Stelle mit Platz, Piste und Seite der Zeichnung. Die Schlüssel halten ihn stabil,
  // auch wenn vars bei jedem Rendern neu entsteht – sonst wechselten mit jedem Rendern die Stimmen für ▶.
  const run = useContext(RunContext)
  const varsKey = JSON.stringify(vars ?? {})
  const exampleVars = useMemo(() => JSON.parse(varsKey) as PatternVars, [varsKey])
  const airfieldKey = JSON.stringify([
    airfield.id,
    airfield.name,
    airfield.runways,
    airfield.elevationFt,
  ])
  const example = useMemo(() => {
    if (!annotate || !shown) return undefined
    const [id, name, runways, elevationFt] = JSON.parse(airfieldKey) as [
      string | undefined,
      string,
      string[],
      number | undefined,
    ]
    return patternExample(
      {
        pos: shown,
        variant,
        atc,
        airfield: { id, name, runways, elevationFt },
        layout,
        vars: exampleVars,
      },
      run?.envFor(`pattern-note:${shown}`),
      texts,
    )
  }, [annotate, shown, variant, atc, airfieldKey, layout, exampleVars, run, texts])

  // Verzögertes Überfahren (nur mit Kärtchen) und Kärtchen, das unter der Maus stehen bleibt
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const overCard = useRef(false)
  useEffect(() => () => clearTimeout(timer.current), [])
  const later = (fn: () => void, ms: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(fn, ms)
  }
  const card = {
    enter: () => {
      clearTimeout(timer.current)
      overCard.current = true
    },
    leave: () => {
      overCard.current = false
      later(() => setHover(undefined), HOVER_LEAVE_MS)
    },
  }

  const activate = (p: PatternPos) => {
    onPick?.(p)
    if (annotate) {
      if (pinned === p) {
        setPinned(undefined)
        setHover(undefined)
      } else setPinned(p)
    }
  }
  const zone = {
    enter: (p: PatternPos) => {
      if (!annotate || hover === undefined) {
        clearTimeout(timer.current)
        setHover(p)
      } else if (!overCard.current) later(() => setHover(p), HOVER_SWITCH_MS)
    },
    leave: () => {
      if (!annotate) setHover(undefined)
      else later(() => setHover(undefined), HOVER_LEAVE_MS)
    },
    // Nur Tastaturfokus zählt – ein Mausklick fokussiert auch, soll das Kärtchen aber nicht festhalten
    focus: (p: PatternPos, e: FocusEvent) => {
      let visible = true
      try {
        visible = e.currentTarget.matches(':focus-visible')
      } catch {
        // ältere Engines kennen :focus-visible nicht
      }
      if (visible) setFocus(p)
    },
    blur: () => setFocus(undefined),
    key: (p: PatternPos, e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        activate(p)
      }
    },
  }

  return (
    <figure className="@container rounded-xl border border-line bg-[#07100c] p-2">
      <div
        className={
          annotate ? 'grid gap-2 @lg:grid-cols-[minmax(0,1fr)_17rem] @lg:items-start' : undefined
        }
      >
        <svg
          viewBox={`0 0 ${layout.w} ${layout.h}`}
          className="mx-auto block max-h-[70vh] w-full max-w-[clamp(560px,42vw,820px)] select-none"
          role={interactive ? 'group' : 'img'}
          aria-label={t(
            'sketch.pattern.label',
            airfield.name,
            layout.activeEnd,
            variant === 'overhead',
            side === 'left',
          )}
        >
          <Header layout={layout} name={airfield.name} altitude={altText} wind={wind} />
          <Ground layout={layout} />
          <Runways layout={layout} />

          {/* Runde: Abschnitte in der Luft */}
          {layout.spots
            .filter((s) => !s.ground)
            .map((s) => (
              <Leg
                key={s.pos}
                spot={s}
                mark={markOf(s.pos)}
                dim={interactive && !!active && !markOf(s.pos)}
              />
            ))}

          {/* Bodenpositionen: Hervorhebung, sonst kleine Ringe als Hinweis, wo man tippen kann */}
          {layout.spots
            .filter((s) => s.ground)
            .map((s) => (
              <GroundSpot
                key={s.pos}
                spot={s}
                mark={markOf(s.pos)}
                hint={interactive && s.pos !== pos}
              />
            ))}

          {!hideLabels &&
            layout.spots.map(
              (s) =>
                s.label && (
                  <text
                    key={s.pos}
                    x={s.label.x}
                    y={s.label.y}
                    fontSize={s.label.size}
                    textAnchor={s.label.anchor}
                    fill={markColor(markOf(s.pos)) ?? (s.ground ? COL.muted : COL.text)}
                    {...HALO}
                    fontFamily="monospace"
                    pointerEvents="none"
                  >
                    {s.label.text}
                  </text>
                ),
            )}

          {pos && <Plane spot={layout.spots.find((s) => s.pos === pos)} />}

          {interactive && focus && (
            <FocusRing
              spot={layout.spots.find((s) => s.pos === focus)}
              id={focusMask}
              w={layout.w}
              h={layout.h}
            />
          )}

          {/* Trefferflächen obenauf: Maus, Finger, Tastatur */}
          {interactive &&
            layout.spots.map((s) => {
              const name = patternText(s.pos, variant)
              return (
                <path
                  key={s.pos}
                  d={s.hit}
                  data-pos={s.pos}
                  fill={s.area ? 'transparent' : 'none'}
                  stroke="transparent"
                  strokeWidth={hitWidth(s)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents={s.area ? 'all' : 'stroke'}
                  tabIndex={0}
                  role="button"
                  aria-label={hideLabels ? name.where : t('sketch.pattern.spot', name.de, name.en)}
                  aria-pressed={onPick ? chosen.includes(s.pos) : pinned === s.pos}
                  className={`outline-none ${onPick ? 'cursor-pointer' : 'cursor-help'}`}
                  onMouseEnter={() => zone.enter(s.pos)}
                  onMouseLeave={zone.leave}
                  onFocus={(e) => zone.focus(s.pos, e)}
                  onBlur={zone.blur}
                  onClick={() => activate(s.pos)}
                  onKeyDown={(e) => zone.key(s.pos, e)}
                />
              )
            })}
        </svg>
        {annotate && (
          <NoteCard
            pos={shown}
            texts={texts}
            variant={variant}
            atc={atc}
            altitude={altText}
            pinned={!!pinned && shown === pinned}
            example={example}
            onMouseEnter={card.enter}
            onMouseLeave={card.leave}
          />
        )}
      </div>
      <figcaption className="px-1 pt-1.5 pb-0.5 text-[0.6875rem] tracking-wider text-muted uppercase">
        {patternCaption(variant, side, layout.activeEnd)}
      </figcaption>
    </figure>
  )
}

// ---------------------------------------------------------------------------
// Zeichnung
// ---------------------------------------------------------------------------

const at = (m: PatternMark, scale = 1) =>
  `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${m.heading})${scale !== 1 ? ` scale(${scale})` : ''}`

/** Strichbreite der Trefferfläche einer Stelle (HIT_WIDTH). */
const hitWidth = (s: PatternSpot) =>
  s.area ? HIT_WIDTH.area : s.ground ? HIT_WIDTH.ground : HIT_WIDTH.air

function Header({
  layout,
  name,
  altitude,
  wind,
}: {
  layout: PatternLayout
  name: string
  altitude: string
  wind?: { dir: number; speed: number; text: string }
}) {
  const right = layout.w - 10
  return (
    <g pointerEvents="none">
      <text x={8} y={13} fontSize={10} fill={COL.text} fontFamily="monospace">
        {`${name.toUpperCase()} · RWY ${layout.activeEnd}`}
      </text>
      <text x={8} y={25} fontSize={8} fill={COL.muted} fontFamily="monospace">
        {altitude}
      </text>
      {/* Nordpfeil */}
      <g transform={`translate(${right} 15)`}>
        <path d="M0,-8 L3,1 L0,-1 L-3,1 Z" fill={COL.text} />
        <text x={0} y={9} fontSize={6} fill={COL.text} textAnchor="middle" fontFamily="monospace">
          N
        </text>
      </g>
      {/* Wind: Pfeil zeigt, wohin der Wind weht */}
      {wind && wind.speed > 0 && (
        <g transform={`translate(${right - 22} 15) rotate(${wind.dir + 180})`}>
          <line x1={0} y1={8} x2={0} y2={-5} stroke={COL.wind} strokeWidth={1.2} />
          <path d="M0,-8 L2.8,-3 L-2.8,-3 Z" fill={COL.wind} />
        </g>
      )}
      {wind && (
        <text
          x={right - (wind.speed > 0 ? 34 : 14)}
          y={18}
          fontSize={8}
          fill={COL.wind}
          textAnchor="end"
          fontFamily="monospace"
        >
          {wind.speed > 0 ? wind.text.replace(' at ', '/').replace(/ gusting /, 'G') : 'calm'}
        </text>
      )}
    </g>
  )
}

function Ground({ layout }: { layout: PatternLayout }) {
  return (
    <g pointerEvents="none">
      <path d={layout.apron} fill={COL.apron} stroke={COL.apronLine} strokeWidth={0.6} />
      {layout.taxiways.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={COL.taxi}
          strokeWidth={TAXI_HALF * 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {/* Haltelinien an jeder Kreuzung und Einmündung von Rollweg und Piste – keine Ziele zum Antippen */}
      {layout.holdLines.map((d, i) => (
        <path key={i} d={d} stroke={COL.hold} strokeWidth={1.2} />
      ))}
    </g>
  )
}

function Runways({ layout }: { layout: PatternLayout }) {
  // Aktive Bahn zuletzt, damit sie obenauf liegt
  const sorted = [...layout.runways].sort((a, b) => Number(a.active) - Number(b.active))
  return (
    <g pointerEvents="none">
      {sorted.map((r, i) => (
        <g key={i}>
          <line
            x1={r.a.x}
            y1={r.a.y}
            x2={r.b.x}
            y2={r.b.y}
            stroke={r.active ? COL.rwy : COL.rwyOther}
            strokeWidth={r.half * 2}
          />
          <line
            x1={r.a.x}
            y1={r.a.y}
            x2={r.b.x}
            y2={r.b.y}
            stroke={r.active ? COL.leg : COL.rwyDash}
            strokeWidth={0.6}
            strokeDasharray="3 2"
          />
        </g>
      ))}
      {layout.numbers.map((n, i) => (
        <text
          key={i}
          x={n.x}
          y={n.y}
          fontSize={n.size}
          textAnchor={n.anchor}
          fill={i === 0 ? COL.leg : COL.number}
          {...HALO}
          fontFamily="monospace"
        >
          {n.text}
        </text>
      ))}
    </g>
  )
}

function Leg({ spot, mark, dim }: { spot: PatternSpot; mark?: Mark; dim: boolean }) {
  const col = markColor(mark) ?? COL.leg
  return (
    <g opacity={dim ? 0.35 : 1} pointerEvents="none">
      {mark && (
        <path
          d={spot.d}
          fill="none"
          stroke={col}
          strokeOpacity={0.22}
          strokeWidth={8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <path
        d={spot.d}
        fill="none"
        stroke={col}
        strokeWidth={mark ? 2.2 : 1.5}
        strokeDasharray={spot.dashed ? '4 3' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {spot.chevron && (
        <path
          d="M-3,2 L0,-1.6 L3,2"
          transform={at(spot.chevron)}
          fill="none"
          stroke={col}
          strokeWidth={1.3}
        />
      )}
      {spot.arrow && <path d="M0,0 L3.2,6.5 L-3.2,6.5 Z" transform={at(spot.arrow)} fill={col} />}
      {spot.far && (
        // Bruchstriche: Der Weg beginnt weiter draußen
        <g transform={at(spot.far)}>
          <path d="M-5,2.6 L5,-0.6" stroke={COL.bg} strokeWidth={3} />
          <path d="M-5,1 L5,-2.2 M-5,4.2 L5,1" stroke={COL.muted} strokeWidth={0.9} />
        </g>
      )}
    </g>
  )
}

function GroundSpot({ spot, mark, hint }: { spot: PatternSpot; mark?: Mark; hint: boolean }) {
  const col = markColor(mark)
  if (!col) {
    return hint ? (
      <circle
        cx={spot.plane.x}
        cy={spot.plane.y}
        r={2.4}
        fill="none"
        stroke={COL.hi}
        strokeOpacity={0.65}
        strokeWidth={0.9}
        pointerEvents="none"
      />
    ) : null
  }
  return spot.area ? (
    <path
      d={spot.d}
      fill={col}
      fillOpacity={0.22}
      stroke={col}
      strokeWidth={1.4}
      pointerEvents="none"
    />
  ) : (
    <g pointerEvents="none">
      <path
        d={spot.d}
        fill="none"
        stroke={col}
        strokeOpacity={0.25}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <path d={spot.d} fill="none" stroke={col} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  )
}

/**
 * Tastaturfokus: gestrichelte Kontur um die Trefferfläche der Stelle – auch dort zu sehen, wo die Stelle ohnehin
 * hervorgehoben ist (gewählt in der Mehrfachauswahl, aufgelöst, angeheftet). Eine Maske lässt nur einen schmalen Ring
 * knapp außerhalb der Trefferfläche frei; darin ein gestrichelter breiter Strich (die Seiten) und gestrichelte Kreise
 * an den Enden (die runden Kappen – runde Strichenden würden die Striche zu einer Linie verschmelzen).
 */
function FocusRing({ spot, id, w, h }: { spot?: PatternSpot; id: string; w: number; h: number }) {
  if (!spot) return null
  const outer = hitWidth(spot) + 3
  const ring = 1.3
  const pts = spot.hitPoints
  const ends = spot.area ? [] : [pts[0], pts[pts.length - 1]]
  return (
    <g pointerEvents="none">
      {/* Im Koordinatensystem der Zeichnung – sonst schrumpft die Maske bei geraden Abschnitten auf deren Ausdehnung 0 */}
      <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
        {[
          { color: 'white', width: outer },
          { color: 'black', width: outer - 2 * ring },
        ].map(({ color, width }) => (
          <path
            key={color}
            d={spot.hit}
            fill={spot.area ? color : 'none'}
            stroke={color}
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </mask>
      <g mask={`url(#${id})`} fill="none" stroke={COL.hi} strokeDasharray="3 2">
        <path d={spot.hit} strokeWidth={outer} strokeLinejoin="round" />
        {ends.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={(outer - ring) / 2} strokeWidth={2 * ring} />
        ))}
      </g>
    </g>
  )
}

function Plane({ spot }: { spot?: PatternSpot }) {
  if (!spot) return null
  return (
    <path
      d="M0,-5 L3.5,4 L0,2.2 L-3.5,4 Z"
      transform={at(spot.plane, 1.5)}
      fill={COL.plane}
      stroke={COL.bg}
      strokeWidth={0.6}
      strokeLinejoin="round"
      pointerEvents="none"
    />
  )
}

// ---------------------------------------------------------------------------
// Erklärkärtchen
// ---------------------------------------------------------------------------

function NoteCard({
  pos,
  texts,
  variant,
  atc,
  altitude,
  pinned,
  example,
  onMouseEnter,
  onMouseLeave,
}: {
  pos?: PatternPos
  /** Erklärung und Beispiel je Stelle (content/sketches/pattern.yaml). */
  texts?: PatternTexts
  variant: PatternVariant
  atc: PatternAtc
  altitude: string
  pinned: boolean
  /** Beispiel-Funkspruch der Stelle (patternExample). */
  example?: ResolvedExchange
  onMouseEnter: () => void
  onMouseLeave: () => void
}) {
  const name = pos ? patternText(pos, variant) : undefined
  const radio = pos && texts ? patternRadio(texts, pos, variant, atc) : undefined
  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="min-h-[7.5rem] rounded-lg border border-line bg-panel px-3.5 py-2.5 text-sm leading-snug text-muted"
    >
      {pos && name && radio ? (
        <>
          <div className="mb-1 flex flex-wrap items-baseline gap-x-2 font-semibold text-text">
            <span
              className="h-2 w-2 shrink-0 self-center rounded-full"
              style={{ background: COL.hi }}
            />
            {name.de}
            <span className="font-mono text-xs font-normal text-muted">{name.en}</span>
            {pinned && (
              <span className="ml-auto text-xs font-normal text-muted">{t('sketch.pinned')}</span>
            )}
          </div>
          <p>{radio.body}</p>
          {texts && patternShowsAltitude(texts, pos) && (
            <p className="mt-1.5 text-xs">
              {rich(t('sketch.pattern.altitude', altitude), {
                value: (text) => <span className="font-mono text-text">{text}</span>,
              })}
            </p>
          )}
          <div className="mt-2 border-t border-line pt-2">
            {radio.call ? (
              <>
                <div className="mb-1 text-xs tracking-wider uppercase">
                  {t('sketch.pattern.example', radio.by === 'atc')}
                </div>
                {example && <ExampleCall key={`${pos}:${atc}:${example.id}`} exchange={example} />}
                {radio.practice && <p className="mt-1 text-xs">{t('sketch.pattern.practice')}</p>}
              </>
            ) : (
              <>
                <div className="mb-0.5 text-xs tracking-wider uppercase">
                  {t('sketch.pattern.radio')}
                </div>
                <p>{radio.silent}</p>
              </>
            )}
          </div>
        </>
      ) : (
        <p>{t('sketch.pattern.hint')}</p>
      )}
    </div>
  )
}

/**
 * Beispiel im Kärtchen wie überall in der App: farbige, antippbare Teile (darunter, was der Teil aussagt) und ▶ zum
 * Anhören – kompakt, ohne die Spalte mit dem Sprecher.
 */
function ExampleCall({ exchange }: { exchange: ResolvedExchange }) {
  const [sel, setSel] = useState<[number, number] | null>(null)
  const selected = sel ? (exchange.transmissions[sel[0]]?.segments[sel[1]] ?? null) : null
  const parts = exchange.transmissions.some((t) => !t.skip && t.segments.length > 1)
  return (
    <ExchangeAudio transmissions={exchange.transmissions}>
      <div className="space-y-1">
        {exchange.transmissions.map((t, ti) =>
          t.skip ? null : (
            <CompactTransmissionLine
              key={ti}
              t={t}
              selectedIndex={sel?.[0] === ti ? sel[1] : null}
              // Ein einziges Stück (Beispiel ohne Funkspruch in den Inhalten) hat nichts zu erklären
              onSelect={
                parts
                  ? (si) => setSel(sel?.[0] === ti && sel[1] === si ? null : [ti, si])
                  : undefined
              }
            />
          ),
        )}
      </div>
      {selected ? (
        <div className="mt-1.5 rounded-md bg-black/20 px-2.5 py-2">
          <SegmentDetail seg={selected} compact />
        </div>
      ) : (
        parts && <p className="mt-1 text-xs">{t('sketch.pattern.exampleHint')}</p>
      )}
    </ExchangeAudio>
  )
}
