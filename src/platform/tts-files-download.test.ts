/**
 * Download der Sprachausgabe im Browser: Ob ein Fehler einen neuen Versuch bekommt, hängt an der Art des Fehlers, nicht
 * am Wortlaut der Meldung – die kommt aus dem Katalog und kann in jeder Sprache anders lauten.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { t } from '../core/i18n'

const DATA = new Uint8Array([1, 2, 3, 4])

vi.mock('./tts-config', () => ({
  TTS_FILES: [
    {
      name: 'probe.bin',
      kind: 'voice',
      size: 4,
      // SHA-256 von 01 02 03 04
      sha256: '9f64a747e1b97f131fabb6b447296c9b6f0201e79fb3c5356e6c77e89b6a806a',
      url: 'https://example.org/probe.bin',
    },
  ],
}))

const { browserStore, DiscardedFileError } = await import('./tts-files')

const respond = (bytes: Uint8Array) => new Response(bytes.slice(), { status: 200 })

beforeEach(() => {
  const cache = {
    keys: async () => [],
    match: async () => undefined,
    put: async () => undefined,
    delete: async () => true,
  }
  vi.stubGlobal('caches', { open: async () => cache })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Download der Sprachausgabe im Browser', () => {
  it('verworfene Datei (Prüfsumme falsch): kein zweiter Versuch, Meldung aus dem Katalog', async () => {
    const fetch = vi.fn(async () => respond(new Uint8Array([9, 9, 9, 9])))
    vi.stubGlobal('fetch', fetch)
    const progress = vi.fn()
    const done = browserStore.download(progress, new AbortController().signal)
    await expect(done).rejects.toBeInstanceOf(DiscardedFileError)
    await expect(done).rejects.toThrow(t('app.download.checksum', 'probe.bin'))
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(progress.mock.calls.some(([p]) => p.retry)).toBe(false)
  })

  it('abgerissene Verbindung: neuer Versuch mit Hinweis, dann geladen', async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('network'))
      .mockImplementation(async () => respond(DATA))
    vi.stubGlobal('fetch', fetch)
    const progress = vi.fn()
    await browserStore.download(progress, new AbortController().signal)
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(progress.mock.calls.map(([p]) => p.retry).filter(Boolean)).toEqual([
      t('app.download.retry', 2, 3),
    ])
    expect(t('app.download.retry', 2, 3)).toBe('Verbindung abgerissen, Versuch 2 von 3 …')
  })
})
