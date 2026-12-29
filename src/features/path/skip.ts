/**
 * Kleine Helfer zu „Direkt zu Modul …“ (SkipToModule), ohne React – damit Ausbildungsweg und Einstufung dieselben
 * Ziele für den Fokus nutzen und sich die Texte testen lassen.
 */
import { t } from '../../core/i18n'

/** ID der Überschrift eines Moduls: Dorthin geht der Fokus, nachdem „Direkt zu Modul …“ das Modul geöffnet hat. */
export function moduleHeadingId(moduleId: string): string {
  return `modul-${moduleId}`
}

/** Beschriftung des Bestätigungsknopfs – „öffnen“, nicht „freischalten“: Gesperrt ist nichts endgültig. */
export function skipConfirmLabel(code: string): string {
  return t('learn.skip.confirm', code)
}
