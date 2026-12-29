/**
 * Klangvergleich für Namen beim Sprechen (Rufzeichen, Stationen, Platznamen). Die Spracherkennung schreibt Namen, die
 * sie nicht kennt, so, wie sie klingen: „Ozen“ oder „ozone“ für Osan, „So San“ für Seosan, „Guangzhou“ für Gwangju,
 * „UZ“, „UC“ oder „Boozy“ für Uzi. Buchstabengenau verglichen fällt das alles durch, obwohl richtig gesprochen wurde.
 *
 * - `soundKey`: ein grober Klangschlüssel – stimmhaft und stimmlos gleich (g/k, d/t, b/p, z/s, v/f), „ch“ und „j“
 *   gleich, jede Vokalgruppe ein Vokal, stummes h weg. Die Umschriften koreanischer Namen (Gunsan/Kunsan,
 *   Cheongju/Chongju, Daegu/Taegu) fallen so zusammen.
 * - Kurze Wörter aus ein bis drei Buchstaben können buchstabiert gehört sein: „UC“ ist „you see“, also Uzi.
 * - `NameSounds.matches`: höchstens ein Unterschied im Schlüssel (kurze Schlüssel unter vier Lauten: keiner) – und
 *   kein anderer bekannter Name klingt gleich nah oder näher. Ein richtig erkannter fremder Name bleibt damit immer
 *   falsch („Seosan“ für Osan), nur Verhörer werden verziehen.
 * - Häufige englische Wörter und Funkwörter (`COMMON_WORDS`, dazu die übrigen Wörter des Funkspruchs) zählen nie als
 *   Name: „this is three one“ ist kein „Uzi three one“, „okay“ kein „Daegu“, „roger“ kein „Rage“.
 */
import { normalizeTokens } from '../phraseology/normalize'

/** Englische Buchstabennamen – so klingt ein buchstabiert geschriebenes Wort („UC“ = „you see“). */
const LETTER_NAMES: Record<string, string> = {
  a: 'ay',
  b: 'bee',
  c: 'see',
  d: 'dee',
  e: 'ee',
  f: 'ef',
  g: 'jee',
  h: 'aych',
  i: 'eye',
  j: 'jay',
  k: 'kay',
  l: 'el',
  m: 'em',
  n: 'en',
  o: 'oh',
  p: 'pee',
  q: 'kyoo',
  r: 'ar',
  s: 'es',
  t: 'tee',
  u: 'yoo',
  v: 'vee',
  w: 'dubbelyoo',
  x: 'ex',
  y: 'wye',
  z: 'zee',
}

/**
 * Häufige englische Wörter, Füllwörter und Funkwörter – sie klingen manchmal wie ein kurzer Name, sind aber keiner. Sie
 * gelten nie als Name nach Klang und werden nicht mit einem Nachbarwort zu einem Namen zusammengezogen.
 */
export const COMMON_WORDS: ReadonlySet<string> = new Set([
  'a',
  'an',
  'the',
  'of',
  'to',
  'for',
  'on',
  'in',
  'at',
  'by',
  'as',
  'is',
  'it',
  'its',
  'if',
  'or',
  'and',
  'but',
  'so',
  'be',
  'am',
  'are',
  'was',
  'were',
  'do',
  'go',
  'no',
  'not',
  'up',
  'us',
  'we',
  'me',
  'my',
  'he',
  'she',
  'you',
  'your',
  'our',
  'they',
  'this',
  'that',
  'these',
  'those',
  'there',
  'here',
  'what',
  'where',
  'who',
  'how',
  'now',
  'then',
  'with',
  'from',
  'into',
  'over',
  'out',
  'off',
  'all',
  'any',
  'one',
  'two',
  'too',
  'say',
  'see',
  'hey',
  'yes',
  'yeah',
  'okay',
  'ok',
  'oh',
  'uh',
  'um',
  'ah',
  'hello',
  'hi',
  'sorry',
  'please',
  'thanks',
  'thank',
  'again',
  'just',
  'still',
  'roger',
  'copy',
  'wilco',
  'affirm',
  'affirmative',
  'negative',
  'ready',
  'right',
  'left',
  'standby',
  'check',
  'tower',
  'ground',
  'traffic',
  'approach',
  'departure',
  'runway',
  'taxi',
  'taxiway',
  'field',
  'hold',
  'short',
  'air',
  'base',
  'final',
  'downwind',
  'upwind',
  'crosswind',
  'pattern',
  'ramp',
  'apron',
  'clear',
  'cleared',
  'request',
])

