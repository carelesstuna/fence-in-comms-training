/**
 * Tests für die Texte aus dem Kern mit eigener Logik: Einzahl und Mehrzahl, Aufzählungen, Zusätze, die nur unter
 * Bedingungen erscheinen, und Zahlen in deutscher Schreibweise. Den Wortlaut der Hinweise prüfen die Tests der
 * Bewertung und der Übungen.
 */
import { describe, expect, it } from 'vitest'
import { t } from '..'
import { CATEGORY_LABELS } from '../../glossary/glossary'
import { keyLabel } from '../../speech/flow'
import { DISCARD_TEXT } from '../../speech/transcript'
import { germanNumbers, joinList, quoted } from './format'

describe('Schreibweisen', () => {
  it('Aufzählung: kein, ein, zwei und mehr Glieder', () => {
    expect(joinList([])).toBe('')
    expect(joinList(['A'])).toBe('A')
    expect(joinList(['A', 'B'])).toBe('A und B')
    expect(joinList(['A', 'B', 'C'])).toBe('A, B und C')
    expect(joinList(['A', 'B', 'C'], 'oder')).toBe('A, B oder C')
  })

  it('Anführungszeichen je Glied, Zahlen mit Tausenderpunkt und Komma', () => {
    expect(quoted(['left', 'runway'])).toEqual(['„left“', '„runway“'])
    expect(germanNumbers('15,000 / 251.25 / 4.38.2')).toBe('15.000 / 251,25 / 4.38.2')
  })
})

describe('Hinweise der Bewertung', () => {
  it('fehlende Wörter: Einzahl, Mehrzahl, Aufzählung ab drei', () => {
    const missing = (words: string[]) =>
      t('feedback.score.wordsMissing', words, 'pull the pin', 'Anweisung')
    expect(missing(['pin'])).toBe(
      'Fast: „pin“ fehlt, der Rest stimmt – richtig ist „pull the pin“ (Anweisung).',
    )
    expect(missing(['the', 'pin'])).toMatch(/^Fast: „the“ und „pin“ fehlen, der Rest stimmt/)
    expect(missing(['pull', 'the', 'pin'])).toMatch(
      /^Fast: „pull“, „the“ und „pin“ fehlen, der Rest stimmt/,
    )
  })

  it('hängt eine Begründung als eigenen Satz an, wenn es eine gibt', () => {
    expect(t('feedback.score.missing', true, 'Colt 3-1', 'Rufzeichen')).toBe(
      'Pflichtteil fehlt: „Colt 3-1“ (Rufzeichen).',
    )
    expect(
      t(
        'feedback.score.missing',
        false,
        'Colt 3-1',
        'Rufzeichen',
        'Ohne Rufzeichen weiß niemand, wer spricht',
      ),
    ).toBe('Es fehlt: „Colt 3-1“ (Rufzeichen). Ohne Rufzeichen weiß niemand, wer spricht.')
  })

  it('nennt die Toleranz nur, wenn es eine gibt', () => {
    expect(t('feedback.score.wrongValue', 'five', 'six')).toBe('Falscher Wert: „five“ statt „six“.')
    expect(t('feedback.score.wrongValue', 'five', 'six', 2)).toBe(
      'Falscher Wert: „five“ statt „six“ (Toleranz ±2).',
    )
  })

  it('geduldete Form: eigener Hinweis oder die vollständige Form', () => {
    expect(t('feedback.score.tolerated', 'tree', 'three')).toBe(
      'Gilt, aber nicht nach Vorschrift: „tree“ – vollständig heißt es „three“.',
    )
    expect(t('feedback.score.tolerated', 'tree', 'three', 'so sagt man es am Boden')).toBe(
      'Gilt, aber nicht nach Vorschrift: „tree“ – so sagt man es am Boden.',
    )
  })

  it('ordnet zusätzlich Gesagtes ein', () => {
    expect(t('feedback.score.extra', ['with you', 'over'], 'needless', 'Das kostet Zeit')).toBe(
      'Zusätzlich gesagt: „with you“, „over“ – unnötig: Das kostet Zeit.',
    )
    expect(t('feedback.score.extra', ['number two'], 'wrong', 'Das legt der Tower fest')).toMatch(
      / – falsch: /,
    )
    expect(t('feedback.score.extra', ['full stop'], 'optional', 'Das darfst du')).toMatch(
      / – optional: /,
    )
  })

  it('Wörter neben einem Wert: Einzahl und Mehrzahl', () => {
    expect(t('feedback.why.valueWords', 1)).toMatch(/^Das Wort sagt, welcher Wert/)
    expect(t('feedback.why.valueWords', 2)).toMatch(/^Die Wörter sagen, welcher Wert/)
  })
})

