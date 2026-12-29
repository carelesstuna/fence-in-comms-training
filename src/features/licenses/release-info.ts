/**
 * Woher die App kommt und wo es neue Versionen gibt. Die App sucht nicht selbst nach Updates – sie geht nur auf Klick
 * online –, der Link öffnet die Release-Seite im Systembrowser.
 */
export const REPO_URL = 'https://github.com/carelesstuna/fence-in-comms-training'
export const RELEASES_URL = `${REPO_URL}/releases`

export interface ReleaseLinks {
  /** Neueste veröffentlichte Version. */
  latest: string
  /** Release-Seite der laufenden Version; null beim Entwickeln (keine Versionsnummer eines Releases). */
  current: string | null
}

export function releaseLinks(version: string): ReleaseLinks {
  return {
    latest: `${RELEASES_URL}/latest`,
    current: /^\d+\.\d+\.\d+$/.test(version) ? `${RELEASES_URL}/tag/v${version}` : null,
  }
}
