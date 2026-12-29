/** Schreibweisen des Deutschen, die mehrere Texte des Katalogs brauchen: Aufzählungen und Zahlen. */

/** „A, B und C“ – `word` steht vor dem letzten Glied („und“, „oder“). */
export function joinList(items: readonly string[], word = 'und'): string {
  return items.length > 1
    ? `${items.slice(0, -1).join(', ')} ${word} ${items[items.length - 1]}`
    : items.join('')
}

/** Jedes Glied in Anführungszeichen. */
export const quoted = (items: readonly string[]): string[] => items.map((s) => `„${s}“`)

/**
 * Zahl in englischer Schreibweise: Tausender mit Komma („15,000“, „1,234.5“) oder Dezimalpunkt („260.0“, „0.85“). Ein
 * Satzzeichen danach gehört nicht dazu („auf 260.0.“, „15,000, dann“).
 */
const ENGLISH_NUMBER_RE = /(?<!\d|\d[.,])(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d+)(?![.,]?\d)/g

/**
 * Zahlen in deutscher Schreibweise: Tausenderpunkt und Dezimalkomma („15,000“ → „15.000“, „260.0“ → „260,0“).
 * Mehrteilige Nummern wie „4.38.2“ bleiben, Wörter ebenso.
 */
export function germanNumbers(text: string): string {
  return text.replace(ENGLISH_NUMBER_RE, (n) => n.replace(/[.,]/g, (c) => (c === ',' ? '.' : ',')))
}
