/**
 * Tests für die Texte von Einstellungen, Fortschritt, Einrichtung, Lizenzen und Entwicklerseite mit eigener Logik:
 * Einzahl und Mehrzahl, Satzteile unter Bedingungen, Zahlen im deutschen Format und Platzhalter für Werte, die die
 * Oberfläche selbst einsetzt. Die Sätze bleiben dieselben wie vor dem Umzug in den Katalog.
 */
import { describe, expect, it } from 'vitest'
import { parseRich, t } from '..'

describe('Fortschritt: Einzahl und Mehrzahl', () => {
  it('Stand: eine Lektion, mehrere Lektionen', () => {
    expect(t('settings.progress.summary', 1, 30)).toBe('1 Lektion abgeschlossen, 30 XP.')
    expect(t('settings.progress.summary', 0, 0)).toBe('0 Lektionen abgeschlossen, 0 XP.')
    expect(t('settings.progress.summary', 12, 840)).toBe('12 Lektionen abgeschlossen, 840 XP.')
  })

  it('Zum Nacharbeiten: Übungen und Checkride-Schritte, mit „ist“ oder „sind“', () => {
    expect(t('settings.progress.mistakesOpen', 1, 0)).toBe(
      '1 Übung ist noch offen – falsch beantwortet, noch nicht wieder richtig.',
    )
    expect(t('settings.progress.mistakesOpen', 0, 2)).toBe(
      '2 Checkride-Schritte sind noch offen – falsch beantwortet, noch nicht wieder richtig.',
    )
    expect(t('settings.progress.mistakesOpen', 3, 1)).toBe(
      '3 Übungen und 1 Checkride-Schritt sind noch offen – falsch beantwortet, noch nicht wieder richtig.',
    )
  })

  it('Sicherung einlesen: Kurzfassung, Datum nur mit Angabe, ungültige Werte in Einzahl und Mehrzahl', () => {
    expect(t('settings.transfer.imported', 1, 20)).toBe('Sicherung eingelesen: 1 Lektion, 20 XP.')
    expect(t('settings.transfer.pendingFile', '21.11.2026, 10:00', 3, 120)).toBe(
      '<file></file> vom 21.11.2026, 10:00: 3 Lektionen, 120 XP.',
    )
    expect(t('settings.transfer.pendingFile', null, 3, 120)).toBe(
      '<file></file>: 3 Lektionen, 120 XP.',
    )
    expect(t('settings.transfer.pendingRepaired', 1)).toBe(
      'Ein Wert in der Datei war ungültig und wird durch einen Standardwert ersetzt.',
    )
    expect(t('settings.transfer.pendingRepaired', 4)).toBe(
      '4 Werte in der Datei waren ungültig und werden durch Standardwerte ersetzt.',
    )
  })

  it('Stand aus einer neueren Version: mit und ohne deren Versionsnummer', () => {
    expect(t('settings.transfer.newerStored', '0.9.0', '0.8.1')).toBe(
      'Der gespeicherte Stand stammt aus einer neueren Version der App (0.9.0). Diese Version (0.8.1) liest ihn nur und speichert nichts, damit er beim Wechsel zurück zur neueren Version vollständig bleibt.',
    )
    expect(t('settings.transfer.pendingNewer', undefined, '0.8.1')).toBe(
      'Die Datei stammt aus einer neueren Version der App. Was diese Version (0.8.1) noch nicht kennt, kann beim Einlesen verloren gehen – besser mit der neueren Version einlesen.',
    )
    expect(t('settings.transfer.backupNote', null)).toMatch(
      /^Beim Laden hat die App gespeicherte Daten/,
    )
    expect(t('settings.transfer.backupNote', '21.11.2026, 10:00')).toMatch(
      /^Am 21\.11\.2026, 10:00 hat die App/,
    )
  })

  it('Dateinamen und Pfade setzt die Oberfläche in leere Auszeichnungen ein (so stört kein „<“ im Namen)', () => {
    expect(parseRich(t('settings.transfer.pendingFile', null, 1, 0))[0]).toEqual({
      tag: 'file',
      text: '',
    })
    expect(parseRich(t('settings.progress.mirror'))).toEqual([
      'Gespeichert in der App und zusätzlich als Datei: ',
      { tag: 'path', text: '' },
    ])
    expect(parseRich(t('settings.dev.status', 3, ['1/40 richtig']))).toEqual([
      'Ordner: ',
      { tag: 'dir', text: '' },
      ' · gespeichert: 3 (1/40 richtig)',
    ])
  })
})

describe('Hören und Sprechen: Werte im deutschen Format', () => {
  it('Tempo und Rechenzeit mit Dezimalkomma, Lautstärke in Prozent', () => {
    expect(t('settings.audio.tempoValue', t('settings.audio.tempoFaster'), 1.15)).toBe(
      'schneller (1,15)',
    )
    expect(t('settings.audio.rtf', 0.4)).toBe('· 0,40 s Rechenzeit pro Sekunde Sprache')
    expect(t('settings.audio.volumeValue', 80)).toBe('80 %')
  })

  it('Modellauswahl: „– fehlt“ nur, wenn das Modell fehlt', () => {
    expect(t('settings.speech.modelOption', 'Whisper small.en', 190, 'empfohlen')).toBe(
      'Whisper small.en (190 MB, empfohlen)',
    )
    expect(t('settings.speech.modelOption', 'Whisper small.en', 190, 'empfohlen', true)).toBe(
      'Whisper small.en (190 MB, empfohlen) – fehlt',
    )
  })

  it('Erkennung lädt: Prozent erst mit Fortschritt, auch bei 0 %', () => {
    expect(t('settings.speech.loading', 'Whisper base.en · CPU')).toBe(
      'wird vorbereitet (Whisper base.en · CPU) …',
    )
    expect(t('settings.speech.loading', 'Whisper base.en · CPU', 0)).toBe(
      'wird vorbereitet (Whisper base.en · CPU) … 0 %',
    )
  })

  it('Mikrofontest: Messwerte, „hörbar“ nur mit Messung', () => {
    expect(t('settings.micTest.stats', 2340, -12.4)).toBe('2.3 s gehalten, Spitze -12 dBFS')
    expect(t('settings.micTest.stats', 2340, -12.4, 1800)).toBe(
      '2.3 s gehalten, Spitze -12 dBFS, hörbar 1.8 s',
    )
    expect(t('settings.mic.default')).toBe('Standardmikrofon')
    expect(t('settings.mic.default', 'Headset')).toBe('Standardmikrofon (Headset)')
  })

  it('Flugzeugauswahl: Anzahl der ausgeblendeten Muster nur, solange sie ausgeblendet sind', () => {
    expect(t('settings.aircraft.showOthers', 7)).toBe('Auch Muster anderer Sims zeigen (7 weitere)')
    expect(t('settings.aircraft.showOthers')).toBe('Auch Muster anderer Sims zeigen')
  })
})

describe('Lizenzen: Sätze mit Auszeichnung bleiben ganz', () => {
  it('Installierte Version mit und ohne Link zu den Änderungen', () => {
    expect(parseRich(t('settings.licenses.installedWithChanges', '0.8.0'))).toEqual([
      'Installiert: ',
      { tag: 'version', text: '0.8.0' },
      ' (',
      { tag: 'link', text: 'Änderungen dieser Version' },
      ')',
    ])
    expect(parseRich(t('settings.licenses.installed', '0.0.0-dev'))).toEqual([
      'Installiert: ',
      { tag: 'version', text: '0.0.0-dev' },
    ])
  })
})
