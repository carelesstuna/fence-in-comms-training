import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { phonemize, splitPhonemes, tokenIds } from '../core/audio/g2p'
import { builtinLookup } from '../core/audio/lexicon-builtin'
import type { TtsRequest, TtsResponse } from './tts-worker'

/** Ersatz für onnxruntime: merkt sich die Token jedes Laufs und liefert kurze Stille. */
const runs = vi.hoisted(() => [] as number[][])
vi.mock('onnxruntime-web/webgpu', () => {
  class Tensor {
    constructor(
      readonly type: string,
      readonly data: ArrayLike<number | bigint>,
      readonly dims: number[],
    ) {}
  }
  const session = {
    run(feeds: Record<string, Tensor>) {
      runs.push(Array.from(feeds.input_ids.data, Number))
      return Promise.resolve({ waveform: { data: new Float32Array(100) } })
    },
  }
  return {
    env: { wasm: {} },
    Tensor,
    InferenceSession: { create: () => Promise.resolve(session) },
  }
})

const posted: TtsResponse[] = []
const scope = {
  location: { href: 'http://localhost/' },
  onmessage: null as ((e: { data: TtsRequest }) => void) | null,
  postMessage: (m: TtsResponse) => posted.push(m),
}
const send = (m: TtsRequest) => scope.onmessage!({ data: m })
const next = (type: TtsResponse['type']) =>
  vi.waitFor(() => {
    const m = posted.find((p) => p.type === type)
    if (!m) throw new Error(`keine Antwort ${type}`)
    return m
  })

beforeAll(async () => {
  vi.stubGlobal('self', scope)
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('// onnxruntime')))
  await import('./tts-worker')
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('Sprachausgabe im Worker', () => {
  it('startet ohne Lexika vom Hauptthread und spricht mit dem Teil-Lexikon aus dem Paket', async () => {
    send({ type: 'init', model: new ArrayBuffer(8), device: 'wasm' })
    expect(await next('ready')).toMatchObject({ type: 'ready', device: 'wasm' })

    send({ type: 'voice', id: 'af_heart', data: new Float32Array(256 * 512).buffer })
    send({
      type: 'synth',
      id: 1,
      text: 'Tower, Viper one one, radio check',
      voice: 'af_heart',
      speed: 1,
    })
    expect(await next('audio')).toMatchObject({ type: 'audio', id: 1 })
    expect(posted.filter((p) => p.type === 'error')).toEqual([])

    const expected = splitPhonemes(
      phonemize('Tower, Viper one one, radio check', builtinLookup('us'), 'us'),
    )
      .filter(Boolean)
      .map(tokenIds)
    expect(runs).toEqual(expected)
  })
})
