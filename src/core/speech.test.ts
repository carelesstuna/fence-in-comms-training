/**
 * Tests für den Sprach-Kern: Audio (Umrechnen, WAV, Vorlauf), Hinweise ohne Lösung, Transkript,
 * Bewertung gesprochener Funksprüche, Varianten für die Messreihe, Sprechablauf und Sprechtaste.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { createRng } from './random/rng'
import { matchSpoken, scoreCall, type ScoreSegment } from './scoring/score'
import { soundKey } from './scoring/sound'
import {
  hasNumberInWords,
  matchAny,
  matchTyped,
  normalizeTokens,
  typedNeedsWords,
} from './phraseology/normalize'
import { resolveDrill, resolveExchange, resolveScenario } from './drills/resolve'
import { hintContextForExchange, hintContextForScenario, typedDigitsFor } from '../ui/speech'
import { issueInWords, numberInWords, numberPhrases, transcriptInWords } from './speech/display'
import { concat, decodeWav, encodeWav, levelStats, PreRoll, resample } from './speech/pcm'
import {
  buildHints,
  DIGIT_PHRASE,
  estimateTokens,
  hasNumber,
  hintStations,
  knownNames,
  moduleOf,
  placeNames,
  PROMPT_BUDGET,
  promptTerm,
  stationNames,
} from './speech/hints'
import { checkRecording, cleanTranscript } from './speech/transcript'
import {
  callsignPool,
  makeVariant,
  MUTATION_KINDS,
  MUTATION_LABEL,
  mutations,
  speakableCalls,
  spokenText,
} from './speech/variants'
import {
  initialSpeech,
  pttKeyAction,
  speechReducer,
  type PttKeyEvent,
  type SpeechEvent,
  type SpeechState,
} from './speech/flow'

const index = contentResult.index!

const sine = (freq: number, rate: number, seconds: number, amp = 1) =>
  Float32Array.from(
    { length: Math.round(rate * seconds) },
    (_, i) => amp * Math.sin((2 * Math.PI * freq * i) / rate),
  )
const rms = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length)
const crossings = (x: Float32Array) =>
  x.reduce((n, v, i) => (i > 0 && Math.sign(v) !== Math.sign(x[i - 1]) ? n + 1 : n), 0)

// ---------------------------------------------------------------------------
// Audio
// ---------------------------------------------------------------------------

describe('Audio: auf 16 kHz umrechnen', () => {
  it('48 kHz → 16 kHz behält Frequenz und Pegel', () => {
    const out = resample(sine(440, 48000, 1), 48000)
    expect(out.length).toBe(16000)
    const mid = out.subarray(1000, 15000)
    expect(rms(mid)).toBeCloseTo(Math.SQRT1_2, 1)
    expect(crossings(mid) / 2 / (mid.length / 16000)).toBeCloseTo(440, -1)
  })

  it('44,1 kHz → 16 kHz', () => {
    const out = resample(sine(1000, 44100, 0.5), 44100)
    expect(out.length).toBe(8000)
    expect(crossings(out.subarray(500, 7500)) / 2 / (7000 / 16000)).toBeCloseTo(1000, -1)
  })

  it('dämpft alles über 8 kHz statt es zurückzuspiegeln', () => {
    const out = resample(sine(11000, 48000, 0.5), 48000)
    expect(rms(out.subarray(500, 7500))).toBeLessThan(0.05)
  })

  it('gleiche Rate: Kopie', () => {
    const x = sine(100, 16000, 0.1)
    const y = resample(x, 16000)
    expect(y).toEqual(x)
    expect(y).not.toBe(x)
  })
})

describe('Audio: WAV, Pegel und Vorlauf', () => {
  it('WAV schreiben und lesen (16 Bit)', () => {
    const x = sine(300, 16000, 0.2, 0.5)
    const back = decodeWav(encodeWav(x, 16000))
    expect(back.rate).toBe(16000)
    expect(back.channels).toBe(1)
    expect(back.samples.length).toBe(x.length)
    expect(Math.max(...back.samples.map((v, i) => Math.abs(v - x[i])))).toBeLessThan(1 / 16000)
  })

  it('WAV mit zwei Kanälen in 32-Bit-Float wird gemittelt', () => {
    const frames = 4
    const bytes = new Uint8Array(44 + frames * 8)
    const v = new DataView(bytes.buffer)
    const ascii = (at: number, s: string) =>
      [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
    ascii(0, 'RIFF')
    v.setUint32(4, bytes.length - 8, true)
    ascii(8, 'WAVE')
    ascii(12, 'fmt ')
    v.setUint32(16, 16, true)
    v.setUint16(20, 3, true)
    v.setUint16(22, 2, true)
    v.setUint32(24, 48000, true)
    v.setUint32(28, 48000 * 8, true)
    v.setUint16(32, 8, true)
    v.setUint16(34, 32, true)
    ascii(36, 'data')
    v.setUint32(40, frames * 8, true)
    for (let f = 0; f < frames; f++) {
      v.setFloat32(44 + f * 8, 0.5, true)
      v.setFloat32(48 + f * 8, -0.1, true)
    }
    const w = decodeWav(bytes)
    expect(w).toMatchObject({ rate: 48000, channels: 2 })
    expect(w.samples[0]).toBeCloseTo(0.2)
  })

  it('keine WAV-Datei', () => {
    expect(() => decodeWav(new Uint8Array(20))).toThrow()
  })

  it('Pegel', () => {
    const s = levelStats(sine(200, 16000, 0.5, 0.25), 16000)
    expect(s.durationMs).toBe(500)
    expect(s.peak).toBeCloseTo(0.25, 2)
    expect(s.rms).toBeCloseTo(0.25 * Math.SQRT1_2, 2)
  })

  it('Vorlauf hält die letzten Samples in der richtigen Reihenfolge', () => {
    const p = new PreRoll(5)
    p.push(Float32Array.from([1, 2, 3]))
    p.push(Float32Array.from([4, 5, 6, 7]))
    expect([...p.drain()]).toEqual([3, 4, 5, 6, 7])
    expect(p.drain().length).toBe(0)
    p.push(Float32Array.from([1, 2, 3, 4, 5, 6, 7, 8]))
    expect([...p.drain()]).toEqual([4, 5, 6, 7, 8])
    p.push(Float32Array.from([9]))
    expect([...concat([p.drain(), Float32Array.from([10])])]).toEqual([9, 10])
  })
})

// ---------------------------------------------------------------------------
// Hinweise
// ---------------------------------------------------------------------------

const calls = Array.from({ length: 6 }, (_, k) =>
  speakableCalls(index, createRng(`speech-${k}`)),
).flat()
/** Rollen, die als Begriff oder Station im Vokabular stehen dürfen. */
const VOCAB_ROLES = new Set(['addressee', 'brevity', 'proword'])
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
/** Glossarbegriffe sind allgemeines Vokabular des Moduls – auch wenn einer davon im Funkspruch vorkommt. */
const GLOSSARY = new Set(
  [
    ...index.brevity.flatMap((b) => [b.word, ...b.aliases]),
    ...index.prowords.map((p) => p.word),
    ...index.basics.flatMap((b) => [b.word, ...b.aliases]),
  ].map(norm),
)

