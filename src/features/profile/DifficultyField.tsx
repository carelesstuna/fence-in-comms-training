/**
 * Schwierigkeit der Funkübungen (Einfach, Mittel, Schwer) – in den Einstellungen unter „Hören“ und im Onboarding.
 * Kurz erklärt; aufklappbar ein Beispiel aus der Praxis und, mit geladener Sprachausgabe, eine Zeile zum Ausprobieren.
 */
import { useState } from 'react'
import { DIFFICULTY_INFO, LISTEN_DIFFICULTIES, AFTERGLOW_SECONDS } from '../../core/audio/reveal'
import type { ResolvedTransmission } from '../../core/drills/types'
import { t } from '../../core/i18n'
import { useRadioAudio } from '../../platform/audio-context'
import { useApp, type AudioSettings } from '../../state/store'
import { ExchangeAudio, PlayAllButton } from '../../components/audio/ExchangeAudio'
import { TransmissionLine } from '../../components/CallAnatomy'
import { rich } from '../../ui/rich'

const setAudio = (patch: Partial<AudioSettings>) =>
  useApp.getState().setProfile({ audio: { ...useApp.getState().profile.audio, ...patch } })

/** Beispiel: die Startfreigabe, die man zurückliest. */
const SAMPLE: readonly ResolvedTransmission[] = [
  {
    speaker: 'Kutaisi Tower',
    you: false,
    channel: 'radio',
    segments: [
      { text: 'Viper one one', role: 'addressee' },
      { text: 'runway two five', role: 'value' },
      { text: 'wind two seven zero at one two', role: 'info' },
      { text: 'cleared for takeoff', role: 'instruction' },
    ],
  },
]

/** Die Startfreigabe am Stück, wie sie im Beispiel zitiert wird. */
const SAMPLE_TEXT = SAMPLE[0].segments.map((s) => s.text).join(', ')

const bold = { b: (s: string) => <b>{s}</b> }

export function DifficultyField({ name = 'listen-difficulty' }: { name?: string }) {
  const difficulty = useApp((s) => s.profile.audio.difficulty)
  const audio = useRadioAudio()
  const [open, setOpen] = useState(false)
  return (
    <fieldset className="space-y-2 text-sm">
      <legend className="mb-1 font-medium">{t('settings.difficulty.legend')}</legend>
      <p className="text-muted">{t('settings.difficulty.intro')}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {LISTEN_DIFFICULTIES.map((d) => (
          <label
            key={d}
            className={`flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 ${difficulty === d ? 'border-phosphor bg-phosphor/5' : 'border-line hover:border-phosphor-dim'}`}
          >
            <input
              type="radio"
              name={name}
              className="mt-1 accent-[#7dd87d]"
              checked={difficulty === d}
              onChange={() => setAudio({ difficulty: d })}
            />
            <span>
              <span className="font-semibold">{DIFFICULTY_INFO[d].label}</span>
              <span className="block text-muted">{DIFFICULTY_INFO[d].short}</span>
            </span>
          </label>
        ))}
      </div>
      <details
        className="rounded-md border border-line bg-black/20 px-3 py-2"
        onToggle={(e) => setOpen(e.currentTarget.open)}
      >
        <summary className="cursor-pointer text-muted hover:text-text">
          {t('settings.difficulty.examples')}
        </summary>
        <div className="mt-2 space-y-2">
          <p>
            {rich(t('settings.difficulty.exampleSituation', SAMPLE_TEXT), {
              call: (s) => (
                <span lang="en" className="font-mono">
                  {s}
                </span>
              ),
            })}
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>{rich(t('settings.difficulty.easyExample'), bold)}</li>
            <li>{rich(t('settings.difficulty.mediumExample', AFTERGLOW_SECONDS), bold)}</li>
            <li>{rich(t('settings.difficulty.hardExample'), bold)}</li>
          </ul>
          <p className="text-muted">{t('settings.difficulty.quotedNote')}</p>
          {open && audio.available && <TryOut />}
        </div>
      </details>
    </fieldset>
  )
}

/** Eine Zeile zum Ausprobieren in der gewählten Schwierigkeit; „Antworten“ tut so, als wäre die Aufgabe gelöst. */
function TryOut() {
  const difficulty = useApp((s) => s.profile.audio.difficulty)
  const [answered, setAnswered] = useState(false)
  return (
    <div className="rounded-md border border-line bg-panel px-3 py-2">
      <ExchangeAudio transmissions={SAMPLE} cast="schwierigkeit-probe" listen answered={answered}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted">
            {t('settings.difficulty.tryOut', DIFFICULTY_INFO[difficulty].label)}
          </span>
          <span className="flex items-center gap-2">
            {difficulty !== 'easy' && (
              <button
                type="button"
                onClick={() => setAnswered(!answered)}
                className="rounded-md border border-line px-2 py-0.5 text-xs text-muted hover:border-phosphor-dim hover:text-phosphor"
              >
                {answered
                  ? t('settings.difficulty.restart')
                  : t('settings.difficulty.simulateAnswer')}
              </button>
            )}
            <PlayAllButton />
          </span>
        </div>
        <TransmissionLine t={SAMPLE[0]} neutral />
      </ExchangeAudio>
    </div>
  )
}
