/**
 * Kleiner Tastenhinweis (nur auf größeren Bildschirmen): neben „Weiter“ standardmäßig Enter bzw. die Pfeiltasten, bei
 * Auswahlaufgaben z. B. die Zifferntasten (`keys="1–4"`).
 */
import { t } from '../core/i18n'

export function KeyHint({ keys = 'Enter ↵', title }: { keys?: string; title?: string }) {
  return (
    <span
      className="hidden font-mono text-xs text-muted sm:inline"
      title={title ?? t('drills.keyHint.title')}
    >
      {keys}
    </span>
  )
}
