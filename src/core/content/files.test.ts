import { describe, expect, it } from 'vitest'
import { contentFileKind, contentPath, isContentFile } from './files'
import { rawContent } from './test-files'
import { buildMiniContent } from '../test-fixtures/mini-content'
import { readContentFiles } from '../../../scripts/content-files'

describe('Dateierkennung für Inhalte', () => {
  it('.yaml und .md sind Inhalt, README.md in jedem Ordner und versteckte Dateien sind Doku', () => {
    expect(contentFileKind('content/drills/g1.yaml')).toBe('content')
    expect(contentFileKind('content/lessons/g1/01-aufbau-funkspruch.md')).toBe('content')
    expect(contentFileKind('content/README.md')).toBe('doc')
    expect(contentFileKind('content/lessons/g1/README.md')).toBe('doc')
    expect(contentFileKind('/content/drills/.gitkeep')).toBe('doc')
    expect(contentFileKind('content/drills/zz.yml')).toBe('unknown')
    expect(contentFileKind('content/lessons/g1/entwurf.txt')).toBe('unknown')
    expect(isContentFile('content/lessons/g1/README.md')).toBe(false)
  })

  it('Pfade aus Vite, Node und Windows landen alle bei content/…', () => {
    expect(contentPath('/content/drills/g1.yaml')).toBe('content/drills/g1.yaml')
    expect(contentPath('content/drills/g1.yaml')).toBe('content/drills/g1.yaml')
    expect(contentPath('C:\\projekt\\content\\drills\\g1.yaml')).toBe('content/drills/g1.yaml')
    expect(contentPath('src/core/x.ts')).toBeNull()
  })

  it('der Testhelfer liefert dieselben Dateien wie die App: keine README.md, nur Inhalt', () => {
    const paths = Object.keys(rawContent)
    expect(paths.length).toBeGreaterThan(300)
    expect(paths.filter((p) => !isContentFile(p))).toEqual([])
  })

  it('Validator und Build (Node) lesen dieselben Dateien wie der Testhelfer (Vite)', () => {
    const node = Object.keys(readContentFiles()).sort()
    const vite = Object.keys(rawContent)
      .map((p) => p.replace(/^\//, ''))
      .sort()
    expect(node).toEqual(vite)
  })
})

describe('Inhaltsindex: Dateien außerhalb der Regel', () => {
  // Am kleinen Testinhalt (test-fixtures/mini-content.ts), der selbst fehlerfrei ist
  const errorsWith = (extra: Record<string, string>) => buildMiniContent(extra).errors

  it('eine README.md in einem Unterordner stört nicht', () => {
    expect(errorsWith({ 'content/lessons/basis/README.md': '# Notizen zum Modul\n' })).toEqual([])
  })

  it('.yml wird gemeldet statt still übergangen', () => {
    const errors = errorsWith({ 'content/drills/zz.yml': '- id: kaputt\n  type: choice\n' })
    expect(errors).toEqual([
      {
        file: 'content/drills/zz.yml',
        message: 'Datei wird nicht gelesen: YAML-Inhalte enden auf .yaml (bitte umbenennen)',
      },
    ])
  })

  it('andere Endungen und Dateien an unbekannten Orten werden gemeldet', () => {
    const errors = errorsWith({
      'content/lessons/basis/entwurf.txt': 'Notiz',
      'content/drills/notizen.md': '# Notiz',
      'content/extra.yaml': 'a: 1',
    })
    expect(errors.map((e) => e.file).sort()).toEqual([
      'content/drills/notizen.md',
      'content/extra.yaml',
      'content/lessons/basis/entwurf.txt',
    ])
  })
})
