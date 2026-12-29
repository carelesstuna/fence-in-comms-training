import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { t } from '../core/i18n'
import {
  MODEL_FILE,
  TTS_DOWNLOAD_MB,
  TTS_FILES,
  TTS_LICENSES,
  VOICES,
  voiceFile,
} from './tts-config'

describe('Dateien der Sprachausgabe', () => {
  it('stehen in der Desktop-App genauso (src-tauri/src/tts.rs)', () => {
    const rust = readFileSync(new URL('../../src-tauri/src/tts.rs', import.meta.url), 'utf8')
    const entries = [
      ...rust.matchAll(/file!\("([^"]+)", ([\d_]+), "([0-9a-f]{64})", "([^"]+)"\)/g),
    ].map((m) => ({
      name: m[1],
      size: Number(m[2].replace(/_/g, '')),
      sha256: m[3],
      url: m[4],
    }))
    expect(entries).toEqual(
      TTS_FILES.map(({ name, size, sha256, url }) => ({ name, size, sha256, url })),
    )
  })

  it('sind genau Modell und Stimmen – die Aussprache liegt als Teil-Lexikon im Paket', () => {
    const names = TTS_FILES.map((f) => f.name)
    expect(names).toEqual([MODEL_FILE, ...VOICES.map((v) => voiceFile(v.id))])
    expect(new Set(TTS_FILES.map((f) => f.kind))).toEqual(new Set(['model', 'voice']))
    expect(new Set(names).size).toBe(names.length)
    // Stimmen: US und GB, Frauen und Männer
    expect(new Set(VOICES.map((v) => `${v.accent}-${v.female}`)).size).toBe(4)
    for (const v of VOICES) expect(v.id[0]).toBe(v.accent === 'us' ? 'a' : 'b')
  })

  it('kommen nur von einem festen Stand bei Hugging Face', () => {
    for (const f of TTS_FILES) {
      expect(f.url).toMatch(
        /^https:\/\/huggingface\.co\/onnx-community\/Kokoro-82M-v1\.0-ONNX\/resolve\/[0-9a-f]{40}\//,
      )
      expect(f.sha256).toMatch(/^[0-9a-f]{64}$/)
    }
    // Modell 326 MB plus acht Stimmen à 0,5 MB
    expect(TTS_DOWNLOAD_MB).toBe(330)
  })

  it('Lizenzangaben nennen nur, was nachgeladen wird', () => {
    expect(TTS_LICENSES.map((l) => t(l.nameKey)).join(' ')).not.toMatch(/misaki|Lexik/)
  })

  it('Datenschutz-Hinweise nennen die Quelle der Sprachausgabe und keine Lexikon-Quelle mehr', () => {
    const hosts = new Set(TTS_FILES.map((f) => new URL(f.url).host))
    const texts = ['README.md', 'README.de.md', 'LEGAL.md']
    for (const file of texts) {
      const text = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')
      for (const host of hosts) expect(text, file).toContain(host)
      expect(text, file).not.toContain('raw.githubusercontent.com')
    }
    // Die Seite „Lizenzen“ zeigt den Hinweis aus dem Katalog
    const page = readFileSync(
      new URL('../features/licenses/LicensesPage.tsx', import.meta.url),
      'utf8',
    )
    expect(page).toContain("t('settings.licenses.privacy')")
    for (const host of hosts) expect(t('settings.licenses.privacy')).toContain(host)
    expect(t('settings.licenses.privacy')).not.toContain('raw.githubusercontent.com')
    // Die READMEs nennen die Downloadgröße der Stimmen
    for (const file of ['README.md', 'README.de.md'])
      expect(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'), file).toContain(
        `${TTS_DOWNLOAD_MB} MB`,
      )
  })
})
