/**
 * Brücke für Vorwissen aus dem deutschen Sprechfunkzeugnis: eine Wissensseite mit der Gegenüberstellung, verlinkt aus
 * den Lektionen, in denen der Unterschied zum ersten Mal zählt.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { findInternalLinks } from './content/parse'

const index = contentResult.index!
const ID = 'wenn-du-bzf-azf-kennst'
const LINK = `/wissen/${ID}`

const lessonText = (id: string) =>
  index.lessons
    .get(id)!
    .steps.flatMap((s) => (s.kind === 'read' ? [s.markdown] : []))
    .join('\n')

describe('Wissensseite „Wenn du BZF/AZF kennst“', () => {
  const topic = index.topics.get(ID)

  it('gibt es, mit Quellen und den drei Teilen: gleich, anders (US-Form), neu (militärisch)', () => {
    expect(topic?.title).toBe('Wenn du BZF/AZF kennst')
    expect(topic!.sources.length).toBeGreaterThan(0)
    for (const h of [
      '## Das bleibt gleich',
      '## Anders: die US-Form der App',
      '## Neu: der militärische Funk',
      '## Wo dir das begegnet',
    ])
      expect(topic!.markdown).toContain(h)
  })

  it('stellt ICAO- und US-Form gegenüber, wie sie die App übt', () => {
    for (const pair of [
      ['„tree“, „fife“', '„three“, „five“'],
      ['„decimal“', '„point“'],
      ['„affirm“', '„affirmative“'],
      ['„QNH“ in Hektopascal', '„altimeter“'],
      ['„identified“', '„radar contact“'],
    ])
      for (const s of pair) expect(topic!.markdown).toContain(s)
  })

  it('verweist auf die passenden Lektionen', () => {
    const lessons = findInternalLinks(topic!.markdown).filter((l) => l.startsWith('/lesson/'))
    for (const id of [
      'm1-l1',
      'm1-l3',
      'm1-l5',
      'm1-l6',
      'm3-l1',
      'g3-funkausfall',
      'm1-l4',
      'm4-l1',
      'm2-l2',
      'g1-overhead',
    ])
      expect(lessons, id).toContain(`/lesson/${id}`)
  })

  it('wird von Modul-Einstiegen, Zahlen, Platzrunde, Standardwörtern und ATIS aus verlinkt', () => {
    for (const id of [
      'm1-l1',
      'm1-l3',
      'g1-runde',
      'm1-l5',
      'm3-l1',
      'm2-l3',
      'm1-l4',
      'g5-freigabe',
      'm4-l3',
    ])
      expect(findInternalLinks(lessonText(id)), id).toContain(LINK)
  })
})
