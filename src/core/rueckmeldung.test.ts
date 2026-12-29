/**
 * Rückmeldung der Bewertung: Der Fehler landet beim Teil, der wirklich falsch ist; Meldungen zitieren das Gesagte so, wie
 * es eingegeben wurde; ein fehlendes Schlüsselwort wird genannt; die häufigsten Fälle haben eine kurze Begründung, und
 * zusätzlich Gesagtes ist eingeordnet (unnötig, falsch oder optional). Dazu die Tippfehler-Toleranz für Zahlwörter in
 * Eingabe-Übungen und die optionale Absicht im Queranflug.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { resolveDrill, resolveExchange, resolveScenario } from './drills/resolve'
import type { ResolvedSegment } from './drills/types'
import { matchAny, matchTyped } from './phraseology/normalize'
import { createRng } from './random/rng'
import { randomSelf } from './random/vars'
import { matchSpoken, scoreCall, type CallScore, type ScoreSegment } from './scoring/score'
import { knownNames } from './speech/hints'
import { callsignPool, mutations, speakableCalls, type SpeakableCall } from './speech/variants'

const index = contentResult.index!
const names = knownNames(index)
const seg = (text: string, role = 'info', extra: Partial<ScoreSegment> = {}): ScoreSegment => ({
  text,
  role,
  ...extra,
})
/** Getippt in der App: Zahlen in Worten gelten nur in Worten. */
const typed = (input: string, segs: readonly ScoreSegment[]) =>
  scoreCall(input, segs, undefined, { source: 'typed', numbersInWords: true })
const spoken = (input: string, segs: readonly ScoreSegment[]) =>
  scoreCall(input, segs, undefined, { source: 'spoken', names })
const said = (r: CallScore) => r.issues.join(' ')
const statuses = (r: CallScore) => r.slots.map((s) => s.status)

// ---------------------------------------------------------------------------
// Zuordnung über den ganzen Funkspruch
// ---------------------------------------------------------------------------