/** Grober Klangschlüssel eines Worts (nur Buchstaben; leer, wenn keine). */
export function soundKey(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z]/g, '')
  w = w
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/sch/g, 'sh')
    .replace(/tch/g, 'ch')
    .replace(/dg(?=[eiy])/g, 'j')
    // „ch“ und „j“ (Cheongju, Chongju, Gwangju) – als eigener Laut, nicht als s
    .replace(/ch|j/g, 'J')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/x/g, 'ks')
    .replace(/[cqgk]/g, 'k')
    .replace(/z/g, 's')
    .replace(/d/g, 't')
    .replace(/b/g, 'p')
    .replace(/v/g, 'f')
    // w und y als Vokale: „Gwangju“ wie „Guangzhou“, „Ozy“ wie „Ozi“
    .replace(/w/g, 'u')
    .replace(/y/g, 'i')
    .replace(/h/g, '')
    .replace(/[aeiou]+/g, 'a')
  return w.replace(/(.)\1+/g, '$1')
}

/** Schlüssel eines kurzen Worts, als buchstabiert gehört gelesen („uc“ → „yoo see“); sonst keiner. */
function spelledKey(word: string): string | null {
  const w = word.toLowerCase()
  if (!/^[a-z]{1,3}$/.test(w)) return null
  return soundKey([...w].map((c) => LETTER_NAMES[c]).join(''))
}

/** Levenshtein mit Buchstabendrehern (wie in score.ts, hier auf Klangschlüssel). */
function distance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  )
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

/**
 * Abstand eines gehörten Worts zu einem Schlüssel – das Wort wie geschrieben oder (kurz) buchstabiert. Ein bis zwei
 * Buchstaben („UC“, „UZ“) sind fast immer buchstabiert gehört; dort zählt nur diese Lesart.
 */
function heardDistance(key: string, got: string): number {
  const spelled = spelledKey(got)
  if (spelled !== null && got.length <= 2) return distance(key, spelled)
  const plain = distance(key, soundKey(got))
  return spelled === null ? plain : Math.min(plain, distance(key, spelled))
}

/**
 * Erlaubter Abstand: ab vier Lauten einer. Kürzere Schlüssel (Uzi: „asa“) liegen zu nah an zu vielen Wörtern – dort
 * nur der genaue Klang, auch buchstabiert („UZ“, „UC“, „Ozy“).
 */
const allowed = (key: string) => (key.length >= 4 ? 1 : 0)

/** Klangvergleich gegen die bekannten Namen der Inhalte. */
export class NameSounds {
  private readonly keys: Map<string, string>
  private readonly blocked: ReadonlySet<string>

  /**
   * `names`: alle Namen, die als Rufzeichen, Station oder Platz vorkommen (auch mehrteilig, z. B. „Al Dhafra“).
   * `callWords`: die übrigen Wörter des Funkspruchs – auch sie gelten nie als Name nach Klang.
   */
  constructor(names: readonly string[], callWords: Iterable<string> = []) {
    this.keys = new Map()
    for (const name of names) {
      for (const w of normalizeTokens(name))
        if (/^[a-z]{2,}$/.test(w)) this.keys.set(w, soundKey(w))
    }
    this.blocked = new Set([...COMMON_WORDS, ...callWords])
  }

  /** Ein bekannter Name (oder Teil davon) – wird nie mit einem Nachbarn zu einem anderen Namen zusammengezogen. */
  isName(word: string): boolean {
    return this.keys.has(word)
  }

  /** Ein häufiges Wort oder ein Wort des Funkspruchs – zählt nie für sich als Name nach Klang. */
  isCommon(word: string): boolean {
    return this.blocked.has(word)
  }

