import { afterEach, describe, expect, it, vi } from 'vitest'
import { MODEL_FILE, VOICES, voiceFile } from './tts-config'
import { TtsEngine } from './tts-engine'
import type { TtsStore } from './tts-files'
import type { TtsRequest, TtsResponse } from './tts-worker'

/** Ersatz für den Worker: merkt sich die Nachrichten und antwortet wie der echte. */
class FakeWorker {
  static last: FakeWorker | null = null
  readonly sent: TtsRequest[] = []
  onmessage: ((e: MessageEvent<TtsResponse>) => void) | null = null
  onerror: ((e: ErrorEvent) => void) | null = null

  constructor() {
    FakeWorker.last = this
  }

  postMessage(m: TtsRequest): void {
    this.sent.push(m)
    const reply = (r: TtsResponse) =>
      queueMicrotask(() => this.onmessage?.({ data: r } as MessageEvent<TtsResponse>))
    if (m.type === 'init') reply({ type: 'ready', device: m.device, ms: 1 })
    else if (m.type === 'synth')
      reply({ type: 'audio', id: m.id, samples: new Float32Array(24000), ms: 1 })
  }

  terminate(): void {}
}

function fakeStore(): TtsStore & { names: string[] } {
  const names: string[] = []
  return {
    kind: 'dev',
    names,
    missing: () => Promise.resolve([]),
    download: () => Promise.resolve(),
    read(name) {
      names.push(name)
      return Promise.resolve(new ArrayBuffer(8))
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  FakeWorker.last = null
})

describe('Sprachausgabe: Start', () => {
  it('liest nur Modell und Stimmen und schickt dem Worker keine Lexika', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    const store = fakeStore()
    const engine = new TtsEngine(store, false)
    await engine.load()

    expect(store.names).toEqual([MODEL_FILE, ...VOICES.map((v) => voiceFile(v.id))])
    const init = FakeWorker.last!.sent.find((m) => m.type === 'init')
    expect(init).toBeDefined()
    expect(Object.keys(init!).sort()).toEqual(['device', 'model', 'type'])
    expect(engine.ready).toBe(true)
    engine.dispose()
  })
})
