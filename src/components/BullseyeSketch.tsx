/**
 * Baustein ::sketch{kind=…} für Leseseiten: feste Skizzen zum Bullseye (Modul E1).
 * - bullseye:  ein Kontakt, zwei Jäger – eine Bullseye-Meldung gilt für alle, BRAA wäre für jeden anders
 * - from-to:   eigene Position vom Bullseye und der Gegenkurs zum Bullseye
 * - variation: rechtweisend und magnetisch Nord bei Missweisung Ost und West (east is least, west is best)
 * - clock:     Verkehrshinweis nach der Uhr (Modul 2): 12 Uhr ist der Weg über Grund, mit Vorhaltewinkel zeigt die Nase
 *              daneben (FAA AIM 4-1-15)
 * - light-signals: Lichtkanone des Towers (Modul 3, Funkausfall): sechs Signale zum Antippen, Bedeutung in der Luft und am
 *              Boden (FAA AIM 4-3-13, JO 7110.65 3-2-1). Blinkende Signale haben einen gestrichelten Ring und blinken –
 *              mit „Bewegung reduzieren“ (prefers-reduced-motion) bleiben sie ruhig, der Ring unterscheidet sie weiter.
 * - tanker-boom, tanker-korb: Positionen am Tanker von oben (Modul Z3): Beobachtung, Wartestellung, Kontakt, Reform – zum
 *              Antippen, mit Erklärung und dem Funk an dieser Stelle (Korea-BEM Kap. 6, TO 1F-16CM/AM-1 BMS Kap. 37,
 *              BMS Training Manual 4D; am Korb der Ablauf mit Readback als Praxis).
 * - traeger-case1, traeger-case3: Trägeranflug (Modul Z4) – Case I von oben (Stack, Initial, Break, Downwind, Abeam, 90,
 *              45, Groove) und Case III im Seitenprofil (Marshal, Commencing, Platform, 1.200 ft, Needles, ¾ NM), jeweils
 *              zum Antippen mit Erklärung und dem Funk an dieser Stelle (CNATRA P-1211, NAVEDTRA 14342A, DCS Supercarrier
 *              Operations Guide). Schematisch, nicht maßstabsgetreu.
 * - abfangen: ein Abfang von oben (Modul E4) – Annäherung, Deckung, Identifizieren, Zeichen geben, Entlassen, zum Antippen
 *              (EASA SERA.11015 mit GM2, FAA AIM 5-6-13 und 5-6-14).
 * Beschriftungen in der Skizze: Tanker, Träger und Abfangen englisch wie auf einer echten Skizze (Positionen, Fixe, Höhen), Uhr,
 * Lichtsignale und die Bullseye-Skizzen deutsch (reine Erklärbilder); Bildunterschriften und Erklärkärtchen deutsch.
 * Texte: Was man antippen kann (Lichtsignale, Positionen am Tanker und beim Abfangen, Stellen am Träger), steht mit Name, Erklärung und
 * Funk in content/sketches/<kind>.yaml; hier stehen Lage, Farbe und Blinken. Beschriftungen, Bedienhinweise und
 * Bildunterschriften kommen aus dem Katalog (Bereich sketch).
 * Koordinaten in NM wie in Scope.tsx: x = Osten, y = Norden; Peilungen im Uhrzeigersinn ab Nord.
 */
import { useState, type ReactNode } from 'react'
import type {
  LightSignalText,
  SketchKind,
  SketchSpotId,
  SketchSpotText,
  SpotSketch,
} from '../core/content/schema'
import { t, type MessageKey } from '../core/i18n'
import { bearingDeg, distNm, polar, type Point } from '../core/random/geo'
import { content } from '../ui/run'

const C = {
  bg: '#06120c',
  ring: '#1f3a2b',
  ringText: '#4f7d63',
  phosphor: '#7dd87d',
  muted: '#8fa69a',
  text: '#d9e5dd',
  amber: '#f2c14e',
  contact: '#c0504d',
  contactText: '#ffb3b3',
  own: '#7ec8ff',
}

const fmt = (b: number) => String(Math.round(b) === 0 ? 360 : Math.round(b)).padStart(3, '0')

/** Punkt in SVG-Koordinaten (y nach unten) bei Maßstab s Pixel je NM um den Ursprung o. */
function at(o: { x: number; y: number }, s: number, p: Point) {
  return { x: o.x + p.x * s, y: o.y - p.y * s }
}

/** Bogen im Uhrzeigersinn von Peilung a nach Peilung b mit Radius r (Pixel) um c. */
function arc(c: { x: number; y: number }, r: number, a: number, b: number) {
  const p = (deg: number) => ({
    x: c.x + Math.sin((deg * Math.PI) / 180) * r,
    y: c.y - Math.cos((deg * Math.PI) / 180) * r,
  })
  const sweep = (((b - a) % 360) + 360) % 360
  const s = p(a)
  const e = p(b)
  return `M${s.x.toFixed(1)},${s.y.toFixed(1)} A${r},${r} 0 ${sweep > 180 ? 1 : 0} 1 ${e.x.toFixed(1)},${e.y.toFixed(1)}`
}

/** Pfeilspitze am Ende einer Linie von a nach b. */
function Arrow({
  a,
  b,
  color,
  width = 1.4,
}: {
  a: { x: number; y: number }
  b: { x: number; y: number }
  color: string
  width?: number
}) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x)
  const h = 7
  const p1 = { x: b.x - h * Math.cos(ang - 0.4), y: b.y - h * Math.sin(ang - 0.4) }
  const p2 = { x: b.x - h * Math.cos(ang + 0.4), y: b.y - h * Math.sin(ang + 0.4) }
  return (
    <g>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={width} />
      <path d={`M${b.x},${b.y} L${p1.x},${p1.y} L${p2.x},${p2.y} Z`} fill={color} />
    </g>
  )
}

function Bullseye({ c }: { c: { x: number; y: number } }) {
  return (
    <g>
      <circle cx={c.x} cy={c.y} r={5} fill="none" stroke={C.phosphor} strokeWidth={1.4} />
      <circle cx={c.x} cy={c.y} r={1.8} fill={C.phosphor} />
    </g>
  )
}

function Contact({ c, label }: { c: { x: number; y: number }; label?: string }) {
  return (
    <g>
      <rect
        x={c.x - 5}
        y={c.y - 5}
        width={10}
        height={10}
        transform={`rotate(45 ${c.x} ${c.y})`}
        fill={C.contact}
      />
      {label && (
        <text x={c.x + 9} y={c.y - 6} fontSize={11} fill={C.contactText} fontFamily="monospace">
          {label}
        </text>
      )}
    </g>
  )
}

