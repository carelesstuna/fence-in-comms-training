/**
 * Inhaltsindex zur Build-Zeit: Das virtuelle Modul `virtual:content-index` liefert den fertig gebauten und geprüften
 * Index als JSON (scripts/compile-content.ts, in eigenem Prozess). Die App liest ihn beim Start nur noch ein
 * (src/content.ts) – ohne YAML, Schemas und Querverweise.
 *
 * - `vite build`: Ein Inhaltsfehler bricht den Build ab (mit Fehlerliste wie bei `npm run validate`).
 * - Dev-Server und Tests: Die App zeigt die Fehlerliste. Änderungen unter content/ (und an der Inhalts-Pipeline in
 *   src/core/content/) bauen den Index neu und laden die Seite neu.
 */
import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import type { Plugin } from 'vite'
import type { CompiledContent } from '../src/core/content/serialize.ts'

export const CONTENT_MODULE = 'virtual:content-index'
const RESOLVED = `\0${CONTENT_MODULE}`

const script = fileURLToPath(new URL('./compile-content.ts', import.meta.url))
const run = promisify(execFile)

/** Baut den Index für den Projektordner `root` in einem eigenen Node-Prozess (tsx). */
export async function compileInChild(root: string): Promise<CompiledContent> {
  const tsx = createRequire(import.meta.url).resolve('tsx/cli')
  try {
    const { stdout } = await run(process.execPath, [tsx, script, resolve(root)], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
      windowsHide: true,
    })
    return JSON.parse(stdout) as CompiledContent
  } catch (e) {
    const err = e as { stderr?: string; message?: string }
    return {
      index: null,
      errors: [
        { file: '(Inhaltsindex)', message: (err.stderr || err.message || String(e)).trim() },
      ],
    }
  }
}

/** Fehlerliste für den abgebrochenen Build. */
export function formatContentErrors(errors: CompiledContent['errors'], max = 30): string {
  const lines = errors.slice(0, max).map((e) => `  ${e.file}\n    → ${e.message}`)
  const more =
    errors.length > max ? [`  … und ${errors.length - max} weitere (alle: npm run validate)`] : []
  return [`Inhalte fehlerhaft (${errors.length} Fehler):`, ...lines, ...more].join('\n')
}

/** Ändert diese Datei den Inhaltsindex? (Inhalte oder die Inhalts-Pipeline im Kern) */
export function affectsContentIndex(root: string, file: string): boolean {
  const rel = relative(root, file).replace(/\\/g, '/')
  return rel.startsWith('content/') || rel.startsWith('src/core/content/')
}

export function contentIndexPlugin(root: string): Plugin {
  let build = false
  return {
    name: 'content-index',
    configResolved(config) {
      build = config.command === 'build'
    },
    resolveId(id) {
      return id === CONTENT_MODULE ? RESOLVED : undefined
    },
    async load(id) {
      if (id !== RESOLVED) return
      const compiled = await compileInChild(root)
      if (build && (compiled.errors.length > 0 || !compiled.index))
        this.error(formatContentErrors(compiled.errors))
      // JSON.parse über einem String-Literal liest der Browser schneller ein als ein gleich großes Objekt-Literal.
      // Leere Sourcemap: Sonst hängt der Dev-Server eine Karte mit dem ganzen Index als Quelltext an (rund 15 MB).
      return {
        code: `export default JSON.parse(${JSON.stringify(JSON.stringify(compiled))})`,
        map: { mappings: '' },
      }
    },
    hotUpdate({ file, modules }) {
      if (!affectsContentIndex(root, file)) return
      const mod = this.environment.moduleGraph.getModuleById(RESOLVED)
      if (!mod) return
      this.environment.moduleGraph.invalidateModule(mod)
      // Das Update läuft über src/content.ts bis zu den React-Komponenten, die den neuen Index per HMR übernehmen
      // (ohne Neuladen der Seite); wo keine Komponente es annimmt, lädt Vite die Seite neu
      return [...modules, mod]
    },
  }
}
