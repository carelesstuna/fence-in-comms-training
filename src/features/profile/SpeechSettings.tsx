/**
 * Einstellungen fürs Sprechen: Eingabe, Sprechtaste (halten/umschalten), Mikrofon, Modell und ein
 * Mikrofontest mit Pegel und Transkript. Alles bleibt auf diesem Rechner; nichts wird gespeichert.
 * Mikrofon, Modell und Test nutzt auch das Onboarding (`VoiceStep`).
 */
import { useEffect, useReducer, useRef, useState } from 'react'
import { useApp, type SpeechSettings as Settings } from '../../state/store'
import { content } from '../../ui/run'
import { t } from '../../core/i18n'
import { buildHints } from '../../core/speech/hints'
import { initialSpeech, keyLabel, speechReducer } from '../../core/speech/flow'
import { checkRecording, DISCARD_TEXT } from '../../core/speech/transcript'
import { dbfs } from '../../core/speech/pcm'
import { micLabel } from '../../core/speech/mics'
import { acquireMicrophone, type AudioCapture } from '../../platform/audio-capture'
import { useSpeech } from '../../platform/speech-context'
import { isTauri } from '../../platform/env'
import { usePushToTalk } from '../../platform/usePushToTalk'
import { squelch } from '../../platform/squelch'
import { useRadioAudio } from '../../platform/audio-context'
import type { Recognizer } from '../../platform/recognizer'
import { TRANSFORMERS_MODELS } from '../../platform/transformers-config'
import { WHISPER_MODELS, whisperModel } from '../../platform/whisper-config'
import { asrStatus, openModelDir, type AsrStatus } from '../../platform/whisper-recognizer'
import { useAsrDownload } from '../../platform/asr-download'
import { LevelMeter, PttButton } from '../../components/speech/SpeechParts'
import { ModelDownload, ModelLoaded } from '../../components/speech/ModelDownload'
import { Attempts, startTransmission } from '../../components/speech/transmit'
import { setSpeech, useMicList, type MicListState } from './speech-settings'

/** Diese Tasten taugen nicht als Sprechtaste. */
const RESERVED = new Set(['Escape', 'Enter', 'NumpadEnter', 'Tab', 'Backspace'])

