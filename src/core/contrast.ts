/**
 * Kontrast zweier Farben nach WCAG 2 (relative Leuchtdichte), auch für halbdurchsichtige Farben über einem Hintergrund.
 * Reine Funktionen; die Tests prüfen damit die Farbwerte der Oberfläche (index.css).
 */

export type Rgb = readonly [number, number, number]

/** „#8fa69a“ oder „#abc“ → Kanäle 0–1. */
export function parseHex(hex: string): Rgb {
  const h = hex.trim().replace(/^#/, '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  if (!/^[0-9a-f]{6}$/i.test(full)) throw new Error(`Keine Farbe: ${hex}`)
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as unknown as Rgb
}

/** Farbe mit Deckkraft `alpha` über einem Hintergrund (z. B. Tailwind `text-muted/50`). */
export function over(fg: Rgb, alpha: number, bg: Rgb): Rgb {
  return fg.map((c, i) => c * alpha + bg[i] * (1 - alpha)) as unknown as Rgb
}

function luminance([r, g, b]: Rgb): number {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** Kontrastverhältnis 1–21; Text braucht mindestens 4,5, Rahmen und Bedienelemente 3. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
