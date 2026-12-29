import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BUNDLED_DATA, bundledData, EXTRA_TEXTS, missingTexts, packageRoot } from './license-plugin'

describe('Lizenzliste: Paket eines Moduls', () => {
  it.each([
    ['C:/app/node_modules/react-dom/cjs/react-dom.production.js', 'C:/app/node_modules/react-dom'],
    [
      'C:\\app\\node_modules\\@huggingface\\transformers\\dist\\transformers.web.js',
      'C:/app/node_modules/@huggingface/transformers',
    ],
    [
      '\0C:/app/node_modules/zustand/esm/middleware.mjs?commonjs-proxy',
      'C:/app/node_modules/zustand',
    ],
    ['C:/app/node_modules/a/node_modules/b/index.js', 'C:/app/node_modules/a/node_modules/b'],
  ])('%s', (id, root) => {
    expect(packageRoot(id)).toBe(root)
  })

  it('eigene Module gehören zu keinem Paket', () => {
    expect(packageRoot('C:/app/src/main.tsx')).toBeNull()
  })
})

describe('Lizenzliste: Pakete ohne eigenen Lizenztext', () => {
  it('jede Zusatzdatei liegt in third-party-licenses/', () => {
    const files = [
      ...new Set([...Object.values(EXTRA_TEXTS).flat(), ...BUNDLED_DATA.flatMap((d) => d.texts)]),
    ]
    expect(
      files.filter((f) => !existsSync(join(__dirname, '..', 'third-party-licenses', f))),
    ).toEqual([])
  })

  it('der Lizenztext des Teil-Lexikons ist die Apache-2.0', () => {
    const text = readFileSync(
      join(__dirname, '..', 'third-party-licenses', 'misaki-LICENSE.txt'),
      'utf8',
    )
    expect(text).toMatch(/Apache License\s+Version 2\.0, January 2004/)
  })

  it('meldet Pakete ohne Text', () => {
    const list = {
      npm: [{ name: 'a', version: '1.0.0', license: 'MIT', text: 'abc' }],
      cargo: [{ name: 'b', version: '0.1.0', license: 'BSD-3-Clause' }],
    }
    expect(missingTexts(list)).toEqual(['b 0.1.0 (BSD-3-Clause)'])
    expect(
      missingTexts({ ...list, data: [{ name: 'c', version: '1', license: 'Apache-2.0' }] }),
    ).toHaveLength(2)
  })
})

describe('Lizenzliste: Daten aus fremden Quellen im Bundle', () => {
  it('erkennt das Teil-Lexikon der Sprachausgabe am Modulpfad', () => {
    expect(
      bundledData(['C:\\app\\src\\core\\audio\\lexicon-subset.tsv?raw']).map(
        (d) => d.entry.license,
      ),
    ).toEqual(['Apache-2.0'])
    expect(bundledData(['/app/src/core/audio/lexicon-subset.tsv'])).toHaveLength(1)
    expect(
      bundledData(['/app/src/core/audio/lexicon.ts', '/app/node_modules/x/lexicon-subset.tsv.js']),
    ).toEqual([])
  })
})