function Fighter({
  c,
  heading,
  label,
  dx = 9,
  dy = 14,
}: {
  c: { x: number; y: number }
  heading: number
  label: string
  dx?: number
  dy?: number
}) {
  return (
    <g>
      <g transform={`translate(${c.x} ${c.y}) rotate(${heading})`}>
        <path d="M0,-8 L5.5,6 L0,3.5 L-5.5,6 Z" fill={C.own} />
      </g>
      <text x={c.x + dx} y={c.y + dy} fontSize={11} fill={C.own} fontFamily="monospace">
        {label}
      </text>
    </g>
  )
}

function Frame({
  viewBox,
  label,
  children,
  maxW = 'max-w-[clamp(460px,32vw,640px)]',
}: {
  viewBox: string
  label: string
  children: ReactNode
  maxW?: string
}) {
  return (
    <svg
      viewBox={viewBox}
      className={`w-full ${maxW} rounded-xl border border-line`}
      style={{ background: C.bg }}
      role="img"
      aria-label={label}
    >
      {children}
    </svg>
  )
}

function NorthMark({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <g>
      <Arrow a={{ x, y: y + 22 }} b={{ x, y }} color={C.muted} width={1.2} />
      <text x={x} y={y - 5} fontSize={10} fill={C.muted} textAnchor="middle" fontFamily="monospace">
        {text}
      </text>
    </g>
  )
}

// ---------------------------------------------------------------------------- bullseye

function SketchBullseye() {
  const o = { x: 190, y: 150 }
  const s = 2.6
  const contact: Point = polar({ x: 0, y: 0 }, 45, 40)
  const a: Point = polar({ x: 0, y: 0 }, 250, 34)
  const b: Point = polar({ x: 0, y: 0 }, 160, 30)
  const C0 = at(o, s, contact)
  const A = at(o, s, a)
  const B = at(o, s, b)
  const mid = (p: { x: number; y: number }, q: { x: number; y: number }) => ({
    x: (p.x + q.x) / 2,
    y: (p.y + q.y) / 2,
  })
  const braa = (p: Point) => `${fmt(bearingDeg(p, contact))}/${Math.round(distNm(p, contact))}`
  const mA = mid(A, C0)
  const mB = mid(B, C0)
  return (
    <Frame viewBox="0 0 380 290" label={t('sketch.bullseye.label')}>
      {[20, 40].map((r) => (
        <g key={r}>
          <circle cx={o.x} cy={o.y} r={r * s} fill="none" stroke={C.ring} strokeWidth={1} />
          <text
            x={o.x + 3}
            y={o.y - r * s - 3}
            fontSize={9}
            fill={C.ringText}
            fontFamily="monospace"
          >
            {`${r} NM`}
          </text>
        </g>
      ))}
      <line
        x1={o.x}
        y1={o.y}
        x2={o.x}
        y2={o.y - 125}
        stroke={C.ring}
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      <NorthMark x={28} y={30} text="N" />
      {/* BRAA von A und B aus – für jeden anders */}
      <line
        x1={A.x}
        y1={A.y}
        x2={C0.x}
        y2={C0.y}
        stroke={C.muted}
        strokeWidth={1}
        strokeDasharray="4 3"
      />
      <line
        x1={B.x}
        y1={B.y}
        x2={C0.x}
        y2={C0.y}
        stroke={C.muted}
        strokeWidth={1}
        strokeDasharray="4 3"
      />
      <text
        x={mA.x - 6}
        y={mA.y - 8}
        fontSize={10}
        fill={C.muted}
        textAnchor="end"
        fontFamily="monospace"
      >
        {t('sketch.bullseye.from', 'A', braa(a))}
      </text>
      <text x={mB.x + 8} y={mB.y + 14} fontSize={10} fill={C.muted} fontFamily="monospace">
        {t('sketch.bullseye.from', 'B', braa(b))}
      </text>
      {/* Bullseye-Strahl */}
      <path d={arc(o, 30, 0, 45)} fill="none" stroke={C.amber} strokeWidth={1.4} />
      <text x={o.x + 15} y={o.y - 36} fontSize={11} fill={C.amber} fontFamily="monospace">
        045°
      </text>
      <Arrow a={o} b={{ x: C0.x - 5, y: C0.y + 5 }} color={C.amber} width={1.8} />
      <text
        x={(o.x + C0.x) / 2 + 10}
        y={(o.y + C0.y) / 2 + 12}
        fontSize={11}
        fill={C.amber}
        fontFamily="monospace"
      >
        {'40 NM'}
      </text>
      <Bullseye c={o} />
      <text
        x={o.x - 8}
        y={o.y + 18}
        fontSize={10}
        fill={C.phosphor}
        textAnchor="end"
        fontFamily="monospace"
      >
        {'BULLSEYE'}
      </text>
      <Contact c={C0} label={t('sketch.bullseye.contact')} />
      <Fighter c={A} heading={60} label="A" dx={-16} dy={4} />
      <Fighter c={B} heading={20} label="B" />
      <text x={190} y={280} fontSize={12} fill={C.amber} textAnchor="middle" fontFamily="monospace">
        {t('sketch.bullseye.note')}
      </text>
    </Frame>
  )
}

// ---------------------------------------------------------------------------- from-to

function SketchFromTo() {
  const o = { x: 230, y: 160 }
  const s = 2.6
  const ownP: Point = polar({ x: 0, y: 0 }, 300, 40)
  const own = at(o, s, ownP)
  const ang = (300 * Math.PI) / 180
  const near = { x: o.x + Math.sin(ang) * 9, y: o.y - Math.cos(ang) * 9 }
  const nearOwn = { x: own.x - Math.sin(ang) * 11, y: own.y + Math.cos(ang) * 11 }
  // Rückweg leicht versetzt neben dem Strahl, damit beide Pfeile sichtbar bleiben
  const off = { x: Math.cos(ang) * 7, y: Math.sin(ang) * 7 }
  const back = {
    a: { x: nearOwn.x + off.x, y: nearOwn.y + off.y },
    b: { x: near.x + off.x, y: near.y + off.y },
  }
  return (
    <Frame viewBox="0 0 380 270" label={t('sketch.fromTo.label')}>
      <circle cx={o.x} cy={o.y} r={40 * s} fill="none" stroke={C.ring} strokeWidth={1} />
      <text x={o.x + 3} y={o.y - 40 * s - 3} fontSize={9} fill={C.ringText} fontFamily="monospace">
        {'40 NM'}
      </text>
      {/* Nordlinien am Bullseye und am eigenen Flugzeug */}
      <line
        x1={o.x}
        y1={o.y}
        x2={o.x}
        y2={o.y - 125}
        stroke={C.ring}
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      <line
        x1={own.x}
        y1={own.y}
        x2={own.x}
        y2={own.y - 60}
        stroke={C.ring}
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      <NorthMark x={352} y={30} text="N" />
      {/* vom Bullseye zu dir: 300 */}
      <path d={arc(o, 22, 0, 300)} fill="none" stroke={C.amber} strokeWidth={1.2} />
      <text x={o.x + 28} y={o.y + 6} fontSize={11} fill={C.amber} fontFamily="monospace">
        300°
      </text>
      <Arrow a={near} b={nearOwn} color={C.amber} width={1.6} />
      {/* von dir zum Bullseye: 120 */}
      <Arrow a={back.a} b={back.b} color={C.own} width={1.2} />
      <path d={arc(own, 34, 0, 120)} fill="none" stroke={C.own} strokeWidth={1.2} />
      <text x={own.x + 30} y={own.y - 30} fontSize={11} fill={C.own} fontFamily="monospace">
        120°
      </text>
      <Bullseye c={o} />
      <text x={o.x + 9} y={o.y + 20} fontSize={10} fill={C.phosphor} fontFamily="monospace">
        {'BULLSEYE'}
      </text>
      <Fighter c={own} heading={120} label={t('sketch.you')} dx={-26} dy={4} />
      <text x={20} y={236} fontSize={11} fill={C.amber} fontFamily="monospace">
        {t('sketch.fromTo.position')}
      </text>
      <text x={20} y={254} fontSize={11} fill={C.own} fontFamily="monospace">
        {t('sketch.fromTo.back')}
      </text>
    </Frame>
  )
}

