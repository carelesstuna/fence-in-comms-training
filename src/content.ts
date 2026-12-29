/**
 * Der Inhaltsindex der App. Gebaut und geprüft wird er beim Build (scripts/content-plugin.ts, virtuelles Modul
 * `virtual:content-index`); hier wird er nur noch eingelesen. Im Dev-Server kann er Fehler enthalten – dann zeigt
 * die App die Fehlerliste.
 */
import compiled from 'virtual:content-index'
import type { BuildResult } from './core/content/index'
import { deserializeIndex, type CompiledContent } from './core/content/serialize'

function read(data: CompiledContent): BuildResult {
  return { index: data.index ? deserializeIndex(data.index) : null, errors: data.errors }
}

export const contentResult: BuildResult = read(compiled as CompiledContent)
