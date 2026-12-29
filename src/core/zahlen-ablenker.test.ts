/**
 * Zahlen im Funk (Generator `number-to-spoken`): Jede Aufgabe hat drei verschiedene falsche Optionen, und keine Option
 * verstößt selbst gegen die Ausspracheregeln – eine einzelne 9 heißt „niner“, auch in einer falschen Form.
 */
import { describe, expect, it } from 'vitest'
import { everydayAltitude, NUMBER_KINDS, runGenerator } from './drills/generators'
import type { Generated } from './drills/generators'
import { spokenAltitude } from './phraseology/spoken'
import { isValidLaserCode } from './random/cas'
import { createRng } from './random/rng'
import { miniIndex } from './test-fixtures/mini-content'

const content = miniIndex()
const self = { name: 'Colt', flight: 3, position: 1 }
const SEEDS = 400

function choiceOf(
  gen: 'number-to-spoken' | 'spoken-to-number',
  kind: string,
  seed: string,
): Extract<Generated, { kind: 'choice' }> {
  const g = runGenerator(gen, { kind }, { rng: createRng(seed), content, self })
  if (g.kind !== 'choice') throw new Error(`${gen}/${kind}: keine Auswahlfrage`)
  return g
}

/** „nine“ als eigenes Wort – zusammengesetzte Zahlwörter (twenty-nine, nineteen, ninety) zählen nicht. */
const NINE = /\bnine\b/i
const TENS_NINE = /(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-]nine\b/gi
/** Aussprache nach ICAO-Lautschrift, die die App nicht zeigt. */
const ICAO_SOUNDS = /\b(tree|fife|fower|tousand)\b/i

describe('Zahlen im Funk: falsche Optionen', () => {
  it('jede Zahlenart hat immer vier verschiedene Optionen', () => {
    const failed: string[] = []
    for (const kind of NUMBER_KINDS) {
      for (let i = 0; i < SEEDS; i++) {
        const g = choiceOf('number-to-spoken', kind, `ablenker-${kind}-${i}`)
        if (new Set(g.options).size !== 4) {
          failed.push(`${kind}: ${g.options.join(' | ')}`)
          break
        }
      }
    }
    expect(failed).toEqual([])
  })

  it('keine Option sagt „nine“ als eigenes Wort oder nutzt die ICAO-Lautschrift', () => {
    const failed: string[] = []
    for (const gen of ['number-to-spoken', 'spoken-to-number'] as const) {
      for (const kind of NUMBER_KINDS) {
        for (let i = 0; i < SEEDS; i++) {
          const g = choiceOf(gen, kind, `aussprache-${gen}-${kind}-${i}`)
          const text = [g.prompt, ...g.options, g.explain].join(' | ')
          if (
            NINE.test(text.replace(TENS_NINE, '')) ||
            ICAO_SOUNDS.test(text) ||
            /undefined|NaN/.test(text)
          ) {
            failed.push(`${gen}/${kind}: ${g.options.join(' | ')}`)
            break
          }
        }
      }
    }
    expect(failed).toEqual([])
  })

  it('die richtige Antwort steht genau einmal unter den Optionen', () => {
    for (const kind of NUMBER_KINDS) {
      for (let i = 0; i < 50; i++) {
        const g = choiceOf('number-to-spoken', kind, `richtig-${kind}-${i}`)
        expect(g.correct).toHaveLength(1)
        expect(g.options.filter((o) => o === g.options[g.correct[0]])).toHaveLength(1)
      }
    }
  })
})

describe('Zahlen hören: falsche Werte', () => {
  /** Gibt es den Wert? Eine Option wie „Piste 37“ oder „25:60 Uhr“ schließt man ohne Hinhören aus. */
  const EXISTS: Record<string, (x: string) => boolean> = {
    heading: (x) => x.length === 3 && Number(x) >= 1 && Number(x) <= 360,
    altitude: (x) => Number(x.replace(',', '')) >= 1000 && Number(x.replace(',', '')) < 18000,
    uhf: (x) => Number(x) >= 225 && Number(x) < 400,
    altimeter: (x) => Number(x) >= 28 && Number(x) <= 31,
    time: (x) => Number(x.slice(0, 2)) <= 23 && Number(x.slice(2)) <= 59,
    runway: (x) => Number(x.slice(0, 2)) >= 1 && Number(x.slice(0, 2)) <= 36,
    lasercode: isValidLaserCode,
  }

  it('alle Optionen sind Werte, die es gibt', () => {
    const failed: string[] = []
    for (const [kind, exists] of Object.entries(EXISTS)) {
      for (let i = 0; i < SEEDS; i++) {
        const g = choiceOf('spoken-to-number', kind, `werte-${kind}-${i}`)
        if (g.options.length !== 4 || !g.options.every(exists)) {
          failed.push(`${kind} (Seed ${i}): ${g.options.join(' | ')}`)
          break
        }
      }
    }
    expect(failed).toEqual([])
  })

  it('Höhen an ATC bleiben unter 18.000 ft – darüber spricht man Flight Levels', () => {
    for (let i = 0; i < SEEDS; i++) {
      const g = choiceOf('spoken-to-number', 'altitude', `flugflaeche-${i}`)
      expect(Number(g.options[g.correct[0]].replace(',', ''))).toBeLessThan(18000)
    }
  })
})

describe('Höhe in Alltagsform (falsch bei ATC)', () => {
  it('ab 10.000 ft als ganzes Zahlwort', () => {
    expect(everydayAltitude(15500)).toBe('fifteen thousand five hundred')
    expect(everydayAltitude(19000)).toBe('nineteen thousand')
    expect(everydayAltitude(29500)).toBe('twenty-nine thousand five hundred')
  })

  it('unter 10.000 ft in Hundertern – nie „nine thousand“', () => {
    expect(everydayAltitude(5500)).toBe('fifty-five hundred')
    expect(everydayAltitude(9500)).toBe('ninety-five hundred')
    expect(everydayAltitude(2500)).toBe('twenty-five hundred')
  })

  it('volle Tausender unter 10.000 ft: angels statt eines Zahlworts, das wie die richtige Antwort klingt', () => {
    expect(everydayAltitude(5000)).toBe('angels five')
    expect(everydayAltitude(9000)).toBe('angels niner')
  })

  it('weicht bei jeder Höhe des Generators von der richtigen Funkform ab und hält die Ausspracheregeln ein', () => {
    for (let ft = 2000; ft <= 35500; ft += 500) {
      const wrong = everydayAltitude(ft)
      expect(wrong, String(ft)).not.toBe(spokenAltitude(ft))
      expect(NINE.test(wrong.replace(TENS_NINE, '')), wrong).toBe(false)
    }
  })
})
