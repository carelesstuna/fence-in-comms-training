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
  a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'ef', g: 'jee', h: 'aych', i: 'eye', j: 'jay', k: 'kay', l: 'el', m: 'em',
  n: 'en', o: 'oh', p: 'pee', q: 'kyoo', r: 'ar', s: 'es', t: 'tee', u: 'yoo', v: 'vee', w: 'dubbelyoo', x: 'ex', y: 'wye', z: 'zee',
}

/**
 * Häufige englische Wörter, Füllwörter und Funkwörter – sie klingen manchmal wie ein kurzer Name, sind aber keiner. Sie
 * gelten nie als Name nach Klang und werden nicht mit einem Nachbarwort zu einem Namen zusammengezogen.
 */
export const COMMON_WORDS: ReadonlySet<string> = new Set([
  'a', 'an', 'the', 'of', 'to', 'for', 'on', 'in', 'at', 'by', 'as', 'is', 'it', 'its', 'if', 'or', 'and', 'but', 'so',
  'be', 'am', 'are', 'was', 'were', 'do', 'go', 'no', 'not', 'up', 'us', 'we', 'me', 'my', 'he', 'she', 'you', 'your',
  'our', 'they', 'this', 'that', 'these', 'those', 'there', 'here', 'what', 'where', 'who', 'how', 'now', 'then', 'with',
  'from', 'into', 'over', 'out', 'off', 'all', 'any', 'one', 'two', 'too', 'say', 'see', 'hey', 'yes', 'yeah', 'okay',
  'ok', 'oh', 'uh', 'um', 'ah', 'hello', 'hi', 'sorry', 'please', 'thanks', 'thank', 'again', 'just', 'still',
  'roger', 'copy', 'wilco', 'affirm', 'affirmative', 'negative', 'ready', 'right', 'left', 'standby', 'check',
  'tower', 'ground', 'traffic', 'approach', 'departure', 'runway', 'taxi', 'taxiway', 'field', 'hold', 'short', 'air',
  'base', 'final', 'downwind', 'upwind', 'crosswind', 'pattern', 'ramp', 'apron', 'clear', 'cleared', 'request',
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
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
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
      for (const w of normalizeTokens(name)) if (/^[a-z]{2,}$/.test(w)) this.keys.set(w, soundKey(w))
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
