/**
 * Alles, was der Lernende in der Sim-Welt „in die Hand bekommt“, ist englisch wie echte Unterlagen: Kneeboards und
 * Comm Cards der Szenarien (Titel, Zeilen, Platzzeilen), alle Musterdokumente (::muster: Frag, Comm Card, SPINS, SOP,
 * Tanker Card), die Platz- und Anflugkarten (jeder Text auf der Karte), die Beschriftung der Skizzen (Platzskizze,
 * Platzrunden-Schema, Tanker und Träger) und Comm-Card-Tabellen in Übungen. Deutsch bleiben die App drumherum, die
 * Fundort-Hinweise (`kneeboard.where`), die Erklärungen je Zeile der Musterdokumente, Bildunterschriften,
 * Erklärkärtchen und Erklärzeilen (z. B. die Rundenhöhe im Platzrunden-Schema).
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { AirfieldSketch } from '../components/AirfieldSketch'
import { BullseyeSketch } from '../components/BullseyeSketch'
import { Chart } from '../components/Chart'
import { PatternSketch } from '../components/PatternSketch'
import { buildChart, chartFooter, FREQ_LABELS, NOT_FOR_NAVIGATION } from './charts/chart'
import {
  PATTERN_VARIANTS,
  patternCaption,
  patternLabel,
  patternLayout,
  VARIANT_POSITIONS,
} from './charts/pattern'
import { buildSampleDoc, SAMPLE_DOCS } from './docs/sample'
import { resolveScenario } from './drills/resolve'
import { createRng } from './random/rng'
import { pickContent as pick } from './content/test-files'
import { stripTags } from './test-html'

const index = contentResult.index!
const env = (seed: string) => ({
  rng: createRng(seed),
  content: index,
  self: { name: 'Dodge', flight: 2, position: 1 },
})

/**
 * Deutsche Wörter, die auf einer englischen Karte nichts zu suchen haben – erst Füllwörter, dann Wörter der alten
 * deutschen Labels. Geprüft als ganzes Wort, ohne Groß-/Kleinschreibung; Umlaute und ß fallen ohnehin auf.
 */
const GERMAN_WORDS = `
  und oder nach der die das den dem des ein eine mit ohne auf im zum zur je du dein deine eure bis dann danach
  laut unten vorn hinten links rechts nachts einzeln einmotorig zuerst wartet jede jeder
  Flug Flugzeug Flugzeuge Platz Platzrunde Linksrunde Rechtsrunde Runde Platzfrequenz Strecke Nummer
  Missionsnummer Treibstoff unbekannt Sicht Kanal Frequenz Frequenzen Stelle Auftrag Leitstelle Alarmrotte
  Zielplatz Karte Platzkarte Anflugkarte Tankerkarte Bahnen Korb Zeit Rufzeichen Bewaffnung Absprache Unterwegs
  Reihenfolge Ablauf Lotsen Funk Verband Kurswechsel Instrumenten Flugplan Missionsbriefing Muster Tausend Pfund
  zweites
  Piste schematisch Navigationskarte keine nicht Schiff Flugrichtung Linie Checkliste Codewort Abbruch Führung
  Startplatz Rollen Funkausfall Anzahl Ziel Raum Netz Gerät Wann Feld Wert Peilstation Funkfeuer nur gültig Antwort
  Erklärung
`
  .trim()
  .split(/\s+/)
const GERMAN_RE = new RegExp(`(?<!\\p{L})(${GERMAN_WORDS.join('|')})(?!\\p{L})`, 'iu')
const UMLAUT_RE = /[äöüÄÖÜß]/

/**
 * Eigennamen aus dem Inhalt (Plätze, Träger) dürfen deutsch sein – sie werden vor der Prüfung entfernt, auch in
 * Großbuchstaben (Kopf der Karten).
 */
const PROPER_NAMES = [
  ...index.airfields.flatMap((a) => [a.name, ...(a.aliases ?? [])]),
  ...index.carriers.flatMap((c) => [c.name, c.short]),
]
  .filter((n) => n.length > 0)
  .flatMap((n) => [n, n.toUpperCase()])
  .sort((a, b) => b.length - a.length)

function stripNames(text: string): string {
  let out = text
  for (const n of PROPER_NAMES) out = out.split(n).join(' ')
  return out
}

/** Text eines Elements aus statischem HTML: Tags weg, Entitäten zurück. */
const plain = (html: string) =>
  stripTags(html)
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

