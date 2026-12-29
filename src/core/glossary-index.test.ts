/**
 * Nachschlagen im Glossar über einen Index statt linear: dieselben Treffer wie die einfache Suche durch die Liste,
 * einmal je Liste gebaut.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import {
  buildGlossary,
  lookupTerm,
  norm,
  termIndex,
  type GlossaryEntry,
  type GlossaryKind,
} from './glossary/glossary'

const index = contentResult.index!
const g = buildGlossary(index.brevity, index.prowords, index.basics)

/** Vergleich: lineare Suche wie früher – erste passende Eintragung in Listenreihenfolge, Brevity vor Standardwort. */
const PRIORITY: GlossaryKind[] = ['brevity', 'proword', 'basic']
function linear(entries: readonly GlossaryEntry[], text: string, kind?: GlossaryKind) {
  const t = norm(text)
  const hits = entries.filter(
    (e) => (!kind || e.kind === kind) && [e.word, ...e.aliases].map(norm).includes(t),
  )
  return hits.sort((a, b) => PRIORITY.indexOf(a.kind) - PRIORITY.indexOf(b.kind))[0]
}

describe('Glossar-Index', () => {
  it('findet für jede Schreibweise und jeden Verweis denselben Eintrag wie die lineare Suche', () => {
    const queries = new Set<string>()
    for (const e of g) {
      queries.add(e.word)
      for (const a of e.aliases) queries.add(a)
      for (const s of e.see) queries.add(s)
    }
    queries.add('gibt es nicht')
    for (const q of queries) {
      expect(lookupTerm(g, q), q).toBe(linear(g, q))
      for (const kind of PRIORITY)
        expect(lookupTerm(g, q, kind), `${q} (${kind})`).toBe(linear(g, q, kind))
    }
  })

  it('wird je Liste einmal gebaut und bei einer gewachsenen Liste neu', () => {
    const list = buildGlossary(index.brevity.slice(0, 5), [])
    const first = termIndex(list)
    expect(termIndex(list)).toBe(first)
    const extra = buildGlossary(index.brevity.slice(5, 6), [])[0]
    list.push(extra)
    expect(termIndex(list)).not.toBe(first)
    expect(lookupTerm(list, extra.word)).toBe(extra)
  })
})
