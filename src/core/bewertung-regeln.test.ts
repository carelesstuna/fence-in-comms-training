/**
 * Regressionstests für die Bewertungsregeln: Zahlen in Whisper-Schreibweise,
 * Typenbezeichnungen, Verzögerungslaute, Zusätze, die den Sinn ändern, Kurzformen, Toleranzen, Schreibweise beim Tippen
 * und Tippfehler. Jeder Fall steht so da, wie ihn ein Nutzer getippt oder die Spracherkennung geschrieben hat.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { normalizeTokens } from './phraseology/normalize'
import { createRng, type Rng } from './random/rng'
import { randomSelf } from './random/vars'
import { resolveScenario } from './drills/resolve'
import { scoreCall, type ScoreSegment } from './scoring/score'
import { knownNames } from './speech/hints'
import { cleanTranscript } from './speech/transcript'
import { speakableCalls, type SpeakableCall } from './speech/variants'

const index = contentResult.index!
const names = knownNames(index)
const seg = (text: string, role = 'info', extra: Partial<ScoreSegment> = {}): ScoreSegment => ({
  text,
  role,
  ...extra,
})
const typed = (input: string, segs: readonly ScoreSegment[]) => scoreCall(input, segs)
/** Getippt in der App: Zahlen, die der Funkspruch in Worten hat, gelten nur in Worten. */
const inWords = (input: string, segs: readonly ScoreSegment[]) =>
  scoreCall(input, segs, undefined, { source: 'typed', numbersInWords: true })
const spoken = (input: string, segs: readonly ScoreSegment[]) =>
  scoreCall(input, segs, undefined, { source: 'spoken', names })
/** So, wie Whisper es schreibt: erst durch `cleanTranscript`, dann gesprochen bewertet. */
const whisper = (raw: string, segs: readonly ScoreSegment[]) =>
  spoken(cleanTranscript(raw).text, segs)
const said = (r: { issues: string[] }) => r.issues.join(' ')

/** Die Übertragung eines Szenario-Schritts, dessen Segmente zu `pick` passen (aufgelöst mit festem Seed). */
function scenarioCall(
  id: string,
  pick: (segs: readonly ScoreSegment[]) => boolean,
): ScoreSegment[] {
  const sc = index.scenarios.get(id)
  if (!sc) throw new Error(`Szenario ${id} fehlt`)
  const rng = createRng(`bewertung-${id}`)
  const r = resolveScenario(sc, {
    rng: rng.fork('resolve'),
    content: index,
    self: randomSelf(rng.fork('self'), index),
    phraseology: 'map',
  })
  const step = r.steps.find((st) => st.you && pick(st.you.transmission.segments))
  if (!step?.you) throw new Error(`kein passender Schritt in ${id}`)
  return step.you.transmission.segments
}

describe('Zahlen in Whisper-Schreibweise', () => {
  const declare = [
    seg('Wizard', 'addressee'),
    seg('Mako two one', 'callsign', { critical: true }),
    seg('declare', 'brevity'),
    seg('bullseye zero eight three, twenty-five', 'value'),
    seg('seventeen thousand', 'value'),
  ]

  it('Peilung, Entfernung und Höhe mit „thousand“: Der Faktor gehört nur zur letzten Zahl', () => {
    expect(cleanTranscript('Wizard, Mako 21, declare, bullseye 083, 25, 17,000.').text).toContain(
      '17',
    )
    const r = whisper('Wizard, Mako 21, declare, bullseye 083, 25, 17,000.', declare)
    expect(r.correct, said(r)).toBe(true)
    // ohne Pausen-Kommas ebenso
    expect(whisper('Wizard Mako 21 declare bullseye 083 25 17,000.', declare).correct).toBe(true)
  })

  it('eine falsche Höhe bleibt ein falscher Wert – nur dieser Teil ist falsch', () => {
    const r = whisper('Wizard, Mako 21, declare, bullseye 083, 25, 18,000.', declare)
    expect(r.correct).toBe(false)
    expect(said(r)).toContain('Falscher Wert: „18000“')
    expect(r.slots.slice(0, 4).every((s) => s.status === 'ok')).toBe(true)
    expect(r.slots[4]).toMatchObject({ status: 'wrong', heard: '18000' })
  })

  it('Rufzeichen und Höhe in Ziffern: „Viper 1 1, 25,000“', () => {
    const r = whisper('Viper 1 1, 25,000', [
      seg('Viper one one', 'callsign'),
      seg('two five thousand', 'value'),
    ])
    expect(r.correct, said(r)).toBe(true)
  })

  it('Rufzeichen und Frequenz: Ein falscher Rest ist ein falscher Wert, das Rufzeichen bleibt richtig', () => {
    const freq = [
      seg('Viper one one', 'callsign', { critical: true }),
      seg('two five one point two five', 'value', { critical: true }),
    ]
    expect(whisper('Viper 11, 251.25', freq).correct).toBe(true)
    const r = whisper('Viper 11, 251.2', freq)
    expect(r.correct).toBe(false)
    expect(r.slots[0].status).toBe('ok')
    expect(r.slots[1]).toMatchObject({ status: 'wrong', heard: '251.2' })
  })
})

