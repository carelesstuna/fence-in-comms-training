/**
 * Tests für die Texte der Übungsbausteine mit eigener Logik: Artikel zu Rollen, Aufzählungen, Zusätze, die nur unter
 * Bedingungen erscheinen, und Zahlen in deutscher Schreibweise. Die Sätze müssen dieselben bleiben wie vor dem Umzug
 * in den Katalog.
 */
import { describe, expect, it } from 'vitest'
import { t } from '..'
import { parseRich } from '../rich'

describe('Übungen: Funkspruch-Anatomie', () => {
  it('setzt den bestimmten Artikel vor das Rollen-Label', () => {
    expect(t('drills.anatomy.roleWithArticle', 'callsign', 'Rufzeichen')).toBe('das Rufzeichen')
    expect(t('drills.anatomy.roleWithArticle', 'addressee', 'Adressat')).toBe('der Adressat')
    expect(t('drills.anatomy.roleWithArticle', 'position', 'Position')).toBe('die Position')
  })

  it('lässt den Artikel weg, wenn die Rolle keinen hat', () => {
    expect(t('drills.anatomy.roleWithArticle', 'unbekannt', 'Etwas')).toBe('Etwas')
    expect(t('drills.anatomy.roleWithArticle', 'toString', 'Etwas')).toBe('Etwas')
  })

  it('nennt bei falscher Wahl gewählte und gesuchte Rolle in einem Satz', () => {
    expect(t('drills.anatomy.wrongPick', 'Tower', 'das Rufzeichen', 'der Adressat')).toBe(
      'Du hast „Tower“ gewählt – das ist das Rufzeichen, gesucht war der Adressat.',
    )
  })
})

describe('Übungen: Zuordnen', () => {
  it('hängt „richtig“ oder „falsch“ erst nach dem Prüfen an', () => {
    expect(t('drills.match.cardLabel', 'Tower', 'Rollhalt')).toBe('„Tower“ neben „Rollhalt“')
    expect(t('drills.match.cardLabel', 'Tower', 'Rollhalt', true)).toBe(
      '„Tower“ neben „Rollhalt“ – richtig',
    )
    expect(t('drills.match.cardLabel', 'Tower', 'Rollhalt', false)).toBe(
      '„Tower“ neben „Rollhalt“ – falsch',
    )
  })

  it('sagt beim Tauschen beide Zeilen an', () => {
    expect(t('drills.match.swapped', 1, 'A', 3, 'B')).toBe('Getauscht. Zeile 1: „A“, Zeile 3: „B“.')
  })
})

describe('Übungen: Lösungen und Aufzählungen', () => {
  it('Platzrunde: gewählte Stellen mit Komma, richtige mit „und“', () => {
    expect(t('drills.pattern.wrongPicked', ['Queranflug', 'Endanflug'])).toBe(
      'Du hast „Queranflug“, „Endanflug“ gewählt.',
    )
    expect(t('drills.pattern.solution', ['Gegenanflug', 'Queranflug'])).toBe(
      'Richtig: Gegenanflug und Queranflug (grün markiert).',
    )
    expect(t('drills.pattern.solution', ['Endanflug'])).toBe('Richtig: Endanflug (grün markiert).')
    expect(t('drills.pattern.solution', ['Gegenanflug', 'Queranflug', 'Endanflug'])).toBe(
      'Richtig: Gegenanflug, Queranflug und Endanflug (grün markiert).',
    )
    expect(t('drills.chartTap.wrong', 'Alpha', ['Bravo', 'Charlie', 'Delta'])).toBe(
      'Du hast „Alpha“ gewählt. Richtig: Bravo, Charlie oder Delta (grün markiert).',
    )
  })

  it('Karte: mehrere richtige Elemente mit „oder“', () => {
    expect(t('drills.chartTap.wrong', 'Platzhöhe', ['Tower-Frequenz', 'Ground-Frequenz'])).toBe(
      'Du hast „Platzhöhe“ gewählt. Richtig: Tower-Frequenz oder Ground-Frequenz (grün markiert).',
    )
    expect(t('drills.chart.runway', '27L')).toBe('Runway 27L')
  })

  it('Lagebild: Ergebnis mit Toleranzen', () => {
    expect(t('drills.plot.readResult', '045/40', '050/42', 10, 5)).toBe(
      'Du: 045/40, richtig: 050/42 (Toleranz ±10° / ±5 NM).',
    )
    expect(t('drills.plot.placeResult', '045/40', '050/42', 4, 6)).toBe(
      'Du hast bullseye 045/40 gesetzt, richtig ist 050/42 – Abweichung 4 NM (erlaubt 6 NM).',
    )
  })

  it('Schreibung: das gemeinte Wort steht im Tag, der Rest bleibt Satz', () => {
    expect(parseRich(t('drills.spelling.spokenItem', 'alfa', 'Alpha'))).toEqual([
      '„alfa“ – gemeint ',
      { tag: 'word', text: 'Alpha' },
    ])
    expect(parseRich(t('drills.spelling.typedItem', 'alfa', 'Alpha'))).toEqual([
      { tag: 'word', text: 'Alpha' },
      ' statt „alfa“',
    ])
  })
})

describe('Übungen: Merken und Lageskizze', () => {
  it('schreibt Sekunden mit Dezimalkomma', () => {
    expect(t('drills.memory.introFade', 2.5)).toBe(
      'Der Text erscheint Teil für Teil und ist nach 2,5 Sekunden wieder weg.',
    )
  })

  it('nennt die Laser-Linie nur, wenn es eine gibt, und die Missweisung mit Richtung', () => {
    expect(t('drills.cas.caption', '090', '120', false, -4)).toBe(
      'Schematisch, nicht maßstäblich. Grün: Anflugsektor (Final Attack Heading 090–120). Missweisung 4° W.',
    )
    expect(t('drills.cas.caption', '090', '120', true, 3)).toBe(
      'Schematisch, nicht maßstäblich. Grün: Anflugsektor (Final Attack Heading 090–120), rot gestrichelt: Laser-Target-Line. Missweisung 3° E.',
    )
  })
})