export function SpeechSettings() {
  const s = useApp((st) => st.profile.speech)
  const set = setSpeech
  const speech = useSpeech()
  const micList = useMicList(s.input === 'speak')
  const [pickKey, setPickKey] = useState(false)
  const [testing, setTesting] = useState(false)

  // Nächste Taste als Sprechtaste übernehmen (Escape bricht ab)
  useEffect(() => {
    if (!pickKey) return
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (e.code !== 'Escape' && !RESERVED.has(e.code)) setSpeech({ pttKey: e.code })
      setPickKey(false)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [pickKey])

  return (
    <section className="space-y-4 rounded-xl border border-line bg-panel p-5">
      <div>
        <h2 className="font-semibold">{t('settings.speech.heading')}</h2>
        <p className="mt-1 text-sm text-muted">{t('settings.speech.intro')}</p>
      </div>

      <p className="text-xs text-muted">{t('settings.speech.knownLimit')}</p>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="speech-input"
            checked={s.input === 'type'}
            onChange={() => set({ input: 'type' })}
          />
          {t('settings.speech.inputType')}
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="speech-input"
            checked={s.input === 'speak'}
            onChange={() => set({ input: 'speak' })}
          />
          {t('settings.speech.inputSpeak')}
        </label>
      </div>

      <div className="grid gap-3 text-sm sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center">
        <span className="text-muted">{t('settings.speech.pttKey')}</span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border border-line bg-black/30 px-2 py-0.5 font-mono">
            {keyLabel(s.pttKey)}
          </span>
          <button
            className="rounded-md border border-line px-2.5 py-1 hover:border-phosphor"
            onClick={() => setPickKey(true)}
          >
            {pickKey ? t('settings.speech.pickKeyWaiting') : t('settings.speech.pickKey')}
          </button>
          {s.pttKey !== 'Space' && (
            <button className="text-muted hover:text-text" onClick={() => set({ pttKey: 'Space' })}>
              {t('settings.speech.spaceKey')}
            </button>
          )}
        </div>

        <span className="text-muted">{t('settings.speech.pttMode')}</span>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="ptt-mode"
              checked={s.pttMode === 'hold'}
              onChange={() => set({ pttMode: 'hold' })}
            />
            {t('settings.speech.pttHold')}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="ptt-mode"
              checked={s.pttMode === 'toggle'}
              onChange={() => set({ pttMode: 'toggle' })}
            />
            {t('settings.speech.pttToggle')}
          </label>
        </div>

        <span className="text-muted">{t('settings.speech.mic')}</span>
        <MicField settings={s} list={micList} />

        <span className="text-muted">{t('settings.speech.model')}</span>
        {isTauri() ? (
          <DesktopModel settings={s} set={set} />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label={t('settings.speech.modelLabel')}
              value={s.model}
              onChange={(e) => set({ model: e.target.value })}
              className="rounded-md border border-line bg-black/30 px-2 py-1"
            >
              {TRANSFORMERS_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {t('settings.speech.modelOption', m.label, m.sizeMb, t(m.noteKey))}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2" title={t('settings.speech.webgpuTitle')}>
              <input
                type="checkbox"
                checked={s.gpu}
                onChange={(e) => set({ gpu: e.target.checked })}
              />
              {t('settings.speech.webgpu')}
            </label>
          </div>
        )}

        <span className="text-muted">{t('settings.speech.click')}</span>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={s.squelch}
            onChange={(e) => set({ squelch: e.target.checked })}
          />
          {t('settings.speech.squelch')}
        </label>
      </div>

      <div className="text-sm">
        <span className="text-muted">{t('settings.speech.recognitionLabel')}</span>
        {speech.status === 'ready' && (
          <span className="text-emerald-300">{t('settings.speech.ready', speech.engineLabel)}</span>
        )}
        {speech.status === 'loading' && (
          <span>
            {t(
              'settings.speech.loading',
              speech.engineLabel,
              speech.progress > 0 ? Math.round(speech.progress * 100) : undefined,
            )}
          </span>
        )}
        {speech.status === 'idle' && (
          <button
            className="underline"
            onClick={() => void speech.ensureLoaded().catch(() => undefined)}
          >
            {t('settings.speech.loadNow', speech.engineLabel)}
          </button>
        )}
        {speech.status === 'error' && <span className="text-red-300">{speech.error}</span>}
      </div>

      {!testing ? (
        <button
          className="rounded-lg border border-line px-3 py-1.5 text-sm hover:border-phosphor"
          onClick={() => setTesting(true)}
        >
          🎙 {t('settings.speech.micTest')}
        </button>
      ) : (
        <MicTest settings={s} onOpened={micList.refresh} onClose={() => setTesting(false)} />
      )}
    </section>
  )
}

/**
 * Mikrofon wählen und die Browser-Filter. Die Namen der Mikrofone holt `useMicList(true)` beim Öffnen selbst; nur wenn
 * das scheitert (Freigabe abgelehnt), gibt es „Erneut versuchen“.
 */
export function MicField({ settings: s, list }: { settings: Settings; list: MicListState }) {
  const { mics, revealing, error: micError, reveal } = list
  const set = setSpeech
  const savedMissing = !!s.micId && !!mics && !mics.devices.some((d) => d.deviceId === s.micId)
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <select
          aria-label={t('settings.speech.mic')}
          value={s.micId}
          onChange={(e) => set({ micId: e.target.value })}
          className="w-full min-w-0 truncate rounded-md border border-line bg-black/30 px-2 py-1 sm:w-auto sm:max-w-md"
        >
          <option value="">{t('settings.mic.default', mics?.defaultLabel || undefined)}</option>
          {savedMissing && (
            <option value={s.micId}>
              {mics?.named ? t('settings.mic.savedMissing') : t('settings.mic.saved')}
            </option>
          )}
          {mics?.devices.map((d) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label}
            </option>
          ))}
        </select>
        {revealing && <span className="text-xs text-muted">{t('settings.mic.searching')}</span>}
        <label className="flex items-center gap-2" title={t('settings.mic.filtersTitle')}>
          <input
            type="checkbox"
            checked={s.micFilters}
            onChange={(e) => set({ micFilters: e.target.checked })}
          />
          {t('settings.mic.filters')}
        </label>
      </div>
      {micError && !mics?.named && (
        <p className="text-red-300">
          {micError}{' '}
          <button className="underline hover:text-text" onClick={reveal}>
            {t('settings.mic.retry')}
          </button>
        </p>
      )}
    </div>
  )
}

/**
 * Desktop-App: whisper.cpp-Modelle (vorhanden oder nicht), Grafikkarte und der eigene Modell-Ordner.
 * `compact` (Onboarding): ohne Zeile zum Modell-Ordner. `blocked`: siehe `ModelDownload`.
 */