describe('Typenbezeichnungen und Anzahl', () => {
  const awacs = (type: string) => [
    seg('Darkstar', 'addressee'),
    seg('Hawg one one', 'callsign'),
    seg(type, 'info'),
    seg('checking in', 'request'),
  ]

  it('„F-15E“ gesprochen, in Ziffern und in Worten getippt', () => {
    const call = [
      seg('Darkstar', 'addressee'),
      seg('Dodge four one', 'callsign'),
      seg('flight of four', 'info'),
      seg('F-15E', 'info', { optional: true }),
      seg('checking in', 'request'),
    ]
    expect(whisper('Darkstar, Dodge 41, flight of 4, F-15E, checking in.', call).correct).toBe(true)
    expect(
      typed('Darkstar, Dodge four one, flight of four, F-15E, checking in', call).correct,
    ).toBe(true)
    const words = typed('Darkstar, Dodge four one, flight of four, F fifteen E, checking in', call)
    expect(words.correct, said(words)).toBe(true)
    expect(said(words)).not.toContain('Falsch')
  })

  it('„A-10C“ wird nicht zur Bahn „10 center“, auch buchstabiert als „A-10 Charlie“', () => {
    expect(whisper('Darkstar, Hawg 11, 2 A-10C, checking in.', awacs('two A-10C')).correct).toBe(
      true,
    )
    expect(
      typed('Darkstar, Hawg one one, two A-10C, checking in', awacs('two A-10C')).correct,
    ).toBe(true)
    const spelled = typed(
      'Darkstar, Hawg one one, two A ten Charlie, checking in',
      awacs('two A-10C'),
    )
    expect(spelled.correct, said(spelled)).toBe(true)
    expect(said(spelled)).not.toContain('center')
  })

  it('Anzahl und Typ beim AWACS-Check-in sind eine harmlose Zusatzangabe, kein Widerspruch', () => {
    const hammer = [
      seg('Hammer', 'addressee'),
      seg('Rage eight', 'callsign'),
      seg('mission number two two zero one', 'info'),
      seg('checking in as fragged', 'request'),
    ]
    for (const raw of [
      'Hammer, Rage 8, two Hornets, mission number 2201, checking in as fragged.',
      'Hammer, Rage 8 two Hornets, mission number 2201, checking in as fragged.',
    ]) {
      const r = whisper(raw, hammer)
      expect(r.correct, `${raw} → ${said(r)}`).toBe(true)
      expect(said(r)).not.toContain('Widersprüchlicher Wert')
    }
    const typedIn = typed(
      'Hammer, Rage eight, two Hornets, mission number two two zero one, checking in as fragged',
      hammer,
    )
    expect(typedIn.correct, said(typedIn)).toBe(true)
  })

  it('„C one thirty“ ist eine C-130', () => {
    const r = spoken('Lockheed C one thirty', [seg('C-130', 'info')])
    expect(r.slots[0].status).toBe('ok')
    expect(spoken('C 1 30', [seg('C-130', 'info')]).correct).toBe(true)
  })
})

describe('Verzögerungslaute und Verhörer beim Sprechen', () => {
  it('„oh“ mit Pause ist ein Verzögerungslaut, keine Null', () => {
    const checkIn = [
      seg('Darkstar', 'addressee'),
      seg('Viper one one', 'callsign'),
      seg('checking in', 'request'),
    ]
    const a = whisper('Oh, Darkstar, Viper 11, checking in.', checkIn)
    expect(a.correct, said(a)).toBe(true)
    expect(said(a)).not.toContain('„oh“ statt „zero“')
    const flight = [
      seg('Darkstar', 'addressee'),
      seg('Viper one one', 'callsign'),
      seg('flight of two', 'info'),
      seg('angels two five', 'value'),
    ]
    const b = whisper('Darkstar, Viper 11, flight of 2, oh, angels 25.', flight)
    expect(b.correct, said(b)).toBe(true)
    expect(said(b)).not.toContain('„oh“ statt „zero“')
    // mitten in einer Zahl bleibt „oh“ die Null – mit Hinweis
    const c = spoken('heading two oh one', [seg('heading two zero one', 'value')])
    expect(c.correct).toBe(true)
    expect(said(c)).toContain('„oh“ statt „zero“')
  })

  it('„niner“ als „nine a“: „altimeter two nine a nine a two“', () => {
    const qnh = [seg('altimeter two niner niner two', 'value')]
    expect(spoken('altimeter two nine a nine a two', qnh).correct).toBe(true)
    expect(spoken('altimeter 2 9 a 9 a 2', qnh).correct).toBe(true)
  })

  it('eine Umschreibung gilt nur, wenn die erwartete Zahl genau herauskommt: „runway 90“ ist nicht „zero niner“', () => {
    const rwy = [seg('runway zero niner', 'value')]
    expect(spoken('runway 09', rwy).correct).toBe(true)
    expect(spoken('runway 90', rwy).correct).toBe(false)
  })
})