// ---------------------------------------------------------------------------- variation

function VariationPanel({ east }: { east: boolean }) {
  const o = { x: 140, y: 205 }
  const v = east ? 10 : -10
  const tru = 50
  const mag = tru - v
  const len = 150
  const tip = (deg: number, r = len) => ({
    x: o.x + Math.sin((deg * Math.PI) / 180) * r,
    y: o.y - Math.cos((deg * Math.PI) / 180) * r,
  })
  const tn = tip(0)
  const mn = tip(v)
  const ray = tip(tru, 140)
  const rayEnd = tip(tru, 134)
  // Beschriftung der Nordpfeile: der weiter links liegende nach links, der andere nach rechts
  const tnLeft = east
  return (
    <Frame viewBox="0 0 280 290" label={t('sketch.variation.label', east)} maxW="max-w-[300px]">
      <text x={140} y={20} fontSize={13} fill={C.text} textAnchor="middle" fontFamily="monospace">
        {t('sketch.variation.title', east)}
      </text>
      <Arrow a={o} b={tn} color={C.muted} />
      <Arrow a={o} b={mn} color={C.phosphor} />
      <text
        x={tn.x + (tnLeft ? -6 : 6)}
        y={tn.y + 4}
        fontSize={10}
        fill={C.muted}
        textAnchor={tnLeft ? 'end' : 'start'}
        fontFamily="monospace"
      >
        {t('sketch.variation.trueNorth')}
      </text>
      <text
        x={tn.x + (tnLeft ? -6 : 6)}
        y={tn.y + 16}
        fontSize={9}
        fill={C.muted}
        textAnchor={tnLeft ? 'end' : 'start'}
        fontFamily="monospace"
      >
        {t('sketch.variation.trueNorthUse')}
      </text>
      <text
        x={mn.x + (tnLeft ? 6 : -6)}
        y={mn.y + 4}
        fontSize={10}
        fill={C.phosphor}
        textAnchor={tnLeft ? 'start' : 'end'}
        fontFamily="monospace"
      >
        {t('sketch.variation.magneticNorth')}
      </text>
      <text
        x={mn.x + (tnLeft ? 6 : -6)}
        y={mn.y + 16}
        fontSize={9}
        fill={C.phosphor}
        textAnchor={tnLeft ? 'start' : 'end'}
        fontFamily="monospace"
      >
        {t('sketch.variation.magneticNorthUse')}
      </text>
      {/* Strahl zum Kontakt */}
      <line x1={o.x} y1={o.y} x2={rayEnd.x} y2={rayEnd.y} stroke={C.amber} strokeWidth={1.6} />
      <Contact c={ray} />
      {/* Winkel ab rechtweisend Nord (innen) und ab magnetisch Nord (außen) */}
      <path d={arc(o, 46, 0, tru)} fill="none" stroke={C.muted} strokeWidth={1.3} />
      <path d={arc(o, 74, v, tru)} fill="none" stroke={C.phosphor} strokeWidth={1.3} />
      <text x={o.x + 36} y={o.y - 12} fontSize={11} fill={C.muted} fontFamily="monospace">
        {fmt(tru)}
      </text>
      <text x={o.x + 60} y={o.y - 50} fontSize={11} fill={C.phosphor} fontFamily="monospace">
        {fmt(mag)}
      </text>
      <Bullseye c={o} />
      <text x={140} y={250} fontSize={11} fill={C.text} textAnchor="middle" fontFamily="monospace">
        {t('sketch.variation.sum', east, fmt(tru), fmt(mag))}
      </text>
      <text x={140} y={270} fontSize={11} fill={C.amber} textAnchor="middle" fontFamily="monospace">
        {east ? 'east is least' : 'west is best'}
      </text>
    </Frame>
  )
}

function SketchVariation() {
  return (
    <div className="flex flex-wrap gap-3">
      <VariationPanel east />
      <VariationPanel east={false} />
    </div>
  )
}

// ---------------------------------------------------------------------------- clock

