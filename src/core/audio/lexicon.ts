/**
 * Wörterbuch für die Aussprache: misaki-Lexika (gold vor silver) plus die Einträge von Hand. Die App braucht nicht die
 * vollen Lexika: Das Teil-Lexikon mit den Wörtern der Inhalte liegt im Paket (lexicon-builtin.ts), erzeugt von
 * `npm run lexicon` aus den vollen Lexika (Herkunft und Prüfsummen in scripts/build-lexicon.ts).
 */
import type { Dialect, Lookup } from './g2p'
import { LEXICON_EXTRA } from './lexicon-extra'

/** Ein misaki-Lexikon: Wort → Phoneme, bei mehrdeutigen Wörtern je Wortart (DEFAULT, VERB …). */
export type RawLexicon = Record<string, string | Record<string, string | null> | null>

/** Mehrdeutige Einträge auf eine Aussprache bringen (DEFAULT, sonst die erste). */
export function flattenLexicon(raw: RawLexicon): Map<string, string> {
  const out = new Map<string, string>()
  for (const [word, v] of Object.entries(raw)) {
    if (typeof v === 'string') out.set(word, v)
    else if (v && typeof v === 'object') {
      const p = v.DEFAULT ?? Object.values(v).find((x): x is string => typeof x === 'string')
      if (p) out.set(word, p)
    }
  }
  return out
}

/**
 * Teil-Lexikon (`lexicon-subset.tsv`, erzeugt von `scripts/build-lexicon.ts`): je Zeile Wort, Aussprache US,
 * Aussprache GB, getrennt durch Tabulatoren; eine leere Spalte heißt „für diesen Dialekt nicht gebraucht“.
 * Zeilen mit `#` sind Kommentare (Herkunft und Lizenz).
 */
export function parseLexiconSubset(text: string): Record<Dialect, Map<string, string>> {
  const out: Record<Dialect, Map<string, string>> = { us: new Map(), gb: new Map() }
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue
    const [word, us, gb] = line.split('\t')
    if (us) out.us.set(word, us)
    if (gb) out.gb.set(word, gb)
  }
  return out
}

/** Gegenstück zu `parseLexiconSubset`: sortiert, mit Herkunft und Lizenz im Kopf. */
export function formatLexiconSubset(
  subset: Record<Dialect, ReadonlyMap<string, string>>,
  misakiVersion: string,
): string {
  const words = [...new Set([...subset.us.keys(), ...subset.gb.keys()])].sort((a, b) =>
    a < b ? -1 : a > b ? 1 : 0,
  )
  return [
    '# Teil-Lexikon für die Sprachausgabe – erzeugt von scripts/build-lexicon.ts (npm run lexicon), nicht von Hand ändern.',
    `# Auszug aus den misaki-Lexika (https://github.com/hexgrad/misaki, Stand ${misakiVersion}), Apache-2.0.`,
    '# Spalten: Wort, Aussprache US, Aussprache GB (leer: für diesen Dialekt nicht gebraucht).',
    ...words.map((w) => `${w}\t${subset.us.get(w) ?? ''}\t${subset.gb.get(w) ?? ''}`),
    '',
  ].join('\n')
}

/** Nachschlagen: erst die Einträge von Hand, dann die Lexika in der angegebenen Reihenfolge. */
export function makeLookup(
  dialect: Dialect,
  lexicons: readonly ReadonlyMap<string, string>[],
): Lookup {
  return (word) => {
    const extra = LEXICON_EXTRA[word.toLowerCase()]
    if (extra) return dialect === 'gb' ? (extra.gb ?? extra.us) : extra.us
    for (const lex of lexicons) {
      const p = lex.get(word)
      if (p) return p
    }
    return undefined
  }
}
