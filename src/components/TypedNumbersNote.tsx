import { t } from '../core/i18n'

/**
 * Hinweis unter einem Eingabefeld, wie Zahlen getippt zählen: in Worten, so wie man sie spricht – oder (CAS-Modul E3, Rechen-
 * und Einstell-Aufgaben) auch in Ziffern. Gesprochen gelten immer beide Formen.
 */
export function TypedNumbersNote({
  digits,
  className = '',
}: {
  digits: boolean
  className?: string
}) {
  return (
    <p className={`text-xs text-muted ${className}`}>
      {digits ? t('scenario.input.typedDigits') : t('scenario.input.typedWords')}
    </p>
  )
}

/**
 * Unter einem gesprochenen Funkspruch, dessen Zahlen die Anzeige ausgeschrieben hat: Die Erkennung schreibt Ziffern
 * und kann nicht unterscheiden, ob Ziffer für Ziffer gesprochen wurde (bekannte Grenze, docs/spracherkennung.md).
 */
export function SpokenNumbersNote({ className = '' }: { className?: string }) {
  return <p className={`text-xs text-muted ${className}`}>{t('scenario.speech.spokenNumbers')}</p>
}