describe('Aufgaben und Musterlösung', () => {
  it('Zusatz im Readback mit und ohne Erklärung', () => {
    expect(t('feedback.task.optionalReadback')).toBe('Darfst du zurücklesen, musst du aber nicht.')
    expect(t('feedback.task.optionalReadback', 'Nur zur Info.')).toBe(
      'Darfst du zurücklesen, musst du aber nicht. Nur zur Info.',
    )
  })

  it('Feld ohne Wert zeigt einen Strich', () => {
    expect(t('feedback.solution.field', 'Line 3', '7.2')).toBe('Line 3: 7.2')
    expect(t('feedback.solution.field', 'Line 3')).toBe('Line 3: –')
  })

  it('gewürfelte Werte stehen in deutscher Schreibweise', () => {
    expect(t('feedback.number.altitude', '15,500')).toBe('Höhe 15.500 ft (an ATC)')
    expect(t('feedback.number.angels', '22,000')).toBe('Höhe 22.000 ft als Angels')
    expect(t('feedback.number.frequency', '251.25')).toBe('Frequenz 251,25')
    expect(t('feedback.number.time', '14', '05')).toBe('Uhrzeit 14:05 (UTC)')
    expect(t('feedback.generated.spokenToNumberExplain', 'Ziffer für Ziffer.', '29.92')).toBe(
      'Ziffer für Ziffer. Gemeint ist **29,92**.',
    )
  })

  it('erklärt jede Position im Flight', () => {
    const explain = [1, 2, 3, 4].map((position) =>
      t('feedback.generated.flightPositionExplain', 'Colt 4', position),
    )
    explain.forEach((text, i) => {
      expect(text).toContain('der Flight (Colt 4)')
      expect(text).toContain(` Nummer ${i + 1} `)
    })
  })
})

describe('Kanal, Lernweg, Titel, Schriftgröße', () => {
  it('Kanal mit und ohne Frequenz', () => {
    expect(t('feedback.tune.channel', '4', '251.25')).toBe('Kanal 4 · 251.25')
    expect(t('feedback.tune.channel', 'A')).toBe('Kanal A')
  })

  it('empfohlen nach einem oder mehreren Modulen', () => {
    expect(t('feedback.path.recommendedAfter', ['1'])).toBe('empfohlen nach Modul 1')
    expect(t('feedback.path.recommendedAfter', ['4', 'E1'])).toBe('empfohlen nach Modul 4 und E1')
    expect(t('feedback.path.recommendedAfter', ['4', 'E1', 'E2'])).toBe(
      'empfohlen nach Modul 4, E1 und E2',
    )
  })

  it('Prüfungsseiten mit und ohne bekannten Namen', () => {
    expect(t('feedback.title.placement')).toBe('Einstufungstest')
    expect(t('feedback.title.exam', 'Platzrunde')).toBe('Modulprüfung: Platzrunde')
    expect(t('feedback.title.checkride', 'Wingman')).toBe('Checkride: Wingman')
  })

  it('Prozentwert mit Dezimalkomma', () => {
    expect(t('feedback.fontScale.percent', 112.5)).toBe('112,5 %')
    expect(t('feedback.fontScale.percent', 100)).toBe('100 %')
  })
})

describe('Tastennamen', () => {
  it('Sondertasten aus dem Katalog, Buchstaben, Ziffern und Ziffernblock aus dem Code', () => {
    expect(['Space', 'AltRight', 'KeyV', 'Digit3', 'Numpad0'].map(keyLabel)).toEqual([
      'Leertaste',
      'Alt Gr',
      'V',
      '3',
      'Ziffernblock 0',
    ])
    expect(keyLabel('toString')).toBe('toString')
  })
})

describe('Tabellen mit Anzeigenamen', () => {
  it('lesen ihre Texte aus dem Katalog und lassen sich auflisten', () => {
    expect(CATEGORY_LABELS.waffen).toBe('Waffen')
    expect(Object.keys(CATEGORY_LABELS)).toHaveLength(11)
    expect(Object.values(DISCARD_TEXT)).toContain(
      'Nichts erkannt – bitte noch einmal deutlich sprechen.',
    )
  })
})
