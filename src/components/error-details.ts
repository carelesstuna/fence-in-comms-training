/**
 * „Technische Details“ der Fehlerseite (zum Kopieren in eine Fehlermeldung). Mit Version der App, damit sich ein
 * gemeldeter Fehler samt Würfelstand mit demselben Stand nachstellen lässt.
 */
import { t } from '../core/i18n'
import { APP_VERSION } from '../core/version'

export interface ErrorReport {
  error: Error
  route?: string
  seed?: string | null
  at?: string
  userAgent?: string
  componentStack?: string
}

export function errorDetails({
  error,
  route,
  seed,
  at,
  userAgent,
  componentStack,
}: ErrorReport): string {
  return [
    t('drills.errorDetails.error', error.name, error.message),
    t('drills.errorDetails.version', APP_VERSION),
    t('drills.errorDetails.route', String(route)),
    seed ? t('drills.errorDetails.seed', seed) : null,
    t('drills.errorDetails.time', String(at)),
    t('drills.errorDetails.browser', userAgent ?? ''),
    componentStack ? `\n${t('drills.errorDetails.components', componentStack)}` : null,
  ]
    .filter((x) => x !== null)
    .join('\n')
}
