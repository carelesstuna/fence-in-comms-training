/**
 * Bedienung ohne Maus und ohne Farbe: Zifferntasten an Auswahlaufgaben, Felder fürs Lagebild, Funkspruch-Teile mit
 * Zeichen statt nur Ringfarbe, Sprachauszeichnung englischer Funksprüche, Beschriftung der Eingabefelder.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type {
  ChoiceDrill,
  PlotDrill,
  ResolvedSegment,
  ResolvedTransmission,
} from '../core/drills/types'
import type { GeoPicture } from '../core/random/geo'
import { DrillView } from './Drills'
import { RadioLegend, SegmentChip, TransmissionLine } from './CallAnatomy'
import { CallInput } from './CallInput'
import { Kneeboard } from './Kneeboard'

const render = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el)
const noop = () => undefined

const choice = (over: Partial<ChoiceDrill> = {}): ChoiceDrill => ({
  kind: 'choice',
  id: 'test-choice',
  prompt: 'Was funkst du?',
  options: [
    'Batumi Tower, Viper one one, ready for departure',
    'Batumi Ground, Viper one one, request taxi',
    'Wilco',
  ],
  correct: [0],
  multi: false,
  ...over,
})

describe('Auswahlaufgaben: Zifferntasten', () => {
  it('jede Antwort trägt ihre Ziffer, daneben der Tastenhinweis', () => {
    const html = render(createElement(DrillView, { drill: choice(), onAnswered: noop }))
    expect(html).toContain('data-choice-key="1"')
    expect(html).toContain('data-choice-key="2"')
    expect(html).toContain('data-choice-key="3"')
    expect(html).not.toContain('data-choice-key="4"')
    expect(html).toContain('Tasten 1–3')
  })

  it('Funk-Antworten (Monospace) sind als Englisch ausgezeichnet, die Kästchen der Mehrfachauswahl werden nicht vorgelesen', () => {
    const html = render(
      createElement(DrillView, {
        drill: choice({ mono: true, multi: true, correct: [0, 2] }),
        onAnswered: noop,
      }),
    )
    expect(html).toContain('<span class="flex-1" lang="en">Batumi Tower')
    expect(html).toMatch(/<span aria-hidden="true"[^>]*>\[ \]<\/span>/)
    expect(html).toContain('aria-pressed="false"')
  })
})

describe('Lagebild „Gruppe setzen“ ohne Maus', () => {
  const picture: GeoPicture = {
    label: 'single',
    sepNm: 0,
    wideNm: 0,
    deepNm: 0,
    labelled: true,
    own: { x: -30, y: -30, heading: 45 },
    groups: [{ x: 20, y: 20, name: 'single group', heading: 225, altFt: 20000, id: 'hostile' }],
    nearest: 0,
  } as GeoPicture
  const place: PlotDrill = {
    kind: 'plot',
    id: 'test-plot',
    prompt: 'Setze die Gruppe.',
    mode: 'place',
    picture,
    group: 0,
    bearingTolerance: 10,
    rangeTolerance: 5,
  }

  it('Peilung und Entfernung vom Bullseye als beschriftete Felder neben der Karte, „Prüfen“ dazu', () => {
    const html = render(createElement(DrillView, { drill: place, onAnswered: noop }))
    expect(html).toContain('Peilung vom Bullseye (°)')
    expect(html).toContain('Entfernung vom Bullseye (NM)')
    expect((html.match(/<input/g) ?? []).length).toBe(2)
    expect(html).toContain('Prüfen')
    // Die Karte bleibt anklickbar
    expect(html).toContain('cursor-crosshair')
  })

  it('„Prüfen“ sendet das Formular ab, statt zusätzlich per Klick zu prüfen (sonst zählt die Antwort doppelt)', () => {
    const html = render(createElement(DrillView, { drill: place, onAnswered: noop }))
    expect(html).toMatch(/<button type="submit"[^>]*>Prüfen<\/button>/)
    const read = render(
      createElement(DrillView, { drill: { ...place, mode: 'bullseye' }, onAnswered: noop }),
    )
    expect(read).toMatch(/<button type="submit"[^>]*>Prüfen<\/button>/)
  })
})

describe('Funkspruch-Teile', () => {
  const seg: ResolvedSegment = { text: 'cleared to land', role: 'instruction' }

  it('ohne Funktion kein Knopf (kein toter Tabstopp)', () => {
    const html = render(createElement(SegmentChip, { seg }))
    expect(html.startsWith('<span')).toBe(true)
    expect(html).not.toContain('<button')
  })

  it('antippbar: Knopf mit aria-pressed', () => {
    expect(render(createElement(SegmentChip, { seg, onClick: noop, selected: true }))).toContain(
      'aria-pressed="true"',
    )
    expect(render(createElement(SegmentChip, { seg, onClick: noop }))).toContain(
      'aria-pressed="false"',
    )
  })

  it('Bewertung auch als Zeichen und Wort, nicht nur als Ringfarbe', () => {
    const right = render(createElement(SegmentChip, { seg, verdict: 'right' }))
    expect(right).toContain('✓')
    expect(right).toContain('– richtig')
    const wrong = render(createElement(SegmentChip, { seg, verdict: 'wrong' }))
    expect(wrong).toContain('✗')
    expect(wrong).toContain('– falsch oder fehlt')
    expect(render(createElement(SegmentChip, { seg, verdict: 'warn' }))).toContain('~')
  })

  it('der Funkspruch-Text ist als Englisch ausgezeichnet', () => {
    expect(render(createElement(SegmentChip, { seg }))).toContain(
      '<span lang="en">cleared to land</span>',
    )
  })
})

describe('Funkgeräte ohne Zeigen mit der Maus', () => {
  const jtac: ResolvedTransmission = {
    speaker: 'Axeman',
    you: false,
    channel: 'radio',
    radio: 'fm',
    segments: [{ text: 'type two control', role: 'info' }],
  }

  it('Kürzel mit ausgeschriebener Bedeutung für Screenreader und als sichtbare Legende', () => {
    const line = render(createElement(TransmissionLine, { t: jtac }))
    expect(line).toContain('gesendet auf VHF-FM')
    expect(line).toContain('class="sr-only"')
    const legend = render(createElement(RadioLegend, { transmissions: [jtac] }))
    expect(legend).toContain('FM</span> = gesendet auf VHF-FM')
    expect(
      render(createElement(RadioLegend, { transmissions: [{ ...jtac, radio: undefined }] })),
    ).toBe('')
  })
})

describe('Eingabefelder mit Namen', () => {
  it('Funkspruch: „Dein Funkspruch“, als Englisch ausgezeichnet', () => {
    const html = render(createElement(CallInput, { expectSilence: false, onDone: noop }))
    expect(html).toContain('aria-label="Dein Funkspruch"')
    expect(html).toContain('lang="en"')
  })

  it('Freitext: „Deine Antwort“, mit der Aufgabe verknüpft', () => {
    const html = render(
      createElement(DrillView, {
        drill: {
          kind: 'input',
          id: 'test-input',
          prompt: 'Lies die Frequenz.',
          accept: ['two five one decimal zero'],
        },
        onAnswered: noop,
      }),
    )
    expect(html).toContain('aria-label="Deine Antwort"')
    expect(html).toMatch(/aria-describedby="[^"]+"/)
  })
})

describe('Kneeboard', () => {
  it('ist simuliertes Material: englisch ausgezeichnet', () => {
    const html = render(
      createElement(Kneeboard, {
        kb: {
          title: 'COMM CARD',
          stations: [{ name: 'Tower', channel: '3', freq: '251.0' }],
          rows: [],
          airfieldRows: [],
        },
      }),
    )
    expect(html).toMatch(/^<div lang="en"/)
  })
})
