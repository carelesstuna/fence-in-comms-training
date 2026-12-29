/**
 * Darstellung: Schriftgröße der ganzen Oberfläche. Die App rechnet fast alles in rem (Tailwind), deshalb wächst mit der
 * Schriftgröße der Wurzel (`html`) auch der Rest – Abstände, Kästen, Breiten. Reine Funktionen ohne React.
 */
import { t } from './i18n'

/** Wählbare Stufen der Schriftgröße (Faktor zur Standardgröße des Browsers). */
export const FONT_SCALES = [
  {
    value: 1,
    get label() {
      return t('feedback.fontScale.standard')
    },
  },
  {
    value: 1.125,
    get label() {
      return t('feedback.fontScale.larger')
    },
  },
  {
    value: 1.25,
    get label() {
      return t('feedback.fontScale.large')
    },
  },
  {
    value: 1.5,
    get label() {
      return t('feedback.fontScale.veryLarge')
    },
  },
] as const

export const DEFAULT_FONT_SCALE = 1

/** Gespeicherter Wert → nächstgelegene erlaubte Stufe; Unsinn (keine Zahl, ≤ 0) → Standard. */
export function normalizeFontScale(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return DEFAULT_FONT_SCALE
  let best: number = DEFAULT_FONT_SCALE
  for (const s of FONT_SCALES)
    if (Math.abs(s.value - value) < Math.abs(best - value)) best = s.value
  return best
}

/**
 * Schriftgröße für `html` als Prozentwert der Browser-Standardgröße – so bleibt eine im Browser eingestellte
 * Grundgröße erhalten. Bei der Standardstufe leer: dann gilt allein das Stylesheet.
 */
export function rootFontSize(scale: unknown): string {
  const s = normalizeFontScale(scale)
  return s === DEFAULT_FONT_SCALE ? '' : `${Math.round(s * 1000) / 10}%`
}

/** „112,5 %“ – Anzeige einer Stufe. */
export function formatScale(scale: number): string {
  return t('feedback.fontScale.percent', Math.round(scale * 1000) / 10)
}
