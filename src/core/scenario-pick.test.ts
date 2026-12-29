/**
 * Szenario-Seite mit Auswahl (::scenario{pick=a,b,c}): Der Parser merkt sich die Liste, der Validator prüft jedes
 * Szenario, und id und pick zusammen sind ein Fehler. Der Lektionsspieler würfelt daraus je Durchlauf eines.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { miniContentErrors, miniCurriculum } from './test-fixtures/mini-content'

const index = contentResult.index!

/** Zusätzliche Lektion im kleinen Testinhalt (test-fixtures/mini-content.ts); dort gibt es nur das Szenario platz-s1. */
function withLesson(body: string) {
  const cur = miniCurriculum()
  const ziel = cur.modules.find((m) => m.id === 'ziel')!
  ziel.lessons = [...(ziel.lessons ?? []), 'zz-pick']
  return miniContentErrors({
    'content/curriculum.yaml': cur,
    'content/lessons/ziel/99-zz.md': `---\nid: zz-pick\nmodule: ziel\norder: 99\ntitle: T\nsummary: S\nminutes: 1\nxp: 1\n---\n\n## A\n\nText\n\n---\n\n${body}\n`,
  })
}

describe('::scenario{pick=…}', () => {
  it('der Checkride von Modul 3 würfelt aus vier Notlagen', () => {
    const step = index.lessons.get('g3-checkride')!.steps.find((s) => s.kind === 'scenario')
    expect(step).toMatchObject({ kind: 'scenario', scenarioId: 'g3-s1-treibstoff' })
    expect(step?.kind === 'scenario' && step.pick).toEqual([
      'g3-s1-treibstoff',
      'g3-s2-funkausfall',
      'g3-s3-triebwerk',
      'g3-s4-relais',
    ])
  })

  it('meldet unbekannte Szenarien und id zusammen mit pick', () => {
    expect(withLesson('::scenario{pick=platz-s1}')).toEqual([])
    expect(withLesson('::scenario{pick=platz-s1,gibt-es-nicht}').join('\n')).toContain(
      'Szenario "gibt-es-nicht" existiert nicht',
    )
    expect(withLesson('::scenario{id=platz-s1 pick=platz-s1}').join('\n')).toContain(
      'entweder id oder pick',
    )
  })
})