  /**
   * Klingt `got` wie der erwartete Name `expected` – höchstens ein Unterschied (kurze Namen und `exact`: keiner), kein
   * häufiges Wort, und kein anderer bekannter Name liegt gleich nah oder näher?
   */
  matches(expected: string, got: string, exact = false): boolean {
    const key = soundKey(expected)
    if (!key || !/[a-z]/.test(got) || this.blocked.has(got)) return false
    const d = heardDistance(key, got)
    if (d > (exact ? 0 : allowed(key))) return false
    for (const [name, other] of this.keys) {
      if (name === expected || other === key) continue
      if (heardDistance(other, got) <= d) return false
    }
    return true
  }
}

// ---------------------------------------------------------------------------
// Brevity und Standardwörter
// ---------------------------------------------------------------------------

/** Wörter, die eine Aussage umkehren. Sie zählen nie nach Klang – weder erwartet noch gehört. */
export const NEGATIONS: ReadonlySet<string> = new Set([
  'negative',
  'unable',
  'not',
  'no',
  'cancel',
  'cancelled',
  'canceled',
  'disregard',
  'cannot',
  'cant',
  'dont',
  'never',
])

/**
 * Klangschlüssel für Brevity und Standardwörter – feiner als `soundKey`: Vokale und stimmhaft/stimmlos bleiben
 * erhalten, kosten im Abstand (`termDistance`) aber nur einen halben Fehler. Mit dem groben Schlüssel lägen zu viele der
 * kurzen Funkwörter gleich nah beieinander („booby dop“ wäre so nah an „pop-up“ wie an „bogey dope“). Jede Vokalgruppe
 * zählt als ihr erster Vokal, w und y als Vokal, stummes h fällt weg.
 */
export function termKey(word: string): string {
  const w = word
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/sch/g, 'sh')
    .replace(/tch/g, 'ch')
    .replace(/dg(?=[eiy])/g, 'j')
    .replace(/ch|j/g, 'J')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/x/g, 'ks')
    .replace(/[cq]/g, 'k')
    .replace(/w/g, 'u')
    .replace(/y/g, 'i')
    .replace(/h/g, '')
    .replace(/([aeiou])[aeiou]+/g, '$1')
  return w.replace(/(.)\1+/g, '$1')
}

const isVowel = (c: string) => 'aeiou'.includes(c)
/** Stimmhaft und stimmlos: b/p, d/t, g/k, v/f, z/s. */
const VOICING = new Set(['bp', 'pb', 'dt', 'td', 'gk', 'kg', 'vf', 'fv', 'zs', 'sz'])

/**
 * Abstand zweier `termKey`: ein anderer Konsonant, ein fehlender oder zusätzlicher Konsonant und ein Dreher kosten 1;
 * ein anderer Vokal, stimmhaft statt stimmlos und ein fehlender oder zusätzlicher Vokal ½.
 */
export function termDistance(a: string, b: string): number {
  const gap = (c: string) => (isVowel(c) ? 0.5 : 1)
  const sub = (x: string, y: string) =>
    x === y ? 0 : (isVowel(x) && isVowel(y)) || VOICING.has(x + y) ? 0.5 : 1
  const d: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  )
  for (let i = 1; i <= a.length; i++) d[i][0] = d[i - 1][0] + gap(a[i - 1])
  for (let j = 1; j <= b.length; j++) d[0][j] = d[0][j - 1] + gap(b[j - 1])
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + gap(a[i - 1]),
        d[i][j - 1] + gap(b[j - 1]),
        d[i - 1][j - 1] + sub(a[i - 1], b[j - 1]),
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

/**
 * Erlaubter Abstand für einen ganzen Ausdruck (Wörter aneinandergehängt): unter vier Lauten nur ein halber Fehler (ein
 * anderer Vokal, stimmhaft statt stimmlos), bis sieben einer, ab acht zwei – „booby dop“ liegt zwei neben „bogey dope“.
 */
const allowedTerm = (key: string) => (key.length < 4 ? 0.5 : key.length < 8 ? 1 : 2)

/** Ausdruck mit Klangschlüssel; `group`: Nummer seines Eintrags (Schreibvarianten eines Glossarbegriffs teilen sie). */
type Phrase = { text: string; key: string; group: number }