function SketchClock() {
  const c = { x: 190, y: 138 }
  const r = 92
  const crab = -14 // Nase gegen den Wind von links gedreht
  const hour = (h: number, rr: number) => {
    const a = (h * 30 * Math.PI) / 180
    return { x: c.x + Math.sin(a) * rr, y: c.y - Math.cos(a) * rr }
  }
  const traffic = hour(2, r * 0.6)
  const nose = {
    x: c.x + Math.sin((crab * Math.PI) / 180) * (r + 18),
    y: c.y - Math.cos((crab * Math.PI) / 180) * (r + 18),
  }
  return (
    <Frame viewBox="0 0 380 280" label={t('sketch.clock.label')}>
      <circle cx={c.x} cy={c.y} r={r} fill="none" stroke={C.ring} strokeWidth={1} />
      {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => {
        const tick = hour(h, r + 13)
        const k = hour(h, r)
        const k2 = hour(h, r - 6)
        return (
          <g key={h}>
            <line x1={k.x} y1={k.y} x2={k2.x} y2={k2.y} stroke={C.ringText} strokeWidth={1} />
            <text
              x={tick.x}
              y={tick.y + 4}
              fontSize={h % 3 === 0 ? 12 : 10}
              fill={h % 3 === 0 ? C.text : C.ringText}
              textAnchor="middle"
              fontFamily="monospace"
            >
              {h}
            </text>
          </g>
        )
      })}
      {/* Weg über Grund = 12 Uhr für den Lotsen */}
      <line
        x1={c.x}
        y1={c.y + r - 10}
        x2={c.x}
        y2={c.y - r + 10}
        stroke={C.phosphor}
        strokeWidth={1.2}
        strokeDasharray="5 4"
      />
      <text x={c.x + 6} y={c.y + r - 14} fontSize={10} fill={C.phosphor} fontFamily="monospace">
        {t('sketch.clock.track')}
      </text>
      {/* Nase mit Vorhaltewinkel */}
      <line
        x1={c.x}
        y1={c.y}
        x2={nose.x}
        y2={nose.y}
        stroke={C.own}
        strokeWidth={1}
        strokeDasharray="2 3"
      />
      <text
        x={nose.x - 4}
        y={nose.y - 4}
        fontSize={10}
        fill={C.own}
        textAnchor="end"
        fontFamily="monospace"
      >
        {t('sketch.clock.nose')}
      </text>
      {/* Wind von links */}
      <Arrow a={{ x: 26, y: 60 }} b={{ x: 70, y: 60 }} color={C.muted} width={1.2} />
      <text x={26} y={50} fontSize={10} fill={C.muted} fontFamily="monospace">
        {t('sketch.clock.wind')}
      </text>
      <Fighter c={c} heading={crab} label={t('sketch.you')} dx={-24} dy={16} />
      <Contact c={traffic} label={'traffic'} />
      <text
        x={traffic.x + 9}
        y={traffic.y + 10}
        fontSize={10}
        fill={C.contactText}
        fontFamily="monospace"
      >
        {"2 o'clock"}
      </text>
      <text x={190} y={262} fontSize={11} fill={C.amber} textAnchor="middle" fontFamily="monospace">
        {"„traffic, two o'clock, five miles“"}
      </text>
    </Frame>
  )
}

// ---------------------------------------------------------------------------- light-signals

type SignalMode = 'steady' | 'flash' | 'alternate'
type Where = 'air' | 'ground'

const LIGHT = { green: '#5be07a', red: '#ff5a4f', white: '#f4f1e6' }

/** Farbe und Art je Signal; Bezeichnung und Bedeutung stehen in content/sketches/light-signals.yaml. */
const SIGNAL_LOOK: Record<SketchSpotId<'light-signals'>, { color: string; mode: SignalMode }> = {
  'steady-green': { color: LIGHT.green, mode: 'steady' },
  'flashing-green': { color: LIGHT.green, mode: 'flash' },
  'steady-red': { color: LIGHT.red, mode: 'steady' },
  'flashing-red': { color: LIGHT.red, mode: 'flash' },
  'flashing-white': { color: LIGHT.white, mode: 'flash' },
  alternating: { color: LIGHT.red, mode: 'alternate' },
}

/** Ein Signal: Bezeichnung und Bedeutung (deutsch und Wortlaut der AIM, TBL 4-3-1) aus den Inhalten, Aussehen von hier. */
type LightSignal = LightSignalText & { color: string; mode: SignalMode }

/** Die Signale in der Reihenfolge der Inhalte (FAA AIM 4-3-13 und JO 7110.65 3-2-1). */
function lightSignals(): LightSignal[] {
  return (content.sketches['light-signals'] ?? []).flatMap((s) => {
    const look = SIGNAL_LOOK[s.id as SketchSpotId<'light-signals'>]
    return look ? [{ ...s, ...look }] : []
  })
}

/**
 * Ein Signal „anschalten“: draw zeichnet die Form mit Füllung und Randfarbe. Blinken und Wechseln laufen als SMIL; mit
 * „Bewegung reduzieren“ verschwindet die animierte Fassung, und eine ruhige tritt an ihre Stelle (beim Wechsel rot mit
 * grünem Rand).
 */
function Lit({ s, draw }: { s: LightSignal; draw: (fill: string, edge: string) => ReactNode }) {
  const blink = (child: ReactNode, values: string, dur: string) => (
    <g>
      {child}
      <animate
        attributeName="opacity"
        values={values}
        calcMode="discrete"
        dur={dur}
        repeatCount="indefinite"
      />
    </g>
  )
  if (s.mode === 'steady') return <>{draw(s.color, s.color)}</>
  if (s.mode === 'flash')
    return (
      <>
        <g className="motion-reduce:hidden">{blink(draw(s.color, s.color), '1;0.08', '1s')}</g>
        <g className="hidden motion-reduce:inline">{draw(s.color, s.color)}</g>
      </>
    )
  return (
    <>
      <g className="motion-reduce:hidden">
        {blink(draw(LIGHT.red, LIGHT.red), '1;0', '1.4s')}
        {blink(draw(LIGHT.green, LIGHT.green), '0;1', '1.4s')}
      </g>
      <g className="hidden motion-reduce:inline">{draw(LIGHT.red, LIGHT.green)}</g>
    </>
  )
}

/** Lampe mit Ring: durchgezogen = Dauerlicht, gestrichelt = blinkend bzw. im Wechsel. */
function Lamp({ s, x, y, r = 7 }: { s: LightSignal; x: number; y: number; r?: number }) {
  const dashed = s.mode !== 'steady'
  return (
    <Lit
      s={s}
      draw={(fill, edge) => (
        <g>
          <circle
            cx={x}
            cy={y}
            r={r + 3.5}
            fill="none"
            stroke={edge}
            strokeWidth={2}
            strokeDasharray={dashed ? '3 2.6' : undefined}
            opacity={0.85}
          />
          <circle cx={x} cy={y} r={r} fill={fill} />
        </g>
      )}
    />
  )
}

