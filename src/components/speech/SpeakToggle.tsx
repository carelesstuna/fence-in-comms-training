/**
 * Tippen oder Sprechen – der Umschalter über jeder Eingabe eines eigenen Funkspruchs (Funkspruch- und
 * Freitext-Übungen). Die Wahl gilt für alle Übungen (`speak-mode.ts`).
 */
import { t } from '../../core/i18n'
import { setSpeakMode, useSpeakMode } from './speak-mode'

export function SpeakToggle({ className = '' }: { className?: string }) {
  const speak = useSpeakMode()
  return (
    <div
      className={`flex items-center gap-1 text-xs ${className}`}
      role="group"
      aria-label={t('scenario.speech.inputGroup')}
    >
      <button
        type="button"
        aria-pressed={!speak}
        onClick={() => setSpeakMode(false)}
        className={`rounded-md px-2.5 py-1 ${!speak ? 'bg-white/10 text-text' : 'text-muted hover:text-text'}`}
      >
        {t('scenario.speech.type')}
      </button>
      <button
        type="button"
        aria-pressed={speak}
        onClick={() => setSpeakMode(true)}
        className={`rounded-md px-2.5 py-1 ${speak ? 'bg-white/10 text-text' : 'text-muted hover:text-text'}`}
      >
        {t('scenario.speech.speak')}
      </button>
    </div>
  )
}