/** Ein Ausdruck oder eine Gruppe gleichwertiger Schreibweisen („bogey dope“, „bogie dope“). */
export type TermEntry = string | readonly string[]

/** Klangschlüssel je Ausdruck einer Liste – mit Zwischenspeicher je Liste (Glossar und Namen ändern sich nicht). */
const PHRASES = new WeakMap<readonly TermEntry[], Phrase[]>()

function phrasesOf(list: readonly TermEntry[]): Phrase[] {
  const hit = PHRASES.get(list)
  if (hit) return hit
  const out: Phrase[] = []
  list.forEach((entry, group) => {
    for (const t of typeof entry === 'string' ? [entry] : entry) {
      const words = normalizeTokens(t)
      // Ausdrücke mit Zahlen („fox three“) zählen nur genau – sie haben keinen Klangschlüssel
      if (!words.length || !words.every((w) => /^[a-z]+$/.test(w))) continue
      out.push({ text: words.join(' '), key: termKey(words.join('')), group })
    }
  })
  PHRASES.set(list, out)
  return out
}

/**
 * Klangvergleich für Brevity und Standardwörter beim Sprechen. Ihre Menge ist geschlossen (Glossar) – dieselbe Lage wie
 * bei den Namen: „booby dop“ ist ein Verhörer von „bogey dope“, kein anderes Funkwort.
 *
 * - Verglichen wird der ganze Ausdruck: die gehörten Wörter aneinandergehängt gegen den erwarteten Ausdruck, mit dem
 *   feineren Klangschlüssel `termKey`, dem Abstand `termDistance` und der Grenze `allowedTerm`.
 * - Kein anderer Ausdruck darf gleich nah oder näher liegen – weder aus dem Glossar noch ein Name, ein Buchstabierwort
 *   oder ein Wort des Funkspruchs. So bleiben locked/blocked, state/skate und hot/hit getrennt.
 * - Ein richtig erkanntes anderes Wort zählt nie nach Klang: Jedes gehörte Wort ist entweder eines des erwarteten
 *   Ausdrucks oder ein unbekanntes (`known`: kein Funkwort der Inhalte, kein Name, kein häufiges Wort, keine Zahl).
 *   „picture clear“ bleibt also falsch, ebenso „crank right“ für „crank left“.
 * - Verneinungen und Zahlen nie nach Klang – weder im erwarteten Ausdruck noch im Gehörten.
 */
export class TermSounds {
  private readonly rivals: Phrase[][]

  /**
   * `lists`: die geschlossene Menge und alles, was ebenfalls nicht gemeint sein darf (Namen, Buchstabieralphabet, die
   * Wörter des Funkspruchs). `known`: Ist das Wort ein bekanntes (Funkwort, Name, häufiges Wort, Zahl)?
   */
  constructor(
    lists: readonly (readonly TermEntry[])[],
    private readonly known: (word: string) => boolean,
  ) {
    this.rivals = lists.map(phrasesOf)
  }

  /**
   * Abstand der gehörten Wörter zum erwarteten Ausdruck, wenn sie wie er klingen – sonst null. `same`: die übrigen
   * Formulierungen desselben Teils (Wörter mit Leerzeichen). Sie und die Schreibvarianten ihres Eintrags sind keine
   * Konkurrenz.
   */
  distance(
    expected: readonly string[],
    heard: readonly string[],
    same: readonly string[] = [],
  ): number | null {
    if (!expected.length || !heard.length) return null
    const plain = (w: string) => /^[a-z]+$/.test(w) && !NEGATIONS.has(w)
    if (!expected.every(plain) || !heard.every(plain)) return null
    if (heard.some((w) => !expected.includes(w) && this.known(w))) return null
    const key = termKey(expected.join(''))
    const got = termKey(heard.join(''))
    if (!key || !got) return null
    const d = termDistance(key, got)
    if (d > allowedTerm(key)) return null
    const self = new Set([expected.join(' '), ...same])
    for (const list of this.rivals) {
      const own = new Set(list.flatMap((p) => (self.has(p.text) ? [p.group] : [])))
      for (const p of list) {
        if (!own.has(p.group) && termDistance(p.key, got) <= d) return null
      }
    }
    return d
  }
}
