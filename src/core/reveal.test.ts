/**
 * Schwierigkeit der Funkübungen: Auf „Mittel“ erscheint der Text im Takt der Stimme (`visibleWords`, Zeitmarken aus
 * `speechLayout`), Funkspruch-Zitate in Aufgaben werden verdeckt (`maskQuotedCalls`), im Szenario ist der Text mit der
 * Antwort frei (`unlock` im Funk-Log).
 */
import { describe, expect, it } from 'vitest'
import { firstWords, visibleWords, type VoiceMarks } from './audio/reveal'
import { speechLayout } from './audio/speech-text'
import { maskQuotedCalls, QUOTE_MASK } from './audio/quoted'
import { scenarioLog } from '../ui/scenarioLog'
import type { ResolvedScenario, ResolvedTransmission } from './drills/types'

const segs = (...texts: string[]) => texts.map((text) => ({ text, role: 'info' as const }))

describe('Text im Takt der Stimme („Mittel“)', () => {
  const t = segs('Viper one one', 'runway two five', 'cleared for takeoff')
  const marks: VoiceMarks = {
    voice: [0.5, 3.5],
    segments: [
      [0.5, 1.5],
      [1.5, 2.5],
      [2.5, 3.5],
    ],
  }

  it('vor der Stimme nichts, danach alles', () => {
    expect(visibleWords(t, marks, 0.2)).toEqual([0, 0, 0])
    expect(visibleWords(t, marks, 3.6)).toEqual([3, 3, 3])
  })

  it('Wort für Wort innerhalb eines Segments', () => {
    expect(visibleWords(t, marks, 0.5)).toEqual([1, 0, 0])
    expect(visibleWords(t, marks, 1.2)).toEqual([2, 0, 0])
    expect(visibleWords(t, marks, 1.3)).toEqual([3, 0, 0])
    expect(visibleWords(t, marks, 2.0)).toEqual([3, 2, 0])
    expect(firstWords('runway two five', 2)).toBe('runway two')
  })

  it('ohne Zeitfenster je Segment gleichmäßig über die Stimme verteilt', () => {
    const plain: VoiceMarks = { voice: [0, 3], segments: [] }
    expect(visibleWords(t, plain, 0)).toEqual([1, 0, 0])
    expect(visibleWords(t, plain, 1.37)).toEqual([3, 2, 0])
    expect(visibleWords(t, plain, 3)).toEqual([3, 3, 3])
  })

  it('ein Segment ohne eigenes Fenster erscheint mit dem davor', () => {
    const gap: VoiceMarks = { voice: [0, 2], segments: [[0, 1], null, [1, 2]] }
    expect(visibleWords(t, gap, 0.5)).toEqual([2, 0, 0])
    expect(visibleWords(t, gap, 1)).toEqual([3, 3, 1])
  })
})

describe('Wo die Segmente in der Wiedergabe stecken (speechLayout)', () => {
  it('Zeichen im Text des Teils, Pausen trennen Teile, Rauschen ist ein eigener Teil', () => {
    const { parts, spans } = speechLayout({
      segments: [
        { text: 'Darkstar', role: 'addressee' },
        { text: 'Colt three one', role: 'callsign' },
        { text: 'angels two five' },
        { text: '[Rauschen]' },
        { text: 'correction' },
        { text: 'angels two seven' },
      ],
    })
    expect(parts.map((p) => p.kind)).toEqual([
      'speech',
      'pause',
      'speech',
      'static',
      'speech',
      'pause',
      'speech',
    ])
    const text = (i: number) => {
      const s = spans[i]!
      const p = parts[s.part]
      return p.kind === 'speech' ? p.text.slice(s.from, s.to) : p.kind
    }
    expect([0, 1, 2, 3, 4, 5].map(text)).toEqual([
      'Darkstar',
      'Colt three one',
      'angels two five',
      'static',
      'correction',
      'angels two seven',
    ])
  })

  it('nichts zu sprechen: kein Platz', () => {
    expect(
      speechLayout({ segments: [{ text: 'Viper one one' }, { text: '' }] }).spans[1],
    ).toBeNull()
  })
})

describe('Funkspruch-Zitate in Aufgaben verdecken', () => {
  it('verdeckt nur, was sich anhören lässt', () => {
    const prompt =
      'Batumi Tower: „Colt three one, contact departure two five four point zero.“ – Was heißt „contact“?'
    expect(maskQuotedCalls(prompt)).toBe(`Batumi Tower: „${QUOTE_MASK}“ – Was heißt „contact“?`)
    expect(maskQuotedCalls('Was heißt „roger“?')).toBe('Was heißt „roger“?')
  })

  it('findet das Zitat auch mit Hervorhebung darin', () => {
    expect(maskQuotedCalls('Dein Lead ruft „**Colt**, check.“ Was antwortest du?')).toBe(
      `Dein Lead ruft „${QUOTE_MASK}“ Was antwortest du?`,
    )
  })
})

describe('Szenario: Text frei mit der Antwort', () => {
  const tx = (speaker: string, you: boolean, text: string): ResolvedTransmission => ({
    speaker,
    you,
    channel: 'radio',
    segments: segs(text),
  })
  const scenario: ResolvedScenario = {
    id: 's',
    title: 'Test',
    summary: '',
    self: { name: 'Viper', flight: 1, position: 1 },
    stations: [],
    steps: [0, 1].map(() => ({
      stage: 'Rollen',
      hear: [tx('Batumi Ground', false, 'Viper one one, taxi to runway one three')],
      you: {
        mode: 'type' as const,
        transmission: tx('Viper 1-1', true, 'taxi to runway one three'),
        tiles: [],
        options: [],
        correct: 0,
      },
      silence: false,
      reply: [tx('Batumi Ground', false, 'readback correct')],
    })),
  }

  it('was in Schritt i zu hören ist, mit Schritt i – die Antwort auf deinen Funkspruch mit dem nächsten', () => {
    const log = scenarioLog(scenario, {
      step: 1,
      tuned: true,
      answered: false,
      blind: false,
      calls: {},
      results: { 0: 1 },
    })
    expect(log.map((e) => [e.key, e.unlock])).toEqual([
      ['0h0', 0],
      ['0m', undefined],
      ['0r0', 1],
      ['1h0', 1],
    ])
  })

  it('ein Schritt nur zum Hören (ATIS) gibt den Text erst mit der nächsten Antwort frei, am Ende nie', () => {
    const atis = {
      ...scenario.steps[0],
      you: undefined,
      reply: [],
      hear: [tx('Batumi ATIS', false, 'Batumi information Bravo')],
    }
    const withAtis: ResolvedScenario = {
      ...scenario,
      steps: [atis, ...scenario.steps, { ...atis, hear: [tx('Batumi Ground', false, 'good day')] }],
    }
    const log = scenarioLog(withAtis, {
      step: 3,
      tuned: true,
      answered: true,
      blind: false,
      calls: {},
      results: { 1: 1, 2: 1 },
    })
    expect(log.filter((e) => !e.t.you).map((e) => [e.key, e.unlock])).toEqual([
      ['0h0', 1],
      ['1h0', 1],
      ['1r0', 2],
      ['2h0', 2],
      ['2r0', 4],
      ['3h0', 4],
    ])
  })
})
