/**
 * Spracherkennung in der Desktop-App: whisper.cpp über die Tauri-Befehle aus `src-tauri/src/asr.rs`.
 * Die Aufnahme geht als WAV (16 kHz mono) an Rust. whisper.cpp rechnet im App-Prozess (das Modell
 * bleibt geladen; Rückfall: `whisper-cli` je Funkspruch) auf der Grafikkarte (Vulkan) oder der CPU.
 * Ob die Grafikkarte wirklich gerechnet hat, meldet Rust nach jedem Lauf (whisper.cpp fällt ohne
 * Vulkan-Gerät still auf die CPU zurück). `@tauri-apps/api` wird erst hier geladen, die
 * Browser-Version bleibt frei davon.
 */
import { t } from '../core/i18n'
import { ASR_RATE, encodeWav } from '../core/speech/pcm'
import type { RecognitionHints } from '../core/speech/hints'
import { RecognizerError, type RawTranscript, type Recognizer } from './recognizer'
import { whisperModel } from './whisper-config'

export interface AsrModelStatus {
  id: string
  file: string
  size: number
  /** Fundort; `null`, wenn das Modell (oder sein VAD-Modell) fehlt. */
  path: string | null
  /** Fehlende Dateien, die in den Modell-Ordner gehören. */
  missing: string[]
  /**
   * Davon liegen mit passendem Namen und passender Größe, aber falscher Prüfsumme da: Sie werden
   * nicht benutzt, „Laden“ ersetzt sie.
   */
  invalid: string[]
  /** So viele Bytes lädt „Laden“ (die fehlenden Dateien). */
  download: number
}

/** Fortschritt beim Nachladen (aus `download_model` in asr.rs). */
export type DownloadEvent =
  | { kind: 'progress'; file: string; done: number; total: number }
  /** Verbindung abgerissen, Rust setzt gleich an derselben Stelle fort. */
  | { kind: 'retry'; file: string; attempt: number; max: number }
  | { kind: 'verified'; file: string }

export interface AsrStatus {
  /** whisper.cpp ist dabei. */
  available: boolean
  /** Die Vulkan-Version ist dabei. */
  gpu: boolean
  /**
   * Hat whisper.cpp beim letzten Lauf auf der Grafikkarte ein Vulkan-Gerät gefunden?
   * `null`: Seit dem Start lief noch nichts auf der Grafikkarte.
   */
  gpuDevice: boolean | null
  /** Hierhin gehören weitere Modelle. */
  modelDir: string
  models: AsrModelStatus[]
}

interface TauriTranscript {
  text: string
  /** Samt Laden des Modells, falls es erst geladen werden musste. */
  ms: number
  gpu: boolean
  fallback: boolean
  /** whisper.cpp im App-Prozess; `false`: Es hat `whisper-cli` gerechnet (Rückfall). */
  inProcess: boolean
}

const core = () => import('@tauri-apps/api/core')

export async function asrStatus(): Promise<AsrStatus> {
  return (await core()).invoke<AsrStatus>('asr_status')
}

export async function openModelDir(): Promise<void> {
  await (await core()).invoke('open_model_dir')
}

/**
 * Modell von der Originalquelle (Hugging Face, fester Stand) in den eigenen Modell-Ordner laden.
 * Rust prüft Größe und SHA-256; erst dann liegt die Datei dort.
 */
export async function downloadModel(
  id: string,
  onEvent: (e: DownloadEvent) => void,
): Promise<void> {
  const { Channel, invoke } = await core()
  const channel = new Channel<DownloadEvent>()
  channel.onmessage = onEvent
  try {
    await invoke('download_model', { id, onEvent: channel })
  } catch (e) {
    // Rust liefert die Meldung als Text
    throw new Error(typeof e === 'string' ? e : e instanceof Error ? e.message : String(e), {
      cause: e,
    })
  }
}

export async function cancelDownload(): Promise<void> {
  await (await core()).invoke('cancel_download')
}

