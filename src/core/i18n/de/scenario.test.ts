/**
 * Tests für die Texte von Szenario, Funk-Eingabe, Audio und Spracherkennung mit eigener Logik: Einzahl und Mehrzahl,
 * Satzteile, die nur unter Bedingungen erscheinen, und eigene Funksprüche ohne Sprechernamen. Die Sätze müssen
 * dieselben bleiben wie vor dem Umzug in den Katalog – bis auf die Einzahl, die vorher fehlte.
 */
import { describe, expect, it } from 'vitest'
import { t } from '..'
import { parseRich } from '../rich'

describe('Szenario: Einzahl und Mehrzahl', () => {
  it('Schritte ohne Fehler', () => {
    expect(t('scenario.debrief.perfectSteps', 2, 5)).toBe('2 von 5 Schritten ohne Fehler')
    expect(t('scenario.debrief.perfectSteps', 1, 1)).toBe('1 von 1 Schritt ohne Fehler')
  })

  it('frühere Funksprüche im zugeklappten Funk-Log', () => {
    expect(t('scenario.player.earlierCalls', 3)).toBe('(3 frühere Funksprüche)')
    expect(t('scenario.player.earlierCalls', 1)).toBe('(1 früherer Funkspruch)')
  })

  it('mitgeschriebene Zeilen', () => {
    expect(t('scenario.debrief.decodeLines', 7, 9)).toBe('7 von 9 Zeilen richtig')
    expect(t('scenario.debrief.decodeLines', 1, 1)).toBe('1 von 1 Zeile richtig')
  })

  it('Prozentpunkte für „Say again“', () => {
    expect(t('scenario.briefing.ruleSayAgain', 2)).toBe(
      'Beim Mitschreiben und beim Zurücklesen ist das Funk-Log zugeklappt – wiedergegeben wird, was du gehört hast. „Say again“ klappt es auf und kostet 2 Prozentpunkte.',
    )
    expect(t('scenario.briefing.ruleSayAgain', 1)).toMatch(/kostet 1 Prozentpunkt\.$/)
    expect(parseRich(t('scenario.player.sayAgain', 2))).toEqual([
      { tag: 'phrase', text: '„Say again“' },
      ' – Log aufklappen (−2 Prozentpunkte)',
    ])
    expect(t('scenario.checkrideDebrief.sayAgain', 2, 4, 2)).toBe(
      '<phrase>„Say again“</phrase> 2× – 4 Prozentpunkte abgezogen (je 2).',
    )
    expect(t('scenario.checkrideDebrief.sayAgain', 1, 1, 1)).toBe(
      '<phrase>„Say again“</phrase> 1× – 1 Prozentpunkt abgezogen (je 1).',
    )
  })

  it('Pflichtteile und kritische Schritte im Checkride-Briefing', () => {
    expect(t('scenario.checkride.ruleCriticalSteps', 1)).toMatch(
      /^Dazu gibt es einen kritischen Schritt:/,
    )
    expect(t('scenario.checkride.ruleCriticalSteps', 3)).toMatch(
      /^Dazu gibt es 3 kritische Schritte:/,
    )
    expect(t('scenario.checkride.andList', ['A'])).toBe('A')
    expect(t('scenario.checkride.andList', ['A', 'B', 'C'])).toBe('A, B und C')
  })

  it('weggelassene Teile und ungültige Modelldateien', () => {
    expect(t('scenario.callInput.skipped', 1)).toBe(
      'Optional, von dir weggelassen: <list></list> – tippe darauf, wofür es gut ist.',
    )
    expect(t('scenario.callInput.skipped', 2)).toBe(
      'Optional, von dir weggelassen: <list></list> – tippe darauf, wofür sie gut sind.',
    )
    expect(t('scenario.model.invalid', ['a.bin'])).toMatch(
      /^a\.bin liegt zwar im Ordner, die Prüfsumme passt aber nicht/,
    )
    expect(t('scenario.model.invalid', ['a.bin', 'b.bin'])).toMatch(
      /^a\.bin, b\.bin liegen zwar im Ordner, die Prüfsummen passen aber nicht/,
    )
  })
})

describe('Szenario: Funkgerät und Debriefing', () => {
  it('Soll-Einstellung mit und ohne Kanal', () => {
    expect(t('scenario.tune.target', '4', '251.250')).toBe('Kanal 4 · 251.250')
    expect(t('scenario.tune.target', undefined, '251.250')).toBe('251.250')
  })

  it('Funkgerät im Debriefing: eingestellt oder nicht', () => {
    expect(t('scenario.debrief.radio', 'Tower', '251.250')).toBe(
      'Funkgerät Tower: eingestellt 251.250',
    )
    expect(t('scenario.debrief.radio', 'Tower')).toBe('Funkgerät Tower: nicht eingestellt')
  })

  it('Checkride-Ergebnis nennt „kein kritischer Fehler“ nur, wenn es zählt', () => {
    expect(t('scenario.checkrideDebrief.result', '72 %', '70 %', true)).toBe(
      'Ergebnis 72 % – nötig 70 % und kein kritischer Fehler.',
    )
    expect(t('scenario.checkrideDebrief.result', '72 %', '70 %', false)).toBe(
      'Ergebnis 72 % – nötig 70 %.',
    )
  })

  it('Überschrift der kritischen Fehler mit Zusatz, wenn sie nicht zählen', () => {
    expect(parseRich(t('scenario.checkrideDebrief.criticalHeading', true))).toEqual([
      'Kritische Fehler',
      { tag: 'note', text: ' – zählen in diesem Checkride nicht' },
    ])
    expect(t('scenario.checkrideDebrief.criticalHeading', false)).toBe('Kritische Fehler')
  })
})

describe('Szenario: Wiedergabe und Spracherkennung', () => {
  it('eigene Funksprüche haben keinen Sprechernamen', () => {
    expect(t('scenario.audio.listenFrom', 'Tower')).toBe('Funkspruch von Tower anhören')
    expect(t('scenario.audio.listenFrom', undefined)).toBe('Funkspruch von dir anhören')
    expect(t('scenario.audio.playFrom', undefined)).toBe('Funkspruch von dir abspielen')
  })

  it('Fortschritt der Vorbereitung nur, wenn einer gemeldet ist', () => {
    expect(t('scenario.speech.preparingEngine', 'whisper', 40)).toBe(
      'Spracherkennung wird vorbereitet (whisper) … 40 %',
    )
    expect(t('scenario.speech.preparingEngine', 'whisper', null)).toBe(
      'Spracherkennung wird vorbereitet (whisper) …',
    )
  })
})
