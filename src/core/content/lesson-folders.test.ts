import { describe, expect, it } from 'vitest'
import { contentResult } from '../../content'
import { miniContentFiles } from '../test-fixtures/mini-content'
import { buildContentIndex } from './index'

const index = contentResult.index!

describe('Lektionsdateien liegen im Ordner ihres Moduls', () => {
  it('content/lessons/<modul>/NN-titel.md: Ordner = Modul, NN = Platz im Lehrplan', () => {
    const wrong: string[] = []
    for (const m of index.curriculum.modules) {
      m.lessons.forEach((id, i) => {
        const expected = new RegExp(
          `^content/lessons/${m.id}/${String(i + 1).padStart(2, '0')}-[a-z0-9-]+\\.md$`,
        )
        const file = index.lessons.get(id)!.file
        if (!expected.test(file))
          wrong.push(
            `${id}: ${file} (erwartet content/lessons/${m.id}/${String(i + 1).padStart(2, '0')}-….md)`,
          )
      })
    }
    expect(wrong).toEqual([])
  })

  it('der Validator meldet eine Lektion im Ordner eines anderen Moduls', () => {
    // Kleiner Testinhalt (test-fixtures/mini-content.ts): Lektion basis-l1 wandert in den Ordner von Modul platz
    const files = miniContentFiles()
    const from = 'content/lessons/basis/01-aufbau.md'
    expect(files[from]).toContain('id: basis-l1')
    files['content/lessons/platz/99-aufbau.md'] = files[from]
    delete files[from]
    expect(buildContentIndex(files).errors).toEqual([
      {
        file: 'content/lessons/platz/99-aufbau.md',
        message: 'Lektion "basis-l1" (module: basis) gehört in den Ordner content/lessons/basis/',
      },
    ])
  })
})