/** Flugzeug von der Seite, Nase nach links (zur Piste hin). */
function SidePlane({ x, y, tilt = 0 }: { x: number; y: number; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`} fill={C.own}>
      <path d="M-16,0 C-14,-3 -8,-3.5 8,-3 L13,-10 L16.5,-10 L15.5,-2 L16,1.5 L-12,2.5 C-14.5,2.3 -16,1.4 -16,0 Z" />
      <path d="M-3,0.5 L6,0.5 L1,5.5 L-2,5.5 Z" opacity={0.8} />
    </g>
  )
}

function LightScene({ s, where }: { s?: LightSignal; where: Where }) {
  const gun = { x: 84, y: 82 }
  const target = where === 'air' ? { x: 300, y: 62 } : { x: 300, y: 166 }
  // Lichtkegel: schmal an der Lampe, breiter am Flugzeug
  const ang = Math.atan2(target.y - gun.y, target.x - gun.x)
  const n = { x: -Math.sin(ang), y: Math.cos(ang) }
  const w0 = 2
  const w1 = 15
  const beam = [
    [gun.x + n.x * w0, gun.y + n.y * w0],
    [target.x + n.x * w1, target.y + n.y * w1],
    [target.x - n.x * w1, target.y - n.y * w1],
    [gun.x - n.x * w0, gun.y - n.y * w0],
  ]
    .map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
    .join(' ')
  const label = s ? t('sketch.light.label', where === 'air', s.de) : t('sketch.light.labelNone')
  return (
    <Frame viewBox="0 0 380 205" label={label} maxW="max-w-full">
      {/* Boden, Piste mit Mittellinie */}
      <rect x={0} y={172} width={380} height={33} fill="#0b1d14" />
      <line x1={0} y1={172} x2={380} y2={172} stroke={C.ring} strokeWidth={1} />
      <rect x={160} y={174} width={210} height={9} fill="#26332d" />
      <line
        x1={166}
        y1={178.5}
        x2={366}
        y2={178.5}
        stroke={C.muted}
        strokeWidth={1}
        strokeDasharray="8 7"
      />
      {/* Tower: Schaft, Kanzel mit Fensterband */}
      <rect x={52} y={96} width={18} height={76} fill="#1a2e24" stroke={C.ring} strokeWidth={1} />
      <path d="M38,74 L84,74 L80,96 L42,96 Z" fill="#1a2e24" stroke={C.ringText} strokeWidth={1} />
      <rect x={43} y={78} width={36} height={10} fill="#2f5243" />
      <line x1={36} y1={74} x2={86} y2={74} stroke={C.ringText} strokeWidth={2} />
      <text x={61} y={192} fontSize={10} fill={C.muted} textAnchor="middle" fontFamily="monospace">
        {'TOWER'}
      </text>
      {/* Lichtkegel und Lampe */}
      {s && (
        <Lit
          s={s}
          draw={(fill, edge) => (
            <g>
              <polygon
                points={beam}
                fill={fill}
                opacity={0.32}
                stroke={edge}
                strokeWidth={1}
                strokeDasharray={s.mode === 'steady' ? undefined : '5 4'}
              />
              <line
                x1={gun.x}
                y1={gun.y}
                x2={target.x}
                y2={target.y}
                stroke={fill}
                strokeWidth={1.4}
                opacity={0.9}
              />
            </g>
          )}
        />
      )}
      <circle
        cx={gun.x}
        cy={gun.y}
        r={3.2}
        fill={s ? (s.mode === 'alternate' ? LIGHT.red : s.color) : '#3a4a42'}
      />
      <SidePlane
        x={target.x}
        y={target.y - (where === 'ground' ? 3 : 0)}
        tilt={where === 'air' ? -6 : 0}
      />
      <text
        x={target.x + 4}
        y={where === 'air' ? target.y - 16 : target.y - 16}
        fontSize={11}
        fill={C.own}
        fontFamily="monospace"
      >
        {t('sketch.you')}
      </text>
      {/* Signal oben als Wortlaut */}
      <text
        x={190}
        y={22}
        fontSize={12}
        fill={s ? (s.mode === 'alternate' ? C.text : s.color) : C.muted}
        textAnchor="middle"
        fontFamily="monospace"
      >
        {s ? s.en : t('sketch.light.choose')}
      </text>
    </Frame>
  )
}

function SketchLightSignals() {
  const [where, setWhere] = useState<Where>('air')
  const [hover, setHover] = useState<string>()
  const [pinned, setPinned] = useState<string>()
  const signals = lightSignals()
  const active = signals.find((s) => s.id === (hover ?? pinned))
  const other = where === 'air' ? 'ground' : 'air'
  const btn = 'rounded-md border px-2.5 py-1 text-xs'
  return (
    <div className="max-w-[clamp(460px,32vw,640px)] space-y-2">
      <div
        role="group"
        aria-label={t('sketch.light.whereGroup')}
        className="flex flex-wrap items-center gap-1.5"
      >
        <span className="text-xs text-muted">{t('sketch.light.youAre')}</span>
        {(['air', 'ground'] as const).map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={where === w}
            onClick={() => setWhere(w)}
            className={`${btn} ${where === w ? 'border-phosphor-dim text-phosphor' : 'border-line text-muted hover:border-phosphor-dim hover:text-phosphor'}`}
          >
            {t(w === 'air' ? 'sketch.light.inAir' : 'sketch.light.onGround')}
          </button>
        ))}
      </div>
      <LightScene s={active} where={where} />
      <div
        role="group"
        aria-label={t('sketch.light.signals')}
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-3"
      >
        {signals.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={pinned === s.id}
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(undefined)}
            onClick={() => setPinned((p) => (p === s.id ? undefined : s.id))}
            className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs ${
              active?.id === s.id
                ? 'border-phosphor-dim text-text'
                : 'border-line text-muted hover:border-phosphor-dim'
            }`}
          >
            <svg viewBox="0 0 26 26" className="h-6 w-6 shrink-0" aria-hidden="true">
              <rect x={0} y={0} width={26} height={26} rx={5} fill={C.bg} />
              <Lamp s={s} x={13} y={13} />
            </svg>
            <span>
              {s.de}
              <span className="block font-mono text-[0.6875rem] text-muted">{s.en}</span>
            </span>
          </button>
        ))}
      </div>
      <div
        role="status"
        aria-live="polite"
        className="min-h-[5.5rem] rounded-lg border border-line bg-panel px-3 py-2 text-sm leading-snug text-muted"
      >
        {active ? (
          <>
            <div className="mb-1 font-semibold text-text">
              {active.de}{' '}
              <span className="font-mono text-xs font-normal text-muted">{active.en}</span>
              {pinned === active.id && !hover && (
                <span className="ml-2 text-xs font-normal text-muted">{t('sketch.pinned')}</span>
              )}
            </div>
            <p>
              <span className="text-text">{t('sketch.light.here', where === 'air')}</span>{' '}
              {active[where].de} <span className="font-mono text-xs">({active[where].en})</span>
            </p>
            <p className="mt-1 text-xs">
              {t('sketch.light.there', other === 'air', active[other].de)}
            </p>
          </>
        ) : (
          <p>{t('sketch.light.hint')}</p>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------- tanker-boom, tanker-korb

type TankerVariant = 'boom' | 'korb'

/** Skizzen mit Stellen zum Antippen, deren Lage hier steht (Tanker, Träger, Abfangen). */
type PlaceSketch = Exclude<SpotSketch, 'light-signals'>

/**
 * Stellen einer Skizze: Name, Erklärung und Funk aus content/sketches/<kind>.yaml in deren Reihenfolge, die Lage in der
 * Zeichnung von hier. Eine Stelle ohne Lage (meldet der Validator) bleibt weg.
 */
function placed<K extends PlaceSketch, P>(
  kind: K,
  at: Record<SketchSpotId<K>, P>,
): (SketchSpotText & { at: P })[] {
  const texts = (content.sketches[kind] as SketchSpotText[] | undefined) ?? []
  return texts.flatMap((s) => {
    const p = at[s.id as SketchSpotId<K>]
    return p === undefined ? [] : [{ ...s, at: p }]
  })
}

type XY = { x: number; y: number }

/** Positionen am Boom-Tanker: Korea-BEM 6.8–6.14, TO 1F-16CM/AM-1 BMS 37.12.13, BMS Training Manual 4D.2–4D.3. */
const BOOM_AT: Record<SketchSpotId<'tanker-boom'>, XY[]> = {
  observation: [{ x: 108, y: 160 }],
  precontact: [{ x: 190, y: 246 }],
  contact: [{ x: 190, y: 200 }],
  reform: [{ x: 272, y: 160 }],
}

/**
 * Positionen am Korb-Tanker mit zwei Behältern (Wartestellung und Kontakt auf beiden Seiten): Ablauf mit Readback
 * (IVAO Deutschland, Praxis), BMS Training Manual 4D.5.
 */
const KORB_AT: Record<SketchSpotId<'tanker-korb'>, XY[]> = {
  'echelon-left': [{ x: 56, y: 170 }],
  astern: [
    { x: 122, y: 238 },
    { x: 258, y: 238 },
  ],
  contact: [
    { x: 122, y: 194 },
    { x: 258, y: 194 },
  ],
  'echelon-right': [{ x: 324, y: 170 }],
}

function TankerTop({ variant }: { variant: TankerVariant }) {
  const body = '#24463a'
  const edge = C.ringText
  const wing = (s: 1 | -1) =>
    `${190 + 8 * s},84 ${190 + 122 * s},122 ${190 + 122 * s},131 ${190 + 8 * s},108`
  const tail = (s: 1 | -1) =>
    `${190 + 6 * s},140 ${190 + 40 * s},154 ${190 + 40 * s},160 ${190 + 6 * s},152`
  return (
    <g>
      <polygon points={wing(-1)} fill={body} stroke={edge} strokeWidth={1} />
      <polygon points={wing(1)} fill={body} stroke={edge} strokeWidth={1} />
      <polygon points={tail(-1)} fill={body} stroke={edge} strokeWidth={1} />
      <polygon points={tail(1)} fill={body} stroke={edge} strokeWidth={1} />
      <rect
        x={182}
        y={28}
        width={16}
        height={130}
        rx={8}
        fill={body}
        stroke={edge}
        strokeWidth={1}
      />
      {variant === 'boom' ? (
        <g>
          <line x1={190} y1={156} x2={190} y2={188} stroke={C.muted} strokeWidth={3} />
          <line x1={178} y1={170} x2={202} y2={170} stroke={C.muted} strokeWidth={1.2} />
          <text x={206} y={184} fontSize={10} fill={C.muted} fontFamily="monospace">
            {'Boom'}
          </text>
        </g>
      ) : (
        ([-1, 1] as const).map((s) => (
          <g key={s}>
            <rect x={190 + 68 * s - 4} y={104} width={8} height={18} rx={3} fill={C.muted} />
            <path
              d={`M${190 + 68 * s},122 Q${190 + 71 * s},150 ${190 + 68 * s},176`}
              fill="none"
              stroke={C.muted}
              strokeWidth={1.2}
            />
            <circle
              cx={190 + 68 * s}
              cy={180}
              r={5}
              fill="none"
              stroke={C.muted}
              strokeWidth={1.6}
            />
          </g>
        ))
      )}
      <text x={190} y={18} fontSize={10} fill={C.muted} textAnchor="middle" fontFamily="monospace">
        {'direction of flight ↑'}
      </text>
    </g>
  )
}

/** Auswahl einer Stelle: Überfahren zeigt sie, Antippen hält sie fest. */
function useSpots<S extends { id: string }>(spots: S[]) {
  const [hover, setHover] = useState<string>()
  const [pinned, setPinned] = useState<string>()
  const active = spots.find((s) => s.id === (hover ?? pinned))
  return { active, activeId: active?.id, hover, setHover, pinned, setPinned }
}

/** Knöpfe zu den Stellen einer Skizze und das Erklärkärtchen darunter (Tanker, Träger, Abfangen). */
function SpotPicker({
  spots,
  activeId,
  hover,
  setHover,
  pinned,
  setPinned,
  group,
  hint,
}: Omit<ReturnType<typeof useSpots>, 'active'> & {
  spots: SketchSpotText[]
  group: string
  hint: string
}) {
  const active = spots.find((s) => s.id === activeId)
  return (
    <>
      <div role="group" aria-label={group} className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {spots.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={pinned === s.id}
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(undefined)}
            onClick={() => setPinned((p) => (p === s.id ? undefined : s.id))}
            className={`rounded-lg border px-2 py-1.5 text-left text-xs ${
              active?.id === s.id
                ? 'border-phosphor-dim text-text'
                : 'border-line text-muted hover:border-phosphor-dim'
            }`}
          >
            {s.de}
            <span className="block font-mono text-[0.6875rem] text-muted">{s.en}</span>
          </button>
        ))}
      </div>
      <div
        role="status"
        aria-live="polite"
        className="min-h-[5.5rem] rounded-lg border border-line bg-panel px-3 py-2 text-sm leading-snug text-muted"
      >
        {active ? (
          <>
            <div className="mb-1 font-semibold text-text">
              {active.de}{' '}
              <span className="font-mono text-xs font-normal text-muted">{active.en}</span>
              {pinned === active.id && !hover && (
                <span className="ml-2 text-xs font-normal text-muted">{t('sketch.pinned')}</span>
              )}
            </div>
            <p>{active.text}</p>
            <p className="mt-1 text-xs">
              <span className="text-text">{t('sketch.radioLabel')}</span> {active.radio}
            </p>
          </>
        ) : (
          <p>{hint}</p>
        )}
      </div>
    </>
  )
}

