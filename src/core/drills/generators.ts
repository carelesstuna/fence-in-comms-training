/**
 * Generatoren für gewürfelte Übungen (type: generated in drills/*.yaml).
 */
import type { GeneratorId } from '../content/schema'
import { t } from '../i18n'
import type { ResolveEnv } from '../random/vars'
import type { Rng } from '../random/rng'
import type { ResolvedDrill } from './types'
import {
  formatAltitude,
  formatFrequency,
  formatHeading,
  formatTime,
  spellDigits,
  spokenAltimeter,
  spokenAltitude,
  spokenAngels,
  spokenCallsign,
  spokenFrequency,
  spokenFuel,
  spokenHeading,
  spokenRunway,
  writtenCallsign,
  formatMgrs,
  spokenMgrs,
  spellLetters,
  spokenWholeNumber,
} from '../phraseology/spoken'
import { isValidLaserCode, rollLaserCode, rollSquare } from '../random/cas'

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
export type Generated = DistributiveOmit<ResolvedDrill, 'id'>

// ---------------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------------

const ONES = [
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
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
]
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

/** Englische Zahlwörter wie im Alltag (das, was man im Funk NICHT sagt): 251 → "two hundred fifty-one". */
export function numberWords(n: number): string {
  if (n < 20) return ONES[n]
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')
  if (n < 1000)
    return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${numberWords(n % 100)}` : ''}`
  return `${numberWords(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${numberWords(n % 1000)}` : ''}`
}

/**
 * Höhe in Alltagsform – bei ATC falsch, ohne „nine“ als eigenes Wort: ab 10.000 ft als ganzes Zahlwort („fifteen thousand
 * five hundred“, so nennt der AWACS Kontakte), darunter in Hundertern („fifty-five hundred“). Volle Tausender unter
 * 10.000 ft klingen als Zahlwort wie die richtige Antwort („five thousand“) – dort steht das Brevity-Wort „angels“.
 */
export function everydayAltitude(ft: number): string {
  const th = Math.floor(ft / 1000)
  const hundreds = Math.round((ft % 1000) / 100)
  if (th >= 10)
    return `${spokenWholeNumber(th)} thousand${hundreds ? ` ${spokenWholeNumber(hundreds)} hundred` : ''}`
  if (hundreds) return `${spokenWholeNumber(th * 10 + hundreds)} hundred`
  return `angels ${spokenAngels(th)}`
}

/** Zahlendreher: die hinterste Stelle, an der zwei verschiedene Nachbarziffern stehen, getauscht – ohne führende Null. */
function transposed(digits: string): string | undefined {
  for (let i = digits.length - 2; i >= 0; i--) {
    if (digits[i] === digits[i + 1] || (i === 0 && digits[1] === '0')) continue
    return digits.slice(0, i) + digits[i + 1] + digits[i] + digits.slice(i + 2)
  }
  return undefined
}

/** Erzeugt plausible Falschwerte durch Ziffernverdreher. */
function mutateWritten(written: string, rng: Rng, count: number): string[] {
  const result = new Set<string>()
  const digitIdx = [...written].map((c, i) => (/\d/.test(c) ? i : -1)).filter((i) => i >= 0)
  for (let attempt = 0; attempt < 60 && result.size < count; attempt++) {
    const chars = [...written]
    const mode = rng.int(0, 1)
    if (mode === 0 && digitIdx.length > 1) {
      const k = rng.int(0, digitIdx.length - 2)
      const [a, b] = [digitIdx[k], digitIdx[k + 1]]
      ;[chars[a], chars[b]] = [chars[b], chars[a]]
    } else {
      const i = rng.pick(digitIdx)
      chars[i] = String((Number(chars[i]) + rng.int(1, 9)) % 10)
    }
    const v = chars.join('')
    if (v !== written && !(digitIdx[0] === 0 && v.startsWith('0') && !written.startsWith('0')))
      result.add(v)
  }
  return [...result]
}

function choice(
  rng: Rng,
  prompt: string,
  correct: string,
  wrong: string[],
  explain: string,
  mono = true,
): Generated {
  const unique = [...new Set(wrong.filter((w) => w !== correct))].slice(0, 3)
  const options = rng.shuffle([correct, ...unique])
  return {
    kind: 'choice',
    prompt,
    options,
    correct: [options.indexOf(correct)],
    multi: false,
    explain,
    mono,
  }
}

// ---------------------------------------------------------------------------
// Zahlen
// ---------------------------------------------------------------------------

/** Zahlenarten, die ohne Angabe gewürfelt werden (Modul 1). */
const BASIC_KINDS = [
  'heading',
  'altitude',
  'angels',
  'uhf',
  'altimeter',
  'fuel',
  'time',
  'runway',
] as const
/** Zahlenarten des CAS-Moduls – nur auf ausdrücklichen Wunsch (`params: { kind: lasercode }`). */
const CAS_KINDS = ['lasercode', 'elevation', 'nm', 'mgrs'] as const
export const NUMBER_KINDS = [...BASIC_KINDS, ...CAS_KINDS] as const
type NumberKind = (typeof NUMBER_KINDS)[number]

interface NumberCase {
  /** Wie die Aufgabe den Wert zeigt (Oberflächentext), z. B. "Kurs 090°". */
  label: string
  /** Geschriebener Wert, z. B. "090". */
  written: string
  /** Richtige Funkform. */
  spoken: string
  /**
   * Falsche, aber plausible Funkformen, die selbst die Ausspracheregeln einhalten („niner“, nie „nine“ allein). Die
   * ersten drei, die sich von der richtigen und voneinander unterscheiden, werden Optionen; weitere Einträge sind Ersatz,
   * falls eine Form bei einem Wert mit der richtigen zusammenfällt.
   */
  wrongSpoken: string[]
  /** Funkform eines geschriebenen Werts (für Falschoptionen beim Hören). */
  toSpoken: (written: string) => string
  rule: string
  /**
   * Gibt es den geschriebenen Wert überhaupt (Kurs 001–360, Piste 01–36, Uhrzeit bis 23:59 …)? Falschwerte beim Hören
   * kommen bevorzugt aus gültigen Werten – „Piste 37“ schließt man sonst ohne Hinhören aus.
   */
  valid?: (written: string) => boolean
}

function numberCase(kind: NumberKind, rng: Rng): NumberCase {
  switch (kind) {
    case 'heading': {
      const h = rng.int(1, 35) * 10
      const w = formatHeading(h)
      return {
        label: t('feedback.number.heading', w),
        written: w,
        spoken: `heading ${spokenHeading(h)}`,
        wrongSpoken: [
          `heading ${spokenWholeNumber(h)}`,
          `heading ${h >= 100 ? spellDigits(w.slice(0, 2)) : spellDigits(String(h))}`,
          `heading ${spellDigits(w.split('').reverse().join(''))}`,
          `heading ${spokenHeading(h + 10)}`,
        ],
        toSpoken: (x) => `heading ${spellDigits(x)}`,
        rule: t('feedback.number.headingRule'),
        valid: (x) => /^\d{3}$/.test(x) && Number(x) >= 1 && Number(x) <= 360,
      }
    }
    case 'altitude': {
      // Unter 18.000 ft: darüber spricht man mit ATC Flight Levels (in den USA ab FL180, anderswo schon tiefer)
      const ft = rng.int(2, 17) * 1000 + (rng.chance(0.4) ? 500 : 0)
      return {
        label: t('feedback.number.altitude', formatAltitude(ft)),
        written: formatAltitude(ft),
        spoken: spokenAltitude(ft),
        wrongSpoken: [everydayAltitude(ft), spellDigits(String(ft)), spokenAltitude(ft + 1000)],
        toSpoken: (x) => spokenAltitude(Number(x.replace(/,/g, ''))),
        rule: t('feedback.number.altitudeRule'),
        // wie die Aufgabe selbst: volle Hunderter unter 18.000 ft
        valid: (x) => {
          const n = Number(x.replace(/,/g, ''))
          return n >= 1000 && n < 18000 && n % 100 === 0
        },
      }
    }
    case 'angels': {
      const a = rng.int(10, 35)
      return {
        label: t('feedback.number.angels', formatAltitude(a * 1000)),
        written: String(a),
        spoken: `angels ${spokenAngels(a)}`,
        wrongSpoken: [
          `angels ${spokenAngels(a)} thousand`,
          `angels ${spokenWholeNumber(a)}`,
          `angels ${spokenAngels(a)} zero zero zero`,
        ],
        toSpoken: (x) => `angels ${spellDigits(x)}`,
        rule: t('feedback.number.angelsRule'),
      }
    }
    case 'uhf': {
      const base = rng.int(225, 399)
      const dec = rng.pick([0, 0.1, 0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8])
      const f = base + dec
      const w = formatFrequency(f)
      const decPart = w.split('.')[1]
      return {
        label: t('feedback.number.frequency', w),
        written: w,
        spoken: spokenFrequency(f),
        wrongSpoken: [
          `${spokenWholeNumber(base)} point ${spokenWholeNumber(Number(decPart))}`,
          spellDigits(w.replace('.', '')),
          `${spellDigits(String(base))} and ${spellDigits(decPart)}`,
        ],
        toSpoken: (x) => spellDigits(x),
        rule: t('feedback.number.frequencyRule'),
        // militärisches UHF-Band
        valid: (x) => Number(x) >= 225 && Number(x) < 400,
      }
    }
    case 'altimeter': {
      const inHg = rng.int(2970, 3030) / 100
      const w = inHg.toFixed(2)
      const [a, b] = w.split('.')
      return {
        label: t('feedback.number.altimeter', w),
        written: w,
        spoken: `altimeter ${spokenAltimeter(inHg)}`,
        wrongSpoken: [
          `altimeter ${spokenWholeNumber(Number(a))} ${spokenWholeNumber(Number(b))}`,
          `altimeter ${spellDigits(w)}`,
          `altimeter ${spellDigits(a)}`,
        ],
        toSpoken: (x) => `altimeter ${spellDigits(x.replace('.', ''))}`,
        rule: t('feedback.number.altimeterRule'),
        valid: (x) => Number(x) >= 28 && Number(x) <= 31,
      }
    }
    case 'fuel': {
      const x = rng.int(20, 99) / 10
      const w = x.toFixed(1)
      const [a, b] = w.split('.')
      return {
        label: t('feedback.number.fuel', w),
        written: w,
        spoken: `state ${spokenFuel(x)}`,
        wrongSpoken: [
          `state ${spokenWholeNumber(Number(a + b))}`,
          a !== b ? `state ${spellDigits(`${b}.${a}`)}` : `state ${spellDigits(a + b)}`,
          `state ${spellDigits(String(Math.round(x * 1000)))}`,
        ],
        toSpoken: (y) => `state ${spellDigits(y)}`,
        rule: t('feedback.number.fuelRule'),
      }
    }
    case 'time': {
      const hh = rng.int(1, 23)
      const mm = rng.int(1, 11) * 5
      const w = formatTime(hh, mm)
      return {
        label: t('feedback.number.time', w.slice(0, 2), w.slice(2)),
        written: w,
        spoken: `${spellDigits(w)} zulu`,
        wrongSpoken: [
          `${spokenWholeNumber(hh)} ${spokenWholeNumber(mm)} zulu`,
          `${spellDigits(w.slice(0, 3))} zulu`,
          `${spellDigits(w)} hours`,
        ],
        toSpoken: (x) => `${spellDigits(x)} zulu`,
        rule: t('feedback.number.timeRule'),
        valid: (x) => Number(x.slice(0, 2)) < 24 && Number(x.slice(2)) < 60,
      }
    }
    case 'runway': {
      const r = String(rng.int(1, 36)).padStart(2, '0')
      const side = rng.pick(['', '', 'L', 'R'])
      const w = r + side
      const sideWord = side ? ` ${side === 'L' ? 'left' : 'right'}` : ''
      const reversed = r.split('').reverse().join('') + side
      // Gegenrichtung: 18 weiter, links wird rechts
      const reciprocal =
        String(((Number(r) + 17) % 36) + 1).padStart(2, '0') +
        (side === 'L' ? 'R' : side === 'R' ? 'L' : '')
      return {
        label: t('feedback.number.runway', w),
        written: w,
        spoken: `runway ${spokenRunway(w)}`,
        wrongSpoken: [
          `runway ${spokenWholeNumber(Number(r))}${sideWord}`,
          // bei 11, 22, 33 gleich der richtigen Antwort – dann rückt die Gegenrichtung nach
          `runway ${spokenRunway(reversed)}`,
          `runway ${spellDigits(r)} zero${sideWord}`,
          `runway ${spokenRunway(reciprocal)}`,
        ],
        toSpoken: (x) => `runway ${spokenRunway(x)}`,
        rule: t('feedback.number.runwayRule'),
        valid: (x) => /^(0[1-9]|[12]\d|3[0-6])[LRC]?$/.test(x),
      }
    }
    case 'lasercode': {
      const code = rollLaserCode(rng)
      return {
        label: t('feedback.number.laserCode', code),
        written: code,
        spoken: `laser ${spellDigits(code)}`,
        wrongSpoken: [
          `laser ${spokenWholeNumber(Number(code.slice(0, 2)))} ${spokenWholeNumber(Number(code.slice(2)))}`,
          `laser ${spokenWholeNumber(Number(code))}`,
          `laser ${spellDigits(code.slice(0, 2))} ${spokenWholeNumber(Number(code.slice(2)))}`,
        ],
        toSpoken: (x) => `laser ${spellDigits(x)}`,
        rule: t('feedback.number.laserCodeRule'),
        valid: isValidLaserCode,
      }
    }
    case 'elevation': {
      const ft = rng.int(1, 160) * 50 + rng.pick([0, 0, 5, 10, 25])
      const w = String(ft)
      return {
        label: t('feedback.number.elevation', w),
        written: w,
        spoken: `${spellDigits(w)} feet`,
        wrongSpoken: [
          `${spokenWholeNumber(ft)} feet`,
          // Höhenform wie bei ATC (auf Hunderter gerundet); bei vollen Hundertern gleich dem ganzen Zahlwort
          `${spokenAltitude(Math.round(ft / 100) * 100)} feet`,
          `${spellDigits(w)} meters`,
          // Ersatz: ein Zahlendreher
          `${spellDigits(transposed(w) ?? String(ft + 100))} feet`,
        ],
        toSpoken: (x) => `${spellDigits(x)} feet`,
        rule: t('feedback.number.elevationRule'),
      }
    }
    case 'nm': {
      const nm = rng.int(50, 150) / 10
      const w = nm.toFixed(1)
      const [a, b] = w.split('.')
      return {
        label: t('feedback.number.distance', w),
        written: w,
        spoken: spellDigits(w),
        wrongSpoken: [
          // unter 10 NM gleich der richtigen Antwort – dann rückt die ganze Zahl ohne „point“ nach
          `${spokenWholeNumber(Number(a))} point ${spokenWholeNumber(Number(b))}`,
          spellDigits(w.replace('.', '')),
          `${spellDigits(w)} kilometers`,
          spokenWholeNumber(Number(a + b)),
        ],
        toSpoken: (x) => spellDigits(x),
        rule: t('feedback.number.distanceRule'),
      }
    }
    case 'mgrs': {
      const square = rollSquare(rng)
      const digits = Array.from({ length: 8 }, () => String(rng.int(0, 9))).join('')
      const w = formatMgrs(square, digits)
      return {
        label: t('feedback.number.grid', w),
        written: w,
        spoken: spokenMgrs(square, digits),
        wrongSpoken: [
          `${square} ${spellDigits(digits)}`,
          `${spellLetters(square)} ${spokenWholeNumber(Number(digits.slice(0, 4)))}, ${spokenWholeNumber(Number(digits.slice(4)))}`,
          // bei zwei gleichen Buchstaben gleich der richtigen Antwort – dann rücken die Ersatzformen nach
          `${spellLetters(square[1] + square[0])} ${spellDigits(digits)}`,
          `${spellLetters(square)} ${spellDigits(digits.slice(4) + digits.slice(0, 4))}`,
          `${spellLetters(square)} ${spellDigits(digits.slice(0, 7) + String((Number(digits[7]) + 1) % 10))}`,
        ],
        toSpoken: (x) => spokenMgrs(x.slice(0, 2), x.slice(2).replace(/\s/g, '')),
        rule: t('feedback.number.gridRule'),
      }
    }
  }
}

function pickKind(params: Record<string, unknown>, rng: Rng): NumberKind {
  const k = params.kind
  if (typeof k === 'string' && (NUMBER_KINDS as readonly string[]).includes(k))
    return k as NumberKind
  if (Array.isArray(k)) {
    const allowed = k.filter((x): x is NumberKind =>
      (NUMBER_KINDS as readonly string[]).includes(x as string),
    )
    if (allowed.length) return rng.pick(allowed)
  }
  return rng.pick(BASIC_KINDS)
}

/** Ungültiger Laser-Code, der wie ein gültiger aussieht (eine 0 oder 9, zweite Ziffer 8, erste Ziffer nicht 1). */
function invalidLaserCode(rng: Rng): string {
  const c = [...rollLaserCode(rng)]
  const how = rng.int(0, 3)
  if (how === 0) c[rng.int(1, 3)] = rng.pick(['0', '9'])
  else if (how === 1) c[1] = rng.pick(['8', '9'])
  else if (how === 2) c[0] = rng.pick(['2', '3'])
  else c[rng.int(2, 3)] = '9'
  const code = c.join('')
  return isValidLaserCode(code) ? `${code.slice(0, 3)}9` : code
}

// ---------------------------------------------------------------------------
// Generatoren
// ---------------------------------------------------------------------------

/**
 * Ablenker für Alphabet-Fragen: Wörter mit demselben Anfangsbuchstaben aus älteren bzw. anderen
 * Buchstabiertafeln (Alphabet der Alliierten im Zweiten Weltkrieg, deutsche Tafel, Städte-Alphabet von 1932).
 */
const SAME_LETTER: Record<string, string[]> = {
  A: ['Able', 'Anton', 'Amsterdam'],
  B: ['Baker', 'Berta', 'Baltimore'],
  C: ['Caesar', 'Casablanca', 'Coca'],
  D: ['Dog', 'Dora', 'Denmark'],
  E: ['Easy', 'Emil', 'Edison'],
  F: ['Fox', 'Friedrich', 'Florida'],
  G: ['George', 'Gustav', 'Gallipoli'],
  H: ['How', 'Heinrich', 'Havana'],
  I: ['Item', 'Ida', 'Italia'],
  J: ['Jig', 'Julius', 'Jerusalem'],
  K: ['King', 'Kaufmann', 'Kilogramme'],
  L: ['Love', 'Ludwig', 'Liverpool'],
  M: ['Martha', 'Madagascar', 'Metro'],
  N: ['Nan', 'Nordpol', 'New York'],
  O: ['Oboe', 'Otto', 'Oslo'],
  P: ['Peter', 'Paula', 'Paris'],
  Q: ['Queen', 'Quelle', 'Quintal'],
  R: ['Roger', 'Richard', 'Roma'],
  S: ['Sugar', 'Samuel', 'Santiago'],
  T: ['Tare', 'Theodor', 'Tripoli'],
  U: ['Uncle', 'Ulrich', 'Upsala'],
  V: ['Valencia', 'Venus', 'Vienna'],
  W: ['William', 'Wilhelm', 'Washington'],
  X: ['Xanthippe', 'Xylophone', 'Xerxes'],
  Y: ['Yoke', 'Ypsilon', 'Yokohama'],
  Z: ['Zebra', 'Zacharias', 'Zurich'],
}

export function runGenerator(
  id: GeneratorId,
  params: Record<string, unknown>,
  env: ResolveEnv,
): Generated {
  const { rng, content } = env
  const letters = content.phonetic.letters

  switch (id) {
    case 'phonetic-letter-to-word': {
      const l = rng.pick(letters)
      // Ablenker mit demselben Anfangsbuchstaben – sonst verrät der Buchstabe die Antwort
      const similar = (SAME_LETTER[l.letter] ?? []).filter(
        (w) => w.toLowerCase() !== l.word.toLowerCase(),
      )
      const wrong =
        similar.length >= 3
          ? rng.sample(similar, 3)
          : rng
              .sample(
                letters.filter((x) => x !== l),
                3,
              )
              .map((x) => x.word)
      return choice(
        rng,
        t('feedback.generated.letterToWord', l.letter),
        l.word,
        wrong,
        t('feedback.generated.letterToWordExplain', l.letter, l.word, l.say),
      )
    }
    case 'phonetic-word-to-letter': {
      const l = rng.pick(letters)
      const wrong = rng
        .sample(
          letters.filter((x) => x !== l),
          3,
        )
        .map((x) => x.letter)
      return choice(
        rng,
        t('feedback.generated.wordToLetter', l.word),
        l.letter,
        wrong,
        t('feedback.generated.wordToLetterExplain', l.word, l.letter),
      )
    }
    case 'phonetic-spell': {
      const sources: { word: string; name: string; from: 'icao' | 'callsign' }[] = [
        ...content.airfields
          .filter((a) => a.icao)
          .map((a) => ({ word: a.icao!, name: a.name, from: 'icao' as const })),
        ...Object.values(content.callsigns)
          .flat()
          .filter((c) => c.length <= 6)
          .map((c) => ({ word: c.toUpperCase(), name: c, from: 'callsign' as const })),
      ]
      const s = rng.pick(sources)
      const words = [...s.word].map((ch) => letters.find((l) => l.letter === ch)?.word ?? ch)
      const answer = words.join(' ')
      return {
        kind: 'input',
        prompt: t(
          s.from === 'icao' ? 'feedback.generated.spellIcao' : 'feedback.generated.spellCallsign',
          s.word,
          s.name,
        ),
        accept: [answer],
        placeholder: t('feedback.generated.spellPlaceholder'),
        hint: t('feedback.generated.spellHint', s.word.length),
        explain: t('feedback.solution.answerIs', answer),
      }
    }
    case 'number-to-spoken': {
      const c = numberCase(pickKind(params, rng), rng)
      return choice(
        rng,
        t('feedback.generated.numberToSpoken', c.label),
        c.spoken,
        c.wrongSpoken,
        c.rule,
      )
    }
    case 'spoken-to-number': {
      const c = numberCase(pickKind(params, rng), rng)
      // Gültige Falschwerte zuerst; reichen sie nicht, füllen andere Zahlendreher auf
      const mutated = mutateWritten(c.written, rng, 24)
      const wrong = [...(c.valid ? mutated.filter(c.valid) : mutated), ...mutated]
      return choice(
        rng,
        t('feedback.generated.spokenToNumber', c.spoken),
        c.written,
        wrong,
        t('feedback.generated.spokenToNumberExplain', c.rule, c.written),
      )
    }
    case 'lasercode-valid': {
      const correct = rollLaserCode(rng)
      const wrong = new Set<string>()
      while (wrong.size < 3) {
        const c = invalidLaserCode(rng)
        if (c !== correct) wrong.add(c)
      }
      return choice(
        rng,
        t('feedback.generated.laserCode'),
        correct,
        [...wrong],
        t('feedback.generated.laserCodeExplain', correct),
      )
    }
    case 'mgrs-spoken-to-text': {
      const square = rollSquare(rng)
      const digits = Array.from({ length: 8 }, () => String(rng.int(0, 9))).join('')
      const answer = formatMgrs(square, digits)
      return {
        kind: 'input',
        prompt: t('feedback.generated.grid', spokenMgrs(square, digits)),
        accept: [answer, `${square}${digits}`, `${spellLetters(square)} ${digits}`],
        placeholder: t('feedback.generated.gridPlaceholder'),
        hint: t('feedback.generated.gridHint'),
        explain: t('feedback.generated.gridExplain', answer),
      }
    }
    case 'flight-position': {
      const name = rng.pick(content.callsigns.fighter ?? Object.values(content.callsigns)[0])
      const flight = rng.int(1, 9)
      const pos = rng.int(1, 4)
      // Ohne Nummer in Klammern – sonst verrät die Antwort sich selbst (die Nummer steht im Rufzeichen)
      const roles = [
        t('feedback.generated.flightLead'),
        t('feedback.generated.flightLeadWingman'),
        t('feedback.generated.elementLead'),
        t('feedback.generated.elementLeadWingman'),
      ]
      return {
        kind: 'choice',
        prompt: t(
          'feedback.generated.flightPosition',
          writtenCallsign(name, flight, pos),
          spokenCallsign(name, flight, pos),
        ),
        options: roles,
        correct: [pos - 1],
        multi: false,
        explain: t('feedback.generated.flightPositionExplain', writtenCallsign(name, flight), pos),
      }
    }
  }
}

/** Für Tests: alle Generatoren. */
export const ALL_GENERATORS: GeneratorId[] = [
  'phonetic-letter-to-word',
  'phonetic-word-to-letter',
  'phonetic-spell',
  'number-to-spoken',
  'spoken-to-number',
  'flight-position',
  'lasercode-valid',
  'mgrs-spoken-to-text',
]
