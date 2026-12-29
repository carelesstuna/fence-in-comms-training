/**
 * Lagebild „Gruppe setzen“: Klick auf die Karte und Eingabe von Peilung und Entfernung führen zum selben Ergebnis.
 */
import { describe, expect, it } from 'vitest'
import { polar } from '../core/random/geo'
import {
  bullseyeOf,
  fieldsForPick,
  formatFix,
  gradePlace,
  pickFromFields,
  pointFromBullseye,
} from './plot'

describe('Gruppe setzen per Peilung und Entfernung', () => {
  it('Peilung und Entfernung ergeben den Punkt auf der Karte (Nord oben, Ost rechts)', () => {
    const north = pointFromBullseye(360, 40)!
    expect(north.x).toBeCloseTo(0)
    expect(north.y).toBeCloseTo(40)
    const east = pointFromBullseye(90, 20)!
    expect(east.x).toBeCloseTo(20)
    expect(east.y).toBeCloseTo(0)
    expect(bullseyeOf(pointFromBullseye(45, 40)!)).toEqual({ bearing: 45, range: 40 })
  })

  it('unvollständige oder unbrauchbare Felder setzen nichts', () => {
    expect(pickFromFields('', '40')).toBeNull()
    expect(pickFromFields('045', '')).toBeNull()
    expect(pickFromFields('400', '40')).toBeNull()
    expect(pointFromBullseye(45, -3)).toBeNull()
  })

  it('Felder verstehen Ziffern und Funk-Zahlen', () => {
    expect(bullseyeOf(pickFromFields('045', '40')!)).toEqual({ bearing: 45, range: 40 })
    expect(bullseyeOf(pickFromFields('zero four five', 'forty')!)).toEqual({
      bearing: 45,
      range: 40,
    })
  })

  it('ein Klick trägt Peilung und Entfernung gerundet ein – und daraus folgt dasselbe Ergebnis wie beim Tippen', () => {
    const group = polar({ x: 0, y: 0 }, 120, 50)
    // Klick etwas neben 300/35 (nicht genau auf ganzen Werten)
    for (const click of [
      polar({ x: 0, y: 0 }, 300.4, 35.3),
      polar({ x: 0, y: 0 }, 121.2, 48.6),
      { x: 3.3, y: -7.9 },
    ]) {
      const fields = fieldsForPick(click)
      const fromClick = pickFromFields(fields.bearing, fields.range)!
      const typed = pickFromFields(
        String(bullseyeOf(click).bearing),
        String(bullseyeOf(click).range),
      )!
      expect(gradePlace(fromClick, group, 5)).toEqual(gradePlace(typed, group, 5))
    }
    expect(fieldsForPick(polar({ x: 0, y: 0 }, 45, 40))).toEqual({ bearing: '045', range: '40' })
  })

  it('Prüfen: richtig innerhalb der doppelten Toleranz bzw. 12 % der Entfernung', () => {
    const group = polar({ x: 0, y: 0 }, 90, 40)
    const near = gradePlace(pickFromFields('090', '45')!, group, 3)
    expect(near.correct).toBe(true)
    expect(near.allowed).toBeCloseTo(6)
    const far = gradePlace(pickFromFields('270', '40')!, group, 3)
    expect(far.correct).toBe(false)
    expect(formatFix(far.you)).toBe('270/40')
    expect(formatFix(far.truth)).toBe('090/40')
  })
})
