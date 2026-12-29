/**
 * Das mitgelieferte Teil-Lexikon (rund 20 KB statt 12,6 MB misaki-Lexika): genau die Einträge, die die Inhalte
 * brauchen. Erzeugt von `scripts/build-lexicon.ts`; `coverage.test.ts` prüft, dass es zu den Inhalten passt.
 * Für Wörter außerhalb der Inhalte (eigenes Rufzeichen) greifen Wortformen, Zusammensetzungen und die
 * Graphem-Regel in `g2p.ts`.
 */
import type { Dialect, Lookup } from './g2p'
import { makeLookup, parseLexiconSubset } from './lexicon'
import subset from './lexicon-subset.tsv?raw'

const parsed = parseLexiconSubset(subset)

/** Einträge des Teil-Lexikons für einen Dialekt. */
export const builtinLexicon = (dialect: Dialect): ReadonlyMap<string, string> => parsed[dialect]

/** Nachschlagen mit den Einträgen von Hand und dem Teil-Lexikon. */
export const builtinLookup = (dialect: Dialect): Lookup => makeLookup(dialect, [parsed[dialect]])
