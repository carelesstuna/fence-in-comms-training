/**
 * Tests für die Bewertung getippter Funksprüche – Grenzfälle der Bewertung und ein Round-Trip über alle Inhalte.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { createRng } from './random/rng'
import { resolveDrill, resolveExchange, resolveScenario } from './drills/resolve'
import type { ResolvedSegment } from './drills/types'
import type { VarSpec } from './content/schema'
import { matchesAny, sameCall } from './phraseology/normalize'
import { scoreCall, type ScoreSegment } from './scoring/score'
import { checkTune, parseTuneInput } from './scoring/tune'

const seg = (text: string, role = 'info', extra: Partial<ScoreSegment> = {}): ScoreSegment => ({
  text,
  role,
  ...extra,
})
const ok = (input: string, segs: ScoreSegment[]) => scoreCall(input, segs).correct

describe('Zahlen so, wie man sie tippt oder spricht', () => {
  const state = [
    seg('two', 'callsign', { critical: true }),
    seg('seven point two', 'value', { critical: true }),
  ]

  it('zusammengelaufene Zahlen werden anhand der erwarteten Werte getrennt', () => {
    expect(ok('Two seven point two', state)).toBe(true)
    expect(ok('Two 7.2', state)).toBe(true)
    expect(ok('2 7.2', state)).toBe(true)
    // falscher Wert bleibt falsch – und wird als falscher Wert gemeldet, nicht als „fehlt“
    const wrong = scoreCall('Two 7.5', state)
    expect(wrong.correct).toBe(false)
    expect(wrong.slots[1]).toMatchObject({ status: 'wrong', heard: '7.5' })
  })

  it('Rufzeichen und Frequenz ohne Komma', () => {
    const call = [seg('Viper one one', 'callsign'), seg('two five one point two five', 'value')]
    expect(ok('viper one one two five one point two five', call)).toBe(true)
    expect(ok('Viper 11 251.25', call)).toBe(true)
    expect(ok('Viper 1-1 251.25', call)).toBe(true)
  })

  it('Schrägstrich trennt Peilung und Entfernung', () => {
    const bull = [
      seg('group', 'brevity'),
      seg('bullseye', 'brevity'),
      seg('zero niner zero', 'value'),
      seg('two five', 'value'),
    ]
    expect(ok('group bullseye 090/25', bull)).toBe(true)
    // Wind in Kneeboard-Schreibweise: „320/11“ = „320 at 11“
    expect(ok('wind 320/11', [seg('wind three two zero at one one', 'value')])).toBe(true)
    expect(
      ok('wind three two zero at one one', [seg('wind three two zero at one one', 'value')]),
    ).toBe(true)
  })

  it('Tausender und Dezimalkomma', () => {
    const alt = [seg('two five thousand', 'value')]
    for (const s of ['25000', '25,000', '25 thousand', 'two five thousand'])
      expect(ok(s, alt), s).toBe(true)
    expect(ok('19,500', [seg('one niner thousand five hundred', 'value')])).toBe(true)
    expect(
      ok('Viper 1-1, 251,25', [
        seg('Viper one one', 'callsign'),
        seg('two five one point two five', 'value'),
      ]),
    ).toBe(true)
    expect(ok('state 5,8', [seg('state', 'brevity'), seg('five point eight', 'value')])).toBe(true)
  })

  it('Flight Level in Kurzschrift', () => {
    const fl = [seg('climb', 'instruction'), seg('flight level two two zero', 'value')]
    expect(ok('climb FL220', fl)).toBe(true)
    expect(ok('climb FL 220', fl)).toBe(true)
  })

  it('keine Fantasiezahlen: „9 point 9 point 9“ ist nicht 251.25', () => {
    expect(
      ok('9 point 9 point 9', [seg('two five one point two five', 'value', { tolerance: 0.5 })]),
    ).toBe(false)
  })

  it('„for“ zwischen Ziffern ist ein vertipptes „four“', () => {
    expect(
      ok('heading three for zero', [
        seg('heading', 'instruction'),
        seg('three four zero', 'value'),
      ]),
    ).toBe(true)
  })
})

describe('Wörter: Tippfehler, Brevity, Rückmeldung', () => {
  it('Tippfehler zählen, werden aber benannt', () => {
    const r = scoreCall('Victor India Pappa Echo Romeo', [
      seg('Victor India Papa Echo Romeo', 'info'),
    ])
    expect(r.correct).toBe(true)
    expect(r.issues.join(' ')).toContain('Tippfehler: „pappa“ statt „papa“')
    expect(ok('angles three one', [seg('angels three one', 'value')])).toBe(true)
  })

  it('Brevity und Standardwörter verlangen die genaue Schreibung', () => {
    expect(ok('blocked', [seg('locked', 'brevity')])).toBe(false)
    expect(ok('skate', [seg('state', 'brevity')])).toBe(false)
    expect(ok('clear', [seg('clean', 'brevity')])).toBe(false)
    expect(ok('locked', [seg('locked', 'brevity')])).toBe(true)
  })

  it('fast richtig statt „fehlt“ plus „zusätzlich gesagt“', () => {
    const taxi = [
      seg('Viper one one', 'callsign'),
      seg('runway two seven', 'value'),
      seg('via Hotel Charlie', 'instruction', { critical: true }),
    ]
    const r = scoreCall('Viper 1-1, runway 27, Hotel Charlie', taxi)
    expect(r.slots[2]).toMatchObject({ status: 'wrong', near: true, heard: 'hotel charlie' })
    // Nur „via“ fehlt – die Meldung nennt das Wort, statt das Gesagte als falsch zu zitieren
    expect(r.issues.join(' ')).toContain('Fast: „via“ fehlt, der Rest stimmt')
    expect(r.issues.join(' ')).not.toContain('Zusätzlich gesagt')
    expect(r.score).toBeGreaterThan(0.8)
    expect(r.correct).toBe(false)
  })

  it('Reihenfolge: Pflicht nur für Adresse und Rufzeichen, sonst ein Hinweis', () => {
    const lineUp = [
      seg('Viper one one', 'callsign'),
      seg('line up and wait', 'instruction'),
      seg('runway zero seven', 'value'),
    ]
    const r = scoreCall('Viper 1-1, runway 07, line up and wait', lineUp)
    expect(r.correct).toBe(true)
    expect(r.issues.join(' ')).toContain('anderen Stelle als üblich')
    expect(r.score).toBeGreaterThan(0.9)
  })

  it('widersprüchliche Zusätze sind ein Fehler, harmlose nicht', () => {
    const hdg = [seg('heading', 'instruction'), seg('zero niner zero', 'value')]
    expect(ok('heading 090, heading 180', hdg)).toBe(false)
    expect(ok('heading 090 Viper', hdg)).toBe(true) // ein Wort zu viel ist nur ein Hinweis
  })

  it('„oh“ statt „zero“ geht durch, aber mit Hinweis', () => {
    const r = scoreCall('three three five point oh', [seg('three three five point zero', 'value')])
    expect(r.correct).toBe(true)
    expect(r.issues.join(' ')).toContain('„oh“ statt „zero“')
  })

  it('erlaubte Teile: weglassen gilt, falsch sagen nicht – ein Zusatz bleibt ein Zusatz', () => {
    const taxi = [
      seg('Batumi Ground', 'addressee'),
      seg('Chevy five one', 'callsign'),
      seg('flight of four', 'info', { optional: true }),
      seg('request taxi', 'request'),
    ]
    expect(ok('Batumi Ground, Chevy five one, request taxi', taxi)).toBe(true)
    expect(ok('Batumi Ground, Chevy five one, flight of two, request taxi', taxi)).toBe(false)
    // nichts mit dem Teil gemein, oder nur ein Stück davon ohne Widerspruch: Zusatz, kein Fehler
    for (const [extra, hint] of [
      ['with you', 'with'],
      ['flight', 'flight'],
    ]) {
      const r = scoreCall(`Batumi Ground, Chevy five one, ${extra}, request taxi`, taxi)
      expect(r.correct, extra).toBe(true)
      expect(r.issues.join(' '), extra).toContain(`Zusätzlich gesagt: „${hint}“`)
    }
    const pos = [
      seg('Seosan Traffic', 'addressee'),
      seg('Colt four one', 'callsign'),
      seg('at taxiway Delta', 'position', { optional: true }),
      seg('taxiing to runway zero three left', 'intent'),
      seg('Seosan', 'info'),
    ]
    expect(
      ok('Seosan Traffic, Colt four one, taxiing to runway zero three left, Seosan', pos),
    ).toBe(true)
    // an der Stelle des Orts ein anderer Ort: falsch
    for (const wrong of [
      'at taxiway Bravo',
      'at the ramp',
      'on the ramp',
      'on the apron',
      'at the apron',
      'at parking',
    ]) {
      const r = scoreCall(
        `Seosan Traffic, Colt four one, ${wrong}, taxiing to runway zero three left, Seosan`,
        pos,
      )
      expect(r.correct, wrong).toBe(false)
      expect(r.slots[2], wrong).toMatchObject({ status: 'wrong', heard: wrong.toLowerCase() })
      expect(r.issues.join(' '), wrong).toContain(
        `Falsch: „${wrong}“ – richtig ist „at taxiway Delta“`,
      )
      expect(r.issues.join(' '), wrong).not.toContain('Zusätzlich gesagt')
    }
    // ein falscher Ort an anderer Stelle auch
    expect(
      ok(
        'Seosan Traffic, Colt four one, taxiing to runway zero three left, at taxiway Bravo, Seosan',
        pos,
      ),
    ).toBe(false)
    // richtige Kurzformen bleiben richtig: anderes Ortswort, ohne „taxiway“
    for (const short of ['on taxiway Delta', 'at Delta', 'in taxiway Delta']) {
      expect(
        ok(
          `Seosan Traffic, Colt four one, ${short}, taxiing to runway zero three left, Seosan`,
          pos,
        ),
        short,
      ).toBe(true)
    }
    // ein Buchstabe statt des Buchstabierworts ist nur fast richtig, mit Hinweis
    const letter = scoreCall(
      'Seosan Traffic, Colt four one, at taxiway D, taxiing to runway zero three left, Seosan',
      pos,
    )
    expect(letter.correct).toBe(false)
    expect(letter.slots[2]).toMatchObject({ status: 'wrong', near: true })
    expect(letter.issues.join(' ')).toContain('im Funk buchstabierst du: „at taxiway Delta“')
    // gesprochen: verhörte kleine Wörter vor dem Ort und ein Buchstabe daneben
    const said = (t: string, segs: ScoreSegment[]) =>
      scoreCall(t, segs, undefined, { source: 'spoken' }).correct
    for (const heard of ['and taxiway delta', 'add taxiway delta', 'that taxiway delta']) {
      expect(
        said(`Seosan traffic Colt four one ${heard} taxiing to runway zero three left Seosan`, pos),
        heard,
      ).toBe(true)
    }
    const ramp = [
      seg('Seosan Traffic', 'addressee'),
      seg('Colt four one', 'callsign'),
      seg('on the ramp', 'position', { optional: true }),
      seg('taxiing to runway zero three left', 'intent'),
      seg('Seosan', 'info'),
    ]
    expect(
      said(
        'Seosan traffic Colt four one on the ram taxiing to runway zero three left Seosan',
        ramp,
      ),
    ).toBe(true)
    expect(
      said(
        'Seosan traffic Colt four one at taxiway bravo taxiing to runway zero three left Seosan',
        ramp,
      ),
    ).toBe(false)
    // ein weggelassener Teil aus nur einer Zahl hält die Bahnnummer dahinter nicht für einen falschen Wert (m3-s3-ohne-atc)
    const inbound = [
      seg('Osan Traffic', 'addressee'),
      seg('Colt four one', 'callsign'),
      seg('ten miles north', 'position'),
      seg('two thousand five hundred', 'value', { optional: true }),
      seg('overhead runway zero six', 'intent'),
      seg('Osan', 'info'),
    ]
    expect(
      ok('Osan Traffic, Colt four one, ten miles north, overhead runway zero six, Osan', inbound),
    ).toBe(true)
    expect(
      scoreCall(
        'Osan Traffic Colt four one ten miles north overhead runway zero six Osan',
        inbound,
        undefined,
        { source: 'spoken' },
      ).correct,
    ).toBe(true)
    const wrongAlt = scoreCall(
      'Osan Traffic, Colt four one, ten miles north, three thousand, overhead runway zero six, Osan',
      inbound,
    )
    expect(wrongAlt.correct).toBe(false)
    expect(wrongAlt.issues.join(' ')).toContain(
      'Falscher Wert: „three thousand“ statt „two thousand five hundred“',
    )
  })
})

describe('Freitext und Funkgerät', () => {
  it('Nullen am Ende der Nachkommastellen zählen nicht', () => {
    expect(sameCall('41.50', '41.5')).toBe(true)
    expect(sameCall('305.50', '305.5')).toBe(true)
    expect(matchesAny('260.0', ['260'])).toBe(true)
    expect(sameCall('heading 090', 'heading 90')).toBe(false) // führende Null bleibt ein Unterschied
  })

  it('„point zero“ darf fehlen: Zahlen zählen nach dem Wert, wie im Funkspruch und am Funkgerät', () => {
    expect(matchesAny('three seven one point zero', ['three seven one point zero'])).toBe(true)
    expect(matchesAny('three seven one decimal zero', ['three seven one point zero'])).toBe(true)
    expect(matchesAny('three seven one', ['three seven one point zero'])).toBe(true)
    expect(matchesAny('371', ['371.0'])).toBe(true)
    expect(matchesAny('121.50', ['121.5'])).toBe(true)
    expect(matchesAny('5', ['5.0'])).toBe(true)
    expect(matchesAny('4.0', ['4'])).toBe(true)
    expect(matchesAny('243', ['243.0'])).toBe(true)
    expect(matchesAny('243.5', ['243.0'])).toBe(false)
  })

  it('Platzfrequenz ohne Tower: UHF und VHF gelten beide (Warbirds)', () => {
    const index = contentResult.index!
    const af = index.airfields.find((a) => a.atc.uhf !== undefined && a.atc.vhf !== undefined)!
    const sc = resolveScenario(index.scenarios.get('g1-s1-platzrunde')!, {
      rng: createRng('ctaf'),
      content: index,
      self: { name: 'Colt', flight: 4, position: 1 },
    })
    const tune = sc.steps.find((s) => s.tune)!.tune!
    expect(tune.alsoFreq).toBeDefined()
    expect(checkTune(tune.freq, tune).correct).toBe(true)
    expect(checkTune(tune.alsoFreq!, tune).correct).toBe(true)
    expect(checkTune('251.25', tune).correct).toBe(false)
    // Kneeboard zeigt beide Bänder
    expect(sc.kneeboard?.rows.find((r) => r.label.startsWith('CTAF'))?.value).toMatch(
      /UHF \/ .* VHF/,
    )
    expect(af).toBeDefined()
  })

  it('Kanäle ohne Leerzeichen, FM-Frequenzen, kaputte Eingaben', () => {
    expect(parseTuneInput('ch4')).toEqual({ channel: 4 })
    expect(parseTuneInput('Kanal4')).toEqual({ channel: 4 })
    expect(parseTuneInput('35')).toEqual({ freq: 35 })
    expect(parseTuneInput('29')).toEqual({ channel: 29 })
    expect(parseTuneInput('251.25.1')).toEqual({})
  })
})

// ---------------------------------------------------------------------------
// Round-Trip: Jede Musterlösung ist richtig – mit Kommas, mit Leerzeichen, in Ziffern
// ---------------------------------------------------------------------------

const index = contentResult.index!
const env = (seed: string) => ({
  rng: createRng(seed),
  content: index,
  self: { name: 'Dodge', flight: 2, position: 1 },
})
const DIGIT_WORDS: Record<string, string> = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  niner: '9',
  nine: '9',
}
/** „two five one point two five“ → „251.25“ – so, wie man es aufschreibt. */
function written(text: string): string {
  return text
    .replace(
      /\b(zero|one|two|three|four|five|six|seven|eight|niner|nine)\b/gi,
      (w) => DIGIT_WORDS[w.toLowerCase()],
    )
    .replace(/(\d) (?=\d)/g, '$1')
    .replace(/(\d) point (\d)/g, '$1.$2')
    .replace(/(\d) decimal (\d)/g, '$1.$2')
}

