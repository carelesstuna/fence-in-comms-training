/**
 * Einstellungen fürs Hören: Gegenstellen sprechen lassen (Sprachausgabe einmalig laden), Lautstärke, Tempo,
 * Empfang, automatisch abspielen, Schwierigkeit der Funkübungen – dazu Hörproben für AM, FM und Intercom.
 */
import { useMemo } from 'react'
import type { ResolvedTransmission } from '../../core/drills/types'
import { t } from '../../core/i18n'
import { useApp, type AudioSettings as Settings } from '../../state/store'
import { useRadioAudio } from '../../platform/audio-context'
import { TTS_DOWNLOAD_MB, VOICES } from '../../platform/tts-config'
import { isTauri } from '../../platform/env'
import { openModelDir } from '../../platform/whisper-recognizer'
import { AudioSetup, ExchangeAudio, PlayAllButton } from '../../components/audio/ExchangeAudio'
import { TransmissionLine } from '../../components/CallAnatomy'
import { rich } from '../../ui/rich'
import { DifficultyField } from './DifficultyField'
import { tempoText, volumeText } from './audio-labels'

const line = (
  speaker: string,
  text: string,
  extra: Partial<ResolvedTransmission> = {},
): ResolvedTransmission => ({
  speaker,
  you: false,
  channel: 'radio',
  segments: [{ text, role: 'info' }],
  ...extra,
})

/** Hörproben: je ein Klang. */
function samples(): ResolvedTransmission[] {
  return [
    line(
      'Kutaisi Tower',
      'Viper one one, runway two five, wind two seven zero at one two, cleared for takeoff',
    ),
    line(
      'Darkstar',
      'Viper one one, single group, BRAA two seven zero, forty-five, twenty-five thousand, hot, hostile',
    ),
    line(
      'JTAC',
      'Hawg one one, type two control, bomb on coordinate, advise when ready for nine line',
      { radio: 'fm' },
    ),
    line('Crew Chief', 'Loud and clear. Chocks in, fire guard posted, cleared to start', {
      channel: 'intercom',
    }),
    // Der Geräuschtext steuert den Klang (zwei Sender gleichzeitig) und bleibt wie in den Inhalten
    line(t('settings.audio.sampleBlockedSpeaker'), '[Pfeifton und Wortfetzen]'),
    line('Viper 1-1', 'Kutaisi Tower, Viper one one, request taxi', { you: true }),
  ]
}

const NOISE = [
  { id: 'realistic', labelKey: 'settings.audio.noiseRealistic' },
  { id: 'clear', labelKey: 'settings.audio.noiseClear' },
] as const satisfies readonly { id: Settings['noise']; labelKey: string }[]