export function DesktopModel({
  settings,
  set,
  compact = false,
  blocked,
}: {
  settings: Settings
  set: (patch: Partial<Settings>) => void
  compact?: boolean
  blocked?: string
}) {
  const [status, setStatus] = useState<AsrStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [checks, recheck] = useReducer((n: number) => n + 1, 0)
  const speech = useSpeech()
  // Ein fertiger Download (auch einer, der auf einer anderen Seite begann) ändert, was fehlt
  const { finished, lastFinished } = useAsrDownload()
  const [finishedAtMount] = useState(finished)

  useEffect(() => {
    let cancelled = false
    asrStatus()
      .then((st) => {
        if (cancelled) return
        setStatus(st)
        setError(null)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e))
      })
    return () => {
      cancelled = true
    }
  }, [checks, finished])

  const found = (id: string) => status?.models.find((m) => m.id === id)
  const selected = found(settings.desktopModel)
  const again = () => {
    recheck()
    // Ein eben abgelegtes Modell gleich laden (ein Fehler vorher wird damit neu versucht)
    if (speech.status === 'error') void speech.ensureLoaded().catch(() => undefined)
  }
  // Eben geladen (solange diese Ansicht offen ist, auch wenn der Download vorher anderswo begann):
  // Bestätigung stehen lassen und die Erkennung gleich vorbereiten
  const justLoaded = finished > finishedAtMount && lastFinished === settings.desktopModel
  const downloaded = () => {
    recheck()
    void speech.ensureLoaded().catch(() => undefined)
  }
  const loadedLabel = whisperModel(settings.desktopModel)?.label ?? settings.desktopModel
  const next =
    speech.status === 'ready'
      ? t('settings.speech.readyToSpeak')
      : speech.status === 'loading'
        ? t('settings.speech.preparing')
        : ''

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label={t('settings.speech.modelLabel')}
          value={settings.desktopModel}
          onChange={(e) => set({ desktopModel: e.target.value })}
          className="rounded-md border border-line bg-black/30 px-2 py-1"
        >
          {WHISPER_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {t(
                'settings.speech.modelOption',
                m.label,
                m.sizeMb,
                t(m.noteKey),
                !!status && !found(m.id)?.path,
              )}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2" title={gpuTitle(status)}>
          <input
            type="checkbox"
            checked={settings.desktopGpu && !noGpu(status)}
            disabled={noGpu(status)}
            onChange={(e) => set({ desktopGpu: e.target.checked })}
          />
          {t('settings.speech.desktopGpu')}
        </label>
      </div>
      {error && <p className="text-red-300">{error}</p>}
      {status && !status.available && (
        <p className="text-red-300">{t('settings.speech.notIncluded')}</p>
      )}
      {selected && !selected.path && (
        <ModelDownload
          key={settings.desktopModel}
          modelId={settings.desktopModel}
          onDone={downloaded}
          blocked={blocked}
        />
      )}
      {justLoaded && selected?.path && <ModelLoaded label={loadedLabel} next={next} />}
      {status && !compact && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>
            {t('settings.speech.modelDirLabel')}{' '}
            <span className="font-mono">{status.modelDir}</span>
          </span>
          <button
            className="rounded border border-line px-2 py-0.5 hover:border-phosphor"
            onClick={() => void openModelDir().catch((e: unknown) => setError(String(e)))}
          >
            {t('settings.speech.openDir')}
          </button>
          <button
            className="rounded border border-line px-2 py-0.5 hover:border-phosphor"
            onClick={again}
          >
            {t('settings.speech.recheck')}
          </button>
        </div>
      )}
    </div>
  )
}

/** Keine Grafikkarte: Die Version kann kein Vulkan, oder whisper-cli hat beim letzten Lauf kein Vulkan-Gerät gefunden. */
const noGpu = (status: AsrStatus | null) => status?.gpu === false || status?.gpuDevice === false

function gpuTitle(status: AsrStatus | null): string {
  if (status?.gpu === false) return t('settings.speech.gpuNoVulkan')
  if (status?.gpuDevice === false) return t('settings.speech.gpuNoDevice')
  return t('settings.speech.gpuVulkan')
}