describe('Round-Trip über alle Inhalte', () => {
  const cases: { where: string; segments: ResolvedSegment[] }[] = []
  for (let i = 0; i < 8; i++) {
    for (const x of index.exchanges.values()) {
      const r = resolveExchange(x, env(`rt-${x.id}-${i}`))
      for (const t of r.transmissions)
        if (!t.skip && t.segments.length > 1) cases.push({ where: x.id, segments: t.segments })
    }
    for (const sc of index.scenarios.values()) {
      const r = resolveScenario(sc, env(`rt-${sc.id}-${i}`))
      for (const st of r.steps)
        if (st.you) cases.push({ where: sc.id, segments: st.you.transmission.segments })
    }
  }

  it.each([
    ['mit Kommas', (s: ResolvedSegment[]) => s.map((x) => x.text).join(', ')],
    [
      'mit Leerzeichen (wie ein Sprach-Transkript)',
      (s: ResolvedSegment[]) => s.map((x) => x.text).join(' '),
    ],
    ['in Ziffern geschrieben', (s: ResolvedSegment[]) => s.map((x) => written(x.text)).join(', ')],
  ])('%s', (_, join) => {
    const failed: string[] = []
    for (const c of cases) {
      const text = join(c.segments)
      const r = scoreCall(text, c.segments)
      if (!r.correct || r.score < 0.999)
        failed.push(`${c.where}: „${text}“ → ${r.issues.join(' | ')}`)
    }
    expect(failed.slice(0, 8), `${failed.length} von ${cases.length} Fällen`).toEqual([])
  })

  it('Gegenprobe: eine falsche Ziffer in einem Pflichtteil ist falsch – auch ohne Kommas', () => {
    const NEXT: Record<string, string> = {
      zero: 'one',
      one: 'two',
      two: 'three',
      three: 'four',
      four: 'five',
      five: 'six',
      six: 'seven',
      seven: 'eight',
      eight: 'niner',
      niner: 'zero',
      nine: 'zero',
    }
    const tolerated: string[] = []
    let tested = 0
    for (const c of cases) {
      const k = c.segments.findIndex(
        (s) =>
          s.critical &&
          !s.tolerance &&
          /\b(zero|one|two|three|four|five|six|seven|eight|niner|nine)\b/i.test(s.text),
      )
      if (k < 0) continue
      const bad = c.segments.map((s, x) =>
        x === k
          ? s.text.replace(
              /\b(zero|one|two|three|four|five|six|seven|eight|niner|nine)\b/i,
              (w) => NEXT[w.toLowerCase()],
            )
          : s.text,
      )
      // Varianten (alt), die den verfälschten Wert zufällig erlauben, zählen nicht
      if ((c.segments[k].alt ?? []).some((a) => sameCall(a, bad[k]))) continue
      tested++
      for (const join of [', ', ' ']) {
        const text = bad.join(join)
        if (scoreCall(text, c.segments).correct) tolerated.push(`${c.where}: „${text}“`)
      }
    }
    expect(tested).toBeGreaterThan(50)
    expect(
      tolerated.slice(0, 8),
      `${tolerated.length} verfälschte Funksprüche als richtig gewertet`,
    ).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// Selbstansage vor dem Rollen: der Ort hängt vom gewürfelten Standort ab
// ---------------------------------------------------------------------------

describe('Selbstansage vor dem Rollen: Ort je nach Standort', () => {
  const x = index.exchanges.get('m3-traffic-taxi')!
  const RAMP_FORMS = ['on the ramp', 'at the ramp', 'on the apron', 'at the apron', 'at parking']
  const resolve = (spot: VarSpec, seed = 'taxi') =>
    resolveExchange(x, env(seed), { extra: { spot } }).transmissions[0].segments
  const ramp = resolve({ oneOf: [{ text: 'auf dem Vorfeld', spoken: 'on the ramp', ramp: true }] })
  const delta = resolve({
    oneOf: [{ text: 'am Rollweg D', spoken: 'at taxiway Delta', ramp: false }],
  })
  /** Der Funkspruch mit einem anderen Ort (null = ohne Ort). */
  const say = (segs: ResolvedSegment[], position: string | null, join = ', ') =>
    segs
      .flatMap((s) => (s.role !== 'position' ? [s.text] : position === null ? [] : [position]))
      .join(join)
  const spoken = (input: string, segs: ResolvedSegment[]) =>
    scoreCall(input, segs, undefined, { source: 'spoken' })

  it('genau ein Ortsteil, „on the ramp“ bleibt die Musterlösung auf dem Vorfeld', () => {
    expect(ramp.filter((s) => s.role === 'position').map((s) => s.text)).toEqual(['on the ramp'])
    expect(delta.filter((s) => s.role === 'position').map((s) => s.text)).toEqual([
      'at taxiway Delta',
    ])
    expect(delta.find((s) => s.role === 'position')!.alt).toBeUndefined()
  })

  it('auf dem Vorfeld gelten on/at the ramp, on/at the apron und at parking – getippt und gesprochen', () => {
    for (const form of RAMP_FORMS) {
      expect(scoreCall(say(ramp, form), ramp).correct, form).toBe(true)
      expect(spoken(say(ramp, form, ' '), ramp).correct, form).toBe(true)
    }
    expect(scoreCall(say(ramp, null), ramp).correct).toBe(true)
    // ein Rollweg ist auf dem Vorfeld der falsche Ort
    expect(scoreCall(say(ramp, 'at taxiway Delta'), ramp).correct).toBe(false)
  })

  it('am Rollweg ist jede Vorfeld-Form falsch und ein anderer Buchstabe auch – weglassen bleibt erlaubt', () => {
    expect(scoreCall(say(delta, 'at taxiway Delta'), delta).correct).toBe(true)
    expect(scoreCall(say(delta, null), delta).correct).toBe(true)
    for (const form of [...RAMP_FORMS, 'at taxiway Bravo']) {
      const r = scoreCall(say(delta, form), delta)
      expect(r.correct, form).toBe(false)
      expect(
        r.slots.find((s) => delta[s.index].role === 'position'),
        form,
      ).toMatchObject({ status: 'wrong' })
      expect(spoken(say(delta, form, ' '), delta).correct, form).toBe(false)
    }
  })

  it('die Würfelwerte des Inhalts: Vorfeld-Formen nur auf dem Vorfeld', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const pos = resolveExchange(x, env(`spot-${i}`)).transmissions[0].segments.filter(
        (s) => s.role === 'position',
      )
      expect(pos).toHaveLength(1)
      const [p] = pos
      seen.add(p.text === 'on the ramp' ? 'ramp' : 'taxiway')
      if (p.text === 'on the ramp') expect(p.alt).toEqual(RAMP_FORMS.slice(1))
      else {
        // Buchstabierwort oder Ziffern in Worten (Rollwege mit Ziffern: „at taxiway one“)
        expect(p.text).toMatch(/^at taxiway ([A-Z][a-z]+|[a-z]+( [a-z]+)*)$/)
        expect(p.alt).toBeUndefined()
      }
    }
    expect([...seen].sort()).toEqual(['ramp', 'taxiway'])
  })

  it('Würfelwerte ohne `ramp` (Baukasten mit eigenen Rollwegen) nehmen die Rollweg-Fassung', () => {
    const d = resolveDrill(index.drills.get('m3-l7-build-taxi')!, env('build-taxi'))
    if (d.kind !== 'build') throw new Error('Baukasten erwartet')
    const pos = d.exchange.transmissions[d.transmission].segments.filter(
      (s) => s.role === 'position',
    )
    expect(pos).toHaveLength(1)
    expect(pos[0].text).toMatch(/^at taxiway /)
    expect(pos[0].alt).toBeUndefined()
  })
})
