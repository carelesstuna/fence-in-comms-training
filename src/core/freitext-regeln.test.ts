/**
 * Freitext, Lückentext und Formularfelder nach denselben Regeln wie der Funkspruch: Zahlen nach dem Wert („132“ =
 * „132.0“), Zehnerzahlwörter statt Ziffern („runway twenty seven“) gelten mit Hinweis.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { resolveDrill } from './drills/resolve'
import { matchAny, matchesAny, matchTyped, sameCall } from './phraseology/normalize'
import { createRng } from './random/rng'
import { matchSpoken } from './scoring/score'

const index = contentResult.index!

describe('Freitext: Zahlen nach dem Wert', () => {
  it('„132“ gilt für „132.0“ und umgekehrt, wie ein Funkgerät die Frequenz nimmt', () => {
    expect(matchAny('132', ['132.0'])).toEqual([])
    expect(matchAny('132.0', ['132'])).toEqual([])
    expect(matchAny('132,0', ['132.0'])).toEqual([])
    expect(matchAny('132.000', ['132.0'])).toEqual([])
    expect(matchAny('261', ['261.0'])).toEqual([])
    expect(matchAny('261,0', ['261.0'])).toEqual([])
    expect(matchesAny('243', ['243.0'])).toBe(true)
    expect(sameCall('371', '371.0')).toBe(true)
  })

  it('andere Werte bleiben falsch – auch eine Null vorn oder eine Stelle nach dem Komma', () => {
    expect(matchAny('132', ['132.5'])).toBeNull()
    expect(matchAny('132.05', ['132.0'])).toBeNull()
    expect(matchAny('1320', ['132.0'])).toBeNull()
    expect(matchAny('heading 90', ['heading 090'])).toBeNull()
    expect(matchAny('13', ['132.0'])).toBeNull()
  })

  it('„point zero“ darf fehlen – getippt in Worten, wo die Antwort Worte hat', () => {
    const freq = ['three seven one point zero']
    expect(matchTyped('three seven one', freq)).toEqual([])
    expect(matchTyped('three seven one decimal zero', freq)).toEqual([])
    // Ziffern bleiben getippt die falsche Form, gesprochen gelten sie
    expect(matchTyped('371', freq)).toBeNull()
    expect(matchTyped('371.0', freq)).toBeNull()
    expect(matchSpoken('371', freq)).toEqual([])
    expect(matchSpoken('Three seven one.', freq)).toEqual([])
    expect(matchSpoken('372', freq)).toBeNull()
  })

  it('Inhalt: Formularfelder mit Frequenz „x.0“ nehmen auch „x“', () => {
    let checked = 0
    const failed: string[] = []
    for (const [id, drill] of index.drills) {
      for (let i = 0; i < 3; i++) {
        const d = resolveDrill(drill, {
          rng: createRng(`${id}${i}`),
          content: index,
          self: { name: 'Colt', flight: 3, position: 1 },
        })
        if (d.kind !== 'form') continue
        for (const f of d.fields) {
          for (const a of f.accept.filter((x) => /^\d{3}\.0$/.test(x))) {
            checked++
            if (!matchAny(a.slice(0, -2), f.accept))
              failed.push(`${id} ${f.label}: „${a.slice(0, -2)}“ gilt nicht`)
          }
        }
      }
    }
    expect(failed).toEqual([])
    expect(checked).toBeGreaterThan(0)
  })
})

describe('Freitext: Zehnerzahlwörter statt Ziffern', () => {
  it('gelten mit Hinweis auf die Ziffern', () => {
    expect(matchTyped('runway twenty seven', ['runway two seven'])).toEqual([
      { got: 'twenty seven', want: 'two seven' },
    ])
    expect(matchTyped('runway twenty-seven left', ['runway two seven left'])).toEqual([
      { got: 'twenty seven', want: 'two seven' },
    ])
    expect(matchTyped('Viper eleven, radio check', ['Viper one one radio check'])).toEqual([
      { got: 'eleven', want: 'one one' },
    ])
    expect(matchTyped('Hawg fifty-one', ['Hawg five one'])).toEqual([
      { got: 'fifty one', want: 'five one' },
    ])
    expect(matchTyped('angels twenty', ['angels two zero'])).toEqual([
      { got: 'twenty', want: 'two zero' },
    ])
    expect(matchTyped('Ghost twenty-nine', ['Ghost two niner'])).toEqual([
      { got: 'twenty nine', want: 'two niner' },
    ])
    // auch neben einem verziehenen Tippfehler, in der Reihenfolge der Eingabe
    expect(
      matchTyped('information Romio, runway twenty seven', ['information Romeo runway two seven']),
    ).toEqual([
      { got: 'romio', want: 'romeo' },
      { got: 'twenty seven', want: 'two seven' },
    ])
  })

  it('der falsche Wert bleibt falsch', () => {
    expect(matchTyped('runway twenty six', ['runway two seven'])).toBeNull()
    expect(matchTyped('Viper twelve', ['Viper one one'])).toBeNull()
    expect(matchTyped('heading ninety', ['heading zero niner zero'])).toBeNull()
  })

  it('nur wo das Zahlwort für sich eine Zahl ist – wie im Funkspruch', () => {
    expect(matchTyped('two fifty', ['two five zero'])).toBeNull()
    expect(matchTyped('two fifty one', ['two five one'])).toBeNull()
    expect(matchTyped('fourteen thirty five', ['one four three five'])).toBeNull()
    expect(matchTyped('two hundred fifty', ['two five zero'])).toBeNull()
    expect(matchTyped('one two one point fifty', ['one two one point five zero'])).toBeNull()
    expect(matchTyped('twenty seven zero', ['two seven zero'])).toBeNull()
  })

  it('kein Hinweis, wo die Antwort selbst das Zahlwort hat oder es sie in dieser Form auch gibt', () => {
    expect(
      matchTyped('bullseye zero six five, twenty five', ['bullseye zero six five, twenty-five']),
    ).toEqual([])
    expect(matchTyped('range two five miles', ['range twenty-five miles'])).toEqual([])
    expect(matchTyped('runway twenty seven', ['runway two seven', 'runway twenty seven'])).toEqual(
      [],
    )
    // Kontakthöhen vor „thousand“ wie bisher ohne Hinweis
    expect(matchTyped('twenty five thousand', ['two five thousand'])).toEqual([])
  })

  it('getippt in Ziffern bleibt es die falsche Form, wo die Antwort Worte hat', () => {
    expect(matchTyped('runway 27', ['runway two seven'])).toBeNull()
    expect(matchAny('runway 27', ['runway two seven'])).toEqual([])
  })

  it('gesprochen: Schreibt die Erkennung das Zahlwort aus, gilt es mit Hinweis', () => {
    expect(matchSpoken('Runway twenty-seven.', ['runway two seven'])).toEqual([
      { got: 'twenty seven', want: 'two seven' },
    ])
    expect(matchSpoken('Runway 27.', ['runway two seven'])).toEqual([])
    expect(matchSpoken('Runway twenty-six.', ['runway two seven'])).toBeNull()
  })
})
