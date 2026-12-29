import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { readContentFiles } from './content-files.ts'

describe('Inhaltsdateien in Node (Validator, Build)', () => {
  const root = mkdtempSync(join(tmpdir(), 'inhalt-'))
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('liest Inhalt, lässt Doku und versteckte Ordner weg und gibt Unbekanntes leer weiter', () => {
    const put = (path: string, text: string) => {
      mkdirSync(join(root, path, '..'), { recursive: true })
      writeFileSync(join(root, path), text)
    }
    put('content/README.md', '# Doku')
    put('content/lessons/g1/README.md', '# Doku im Unterordner')
    put('content/lessons/g1/01-a.md', 'Lektion')
    put('content/drills/g1.yaml', '- a')
    put('content/drills/zz.yml', '- b')
    put('content/.obsidian/app.json', '{}')
    expect(readContentFiles(root)).toEqual({
      'content/lessons/g1/01-a.md': 'Lektion',
      'content/drills/g1.yaml': '- a',
      'content/drills/zz.yml': '',
    })
  })
})