describe('Zusätze, die den Sinn ändern', () => {
  const taxi = [
    seg('runway two seven', 'value', { critical: true }),
    seg('via Alfa, Bravo', 'instruction', { critical: true }),
    seg('hold short of runway two seven', 'instruction', { critical: true }),
    seg('Viper one one', 'callsign', { critical: true }),
  ]

  it('der richtige Readback bleibt richtig', () => {
    expect(
      inWords(
        'runway two seven, via Alfa, Bravo, hold short of runway two seven, Viper one one',
        taxi,
      ).correct,
    ).toBe(true)
  })

  it('eine Verneinung vor einem Pflichtteil macht ihn „fast“', () => {
    const r = inWords(
      'runway two seven, via Alfa, Bravo, negative hold short of runway two seven, Viper one one',
      taxi,
    )
    expect(r.correct).toBe(false)
    expect(r.slots[2]).toMatchObject({ status: 'wrong', near: true })
    expect(said(r)).toContain('„negative“ ändert den Sinn')
    const unable = inWords(
      'unable runway two seven, via Alfa, Bravo, hold short of runway two seven, Viper one one',
      taxi,
    )
    expect(unable.correct).toBe(false)
    expect(unable.slots[0]).toMatchObject({ status: 'wrong', near: true })
  })

  it('ein zusätzlicher Rollweg macht die Route „fast“', () => {
    const r = inWords(
      'runway two seven, via Alfa, Bravo, Charlie, hold short of runway two seven, Viper one one',
      taxi,
    )
    expect(r.correct).toBe(false)
    expect(r.slots[1]).toMatchObject({ status: 'wrong', near: true })
  })

  it('eine zweite Frequenz ist ein Widerspruch – auch in anderer Stellenzahl', () => {
    const contact = [
      seg('contact Departure two five one point two five', 'value', { critical: true }),
      seg('Viper one one', 'callsign'),
    ]
    const same = typed(
      'contact Departure two five one point two five, two six one point two five, Viper one one',
      contact,
    )
    expect(same.correct).toBe(false)
    // zitiert wie getippt: in Worten
    expect(said(same)).toContain('Widersprüchlicher Wert: „two six one point two five“')
    const other = typed(
      'contact Departure two five one point two five, one two one point five, Viper one one',
      contact,
    )
    expect(other.correct).toBe(false)
    expect(other.slots[0]).toMatchObject({ status: 'wrong', near: true })
  })

  it('die Gegenrichtung ist falsch, nicht fast richtig', () => {
    const pattern = [
      seg('Daegu Tower', 'addressee'),
      seg('Colt four one', 'callsign'),
      seg('on and left', 'info', { critical: true }),
    ]
    expect(typed('Daegu Tower, Colt four one, on and left', pattern).correct).toBe(true)
    const r = typed('Daegu Tower, Colt four one, on and right', pattern)
    expect(r.correct).toBe(false)
    expect(r.slots[2].status).toBe('wrong')
    expect(r.slots[2].near).toBeUndefined()
    expect(said(r)).toContain('Falscher Wert')
  })
})

describe('Kurzform „Two“', () => {
  const joker = [
    seg('Dodge five two', 'callsign', { critical: true, weak: ['Two'] }),
    seg('joker', 'brevity', { critical: true }),
  ]

  it('allein gilt sie, mit Hinweis und halben Punkten', () => {
    const r = typed('Two, joker', joker)
    expect(r.correct).toBe(true)
    expect(r.weak).toBe(true)
  })

  it('nach einem fremden Rufzeichen oder einer Zahl ist sie nicht die Kurzform', () => {
    expect(typed('Cobra two, joker', joker).correct).toBe(false)
    expect(typed('Mako zero two, joker', joker).correct).toBe(false)
    expect(whisper('Cobra 2, joker.', joker).correct).toBe(false)
  })
})

describe('Zahlwörter und Toleranz', () => {
  it('„fifty-one“ statt „five one“ gilt, aber nicht nach Vorschrift', () => {
    const call = [seg('Pontiac five one', 'callsign'), seg('checking in', 'request')]
    for (const r of [
      spoken('Pontiac fifty-one, checking in', call),
      typed('Pontiac fifty-one, checking in', call),
    ]) {
      expect(r.correct).toBe(true)
      expect(r.weak).toBe(true)
      expect(said(r)).toContain('im Funk sprichst du Ziffern einzeln')
    }
  })

  it('über 360 hinweg rechnen nur Peilungen', () => {
    expect(
      typed('heading zero zero five', [seg('heading three five five', 'value', { tolerance: 10 })])
        .correct,
    ).toBe(true)
    const speed = [seg('speed three five zero', 'value', { tolerance: 10 })]
    expect(typed('speed three four five', speed).correct).toBe(true)
    expect(typed('speed zero', speed).correct).toBe(false)
  })

  it('bei einer Höhe in Tausend zählt die Toleranz in Tausend Fuß', () => {
    const alt = [seg('two five thousand', 'value', { tolerance: 2 })]
    expect(typed('two four thousand', alt).correct).toBe(true)
    expect(spoken('twenty four thousand', alt).correct).toBe(true)
    expect(spoken('twenty two thousand', alt).correct).toBe(false)
  })
})

describe('Schreibweise beim Tippen', () => {
  it('richtiger Wert in Ziffern: kleiner Abzug, nur die Schreibweise ist falsch', () => {
    const call = [
      seg('Viper one one', 'callsign', { critical: true }),
      seg('hold short runway one six', 'instruction', { critical: true }),
    ]
    const r = inWords('Viper 11, hold short runway one six', call)
    expect(r.correct).toBe(false)
    expect(r.formOnly).toBe(true)
    expect(r.slots[0]).toMatchObject({ status: 'wrong', form: true })
    expect(r.score).toBeCloseTo(1.75 / 2)
    // ein falscher Wert ist mehr als die Schreibweise
    expect(inWords('Viper 12, hold short runway one six', call).formOnly).toBeUndefined()
  })

  it('kleine Wörter dürfen fehlen – getippt mit Hinweis, gesprochen ohne', () => {
    const call = [seg('taxiing to runway two seven', 'instruction')]
    const t = typed('taxiing runway two seven', call)
    expect(t.correct).toBe(true)
    expect(said(t)).toContain('„to“ weggelassen')
    const s = spoken('taxiing runway 27', call)
    expect(s.correct).toBe(true)
    expect(s.issues).toEqual([])
  })

  it('ein Buchstabe statt des Buchstabierworts ist fast richtig', () => {
    const r = typed('taxiway F', [seg('taxiway Foxtrot', 'instruction')])
    expect(r.correct).toBe(false)
    expect(r.slots[0]).toMatchObject({ status: 'wrong', near: true })
    expect(said(r)).toContain('im Funk buchstabierst du')
  })
})

