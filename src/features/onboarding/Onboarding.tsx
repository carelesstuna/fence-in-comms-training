import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { KeyHint } from '../../components/KeyHint'
import { focusStepStart } from '../../ui/step-keys'
import { t } from '../../core/i18n'
import { placeableModules } from '../../core/progress/progress'
import { useApp } from '../../state/store'
import { rich } from '../../ui/rich'
import { content } from '../../ui/run'
import { CallsignFields, CompactField, SimFields } from '../profile/ProfileFields'
import { VoiceStep } from './VoiceStep'

const STEPS = [
  'settings.onboarding.stepWelcome',
  'settings.onboarding.stepSims',
  'settings.onboarding.stepCallsign',
  'settings.onboarding.stepVoice',
  'settings.onboarding.stepPlacement',
] as const

const bold = { b: (s: string) => <b>{s}</b> }

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [known, setKnown] = useState<string[]>([])
  const finishOnboarding = useApp((s) => s.finishOnboarding)
  const navigate = useNavigate()
  const placeable = placeableModules(content)
  // Nach jedem Schritt beginnt Tab wieder oben in der Karte (Enter/→ = Weiter, ← = Zurück)
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => focusStepStart(card.current), [step])

  const finish = () => {
    finishOnboarding()
    if (known.length) navigate(`/placement/${known[0]}?next=${known.slice(1).join(',')}`)
    else navigate('/')
  }

  return (
    <div className="mx-auto max-w-[clamp(42rem,60vw,72rem)]">
      <ol className="mb-6 flex gap-2" aria-label={t('settings.onboarding.stepsLabel')}>
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1" aria-current={i === step ? 'step' : undefined}>
            <div className={`h-1 rounded-full ${i <= step ? 'bg-phosphor' : 'bg-white/10'}`} />
            <div className={`mt-1 text-xs ${i === step ? 'text-phosphor' : 'text-muted'}`}>
              {t(s)}
            </div>
          </li>
        ))}
      </ol>

      <div
        ref={card}
        tabIndex={-1}
        className="rounded-xl border border-line bg-panel p-6 outline-none"
      >
        {step === 0 && (
          <div className="space-y-4">
            <div className="font-mono text-xs tracking-[0.2em] text-phosphor uppercase">
              {t('settings.onboarding.kicker')}
            </div>
            <h1 className="text-2xl font-semibold text-white">{t('settings.onboarding.title')}</h1>
            <p>{t('settings.onboarding.intro')}</p>
            <ul className="space-y-1.5 text-[0.95rem]">
              <li>
                <span className="text-phosphor">▸</span>{' '}
                {rich(t('settings.onboarding.pointAnatomy'), bold)}
              </li>
              <li>
                <span className="text-phosphor">▸</span> {t('settings.onboarding.pointMix')}
              </li>
              <li>
                <span className="text-phosphor">▸</span>{' '}
                {rich(t('settings.onboarding.pointRandom'), bold)}
              </li>
              <li>
                <span className="text-phosphor">▸</span> {t('settings.onboarding.pointSims')}
              </li>
            </ul>
            <p className="text-xs text-muted">
              {t('drills.legal.short')} {t('settings.onboarding.legalMore')}
            </p>
          </div>
        )}
        {step === 1 && (
          <div>
            <h2 className="mb-4 text-xl font-semibold text-white">
              {t('settings.onboarding.simsHeading')}
            </h2>
            <SimFields />
          </div>
        )}
        {step === 2 && (
          <div>
            <h2 className="mb-1 text-xl font-semibold text-white">
              {t('settings.onboarding.callsignHeading')}
            </h2>
            <p className="mb-4 text-sm text-muted">{t('settings.onboarding.callsignNote')}</p>
            <CallsignFields />
          </div>
        )}
        {step === 3 && <VoiceStep />}
        {step === 4 && (
          <div>
            <h2 className="mb-1 text-xl font-semibold text-white">
              {t('settings.onboarding.placementHeading')}
            </h2>
            <p className="mb-2 text-sm text-muted">{t('settings.onboarding.placementIntro')}</p>
            <p className="mb-4 text-sm text-muted">{t('settings.onboarding.placementSkip')}</p>
            <div className="space-y-2">
              {placeable.map((m) => {
                const on = known.includes(m.id)
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${on ? 'border-phosphor bg-phosphor/5' : 'border-line bg-panel-2'}`}
                  >
                    <input
                      type="checkbox"
                      className="mt-1 accent-[#7dd87d]"
                      checked={on}
                      onChange={() =>
                        setKnown(on ? known.filter((k) => k !== m.id) : [...known, m.id])
                      }
                    />
                    <span>
                      <span className="font-semibold">
                        {t('settings.onboarding.module', m.code, m.title)}
                      </span>
                      <span className="block text-sm text-muted">{m.subtitle}</span>
                    </span>
                  </label>
                )
              })}
              {placeable.length === 0 && (
                <p className="text-muted">{t('settings.onboarding.noPlacement')}</p>
              )}
            </div>
            <p className="mt-3 text-sm text-muted">{t('settings.onboarding.nothingMarked')}</p>
            <h3 className="mt-5 mb-2 font-semibold">{t('settings.onboarding.compactHeading')}</h3>
            <CompactField note={t('settings.onboarding.compactNote')} />
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-between">
        <button
          data-step-back
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
          className={`rounded-lg px-3 py-2 text-muted hover:text-text ${step === 0 ? 'invisible' : ''}`}
        >
          ← {t('common.back')}
        </button>
        <span className="flex items-center gap-2">
          <KeyHint />
          {step < STEPS.length - 1 ? (
            <button
              data-step-next
              onClick={() => setStep(step + 1)}
              className="rounded-lg bg-phosphor px-5 py-2 font-semibold text-ink"
            >
              {t('common.next')} →
            </button>
          ) : (
            <button
              data-step-next
              onClick={finish}
              className="rounded-lg bg-phosphor px-5 py-2 font-semibold text-ink"
            >
              {known.length
                ? t('settings.onboarding.startPlacement')
                : t('settings.onboarding.letsGo')}{' '}
              →
            </button>
          )}
        </span>
      </div>
    </div>
  )
}