describe('Hinweise für die Erkennung: nie die Lösung', () => {
  it('es gibt genug Funksprüche zum Prüfen', () => {
    expect(calls.length).toBeGreaterThan(100)
    expect(calls.filter((c) => c.moduleId).length).toBeGreaterThan(50)
  })

  it.each([false, true])(
    'keine Zahlen und keine Segmente des erwarteten Funkspruchs (ausgeschriebene Ziffern: %s)',
    (spellDigits) => {
      const leaks: string[] = []
      for (const c of calls) {
        const h = buildHints(index, { moduleId: c.moduleId, stations: c.stations }, { spellDigits })
        const rest = h.prompt.replace(DIGIT_PHRASE, '')
        if (hasNumber(rest)) leaks.push(`${c.source}: Zahl im Prompt „${h.prompt}“`)
        if (spellDigits !== h.prompt.includes(DIGIT_PHRASE))
          leaks.push(`${c.source}: Ziffernreihe falsch`)
        if (estimateTokens(h.prompt) > PROMPT_BUDGET)
          leaks.push(`${c.source}: Prompt zu lang (${estimateTokens(h.prompt)})`)
        const vocab = h.vocabulary.map(norm)
        const stations = stationNames(c.stations).map(norm)
        for (const s of c.segments) {
          const text = norm(s.text)
          // Erlaubt: Glossarbegriffe und was im Namen einer Station steckt („Al Dhafra“ in „Al Dhafra Traffic“)
          if (
            VOCAB_ROLES.has(s.role) ||
            GLOSSARY.has(text) ||
            !text.includes(' ') ||
            stations.some((st) => ` ${st} `.includes(` ${text} `))
          )
            continue
          if (vocab.some((v) => ` ${v} `.includes(` ${text} `)))
            leaks.push(`${c.source}: Segment „${s.text}“ im Vokabular`)
        }
      }
      expect(leaks.slice(0, 8), `${leaks.length} Verstöße`).toEqual([])
      // Läuft über alle Funksprüche und braucht allein rund 3 s; bei Last wären die Standard-5 s zu knapp.
    },
    30_000,
  )

  it('die Hinweise hängen nur von Modul und Stationen ab', () => {
    // buildHints bekommt den Funkspruch gar nicht – gleicher Kontext, gleicher Prompt
    const c = calls.find((x) => x.moduleId === 'g2' && stationNames(x.stations).length > 0)!
    const a = buildHints(index, { moduleId: 'g2', stations: c.stations })
    const b = buildHints(index, { moduleId: 'g2', stations: [...c.stations] })
    expect(a).toEqual(b)
    expect(a.prompt).toMatch(/\.$/)
    // Begriffe des Moduls stehen drin, Stationen zuerst (am Ende ließe Whisper sie weg)
    expect(a.vocabulary.length).toBeGreaterThan(5)
    expect(a.prompt.startsWith(`${stationNames(c.stations).join(', ')}.`)).toBe(true)
  })

  it('Modul eines Funkspruchs und Stationsnamen ohne Zahlen', () => {
    expect(moduleOf(index, { exchangeId: 'm3-ready-departure' })).toBe('g2')
    expect(moduleOf(index, { exchangeId: 'gibt-es-nicht' })).toBeUndefined()
    expect(
      stationNames(['Viper 1-1', 'Batumi Ground', 'Viper 1-2', 'Darkstar', 'Uzi two one']),
    ).toEqual(['Viper', 'Batumi Ground', 'Darkstar', 'Uzi'])
  })

  it('ohne Modul: allgemeines Vokabular', () => {
    const h = buildHints(index)
    expect(h.vocabulary).toContain('roger')
    expect(hasNumber(h.prompt)).toBe(false)
  })

  it('der Platz der Übung steht immer im Prompt – auch bei einer Selbstansage ohne andere Sprecher', () => {
    const selfAnnounce = calls.filter((c) => c.source.startsWith('exchange:m3-traffic-taxi#'))
    expect(selfAnnounce.length).toBeGreaterThan(0)
    for (const c of selfAnnounce) {
      // Der Platzname steht am Ende des Funkspruchs – und als einzige „Station“ vorn im Prompt
      const place = stationNames([c.segments.at(-1)!.text])
      expect(c.stations).toEqual(place)
      expect(
        buildHints(index, { moduleId: c.moduleId, stations: c.stations }).prompt.startsWith(
          `${place[0]}.`,
        ),
      ).toBe(true)
    }
    // in der App genauso (ui/speech.ts)
    const x = resolveExchange(index.exchanges.get('m3-traffic-taxi')!, {
      rng: createRng('platz'),
      content: index,
      self: { name: 'Colt', flight: 4, position: 1 },
    })
    expect(hintContextForExchange(x).stations).toEqual(stationNames([x.place!]))
    // das eigene Rufzeichen der Übung kommt mit in den Kontext und steht im Prompt hinter den Stationen
    expect(hintContextForExchange(x, 'Colt 4-1').callsign).toBe('Colt 4-1')
    const firstScenario = [...index.scenarios.values()][0]
    const sc = resolveScenario(firstScenario, {
      rng: createRng('rufzeichen'),
      content: index,
      self: { name: 'Colt', flight: 4, position: 1 },
    })
    expect(hintContextForScenario(sc).callsign).toBe(sc.selfLabel ?? sc.self.name)
    // aus dem Ort der Übung nur der Flugplatzname, nichts Deutsches
    expect(placeNames(index, ['Platzrunde Senaki-Kolkhi'])).toEqual(['Senaki-Kolkhi'])
    expect(placeNames(index, ['Im Anflug auf Seosan'])).toEqual(['Seosan']) // nicht auch „Osan“
    expect(placeNames(index, ['In der Luft', undefined, 'Rückflug nach Osan'])).toEqual(['Osan'])
    expect(placeNames(index, ['In der Luft', undefined])).toEqual([])
    // ein Platz, der schon in einer Station steckt, kommt nicht doppelt
    expect(hintStations(['Batumi Ground', 'Viper 1-2'], ['Batumi'])).toEqual([
      'Batumi Ground',
      'Viper',
    ])
    expect(hintStations(['Darkstar'], ['Kobuleti'])).toEqual(['Darkstar', 'Kobuleti'])
  })

  it('keine deutschen Glossar-Zusätze im Prompt („contact (Flugsicherung)“)', () => {
    for (const moduleId of [undefined, ...new Set(calls.map((c) => c.moduleId))]) {
      for (const spellDigits of [false, true]) {
        const h = buildHints(index, { moduleId }, { spellDigits })
        expect(h.prompt, moduleId).not.toMatch(/[()]|flugsicherung|lagebild/i)
        // auch keine deutschen Würfelwerte („auf dem Vorfeld“) als Grundlage für Modulbegriffe
        expect(h.vocabulary, moduleId).not.toContain('vorfeld')
      }
    }
    expect(promptTerm('contact (Flugsicherung)')).toBe('contact')
    expect(promptTerm('HIGH (Lagebild)')).toBe('HIGH')
    expect(promptTerm('FAC(A)')).toBe('FAC')
  })
})

// ---------------------------------------------------------------------------
// Transkript
// ---------------------------------------------------------------------------