/** Sprechtaste ausprobieren: Pegel, Länge und was erkannt wurde. */
export function MicTest({
  settings,
  onOpened,
  onClose,
}: {
  settings: Settings
  onOpened: () => void
  onClose: () => void
}) {
  const speech = useSpeech()
  const [state, dispatch] = useReducer(speechReducer, initialSpeech)
  const [capture, setCapture] = useState<AudioCapture | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const ensureLoaded = speech.ensureLoaded
  const radio = useRadioAudio()
  const attempts = useRef(new Attempts())
  const running = useRef<Recognizer | null>(null)

  useEffect(() => {
    let release: (() => void) | null = null
    let cancelled = false
    ensureLoaded().catch(() => undefined)
    acquireMicrophone({ deviceId: settings.micId || undefined, filters: settings.micFilters })
      .then((m) => {
        if (cancelled) return m.release()
        release = m.release
        setCapture(m.capture)
        onOpened()
      })
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      cancelled = true
      release?.()
    }
  }, [settings.micId, settings.micFilters, ensureLoaded, onOpened])

  const sending = state.phase === 'sending'
  const press = () => {
    if (!capture || !['ready', 'review', 'discarded', 'error'].includes(state.phase)) return
    startTransmission({
      stopRadio: radio.stop,
      startCapture: () => capture.start(),
      squelch: settings.squelch ? () => squelch('open') : undefined,
    })
    dispatch({ type: 'press', at: performance.now() })
  }
  const release = () => {
    if (!capture || !sending) return
    dispatch({ type: 'release', at: performance.now() })
    if (settings.squelch) squelch('close')
    const current = attempts.current.next()
    void capture
      .stop()
      .then(async (rec) => {
        if (!current()) return
        dispatch({ type: 'recorded', stats: rec.stats })
        setInfo(
          t(
            'settings.micTest.stats',
            rec.stats.durationMs,
            dbfs(rec.stats.peak),
            rec.stats.voicedMs,
          ),
        )
        if (checkRecording(rec.stats)) return
        const r = await ensureLoaded()
        if (!current()) return
        running.current = r
        const out = await r.transcribe(rec.pcm, buildHints(content)).finally(() => {
          if (current()) running.current = null
        })
        if (!current()) return
        setInfo((i) => `${i} · ${t('settings.micTest.recognizedIn', out.ms)}`)
        dispatch({ type: 'recognized', raw: out.text })
      })
      .catch((e: unknown) => {
        if (current())
          dispatch({ type: 'failed', error: e instanceof Error ? e.message : String(e) })
      })
  }
  const cancel = () => {
    attempts.current.cancel()
    running.current?.cancel?.()
    running.current = null
    setInfo((i) => (i ? `${i} · ${t('settings.micTest.cancelled')}` : i))
    dispatch({ type: 'cancel' })
  }
  usePushToTalk({
    enabled: !!capture,
    keyCode: settings.pttKey,
    mode: settings.pttMode,
    sending,
    onPress: press,
    onRelease: release,
  })

  return (
    <div className="space-y-2 rounded-lg border border-line bg-black/20 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <PttButton
          sending={sending}
          toggle={settings.pttMode === 'toggle'}
          disabled={!capture || state.phase === 'recognizing'}
          onPress={press}
          onRelease={release}
        />
        <span className="text-muted">
          {t('settings.micTest.example', 'Radio check, how do you read?')}
        </span>
        <button className="ml-auto text-muted hover:text-text" onClick={onClose}>
          {t('settings.micTest.end')}
        </button>
      </div>
      <p className="text-xs text-muted">{t('settings.micTest.headset')}</p>
      <LevelMeter capture={capture} />
      {capture?.deviceLabel && (
        <p className="text-xs text-muted">
          {t('settings.micTest.device', micLabel(capture.deviceLabel))}
        </p>
      )}
      {error && <p className="text-red-300">{error}</p>}
      {state.phase === 'recognizing' && (
        <p className="text-muted">
          {t('settings.micTest.recognizing')}
          {state.recorded && (
            <button type="button" className="ml-2 underline hover:text-text" onClick={cancel}>
              {t('common.cancel')}
            </button>
          )}
        </p>
      )}
      {state.phase === 'review' && (
        <p>
          {t('settings.micTest.recognized')}{' '}
          <span lang="en" className="font-mono">
            „{state.transcript?.text}“
          </span>
        </p>
      )}
      {state.phase === 'discarded' && state.discard && (
        <p className="text-amber-hud">{DISCARD_TEXT[state.discard]}</p>
      )}
      {state.phase === 'error' && <p className="text-red-300">{state.error}</p>}
      {info && <p className="text-xs text-muted">{info}</p>}
    </div>
  )
}
