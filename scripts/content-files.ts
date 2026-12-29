/**
 * Inhaltsdateien für Node: Validator, Build-Plugin (scripts/content-plugin.ts) und Skripte lesen content/ hierüber.
 * Welche Datei Inhalt ist, entscheidet dieselbe Regel wie überall (src/core/content/files.ts): Doku wie README.md
 * bleibt draußen, unbekannte Dateien (etwa .yml) gibt es mit leerem Text weiter – der Inhaltsindex meldet sie als Fehler.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildContentIndex, type ContentIndex } from '../src/core/content/index.ts'
import { contentFileKind } from '../src/core/content/files.ts'

export const projectRoot = join(fileURLToPath(new URL('.', import.meta.url)), '..')

/** Alle Dateien unterhalb von `dir`; versteckte Ordner (`.obsidian` …) bleiben draußen. */
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (!statSync(full).isDirectory()) return [full]
    return name.startsWith('.') ? [] : walk(full)
  })
}

/** Pfad (`content/…`, mit `/`) → Text, für `buildContentIndex`. */
export function readContentFiles(root = projectRoot): Record<string, string> {
  const files: Record<string, string> = {}
  for (const full of walk(join(root, 'content'))) {
    const path = relative(root, full).replace(/\\/g, '/')
    const kind = contentFileKind(path)
    if (kind === 'doc') continue
    files[path] = kind === 'content' ? readFileSync(full, 'utf8') : ''
  }
  return files
}

/** Geprüfter Inhaltsindex für Skripte; bei Fehlern bricht es ab (Einzelheiten zeigt `npm run validate`). */
export function loadContentIndex(): ContentIndex {
  const { index, errors } = buildContentIndex(readContentFiles())
  if (!index || errors.length)
    throw new Error(
      `Inhalte fehlerhaft (${errors.length} Fehler) – bitte npm run validate ausführen.`,
    )
  return index
}