describe('Der Fehler landet beim Teil, der falsch ist', () => {
  const taxi = [
    seg('runway two seven', 'value'),
    seg('via Bravo', 'instruction'),
    seg('hold short of runway two seven', 'instruction', { critical: true }),
    seg('Rage six one', 'callsign', { critical: true }),
  ]

  it('eine falsche erste Bahn macht nicht den richtig zurückgelesenen Hold-short-Teil falsch', () => {
    const r = typed('runway two six, via Bravo, hold short of runway two seven, Rage six one', taxi)
    expect(statuses(r)).toEqual(['wrong', 'ok', 'ok', 'ok'])
    expect(said(r)).toContain('Falscher Wert: „runway two six“ statt „runway two seven“')
    expect(said(r)).not.toContain('hold short')
    expect(said(r)).not.toContain('anderen Stelle')
    // ohne „via Bravo“ und gesprochen ebenso
    const short = typed('runway two six, hold short of runway two seven, Rage six one', taxi)
    expect(short.slots[0].status).toBe('wrong')
    expect(short.slots[2].status).toBe('ok')
    const voice = spoken(
      'runway two six via Bravo hold short of runway two seven Rage six one',
      taxi,
    )
    expect(statuses(voice)).toEqual(['wrong', 'ok', 'ok', 'ok'])
  })

  it('fehlt die erste Bahn, fehlt sie – der Hold-short-Teil bleibt richtig', () => {
    const r = typed('via Bravo, hold short of runway two seven, Rage six one', taxi)
    expect(statuses(r)).toEqual(['missing', 'ok', 'ok', 'ok'])
    // steht sie am Ende, steht sie woanders
    const late = typed(
      'via Bravo, hold short of runway two seven, Rage six one, runway two seven',
      taxi,
    )
    expect(statuses(late)).toEqual(['misplaced', 'ok', 'ok', 'ok'])
  })

  it('ein fehlender Wert nimmt einem späteren Teil nicht seine Zahl: „Ghost one one“ ist kein falscher Squawk', () => {
    const squawk = [
      seg('squawk six two seven two', 'value', { critical: true, alt: ['six two seven two'] }),
      seg('Ghost one one', 'callsign', { critical: true }),
    ]
    const r = typed('Ghost one one', squawk)
    expect(statuses(r)).toEqual(['missing', 'ok'])
    expect(said(r)).toContain('Pflichtteil fehlt: „squawk six two seven two“')
  })

  it('gesprochen mit führender Null: die falsche Zahl nimmt der nächsten nicht ihre Ziffer', () => {
    const check = [
      seg('angels two two', 'value'),
      seg('two GBU-38', 'info'),
      seg('Tusk seven one', 'callsign'),
    ]
    const angels = spoken('angels zero two two GBU-38 Tusk seven one', check)
    expect(statuses(angels)).toEqual(['wrong', 'ok', 'ok'])
    const flight = [
      seg('Fury niner one', 'callsign'),
      seg('flight of two', 'info'),
      seg('seven thousand five hundred', 'value'),
    ]
    const alt = spoken('Fury niner one flight of two zero thousand five hundred', flight)
    expect(statuses(alt)).toEqual(['ok', 'ok', 'wrong'])
    expect(said(alt)).not.toContain('flight of')
  })

  it('in den Szenarien: eine andere Bahn im ersten Teil, der Hold-short-Teil (Pflicht) bleibt richtig', () => {
    let checked = 0
    for (const id of ['beispiel-abflug', 'g2-s1-von-a-nach-b', 'gm-s1-dca', 'm3-s1-kaltstart']) {
      const sc = index.scenarios.get(id)!
      const rng = createRng(`rueckmeldung-${id}`)
      const r = resolveScenario(sc, {
        rng: rng.fork('resolve'),
        content: index,
        self: randomSelf(rng.fork('self'), index),
        phraseology: 'map',
      })
      for (const st of r.steps) {
        const segs = st.you?.transmission.segments
        const hold = segs?.findIndex((s) => /^hold short of runway/.test(s.text)) ?? -1
        const first = segs?.findIndex((s, k) => k !== hold && /^runway /.test(s.text)) ?? -1
        if (!segs || hold < 0 || first < 0) continue
        const words = segs[first].text.split(' ')
        const last =
          words.length -
          1 -
          [...words]
            .reverse()
            .findIndex((w) => /^(zero|one|two|three|four|five|six|seven|eight|niner)$/.test(w))
        words[last] = words[last] === 'one' ? 'two' : 'one'
        const text = segs.map((s, k) => (k === first ? words.join(' ') : s.text)).join(', ')
        const res = typed(text, segs)
        expect(res.slots[hold].status, `${id}: ${text} → ${said(res)}`).toBe('ok')
        expect(res.slots[first].status, `${id}: ${text}`).toBe('wrong')
        checked++
      }
    }
    expect(checked).toBeGreaterThanOrEqual(3)
  })

  it('Eigenschaft: Ist genau ein Teil falsch (Ziffer, Rufzeichen, Seite), bleiben alle anderen Teile, wie sie waren', () => {
    const calls: SpeakableCall[] = speakableCalls(index, createRng('rueckmeldung-teile'))
    const pool = callsignPool(index)
    const failed: string[] = []
    let tried = 0
    for (const kind of ['digit', 'callsign', 'side'] as const) {
      for (const c of calls) {
        // Eigener Wurf je Funkspruch: Neue oder geänderte Inhalte verschieben nicht die Änderungen der übrigen
        const m = mutations(
          c.segments,
          kind,
          createRng(`rueckmeldung-${kind}-${c.source}`),
          pool,
        ).next().value
        if (!m) continue
        // Zehnerzahlwörter („twenty-three“) werden beim Ändern einer Ziffer zu Unsinn („twenty-zero“)
        if (/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-/i.test(m.change.to))
          continue
        // Wird der geänderte Teil wortgleich mit einem anderen („four, two, two“), ist nicht mehr eindeutig, welcher falsch ist
        if (
          c.segments.some(
            (s, k) => k !== m.change.segment && s.text.toLowerCase() === m.change.to.toLowerCase(),
          )
        )
          continue
        tried++
        for (const [mode, r] of [
          ['getippt', typed(m.text, c.segments)],
          ['gesprochen', spoken(m.text.replace(/,/g, ''), c.segments)],
        ] as const) {
          const other = r.slots.filter(
            (s) => s.index !== m.change.segment && s.status !== 'ok' && s.status !== 'skipped',
          )
          if (other.length)
            failed.push(
              `${kind} ${c.source} ${mode}: „${m.text}“ (Teil ${m.change.segment}) → ${statuses(r).join(',')} | ${said(r)}`,
            )
        }
      }
    }
    expect(failed.slice(0, 8), `${failed.length} von ${tried}`).toEqual([])
    expect(tried).toBeGreaterThan(300)
  }, 120_000)
})