/** Alle Texte, die in einer SVG-Zeichnung stehen (<text>), in Reihenfolge. */
const svgTexts = (html: string) =>
  [...html.matchAll(/<text\b[^>]*>(.*?)<\/text>/gs)].map((m) => plain(m[1]))
const figcaption = (html: string) =>
  plain(/<figcaption\b[^>]*>(.*?)<\/figcaption>/s.exec(html)?.[1] ?? '')

/** Deutsch in einem Kartentext? Liefert das verdächtige Wort oder null. */
function germanIn(text: string): string | null {
  const t = stripNames(text)
  const um = UMLAUT_RE.exec(t)
  if (um) return um[0]
  const w = GERMAN_RE.exec(t)
  return w ? w[1] : null
}

describe('Kneeboard englisch: der Prüfer selbst', () => {
  it('erkennt deutsche Kartentexte und lässt englische durch', () => {
    for (const s of [
      'Nummer und Treibstoff',
      'Höhe des Tankers',
      'Linksrunde',
      'nach Sicht (VFR)',
      'Kanal 4',
      'Platzhöhe',
      'unbekannt',
      'Schematisch · keine Navigationskarte',
      'LINKSRUNDE · PISTE 25',
      'Codewort BLUEBIRD',
      'Flugrichtung ↑',
      '| Stelle | Kanal | Frequenz |',
    ])
      expect(germanIn(s), s).not.toBeNull()
    for (const s of [
      'number and fuel',
      'left traffic',
      'VFR to Batumi, cruise 4,500 ft',
      'Ch 4',
      'lead only, for the flight',
      'Case III, night',
      'SCHEMATIC · NOT FOR NAVIGATION · FREQS: SIM / COMM PLAN',
      'LEFT TRAFFIC · RWY 25',
      'Code word BLUEBIRD – all flights abort',
      'direction of flight ↑',
      '| Station | Chan | Freq |',
    ])
      expect(germanIn(s), s).toBeNull()
  })
})

describe('Kneeboard englisch: Szenarien', () => {
  const scenarios = [...index.scenarios.values()].filter((sc) => sc.kneeboard)

  it('es gibt Szenarien mit Kneeboard', () => {
    expect(scenarios.length).toBeGreaterThan(10)
  })

  it('Vorlagen: Titel und Zeilen ohne Deutsch (Platzhalter ausgenommen)', () => {
    for (const sc of scenarios) {
      const kb = sc.kneeboard!
      const texts = [kb.title ?? '', ...kb.rows.flatMap((r) => [r.label, r.value])]
      for (const t of texts) {
        const plain = t.replace(/\{[^}]*\}/g, ' ')
        expect(germanIn(plain), `${sc.id}: „${t}“`).toBeNull()
      }
    }
  })

  it('gewürfelt: Titel, Zeilen, Platzzeilen und Stationen ohne Deutsch', () => {
    for (const sc of scenarios) {
      for (let i = 0; i < 6; i++) {
        const kb = resolveScenario(sc, env(`kb-en-${sc.id}-${i}`)).kneeboard!
        const texts = [
          kb.title,
          ...kb.rows.flatMap((r) => [r.label, r.value]),
          ...kb.airfieldRows.flatMap((r) => [r.label, r.value]),
          ...kb.stations.map((s) => s.name),
        ]
        for (const t of texts) expect(germanIn(t), `${sc.id}: „${t}“`).toBeNull()
      }
    }
  })

  it('Platzzeilen heißen Airfield, Elevation, Runways (dazu TACAN/ILS, wenn vorhanden)', () => {
    const sc = scenarios.find((s) => s.kneeboard!.airfield)!
    const kb = resolveScenario(sc, env('kb-en-airfield')).kneeboard!
    const labels = kb.airfieldRows.map((r) => r.label)
    expect(labels.slice(0, 3)).toEqual(['Airfield', 'Elevation', 'Runways'])
    for (const l of labels.slice(3)) expect(['TACAN', 'ILS']).toContain(l)
  })

  it('ILS- und TACAN-Angaben aller Plätze (stehen in den Platzzeilen) ohne Deutsch', () => {
    for (const a of index.airfields)
      for (const t of [a.ils, a.tacan]) if (t) expect(germanIn(t), `${a.id}: „${t}“`).toBeNull()
  })

  it('die Fundort-Hinweise (where) bleiben deutsch', () => {
    const withWhere = scenarios.filter((sc) => sc.kneeboard!.where)
    expect(withWhere.length).toBeGreaterThan(0)
    for (const sc of withWhere) {
      const all = Object.values(sc.kneeboard!.where!).join(' ')
      expect(germanIn(all), sc.id).not.toBeNull()
    }
  })
})