function SketchTanker({ variant }: { variant: TankerVariant }) {
  const spots = variant === 'boom' ? placed('tanker-boom', BOOM_AT) : placed('tanker-korb', KORB_AT)
  const { active, ...pick } = useSpots(spots)
  const label = t('sketch.tanker.label', variant === 'boom', active?.de)
  return (
    <div className="max-w-[clamp(460px,32vw,640px)] space-y-2">
      <Frame viewBox="0 0 380 290" label={label} maxW="max-w-full">
        <TankerTop variant={variant} />
        {spots.flatMap((s) =>
          s.at.map((p, i) =>
            active?.id === s.id ? (
              <Fighter
                key={`${s.id}${i}`}
                c={p}
                heading={0}
                label={i === 0 ? s.en : ''}
                dx={10}
                dy={4}
              />
            ) : (
              <g key={`${s.id}${i}`}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={7}
                  fill="none"
                  stroke={C.ringText}
                  strokeWidth={1.2}
                  strokeDasharray="3 2.5"
                />
                {i === 0 && (
                  <text
                    x={p.x}
                    y={p.y + 20}
                    fontSize={10}
                    fill={C.ringText}
                    textAnchor="middle"
                    fontFamily="monospace"
                  >
                    {s.en}
                  </text>
                )}
              </g>
            ),
          ),
        )}
      </Frame>
      <SpotPicker
        spots={spots}
        {...pick}
        group={t('sketch.tanker.group')}
        hint={t('sketch.tanker.hint')}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------- traeger-case1, traeger-case3

/** Case I von oben: CNATRA P-1211 (Carrier Pattern Entry, Carrier Approach), DCS Supercarrier Operations Guide S. 63–68. */
const CASE1_AT: Record<SketchSpotId<'traeger-case1'>, XY> = {
  stack: { x: 110, y: 120 },
  initial: { x: 300, y: 250 },
  break: { x: 300, y: 70 },
  downwind: { x: 210, y: 84 },
  abeam: { x: 210, y: 120 },
  ninety: { x: 232, y: 212 },
  fortyfive: { x: 248, y: 206 },
  groove: { x: 255, y: 168 },
}

/** Case III im Profil: NAVEDTRA 14342A (CV-1-Marshal, Platform, 8- und 6-NM-Fix, PALS), DCS Supercarrier Guide S. 75–81. */
const CASE3_AT: Record<SketchSpotId<'traeger-case3'>, XY> = {
  marshal: { x: 300, y: 152 },
  commencing: { x: 286, y: 162 },
  platform: { x: 270, y: 170 },
  eight: { x: 126, y: 231 },
  six: { x: 102, y: 231 },
  glidepath: { x: 66, y: 231 },
  ball: { x: 39, y: 239 },
}

function CarrierTop() {
  const ship = '#24463a'
  return (
    <g>
      {/* Stack: Linkskreis, Schiff auf drei Uhr */}
      <circle
        cx={185}
        cy={120}
        r={75}
        fill="none"
        stroke={C.ring}
        strokeWidth={1.2}
        strokeDasharray="5 4"
      />
      <text x={112} y={40} fontSize={10} fill={C.ringText} fontFamily="monospace">
        {'Stack ≤ 5 NM'}
      </text>
      {/* Schiff mit schräger Landebahn */}
      <path
        d="M260,90 L267,104 L267,146 L253,146 L253,104 Z"
        fill={ship}
        stroke={C.ringText}
        strokeWidth={1}
      />
      <line x1={258} y1={146} x2={252} y2={112} stroke={C.muted} strokeWidth={1.4} />
      {/* Initial, Break, Downwind, Kurve, Groove */}
      <path
        d="M300,262 L300,70 A45,45 0 0 0 210,70 L210,190 A22,22 0 0 0 254,190 L257,150"
        fill="none"
        stroke={C.phosphor}
        strokeWidth={1.4}
      />
      <Arrow a={{ x: 300, y: 200 }} b={{ x: 300, y: 188 }} color={C.phosphor} />
      <Arrow a={{ x: 210, y: 150 }} b={{ x: 210, y: 162 }} color={C.phosphor} />
      <Arrow a={{ x: 255.5, y: 178 }} b={{ x: 256.5, y: 166 }} color={C.phosphor} />
      <text x={306} y={236} fontSize={10} fill={C.muted} fontFamily="monospace">
        {'800 ft'}
      </text>
      <text x={164} y={152} fontSize={10} fill={C.muted} fontFamily="monospace">
        {'600 ft'}
      </text>
      <NorthMark x={360} y={40} text="BRC" />
    </g>
  )
}

function CarrierProfile() {
  const sea = 250
  const ft = (f: number) => sea - (f / 1000) * 16
  return (
    <g>
      <line x1={10} y1={sea} x2={410} y2={sea} stroke={C.ring} strokeWidth={1} />
      {/* Schiff */}
      <path
        d={`M22,${sea} L22,${sea - 7} L40,${sea - 7} L44,${sea}`}
        fill="#24463a"
        stroke={C.ringText}
        strokeWidth={1}
      />
      {/* Marshal-Stack: angels 6–8 auf 21–23 DME */}
      {[0, 1, 2].map((i) => (
        <ellipse
          key={i}
          cx={300 + 12 * i}
          cy={ft(6000 + 1000 * i)}
          rx={12}
          ry={3}
          fill="none"
          stroke={C.ring}
          strokeWidth={1}
        />
      ))}
      {/* Abstieg: 4.000 ft/min bis Platform, dann 2.000 ft/min bis 1.200 ft, waagerecht bis zum Gleitpfad */}
      <path
        d={`M300,${ft(6000)} L270,${ft(5000)} L174,${ft(1200)} L66,${ft(1200)} L30,${sea - 8}`}
        fill="none"
        stroke={C.phosphor}
        strokeWidth={1.4}
      />
      {[
        { nm: 20, label: '20' },
        { nm: 10, label: '10' },
        { nm: 6, label: '6' },
        { nm: 3, label: '3' },
      ].map((m) => (
        <g key={m.nm}>
          <line
            x1={30 + 12 * m.nm}
            y1={sea}
            x2={30 + 12 * m.nm}
            y2={sea + 5}
            stroke={C.ringText}
            strokeWidth={1}
          />
          <text
            x={30 + 12 * m.nm}
            y={sea + 16}
            fontSize={10}
            fill={C.ringText}
            textAnchor="middle"
            fontFamily="monospace"
          >
            {m.label}
          </text>
        </g>
      ))}
      <text
        x={404}
        y={sea + 16}
        fontSize={10}
        fill={C.ringText}
        textAnchor="end"
        fontFamily="monospace"
      >
        {'NM'}
      </text>
      <text x={330} y={ft(8000) - 8} fontSize={10} fill={C.muted} fontFamily="monospace">
        {'angels 6–8'}
      </text>
      <text x={276} y={ft(5000) + 16} fontSize={10} fill={C.muted} fontFamily="monospace">
        {'5,000 ft'}
      </text>
      <text x={120} y={ft(1200) - 8} fontSize={10} fill={C.muted} fontFamily="monospace">
        {'1,200 ft'}
      </text>
      <text x={210} y={24} fontSize={10} fill={C.muted} textAnchor="middle" fontFamily="monospace">
        {'← to the ship'}
      </text>
    </g>
  )
}

function SketchCarrier({ variant }: { variant: 'case1' | 'case3' }) {
  const spots =
    variant === 'case1' ? placed('traeger-case1', CASE1_AT) : placed('traeger-case3', CASE3_AT)
  const { active, ...pick } = useSpots(spots)
  const label = t('sketch.carrier.label', variant === 'case1', active?.de)
  return (
    <div className="max-w-[clamp(460px,32vw,640px)] space-y-2">
      <Frame
        viewBox={variant === 'case1' ? '0 0 400 280' : '0 0 420 280'}
        label={label}
        maxW="max-w-full"
      >
        {variant === 'case1' ? <CarrierTop /> : <CarrierProfile />}
        {spots.map((s) =>
          active?.id === s.id ? (
            <g key={s.id}>
              <circle cx={s.at.x} cy={s.at.y} r={7} fill={C.amber} />
              <text
                x={s.at.x + 10}
                y={s.at.y - 8}
                fontSize={11}
                fill={C.amber}
                fontFamily="monospace"
              >
                {s.en}
              </text>
            </g>
          ) : (
            <circle
              key={s.id}
              cx={s.at.x}
              cy={s.at.y}
              r={6}
              fill={C.bg}
              stroke={C.own}
              strokeWidth={1.2}
              strokeDasharray="3 2.5"
            />
          ),
        )}
      </Frame>
      <SpotPicker
        spots={spots}
        {...pick}
        group={t('sketch.carrier.group')}
        hint={t('sketch.carrier.hint')}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------- abfangen

/** Abfangen von oben: EASA SERA.11015 mit GM2 (Phasen I–III, Zeichen der Serien 1 und 2), FAA AIM 5-6-13. */
const INTERCEPT_AT: Record<SketchSpotId<'abfangen'>, XY & { heading: number }> = {
  approach: { x: 190, y: 268, heading: 0 },
  cover: { x: 268, y: 226, heading: 0 },
  identify: { x: 92, y: 140, heading: 0 },
  signal: { x: 122, y: 70, heading: 0 },
  release: { x: 44, y: 44, heading: 290 },
}

function InterceptTop() {
  const wing = (s: 1 | -1) =>
    `${190 + 7 * s},112 ${190 + 62 * s},146 ${190 + 62 * s},154 ${190 + 7 * s},136`
  const tail = (s: 1 | -1) =>
    `${190 + 5 * s},176 ${190 + 24 * s},188 ${190 + 24 * s},194 ${190 + 5 * s},188`
  return (
    <g>
      {/* Flugbahn des Fremden */}
      <line x1={190} y1={84} x2={190} y2={34} stroke={C.contact} strokeDasharray="5 4" />
      <Arrow a={{ x: 190, y: 40 }} b={{ x: 190, y: 28 }} color={C.contact} />
      {/* Fremdes Flugzeug */}
      <g fill="#3a1f22" stroke={C.contact} strokeWidth={1}>
        <polygon points={wing(1)} />
        <polygon points={wing(-1)} />
        <polygon points={tail(1)} />
        <polygon points={tail(-1)} />
        <path d="M190,86 C197,92 198,104 198,120 L197,186 L190,196 L183,186 L182,120 C182,104 183,92 190,86 Z" />
      </g>
      <text x={206} y={106} fontSize={10} fill={C.contactText} fontFamily="monospace">
        {'unidentified'}
      </text>
      {/* Weg des Lead: von hinten nach links, nach vorn, dann weg */}
      <path
        d="M182,256 C130,236 92,210 92,158 M96,126 C100,104 108,92 116,84 M110,60 C92,46 74,42 58,43"
        fill="none"
        stroke={C.phosphor}
        strokeWidth={1.4}
        strokeDasharray="4 3"
      />
      {/* Weg von Two zur Deckung */}
      <path
        d="M202,262 C224,256 244,248 258,238"
        fill="none"
        stroke={C.phosphor}
        strokeWidth={1.4}
        strokeDasharray="4 3"
      />
    </g>
  )
}

function SketchIntercept() {
  const spots = placed('abfangen', INTERCEPT_AT)
  const { active, ...pick } = useSpots(spots)
  return (
    <div className="max-w-[clamp(460px,32vw,640px)] space-y-2">
      <Frame
        viewBox="0 0 380 296"
        label={t('sketch.intercept.label', active?.de)}
        maxW="max-w-full"
      >
        <InterceptTop />
        {spots.map((s) =>
          active?.id === s.id ? (
            <Fighter key={s.id} c={s.at} heading={s.at.heading} label={s.en} dx={10} dy={-6} />
          ) : (
            <circle
              key={s.id}
              cx={s.at.x}
              cy={s.at.y}
              r={7}
              fill={C.bg}
              stroke={C.own}
              strokeWidth={1.2}
              strokeDasharray="3 2.5"
            />
          ),
        )}
      </Frame>
      <SpotPicker
        spots={spots}
        {...pick}
        group={t('sketch.intercept.group')}
        hint={t('sketch.tanker.hint')}
      />
    </div>
  )
}

/** Bildunterschrift je Skizze (Katalog). */
const CAPTIONS: Record<SketchKind, Extract<MessageKey, `sketch.caption.${string}`>> = {
  bullseye: 'sketch.caption.bullseye',
  'from-to': 'sketch.caption.fromTo',
  variation: 'sketch.caption.variation',
  clock: 'sketch.caption.clock',
  'light-signals': 'sketch.caption.lightSignals',
  'tanker-boom': 'sketch.caption.tankerBoom',
  'tanker-korb': 'sketch.caption.tankerKorb',
  'traeger-case1': 'sketch.caption.carrierCase1',
  'traeger-case3': 'sketch.caption.carrierCase3',
  abfangen: 'sketch.caption.intercept',
}

export function BullseyeSketch({ kind }: { kind: SketchKind }) {
  return (
    <figure className="my-4 space-y-2">
      {kind === 'bullseye' && <SketchBullseye />}
      {kind === 'from-to' && <SketchFromTo />}
      {kind === 'variation' && <SketchVariation />}
      {kind === 'clock' && <SketchClock />}
      {kind === 'light-signals' && <SketchLightSignals />}
      {kind === 'tanker-boom' && <SketchTanker variant="boom" />}
      {kind === 'tanker-korb' && <SketchTanker variant="korb" />}
      {kind === 'traeger-case1' && <SketchCarrier variant="case1" />}
      {kind === 'traeger-case3' && <SketchCarrier variant="case3" />}
      {kind === 'abfangen' && <SketchIntercept />}
      <figcaption className="text-xs text-muted">{t(CAPTIONS[kind])}</figcaption>
    </figure>
  )
}