// ---------------------------------------------------------------------------
// Zitat wie eingegeben
// ---------------------------------------------------------------------------

describe('Meldungen zitieren das Gesagte, wie es eingegeben wurde', () => {
  const taxiing = [
    seg('Senaki Traffic', 'addressee'),
    seg('Viper one one', 'callsign'),
    seg('taxiing to runway one three left', 'intent', { critical: true }),
    seg('Senaki', 'info'),
  ]

  it('getippte Wörter bleiben Wörter, getippte Ziffern bleiben Ziffern', () => {
    const words = typed(
      'Senaki Traffic, Viper one one, taxiing runway one three right, Senaki',
      taxiing,
    )
    expect(said(words)).toContain('Falscher Wert: „taxiing runway one three right“')
    expect(said(words)).not.toMatch(/\b13\b/)
    const digits = typed('Senaki Traffic, Viper one one, taxiing runway 13 right, Senaki', taxiing)
    expect(said(digits)).toContain('„taxiing runway 13 right“')
  })

  it('Zehnerzahlwort, Ziffern-Form und widersprüchlicher Wert im Wortlaut der Eingabe', () => {
    const checkIn = [
      seg('Darkstar', 'addressee'),
      seg('Viper five one', 'callsign'),
      seg('checking in', 'request'),
    ]
    expect(said(typed('Darkstar, Viper fifty-one, checking in', checkIn))).toContain(
      '„Viper fifty-one“',
    )
    expect(said(typed('Darkstar, Viper 5-1, checking in', checkIn))).toContain(
      'In Ziffern getippt: „Viper 5-1“',
    )
    const hdg = [seg('heading', 'instruction'), seg('zero niner zero', 'value')]
    expect(said(typed('heading zero niner zero, heading one eight zero', hdg))).toContain(
      'Widersprüchlicher Wert: „one eight zero“',
    )
  })

  it('zusammengelaufene Zahlen: jeder Teil behält seine Wörter', () => {
    const call = [seg('Viper one one', 'callsign'), seg('two five one point two five', 'value')]
    const r = typed('viper one one two five one point two', call)
    expect(r.slots[1].status).toBe('wrong')
    expect(said(r)).toContain('Falscher Wert: „two five one point two“')
  })

  it('gesprochen bleibt es beim Erkannten – die Anzeige schreibt dessen Zahlen in Worte', () => {
    const r = spoken('Senaki Traffic Viper 11 taxiing runway 13 right Senaki', taxiing)
    expect(said(r)).toContain('„taxiing runway 13 right“')
  })
})

// ---------------------------------------------------------------------------
// Fehlendes Schlüsselwort und Begründungen
// ---------------------------------------------------------------------------

