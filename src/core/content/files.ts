/**
 * Welche Dateien unter content/ zu den Inhalten gehören – eine Regel für Build, Validator und Tests.
 *
 * - `content`: `.yaml` und `.md` gehen in den Inhaltsindex.
 * - `doc`: `README.md` (in jedem Ordner) und versteckte Dateien (`.gitkeep`, `.DS_Store` …) bleiben draußen.
 * - `unknown`: alles andere (etwa `.yml` oder `.txt`) – der Inhaltsindex meldet es als Fehler, statt es still zu übergehen.
 */
export type ContentFileKind = 'content' | 'doc' | 'unknown'

/** Pfad ab `content/` mit `/` als Trenner (`C:\…\content\a.md`, `/content/a.md` → `content/a.md`); sonst null. */
export function contentPath(path: string): string | null {
  const p = path.replace(/\\/g, '/')
  if (p.startsWith('content/')) return p
  const i = p.indexOf('/content/')
  return i >= 0 ? p.slice(i + 1) : null
}

/** Art einer Datei unter content/ (Pfad relativ zum Projekt oder absolut). */
export function contentFileKind(path: string): ContentFileKind {
  const name = path.replace(/\\/g, '/').split('/').pop() ?? ''
  if (name === 'README.md' || name.startsWith('.')) return 'doc'
  return /\.(yaml|md)$/.test(name) ? 'content' : 'unknown'
}

export const isContentFile = (path: string): boolean => contentFileKind(path) === 'content'

/** Fehlertext für eine Datei, die der Inhaltsindex nicht liest; null bei Inhalt und Doku. */
export function unknownFileProblem(path: string): string | null {
  if (contentFileKind(path) !== 'unknown') return null
  if (/\.yml$/.test(path))
    return 'Datei wird nicht gelesen: YAML-Inhalte enden auf .yaml (bitte umbenennen)'
  return 'Datei wird nicht gelesen: Inhalte sind .yaml oder .md (README.md bleibt als Doku draußen)'
}
