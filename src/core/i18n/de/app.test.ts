/**
 * Tests für die Texte des App-Rahmens mit eigener Logik: Dienstgrad, Hinweis auf einen neueren Stand, Gründe für eine
 * Sicherung und Meldungen beim Download. Die Sätze bleiben dieselben wie vor dem Umzug in den Katalog.
 */
import { describe, expect, it } from 'vitest'
import { parseRich, t } from '..'

describe('App-Rahmen: Dienstgrad', () => {
  it('Serie in Einzahl und Mehrzahl', () => {
    expect(t('app.rank.streak', 1)).toBe('Funk-Drill: 1 Tag in Folge')
    expect(t('app.rank.streak', 5)).toBe('Funk-Drill: 5 Tage in Folge')
  })

  it('nächster Rang mit und ohne Checkride, Rangname ausgezeichnet', () => {
    expect(parseRich(t('app.rank.next', 'Leutnant', true))).toEqual([
      'Nächster Rang: ',
      { tag: 'rank', text: 'Leutnant' },
      ' – mit Checkride.',
    ])
    expect(t('app.rank.next', 'Leutnant', false)).toBe('Nächster Rang: <rank>Leutnant</rank>.')
  })

  it('Checkride offen oder noch Voraussetzungen offen', () => {
    expect(t('app.rank.ready', 'Leutnant')).toBe(
      'Die XP für <rank>Leutnant</rank> hast du – jetzt fehlt nur noch der <link>Checkride</link>.',
    )
    expect(t('app.rank.missing', 'Leutnant', ['Modul 1: Platzrunde', 'Modul 2: Tower'])).toBe(
      'Die XP für <rank>Leutnant</rank> hast du. Für den Checkride fehlt noch: Modul 1: Platzrunde, Modul 2: Tower.',
    )
  })

  it('neuerer Stand: Versionsnummer nur mit Angabe, der Link steht im Satz', () => {
    expect(parseRich(t('app.newerState.note', '0.9.0'))).toEqual([
      'Dein gespeicherter Fortschritt stammt aus einer neueren Version der App (0.9.0). Diese Version liest ihn nur und speichert nichts. ',
      { tag: 'link', text: 'Unter Fortschritt entscheiden' },
    ])
    expect(t('app.newerState.note')).toMatch(
      /^Dein gespeicherter Fortschritt stammt aus einer neueren Version der App\. Diese/,
    )
  })
})

describe('App-Rahmen: Gründe für eine Sicherung', () => {
  it('nennt höchstens so viele ersetzte Stellen wie erlaubt, den Rest als Anzahl', () => {
    expect(t('app.backup.invalidReplaced', ['a', 'b'], 8)).toBe(
      'Ungültige gespeicherte Werte ersetzt: a, b',
    )
    expect(t('app.backup.invalidReplaced', ['a', 'b', 'c', 'd'], 2)).toBe(
      'Ungültige gespeicherte Werte ersetzt: a, b und 2 weitere',
    )
  })

  it('Stand einer neueren Version: App-Version nur mit Angabe', () => {
    expect(t('app.backup.newerOverwritten', 99, '9.1.0', 12, '0.8.0')).toBe(
      'Gespeicherter Stand von Version 99 (App 9.1.0) vor dem Überschreiben durch Version 12 (App 0.8.0)',
    )
    expect(t('app.backup.newerOverwritten', 99, undefined, 12, '0.8.0')).toBe(
      'Gespeicherter Stand von Version 99 vor dem Überschreiben durch Version 12 (App 0.8.0)',
    )
  })
})

describe('App-Rahmen: Downloads', () => {
  it('Hinweise bei abgerissener Verbindung', () => {
    expect(t('app.download.retry', 2, 3)).toBe('Verbindung abgerissen, Versuch 2 von 3 …')
    expect(t('app.download.resume', 1, 5)).toBe(
      'Verbindung abgerissen – geht an derselben Stelle weiter (1/5) …',
    )
  })
})
