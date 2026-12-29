/**
 * Die Whisper-Modelle stehen an drei Stellen: in der Desktop-App (`src-tauri/src/asr.rs`, lädt und prüft sie),
 * im Ladeskript für Entwickler (`scripts/fetch-asr.ts`) und in der Auswahl der Oberfläche
 * (`src/platform/whisper-config.ts`). Dieser Test hält die drei gleich.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { WHISPER_MODELS } from '../src/platform/whisper-config'
import { PACKS } from './fetch-asr'

interface RustModel {
  id: string
  file: string
  size: number
  sha256: string
  url: string
}

/** `ModelFile { id, file, size, sha256, url, … }` aus asr.rs. */
function rustModels(src: string): RustModel[] {
  const re =
    /ModelFile \{\s*id: "([^"]+)",\s*file: "([^"]+)",\s*size: ([\d_]+),\s*sha256: "([0-9a-f]{64})",\s*url: "([^"]+)",/g
  return [...src.matchAll(re)].map((m) => ({
    id: m[1],
    file: m[2],
    size: Number(m[3].replace(/_/g, '')),
    sha256: m[4],
    url: m[5],
  }))
}

const rust = rustModels(readFileSync(new URL('../src-tauri/src/asr.rs', import.meta.url), 'utf8'))
const VAD_ID = 'silero-vad'

describe('Whisper-Modelle', () => {
  it('asr.rs nennt die Modelle und das VAD-Modell', () => {
    expect(rust.length).toBeGreaterThanOrEqual(2)
    expect(rust.map((m) => m.id)).toContain(VAD_ID)
  })

  it('die Oberfläche bietet genau die Modelle der Desktop-App an, in derselben Reihenfolge', () => {
    const models = rust.filter((m) => m.id !== VAD_ID)
    expect(WHISPER_MODELS.map((m) => m.id)).toEqual(models.map((m) => m.id))
    for (const m of models)
      expect(WHISPER_MODELS.find((w) => w.id === m.id)!.sizeMb).toBe(Math.round(m.size / 1e6))
  })

  it('fetch-asr.ts lädt dieselben Dateien (Adresse, Größe, SHA-256)', () => {
    const assets = PACKS.flatMap((p) => p.assets)
    for (const m of rust) {
      const a = assets.find((x) => x.path === `ggml/${m.file}`)
      expect(a, m.file).toBeDefined()
      expect({ url: a!.url, size: a!.size, sha256: a!.sha256 }).toEqual({
        url: m.url,
        size: m.size,
        sha256: m.sha256,
      })
    }
  })

  it('kommen über HTTPS von einem festen Stand (Commit) auf Hugging Face', () => {
    for (const m of rust)
      expect(m.url).toMatch(/^https:\/\/huggingface\.co\/[\w.-]+\/[\w.-]+\/resolve\/[0-9a-f]{40}\//)
  })
})
