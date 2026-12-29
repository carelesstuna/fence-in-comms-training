/**
 * Anzeige und Ansage der Regler unter „Hören“: Lautstärke in Prozent, Tempo in Worten – Screenreader lesen sonst nur den
 * rohen Wert („0.8“).
 */
import { t } from '../../core/i18n'

/** „80 %“ */
export function volumeText(volume: number): string {
  return t('settings.audio.volumeValue', Math.round(volume * 100))
}

/** „langsamer“, „normal“ oder „schneller“ */
export function tempoWord(tempo: number): string {
  return t(
    tempo < 0.97
      ? 'settings.audio.tempoSlower'
      : tempo > 1.03
        ? 'settings.audio.tempoFaster'
        : 'settings.audio.tempoNormal',
  )
}

/** „schneller (1,15)“ */
export function tempoText(tempo: number): string {
  return t('settings.audio.tempoValue', tempoWord(tempo), tempo)
}
