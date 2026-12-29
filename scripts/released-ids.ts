/**
 * ID-Schnappschuss beim Release fortschreiben: trägt alle IDs der aktuellen Inhalte in src/core/released-ids.json ein
 * (vorhandene bleiben) und setzt `release` auf die Version aus package.json.
 *
 *   npx tsx scripts/released-ids.ts
 *
 * Danach `npm test`: released-ids.test.ts meldet veröffentlichte IDs, die fehlen und weder umbenannt noch ausgemustert
 * sind. Siehe src/core/released-ids.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  addRelease,
  collectIds,
  missingReleasedIds,
  RENAMED_DRILLS,
  type ReleasedIds,
} from '../src/core/released-ids.ts'
import { loadContentIndex } from './content-files.ts'

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..')
export const SNAPSHOT = join(root, 'src', 'core', 'released-ids.json')

/** Schnappschuss als Text: eine ID je Zeile, damit Änderungen im Diff lesbar sind. */
export function formatSnapshot(snapshot: ReleasedIds): string {
  return `${JSON.stringify(snapshot, null, 2)}\n`
}

function main(): void {
  const version = (
    JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string }
  ).version
  const before = JSON.parse(readFileSync(SNAPSHOT, 'utf8')) as ReleasedIds
  const current = collectIds(loadContentIndex())
  const missing = missingReleasedIds(before, current, RENAMED_DRILLS)
  const after = addRelease(before, current, version)
  writeFileSync(SNAPSHOT, formatSnapshot(after))
  const added = Object.values(after.ids).flat().length - Object.values(before.ids).flat().length
  console.log(`✓ ${SNAPSHOT}: Release ${version}, ${added} neue IDs`)
  if (missing.length > 0) {
    console.error(
      `\n✗ ${missing.length} veröffentlichte IDs fehlen – in RENAMED_DRILLS oder unter „retired“ eintragen:`,
    )
    for (const m of missing) console.error(`  ${m.kind}: ${m.id}`)
    process.exit(1)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