describe('Höhe beim Steigen: „passing … for …“', () => {
  it('die Höhe nach passing/leaving/„out of“ ist harmloser Kontext', () => {
    const climb = [
      seg('Fury three one', 'callsign', { critical: true }),
      seg('climbing six thousand five hundred', 'value', {
        critical: true,
        alt: ['for six thousand five hundred'],
      }),
    ]
    for (const input of [
      'Fury three one, passing two thousand for six thousand five hundred',
      'Fury three one, leaving two thousand for six thousand five hundred',
      'Fury three one, out of two thousand for six thousand five hundred',
      'Fury three one, passing through two thousand, climbing six thousand five hundred',
    ]) {
      const r = typed(input, climb)
      expect(r.correct, `${input} → ${said(r)}`).toBe(true)
      expect(said(r)).not.toContain('Widersprüchlicher Wert')
      expect(said(r)).not.toContain('Überflüssig')
    }
    const fl = typed(
      'Fury three one, passing flight level one two zero for flight level two four zero',
      [
        seg('Fury three one', 'callsign'),
        seg('climbing flight level two four zero', 'value', {
          alt: ['for flight level two four zero'],
        }),
      ],
    )
    expect(fl.correct, said(fl)).toBe(true)
    // ohne passing ist die zweite Höhe ein Widerspruch
    expect(typed('Fury three one, two thousand for six thousand five hundred', climb).correct).toBe(
      false,
    )
  })

  it('im Szenario „Von A nach B“: Erstanruf bei Departure mit „passing … for …“', () => {
    const segs = scenarioCall('g2-s1-von-a-nach-b', (s) =>
      s.some((x) => x.text.startsWith('climbing ')),
    )
    const call = segs
      .map((s) =>
        s.text.startsWith('climbing ')
          ? s.text.replace('climbing', 'passing two thousand for')
          : s.text,
      )
      .join(', ')
    const r = typed(call, segs)
    expect(r.correct, `${call} → ${said(r)}`).toBe(true)
    expect(r.score).toBe(1)
    expect(said(r)).not.toContain('Widersprüchlicher Wert')
  })
})

describe('„fence out“ und „checking out“', () => {
  it('„out“ nach fence/checking gehört zum Zusatz, ist kein Füllwort', () => {
    const r = typed('Rage, fence out, RTB', [seg('Rage', 'callsign'), seg('RTB', 'info')])
    expect(r.correct).toBe(true)
    expect(r.fillers).toEqual([])
    expect(said(r)).toContain('Zusätzlich gesagt: „fence out“')
    const out = typed('Wizard, Viper eight, checking out, request pigeons home plate', [
      seg('Wizard', 'addressee'),
      seg('Viper eight', 'callsign'),
      seg('request pigeons home plate', 'request'),
    ])
    expect(out.fillers).toEqual([])
    expect(said(out)).not.toContain('Überflüssig')
    // allein bleibt „out“ ein Füllwort
    expect(typed('Rage, RTB, out', [seg('Rage', 'callsign'), seg('RTB', 'info')]).fillers).toEqual([
      'out',
    ])
  })
})

describe('Tippfehler in Zahlwörtern', () => {
  const freq = [seg('three five one point two five', 'value')]

  it('ein vertipptes Zahlwort zählt, wenn die erwartete Zahl herauskommt – mit Hinweis', () => {
    const r = typed('three fiev one point two five', freq)
    expect(r.correct).toBe(true)
    expect(said(r)).toContain('Tippfehler: „fiev“ statt „five“ – zählt trotzdem.')
    const many = typed('thre fiev sevn', [seg('three five seven', 'value')])
    expect(many.correct, said(many)).toBe(true)
    expect(
      typed('Viper one one, two fiev one point two fiev', [
        seg('Viper one one', 'callsign'),
        seg('two five one point two five', 'value'),
      ]).correct,
    ).toBe(true)
  })

  it('ein falscher Wert wird dadurch nie richtig', () => {
    const r = typed('three fiev two point two five', freq)
    expect(r.correct).toBe(false)
    expect(said(r)).not.toContain('Tippfehler')
  })

  it('echte Wörter werden nie zu Ziffern: line, fire, none, right', () => {
    for (const [input, want] of [
      ['runway line', 'runway niner'],
      ['runway fire', 'runway five'],
      ['runway none', 'runway one'],
      ['runway right', 'runway eight'],
    ]) {
      const r = typed(input, [seg(want, 'value')])
      expect(r.correct, input).toBe(false)
      expect(said(r), input).not.toContain('Tippfehler')
    }
  })

  it('gesprochen gilt das nicht – dort schreibt die Erkennung Ziffern', () => {
    expect(spoken('three fiev one point two five', freq).correct).toBe(false)
  })
})

