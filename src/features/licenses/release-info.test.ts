import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { t } from '../../core/i18n'
import { RELEASES_URL, releaseLinks } from './release-info'

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8')

describe('Updates und Herkunft', () => {
  it('verlinkt die neueste Version und die Release-Seite der laufenden', () => {
    expect(releaseLinks('0.5.0')).toEqual({
      latest: 'https://github.com/carelesstuna/fence-in-comms-training/releases/latest',
      current: 'https://github.com/carelesstuna/fence-in-comms-training/releases/tag/v0.5.0',
    })
    // Beim Entwickeln gibt es kein Release dazu
    expect(releaseLinks('0.0.0-dev').current).toBeNull()
  })

  it('die Seite „Lizenzen“ bietet „Nach Updates suchen“ und den Hinweis „nur von GitHub“', () => {
    const page = read('src/features/licenses/LicensesPage.tsx')
    expect(page).toContain("t('settings.licenses.checkUpdates')")
    expect(page).toContain('releaseLinks(')
    expect(page).toContain("t('settings.licenses.downloadSource')")
    expect(t('settings.licenses.checkUpdates')).toBe('Nach Updates suchen')
    expect(t('settings.licenses.downloadSource')).toMatch(/nur von der Release-Seite/)
  })

  it('README und Doku nennen dieselbe Quelle', () => {
    for (const f of [
      'README.md',
      'README.de.md',
      'docs/desktop-app.md',
      '.github/release-notes.md',
    ])
      expect(read(f), f).toContain(RELEASES_URL)
    expect(read('README.md')).toMatch(/only from .*GitHub/i)
    expect(read('README.de.md')).toMatch(/nur von .*GitHub/i)
  })
})
