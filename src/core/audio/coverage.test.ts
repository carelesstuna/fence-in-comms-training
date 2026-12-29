/**
 * Jedes Wort, das die Inhalte sprechen können, hat eine Aussprache – aus dem mitgelieferten Teil-Lexikon
 * (`lexicon-subset.tsv`), als Wortform oder zusammengesetzt, sonst von Hand in `lexicon-extra.ts`. Buchstabiert
 * werden nur echte Abkürzungen, nach der Schreibung geraten wird nie. Läuft überall, auch in der CI.
 *
 * Liegen die vollen misaki-Lexika lokal (`npm run lexicon` lädt sie), prüft ein zweiter Test, dass das
 * Teil-Lexikon genau zu den Inhalten passt.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contentResult } from '../../content'
import { asrDir } from '../../../scripts/local-dirs'
import {
  buildSubset,
  contentWords,
  loadFullLexicons,
  MISAKI_FILES,
} from '../../../scripts/build-lexicon'
import { wordPhonemes } from './g2p'
import { builtinLexicon, builtinLookup } from './lexicon-builtin'
import { spokenTexts, wordsOf } from './spoken-words'

/** Abkürzungen, die im Funk wirklich buchstabiert werden. */
// prettier-ignore
export const SPELLED_OK = new Set([
  'EPU', 'AB', 'IP', 'CP', 'BP', 'TOT', 'BDA', 'ILS', 'IFR', 'VFR', 'UHF', 'VHF', 'FM', 'AM', 'GCI', 'RTB', 'EWR', 'CAP', 'DME', 'NM', 'IR',
  'HF', 'SAM', 'AAA', 'FAC', 'SEAD', 'TCN', 'ICS', 'ETA', 'RV', 'TACP', 'MSL', 'AGL', 'QNH', 'QFE', 'PAPI', 'NDB', 'VOR', 'MGRS',
  'BMP', 'BTR', 'ZSU', 'GBU', 'AGM', 'CBU', 'SA', 'GPS', 'KLM', 'DF', 'ELT', 'SFO',
])

const index = contentResult.index!

describe('Aussprache aller Inhalte', () => {
  // Dieselben Startwerte wie beim Erzeugen des Teil-Lexikons (die ersten 25 von dessen Durchläufen)
  const words = wordsOf([...spokenTexts(index, 25), ...Object.values(index.callsigns).flat()])

  for (const dialect of ['us', 'gb'] as const) {
    it(`kennt jedes Wort (${dialect.toUpperCase()}) – sonst „npm run lexicon“ oder Eintrag in lexicon-extra.ts`, () => {
      const lookup = builtinLookup(dialect)
      const missing = [...words]
        .filter((w) => {
          const { via } = wordPhonemes(w, lookup, dialect)
          return via === 'graphemes' || (via === 'spelled' && !SPELLED_OK.has(w))
        })
        .sort()
      expect(words.size).toBeGreaterThan(300)
      expect(missing).toEqual([])
    })
  }

  it('das Teil-Lexikon ist klein (nur, was die Inhalte brauchen)', () => {
    expect(builtinLexicon('us').size).toBeGreaterThan(300)
    expect(builtinLexicon('us').size).toBeLessThan(3000)
  })

  const fullDir = join(asrDir(), 'tts')
  const haveFull = Object.values(MISAKI_FILES)
    .flat()
    .every((f) => existsSync(join(fullDir, f.name)))
  it.skipIf(!haveFull)(
    'das Teil-Lexikon ist auf dem Stand der Inhalte (sonst „npm run lexicon“)',
    async () => {
      const subset = buildSubset(contentWords(index), await loadFullLexicons(fullDir))
      for (const dialect of ['us', 'gb'] as const)
        expect(Object.fromEntries(builtinLexicon(dialect))).toEqual(
          Object.fromEntries(subset[dialect]),
        )
    },
    120_000,
  )
})