describe('Tippfehler nur am Zielwort', () => {
  const seats = scenarioCall('z-crew-s2-hinten', (s) => s.some((x) => x.text === 'ejection seats'))

  it('„ejection seats“ richtig geschrieben ist kein Tippfehler – auch nach „Front seat“', () => {
    expect(seats[0].alt).toContain('seats')
    for (const input of ['ejection seats', 'Front seat, ejection seats', 'ejection seat']) {
      const r = typed(input, seats)
      expect(r.correct, input).toBe(true)
      expect(said(r), input).not.toContain('Tippfehler')
    }
    // ohne die Variante „ejection seat“ ebenso
    const plain = [seg('ejection seats', 'request', { critical: true, alt: ['seats'] })]
    expect(said(typed('Front seat, ejection seats', plain))).not.toContain('Tippfehler')
  })

  it('ein echter Tippfehler bleibt ein Tippfehler', () => {
    const r = typed('ejection seets', seats)
    expect(r.correct).toBe(true)
    expect(said(r)).toContain('Tippfehler: „seets“ statt „seats“')
    // ein vertipptes Wort, dem nur eine Zahl folgt, bleibt auch einer
    const climb = typed('climbng six thousand', [
      seg('climbing six thousand', 'value', { alt: ['six thousand'] }),
    ])
    expect(said(climb)).toContain('Tippfehler: „climbng“ statt „climbing“')
  })
})

describe('Kurzform mit falschem Rest', () => {
  const tower = (part: ScoreSegment) => [
    seg('Al Dhafra Tower', 'addressee'),
    seg('Pontiac three one', 'callsign', { critical: true }),
    part,
    seg('ready for departure', 'request'),
  ]
  const holding = seg('holding short runway one three left', 'position', {
    critical: true,
    alt: ['holding short of runway one three left', 'holding short'],
  })

  it('die Kurzform allein und die volle Fassung bleiben richtig', () => {
    expect(
      typed(
        'Al Dhafra Tower, Pontiac three one, holding short, ready for departure',
        tower(holding),
      ).correct,
    ).toBe(true)
    expect(
      typed(
        'Al Dhafra Tower, Pontiac three one, holding short runway one three left, ready for departure',
        tower(holding),
      ).correct,
    ).toBe(true)
  })

  it('die Gegenrichtung hinter der Kurzform ist ein falscher Wert', () => {
    const r = typed(
      'Al Dhafra Tower, Pontiac three one, holding short runway one three right, ready for departure',
      tower(holding),
    )
    expect(r.correct).toBe(false)
    expect(r.slots[2]).toMatchObject({ status: 'wrong', heard: 'holding short runway 13 right' })
    expect(r.slots[2].near).toBeUndefined()
    expect(said(r)).toContain('Falscher Wert: „holding short runway one three right“')
    expect(
      spoken(
        'Al Dhafra Tower Pontiac 31 holding short runway 13 right ready for departure',
        tower(holding),
      ).correct,
    ).toBe(false)
  })

  it('eine andere Bahn hinter der Kurzform – auch wenn die Zahl im Rufzeichen steckt', () => {
    expect(
      typed(
        'Al Dhafra Tower, Pontiac three one, holding short runway three one left, ready for departure',
        tower(holding),
      ).correct,
    ).toBe(false)
    expect(
      typed(
        'Al Dhafra Tower, Pontiac three one, holding short runway zero three left, ready for departure',
        tower(holding),
      ).correct,
    ).toBe(false)
  })

  it('Richtung vor der Kurzform: „left downwind“ statt „right downwind“, „left heading …“ statt „right heading …“', () => {
    const pattern = [
      seg('Osan Traffic', 'addressee'),
      seg('Raven niner one', 'callsign'),
      seg('right downwind', 'position', { critical: true, alt: ['downwind', 'on right downwind'] }),
      seg('full stop', 'intent'),
    ]
    expect(typed('Osan Traffic, Raven niner one, downwind, full stop', pattern).correct).toBe(true)
    expect(typed('Osan Traffic, Raven niner one, left downwind, full stop', pattern).correct).toBe(
      false,
    )
    const vector = [
      seg('right heading two eight zero', 'instruction', {
        critical: true,
        alt: ['heading two eight zero'],
      }),
      seg('Pontiac three one', 'callsign'),
    ]
    expect(typed('heading two eight zero, Pontiac three one', vector).correct).toBe(true)
    expect(typed('left heading two eight zero, Pontiac three one', vector).correct).toBe(false)
  })

  it('der Hinweis der Kurzform entfällt, wenn der Rest falsch ist', () => {
    const overhead = [
      seg('overhead runway one three left', 'request', {
        weak: ['overhead'],
        weakNote: 'mit Bahn ist es eindeutig',
      }),
      seg('full stop', 'intent'),
    ]
    const r = typed('overhead runway one three right, full stop', overhead)
    expect(r.correct).toBe(false)
    expect(said(r)).not.toContain('Gilt, aber nicht nach Vorschrift')
    const clear = [
      seg('clear of runway zero three left', 'position', { alt: ['clear of the runway'] }),
      seg('request taxi to parking', 'request'),
    ]
    const c = typed('clear of runway zero three right, request taxi to parking', clear)
    expect(c.correct).toBe(false)
    expect(said(c)).not.toContain('weggelassen')
    expect(typed('clear of the runway, request taxi to parking', clear).correct).toBe(true)
  })

  it('ein fremdes Rufzeichen neben der einfachen Form des dreifachen', () => {
    const mayday = [
      seg('mayday, mayday, mayday', 'proword', { critical: true }),
      seg('Hammer three one, Hammer three one, Hammer three one', 'callsign', {
        critical: true,
        alt: ['Hammer three one'],
      }),
      seg('bailing out', 'intent'),
    ]
    expect(typed('mayday, mayday, mayday, Hammer three one, bailing out', mayday).correct).toBe(
      true,
    )
    expect(
      typed(
        'mayday, mayday, mayday, Anvil three one, Hammer three one, Hammer three one, bailing out',
        mayday,
      ).correct,
    ).toBe(false)
  })
})

