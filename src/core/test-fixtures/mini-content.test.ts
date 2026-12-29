/**
 * Der kleine Testinhalt (mini-content.ts) baut fehlerfrei und deckt ab, worauf die Logik- und Validator-Tests bauen.
 */
import { describe, expect, it } from 'vitest'
import { buildMiniContent, miniContentErrors, miniContentFiles, miniIndex } from './mini-content'

describe('Kleiner Testinhalt', () => {
  it('baut ohne Fehler', () => {
    expect(buildMiniContent().errors).toEqual([])
  })

  it('bleibt klein und liegt nur unter content/', () => {
    const files = Object.keys(miniContentFiles())
    expect(files.length).toBeLessThan(30)
    expect(files.every((f) => f.startsWith('content/'))).toBe(true)
  })

  it('hat jede Art von Inhalt mindestens einmal', () => {
    const index = miniIndex()
    expect(new Set(index.curriculum.modules.map((m) => m.group))).toEqual(
      new Set(['core', 'extra', 'ops', 'final']),
    )
    expect(index.curriculum.modules.some((m) => m.status === 'planned')).toBe(true)
    expect(index.curriculum.modules.some((m) => m.deepDive.length > 0)).toBe(true)
    expect(index.curriculum.modules.some((m) => m.placement && m.exam)).toBe(true)
    expect(index.curriculum.ranks.some((r) => r.checkride)).toBe(true)
    expect(index.curriculum.paths).toHaveLength(1)
    for (const kind of ['read', 'drill', 'hangar', 'scenario'] as const) {
      expect(
        [...index.lessons.values()].some((l) => l.steps.some((s) => s.kind === kind)),
        kind,
      ).toBe(true)
    }
    expect([...index.lessons.values()].some((l) => l.requiredFor)).toBe(true)
    expect([...index.drills.values()].some((d) => d.exam)).toBe(true)
    expect(index.exchanges.size).toBeGreaterThan(0)
    expect(index.scenarios.size).toBeGreaterThan(0)
    expect(index.topics.size).toBeGreaterThan(0)
    expect(index.hangar.size).toBeGreaterThan(0)
    expect(index.airfields.some((a) => a.taxiways)).toBe(true)
    expect(index.airfields.some((a) => !a.taxiways)).toBe(true)
  })

  it('Änderungen ersetzen oder ergänzen Dateien, Daten werden zu YAML', () => {
    expect(
      miniContentErrors({
        'content/drills/zz.yaml': [
          { id: 'zz-a', type: 'choice', prompt: 'x', options: ['a', 'b'], answer: 3 },
        ],
      }),
    ).toEqual(['Übung "zz-a": answer 3 liegt außerhalb der Optionen'])
    expect(() => miniIndex({ 'content/drills/zz.yaml': '- id: kaputt' })).toThrow(
      /Testinhalt fehlerhaft/,
    )
    // Die Basis bleibt unverändert
    expect(miniContentFiles()['content/drills/zz.yaml']).toBeUndefined()
  })
})
