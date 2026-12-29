import { describe, expect, it } from 'vitest'
import { MODEL_FILE, VOICES, voiceFile } from './tts-config'
import { isStaleCacheUrl } from './tts-files'

describe('Sprachausgabe im Browser-Speicher: Reste älterer Versionen', () => {
  it('die vollen Lexika von früher dürfen weg', () => {
    for (const name of [
      'misaki-us_gold.json',
      'misaki-us_silver.json',
      'misaki-gb_gold.json',
      'misaki-gb_silver.json',
    ])
      expect(isStaleCacheUrl(`http://localhost:5173/__tts/${name}`)).toBe(true)
  })

  it('Modell und Stimmen bleiben', () => {
    for (const name of [MODEL_FILE, ...VOICES.map((v) => voiceFile(v.id))])
      expect(isStaleCacheUrl(`https://example.org/__tts/${name}`)).toBe(false)
  })
})
