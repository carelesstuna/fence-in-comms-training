/**
 * Baut und prüft den Inhaltsindex und gibt ihn als JSON aus (`{ index, errors }`, siehe CompiledContent in
 * src/core/content/serialize.ts). Das Build-Plugin (scripts/content-plugin.ts) startet es als eigenen Prozess – so
 * bündelt die Vite-Konfiguration den Kern nicht mit, und der Dev-Server muss bei Änderungen im Kern nicht neu starten.
 *
 * Aufruf: tsx scripts/compile-content.ts [Projektordner]
 */
import { pathToFileURL } from 'node:url'
import { buildContentIndex, type BuildResult } from '../src/core/content/index.ts'
import { serializeIndex, type CompiledContent } from '../src/core/content/serialize.ts'
import { projectRoot, readContentFiles } from './content-files.ts'

export function compileContent(root = projectRoot): CompiledContent {
  let result: BuildResult
  try {
    result = buildContentIndex(readContentFiles(root))
  } catch (e) {
    // Ein unerwarteter Fehler beim Aufbau landet in der Fehlerliste statt in einer weißen Seite
    return {
      index: null,
      errors: [{ file: '(Inhaltsindex)', message: e instanceof Error ? e.message : String(e) }],
    }
  }
  const { index, errors } = result
  return { index: index && errors.length === 0 ? serializeIndex(index) : null, errors }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(JSON.stringify(compileContent(process.argv[2])))
}