describe('Weitere Lücken: fremdes Rufzeichen im erlaubten Teil, Zahl in anderer Schreibweise, „uh“ in einer Zahl', () => {
  it('ein fremdes Rufzeichen, wo das eigene weggelassen werden darf, ist falsch', () => {
    const tanker = [
      seg('Texaco four one', 'addressee', { critical: true }),
      seg('Cobra seven one', 'callsign', { optional: true }),
      seg('push it up', 'request'),
    ]
    expect(typed('Texaco four one, push it up', tanker).correct).toBe(true)
    expect(typed('Texaco four one, Cobra seven one, push it up', tanker).correct).toBe(true)
    const r = typed('Texaco four one, Hammerhead seven one, push it up', tanker)
    expect(r.correct).toBe(false)
    expect(said(r)).toContain('Weglassen darfst du diesen Teil, falsch sagen nicht')
    // ebenso, wenn das Rufzeichen überall stehen darf
    const lead = [
      seg('Two', 'addressee'),
      seg('wings level', 'info', { critical: true }),
      seg('heading zero eight zero', 'value', { critical: true }),
      seg('Mako seven one', 'callsign', { optional: true, free: true }),
    ]
    expect(typed('Two, wings level, heading zero eight zero', lead).correct).toBe(true)
    expect(typed('Two, wings level, heading zero eight zero, Mako seven one', lead).correct).toBe(
      true,
    )
    expect(typed('Two, wings level, heading zero eight zero, Raven seven one', lead).correct).toBe(
      false,
    )
  })

  it('eine zusätzliche Zahl zählt nur als schon gesagt, wenn sie genau so im Funkspruch steht: „zero two“ ist nicht die 2 aus „flight of two“', () => {
    const marshal = [
      seg('Marshal', 'addressee'),
      seg('three one one', 'callsign', { critical: true }),
      seg('flight of two', 'info'),
      seg('angels one six', 'value', { critical: true }),
    ]
    expect(typed('Marshal, three one one, flight of two, angels one six', marshal).correct).toBe(
      true,
    )
    expect(
      typed('Marshal, three one one, flight of two, angels one six, zero two', marshal).correct,
    ).toBe(false)
  })

  it('zusätzliche führende Nullen gehören nicht zur nächsten Zahl: „zero one, zero zero, five miles“', () => {
    const call = [
      seg('request straight-in runway zero one', 'request', { critical: true }),
      seg('five miles west', 'position'),
    ]
    expect(spoken('request straight-in runway zero one five miles west', call).correct).toBe(true)
    expect(
      spoken('request straight-in runway zero one zero zero five miles west', call).correct,
    ).toBe(false)
  })

  it('zusätzliche führende Nullen vor „thousand“ verschwinden nicht in der Höhe: „zero zero, one one thousand“', () => {
    const rapcon = [
      seg('Khasab Approach', 'addressee'),
      seg('Enfield two one', 'callsign', { critical: true }),
      seg('flight of four', 'info', { optional: true }),
      seg('two five miles southwest', 'position'),
      seg('one one thousand', 'value'),
      seg('information November', 'info'),
      seg('request PAR runway zero one', 'request'),
    ]
    const right =
      'Khasab Approach, Enfield two one, flight of four, two five miles southwest, one one thousand, information November, request PAR runway zero one'
    expect(spoken(right, rapcon).correct).toBe(true)
    const extra =
      'Khasab Approach, Enfield two one, flight of four, two five miles southwest, zero zero, one one thousand, information November, request PAR runway zero one'
    const r = spoken(extra, rapcon)
    expect(r.correct, said(r)).toBe(false)
    expect(r.heard.map((h) => h.text)).toEqual(expect.arrayContaining(['00', '11000']))
    // getippt ebenso, auch ohne Komma; mit anderen Ziffern war es schon vorher falsch
    expect(inWords(extra.replace('zero zero,', 'zero zero'), rapcon).correct).toBe(false)
    expect(spoken(extra.replace('zero zero', 'three four'), rapcon).correct).toBe(false)
    // „five hundred“ ebenso: „zero five hundred“ ist nicht 500
    expect(
      spoken('climbing to zero five hundred', [seg('climbing to five hundred', 'instruction')])
        .correct,
    ).toBe(false)
  })

  it('zwei zusätzliche Nullen vor einer Zahl sind ein anderer Wert, eine Null mehr gilt weiter', () => {
    const level = [seg('climb flight level one two zero', 'instruction')]
    expect(spoken('climb flight level zero zero one two zero', level).correct).toBe(false)
    expect(typed('climb flight level zero zero one two zero', level).correct).toBe(false)
    expect(typed('climb flight level 00120', level).correct).toBe(false)
    expect(spoken('runway zero niner', [seg('runway niner', 'value')]).correct).toBe(true)
    // mit Toleranz ebenso – eine Peilung mit Nullen bleibt eine Peilung
    expect(
      spoken('two five miles', [seg('two four miles', 'position', { tolerance: 3 })]).correct,
    ).toBe(true)
    expect(
      spoken('zero zero two five miles', [seg('two four miles', 'position', { tolerance: 3 })])
        .correct,
    ).toBe(false)
    expect(
      typed('heading zero zero five', [seg('heading three five five', 'value', { tolerance: 10 })])
        .correct,
    ).toBe(true)
  })

  it('ein „uh“ mitten in einer gesprochenen Zahl zerteilt sie nicht', () => {
    expect(
      spoken('Pig seven uh one, cease laser', [
        seg('Pig seven one', 'callsign'),
        seg('cease laser', 'brevity'),
      ]).correct,
    ).toBe(true)
    expect(
      spoken('climbing to two thousand one uh hundred', [
        seg('climbing to two thousand one hundred', 'instruction'),
      ]).correct,
    ).toBe(true)
    expect(
      spoken('mothers zero six uh four for thirty-seven', [
        seg('mothers zero six four for thirty-seven', 'info'),
      ]).correct,
    ).toBe(true)
  })
})

