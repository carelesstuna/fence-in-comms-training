import { describe, expect, it } from 'vitest'
import { phonemize, type Lookup } from '../src/core/audio/g2p'
import { formatLexiconSubset, makeLookup, parseLexiconSubset } from '../src/core/audio/lexicon'
import { buildSubset, neededEntries } from './build-lexicon'

/** Ein kleines „volles“ Lexikon mit Schreibvarianten, Wortstämmen und Wortteilen. */
const FULL_US = new Map([
  ['Viper', 'vˈIpəɹ'],
  ['clear', 'klˈɪɹ'],
  ['dark', 'dˈɑɹk'],
  ['star', 'stˈɑɹ'],
  ['stars', 'stˈɑɹz'],
  ['box', 'bˈɑks'],
  ['tower', 'tˈWəɹ'],
  ['towel', 'tˈWəl'],
  ['unused', 'ʌnjˈuzd'],
])
const FULL_GB = new Map([...FULL_US].map(([k, v]) => [k, v.replace('ɹ', '')]))

describe('Teil-Lexikon', () => {
  it('nimmt je Wort nur die Einträge, aus denen seine Aussprache entsteht', () => {
    const lookup: Lookup = makeLookup('us', [FULL_US])
    expect(neededEntries('viper', 'us', lookup)).toEqual([['Viper', 'vˈIpəɹ']])
    expect(neededEntries('cleared', 'us', lookup)).toEqual([['clear', 'klˈɪɹ']])
    expect(neededEntries('Darkstar', 'us', lookup)).toEqual([
      ['dark', 'dˈɑɹk'],
      ['star', 'stˈɑɹ'],
    ])
    // Einträge von Hand (lexicon-extra.ts) und Unbekanntes brauchen nichts
    expect(neededEntries('niner', 'us', lookup)).toEqual([])
    expect(neededEntries('Mozdok', 'us', lookup)).toEqual([])
  })

  it('spricht jedes Wort genauso wie mit den vollen Lexika', () => {
    const words = ['Viper', 'cleared', 'Darkstar', 'boxes', 'tower', 'stars', 'niner', 'Mozdok']
    const subset = buildSubset(words, { us: [FULL_US], gb: [FULL_GB] })
    expect([...subset.us.keys()].sort()).toEqual([
      'Viper',
      'box',
      'clear',
      'dark',
      'star',
      'stars',
      'tower',
    ])
    for (const d of ['us', 'gb'] as const) {
      const full = phonemize(words.join(' '), makeLookup(d, [d === 'us' ? FULL_US : FULL_GB]), d)
      expect(phonemize(words.join(' '), makeLookup(d, [subset[d]]), d)).toBe(full)
    }
  })

  it('schreibt und liest die Datei verlustfrei', () => {
    const subset = {
      us: new Map([
        ['b', 'bˈi'],
        ['A', 'ˈA'],
      ]),
      gb: new Map([['b', 'bˈiː']]),
    }
    const text = formatLexiconSubset(subset, 'abc1234')
    expect(text.split('\n').filter((l) => !l.startsWith('#'))).toEqual([
      'A\tˈA\t',
      'b\tbˈi\tbˈiː',
      '',
    ])
    expect(text).toContain('Apache-2.0')
    expect(parseLexiconSubset(text)).toEqual(subset)
    expect(parseLexiconSubset(text.replace(/\n/g, '\r\n'))).toEqual(subset)
  })
})