describe('Fehlendes Schlüsselwort', () => {
  it('Readback ohne „altimeter“: genannt wird das fehlende Wort, nicht der richtige Wert als Fehler', () => {
    const startup = [
      seg('startup approved', 'instruction', { optional: true }),
      seg('altimeter two niner seven five', 'value', { critical: true }),
      seg('Dodge five one', 'callsign', { critical: true }),
    ]
    const r = typed('startup approved two nine seven five dodge five one', startup)
    expect(r.slots[1]).toMatchObject({ status: 'wrong', near: true })
    expect(said(r)).toContain(
      'Fast: „altimeter“ fehlt, der Rest stimmt – richtig ist „altimeter two niner seven five“',
    )
    expect(said(r)).toContain('welcher Wert gemeint ist')
    expect(said(r)).not.toContain('2975')
    expect(said(r)).not.toContain('Fast: „two nine seven five“')
  })

  it('Bahn ohne Seite bei Parallelbahnen: „left“ fehlt – mit Begründung', () => {
    const final = [
      seg('Andersen Traffic', 'addressee'),
      seg('Viper two one', 'callsign', { critical: true }),
      seg('final', 'position', { critical: true }),
      seg('runway zero six left', 'value', { critical: true }),
      seg('touch-and-go', 'intent'),
      seg('Andersen', 'info'),
    ]
    const r = typed(
      'Andersen Traffic, Viper two one, final, runway zero six, touch and go, Andersen',
      final,
    )
    expect(said(r)).toContain('Fast: „left“ fehlt, der Rest stimmt')
    expect(said(r)).toContain('Bei Parallelbahnen zählt die Bahn samt „left“')
  })
})

describe('Begründungen für fehlende Teile', () => {
  const final = [
    seg('Andersen Traffic', 'addressee'),
    seg('Viper two one', 'callsign', { critical: true }),
    seg('final', 'position', { critical: true }),
    seg('runway zero six left', 'value', { critical: true }),
    seg('touch-and-go', 'intent'),
    seg('Andersen', 'info'),
  ]
  const taxi = [
    seg('runway two seven', 'value'),
    seg('via Bravo', 'instruction'),
    seg('hold short of runway two seven', 'instruction', { critical: true }),
    seg('Rage six one', 'callsign', { critical: true }),
  ]

  it.each([
    [
      'Piste bei Parallelbahnen',
      'Andersen Traffic, Viper two one, final, touch and go, Andersen',
      final,
      'Pflichtteil fehlt: „runway zero six left“',
      'Bei Parallelbahnen',
    ],
    [
      'Platzname am Ende',
      'Andersen Traffic, Viper two one, final, runway zero six left, touch and go',
      final,
      'Es fehlt: „Andersen“',
      'mehrere Plätze eine Frequenz',
    ],
    [
      'Absicht',
      'Andersen Traffic, Viper two one, final, runway zero six left, Andersen',
      final,
      'Es fehlt: „touch-and-go“',
      'ob die Piste gleich wieder frei ist',
    ],
    [
      'Rufzeichen',
      'Andersen Traffic, final, runway zero six left, touch and go, Andersen',
      final,
      'Pflichtteil fehlt: „Viper two one“',
      'wer spricht',
    ],
    [
      'Halteanweisung',
      'runway two seven, via Bravo, Rage six one',
      taxi,
      'Pflichtteil fehlt: „hold short of runway two seven“',
      'immer vollständig zurück',
    ],
  ] as const)('%s', (_, input, segs, issue, why) => {
    const r = typed(input, segs)
    expect(said(r)).toContain(issue)
    expect(said(r)).toContain(why)
  })
})

