/**
 * Teil-Lexikon für die Sprachausgabe: aus den misaki-Lexika (hexgrad/misaki, Apache-2.0; rund 380.000 Einträge,
 * 12,6 MB) nur die Einträge, die die Inhalte wirklich brauchen. Ergebnis: `src/core/audio/lexicon-subset.tsv`
 * (eingecheckt, wenige hundert Zeilen). `coverage.test.ts` prüft in der CI, dass jedes gesprochene Wort darin oder
 * in `lexicon-extra.ts` steht – nach neuen Inhalten sagt der Test, wann dieses Skript fällig ist.
 *
 *   npm run lexicon
 *
 * Die vollen Lexika liegen in `.asr/tts/` (wie bei `npm run fetch-asr -- tts`); fehlen sie, lädt das Skript sie
 * von der festen Quelle und prüft Größe und SHA-256.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ContentIndex } from '../src/core/content/index.ts'
import { wordPhonemes, type Dialect, type Lookup } from '../src/core/audio/g2p.ts'
import {
  flattenLexicon,
  formatLexiconSubset,
  makeLookup,
  type RawLexicon,
} from '../src/core/audio/lexicon.ts'
import { LEXICON_EXTRA } from '../src/core/audio/lexicon-extra.ts'
import { spokenTexts, wordsOf } from '../src/core/audio/spoken-words.ts'
import { loadContentIndex } from './content-files.ts'
import { asrDir } from './local-dirs.ts'

/** Würfeldurchläufe über alle Inhalte; der Aussprache-Test nutzt die ersten 25 davon. */
export const RUNS = 40

const MISAKI_COMMIT = 'fba1236595f2d2bf21d414ba6e57d25256afada3'
const MISAKI = `https://raw.githubusercontent.com/hexgrad/misaki/${MISAKI_COMMIT}/misaki/data`

/** Die vollen Lexika: gold vor silver, je Dialekt. */
export const MISAKI_FILES: Readonly<
  Record<Dialect, readonly { name: string; size: number; sha256: string; url: string }[]>
> = {
  us: [
    {
      name: 'misaki-us_gold.json',
      size: 3_000_469,
      sha256: 'dc414872a49a28ae6c141463d502fd945f3b2fde040484fdc47d00cc4612686f',
      url: `${MISAKI}/us_gold.json`,
    },
    {
      name: 'misaki-us_silver.json',
      size: 3_099_517,
      sha256: 'de8f67be911bb6c659187b4a65fd966b6a30e56350e0f790d763210b053ac475',
      url: `${MISAKI}/us_silver.json`,
    },
  ],
  gb: [
    {
      name: 'misaki-gb_gold.json',
      size: 2_838_552,
      sha256: '29e62f4b60261c88f7f3c2c7811ca3825978948090b72d2b27d565b729282f71',
      url: `${MISAKI}/gb_gold.json`,
    },
    {
      name: 'misaki-gb_silver.json',
      size: 3_663_898,
      sha256: '48131e2d92ccc41655f4543e87e0f938e71463eb5a54be7f0693bb712ebb6bce',
      url: `${MISAKI}/gb_silver.json`,
    },
  ],
}

/**
 * Welche Lexikon-Einträge ein Wort braucht: die Nachschläge, aus denen seine Aussprache am Ende entsteht – bei
 * einem direkten Treffer und bei Wortformen der letzte Treffer, bei zusammengesetzten Wörtern die letzten zwei.
 * Einträge von Hand (`lexicon-extra.ts`) gelten immer und gehören nicht ins Teil-Lexikon.
 */
export function neededEntries(word: string, dialect: Dialect, lookup: Lookup): [string, string][] {
  const hits: [string, string][] = []
  const recording: Lookup = (key) => {
    const p = lookup(key)
    if (p !== undefined) hits.push([key, p])
    return p
  }
  const { via } = wordPhonemes(word, recording, dialect)
  const used =
    via === 'compound' ? hits.slice(-2) : via === 'lexicon' || via === 'morph' ? hits.slice(-1) : []
  return used.filter(([key]) => !LEXICON_EXTRA[key.toLowerCase()])
}

/** Das Teil-Lexikon je Dialekt für eine Wortliste. */
export function buildSubset(
  words: Iterable<string>,
  full: Record<Dialect, Map<string, string>[]>,
): Record<Dialect, Map<string, string>> {
  const out: Record<Dialect, Map<string, string>> = { us: new Map(), gb: new Map() }
  for (const dialect of ['us', 'gb'] as const) {
    const lookup = makeLookup(dialect, full[dialect])
    for (const w of words)
      for (const [key, p] of neededEntries(w, dialect, lookup)) out[dialect].set(key, p)
  }
  return out
}

/** Alle Wörter, die gesprochen werden können: Funksprüche aller Inhalte und alle Rufzeichen der Pools. */
export function contentWords(index: ContentIndex, runs = RUNS): Set<string> {
  return wordsOf([...spokenTexts(index, runs), ...Object.values(index.callsigns).flat()])
}

const sha256 = (buf: Buffer) => createHash('sha256').update(buf).digest('hex')

async function ensureFile(f: (typeof MISAKI_FILES)['us'][number], dir: string): Promise<Buffer> {
  const target = join(dir, f.name)
  if (existsSync(target)) {
    const buf = readFileSync(target)
    if (buf.length === f.size && sha256(buf) === f.sha256) return buf
  }
  console.log(`  lade ${f.name} (${(f.size / 1e6).toFixed(1)} MB)`)
  const res = await fetch(f.url, { redirect: 'follow' })
  if (!res.ok) throw new Error(`${f.url}: HTTP ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length !== f.size || sha256(buf) !== f.sha256)
    throw new Error(`Prüfsumme passt nicht für ${f.name} – verworfen.`)
  mkdirSync(dir, { recursive: true })
  writeFileSync(`${target}.part`, buf)
  renameSync(`${target}.part`, target)
  return buf
}

/** Die vollen misaki-Lexika aus `.asr/tts/` (fehlende werden geladen und geprüft). */
export async function loadFullLexicons(
  dir = join(asrDir(), 'tts'),
): Promise<Record<Dialect, Map<string, string>[]>> {
  const out = { us: [] as Map<string, string>[], gb: [] as Map<string, string>[] }
  for (const dialect of ['us', 'gb'] as const)
    for (const f of MISAKI_FILES[dialect])
      out[dialect].push(
        flattenLexicon(JSON.parse((await ensureFile(f, dir)).toString('utf8')) as RawLexicon),
      )
  return out
}

export const SUBSET_FILE = fileURLToPath(
  new URL('../src/core/audio/lexicon-subset.tsv', import.meta.url),
)

async function main(): Promise<void> {
  const full = await loadFullLexicons()
  const words = contentWords(loadContentIndex())
  const subset = buildSubset(words, full)
  writeFileSync(SUBSET_FILE, formatLexiconSubset(subset, MISAKI_COMMIT.slice(0, 7)), 'utf8')
  console.log(
    `✓ ${words.size} Wörter → ${subset.us.size} Einträge US, ${subset.gb.size} GB in ${SUBSET_FILE}`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
