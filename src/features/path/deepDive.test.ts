/**
 * Lektionen zur Vertiefung (`deepDive`) auf dem Ausbildungsweg: „Weiter“ überspringt sie (über den Kern), der Validator
 * prüft die Angabe im Lehrplan. Was der Kern sonst mit ihnen macht: src/core/vertiefung.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../../content'
import {
  EMPTY_PROGRESS,
  lessonAfter,
  lessonDuty,
  type ProgressState,
} from '../../core/progress/progress'
import { miniContentErrors, miniCurriculum } from '../../core/test-fixtures/mini-content'

const index = contentResult.index!
const g2 = index.modules.get('g2')!
const played = { completedAt: '', bestScore: 1, attempts: 1 }
const withLessons = (ids: readonly string[]): ProgressState => ({
  ...EMPTY_PROGRESS,
  lessons: Object.fromEntries(ids.map((id) => [id, played])),
})
// Modul 1 fertig, in Modul 2 bis zur Platzinfo-Lektion und ATIS (m3-l1) gespielt
const before = g2.lessons.slice(0, g2.lessons.indexOf('m3-l1') + 1)
const p = withLessons([...index.modules.get('g1')!.lessons, ...before])

describe('Vertiefung auf dem Ausbildungsweg', () => {
  it('Crew Chief und EOR tragen das Etikett „Vertiefung“, der Overhead nicht', () => {
    expect(lessonDuty(index, 'm3-l2', ['f16'])).toBe('deepDive')
    expect(lessonDuty(index, 'm3-l4', ['f16'])).toBe('deepDive')
    expect(lessonDuty(index, 'g1-overhead', ['f16'])).toBe('aircraft')
  })

  it('„Weiter“ empfiehlt sie nicht – auch nicht, wenn man sie gerade gespielt hat', () => {
    expect(lessonAfter(index, p, 'm3-l1', ['f16'])).toBe('m1-l5')
    expect(lessonAfter(index, p, 'm3-l2', ['f16'])).toBe('m1-l5')
  })
})

describe('Validator: deepDive', () => {
  // Am kleinen Testinhalt (core/test-fixtures/mini-content.ts): Modul „platz“ mit Vertiefung, „extra“ mit einer Lektion nur für Jets
  const errorsWith = (moduleId: string, deepDive: string[]) => {
    const cur = miniCurriculum()
    cur.modules.find((m) => m.id === moduleId)!.deepDive = deepDive
    return miniContentErrors({ 'content/curriculum.yaml': cur })
  }

  it('der Inhalt ist gültig', () => {
    expect(contentResult.errors).toEqual([])
  })

  it('meldet Lektionen außerhalb des Moduls; requiredFor braucht eine Vertiefung nicht', () => {
    expect(errorsWith('platz', ['platz-l3', 'basis-l1'])).toEqual([
      'Modul "platz": deepDive – Lektion "basis-l1" steht nicht in lessons',
    ])
    expect(errorsWith('platz', ['platz-l2'])).toEqual([])
  })

  it('meldet ein Modul, in dem keine Lektion mehr für alle Pflicht ist', () => {
    // Alle Lektionen als Vertiefung (bzw. Vertiefung und requiredFor gemischt) – das Modul wäre nie erledigt
    const message =
      'Modul "extra": Alle Lektionen haben requiredFor oder stehen unter deepDive – mindestens eine muss für alle Pflicht sein'
    const lessons = miniCurriculum().modules.find((m) => m.id === 'extra')!.lessons!
    expect(errorsWith('extra', [...lessons])).toEqual([message])
    expect(errorsWith('extra', ['extra-l1'])).toEqual([message])
    expect(errorsWith('extra', lessons.slice(1))).toEqual([])
  })
})
