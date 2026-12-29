/**
 * Klangvergleich für Brevity und Standardwörter beim Sprechen: Hörfehler der Erkennung gelten, ein anderes Funkwort nie,
 * Verneinungen und Zahlen nie nach Klang, getippt unverändert.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { scoreTransmission } from '../ui/scoring'
import type { ResolvedTransmission } from './drills/types'
import { normalizeTokens } from './phraseology/normalize'
import { createRng } from './random/rng'
import { scoreCall, type ScoreSegment } from './scoring/score'
import { termDistance, termKey, TermSounds } from './scoring/sound'
import { radioTerms } from './scoring/terms'
import { knownNames } from './speech/hints'
import {
  callsignPool,
  makeTermVariant,
  MUTATION_KINDS,
  mutations,
  speakableCalls,
  spokenText,
  termMutations,
} from './speech/variants'

const index = contentResult.index!
const names = knownNames(index)
const terms = radioTerms(index)

const seg = (text: string, role = 'info', extra: Partial<ScoreSegment> = {}): ScoreSegment => ({
  text,
  role,
  ...extra,
})
/** Gesprochen wie in der App: mit allen Namen und der geschlossenen Menge der Funkwörter. */
const spoken = (input: string, segs: readonly ScoreSegment[]) =>
  scoreCall(input, segs, undefined, { source: 'spoken', names, terms })
/** Gesprochen ohne die Funkwörter – so bewertete die App bisher. */
const spokenStrict = (input: string, segs: readonly ScoreSegment[]) =>
  scoreCall(input, segs, undefined, { source: 'spoken', names })

const call = (text: string, role = 'brevity', extra: Partial<ScoreSegment> = {}) => [
  seg('Darkstar', 'addressee'),
  seg('Viper one one', 'callsign'),
  seg(text, role, extra),
]