describe('Transkript aufbereiten', () => {
  it.each([
    ['[BLANK_AUDIO]', ''],
    [' Thank you.', ''],
    ['(wind blowing)', ''],
    ['...', ''],
    [' you', ''],
  ])('Füllsel bei Stille: „%s“', (raw) => {
    expect(cleanTranscript(raw)).toMatchObject({ text: '', discarded: 'empty' })
  })

  it.each([
    [' Darkstar, Viper 1-1, bogey dope.', 'Darkstar, Viper 1-1, bogey dope.'],
    ["Group bull's eye 090, 25", 'Group bullseye 090, 25'],
    ['(static) Viper one one, angles two five', 'Viper one one, angels two five'],
    ['Hog one one, wilko', 'hawg one one, wilco'],
    // echte Transkripte aus dem Probelauf (whisper base.en)
    ['Chevy, push, a wax.', 'Chevy, push, AWACS.'],
    ['Chevy, push, awax.', 'Chevy, push, AWACS.'],
    ['Thank you. Viper one one, ready', 'Thank you. Viper one one, ready'],
    // „taxiing to runway“ kommt oft als „texting to runway“ an – nur vor to/via/on wird es korrigiert
    [
      'Batumi traffic, Colt four one, on the ramp, texting to runway one three, Batumi.',
      'Batumi traffic, Colt four one, on the ramp, taxiing to runway one three, Batumi.',
    ],
    ['Texting via Alfa', 'taxiing via Alfa'],
    ['Colt four one, texting, on Bravo', 'Colt four one, taxiing, on Bravo'],
    ['no texting in the cockpit', 'no texting in the cockpit'],
  ])('„%s“', (raw, text) => {
    expect(cleanTranscript(raw).text).toBe(text)
  })

  it.each([
    // echte Transkripte aus der Messreihe (whisper.cpp small.en / base.en)
    ['runway 06R via Foxtrot', 'runway 06 right via Foxtrot'],
    ['runway 31L, right on Bravo', 'runway 31 left, right on Bravo'],
    ['Darkstar. Raven61. Checking in.', 'Darkstar. Raven 61. Checking in.'],
    ['Darkstar 4.7.1 chain in Angels 2.3', 'Darkstar 4 7 1 chain in Angels 2.3'],
    ['Focus, Chevy II, pushing.', 'Focus, Chevy two, pushing.'],
    ['Ghost 81 passing 3000 for 6000.', 'Ghost 81 passing 3 thousand for 6 thousand.'],
    ['angels 25,000', 'angels 25 thousand'],
    ['passing one niner thousand, 3,500', 'passing one niner thousand, 3 thousand 5 hundred'],
    ['Departure 255.0, Colt 31.', 'Departure 255.0, Colt 31.'],
  ])('Zahlen in Whisper-Schreibweise: „%s“', (raw, text) => {
    expect(cleanTranscript(raw).text).toBe(text)
  })

  it.each([
    [' Darkstar, Viper 1-1, checking in. Thank you.', 'Darkstar, Viper 1-1, checking in.'],
    ['Viper one one, ready. Thanks for watching!', 'Viper one one, ready.'],
    ['Viper one one, ready. Thank you. Bye.', 'Viper one one, ready.'],
    ['Viper one one, ready. You', 'Viper one one, ready.'],
  ])('erfundener Schlusssatz fällt weg: „%s“', (raw, text) => {
    expect(cleanTranscript(raw)).toEqual({ text, raw })
  })

  it.each([
    // mitten im Funkspruch oder ohne eigenen Satz: gesagt ist gesagt
    'Tower, thank you, Viper one one',
    'Viper one one, ready, thank you.',
    'Viper one one, ready thank you',
    // „okay“ sagt man wirklich – die Bewertung meldet es als überflüssig
    'Viper one one, ready. Okay.',
  ])('bleibt stehen: „%s“', (raw) => {
    expect(cleanTranscript(raw).text).toBe(raw)
  })

  it('nur erfundene Sätze: verworfen, auch mehrere hintereinander', () => {
    expect(cleanTranscript(' Thank you. Thank you.')).toMatchObject({
      text: '',
      discarded: 'empty',
    })
    expect(cleanTranscript('Thanks for watching. Bye.')).toMatchObject({
      text: '',
      discarded: 'empty',
    })
  })

  it('zu kurz oder zu leise wird gar nicht erst erkannt', () => {
    expect(checkRecording({ durationMs: 300, peak: 0.5, rms: 0.1 })).toBe('too-short')
    expect(checkRecording({ durationMs: 2000, peak: 0.005, rms: 0.001 })).toBe('too-quiet')
    expect(checkRecording({ durationMs: 2000, peak: 0.4, rms: 0.05 })).toBeUndefined()
    // mit Sprachanteil: Spitze allein reicht nicht (Tastenklick)
    expect(checkRecording({ durationMs: 2000, peak: 0.05, rms: 0.0015, voicedMs: 40 })).toBe(
      'too-quiet',
    )
    expect(
      checkRecording({ durationMs: 2000, peak: 0.05, rms: 0.01, voicedMs: 900 }),
    ).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// Bewertung gesprochener Funksprüche
// ---------------------------------------------------------------------------

const seg = (text: string, role = 'info', extra: Partial<ScoreSegment> = {}): ScoreSegment => ({
  text,
  role,
  ...extra,
})
/** Gesprochen wie in der App: mit allen Namen der Inhalte für den Klangvergleich (`scoreTransmission`). */
const names = knownNames(index)
const spoken = (input: string, segs: ScoreSegment[]) =>
  scoreCall(input, segs, undefined, { source: 'spoken', names })
/** Getippt in der App: Zahlen, die der Funkspruch in Worten hat, nur in Worten. */
const typed = (input: string, segs: readonly ScoreSegment[]) =>
  scoreCall(input, segs, undefined, { source: 'typed', numbersInWords: true })
/** Zahlen als Ziffern, wie die Erkennung sie schreibt: „three zero five point two five“ → „305.25“. */
const asDigits = (text: string) =>
  normalizeTokens(text)
    .join(' ')
    .replace(/(\d|\.) (?=\d|\.\s*\d)/g, '$1')
    .replace(/ \. /g, '.')

describe('Bewertung: gesprochen', () => {
  const checkIn = [
    seg('Darkstar', 'addressee'),
    seg('Viper one one', 'callsign', { critical: true }),
    seg('checking in', 'request'),
  ]

  it('getrennt oder zusammen geschrieben gilt gleich', () => {
    expect(spoken('Dark Star Viper 11 checking in', checkIn).correct).toBe(true)
    expect(scoreCall('Dark Star Viper 11 checking in', checkIn).correct).toBe(false)
    expect(
      spoken('Viper 11 standby', [seg('Viper one one', 'callsign'), seg('stand by', 'proword')])
        .correct,
    ).toBe(true)
  })

  it('Verzögerungslaute zählen nicht als überflüssig, „roger“ schon', () => {
    const r = spoken('uh Darkstar um Viper 1-1 checking in', checkIn)
    expect(r.correct).toBe(true)
    expect(r.fillers).toEqual([])
    expect(spoken('Darkstar Viper 1-1 checking in roger', checkIn).fillers).toEqual(['roger'])
  })

  it('Abweichungen heißen „erkannt als“, Brevity bleibt streng', () => {
    const call = [seg('Viper one one', 'callsign'), seg('requesting taxi', 'request')]
    expect(spoken('Viper 11 requestng taxi', call).issues.join(' ')).toMatch(
      /Erkannt als „requestng“/,
    )
    expect(
      spoken('group bullseye 090 25 locked', [
        seg('group', 'brevity'),
        seg('bullseye', 'brevity'),
        seg('zero niner zero', 'value'),
        seg('two five', 'value'),
        seg('blocked', 'brevity'),
      ]).correct,
    ).toBe(false)
  })

  it('ordnet jedes erkannte Wort einem Segment zu (oder keinem)', () => {
    // echtes Transkript aus dem Probelauf (transformers.js, whisper-base.en)
    const call = [
      seg('Kobuleti Ground', 'addressee'),
      seg('Ghost eight one', 'callsign'),
      seg('information Victor', 'info'),
      seg('request startup', 'request'),
    ]
    const transcript = 'CoVility Ground, Ghost 8-1, Information Victor, Requests start up.'
    // Ohne Klangvergleich (keine Namen übergeben) ist „CoVility“ nur fast richtig …
    const r = scoreCall(transcript, call, undefined, { source: 'spoken' })
    expect(r.correct).toBe(false)
    expect(r.heard.map((w) => `${w.text}:${w.slot ?? '-'}`)).toEqual([
      'covility:0',
      'ground:0',
      'ghost:1',
      '81:1',
      'information:2',
      'victor:2',
      'requests:3',
      'startup:3',
    ])
    expect(r.slots[0]).toMatchObject({ status: 'wrong', near: true })
    // … mit den Namen der Inhalte klingt es wie Kobuleti und gilt
    expect(spoken(transcript, call).correct).toBe(true)
    const extra = spoken('Kobuleti Ground Ghost 81 information Victor request startup please', call)
    expect(extra.heard.at(-1)).toEqual({ text: 'please', slot: undefined })
  })

  // echte Transkripte aus der Messreihe, so wie sie aus cleanTranscript kommen
  const heard = (raw: string, segs: ScoreSegment[]) => spoken(cleanTranscript(raw).text, segs)

  it('Kommas der Erkennung trennen keine Zahlen', () => {
    const taxi = [
      seg('runway three one right', 'value'),
      seg('right on Bravo', 'instruction'),
      seg('Viper niner one', 'callsign'),
    ]
    expect(
      heard('Runway, three, one, right, right on bravo, viper, niner, one.', taxi).correct,
    ).toBe(true)
    expect(heard('runway 31R, right on Bravo, Viper 91', taxi).correct).toBe(true)
    expect(
      heard('Runway, three, one, right, right on bravo, viper, niner, two.', taxi).correct,
    ).toBe(false)
    const fuel = [
      seg('Two', 'callsign'),
      seg('four point eight', 'value', { alt: ['4.8'] }),
      seg('tiger', 'brevity'),
    ]
    expect(heard('Two, four point eight, tiger.', fuel).correct).toBe(true)
    expect(heard('Two, four point five, tiger.', fuel).correct).toBe(false)
  })

  it('„for“, „to“ neben Zahlen zählen als Ziffer – aber nur, wenn die erwartete Zahl herauskommt', () => {
    const dope = [
      seg('Overlord', 'addressee'),
      seg('Rage four one', 'callsign'),
      seg('bogey dope', 'brevity'),
    ]
    expect(heard('Overlord, rage for one boogie dope.', dope).correct).toBe(true)
    expect(heard('Overlord, rage for two, boogie dope.', dope).correct).toBe(false)
    const fuel = [
      seg('Two', 'callsign'),
      seg('four point eight', 'value', { alt: ['4.8'] }),
      seg('tiger', 'brevity'),
    ]
    expect(heard('Two for point eight, tiger.', fuel).correct).toBe(true)
    // „for“ als echtes Wort bleibt eins, Tausender laufen nicht zusammen
    const climb = [
      seg('Senaki-Kolkhi Departure', 'addressee'),
      seg('Ghost eight one', 'callsign'),
      seg('passing three thousand', 'value'),
      seg('for six thousand', 'value'),
    ]
    expect(heard('Senaki Kolkhi Departure Ghost 8-1 passing 3000 for 6000', climb).correct).toBe(
      true,
    )
    expect(heard('Senaki Kolkhi Departure Ghost 8-1 passing 3000 for 7000', climb).correct).toBe(
      false,
    )
    const taxi = [seg('Chevy two', 'callsign'), seg('taxi to runway zero six', 'instruction')]
    expect(heard('Chevy 2, taxi to runway 06', taxi).correct).toBe(true)
  })

  it('„niner“ als „90“ oder „9 R“, „nine a thousand“ – nur wenn die erwartete Zahl herauskommt', () => {
    const pic = [
      seg('Darkstar', 'addressee'),
      seg('Ghost niner one', 'callsign'),
      seg('picture', 'brevity'),
    ]
    expect(heard('Darkstar Ghost 901 picture.', pic).correct).toBe(true)
    expect(heard('Darkstar Ghost 902 picture.', pic).correct).toBe(false)
    const taxi = [
      seg('runway three one right', 'value'),
      seg('right on Bravo', 'instruction'),
      seg('Viper niner one', 'callsign'),
    ]
    expect(heard('runway 31R, right on Bravo, Viper 9R1.', taxi).correct).toBe(true)
    const lineUp = [
      seg('runway zero niner', 'value'),
      seg('line up and wait', 'instruction'),
      seg('Springfield six one', 'callsign'),
    ]
    expect(heard('runway 090, line up and wait, Springfield 61.', lineUp).correct).toBe(true)
    const mayday = [seg('Ghost five one', 'callsign'), seg('passing one niner thousand', 'value')]
    expect(heard('ghost, five-one, passing one, nine, a thousand.', mayday).correct).toBe(true)
    expect(heard('ghost, five-one, passing one, eight, a thousand.', mayday).correct).toBe(false)
  })

  it('weitere Verhörer bei Zahlen: Ford wie „four“, „forward“, „for 0.8“, „a point“', () => {
    const checkIn = [
      seg('Darkstar', 'addressee'),
      seg('Ford seven one', 'callsign'),
      seg('checking in', 'intent'),
      seg('angels two three', 'value'),
    ]
    expect(heard('darkstar, 471, checking in, angels 23.', checkIn).correct).toBe(true)
    expect(heard('darkstar, 472, checking in, angels 23.', checkIn).correct).toBe(false)
    const hold = [seg('holding position', 'readback'), seg('Raven four one', 'callsign')]
    expect(heard('holding, position, raven, forward.', hold).correct).toBe(true)
    const fuel = [
      seg('Two', 'callsign'),
      seg('four point eight', 'value', { alt: ['4.8'] }),
      seg('tiger', 'brevity'),
    ]
    expect(heard('2 for 0.8, tiger.', fuel).correct).toBe(true)
    expect(heard('2 for 0.5, tiger.', fuel).correct).toBe(false)
    const freq = [
      seg('departure three six niner point two five', 'value'),
      seg('Rage two one', 'callsign'),
    ]
    expect(
      heard('departure, three, six, nine, a point, two, five, rage, two, one,', freq).correct,
    ).toBe(true)
    expect(
      heard('departure, three, six, nine, a point, two, six, rage, two, one,', freq).correct,
    ).toBe(false)
  })

  it('Rufzeichen mit Punkt („Enfield 1.1“) – die Erkennung setzt den Punkt, gesprochen wurde „one one“', () => {
    const startup = [
      seg('Batumi Ground', 'addressee'),
      seg('Enfield one one', 'callsign'),
      seg('request startup', 'request'),
    ]
    expect(heard('Batumi Ground, Enfield 1.1, request startup.', startup).correct).toBe(true)
    expect(heard('Batumi Ground, Enfield 1.1. Request startup.', startup).correct).toBe(true)
    expect(heard('Batumi Ground, Enfield 1.2, request startup.', startup).correct).toBe(false)
    // Jede Schreibweise der Erkennung für „one one“ (beobachteter Fall: „Pontiac 5.1“)
    for (const c of [
      '1.1',
      '1-1',
      '1–1',
      '1,1',
      '1:1',
      '1/1',
      '1. 1',
      '1 1',
      '11',
      'one-one',
      'One, one',
    ]) {
      expect(heard(`Batumi Ground, Enfield ${c}, request startup.`, startup).correct, c).toBe(true)
    }
    for (const c of ['1,2', '2/1', '1.11'])
      expect(heard(`Batumi Ground, Enfield ${c}, request startup.`, startup).correct, c).toBe(false)
    // Mit Frequenz: die echte Dezimalzahl bleibt eine, der Punkt im Rufzeichen trennt
    const tune = [
      seg('Enfield one one', 'callsign'),
      seg('switching to two six one point eight', 'value'),
    ]
    expect(heard('Enfield 1.1, switching to 261.8.', tune).correct).toBe(true)
    expect(heard('Enfield 1.1, switching to 261.9.', tune).correct).toBe(false)
    // Getippt bleibt „1.1“ eine Dezimalzahl
    expect(scoreCall('Batumi Ground, Enfield 1.1, request startup', startup).correct).toBe(false)
  })

  it('„of“ darf fehlen, Buchstabierwörter dürfen etwas daneben liegen', () => {
    const taxi = [
      seg('Chevy five one', 'callsign'),
      seg('flight of four', 'info'),
      seg('information Golf', 'info'),
    ]
    expect(heard('Chevy 5-1, flight 04, information gulf', taxi).correct).toBe(true)
    expect(heard('Chevy 5-1, flight 02, information gulf', taxi).correct).toBe(false)
    expect(scoreCall('Chevy 5-1, flight 04, information gulf', taxi).correct).toBe(false)
  })

  it('Namen dürfen beim Sprechen etwas daneben liegen, Brevity und fremde Rufzeichen nicht', () => {
    const call = [seg('Colt one one', 'callsign'), seg('ready', 'brevity')]
    expect(heard('cold 1-1, ready', call).correct).toBe(true)
    expect(scoreCall('cold 1-1, ready', call).correct).toBe(false)
    expect(heard('Cobra 1-1, ready', call).correct).toBe(false)
    expect(heard('Colt 1-1, steady', call).correct).toBe(false)
    expect(
      heard('Magic, range 6-1, angels 2-1', [
        seg('Magic', 'addressee'),
        seg('Rage six one', 'callsign'),
        seg('angels two one', 'value'),
      ]).correct,
    ).toBe(true)
    // ein verschluckter Teil ist kein Verhörer; „and“ ist ein Füllwort und wird nie Teil eines Namens
    const hold = [
      seg('hold short of runway zero seven', 'instruction'),
      seg('Enfield seven one', 'callsign'),
    ]
    expect(heard('hold short of runway 07, field 7 1', hold).correct).toBe(false)
    expect(heard('hold short of runway 07, and field 7 1', hold).correct).toBe(false)
  })

  it('Namen, die nur so klingen, gelten gesprochen – fremde Namen nie (beobachtet: Uzi, koreanische Plätze)', () => {
    // Uzi, wie die Erkennung es schrieb (Messreihe vom 21.11. und Testaufnahmen): auch buchstabiert („UC“ = „you see“)
    const awacs = [
      seg('Overlord', 'addressee'),
      seg('Uzi three one', 'callsign', { critical: true }),
      seg('bogey dope', 'request'),
    ]
    for (const t of [
      'Overlord, UZ 3-1, bogey dope.',
      'Overlord, UC 31, bogey dope.',
      'Overlord, uz31, bogeydope.',
      'Overlord, UZ-31, bogey dope.',
      'overlord, Ozy 3-1, bogey dope',
      'Overlord, Osi, 3-1, bogey dope.',
      'Overlord, Oozee 3-1, bogey dope.',
      'Overlord, OZ 3-1, bogey dope.',
    ]) {
      expect(heard(t, awacs).correct, t).toBe(true)
    }
    for (const t of [
      'Overlord, Colt 3-1, bogey dope.',
      'Overlord, Ford 3-1, bogey dope.',
      'Overlord, Cobra 3-1, bogey dope.',
      'Overlord, 3-1, bogey dope.',
    ]) {
      expect(heard(t, awacs).correct, t).toBe(false)
    }
    // Getippt bleibt der Name buchstabengenau
    expect(scoreCall('Overlord, Uz three one, bogey dope', awacs).correct).toBe(false)

    // Koreanische Plätze (Testaufnahmen mit englischen Stimmen)
    const taxi = (af: string) => [
      seg(`${af} Traffic`, 'addressee'),
      seg('Colt four one', 'callsign', { critical: true }),
      seg('taxiing to runway one eight', 'intent', { critical: true }),
      seg(af, 'info'),
    ]
    const cases: [string, string][] = [
      ['Osan', 'Ozen traffic, cold for one, taxiing to runway 18, Ozen.'],
      ['Osan', 'ozone traffic, Colt 4-1, taxiing to runway 18, ozone.'],
      ['Seosan', 'So San traffic, cold for one, taxiing to runway 18, So San.'],
      ['Seosan', 'Sosaan traffic, Colt 4-1, taxiing to runway 18, Sosaan.'],
      ['Seosan', 'Seosaan traffic, Colt 4-1, taxiing to runway 18, Seosaan.'],
      ['Gwangju', 'Guangzhou traffic, Colt 4-1, taxiing to runway 18, Guangzhou.'],
      ['Gwangju', 'Kwangju traffic, Colt 4-1, taxiing to runway 18, Kwang Ju.'],
      ['Cheongju', 'Chongju traffic, Colt 4-1, taxiing to runway 18, Chongju.'],
      ['Daegu', 'degu traffic, Colt 4-1, taxiing to runway 18, Taegu.'],
      ['Gunsan', 'Kunsan traffic, Colt 4-1, taxiing to runway 18, Gun San.'],
    ]
    for (const [af, t] of cases) expect(heard(t, taxi(af)).correct, `${af}: ${t}`).toBe(true)
    // Ein richtig erkannter anderer Platz bleibt falsch – auch wenn er ähnlich klingt (Osan/Seosan)
    const wrong: [string, string][] = [
      ['Osan', 'Seosan traffic, Colt 4-1, taxiing to runway 18, Seosan.'],
      ['Seosan', 'Osan traffic, Colt 4-1, taxiing to runway 18, Osan.'],
      ['Gunsan', 'Osan traffic, Colt 4-1, taxiing to runway 18, Osan.'],
      ['Daegu', 'Batumi traffic, Colt 4-1, taxiing to runway 18, Batumi.'],
    ]
    for (const [af, t] of wrong) expect(heard(t, taxi(af)).correct, `${af}: ${t}`).toBe(false)
    // Getippt nicht
    expect(
      scoreCall('Ozen Traffic, Colt four one, taxiing to runway one eight, Ozen', taxi('Osan'))
        .correct,
    ).toBe(false)
  })

  it('Klangschlüssel: Umschriften und Verhörer fallen zusammen', () => {
    expect(soundKey('Gunsan')).toBe(soundKey('Kunsan'))
    expect(soundKey('Cheongju')).toBe(soundKey('Chongju'))
    expect(soundKey('Daegu')).toBe(soundKey('Taegu'))
    expect(soundKey('Osan')).toBe(soundKey('Ozen'))
    expect(soundKey('Uzi')).toBe(soundKey('Ozy'))
    expect(soundKey('Seosan')).not.toBe(soundKey('Osan'))
  })

  it('der Platzname am Ende einer Selbstansage ist auch ein Name', () => {
    const taxi = (af: string) => [
      seg(`${af} Traffic`, 'addressee'),
      seg('Colt four one', 'callsign', { critical: true }),
      seg('at taxiway Delta', 'position', { optional: true }),
      seg('taxiing to runway zero three left', 'intent', { critical: true }),
      seg(af, 'info'),
    ]
    // Kurze Namen: gesprochen ein Buchstabe daneben, wie beim Rufzeichen; getippt nicht
    expect(
      heard(
        'Osan traffic, cold four one, at taxiway delta, taxiing to runway 03 left, Oshan.',
        taxi('Osan'),
      ).correct,
    ).toBe(true)
    expect(
      scoreCall(
        'Osan Traffic, Colt four one, at taxiway Delta, taxiing to runway zero three left, Oshan',
        taxi('Osan'),
      ).correct,
    ).toBe(false)
    expect(
      heard(
        'Osan traffic, cold four one, at taxiway delta, taxiing to runway 03 left, Seosan.',
        taxi('Osan'),
      ).correct,
    ).toBe(false)
    // Beobachteter Fall, richtig erkannt (mit dem Platznamen im Prompt) – „cold“ für Colt zählt
    expect(
      heard(
        'Seosan traffic cold four one at taxiway delta taxiing to runway zero three left Seosan',
        taxi('Seosan'),
      ).correct,
    ).toBe(true)
    // … und wie er ankam: „zero sun“ klingt nicht wie „Seosan“ (zwei Laute mehr) und bleibt falsch
    expect(
      heard(
        'zero sun traffic cold four one at taxiway delta taxiing to runway zero three left zero sun',
        taxi('Seosan'),
      ).correct,
    ).toBe(false)
  })

  it('Gegenprobe: kein Flugplatz- oder Rufzeichen-Name gilt gesprochen als ein anderer', () => {
    const names = [...new Set([...index.airfields.map((a) => a.name), ...callsignPool(index)])]
    expect(names.length).toBeGreaterThan(50)
    const same = (a: string, b: string) =>
      normalizeTokens(a).join(' ') === normalizeTokens(b).join(' ')
    const accepted: string[] = []
    for (const a of names) {
      // als Platzname am Ende (Rolle info) und als Rufzeichen
      const asPlace = [
        seg(`${a} Traffic`, 'addressee'),
        seg('Colt four one', 'callsign'),
        seg(a, 'info'),
      ]
      const asCallsign = [seg('Batumi Traffic', 'addressee'), seg(`${a} four one`, 'callsign')]
      for (const b of names) {
        if (same(a, b)) continue
        if (spoken(`${a} Traffic Colt 41 ${b}`, asPlace).slots[2].status === 'ok')
          accepted.push(`„${b}“ als Platz ${a}`)
        if (spoken(`Batumi Traffic ${b} 41`, asCallsign).slots[1].status === 'ok')
          accepted.push(`„${b}“ als Rufzeichen ${a}`)
      }
    }
    expect(accepted.slice(0, 20), `${accepted.length} Verwechslungen`).toEqual([])
  }, 30_000)

  it('Gegenprobe mit Vorwörtern: „this is <fremder Name>“ und ein vergessener Name gelten nie', () => {
    const names = [...new Set([...index.airfields.map((a) => a.name), ...callsignPool(index)])]
    const prefixes = ['this is', 'the', 'so', 'okay']
    const accepted: string[] = []
    for (const a of names) {
      const asPlace = [
        seg(`${a} Traffic`, 'addressee'),
        seg('Colt four one', 'callsign'),
        seg(a, 'info'),
      ]
      const asCallsign = [seg('Batumi Traffic', 'addressee'), seg(`${a} four one`, 'callsign')]
      const same = (b: string) => normalizeTokens(a).join(' ') === normalizeTokens(b).join(' ')
      for (const p of prefixes) {
        // vergessener Name: nur das Vorwort steht da
        if (spoken(`Batumi Traffic ${p} 41`, asCallsign).slots[1].status === 'ok')
          accepted.push(`„${p}“ als Rufzeichen ${a}`)
        if (spoken(`${a} Traffic Colt 41 ${p}`, asPlace).slots[2].status === 'ok')
          accepted.push(`„${p}“ als Platz ${a}`)
        for (const b of names) {
          if (same(b)) continue
          if (spoken(`Batumi Traffic ${p} ${b} 41`, asCallsign).slots[1].status === 'ok')
            accepted.push(`„${p} ${b}“ als Rufzeichen ${a}`)
          if (spoken(`${a} Traffic Colt 41 ${p} ${b}`, asPlace).slots[2].status === 'ok')
            accepted.push(`„${p} ${b}“ als Platz ${a}`)
        }
      }
    }
    expect(accepted.slice(0, 20), `${accepted.length} Verwechslungen`).toEqual([])
    // Fremder Name mit und ohne Vorwort
    const awacs = [
      seg('Overlord', 'addressee'),
      seg('Uzi three one', 'callsign', { critical: true }),
      seg('bogey dope', 'request'),
    ]
    expect(spoken('Overlord, this is Hawg 3-1, bogey dope', awacs).correct).toBe(false)
    expect(spoken('Overlord, this is three one, bogey dope', awacs).correct).toBe(false)
    const taxi = [
      seg('Daegu Traffic', 'addressee'),
      seg('Colt four one', 'callsign', { critical: true }),
      seg('taxiing to runway one eight', 'intent', { critical: true }),
      seg('Daegu', 'info'),
    ]
    expect(spoken('Okay, Daegu traffic, Colt 4-1, taxiing to runway 18.', taxi).correct).toBe(false)
    expect(spoken('Daegu traffic, Colt 4-1, taxiing to runway 18, okay.', taxi).correct).toBe(false)
  }, 60_000)

  it('Artikel dürfen fehlen – gesprochen ohne Hinweis, getippt mit Hinweis', () => {
    const call = [
      seg('Ghost five one', 'callsign'),
      seg('diverting to the nearest airfield', 'intent'),
    ]
    const said = heard('Ghost 5-1, diverting to nearest airfield', call)
    expect(said.correct).toBe(true)
    expect(said.issues).toEqual([])
    const typed = scoreCall('Ghost five one, diverting to nearest airfield', call)
    expect(typed.correct).toBe(true)
    expect(typed.issues.join(' ')).toContain(
      '„the“ weggelassen – gilt, vollständig heißt es „diverting to the nearest airfield“',
    )
  })

  it('Round-Trip: jede Musterlösung, gesprochen ohne Kommas, ist richtig', () => {
    const failed = calls
      .map((c) => ({ c, r: spoken(c.segments.map((s) => s.text).join(' '), c.segments) }))
      .filter(({ r }) => !r.correct)
      .map(({ c, r }) => `${c.source}: ${r.issues.join(' | ')}`)
    expect(failed.slice(0, 8), `${failed.length} von ${calls.length}`).toEqual([])
  })
})

describe('Bewertung: getippt, Zahlen in Worten', () => {
  const checkIn = [
    seg('Darkstar', 'addressee'),
    seg('Viper one one', 'callsign', { critical: true }),
    seg('checking in', 'request'),
  ]

  it('Zahlen, die der Funkspruch in Worten hat, gelten getippt nur in Worten – fast richtig, kleiner Abzug', () => {
    expect(typed('Darkstar, Viper one one, checking in', checkIn).correct).toBe(true)
    const r = typed('Darkstar, Viper 1-1, checking in', checkIn)
    expect(r.correct).toBe(false)
    expect(r.slots[1]).toMatchObject({ status: 'wrong', near: true, form: true })
    expect(r.score).toBeCloseTo(2.75 / 3)
    expect(r.issues.join(' ')).toMatch(/In Ziffern getippt: „Viper 1-1“.*„Viper one one“/)
    // ein falscher Wert bleibt ein falscher Wert
    expect(typed('Darkstar, Viper 1-2, checking in', checkIn).issues.join(' ')).toMatch(
      /Falscher Wert/,
    )
    // gesprochen und ohne die Regel wie bisher
    expect(spoken('Darkstar Viper 1-1 checking in', checkIn).correct).toBe(true)
    expect(scoreCall('Darkstar, Viper 1-1, checking in', checkIn).correct).toBe(true)
  })

  it('wo der Funkspruch selbst Ziffern hat (Bahn wie auf der Karte, Variante), gehen Ziffern und Wörter', () => {
    const takeoff = [
      seg('runway 13R', 'value'),
      seg('cleared for takeoff', 'clearance'),
      seg('Colt three one', 'callsign'),
    ]
    expect(typed('runway 13R, cleared for takeoff, Colt three one', takeoff).correct).toBe(true)
    expect(
      typed('runway one three right, cleared for takeoff, Colt three one', takeoff).correct,
    ).toBe(true)
    expect(typed('runway 13R, cleared for takeoff, Colt 31', takeoff).correct).toBe(false)
    const freq = [
      seg('Colt three one', 'callsign'),
      seg('two six one decimal eight', 'value', { alt: ['261.8'] }),
    ]
    expect(typed('Colt three one, 261.8', freq).correct).toBe(true)
  })

  it('Inhalt: jede Musterlösung gilt getippt; in Ziffern nicht, wo ein Pflichtteil Zahlen nur in Worten hat', () => {
    const failed: string[] = []
    let checked = 0
    for (const c of calls) {
      if (!typed(c.segments.map((s) => s.text).join(', '), c.segments).correct)
        failed.push(`${c.source}: Musterlösung getippt falsch`)
      const wordsOnly = c.segments.some(
        (s) => !s.optional && [s.text, ...(s.alt ?? []), ...(s.weak ?? [])].every(hasNumberInWords),
      )
      if (!wordsOnly) continue
      checked++
      const digits = c.segments.map((s) => asDigits(s.text)).join(', ')
      if (typed(digits, c.segments).correct)
        failed.push(`${c.source}: in Ziffern richtig: ${digits}`)
      if (!spoken(digits.replace(/,/g, ''), c.segments).correct)
        failed.push(`${c.source}: gesprochen in Ziffern falsch: ${digits}`)
    }
    expect(failed.slice(0, 8), `${failed.length} Funde`).toEqual([])
    expect(checked).toBeGreaterThan(20)
  })
})

describe('Anzeige: erkannte Zahlen in Worten', () => {
  const startup = [
    'Senaki-Kolkhi Ground',
    'Pontiac five one',
    'information Oscar',
    'request startup',
  ]

  it('im Wortlaut der Musterlösung, auch mit den Trennzeichen der Erkennung', () => {
    for (const c of ['5.1', '5-1', '5,1', '5/1', '51']) {
      expect(
        transcriptInWords(
          `Senaki-Kolkhi Ground, Pontiac ${c}, information Oscar, request startup.`,
          startup,
        ),
        c,
      ).toBe('Senaki-Kolkhi Ground, Pontiac five one, information Oscar, request startup.')
    }
    expect(transcriptInWords('Raven61, ready', ['Raven six one', 'ready'])).toBe(
      'Raven six one, ready',
    )
    expect(transcriptInWords('350.5', ['three five zero decimal five'])).toBe(
      'three five zero decimal five',
    )
    expect(transcriptInWords('Bandit 39,000', ['thirty-nine thousand'])).toBe(
      'Bandit thirty-nine thousand',
    )
    expect(
      transcriptInWords('passing 3000 for 6000', ['passing three thousand', 'for six thousand']),
    ).toBe('passing three thousand for six thousand')
  })

  it('stimmt der Wert nicht, Ziffer für Ziffer – mit dem Wort für den Punkt aus der Musterlösung', () => {
    // „5.2“ für gesprochenes „five two“: Die Musterlösung hat hier eine zweistellige ganze Zahl, der Punkt trennt nur
    expect(transcriptInWords('Pontiac 5.2', startup)).toBe('Pontiac five two')
    expect(transcriptInWords('Two, 4.9', ['Two', 'four point eight'])).toBe('Two, four point niner')
    expect(
      numberInWords('5.2', ['Pontiac five one', 'four point eight'], ['Pontiac five one']),
    ).toBe('five two')
    expect(
      issueInWords('Falscher Wert: „pontiac 5.2“ statt „Pontiac five one“ (Toleranz ±5).', startup),
    ).toBe('Falscher Wert: „pontiac five two“ statt „Pontiac five one“ (Toleranz ±5).')
    expect(transcriptInWords('350.7', ['three five zero decimal five'])).toBe(
      'three five zero decimal seven',
    )
    expect(transcriptInWords('Viper 1-2', ['Viper one one'])).toBe('Viper one two')
    expect(transcriptInWords('runway 09', [])).toBe('runway zero niner')
    expect(transcriptInWords('request startup', startup)).toBe('request startup')
  })

  it('Zahlwörter der Musterlösung: Ziffern im Text zählen nicht, ein Komma trennt', () => {
    expect(numberPhrases('Pontiac five one')).toEqual([{ n: 51, words: 'five one' }])
    expect(numberPhrases('bullseye zero four five, sixty')).toEqual([
      { n: 45, words: 'zero four five' },
      { n: 60, words: 'sixty' },
    ])
    expect(numberPhrases('runway 13R, cleared for takeoff')).toEqual([])
    expect(numberInWords('51', ['Pontiac five one'])).toBe('five one')
    expect(numberInWords('52', ['Pontiac five one'])).toBe('five two')
  })
})

describe('CAS (Modul E3): getippt auch Ziffern', () => {
  it('Übungen und Szenarien aus dem CAS-Modul erlauben Ziffern, die übrigen Module nicht', () => {
    expect(typedDigitsFor({ drillId: 'track-c-l7-decoder' })).toBe(true)
    expect(typedDigitsFor({ drillId: 'track-c-l1-ready' })).toBe(true)
    expect(typedDigitsFor({ scenarioId: 'track-c-s1-auf-station' })).toBe(true)
    expect(typedDigitsFor({ drillId: 'm1-l2-call-startup' })).toBe(false)
    expect(typedDigitsFor({ scenarioId: 'm3-s2-taxi-departure' })).toBe(false)
    expect(typedDigitsFor({ drillId: 'gibt-es-nicht' })).toBe(false)
  })

  it('Inhalt: Teile mit Zahlen in Worten haben nur im CAS-Modul eine Variante mit Ziffern', () => {
    type Seg = { text: string; alt?: readonly string[]; weak?: readonly string[] }
    const found = new Set<string>()
    const check = (where: string, segs: readonly Seg[]) => {
      for (const s of segs) {
        if (/\d/.test(s.text) || !hasNumberInWords(s.text)) continue
        for (const a of [...(s.alt ?? []), ...(s.weak ?? [])])
          if (/\d/.test(a)) found.add(`${where}: ${s.text} → ${a}`)
      }
    }
    const env = (seed: string) => ({
      rng: createRng(seed),
      content: index,
      self: { name: 'Colt', flight: 3, position: 1 },
    })
    const digitsModule = (moduleId: string | undefined) =>
      !!moduleId && !!index.modules.get(moduleId)?.typedDigits
    for (const [id, x] of index.exchanges) {
      const usedIn = [...index.drills.entries()]
        .filter(([, d]) => (d as { call?: string }).call === id)
        .map(([drillId]) => drillId)
      if (
        digitsModule(moduleOf(index, { exchangeId: id })) ||
        usedIn.some((d) => typedDigitsFor({ drillId: d }))
      )
        continue
      for (let i = 0; i < 3; i++)
        check(
          id,
          resolveExchange(x, env(`${id}${i}`)).transmissions.flatMap((t) => t.segments),
        )
    }
    for (const [id, sc] of index.scenarios) {
      if (typedDigitsFor({ scenarioId: id })) continue
      for (let i = 0; i < 3; i++)
        check(
          id,
          resolveScenario(sc, env(`${id}${i}`)).steps.flatMap(
            (st) => st.you?.transmission.segments ?? [],
          ),
        )
    }
    expect([...found]).toEqual([])
  })
})

describe('Freitext: gesprochen', () => {
  const ok = (transcript: string, accepted: string[]) => matchSpoken(transcript, accepted) !== null

  it('Ziffern, Satzzeichen und Großschreibung der Erkennung zählen nicht', () => {
    const freq = ['three zero one decimal two five']
    expect(ok('301.25', freq)).toBe(true)
    expect(ok('Three, zero, one, decimal, two, five.', freq)).toBe(true)
    expect(ok('301.26', freq)).toBe(false)
    expect(ok('Angels 22.', ['angels two two'])).toBe(true)
    expect(ok('Angels 23.', ['angels two two'])).toBe(false)
    expect(ok('Sierra, Alpha, Bravo, Echo, Romeo.', ['Sierra Alfa Bravo Echo Romeo'])).toBe(true)
  })

  it('Verhörer bei Zahlen wie beim Funkspruch: „Enfield 1.1“, „to“ neben Ziffern', () => {
    const readback = [
      'departure two six one decimal eight Enfield one one',
      'two six one decimal eight Enfield one one',
    ]
    expect(ok('Departure 261.8, Enfield 1.1.', readback)).toBe(true)
    expect(ok('Departure 261.9, Enfield 1.1.', readback)).toBe(false)
    // Getippt bleibt „1.1“ eine Dezimalzahl
    expect(matchAny('Departure 261.8, Enfield 1.1', readback)).toBeNull()
    expect(ok('Heading to seven zero.', ['heading two seven zero'])).toBe(true)
    expect(ok('Heading to seven one.', ['heading two seven zero'])).toBe(false)
  })

  it('getrennt oder zusammen geschrieben, Verzögerungslaute', () => {
    const takeoff = ['runway two seven cleared for takeoff Viper one one']
    expect(ok('Runway 27, cleared for take off, Viper 1-1.', takeoff)).toBe(true)
    expect(ok('Uh, holding position.', ['holding position'])).toBe(true)
    expect(ok('Holding short.', ['holding position'])).toBe(false)
  })

  it('getippt zählen Ziffern nur, wo die Antwort an dieser Stelle selbst Ziffern hat', () => {
    const freq = ['three zero one decimal two five']
    expect(matchTyped('three zero one decimal two five', freq)).not.toBeNull()
    expect(matchTyped('Three zero one point two five', freq)).not.toBeNull()
    expect(matchTyped('301.25', freq)).toBeNull()
    expect(matchTyped('301,25', freq)).toBeNull()
    // gesprochen schreibt die Erkennung Ziffern – gesagt wurden die Wörter
    expect(ok('301.25', freq)).toBe(true)
    // Bahn darf wie auf der Karte stehen („13R“), das Rufzeichen nur in Worten
    const takeoff = [
      'runway one three right cleared for takeoff Colt three one',
      'runway 13R cleared for takeoff Colt three one',
    ]
    expect(matchTyped('runway 13R cleared for takeoff Colt three one', takeoff)).not.toBeNull()
    expect(matchTyped('runway 13R cleared for takeoff Colt 3-1', takeoff)).toBeNull()
    expect(matchTyped('runway one three right, cleared for takeoff, Colt 31', takeoff)).toBeNull()
    // Wo die Antwort Ziffern hat, gehen Ziffern und Wörter
    expect(matchTyped('1435', ['1435', 'one four three five zulu'])).not.toBeNull()
    expect(matchTyped('one four three five', ['1435'])).not.toBeNull()
    expect(matchTyped('2', ['two'])).toBeNull()
    expect(typedNeedsWords(freq)).toBe(true)
    expect(typedNeedsWords(takeoff)).toBe(true)
    expect(typedNeedsWords(['2', 'two'])).toBe(false)
    expect(typedNeedsWords(['information Kilo'])).toBe(false)
  })

  it('Inhalt: Steht die Antwort in Worten, scheitert getippt die Ziffern-Form, gesprochen gilt sie', () => {
    const failed: string[] = []
    let checked = 0
    for (const [id, drill] of index.drills) {
      for (let i = 0; i < 3; i++) {
        const d = resolveDrill(drill, {
          rng: createRng(`${id}${i}`),
          content: index,
          self: { name: 'Colt', flight: 3, position: 1 },
        })
        if (d.kind !== 'input') continue
        for (const a of d.accept)
          if (!matchTyped(a, d.accept)) failed.push(`${id}: Musterlösung getippt falsch: ${a}`)
        if (!typedNeedsWords(d.accept)) continue
        checked++
        const digits = asDigits(d.accept[0])
        if (matchTyped(digits, d.accept)) failed.push(`${id}: getippt „${digits}“ gilt`)
        if (!matchSpoken(digits, d.accept)) failed.push(`${id}: gesprochen „${digits}“ gilt nicht`)
      }
    }
    expect(failed).toEqual([])
    expect(checked).toBeGreaterThan(10)
  })

  it('Erkennungshinweise einer Freitext-Übung: das Modul ihrer Lektion (auch für Fragen der Modulprüfung)', () => {
    expect(moduleOf(index, { drillId: 'm1-l3-input-frequency' })).toBe('g1')
    expect(moduleOf(index, { drillId: 'm5-l1-x-angels-own' })).toBe('e1')
    expect(moduleOf(index, { drillId: 'gibt-es-nicht' })).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// Varianten für die Messreihe
// ---------------------------------------------------------------------------

describe('Varianten für die Messreihe', () => {
  const pool = callsignPool(index)
  const rng = createRng('varianten')

  it('die richtige Variante wird angenommen', () => {
    const bad: string[] = []
    for (const c of calls) {
      const ok = makeVariant(c.segments, 'correct', rng, pool)!
      expect(ok).toEqual({ kind: 'correct', text: spokenText(c.segments), shouldAccept: true })
      if (!scoreCall(ok.text, c.segments).correct)
        bad.push(`${c.source}: richtige Variante abgelehnt`)
    }
    expect(bad.slice(0, 8)).toEqual([])
  })

  it('falsche Varianten gibt es für die meisten Funksprüche – geändert ist genau ein Teil der gewünschten Art', () => {
    // Dass die Bewertung sie ablehnt, ist hier keine Prüfung: makeVariant nimmt nur solche. Ob die Bewertung Falsches
    // erkennt, prüfen die ungefilterten Fassungen unten.
    let wrongNumber = 0
    let wrongCallsign = 0
    for (const c of calls) {
      for (const kind of ['wrong-number', 'wrong-callsign'] as const) {
        const v = makeVariant(c.segments, kind, rng, pool)
        if (!v) continue
        if (kind === 'wrong-number') wrongNumber++
        else wrongCallsign++
        expect(v.shouldAccept).toBe(false)
        expect(v.text).not.toBe(spokenText(c.segments))
        expect(v.text).toBe(
          c.segments.map((s, i) => (i === v.change!.segment ? v.change!.to : s.text)).join(', '),
        )
        if (kind === 'wrong-callsign') expect(c.segments[v.change!.segment].role).toBe('callsign')
      }
    }
    expect(wrongNumber).toBeGreaterThan(calls.length / 3)
    expect(wrongCallsign).toBeGreaterThan(calls.length / 3)
  })

  describe('falsche Fassungen werden abgelehnt – erzeugt ohne Blick auf die Bewertung', () => {
    // Jeder zweite Funkspruch, je Funkspruch die erste Fassung (zufällige Stelle) – sonst dauert der Lauf zu lange
    const sample = calls.filter((_, k) => k % 2 === 0)

    it.each(MUTATION_KINDS.map((k) => [MUTATION_LABEL[k], k] as const))(
      '%s',
      (_, kind) => {
        const mutRng = createRng(`mutationen-${kind}`)
        const accepted: string[] = []
        let tried = 0
        for (const c of sample) {
          const m = mutations(c.segments, kind, mutRng, pool).next().value
          if (!m) continue
          tried++
          expect(m.text).not.toBe(spokenText(c.segments))
          const asTyped = scoreCall(m.text, c.segments).correct
          const asSpoken = spoken(m.text.replace(/,/g, ''), c.segments).correct
          if (!asTyped && !asSpoken) continue
          accepted.push(`${c.source}: „${m.text}“ ${asTyped ? 'getippt' : 'gesprochen'} angenommen`)
        }
        expect(accepted.slice(0, 8), `${accepted.length} von ${tried} angenommen`).toEqual([])
        expect(tried).toBeGreaterThan(50)
      },
      60_000,
    )
  })

  it('Stille: nichts zu sagen', () => {
    expect(makeVariant(calls[0].segments, 'silence', rng)).toEqual({
      kind: 'silence',
      text: '',
      shouldAccept: false,
    })
  })

  it('ohne passendes Segment gibt es keine Variante', () => {
    expect(
      makeVariant([seg('Darkstar', 'addressee'), seg('picture', 'brevity')], 'wrong-number', rng),
    ).toBeNull()
    expect(
      makeVariant([seg('Darkstar', 'addressee'), seg('picture', 'brevity')], 'wrong-callsign', rng),
    ).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// Sprechablauf und Sprechtaste
// ---------------------------------------------------------------------------

const run = (events: SpeechEvent[], from: SpeechState = initialSpeech) =>
  events.reduce(speechReducer, from)
const loud = { type: 'recorded', stats: { durationMs: 1800, peak: 0.4, rms: 0.08 } } as const

describe('Sprechablauf', () => {
  it('bereit → sendet → erkennt → erkannt → gewertet', () => {
    let s = run([{ type: 'press', at: 1000 }])
    expect(s.phase).toBe('sending')
    s = run([{ type: 'release', at: 2800 }], s)
    expect(s).toMatchObject({ phase: 'recognizing', heldMs: 1800 })
    s = run([loud, { type: 'recognized', raw: ' Darkstar, Viper 1-1, checking in.' }], s)
    expect(s.phase).toBe('review')
    expect(s.transcript?.text).toBe('Darkstar, Viper 1-1, checking in.')
    expect(run([{ type: 'accept' }], s).phase).toBe('done')
  })

  it('zu kurz: verworfen, erneutes Drücken startet neu', () => {
    const s = run([
      { type: 'press', at: 0 },
      { type: 'release', at: 200 },
      { type: 'recorded', stats: { durationMs: 500 - 300, peak: 0.3, rms: 0.05 } },
    ])
    expect(s).toMatchObject({ phase: 'discarded', discard: 'too-short' })
    expect(run([{ type: 'press', at: 900 }], s).phase).toBe('sending')
    expect(run([{ type: 'again' }], s).phase).toBe('ready')
  })

  it('Stille erkannt: verworfen', () => {
    const s = run([
      { type: 'press', at: 0 },
      { type: 'release', at: 1500 },
      loud,
      { type: 'recognized', raw: '[BLANK_AUDIO]' },
    ])
    expect(s).toMatchObject({ phase: 'discarded', discard: 'empty' })
  })

  it('„Nicht richtig erkannt?“ zählt als Verwurf – auch erneutes Drücken', () => {
    const review = run([
      { type: 'press', at: 0 },
      { type: 'release', at: 1500 },
      loud,
      { type: 'recognized', raw: 'Viper one one' },
    ])
    expect(run([{ type: 'reject' }], review)).toEqual({ phase: 'ready', rejected: 1 })
    expect(run([{ type: 'press', at: 5000 }], review)).toMatchObject({
      phase: 'sending',
      rejected: 1,
    })
  })

  it('Ereignisse zur falschen Zeit ändern nichts', () => {
    expect(run([{ type: 'release', at: 5 }])).toBe(initialSpeech)
    expect(run([{ type: 'accept' }, { type: 'reject' }, { type: 'recognized', raw: 'x' }])).toBe(
      initialSpeech,
    )
    const sending = run([{ type: 'press', at: 0 }])
    expect(run([{ type: 'press', at: 10 }], sending)).toBe(sending)
    expect(run([{ type: 'failed', error: 'Mikrofon weg' }], sending)).toMatchObject({
      phase: 'error',
      error: 'Mikrofon weg',
    })
  })
})

describe('Sprechtaste', () => {
  const key = (type: 'keydown' | 'keyup', extra: Partial<PttKeyEvent> = {}): PttKeyEvent => ({
    type,
    code: 'Space',
    repeat: false,
    inTextField: false,
    ...extra,
  })

  it('halten: drücken sendet, loslassen beendet, Wiederholung wird geschluckt', () => {
    expect(pttKeyAction(key('keydown'), 'Space', 'hold', false)).toBe('press')
    expect(pttKeyAction(key('keydown', { repeat: true }), 'Space', 'hold', true)).toBe('swallow')
    expect(pttKeyAction(key('keyup'), 'Space', 'hold', true)).toBe('release')
    // keyup ohne Sendung: trotzdem schlucken, sonst löst die Leertaste einen fokussierten Knopf aus
    expect(pttKeyAction(key('keyup'), 'Space', 'hold', false)).toBe('swallow')
  })

  it('umschalten: erster Druck sendet, zweiter beendet', () => {
    expect(pttKeyAction(key('keydown'), 'Space', 'toggle', false)).toBe('press')
    expect(pttKeyAction(key('keyup'), 'Space', 'toggle', true)).toBe('swallow')
    expect(pttKeyAction(key('keydown'), 'Space', 'toggle', true)).toBe('release')
  })

  it('andere Tasten, Textfelder und Tastenkürzel bleiben unberührt', () => {
    expect(pttKeyAction(key('keydown', { code: 'KeyA' }), 'Space', 'hold', false)).toBe('pass')
    expect(pttKeyAction(key('keydown', { inTextField: true }), 'Space', 'hold', false)).toBe('pass')
    expect(pttKeyAction(key('keydown', { ctrlKey: true }), 'Space', 'hold', false)).toBe('pass')
    // Läuft die Sendung schon, beendet das Loslassen sie auch im Textfeld
    expect(pttKeyAction(key('keyup', { inTextField: true }), 'Space', 'hold', true)).toBe('release')
  })

  it('eine Modifikatortaste als Sprechtaste', () => {
    expect(
      pttKeyAction(
        key('keydown', { code: 'ControlRight', ctrlKey: true }),
        'ControlRight',
        'hold',
        false,
      ),
    ).toBe('press')
  })
})
