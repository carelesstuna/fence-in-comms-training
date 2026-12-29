/**
 * Prüft alle Inhaltsdateien unter content/ gegen die Schemas und Querverweise.
 * Aufruf: npm run validate
 */
import { buildContentIndex } from '../src/core/content/index.ts'
import { readContentFiles } from './content-files.ts'

const files = readContentFiles()
const { index, errors } = buildContentIndex(files)

if (errors.length > 0) {
  console.error(`\n✗ ${errors.length} Fehler in den Inhalten:\n`)
  for (const e of errors) console.error(`  ${e.file}\n    → ${e.message}`)
  process.exit(1)
}

const available = [...index!.modules.values()].filter((m) => m.status === 'available')
console.log(
  `✓ Inhalte gültig: ${index!.lessons.size} Lektionen, ${index!.drills.size} Übungen, ` +
    `${index!.exchanges.size} Funksprüche, ${index!.scenarios.size} Szenarien, ${index!.hangar.size} Hangar-Karten, ` +
    `${index!.airfields.length} Flugplätze, ${index!.brevity.length} Brevity-Codes, ${index!.prowords.length} Standardwörter, ` +
    `${index!.basics.length} Grundbegriffe, ${index!.topics.size} Themenseiten, ` +
    `${available.length} spielbare Module`,
)