export function AudioSettings() {
  const s = useApp((st) => st.profile.audio)
  const set = (patch: Partial<Settings>) =>
    useApp.getState().setProfile({ audio: { ...useApp.getState().profile.audio, ...patch } })
  const audio = useRadioAudio()
  const probe = useMemo(() => samples(), [])
  const desktop = isTauri()

  return (
    <section
      className="space-y-4 rounded-xl border border-line bg-panel p-5"
      aria-labelledby="hoeren"
    >
      <div>
        <h2 id="hoeren" className="font-semibold">
          {t('settings.audio.heading')}
        </h2>
        <p className="mt-1 text-sm text-muted">{t('settings.audio.intro')}</p>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={s.enabled}
          onChange={(e) => set({ enabled: e.target.checked })}
        />
        {t('settings.audio.enable')}
      </label>

      {s.enabled && (
        <>
          <div className="text-sm">
            <span className="text-muted">{t('settings.audio.ttsLabel')}</span>
            {audio.files === 'checking' && (
              <span className="text-muted">{t('settings.audio.checking')}</span>
            )}
            {audio.files === 'present' && (
              <span>
                {rich(t('settings.audio.loaded', VOICES.length), {
                  ok: (s) => <span className="text-emerald-300">{s}</span>,
                })}
                {audio.engine === 'loading' && (
                  <span className="text-muted">
                    {' '}
                    {t('settings.audio.engineStarting', Math.round(audio.progress * 100))}
                  </span>
                )}
                {audio.engine === 'ready' && (
                  <span className="text-muted"> {t('settings.audio.engineReady')}</span>
                )}
                {audio.rtf > 0 && (
                  <span className="text-muted"> {t('settings.audio.rtf', audio.rtf)}</span>
                )}
              </span>
            )}
            {audio.files === 'missing' && (
              <span className="text-amber-hud">{t('settings.audio.notLoaded')}</span>
            )}
          </div>
          {audio.files === 'missing' && <AudioSetup compact />}
          {audio.files === 'present' && audio.storeKind === 'browser' && (
            <button
              type="button"
              onClick={() => void audio.removeFiles()}
              className="rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:text-text"
            >
              {t('settings.audio.removeFromBrowser', TTS_DOWNLOAD_MB)}
            </button>
          )}
          {desktop && (
            <button
              type="button"
              onClick={() => void openModelDir()}
              className="ml-2 rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:text-text"
            >
              {t('settings.audio.openModelDir')}
            </button>
          )}
          {audio.error && audio.files === 'present' && (
            <p className="text-sm text-red-300">{audio.error}</p>
          )}

          <div className="grid gap-3 text-sm sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center">
            <label htmlFor="audio-volume" className="text-muted">
              {t('settings.audio.volume')}
            </label>
            <div className="flex items-center gap-3">
              <input
                id="audio-volume"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={s.volume}
                aria-valuetext={volumeText(s.volume)}
                onChange={(e) => set({ volume: Number(e.target.value) })}
                className="w-48"
              />
              <span className="w-12 font-mono text-xs text-muted" aria-hidden="true">
                {volumeText(s.volume)}
              </span>
            </div>

            <label htmlFor="audio-tempo" className="text-muted">
              {t('settings.audio.tempo')}
            </label>
            <div className="flex items-center gap-3">
              <input
                id="audio-tempo"
                type="range"
                min={0.8}
                max={1.3}
                step={0.05}
                value={s.tempo}
                aria-valuetext={tempoText(s.tempo)}
                onChange={(e) => set({ tempo: Number(e.target.value) })}
                className="w-48"
              />
              <span className="w-28 font-mono text-xs text-muted" aria-hidden="true">
                {tempoText(s.tempo)}
              </span>
            </div>

            <span className="text-muted">{t('settings.audio.reception')}</span>
            <div className="space-y-1">
              <div
                className="flex flex-wrap gap-x-4 gap-y-1"
                role="radiogroup"
                aria-label={t('settings.audio.reception')}
              >
                {NOISE.map((o) => (
                  <label key={o.id} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="audio-noise"
                      checked={s.noise === o.id}
                      onChange={() => set({ noise: o.id })}
                    />
                    {t(o.labelKey)}
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted">{t('settings.audio.radioCheckNote')}</p>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={s.autoplay}
                onChange={(e) => set({ autoplay: e.target.checked })}
              />
              <span>{t('settings.audio.autoplay')}</span>
            </label>
          </div>

          <DifficultyField name="profil-schwierigkeit" />

          {audio.files === 'present' && (
            <div className="rounded-lg border border-line bg-black/20 px-3 py-3">
              <ExchangeAudio transmissions={probe} cast="profil-hoerprobe">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <span className="text-sm text-muted">{t('settings.audio.samplesIntro')}</span>
                  <PlayAllButton />
                </div>
                <div className="space-y-2">
                  {probe.map((tx, i) => (
                    <TransmissionLine key={i} t={tx} neutral />
                  ))}
                </div>
              </ExchangeAudio>
            </div>
          )}
        </>
      )}
    </section>
  )
}
