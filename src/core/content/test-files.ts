/**
 * Rohe Inhaltsdateien für Tests, die den Index mit geänderten Dateien neu bauen oder Texte durchsuchen.
 * Gleiche Auswahl wie Build und Validator (files.ts); Schlüssel wie bei import.meta.glob mit führendem „/“
 * (`/content/lessons/g1/01-aufbau-funkspruch.md`). Nur in Tests importieren – die App bekommt den fertigen Index.
 */
import { contentFileKind } from './files'

const all = import.meta.glob('/content/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** Alle Dateien unter content/ außer Doku (README.md): Inhalt und – falls vorhanden – unbekannte Dateien. */
export const rawContent: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(all).filter(([path]) => contentFileKind(path) !== 'doc'),
)

/** Teilmenge nach Pfad (`/content/drills/…`). */
export function pickContent(keep: (path: string) => boolean): Record<string, string> {
  return Object.fromEntries(Object.entries(rawContent).filter(([path]) => keep(path)))
}

/** Veränderbare Kopie mit Pfaden ohne führenden „/“ (`content/…`), etwa um einzelne Dateien zu ersetzen. */
export function contentFilesCopy(): Record<string, string> {
  return Object.fromEntries(Object.entries(rawContent).map(([k, v]) => [k.replace(/^\//, ''), v]))
}
