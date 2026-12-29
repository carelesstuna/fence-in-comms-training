import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { contentResult } from '../../content'
import { buildContentIndex } from './index'
import { deserializeIndex, serializeIndex } from './serialize'
import { compileContent } from '../../../scripts/compile-content'
import { readContentFiles } from '../../../scripts/content-files'
import {
  affectsContentIndex,
  CONTENT_MODULE,
  contentIndexPlugin,
  formatContentErrors,
} from '../../../scripts/content-plugin'

type Hook = (...args: unknown[]) => unknown
const built = buildContentIndex(readContentFiles()).index!

describe('Inhaltsindex zur Build-Zeit', () => {
  it('der Index übersteht den Weg über JSON unverändert, Module bleiben dieselben Objekte wie im Lehrplan', () => {
    const back = deserializeIndex(JSON.parse(JSON.stringify(serializeIndex(built))))
    expect(back).toStrictEqual(built)
    expect(back.modules.get('g1')).toBe(back.curriculum.modules.find((m) => m.id === 'g1'))
  })

  it('die App bekommt den fertigen Index aus dem Build (virtuelles Modul), ohne ihn selbst zu bauen', () => {
    expect(contentResult.errors).toEqual([])
    expect(contentResult.index).toStrictEqual(built)
    const app = readFileSync(new URL('../../content.ts', import.meta.url), 'utf8')
    expect(app).toContain(`from '${CONTENT_MODULE}'`)
    expect(app).not.toMatch(/import\.meta\.glob|buildContentIndex\(/)
  })

  it('compileContent liefert Index und Fehler als JSON-taugliche Daten', () => {
    const compiled = compileContent()
    expect(compiled.errors).toEqual([])
    expect(compiled.index?.lessons.length).toBe(built.lessons.size)
  })
})

describe('Build-Plugin', () => {
  const root = mkdtempSync(join(tmpdir(), 'inhalt-build-'))
  afterAll(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'content/drills'), { recursive: true })
  writeFileSync(join(root, 'content/drills/zz.yml'), '- id: x\n')

  const plugin = (command: 'build' | 'serve') => {
    const p = contentIndexPlugin(root)
    ;(p.configResolved as Hook)({ command })
    const resolved = (p.resolveId as Hook)(CONTENT_MODULE) as string
    const load = () =>
      (p.load as Hook).call(
        {
          error: (message: string) => {
            throw new Error(message)
          },
        },
        resolved,
      ) as Promise<{ code: string; map: { mappings: string } }>
    return { load }
  }

  it('bricht den Build bei Inhaltsfehlern ab und nennt sie', async () => {
    await expect(plugin('build').load()).rejects.toThrow(
      /Inhalte fehlerhaft \(\d+ Fehler\):[\s\S]*content\/drills\/zz\.yml[\s\S]*Datei fehlt/,
    )
  }, 60000)

  it('im Dev-Server liefert es die Fehler an die App, statt abzubrechen', async () => {
    const { code, map } = await plugin('serve').load()
    // ohne eigene Sourcemap hinge der Dev-Server den ganzen Index ein zweites Mal als Quelltext an
    expect(map).toEqual({ mappings: '' })
    const data = JSON.parse(
      JSON.parse(code.replace(/^export default JSON\.parse\(/, '').replace(/\)$/, '')),
    ) as {
      index: unknown
      errors: { file: string }[]
    }
    expect(data.index).toBeNull()
    expect(data.errors.map((e) => e.file)).toContain('content/drills/zz.yml')
  }, 60000)

  it('baut neu bei Änderungen an Inhalten und an der Inhalts-Pipeline, sonst nicht', () => {
    expect(affectsContentIndex(root, join(root, 'content/lessons/g1/01-a.md'))).toBe(true)
    expect(affectsContentIndex(root, join(root, 'src/core/content/schema.ts'))).toBe(true)
    expect(affectsContentIndex(root, join(root, 'src/components/Drills.tsx'))).toBe(false)
  })

  it('kürzt lange Fehlerlisten', () => {
    const errors = Array.from({ length: 40 }, (_, i) => ({
      file: `content/x${i}.yaml`,
      message: 'kaputt',
    }))
    const text = formatContentErrors(errors)
    expect(text).toContain('Inhalte fehlerhaft (40 Fehler)')
    expect(text).toContain('… und 10 weitere')
  })
})

describe('Startseite', () => {
  it('zeigt eine Ladeanzeige, bis die App übernimmt', () => {
    const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8')
    expect(html).toMatch(
      /<div id="root">\s*<[^>]+class="boot"[\s\S]*?<\/div>\s*<\/div>|<div id="root">\s*<p[^>]*class="boot"/,
    )
  })
})