describe('Klangvergleich bei Brevity und Standardwörtern', () => {
  it('Hörfehler der Erkennung gelten gesprochen – mit Hinweis „Erkannt als“', () => {
    // echtes Transkript aus der Messreihe vom 21.11. (Kokoro-Messung ähnlich)
    const dope = [
      seg('Wizard', 'addressee'),
      seg('Sting eight one', 'callsign'),
      seg('bogey dope', 'brevity'),
    ]
    const r = spoken('Wizard, Sting81, Booby Dop.', dope)
    expect(r.correct).toBe(true)
    expect(r.issues.join(' ')).toContain(
      'Erkannt als „booby dop“ – gemeint ist „bogey dope“, zählt trotzdem.',
    )
    const cases: [string, string][] = [
      ['tally', 'Darkstar, Viper 1-1, talley.'],
      ['winchester', 'Darkstar, Viper 1-1, winchestor.'],
      ['magnum', 'Darkstar, Viper 1-1, magnam.'],
      ['bogey dope', 'Darkstar, Viper 1-1, bogie dop.'],
      ['readback correct', 'Darkstar, Viper 1-1, readback corect.'],
    ]
    for (const [want, heard] of cases)
      expect(spoken(heard, call(want)).correct, `${want}: ${heard}`).toBe(true)
  })

  it('ohne die Funkwörter bleibt es wie bisher: nur die genaue Schreibung', () => {
    const dope = [
      seg('Wizard', 'addressee'),
      seg('Sting eight one', 'callsign'),
      seg('bogey dope', 'brevity'),
    ]
    expect(spokenStrict('Wizard, Sting81, Booby Dop.', dope).correct).toBe(false)
    expect(spokenStrict('Darkstar, Viper 1-1, talley.', call('tally')).correct).toBe(false)
  })

  it('getippt unverändert: Brevity zählt nur genau', () => {
    const dope = [
      seg('Wizard', 'addressee'),
      seg('Sting eight one', 'callsign'),
      seg('bogey dope', 'brevity'),
    ]
    expect(
      scoreCall('Wizard, Sting eight one, booby dop', dope, undefined, { terms, names }).correct,
    ).toBe(false)
    expect(
      scoreCall('Darkstar, Viper one one, talley', call('tally'), undefined, {
        source: 'typed',
        numbersInWords: true,
        terms,
        names,
      }).correct,
    ).toBe(false)
  })

  it('ein anderes Funkwort zählt nie nach Klang', () => {
    const wrong: [string, string][] = [
      ['locked', 'blocked'],
      ['what state', 'what skate'],
      ['winchester', 'bingo'],
      ['picture clean', 'picture clear'],
      ['crank left', 'crank right'],
      ['spiked east', 'spiked west'],
      ['fence in', 'fence out'],
      ['push', 'pushing'],
      ['tally', 'no joy'],
      ['visual', 'blind'],
      ['hot', 'cold'],
      ['contact', 'tally'],
    ]
    for (const [want, said] of wrong)
      expect(
        spoken(`Darkstar, Viper 1-1, ${said}.`, call(want)).correct,
        `${said} für ${want}`,
      ).toBe(false)
  })

  it('ein Verhörer, der einem anderen Funkwort gleich nah liegt, gilt nicht', () => {
    // „hut“ liegt so nah an „hot“ wie an „hit“
    expect(spoken('Darkstar, Viper 1-1, hut.', call('hot')).correct).toBe(false)
    // „blocket“ liegt näher an „blocked“ als an „locked“
    expect(spoken('Darkstar, Viper 1-1, blocket.', call('locked')).correct).toBe(false)
  })

  it('Verneinungen und Zahlen nie nach Klang', () => {
    expect(spoken('Darkstar, Viper 1-1, negativ.', call('negative', 'proword')).correct).toBe(false)
    expect(spoken('Darkstar, Viper 1-1, unabel.', call('unable', 'proword')).correct).toBe(false)
    expect(spoken('Darkstar, Viper 1-1, negative.', call('affirm', 'proword')).correct).toBe(false)
    // mit einer Zahl darin zählt nur die genaue Schreibung
    expect(spoken('Darkstar, Viper 1-1, fox free.', call('fox three')).correct).toBe(false)
    expect(spoken('Darkstar, Viper 1-1, fox two.', call('fox three')).correct).toBe(false)
    expect(
      spoken('Darkstar, Viper 1-1, spiked two one five.', call('spiked two one zero')).correct,
    ).toBe(false)
  })

  it('Gegenprobe: kein Eintrag des Glossars gilt gesprochen als ein anderer', () => {
    const entries = terms.terms.map((e) =>
      (typeof e === 'string' ? [e] : [...e])
        .map((t) => normalizeTokens(t))
        .filter((w) => w.length && w.every((x) => /^[a-z]+$/.test(x))),
    )
    const sounds = new TermSounds([terms.terms], (w) => terms.words.has(w))
    const accepted: string[] = []
    entries.forEach((own, a) => {
      for (const want of own) {
        entries.forEach((other, b) => {
          if (a === b) return
          // gleich geschrieben in zwei Einträgen („contact“ als Brevity und als Standardwort) ist dasselbe Wort
          for (const said of other)
            if (said.join(' ') !== want.join(' ') && sounds.distance(want, said) !== null)
              accepted.push(`„${said.join(' ')}“ als „${want.join(' ')}“`)
        })
      }
    })
    expect(accepted.slice(0, 20), `${accepted.length} Verwechslungen`).toEqual([])
  })

  it('Klangschlüssel: Vokale und stimmhaft/stimmlos kosten einen halben Fehler', () => {
    expect(termKey('bogey dope')).toBe('bogedope')
    expect(termDistance(termKey('hot'), termKey('hut'))).toBe(0.5)
    expect(termDistance(termKey('dope'), termKey('tope'))).toBe(0.5)
    expect(termDistance(termKey('locked'), termKey('blocked'))).toBe(1)
    expect(termDistance(termKey('bogeydope'), termKey('boobydop'))).toBe(2)
  })
})

