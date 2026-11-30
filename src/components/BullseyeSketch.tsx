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
 * Beschriftungen in der Skizze: Tanker und Träger englisch wie auf einer echten Skizze (Positionen, Fixe, Höhen), Uhr,
 * Lichtsignale und die Bullseye-Skizzen deutsch (reine Erklärbilder); Bildunterschriften und Erklärkärtchen deutsch.
 * Koordinaten in NM wie in Scope.tsx: x = Osten, y = Norden; Peilungen im Uhrzeigersinn ab Nord.
 */
import { useState, type ReactNode } from 'react'
import type { SketchKind } from '../core/content/schema'
import { bearingDeg, distNm, polar, type Point } from '../core/random/geo'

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
  const p = (deg: number) => ({ x: c.x + Math.sin((deg * Math.PI) / 180) * r, y: c.y - Math.cos((deg * Math.PI) / 180) * r })
  const sweep = (((b - a) % 360) + 360) % 360
  const s = p(a)
  const e = p(b)
  return `M${s.x.toFixed(1)},${s.y.toFixed(1)} A${r},${r} 0 ${sweep > 180 ? 1 : 0} 1 ${e.x.toFixed(1)},${e.y.toFixed(1)}`
}

/** Pfeilspitze am Ende einer Linie von a nach b. */
function Arrow({ a, b, color, width = 1.4 }: { a: { x: number; y: number }; b: { x: number; y: number }; color: string; width?: number }) {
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
      <rect x={c.x - 5} y={c.y - 5} width={10} height={10} transform={`rotate(45 ${c.x} ${c.y})`} fill={C.contact} />
      {label && (
        <text x={c.x + 9} y={c.y - 6} fontSize={11} fill={C.contactText} fontFamily="monospace">
          {label}
        </text>
      )}
    </g>
  )
}