describe('„Zusätzlich gesagt“ ist eingeordnet: unnötig, falsch oder optional', () => {
  const downwind = [
    seg('Batumi Traffic', 'addressee'),
    seg('Viper one one', 'callsign', { critical: true }),
    seg('left downwind', 'position', { critical: true }),
    seg('runway one three', 'value', { critical: true }),
    seg('touch-and-go', 'intent'),
    seg('Batumi', 'info'),
  ]
  const base = [
    seg('Batumi Traffic', 'addressee'),
    seg('Viper one one', 'callsign', { critical: true }),
    seg('left base', 'position', { critical: true }),
    seg('runway one three', 'value', { critical: true }),
    seg('Batumi', 'info'),
  ]
  const approach = [
    seg('Senaki Approach', 'addressee'),
    seg('Viper one one', 'callsign', { critical: true }),
    seg('request', 'request'),
  ]

  it.each([
    [
      '„for the option“ ohne Tower',
      'Batumi Traffic, Viper one one, left downwind, runway one three, touch-and-go, for the option, Batumi',
      downwind,
      'for the option',
      'wrong',
      'nur mit Tower',
    ],
    [
      '„any traffic please advise“',
      'Batumi Traffic, Viper one one, left downwind, runway one three, touch-and-go, any traffic please advise, Batumi',
      downwind,
      'any traffic please advise',
      'wrong',
      'blockiert die Frequenz',
    ],
    [
      '„active runway“',
      'Batumi Traffic, Viper one one, left downwind, active runway one three, touch-and-go, Batumi',
      downwind,
      'active',
      'wrong',
      'immer die Nummer',
    ],
    [
      '„number two“ ohne Tower',
      'Batumi Traffic, Viper one one, number two, left downwind, runway one three, touch-and-go, Batumi',
      downwind,
      'number two',
      'wrong',
      'nur ein Tower',
    ],
    [
      'Absicht, wo sie nicht Pflicht ist',
      'Batumi Traffic, Viper one one, left base, runway one three, full stop, Batumi',
      base,
      'full stop',
      'optional',
      'Pflicht ist sie in diesem Funkspruch nicht',
    ],
    [
      'Platzname am Ende beim Lotsen',
      'Senaki Approach, Viper one one, request, Senaki',
      approach,
      'Senaki',
      'needless',
      'nur in Selbstansagen ohne Tower',
    ],
    [
      'Rufzeichen doppelt',
      'Senaki Approach, Viper one one, request, Viper one one',
      approach,
      'Viper one one',
      'needless',
      'einmal',
    ],
    [
      'sonst: unnötig',
      'Senaki Approach, Viper one one, with you, request',
      approach,
      'with',
      'needless',
      'so kurz wie möglich',
    ],
  ] as const)('%s', (_, input, segs, extra, kind, why) => {
    const r = typed(input, segs)
    expect(r.extraNotes, said(r)).toContainEqual(expect.objectContaining({ said: extra, kind }))
    const label = { needless: 'unnötig', wrong: 'falsch', optional: 'optional' }[kind]
    expect(said(r)).toContain(`Zusätzlich gesagt: „${extra}“ – ${label}:`)
    expect(said(r)).toContain(why)
  })

  it('falsch Zusätzliches lässt den Funkspruch gelten, aber nicht nach Vorschrift', () => {
    const r = typed(
      'Batumi Traffic, Viper one one, left downwind, runway one three, touch-and-go, for the option, Batumi',
      downwind,
    )
    expect(r.correct).toBe(true)
    expect(r.weak).toBe(true)
    // optional oder unnötig bleibt sauber
    expect(
      typed('Batumi Traffic, Viper one one, left base, runway one three, full stop, Batumi', base)
        .weak,
    ).toBe(false)
  })

  it('eine Absicht, die der Lage widerspricht, ist falsch', () => {
    const r = typed(
      'Batumi Traffic, Viper one one, left downwind, runway one three, full stop, Batumi',
      downwind,
    )
    expect(r.extraNotes).toContainEqual(
      expect.objectContaining({ said: 'full stop', kind: 'wrong' }),
    )
    expect(said(r)).toContain('Die Lage verlangt „touch-and-go“')
  })

  it('„number two“ hängt sich nicht als Zahl an das Rufzeichen', () => {
    const r = typed(
      'Batumi Traffic, Viper one one, number two, left downwind, runway one three, touch-and-go, Batumi',
      downwind,
    )
    expect(r.slots[1].status).toBe('ok')
    expect(said(r)).not.toContain('ändert den Sinn')
  })
})

// ---------------------------------------------------------------------------
// Eingabe-Übungen: Tippfehler in Zahlwörtern
// ---------------------------------------------------------------------------

