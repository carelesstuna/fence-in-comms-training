import { beforeEach, describe, expect, it, vi } from 'vitest'
import { decodeWav } from '../core/speech/pcm'
import {
  asrDevice,
  transcribeBody,
  WhisperCliRecognizer,
  type AsrStatus,
} from './whisper-recognizer'

const invoke = vi.hoisted(() => vi.fn<(cmd: string, args?: unknown) => Promise<unknown>>())
vi.mock('@tauri-apps/api/core', () => ({ invoke }))

const hints = { prompt: 'Darkstar, Viper.', vocabulary: ['Darkstar', 'Viper'], spellDigits: true }

function status(over: Partial<AsrStatus> = {}): AsrStatus {
  return {
    available: true,
    gpu: true,
    gpuDevice: null,
    modelDir: 'C:/models',
    models: [
      {
        id: 'small.en',
        file: 'ggml-small.en.bin',
        size: 1,
        path: 'C:/models/ggml-small.en.bin',
        missing: [],
        invalid: [],
        download: 0,
      },
    ],
    ...over,
  }
}

describe('Desktop-Erkennung: Anfrage an Rust', () => {
  it('4 Byte Länge, JSON mit den Optionen, dann die WAV-Datei (wie split_body in asr.rs)', () => {
    const pcm = Float32Array.from({ length: 1600 }, (_, i) => Math.sin(i / 10) * 0.5)
    const body = transcribeBody(pcm, {
      model: 'small.en',
      prompt: 'Darkstar, Kutaisi Ground.',
      gpu: true,
    })
    const len = new DataView(body.buffer).getUint32(0, true)
    const json = JSON.parse(new TextDecoder().decode(body.subarray(4, 4 + len))) as unknown
    expect(json).toEqual({ model: 'small.en', prompt: 'Darkstar, Kutaisi Ground.', gpu: true })
    const wav = body.subarray(4 + len)
    expect(new TextDecoder().decode(wav.subarray(0, 4))).toBe('RIFF')
    expect(new TextDecoder().decode(wav.subarray(8, 12))).toBe('WAVE')
    const back = decodeWav(wav)
    expect(back.rate).toBe(16000)
    expect(back.samples.length).toBe(1600)
  })
})

describe('Desktop-Erkennung: Rechengerät', () => {
  beforeEach(() => invoke.mockReset())

  it('die Grafikkarte nur mit Wunsch, Vulkan-Version und ohne gemeldetes „kein Gerät“', () => {
    expect(asrDevice({ gpu: true, gpuDevice: null }, true)).toBe('gpu')
    expect(asrDevice({ gpu: true, gpuDevice: true }, true)).toBe('gpu')
    expect(asrDevice({ gpu: true, gpuDevice: false }, true)).toBe('cpu')
    expect(asrDevice({ gpu: false, gpuDevice: null }, true)).toBe('cpu')
    expect(asrDevice({ gpu: true, gpuDevice: true }, false)).toBe('cpu')
  })

  it('meldet whisper-cli kein Vulkan-Gerät, zeigt die Erkennung CPU (auch ohne Rückfall)', async () => {
    invoke.mockImplementation((cmd) =>
      Promise.resolve(
        cmd === 'asr_status' ? status() : { text: '', ms: 5, gpu: false, fallback: false },
      ),
    )
    const rec = new WhisperCliRecognizer('small.en', true)
    expect(rec.device).toBe('gpu')
    await rec.load()
    expect(rec.device).toBe('cpu')
    const body = invoke.mock.calls.find(([cmd]) => cmd === 'transcribe')?.[1] as Uint8Array
    const len = new DataView(body.buffer).getUint32(0, true)
    expect(JSON.parse(new TextDecoder().decode(body.subarray(4, 4 + len)))).toMatchObject({
      gpu: true,
    })
  })

  it('rechnet die Grafikkarte wirklich, bleibt die Anzeige bei der Grafikkarte', async () => {
    invoke.mockImplementation((cmd) =>
      Promise.resolve(
        cmd === 'asr_status' ? status() : { text: '', ms: 5, gpu: true, fallback: false },
      ),
    )
    const rec = new WhisperCliRecognizer('small.en', true)
    await rec.load()
    expect(rec.device).toBe('gpu')
  })
})

describe('Desktop-Erkennung: abbrechen', () => {
  beforeEach(() => invoke.mockReset())

  it('bricht nur eine laufende Erkennung ab, nicht das Aufwärmen und nicht danach', async () => {
    let finish: (v: unknown) => void = () => undefined
    let runs = 0
    invoke.mockImplementation((cmd) => {
      if (cmd === 'asr_status') return Promise.resolve(status())
      if (cmd === 'transcribe' && runs++ > 0) return new Promise((resolve) => (finish = resolve))
      return Promise.resolve({ text: '', ms: 5, gpu: true, fallback: false })
    })
    const rec = new WhisperCliRecognizer('small.en', true)
    await rec.load()
    rec.cancel()
    await Promise.resolve()
    expect(invoke.mock.calls.some(([cmd]) => cmd === 'cancel_transcribe')).toBe(false)

    const pending = rec.transcribe(new Float32Array(1600), hints)
    await vi.waitFor(() => expect(runs).toBe(2))
    rec.cancel()
    await vi.waitFor(() =>
      expect(invoke.mock.calls.filter(([cmd]) => cmd === 'cancel_transcribe')).toHaveLength(1),
    )
    finish({ text: 'tower', ms: 5, gpu: true, fallback: false })
    await expect(pending).resolves.toMatchObject({ text: 'tower' })

    rec.cancel()
    await Promise.resolve()
    expect(invoke.mock.calls.filter(([cmd]) => cmd === 'cancel_transcribe')).toHaveLength(1)
  })
})