describe('Kneeboard englisch: Musterdokumente (::muster)', () => {
  const sampleEnv = (seed: string, aircraft: string[] = []) => ({
    ...env(seed),
    sims: [],
    aircraft,
  })

  for (const kind of SAMPLE_DOCS) {
    it(`${kind}: Kopf, Art, Labels und Werte ohne Deutsch (Erklärungen ausgenommen)`, () => {
      // Mit und ohne Flugzeuge im Profil: Auftrag (Frag) und Betankungsart (Tanker) hängen davon ab
      for (const aircraft of [[], ['fa18'], ['f16', 'a10']]) {
        for (let i = 0; i < 20; i++) {
          const d = buildSampleDoc(
            kind,
            sampleEnv(`kb-en-${kind}-${aircraft.join('+')}-${i}`, aircraft),
          )
          const texts = [
            d.header,
            d.tag,
            ...d.rows.flatMap((r) => [r.label, r.value]),
            ...(d.stations ?? []).map((s) => s.name),
          ]
          for (const t of texts) expect(germanIn(t), `${kind}: „${t}“`).toBeNull()
          // Englisches Zahlenformat: kein Dezimalkomma (4,5) und kein Tausenderpunkt (1.000 ft); 251.725 ist eine Frequenz
          for (const r of d.rows)
            expect(r.value, `${kind} ${r.label}`).not.toMatch(
              /\d,\d(?!\d{2})|\d\.\d{3}\s*(ft|lb)\b/,
            )
        }
      }
    })
  }

  it('die Erklärungen je Zeile und der Titel (Bildunterschrift) bleiben deutsch', () => {
    for (const kind of SAMPLE_DOCS) {
      const d = buildSampleDoc(kind, sampleEnv(`kb-en-hint-${kind}`))
      if (d.rows.length > 0)
        expect(germanIn(d.rows.map((r) => r.hint ?? '').join(' ')), kind).not.toBeNull()
    }
    expect(germanIn(buildSampleDoc('frag', sampleEnv('kb-en-title')).title)).not.toBeNull()
  })

  it('Art oben rechts auf der Karte: englischer Kurzname', () => {
    const tags = Object.fromEntries(
      SAMPLE_DOCS.map((k) => [k, buildSampleDoc(k, sampleEnv(`kb-en-tag-${k}`)).tag]),
    )
    expect(tags).toEqual({
      frag: 'Frag – ATO line',
      commcard: 'Comm Card',
      spins: 'SPINS – extract',
      sop: 'SOP – extract',
      tanker: 'Tanker Card',
    })
  })
})

describe('Karten englisch: Platz- und Anflugkarte', () => {
  it('jeder Text auf der Karte ohne Deutsch – alle Plätze, beide Arten, beide Frequenzquellen', () => {
    for (const a of index.airfields) {
      for (const kind of ['airport', 'approach'] as const) {
        for (const freqSource of ['sim', 'real'] as const) {
          for (let i = 0; i < 3; i++) {
            const data = buildChart(kind, a, {
              rng: createRng(`kb-en-chart-${a.id}-${i}`),
              freqSource,
            })
            const html = renderToStaticMarkup(createElement(Chart, { data }))
            const texts = svgTexts(html)
            const tag = `${a.id} ${kind} ${freqSource}`
            expect(texts.length, tag).toBeGreaterThan(5)
            // Zusammen geprüft: Der Fehlanflugtext steht umbrochen auf mehreren Zeilen, Platznamen darin bleiben ganz
            const all = texts.join(' ')
            expect(germanIn(all), `${tag}: ${all}`).toBeNull()
            // Anflugkarten nennen in der Fußzeile auch die Herkunft der Anflugwerte
            expect(texts, tag).toContain(chartFooter(freqSource, data.approach?.origin))
            if (kind === 'approach') {
              expect(germanIn(data.approach!.missedText), tag).toBeNull()
              expect(germanIn(data.approach!.navaid), tag).toBeNull()
            }
          }
        }
      }
    }
  })

  it('Fußzeile im Stil echter Karten, Funkblock mit den Kürzeln der FAA-Karten', () => {
    expect(chartFooter('sim')).toBe('SCHEMATIC · NOT FOR NAVIGATION · FREQS: SIM / COMM PLAN')
    expect(chartFooter('real')).toBe('SCHEMATIC · NOT FOR NAVIGATION · FREQS: REAL AIP')
    for (const l of Object.values(FREQ_LABELS)) expect(germanIn(l), l).toBeNull()
  })

  it('der Hinweis „Platzhöhe fehlt“ unter der Karte bleibt deutsch (Erklärung, nicht Teil der Karte)', () => {
    const a = index.airfields[0]
    const data = {
      ...buildChart('airport', a, { rng: createRng('kb-en-noelev') }),
      elevationFt: undefined,
    }
    const html = renderToStaticMarkup(createElement(Chart, { data }))
    expect(html).toContain('Platzhöhe fehlt')
    expect(svgTexts(html).join(' ')).toContain('ELEV —')
  })
})