describe('Klangvergleich: Eigenschaften an den Inhalten', () => {
  const calls = Array.from({ length: 3 }, (_, k) =>
    speakableCalls(index, createRng(`brevity-klang-${k}`)),
  ).flat()
  const pool = callsignPool(index)

  it('Round-Trip: jede Musterlösung, gesprochen ohne Kommas, ist richtig', () => {
    const failed = calls
      .map((c) => ({ c, r: spoken(c.segments.map((s) => s.text).join(' '), c.segments) }))
      .filter(({ r }) => !r.correct)
      .map(({ c, r }) => `${c.source}: ${r.issues.join(' | ')}`)
    expect(failed.slice(0, 8), `${failed.length} von ${calls.length}`).toEqual([])
  }, 60_000)

  it('ein ähnlich klingendes anderes Funkwort wird abgelehnt – getippt und gesprochen', () => {
    const rng = createRng('brevity-klang-funkwort')
    const accepted: string[] = []
    let tried = 0
    for (const c of calls) {
      for (const m of termMutations(c.segments, terms.terms, rng, 3)) {
        tried++
        const asTyped = scoreCall(m.text, c.segments).correct
        const asSpoken = spoken(m.text.replace(/,/g, ''), c.segments).correct
        if (asTyped || asSpoken)
          accepted.push(`${c.source}: „${m.text}“ ${asTyped ? 'getippt' : 'gesprochen'} angenommen`)
      }
    }
    expect(accepted.slice(0, 8), `${accepted.length} von ${tried} angenommen`).toEqual([])
    expect(tried).toBeGreaterThan(100)
  }, 60_000)

  it('die übrigen falschen Fassungen bleiben mit dem Klangvergleich falsch', () => {
    const accepted: string[] = []
    for (const kind of MUTATION_KINDS) {
      const rng = createRng(`brevity-klang-${kind}`)
      for (const c of calls.filter((_, k) => k % 2 === 0)) {
        const m = mutations(c.segments, kind, rng, pool).next().value
        if (m && spoken(m.text.replace(/,/g, ''), c.segments).correct)
          accepted.push(`${c.source}: „${m.text}“ (${kind})`)
      }
    }
    expect(accepted.slice(0, 8), `${accepted.length} angenommen`).toEqual([])
  }, 60_000)

  it('Variante mit anderem Funkwort für die Prüfreihe: genau ein Brevity- oder Standardwort-Teil geändert', () => {
    const rng = createRng('brevity-klang-variante')
    let made = 0
    for (const c of calls) {
      const v = makeTermVariant(c.segments, terms.terms, rng)
      if (!v) continue
      made++
      expect(v.shouldAccept).toBe(false)
      expect(v.text).not.toBe(spokenText(c.segments))
      expect(['brevity', 'proword']).toContain(c.segments[v.change!.segment].role)
      expect(v.text).toBe(
        c.segments.map((s, i) => (i === v.change!.segment ? v.change!.to : s.text)).join(', '),
      )
    }
    expect(made).toBeGreaterThan(50)
    expect(
      makeTermVariant(
        [seg('Darkstar', 'addressee'), seg('Viper one one', 'callsign')],
        terms.terms,
        rng,
      ),
    ).toBeNull()
  })
})

describe('Klangvergleich in der App (scoreTransmission)', () => {
  const tx = (segments: ScoreSegment[]) => ({ segments }) as unknown as ResolvedTransmission
  const dope = tx([
    seg('Wizard', 'addressee'),
    seg('Sting eight one', 'callsign'),
    seg('bogey dope', 'brevity'),
  ])

  // Ohne `terms` gilt „Booby Dop“ nicht (Test „ohne die Funkwörter …“ oben) – die App gibt sie gesprochen also mit
  it('gesprochen mit den Funkwörtern der Inhalte, getippt weiter nur genau', () => {
    expect(
      scoreTransmission('Wizard, Sting81, Booby Dop.', dope, { source: 'spoken' }).correct,
    ).toBe(true)
    expect(
      scoreTransmission('Wizard, Sting eight one, booby dop', dope, { source: 'typed' }).correct,
    ).toBe(false)
  })
})
