/**
 * Farbwerte der Oberfläche (src/index.css): Text mindestens 4,5:1, Feldrahmen mindestens 3:1 – auf Seite, Kasten und
 * zweitem Kasten. Dazu: „Animationen aus“ wirkt auf die Varianten motion-reduce/motion-safe.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio, over, parseHex } from './contrast'

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
const color = (name: string) => {
  const m = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{3,6})\\s*;`).exec(css)
  if (!m) throw new Error(`--color-${name} fehlt in index.css`)
  return parseHex(m[1])
}

const backgrounds = { ink: color('ink'), panel: color('panel'), 'panel-2': color('panel-2') }

describe('Kontrastrechnung', () => {
  it('stimmt mit bekannten Werten überein', () => {
    expect(contrastRatio(parseHex('#000'), parseHex('#fff'))).toBeCloseTo(21, 5)
    expect(contrastRatio(parseHex('#777777'), parseHex('#ffffff'))).toBeCloseTo(4.48, 2)
    expect(contrastRatio(parseHex('#fff'), parseHex('#fff'))).toBe(1)
    expect(over(parseHex('#ffffff'), 0.5, parseHex('#000000'))[0]).toBeCloseTo(0.5)
  })
})

describe('Farben der Oberfläche', () => {
  it('Text und gedämpfter Text: mindestens 4,5:1 auf allen Hintergründen', () => {
    for (const [name, bg] of Object.entries(backgrounds)) {
      expect(contrastRatio(color('text'), bg), `text auf ${name}`).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(color('muted'), bg), `muted auf ${name}`).toBeGreaterThanOrEqual(4.5)
    }
    // Sim-Kürzel in gewählten Flugzeug-Knöpfen: muted auf phosphor/10 über panel-2
    expect(
      contrastRatio(color('muted'), over(color('phosphor'), 0.1, backgrounds['panel-2'])),
    ).toBeGreaterThanOrEqual(4.5)
  })

  it('Feldrahmen: mindestens 3:1 zu Seite, Kasten und Feld', () => {
    const field = color('line-field')
    for (const [name, bg] of Object.entries(backgrounds)) {
      expect(contrastRatio(field, bg), `Feldrahmen auf ${name}`).toBeGreaterThanOrEqual(3)
      // Feldhintergrund bg-black/30
      expect(
        contrastRatio(field, over(parseHex('#000'), 0.3, bg)),
        `Feldrahmen zum Feld auf ${name}`,
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it('Eingabefelder mit border-line bekommen den kräftigeren Rahmen, außer im Fokus', () => {
    const rule = /([^{}]+)\{\s*border-color:\s*var\(--color-line-field\);?\s*\}/.exec(css)
    expect(rule).not.toBeNull()
    // Zeilenumbrüche im Selektor (Formatierung) spielen keine Rolle
    const selector = rule![1].replace(/\s+/g, ' ').replace(/\( | \)/g, (m) => m.trim())
    expect(selector).toContain('.border-line:not(:focus)')
    expect(selector).toContain(':has(> input')
    expect(selector).toContain(':not(:focus-within)')
  })
})

describe('Animationen aus', () => {
  it('motion-reduce greift auch bei data-motion="reduced", motion-safe dann nicht', () => {
    const variant = (name: string) =>
      new RegExp(`@custom-variant ${name} \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? ''
    expect(variant('motion-reduce')).toContain('prefers-reduced-motion: reduce')
    expect(variant('motion-reduce')).toContain("[data-motion='reduced'] *")
    expect(variant('motion-safe')).toContain("not([data-motion='reduced'] *)")
  })

  it('hält CSS-Animationen und Übergänge an', () => {
    expect(css).toMatch(
      /\[data-motion='reduced'\] \*,[\s\S]*?animation-iteration-count: 1 !important/,
    )
  })
})