describe('Alternativen mit anderen Zahlen oder Wörtern als die Musterlösung', () => {
  it('eine Zahl mit führender Null wird nicht in eine Null und den Rest zerlegt („060“ ist nicht 0 und 60)', () => {
    const lead = [
      seg('Two', 'addressee', { alt: ['Colt two one', 'Colt two'] }),
      seg('wings level', 'info', { critical: true }),
      seg('heading zero six zero', 'value', { critical: true, alt: ['zero six zero'] }),
      seg('airspeed two eight zero', 'value', { critical: true }),
      seg('Colt two one', 'callsign', { optional: true, free: true }),
    ]
    const r = typed(
      'Colt two one, wings level, heading zero six zero, airspeed two eight zero',
      lead,
    )
    expect(r.correct, said(r)).toBe(true)
    expect(r.extras).toEqual([])
  })

  it('eine Zahl, die genau so in einer Alternative steht, wird nicht nach der Musterlösung zerlegt', () => {
    const checkIn = [
      seg('Magic', 'addressee'),
      seg('Colt two', 'callsign', { critical: true, alt: ['Colt two one'] }),
      seg('flight of two', 'info'),
      seg('checking in as fragged', 'request'),
      seg('angels two one', 'value'),
    ]
    const r = typed(
      'Magic, Colt two one, flight of two, checking in as fragged, angels two one',
      checkIn,
    )
    expect(r.correct, said(r)).toBe(true)
    expect(said(r)).not.toContain('Widersprüchlicher Wert')
  })

  it('die längste Alternative nimmt dem nächsten Teil nicht sein erstes Wort', () => {
    const tanker = [
      seg('Texaco four one', 'addressee', { critical: true }),
      seg('Colt two one', 'callsign', { critical: true, alt: ['Colt two', 'Colt two flight'] }),
      seg('flight of two', 'info', { critical: true }),
    ]
    const r = typed('Texaco four one, Colt two, flight of two', tanker)
    expect(r.correct, said(r)).toBe(true)
    // ohne folgenden Teil gilt weiter die längste
    expect(typed('Texaco four one, Colt two flight', tanker.slice(0, 2)).extras).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// Eigenschaften über viele gewürfelte Musterlösungen
// ---------------------------------------------------------------------------

describe('Eigenschaften: Falsches ist nie richtig, ein „uh“ schadet nie', () => {
  const calls: SpeakableCall[] = Array.from({ length: 3 }, (_, k) =>
    speakableCalls(index, createRng(`eigenschaft-${k}`)),
  ).flat()
  const callsigns = [...new Set(Object.values(index.callsigns).flat())].filter((n) => !/\d/.test(n))
  const DIGITS = [
    'zero',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'niner',
  ]
  const DIGIT_RUN = new RegExp(String.raw`\b(${DIGITS.join('|')})( (${DIGITS.join('|')}))+\b`, 'i')
  const NEGATION = /\b(negative|unable|not|no|cancel|disregard|never|cannot)\b/i
  const forms = (s: ScoreSegment) => [s.text, ...(s.alt ?? []), ...(s.weak ?? [])]
  const named = (s: ScoreSegment) => s.role === 'callsign' || s.role === 'addressee'
  const wordRe = (w: string) => new RegExp(String.raw`\b${w}\b`, 'gi')
  const join = (texts: readonly string[]) => texts.join(', ')
  const TENS: Record<string, number> = {
    twenty: 2,
    thirty: 3,
    forty: 4,
    fifty: 5,
    sixty: 6,
    seventy: 7,
    eighty: 8,
    ninety: 9,
  }
  /** Ziffernfolgen im Text, gleich in welcher Schreibweise: „niner one“ → 91, „GBU-38“ → 38, „twenty-five“ → 25. */
  const digitRuns = (text: string): string[] => {
    const tens = text
      .toLowerCase()
      .replace(
        /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[\s-]+(one|two|three|four|five|six|seven|eight|nine))?\b/g,
        (_m, t: string, o?: string) => `${TENS[t]}${o ? DIGITS.indexOf(o) : 0}`,
      )
    const runs = ['']
    for (const t of normalizeTokens(tens)) {
      if (/^\d$/.test(t)) runs[runs.length - 1] += t
      else if (runs[runs.length - 1]) runs.push('')
    }
    return runs.filter(Boolean)
  }

  /**
   * Je Funkspruch höchstens eine falsche Fassung (`mutate` gibt `null`, wenn sich keine bilden lässt). Zurück kommen die
   * Fassungen, die getippt oder gesprochen als richtig durchgehen, und wie viele es waren.
   */
  function accepted(
    seed: string,
    mutate: (c: SpeakableCall, rng: Rng) => string | null,
  ): { failed: string[]; tried: number } {
    const rng = createRng(seed)
    const failed: string[] = []
    let tried = 0
    for (const c of calls) {
      const text = mutate(c, rng)
      if (text === null) continue
      tried++
      for (const [mode, r] of [
        ['getippt', inWords(text, c.segments)],
        ['gesprochen', spoken(text, c.segments)],
      ] as const) {
        if (r.correct) failed.push(`${c.source} ${mode}: „${text}“ → ${said(r)}`)
      }
    }
    return { failed, tried }
  }
  const check = ({ failed, tried }: { failed: string[]; tried: number }) => {
    expect(failed.slice(0, 8), `${failed.length} von ${tried}`).toEqual([])
    expect(tried).toBeGreaterThan(300)
  }

  it('„negative“ vor einem Pflichtteil', () => {
    check(
      accepted('eigenschaft-negative', (c, rng) => {
        const candidates = c.segments.flatMap((s, i) =>
          !s.optional && !named(s) && !forms(s).some((f) => NEGATION.test(f)) ? [i] : [],
        )
        if (candidates.length === 0) return null
        const at = rng.pick(candidates)
        return join(c.segments.map((s, i) => (i === at ? `negative ${s.text}` : s.text)))
      }),
    )
  }, 60_000)

  it('ein fremdes Rufzeichen statt des eigenen', () => {
    check(
      accepted('eigenschaft-rufzeichen', (c, rng) => {
        const candidates = c.segments.flatMap((s, i) =>
          s.role === 'callsign' && callsigns.some((n) => wordRe(n).test(s.text)) ? [i] : [],
        )
        if (candidates.length === 0) return null
        const at = rng.pick(candidates)
        const name = callsigns.find((n) => wordRe(n).test(c.segments[at].text))!
        const other = rng.pick(
          callsigns.filter((n) => !c.segments.some((s) => forms(s).some((f) => wordRe(n).test(f)))),
        )
        return join(
          c.segments.map((s, i) => (i === at ? s.text.replace(wordRe(name), other) : s.text)),
        )
      }),
    )
  }, 60_000)

  it('eine zusätzliche Zahl in derselben Form wie ein Pflichtwert', () => {
    check(
      accepted('eigenschaft-zusatzzahl', (c, rng) => {
        const candidates = c.segments.flatMap((s, i) =>
          !s.optional && !named(s) && DIGIT_RUN.test(s.text) ? [i] : [],
        )
        if (candidates.length === 0) return null
        const at = rng.pick(candidates)
        const length = DIGIT_RUN.exec(c.segments[at].text)![0].split(' ').length
        const runs = digitRuns(join(c.segments.flatMap(forms)))
        const decimal = /\b(point|decimal)\b/i.test(c.segments[at].text)
        // eine Zahl, die nirgends im Funkspruch steht – in keiner Schreibweise („niner one“, „GBU-38“, „twenty-five“).
        // Hinter einer Dezimalzahl keine reinen Nullen: „three five point four, zero zero“ ist dieselbe Frequenz.
        for (let tries = 0; tries < 20; tries++) {
          const words = Array.from({ length }, () => rng.pick(DIGITS.slice(0, 10)))
          const digits = words.map((w) => DIGITS.indexOf(w)).join('')
          if (decimal && /^0+$/.test(digits)) continue
          if (runs.some((r) => r.includes(digits))) continue
          return join(
            c.segments.flatMap((s, i) => (i === at ? [s.text, words.join(' ')] : [s.text])),
          )
        }
        return null
      }),
    )
  }, 60_000)

  it('eine geänderte Ziffer in einer Pflichtzahl', () => {
    const digit = new RegExp(String.raw`\b(${DIGITS.join('|')})\b`, 'i')
    const nine = (d: string) => d === 'nine' || d === 'niner'
    check(
      accepted('eigenschaft-ziffer', (c, rng) => {
        const candidates = c.segments.flatMap((s, i) =>
          !s.optional && s.tolerance === undefined && digit.test(s.text) ? [i] : [],
        )
        if (candidates.length === 0) return null
        const at = rng.pick(candidates)
        const parts = c.segments[at].text.split(/([\s,-]+)/)
        const k = rng.pick(parts.flatMap((p, x) => (DIGITS.includes(p.toLowerCase()) ? [x] : [])))
        const from = parts[k].toLowerCase()
        const changed = parts
          .map((p, x) =>
            x === k ? rng.pick(DIGITS.filter((d) => d !== from && !(nine(d) && nine(from)))) : p,
          )
          .join('')
        if (forms(c.segments[at]).some((f) => f.toLowerCase() === changed.toLowerCase()))
          return null
        return join(c.segments.map((s, i) => (i === at ? changed : s.text)))
      }),
    )
  }, 60_000)

  it('ein eingestreutes „uh“ verschlechtert die Wertung nicht', () => {
    const rng = createRng('eigenschaft-uh')
    const worse: string[] = []
    for (const c of calls) {
      const texts = c.segments.map((s) => s.text)
      const base = join(texts)
      // gesprochen an beliebiger Stelle, auch mitten in einer Zahl
      const words = base.split(' ')
      const at = rng.int(0, words.length)
      const withUh = [...words.slice(0, at), 'uh', ...words.slice(at)].join(' ')
      const before = spoken(base, c.segments)
      const after = spoken(withUh, c.segments)
      if (after.score < before.score - 1e-9 || (before.correct && !after.correct))
        worse.push(`${c.source} gesprochen: „${withUh}“ → ${said(after)}`)
      // getippt zwischen zwei Teilen
      const piece = rng.int(0, texts.length)
      const typedUh = join([...texts.slice(0, piece), 'uh', ...texts.slice(piece)])
      const t0 = inWords(base, c.segments)
      const t1 = inWords(typedUh, c.segments)
      if (t1.score < t0.score - 1e-9 || (t0.correct && !t1.correct))
        worse.push(`${c.source} getippt: „${typedUh}“ → ${said(t1)}`)
    }
    expect(worse.slice(0, 8), `${worse.length} von ${calls.length}`).toEqual([])
  }, 60_000)
})