function Fighter({ c, heading, label, dx = 9, dy = 14 }: { c: { x: number; y: number }; heading: number; label: string; dx?: number; dy?: number }) {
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

function Frame({ viewBox, label, children, maxW = 'max-w-[clamp(460px,32vw,640px)]' }: { viewBox: string; label: string; children: ReactNode; maxW?: string }) {
  return (
    <svg viewBox={viewBox} className={`w-full ${maxW} rounded-xl border border-line`} style={{ background: C.bg }} role="img" aria-label={label}>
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
  const mid = (p: { x: number; y: number }, q: { x: number; y: number }) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 })
  const braa = (p: Point) => `${fmt(bearingDeg(p, contact))}/${Math.round(distNm(p, contact))}`
  const mA = mid(A, C0)
  const mB = mid(B, C0)
  return (
    <Frame viewBox="0 0 380 290" label="Skizze: ein Kontakt bei bullseye 045/40 und zwei Jäger an verschiedenen Orten">
      {[20, 40].map((r) => (
        <g key={r}>
          <circle cx={o.x} cy={o.y} r={r * s} fill="none" stroke={C.ring} strokeWidth={1} />
          <text x={o.x + 3} y={o.y - r * s - 3} fontSize={9} fill={C.ringText} fontFamily="monospace">
            {r} NM
          </text>
        </g>
      ))}
      <line x1={o.x} y1={o.y} x2={o.x} y2={o.y - 125} stroke={C.ring} strokeWidth={1} strokeDasharray="3 3" />
      <NorthMark x={28} y={30} text="N" />
      {/* BRAA von A und B aus – für jeden anders */}
      <line x1={A.x} y1={A.y} x2={C0.x} y2={C0.y} stroke={C.muted} strokeWidth={1} strokeDasharray="4 3" />
      <line x1={B.x} y1={B.y} x2={C0.x} y2={C0.y} stroke={C.muted} strokeWidth={1} strokeDasharray="4 3" />
      <text x={mA.x - 6} y={mA.y - 8} fontSize={10} fill={C.muted} textAnchor="end" fontFamily="monospace">
        von A: {braa(a)}
      </text>
      <text x={mB.x + 8} y={mB.y + 14} fontSize={10} fill={C.muted} fontFamily="monospace">
        von B: {braa(b)}
      </text>
      {/* Bullseye-Strahl */}
      <path d={arc(o, 30, 0, 45)} fill="none" stroke={C.amber} strokeWidth={1.4} />
      <text x={o.x + 15} y={o.y - 36} fontSize={11} fill={C.amber} fontFamily="monospace">
        045°
      </text>
      <Arrow a={o} b={{ x: C0.x - 5, y: C0.y + 5 }} color={C.amber} width={1.8} />
      <text x={(o.x + C0.x) / 2 + 10} y={(o.y + C0.y) / 2 + 12} fontSize={11} fill={C.amber} fontFamily="monospace">
        40 NM
      </text>
      <Bullseye c={o} />
      <text x={o.x - 8} y={o.y + 18} fontSize={10} fill={C.phosphor} textAnchor="end" fontFamily="monospace">
        BULLSEYE
      </text>
      <Contact c={C0} label="Kontakt" />
      <Fighter c={A} heading={60} label="A" dx={-16} dy={4} />
      <Fighter c={B} heading={20} label="B" />
      <text x={190} y={280} fontSize={12} fill={C.amber} textAnchor="middle" fontFamily="monospace">
        „bullseye 045/40“ – gilt für A und B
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
  const back = { a: { x: nearOwn.x + off.x, y: nearOwn.y + off.y }, b: { x: near.x + off.x, y: near.y + off.y } }
  return (
    <Frame viewBox="0 0 380 270" label="Skizze: eigene Position bullseye 300/40, Kurs zum Bullseye 120">
      <circle cx={o.x} cy={o.y} r={40 * s} fill="none" stroke={C.ring} strokeWidth={1} />
      <text x={o.x + 3} y={o.y - 40 * s - 3} fontSize={9} fill={C.ringText} fontFamily="monospace">
        40 NM
      </text>
      {/* Nordlinien am Bullseye und am eigenen Flugzeug */}
      <line x1={o.x} y1={o.y} x2={o.x} y2={o.y - 125} stroke={C.ring} strokeWidth={1} strokeDasharray="3 3" />
      <line x1={own.x} y1={own.y} x2={own.x} y2={own.y - 60} stroke={C.ring} strokeWidth={1} strokeDasharray="3 3" />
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
        BULLSEYE
      </text>
      <Fighter c={own} heading={120} label="du" dx={-26} dy={4} />
      <text x={20} y={236} fontSize={11} fill={C.amber} fontFamily="monospace">
        deine Position: bullseye 300/40
      </text>
      <text x={20} y={254} fontSize={11} fill={C.own} fontFamily="monospace">
        zum Bullseye: Gegenkurs 120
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
  const tip = (deg: number, r = len) => ({ x: o.x + Math.sin((deg * Math.PI) / 180) * r, y: o.y - Math.cos((deg * Math.PI) / 180) * r })
  const tn = tip(0)
  const mn = tip(v)
  const ray = tip(tru, 140)
  const rayEnd = tip(tru, 134)
  // Beschriftung der Nordpfeile: der weiter links liegende nach links, der andere nach rechts
  const tnLeft = east
  return (
    <Frame viewBox="0 0 280 290" label={`Skizze: Missweisung 10° ${east ? 'Ost' : 'West'}`} maxW="max-w-[300px]">
      <text x={140} y={20} fontSize={13} fill={C.text} textAnchor="middle" fontFamily="monospace">
        Missweisung 10° {east ? 'Ost' : 'West'}
      </text>
      <Arrow a={o} b={tn} color={C.muted} />
      <Arrow a={o} b={mn} color={C.phosphor} />
      <text x={tn.x + (tnLeft ? -6 : 6)} y={tn.y + 4} fontSize={10} fill={C.muted} textAnchor={tnLeft ? 'end' : 'start'} fontFamily="monospace">
        rechtweisend
      </text>
      <text x={tn.x + (tnLeft ? -6 : 6)} y={tn.y + 16} fontSize={9} fill={C.muted} textAnchor={tnLeft ? 'end' : 'start'} fontFamily="monospace">
        Karte, Lineal
      </text>
      <text x={mn.x + (tnLeft ? 6 : -6)} y={mn.y + 4} fontSize={10} fill={C.phosphor} textAnchor={tnLeft ? 'start' : 'end'} fontFamily="monospace">
        magnetisch
      </text>
      <text x={mn.x + (tnLeft ? 6 : -6)} y={mn.y + 16} fontSize={9} fill={C.phosphor} textAnchor={tnLeft ? 'start' : 'end'} fontFamily="monospace">
        Kompass, Funk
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
        Lineal {fmt(tru)} {east ? '−' : '+'} 10 = Funk {fmt(mag)}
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
  const nose = { x: c.x + Math.sin((crab * Math.PI) / 180) * (r + 18), y: c.y - Math.cos((crab * Math.PI) / 180) * (r + 18) }
  return (
    <Frame viewBox="0 0 380 280" label="Skizze: Uhrzeit-Richtungen um das eigene Flugzeug, Verkehr bei zwei Uhr, Nase mit Vorhaltewinkel links vom Weg über Grund">
      <circle cx={c.x} cy={c.y} r={r} fill="none" stroke={C.ring} strokeWidth={1} />
      {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => {
        const t = hour(h, r + 13)
        const k = hour(h, r)
        const k2 = hour(h, r - 6)
        return (
          <g key={h}>
            <line x1={k.x} y1={k.y} x2={k2.x} y2={k2.y} stroke={C.ringText} strokeWidth={1} />
            <text x={t.x} y={t.y + 4} fontSize={h % 3 === 0 ? 12 : 10} fill={h % 3 === 0 ? C.text : C.ringText} textAnchor="middle" fontFamily="monospace">
              {h}
            </text>
          </g>
        )
      })}
      {/* Weg über Grund = 12 Uhr für den Lotsen */}
      <line x1={c.x} y1={c.y + r - 10} x2={c.x} y2={c.y - r + 10} stroke={C.phosphor} strokeWidth={1.2} strokeDasharray="5 4" />
      <text x={c.x + 6} y={c.y + r - 14} fontSize={10} fill={C.phosphor} fontFamily="monospace">
        Weg über Grund
      </text>
      {/* Nase mit Vorhaltewinkel */}
      <line x1={c.x} y1={c.y} x2={nose.x} y2={nose.y} stroke={C.own} strokeWidth={1} strokeDasharray="2 3" />
      <text x={nose.x - 4} y={nose.y - 4} fontSize={10} fill={C.own} textAnchor="end" fontFamily="monospace">
        Nase
      </text>
      {/* Wind von links */}
      <Arrow a={{ x: 26, y: 60 }} b={{ x: 70, y: 60 }} color={C.muted} width={1.2} />
      <text x={26} y={50} fontSize={10} fill={C.muted} fontFamily="monospace">
        Wind
      </text>
      <Fighter c={c} heading={crab} label="du" dx={-24} dy={16} />
      <Contact c={traffic} label="traffic" />
      <text x={traffic.x + 9} y={traffic.y + 10} fontSize={10} fill={C.contactText} fontFamily="monospace">
        2 o'clock
      </text>
      <text x={190} y={262} fontSize={11} fill={C.amber} textAnchor="middle" fontFamily="monospace">
        „traffic, two o'clock, five miles“
      </text>
    </Frame>
  )
}

// ---------------------------------------------------------------------------- light-signals

type SignalMode = 'steady' | 'flash' | 'alternate'
type Where = 'air' | 'ground'

interface LightSignal {
  id: string
  de: string
  en: string
  color: string
  mode: SignalMode
  /** Bedeutung in der Luft und am Boden: deutsch und Wortlaut der AIM (TBL 4-3-1). */
  air: [string, string]
  ground: [string, string]
}

const LIGHT = { green: '#5be07a', red: '#ff5a4f', white: '#f4f1e6' }

/** FAA AIM 4-3-13 (TBL 4-3-1) und JO 7110.65 3-2-1; ICAO-Abweichung beim weißen Blinklicht in der Luft. */
const SIGNALS: LightSignal[] = [
  {
    id: 'steady-green',
    de: 'Grün, Dauerlicht',
    en: 'steady green',
    color: LIGHT.green,
    mode: 'steady',
    air: ['Landung frei', 'cleared to land'],
    ground: ['Start frei', 'cleared for takeoff'],
  },
  {
    id: 'flashing-green',
    de: 'Grün, blinkend',
    en: 'flashing green',
    color: LIGHT.green,
    mode: 'flash',
    air: ['Zur Landung zurückkommen – grünes Dauerlicht folgt, wenn es so weit ist', 'return for landing'],
    ground: ['Rollen frei', 'cleared for taxi'],
  },
  {
    id: 'steady-red',
    de: 'Rot, Dauerlicht',
    en: 'steady red',
    color: LIGHT.red,
    mode: 'steady',
    air: ['Anderen Verkehr vorlassen und weiter kreisen', 'give way to other aircraft and continue circling'],
    ground: ['Halt', 'stop'],
  },
  {
    id: 'flashing-red',
    de: 'Rot, blinkend',
    en: 'flashing red',
    color: LIGHT.red,
    mode: 'flash',
    air: ['Platz nicht sicher – nicht landen', 'airport unsafe, do not land'],
    ground: ['Runter von der Piste, die in Benutzung ist', 'taxi clear of the runway in use'],
  },
  {
    id: 'flashing-white',
    de: 'Weiß, blinkend',
    en: 'flashing white',
    color: LIGHT.white,
    mode: 'flash',
    air: ['Bei der FAA nicht vorgesehen. Nach ICAO: hier landen und zum Vorfeld rollen', 'not applicable'],
    ground: ['Zurück zum Ausgangspunkt am Platz', 'return to starting point on airport'],
  },
  {
    id: 'alternating',
    de: 'Rot und Grün im Wechsel',
    en: 'alternating red and green',
    color: LIGHT.red,
    mode: 'alternate',
    air: ['Allgemeine Warnung: äußerste Vorsicht', 'exercise extreme caution'],
    ground: ['Allgemeine Warnung: äußerste Vorsicht', 'exercise extreme caution'],
  },
]

/**
 * Ein Signal „anschalten“: draw zeichnet die Form mit Füllung und Randfarbe. Blinken und Wechseln laufen als SMIL; mit
 * „Bewegung reduzieren“ verschwindet die animierte Fassung, und eine ruhige tritt an ihre Stelle (beim Wechsel rot mit
 * grünem Rand).
 */
function Lit({ s, draw }: { s: LightSignal; draw: (fill: string, edge: string) => ReactNode }) {
  const blink = (child: ReactNode, values: string, dur: string) => (
    <g>
      {child}
      <animate attributeName="opacity" values={values} calcMode="discrete" dur={dur} repeatCount="indefinite" />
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
          <circle cx={x} cy={y} r={r + 3.5} fill="none" stroke={edge} strokeWidth={2} strokeDasharray={dashed ? '3 2.6' : undefined} opacity={0.85} />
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
  const label = s
    ? `Skizze: Der Tower richtet die Lichtkanone auf dein Flugzeug ${where === 'air' ? 'in der Luft' : 'am Boden'}, Signal ${s.de}`
    : 'Skizze: Tower mit Lichtkanone, dein Flugzeug, noch kein Signal gewählt'
  return (
    <Frame viewBox="0 0 380 205" label={label} maxW="max-w-full">
      {/* Boden, Piste mit Mittellinie */}
      <rect x={0} y={172} width={380} height={33} fill="#0b1d14" />
      <line x1={0} y1={172} x2={380} y2={172} stroke={C.ring} strokeWidth={1} />
      <rect x={160} y={174} width={210} height={9} fill="#26332d" />
      <line x1={166} y1={178.5} x2={366} y2={178.5} stroke={C.muted} strokeWidth={1} strokeDasharray="8 7" />
      {/* Tower: Schaft, Kanzel mit Fensterband */}
      <rect x={52} y={96} width={18} height={76} fill="#1a2e24" stroke={C.ring} strokeWidth={1} />
      <path d="M38,74 L84,74 L80,96 L42,96 Z" fill="#1a2e24" stroke={C.ringText} strokeWidth={1} />
      <rect x={43} y={78} width={36} height={10} fill="#2f5243" />
      <line x1={36} y1={74} x2={86} y2={74} stroke={C.ringText} strokeWidth={2} />
      <text x={61} y={192} fontSize={10} fill={C.muted} textAnchor="middle" fontFamily="monospace">
        TOWER
      </text>
      {/* Lichtkegel und Lampe */}
      {s && (
        <Lit
          s={s}
          draw={(fill, edge) => (
            <g>
              <polygon points={beam} fill={fill} opacity={0.32} stroke={edge} strokeWidth={1} strokeDasharray={s.mode === 'steady' ? undefined : '5 4'} />
              <line x1={gun.x} y1={gun.y} x2={target.x} y2={target.y} stroke={fill} strokeWidth={1.4} opacity={0.9} />
            </g>
          )}
        />
      )}
      <circle cx={gun.x} cy={gun.y} r={3.2} fill={s ? (s.mode === 'alternate' ? LIGHT.red : s.color) : '#3a4a42'} />
      <SidePlane x={target.x} y={target.y - (where === 'ground' ? 3 : 0)} tilt={where === 'air' ? -6 : 0} />
      <text x={target.x + 4} y={where === 'air' ? target.y - 16 : target.y - 16} fontSize={11} fill={C.own} fontFamily="monospace">
        du
      </text>
      {/* Signal oben als Wortlaut */}
      <text x={190} y={22} fontSize={12} fill={s ? (s.mode === 'alternate' ? C.text : s.color) : C.muted} textAnchor="middle" fontFamily="monospace">
        {s ? s.en : 'wähle unten ein Signal'}
      </text>
    </Frame>
  )
}

function SketchLightSignals() {
  const [where, setWhere] = useState<Where>('air')
  const [hover, setHover] = useState<string>()
  const [pinned, setPinned] = useState<string>()
  const active = SIGNALS.find((s) => s.id === (hover ?? pinned))
  const here = where === 'air' ? 'In der Luft' : 'Am Boden'
  const there = where === 'air' ? 'Am Boden' : 'In der Luft'
  const btn = 'rounded-md border px-2.5 py-1 text-xs'
  return (
    <div className="max-w-[clamp(460px,32vw,640px)] space-y-2">
      <div role="group" aria-label="Wo bist du?" className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted">Du bist</span>
        {(['air', 'ground'] as const).map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={where === w}
            onClick={() => setWhere(w)}
            className={`${btn} ${where === w ? 'border-phosphor-dim text-phosphor' : 'border-line text-muted hover:border-phosphor-dim hover:text-phosphor'}`}
          >
            {w === 'air' ? 'in der Luft' : 'am Boden'}
          </button>
        ))}
      </div>
      <LightScene s={active} where={where} />
      <div role="group" aria-label="Lichtsignale" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {SIGNALS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={pinned === s.id}
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(undefined)}
            onClick={() => setPinned((p) => (p === s.id ? undefined : s.id))}
            className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs ${
              active?.id === s.id ? 'border-phosphor-dim text-text' : 'border-line text-muted hover:border-phosphor-dim'
            }`}
          >
            <svg viewBox="0 0 26 26" className="h-6 w-6 shrink-0" aria-hidden="true">
              <rect x={0} y={0} width={26} height={26} rx={5} fill={C.bg} />
              <Lamp s={s} x={13} y={13} />
            </svg>
            <span>
              {s.de}
              <span className="block font-mono text-[10px] text-muted">{s.en}</span>
            </span>
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite" className="min-h-[5.5rem] rounded-lg border border-line bg-panel px-3 py-2 text-sm leading-snug text-muted">
        {active ? (
          <>
            <div className="mb-1 font-semibold text-text">
              {active.de} <span className="font-mono text-xs font-normal text-muted">{active.en}</span>
              {pinned === active.id && !hover && <span className="ml-2 text-[11px] font-normal text-muted">angeheftet</span>}
            </div>
            <p>
              <span className="text-text">{here}:</span> {active[where][0]}{' '}
              <span className="font-mono text-xs">({active[where][1]})</span>
            </p>
            <p className="mt-1 text-xs">
              {there}: {active[where === 'air' ? 'ground' : 'air'][0]}
            </p>
          </>
        ) : (
          <p>
            Fahr mit der Maus über ein Signal oder tippe es an. Oben wählst du, ob du fliegst oder am Boden stehst – davon hängt
            die Bedeutung ab.
          </p>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------- tanker-boom, tanker-korb

type TankerVariant = 'boom' | 'korb'

interface TankerSpot {
  id: string
  de: string
  en: string
  /** Stellen in der Skizze (am Korb gibt es Wartestellung und Kontakt auf beiden Seiten). */
  at: { x: number; y: number }[]
  text: string
  /** Was an dieser Stelle gefunkt wird. */
  radio: string
}

/** Positionen am Boom-Tanker: Korea-BEM 6.8–6.14, TO 1F-16CM/AM-1 BMS 37.12.13, BMS Training Manual 4D.2–4D.3. */
const BOOM_SPOTS: TankerSpot[] = [
  {
    id: 'observation',
    de: 'Beobachtung',
    en: 'observation',
    at: [{ x: 108, y: 160 }],
    text: 'Links neben dem Tanker, knapp hinter seinem Flügel und mindestens eine Spannweite seitlich. Hier warten die Wingmen, bis sie dran sind.',
    radio: 'Der Lead schickt seine Wingmen hierher („cleared observation“, Wortlaut Praxis).',
  },
  {
    id: 'precontact',
    de: 'Pre-contact',
    en: 'pre-contact',
    at: [{ x: 190, y: 246 }],
    text: 'Etwa 50 Fuß hinter und leicht unter dem Boom, ohne Annäherung. Hier stabilisierst du und wartest auf die Freigabe.',
    radio: 'Boomer: „cleared pre-contact“. Du, wenn du stillstehst: Rufzeichen, „stabilized and ready“.',
  },
  {
    id: 'contact',
    de: 'Contact',
    en: 'contact',
    at: [{ x: 190, y: 200 }],
    text: 'Unter dem Boom, ausgerichtet an der Linie am Tankerbauch. Der Boomer fliegt den Boom in deine Tanköffnung, die Lichter unter dem Tanker zeigen dir die Korrektur.',
    radio: 'Boomer: „cleared contact“, „stabilize“, „contact“. Zum Schluss du: „disconnect now“.',
  },
  {
    id: 'reform',
    de: 'Reform',
    en: 'reform',
    at: [{ x: 272, y: 160 }],
    text: 'Rechts neben dem Tanker. Wer fertig getankt hat, sammelt sich hier, bis alle durch sind.',
    radio: 'Meist kein Funk – wohin es danach geht, steht im Briefing.',
  },
]

/** Positionen am Korb-Tanker mit zwei Behältern: Ablauf mit Readback (IVAO Deutschland, Praxis), BMS Training Manual 4D.5. */
const KORB_SPOTS: TankerSpot[] = [
  {
    id: 'echelon-left',
    de: 'Echelon left',
    en: 'echelon left',
    at: [{ x: 56, y: 170 }],
    text: 'Links neben dem Tanker in Staffel. Hier sammelt sich der Flight, bevor jemand an einen Korb darf.',
    radio: 'Tanker: „cleared echelon left“ – du liest zurück.',
  },
  {
    id: 'astern',
    de: 'Astern',
    en: 'astern',
    at: [
      { x: 122, y: 238 },
      { x: 258, y: 238 },
    ],
    text: 'Hinter dem zugeteilten Korb, stabil und ohne Annäherung. Zwei Receiver können gleichzeitig tanken, einer an jedem Behälter.',
    radio: 'Tanker: „cleared astern right“ (oder left) – du liest die Seite mit zurück.',
  },
  {
    id: 'contact',
    de: 'Contact',
    en: 'contact',
    at: [
      { x: 122, y: 194 },
      { x: 258, y: 194 },
    ],
    text: 'Die Sonde steckt im Korb, du schiebst den Schlauch ein Stück vor. Das Licht am Behälter zeigt, ob Treibstoff fließt.',
    radio: 'Tanker: „cleared contact“; am Ende „you received …, cleared disconnect“.',
  },
  {
    id: 'echelon-right',
    de: 'Echelon right',
    en: 'echelon right',
    at: [{ x: 324, y: 170 }],
    text: 'Rechts neben dem Tanker. Hier sammelt sich, wer fertig ist (Reform), bis der Tanker den Flight entlässt.',
    radio: 'Tanker: „join echelon right“, später „cleared to leave“ – beides mit Readback.',
  },
]

function TankerTop({ variant }: { variant: TankerVariant }) {
  const body = '#24463a'
  const edge = C.ringText
  const wing = (s: 1 | -1) => `${190 + 8 * s},84 ${190 + 122 * s},122 ${190 + 122 * s},131 ${190 + 8 * s},108`
  const tail = (s: 1 | -1) => `${190 + 6 * s},140 ${190 + 40 * s},154 ${190 + 40 * s},160 ${190 + 6 * s},152`
  return (
    <g>
      <polygon points={wing(-1)} fill={body} stroke={edge} strokeWidth={1} />
      <polygon points={wing(1)} fill={body} stroke={edge} strokeWidth={1} />
      <polygon points={tail(-1)} fill={body} stroke={edge} strokeWidth={1} />
      <polygon points={tail(1)} fill={body} stroke={edge} strokeWidth={1} />
      <rect x={182} y={28} width={16} height={130} rx={8} fill={body} stroke={edge} strokeWidth={1} />
      {variant === 'boom' ? (
        <g>
          <line x1={190} y1={156} x2={190} y2={188} stroke={C.muted} strokeWidth={3} />
          <line x1={178} y1={170} x2={202} y2={170} stroke={C.muted} strokeWidth={1.2} />
          <text x={206} y={184} fontSize={10} fill={C.muted} fontFamily="monospace">
            Boom
          </text>
        </g>
      ) : (
        ([-1, 1] as const).map((s) => (
          <g key={s}>
            <rect x={190 + 68 * s - 4} y={104} width={8} height={18} rx={3} fill={C.muted} />
            <path d={`M${190 + 68 * s},122 Q${190 + 71 * s},150 ${190 + 68 * s},176`} fill="none" stroke={C.muted} strokeWidth={1.2} />
            <circle cx={190 + 68 * s} cy={180} r={5} fill="none" stroke={C.muted} strokeWidth={1.6} />
          </g>
        ))
      )}
      <text x={190} y={18} fontSize={10} fill={C.muted} textAnchor="middle" fontFamily="monospace">
        direction of flight ↑
      </text>
    </g>
  )
}

function SketchTanker({ variant }: { variant: TankerVariant }) {
  const spots = variant === 'boom' ? BOOM_SPOTS : KORB_SPOTS
  const [hover, setHover] = useState<string>()
  const [pinned, setPinned] = useState<string>()
  const active = spots.find((s) => s.id === (hover ?? pinned))
  const label = `Skizze: Tanker von oben mit den Positionen der Receiver ${variant === 'boom' ? 'am Boom' : 'am Korb'}${active ? `, markiert: ${active.de}` : ''}`
  return (
    <div className="max-w-[clamp(460px,32vw,640px)] space-y-2">
      <Frame viewBox="0 0 380 290" label={label} maxW="max-w-full">
        <TankerTop variant={variant} />
        {spots.flatMap((s) =>
          s.at.map((p, i) =>
            active?.id === s.id ? (
              <Fighter key={`${s.id}${i}`} c={p} heading={0} label={i === 0 ? s.en : ''} dx={10} dy={4} />
            ) : (
              <g key={`${s.id}${i}`}>
                <circle cx={p.x} cy={p.y} r={7} fill="none" stroke={C.ringText} strokeWidth={1.2} strokeDasharray="3 2.5" />
                {i === 0 && (
                  <text x={p.x} y={p.y + 20} fontSize={10} fill={C.ringText} textAnchor="middle" fontFamily="monospace">
                    {s.en}
                  </text>
                )}
              </g>
            ),
          ),
        )}
      </Frame>
      <div role="group" aria-label="Positionen am Tanker" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {spots.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={pinned === s.id}
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(undefined)}
            onClick={() => setPinned((p) => (p === s.id ? undefined : s.id))}
            className={`rounded-lg border px-2 py-1.5 text-left text-xs ${
              active?.id === s.id ? 'border-phosphor-dim text-text' : 'border-line text-muted hover:border-phosphor-dim'
            }`}
          >
            {s.de}
            <span className="block font-mono text-[10px] text-muted">{s.en}</span>
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite" className="min-h-[5.5rem] rounded-lg border border-line bg-panel px-3 py-2 text-sm leading-snug text-muted">
        {active ? (
          <>
            <div className="mb-1 font-semibold text-text">
              {active.de} <span className="font-mono text-xs font-normal text-muted">{active.en}</span>
              {pinned === active.id && !hover && <span className="ml-2 text-[11px] font-normal text-muted">angeheftet</span>}
            </div>
            <p>{active.text}</p>
            <p className="mt-1 text-xs">
              <span className="text-text">Funk:</span> {active.radio}
            </p>
          </>
        ) : (
          <p>Fahr mit der Maus über eine Position oder tippe sie an – dann siehst du, wo sie liegt und was dort gefunkt wird.</p>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------- traeger-case1, traeger-case3

interface CarrierSpot {
  id: string
  de: string
  en: string
  at: { x: number; y: number }
  text: string
  /** Was an dieser Stelle gefunkt wird (oder dass nicht gefunkt wird). */
  radio: string
}

/** Case I von oben: CNATRA P-1211 (Carrier Pattern Entry, Carrier Approach), DCS Supercarrier Operations Guide S. 63–68. */
const CASE1_SPOTS: CarrierSpot[] = [
  {
    id: 'stack',
    de: 'Stack',
    en: 'stack',
    at: { x: 110, y: 120 },
    text: 'Der Warteraum über dem Schiff: ein Linkskreis, das Schiff auf drei Uhr, nicht weiter als 5 NM. Jeder Flight hat eine Etage, ab 2.000 ft im Abstand von 1.000 ft. Gestiegen wird zwischen Punkt 1 und 3, gesunken zwischen 3 und 1.',
    radio: 'Vorher „see you at ten“ an Marshal, dann Tower. Mit „Charlie“ verlässt der Flight den Stack – sonst Funkstille.',
  },
  {
    id: 'initial',
    de: 'Initial',
    en: 'initial',
    at: { x: 300, y: 250 },
    text: 'Etwa 3 NM hinter dem Schiff, 800 ft, parallel zur BRC. Der Flight fliegt knapp rechts (an Steuerbord) am Schiff vorbei.',
    radio: 'In der Navy-Ausbildung meldet der Lead dem Tower die Zahl im Flight und „initial“. Im Flottenbetrieb und in DCS meist Funkstille.',
  },
  {
    id: 'break',
    de: 'Break',
    en: 'break',
    at: { x: 300, y: 70 },
    text: 'Die Linkskurve vor dem Bug, waagerecht in 800 ft. Jeder bricht 15 bis 20 Sekunden nach dem Vordermann – das gibt 40 bis 60 Sekunden zwischen den Landungen. Nicht später als 4 NM voraus.',
    radio: 'Keiner. Wer hier funkt, blockiert die Frequenz für den, der gerade im Groove ist.',
  },
  {
    id: 'downwind',
    de: 'Downwind',
    en: 'downwind',
    at: { x: 210, y: 84 },
    text: 'Gegenkurs zur BRC, auf 600 ft sinken. Fahrwerk, Klappen, Haken, Landecheck.',
    radio: 'Keiner.',
  },
  {
    id: 'abeam',
    de: 'Abeam (180)',
    en: 'abeam',
    at: { x: 210, y: 120 },
    text: 'Querab vom Schiff, etwa 1¼ bis 1½ NM daneben (je Muster etwas anders). Von hier beginnt die Kurve in den Endanflug – im richtigen Abstand zum Vordermann.',
    radio: 'Im Case I keiner. Nach einem Bolter im Case III meldest du hier Approach deinen Treibstoff.',
  },
  {
    id: 'ninety',
    de: 'Die 90',
    en: 'the 90',
    at: { x: 232, y: 212 },
    text: 'Die Hälfte der Kurve: du fliegst quer zum Endanflug. Wegen des Winds über Deck wirkt die Kurve hier hoch und eng.',
    radio: 'Der LSO kann sagen, was er sieht: „you\'re wide abeam“, „deep 90“ … Du antwortest mit dem Flugzeug, nicht mit dem Funk.',
  },
  {
    id: 'fortyfive',
    de: 'Die 45',
    en: 'the 45',
    at: { x: 248, y: 206 },
    text: 'Noch 45 Grad bis zum Endanflug. Der Blick geht zum Schiff: Mittellinie der schrägen Landebahn und der Ball.',
    radio: 'Keiner.',
  },
  {
    id: 'groove',
    de: 'Groove',
    en: 'groove',
    at: { x: 255, y: 168 },
    text: 'Ausgerollt hinter dem Schiff auf der Mittellinie der schrägen Landebahn, etwa ¾ NM vor dem Heck. Ab hier fliegst du nach dem Ball und dem LSO.',
    radio: 'Dein Ball Call: Side Number, Typ, „ball“, Treibstoff. Der LSO: „roger ball“.',
  },
]

/** Case III im Profil: NAVEDTRA 14342A (CV-1-Marshal, Platform, 8- und 6-NM-Fix, PALS), DCS Supercarrier Guide S. 75–81. */
const CASE3_SPOTS: CarrierSpot[] = [
  {
    id: 'marshal',
    de: 'Marshal-Stack',
    en: 'marshal',
    at: { x: 300, y: 152 },
    text: 'Hinter dem Schiff, auf dem Gegenkurs zum Final Bearing. Entfernung = Höhe in Tausend Fuß + 15: angels 6 auf 21 DME, angels 7 auf 22 DME … Eine 6-Minuten-Warteschleife mit Linkskurven, im Case III ein Flugzeug pro Etage.',
    radio: 'Zuweisung mit Radial, DME, angels und Anflugzeit – du liest sie zurück. Angekommen: „established“.',
  },
  {
    id: 'commencing',
    de: 'Commencing',
    en: 'commencing',
    at: { x: 286, y: 162 },
    text: 'Zur Anflugzeit (EAT) auf die Minute raus aus der Schleife, Sinkflug mit 4.000 ft pro Minute und 250 kt.',
    radio: '„… commencing“ mit Höhenmesser und Treibstoff. Danach schickt Marshal dich zu Approach: „switch approach“, du meldest dich mit „checking in“.',
  },
  {
    id: 'platform',
    de: 'Platform',
    en: 'platform',
    at: { x: 270, y: 170 },
    text: 'Durch 5.000 ft, normalerweise etwa 20 NM vor dem Schiff: Sinkrate auf 2.000 ft pro Minute oder weniger.',
    radio: '„… platform“ – Approach: „roger“.',
  },
  {
    id: 'eight',
    de: '8 DME',
    en: '8 DME',
    at: { x: 126, y: 231 },
    text: 'Waagerecht in 1.200 ft und 250 kt. Hier beginnt das Konfigurieren: Fahrwerk, Klappen, Haken.',
    radio: 'Sobald du auf dem Final Bearing bist: „fly bullseye“ – also nach ICLS fliegen.',
  },
  {
    id: 'six',
    de: '6 DME',
    en: '6 DME',
    at: { x: 102, y: 231 },
    text: 'Immer noch 1.200 ft, jetzt in Landekonfiguration und mit Anfluggeschwindigkeit.',
    radio: '„ACLS lock on …, say needles“ – du sagst, wohin dich die Nadeln schicken („up and right“). Approach: „concur“.',
  },
  {
    id: 'glidepath',
    de: 'Gleitpfad',
    en: 'glidepath',
    at: { x: 66, y: 231 },
    text: 'Etwa 3 bis 4 NM vor dem Schiff: Du fängst den Gleitpfad ein und sinkst auf ihm.',
    radio: '„… approaching glidepath“ – du quittierst mit der Side Number.',
  },
  {
    id: 'ball',
    de: '¾ NM',
    en: 'call the ball',
    at: { x: 39, y: 239 },
    text: 'Dreiviertel Meilen vor dem Heck: Jetzt siehst du den Ball und fliegst nach ihm.',
    radio: 'Approach: Lage zum Gleitpfad und Kurs, „three-quarter mile, call the ball“. Du: Ball Call mit Typ und Treibstoff. LSO: „roger ball“.',
  },
]

function CarrierTop() {
  const ship = '#24463a'
  return (
    <g>
      {/* Stack: Linkskreis, Schiff auf drei Uhr */}
      <circle cx={185} cy={120} r={75} fill="none" stroke={C.ring} strokeWidth={1.2} strokeDasharray="5 4" />
      <text x={112} y={40} fontSize={10} fill={C.ringText} fontFamily="monospace">
        Stack ≤ 5 NM
      </text>
      {/* Schiff mit schräger Landebahn */}
      <path d="M260,90 L267,104 L267,146 L253,146 L253,104 Z" fill={ship} stroke={C.ringText} strokeWidth={1} />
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
        800 ft
      </text>
      <text x={164} y={152} fontSize={10} fill={C.muted} fontFamily="monospace">
        600 ft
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
      <path d={`M22,${sea} L22,${sea - 7} L40,${sea - 7} L44,${sea}`} fill="#24463a" stroke={C.ringText} strokeWidth={1} />
      {/* Marshal-Stack: angels 6–8 auf 21–23 DME */}
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={300 + 12 * i} cy={ft(6000 + 1000 * i)} rx={12} ry={3} fill="none" stroke={C.ring} strokeWidth={1} />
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
          <line x1={30 + 12 * m.nm} y1={sea} x2={30 + 12 * m.nm} y2={sea + 5} stroke={C.ringText} strokeWidth={1} />
          <text x={30 + 12 * m.nm} y={sea + 16} fontSize={10} fill={C.ringText} textAnchor="middle" fontFamily="monospace">
            {m.label}
          </text>
        </g>
      ))}
      <text x={404} y={sea + 16} fontSize={10} fill={C.ringText} textAnchor="end" fontFamily="monospace">
        NM
      </text>
      <text x={330} y={ft(8000) - 8} fontSize={10} fill={C.muted} fontFamily="monospace">
        angels 6–8
      </text>
      <text x={276} y={ft(5000) + 16} fontSize={10} fill={C.muted} fontFamily="monospace">
        5,000 ft
      </text>
      <text x={120} y={ft(1200) - 8} fontSize={10} fill={C.muted} fontFamily="monospace">
        1,200 ft
      </text>
      <text x={210} y={24} fontSize={10} fill={C.muted} textAnchor="middle" fontFamily="monospace">
        ← to the ship
      </text>
    </g>
  )
}

function SketchCarrier({ variant }: { variant: 'case1' | 'case3' }) {
  const spots = variant === 'case1' ? CASE1_SPOTS : CASE3_SPOTS
  const [hover, setHover] = useState<string>()
  const [pinned, setPinned] = useState<string>()
  const active = spots.find((s) => s.id === (hover ?? pinned))
  const what = variant === 'case1' ? 'Case I am Träger von oben' : 'Case-III-Anflug im Seitenprofil'
  const label = `Skizze: ${what} mit den Stellen des Anflugs${active ? `, markiert: ${active.de}` : ''}`
  return (
    <div className="max-w-[clamp(460px,32vw,640px)] space-y-2">
      <Frame viewBox={variant === 'case1' ? '0 0 400 280' : '0 0 420 280'} label={label} maxW="max-w-full">
        {variant === 'case1' ? <CarrierTop /> : <CarrierProfile />}
        {spots.map((s) =>
          active?.id === s.id ? (
            <g key={s.id}>
              <circle cx={s.at.x} cy={s.at.y} r={7} fill={C.amber} />
              <text x={s.at.x + 10} y={s.at.y - 8} fontSize={11} fill={C.amber} fontFamily="monospace">
                {s.en}
              </text>
            </g>
          ) : (
            <circle key={s.id} cx={s.at.x} cy={s.at.y} r={6} fill={C.bg} stroke={C.own} strokeWidth={1.2} strokeDasharray="3 2.5" />
          ),
        )}
      </Frame>
      <div role="group" aria-label="Stellen des Anflugs" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {spots.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={pinned === s.id}
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(undefined)}
            onClick={() => setPinned((p) => (p === s.id ? undefined : s.id))}
            className={`rounded-lg border px-2 py-1.5 text-left text-xs ${
              active?.id === s.id ? 'border-phosphor-dim text-text' : 'border-line text-muted hover:border-phosphor-dim'
            }`}
          >
            {s.de}
            <span className="block font-mono text-[10px] text-muted">{s.en}</span>
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite" className="min-h-[5.5rem] rounded-lg border border-line bg-panel px-3 py-2 text-sm leading-snug text-muted">
        {active ? (
          <>
            <div className="mb-1 font-semibold text-text">
              {active.de} <span className="font-mono text-xs font-normal text-muted">{active.en}</span>
              {pinned === active.id && !hover && <span className="ml-2 text-[11px] font-normal text-muted">angeheftet</span>}
            </div>
            <p>{active.text}</p>
            <p className="mt-1 text-xs">
              <span className="text-text">Funk:</span> {active.radio}
            </p>
          </>
        ) : (
          <p>Fahr mit der Maus über eine Stelle oder tippe sie an – dann siehst du, wo sie liegt und was dort gefunkt wird.</p>
        )}
      </div>
    </div>
  )
}

const CAPTIONS: Record<SketchKind, string> = {
  bullseye:
    'Eine Meldung für alle: Peilung und Entfernung vom Bullseye. Von A und B aus (gestrichelt) hätte der Kontakt für jeden andere Zahlen.',
  'from-to': 'Die Bullseye-Peilung zeigt vom Bullseye weg. Zum Bullseye hin fliegst du den Gegenkurs: 300 − 180 = 120.',
  variation:
    'Derselbe Strahl, zwei Bezugsrichtungen. Grau misst das Lineal der Karte, grün meint der Funk. Die Entfernung ändert sich nicht.',
  clock:
    'Die Uhr des Lotsen: 12 Uhr ist dein Weg über Grund, so wie das Radar ihn sieht. Hältst du gegen Wind von links vor, zeigt deine Nase etwas nach links – der Verkehr steht für dich dann etwas weiter rechts, als die Zahl sagt.',
  'light-signals':
    'Die Lichtkanone des Towers: ein enger Strahl in Grün, Rot oder Weiß, als Dauerlicht (durchgezogener Ring) oder blinkend (gestrichelter Ring). Er trifft nur, wen der Lotse anpeilt – und nur, wer gerade zum Tower schaut. Bedeutungen nach FAA AIM 4-3-13.',
  'tanker-boom':
    'Ein Boom-Tanker von oben. Links warten die Wingmen, hinter dem Boom die Wartestellung (in Wirklichkeit auch etwas tiefer), darunter der Kontakt, rechts sammelt sich, wer fertig ist. Nicht maßstabsgetreu.',
  'tanker-korb':
    'Ein Korb-Tanker mit zwei Behältern unter den Flügeln, von oben. Zwei Receiver tanken gleichzeitig; links wird gewartet, rechts gesammelt. Nicht maßstabsgetreu.',
  'traeger-case1':
    'Case I von oben: Der Flight kommt über das Initial rechts am Schiff vorbei, bricht vor dem Bug nach links und fliegt die Runde gegen die BRC zurück. Die schräge Landebahn zeigt etwa 10 Grad nach links. Nicht maßstabsgetreu.',
  'traeger-case3':
    'Case III im Seitenprofil: vom Marshal-Stack hinter dem Schiff über Platform und 1.200 ft bis auf den Gleitpfad. Unten die Entfernung zum Schiff in NM. Nicht maßstabsgetreu.',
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
      <figcaption className="text-xs text-muted">{CAPTIONS[kind]}</figcaption>
    </figure>
  )
}