/** Rohdaten für `transcribe`: 4 Byte Länge, JSON mit den Optionen, dann die WAV-Datei. */
export function transcribeBody(
  pcm16k: Float32Array,
  options: { model: string; prompt: string; gpu: boolean },
): Uint8Array {
  const json = new TextEncoder().encode(JSON.stringify(options))
  const wav = encodeWav(pcm16k, ASR_RATE)
  const body = new Uint8Array(4 + json.length + wav.length)
  new DataView(body.buffer).setUint32(0, json.length, true)
  body.set(json, 4)
  body.set(wav, 4 + json.length)
  return body
}

/**
 * Rechengerät nach dem Stand von Rust: die Grafikkarte nur, wenn gewünscht, die Vulkan-Version dabei
 * ist und der letzte Lauf kein „kein Vulkan-Gerät“ gemeldet hat.
 */
export function asrDevice(
  status: Pick<AsrStatus, 'gpu' | 'gpuDevice'>,
  wantGpu: boolean,
): 'gpu' | 'cpu' {
  return wantGpu && status.gpu && status.gpuDevice !== false ? 'gpu' : 'cpu'
}

/** Eine halbe Sekunde Stille – zum Aufwärmen (der allererste Lauf übersetzt die Shader der Grafikkarte). */
const WARMUP = new Float32Array(ASR_RATE / 2)

export class WhisperCliRecognizer implements Recognizer {
  readonly id = 'whisper-cli'
  /**
   * Rechnet die Grafikkarte? Vor dem ersten Lauf der Wunsch, danach was whisper.cpp gemeldet hat:
   * Nach einem Rückfall auf die CPU oder ohne Vulkan-Gerät bleibt es bei der CPU.
   */
  device: 'gpu' | 'cpu'
  private loading: Promise<void> | null = null
  /** Laufende Erkennungen eines Funkspruchs (ohne das Aufwärmen). */
  private active = 0

  constructor(
    readonly model: string,
    private readonly wantGpu: boolean,
  ) {
    this.device = wantGpu ? 'gpu' : 'cpu'
  }

  load(): Promise<void> {
    this.loading ??= this.prepare().catch((e: unknown) => {
      this.loading = null
      throw e
    })
    return this.loading
  }

  private async prepare(): Promise<void> {
    const status = await asrStatus()
    if (!status.available) throw new RecognizerError(t('app.speech.notIncluded'))
    const m = status.models.find((x) => x.id === this.model)
    const label = whisperModel(this.model)?.label ?? this.model
    if (!m?.path) {
      throw new RecognizerError(t('app.speech.modelMissing', label), true)
    }
    this.device = asrDevice(status, this.wantGpu)
    // Aufwärmen: prüft, dass alles läuft, und erledigt das Übersetzen der Shader vor dem ersten Funkspruch
    await this.run(WARMUP, '')
  }

  async transcribe(pcm16k: Float32Array, hints: RecognitionHints): Promise<RawTranscript> {
    await this.load()
    this.active++
    try {
      return await this.run(pcm16k, hints.prompt)
    } finally {
      this.active--
    }
  }

  /**
   * Laufende Erkennung abbrechen: Rust meldet sofort zurück und hält whisper.cpp an (bzw. beendet
   * `whisper-cli`), `transcribe` scheitert dann.
   */
  cancel(): void {
    if (this.active === 0) return
    void core()
      .then(({ invoke }) => invoke('cancel_transcribe'))
      .catch(() => undefined)
  }

  private async run(pcm16k: Float32Array, prompt: string): Promise<RawTranscript> {
    const { invoke } = await core()
    try {
      const r = await invoke<TauriTranscript>(
        'transcribe',
        transcribeBody(pcm16k, { model: this.model, prompt, gpu: this.device === 'gpu' }),
      )
      // Ehrlich anzeigen, wer gerechnet hat (auch ohne Fehler kann whisper.cpp kein Vulkan-Gerät finden)
      this.device = r.gpu ? 'gpu' : 'cpu'
      return { text: r.text, ms: r.ms }
    } catch (e) {
      throw new RecognizerError(
        typeof e === 'string' ? e : e instanceof Error ? e.message : String(e),
      )
    }
  }

  dispose(): void {}
}