describe('Skizzen englisch beschriftet, Erklärungen deutsch', () => {
  const sample = index.airfields.filter((a) => a.runways.length > 0).slice(0, 12)

  it('Platzskizze: Beschriftung und Hinweiszeile englisch', () => {
    for (const a of sample) {
      const html = renderToStaticMarkup(
        createElement(AirfieldSketch, {
          sketch: { airfield: a, wind: { dir: 310, speed: 6, text: '310 at 6' } },
        }),
      )
      const all = svgTexts(html).join(' ')
      expect(germanIn(all), `${a.id}: ${all}`).toBeNull()
      expect(figcaption(html)).toBe(NOT_FOR_NAVIGATION)
    }
  })

  it('Platzrunden-Schema: Zeile unter dem Schema und Abschnittsnamen englisch', () => {
    for (const variant of PATTERN_VARIANTS) {
      for (const side of ['left', 'right'] as const) {
        const caption = patternCaption(variant, side, '25')
        expect(germanIn(caption), caption).toBeNull()
        expect(caption).toContain('RWY 25')
        expect(caption).toContain(NOT_FOR_NAVIGATION)
        for (const pos of VARIANT_POSITIONS[variant])
          expect(germanIn(patternLabel(pos)), pos).toBeNull()
        const a = sample[0]
        const html = renderToStaticMarkup(
          createElement(PatternSketch, { airfield: a, variant, side }),
        )
        const { activeEnd } = patternLayout({ runways: a.runways, side, variant })
        expect(figcaption(html)).toBe(patternCaption(variant, side, activeEnd))
      }
    }
    expect(patternCaption('rect', 'left', '25')).toBe(
      'LEFT TRAFFIC · RWY 25 · SCHEMATIC · NOT FOR NAVIGATION',
    )
    expect(patternCaption('overhead', 'right', '08')).toBe(
      'OVERHEAD, RIGHT BREAK · RWY 08 · SCHEMATIC · NOT FOR NAVIGATION',
    )
  })

  it('Tanker und Träger: Beschriftung in der Skizze englisch, Bildunterschrift deutsch', () => {
    for (const kind of [
      'tanker-boom',
      'tanker-korb',
      'traeger-case1',
      'traeger-case3',
      'abfangen',
    ] as const) {
      const html = renderToStaticMarkup(createElement(BullseyeSketch, { kind }))
      const all = svgTexts(html).join(' ')
      expect(all.length, kind).toBeGreaterThan(0)
      expect(germanIn(all), `${kind}: ${all}`).toBeNull()
      expect(all, kind).not.toMatch(/\d\.\d{3}/)
      expect(germanIn(figcaption(html)), kind).not.toBeNull()
    }
  })
})

describe('Comm-Card-Tabellen in Übungen englisch', () => {
  const raw = pick((p) => /^\/content\/drills\/[^/]+\.yaml$/.test(p))

  it('Spaltenköpfe von Tabellen mit Kanal oder Frequenz ohne Deutsch', () => {
    let found = 0
    for (const [file, text] of Object.entries(raw)) {
      const lines = text.split('\n')
      lines.forEach((line, i) => {
        // Kopfzeile einer Markdown-Tabelle: darunter die Trennzeile |---|
        if (!/^\s*\|.*\|\s*$/.test(line) || !/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? '')) return
        if (!/\b(Kanal|Chan|Ch|Frequenz|Freq|Stelle|Station|Netz|Net)\b/i.test(line)) return
        found++
        expect(germanIn(line), `${file}:${i + 1}: ${line.trim()}`).toBeNull()
      })
    }
    expect(found).toBeGreaterThan(5)
  })
})