describe('Eingabe-Übungen: vertippte Zahlwörter', () => {
  const freq = ['three five one point two five']

  it('ein vertipptes Zahlwort gilt mit Hinweis, wenn genau die erwartete Zahl herauskommt', () => {
    expect(matchTyped('three fiev one point two five', freq)).toEqual([
      { got: 'fiev', want: 'five' },
    ])
    expect(matchTyped('thre five one point two five', freq)).toEqual([
      { got: 'thre', want: 'three' },
    ])
    expect(
      matchTyped('three five one point two fiev', ['three five one decimal two five', ...freq]),
    ).toEqual([{ got: 'fiev', want: 'five' }])
    expect(matchAny('fiev', ['five'])).toEqual([{ got: 'fiev', want: 'five' }])
  })

  it('ein falscher Wert wird dadurch nie richtig', () => {
    expect(matchTyped('three fiev one point two five', ['three six one point two five'])).toBeNull()
    expect(matchTyped('three sevn one point two five', freq)).toBeNull()
    // echte Wörter bleiben, was sie sind
    expect(matchTyped('line', ['nine'])).toBeNull()
    expect(matchTyped('fire', ['five'])).toBeNull()
  })

  it('gesprochen gilt das nicht – die Erkennung tippt nicht', () => {
    expect(matchSpoken('three fiev one point two five', freq)).toBeNull()
  })

  it('in der Frequenz-Übung der Lektion', () => {
    const drill = index.drills.get('m1-l3-input-frequency')!
    const TYPOS: Record<string, string> = {
      three: 'thre',
      five: 'fiev',
      seven: 'sevn',
      zero: 'zeor',
      four: 'foru',
      eight: 'eigth',
      niner: 'ninre',
    }
    let checked = 0
    for (let i = 0; i < 12; i++) {
      const rng = createRng(`fiev-${i}`)
      const d = resolveDrill(drill, {
        rng,
        content: index,
        self: randomSelf(rng.fork('self'), index),
      })
      if (d.kind !== 'input') throw new Error('keine Eingabe-Übung')
      const answer = d.accept[0]
      const words = answer.split(' ')
      const at = words.findIndex((w) => TYPOS[w])
      if (at < 0) continue
      const typo = TYPOS[words[at]]
      const input = words.map((w, k) => (k === at ? typo : w)).join(' ')
      expect(matchTyped(input, d.accept), input).toContainEqual({ got: typo, want: words[at] })
      // dasselbe Wort als Tippfehler einer anderen Ziffer bleibt falsch
      const other = words[at] === 'five' ? 'sevn' : 'fiev'
      expect(
        matchTyped(words.map((w, k) => (k === at ? other : w)).join(' '), d.accept),
        other,
      ).toBeNull()
      checked++
    }
    expect(checked).toBeGreaterThan(5)
  })
})

// ---------------------------------------------------------------------------
// Queranflug: Absicht optional
// ---------------------------------------------------------------------------

describe('Queranflug: „full stop“ oder „touch-and-go“ darf dabei sein', () => {
  it('mit und ohne Absicht richtig, ohne „zusätzlich gesagt“', () => {
    const x = index.exchanges.get('g1-traffic-base')!
    const rng = createRng('queranflug')
    const r = resolveExchange(x, { rng, content: index, self: randomSelf(rng.fork('self'), index) })
    const segs: ResolvedSegment[] = r.transmissions.find((t) => t.you)!.segments
    const intent = segs.findIndex((s) => s.role === 'intent')
    expect(segs[intent]).toMatchObject({ text: 'full stop', optional: true })
    for (const said of ['full stop', 'touch-and-go', 'touch and go', null]) {
      const text = segs.flatMap((s, k) => (k !== intent ? [s.text] : said ? [said] : [])).join(', ')
      const res = scoreCall(text, segs, undefined, { source: 'typed', numbersInWords: true })
      expect(res.correct, `${text} → ${res.issues.join(' | ')}`).toBe(true)
      expect(res.extras, text).toEqual([])
    }
  })
})
