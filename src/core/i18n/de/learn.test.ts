/**
 * Tests für die Texte der Lern-Seiten mit eigener Logik: Aufzählungen, Einzahl und Mehrzahl, Zahlwörter und Satzteile,
 * die nur unter Bedingungen erscheinen. Die Sätze müssen dieselben bleiben wie vor dem Umzug in den Katalog.
 */
import { describe, expect, it } from 'vitest'
import { t } from '..'

describe('Lern-Seiten: Aufzählungen', () => {
  it('verbindet das letzte Glied mit „und“, die übrigen mit Komma', () => {
    expect(t('learn.skip.checkrideNote', ['Leutnant'], ['A'])).toBe(
      'Für den Checkride zum Leutnant zählt Modul A erst, wenn alle Lektionen gespielt sind oder die Einstufung bestanden ist.',
    )
    expect(t('learn.skip.checkrideNote', ['Leutnant', 'Hauptmann'], ['A', 'B', 'C'])).toBe(
      'Für den Checkride zum Leutnant und Hauptmann zählt Modul A, Modul B und Modul C erst, wenn alle Lektionen gespielt sind oder die Einstufung bestanden ist.',
    )
  })

  it('setzt Lektionstitel in Anführungszeichen und wählt Einzahl oder Mehrzahl', () => {
    expect(t('learn.path.checkrideLessonRequirement', ['Leutnant'], ['Platzrunde'])).toBe(
      'Voraussetzung für den Checkride zum Leutnant: die Lektion „Platzrunde“.',
    )
    expect(
      t('learn.path.checkrideLessonRequirement', ['Leutnant'], ['Platzrunde', 'Überland']),
    ).toBe(
      'Voraussetzung für den Checkride zum Leutnant: die Lektionen „Platzrunde“ und „Überland“.',
    )
  })
})

describe('Lern-Seiten: Hinweise am Ausbildungsweg', () => {
  it('nennt, wonach ein Modul empfohlen ist, in Einzahl und Mehrzahl', () => {
    expect(t('learn.path.recommendedHint', ['1'], '2', true)).toBe(
      'Empfohlen nach Modul 1 – es öffnet sich von selbst, wenn es erledigt ist. ' +
        'Öffnen kannst du es jederzeit: mit bestandenem Einstufungstest oder mit „Direkt zu Modul 2 …“.',
    )
    expect(t('learn.path.recommendedHint', ['1', '2'], '3', false)).toBe(
      'Empfohlen nach Modul 1 und 2 – es öffnet sich von selbst, wenn sie erledigt sind. ' +
        'Öffnen kannst du es jederzeit: mit „Direkt zu Modul 3 …“.',
    )
    expect(t('learn.path.recommendedHint', [], 'E1', false)).toBe(
      'Öffnen kannst du es jederzeit: mit „Direkt zu Modul E1 …“.',
    )
  })

  it('erklärt, wann ein übersprungenes Modul als erledigt zählt', () => {
    expect(t('learn.path.skippedHint', [], false, false)).toBe(
      'Ein späteres Modul ist schon erreicht. Dieses zählt erst als erledigt, wenn alle Pflichtlektionen gespielt sind.',
    )
    expect(t('learn.path.skippedHint', ['F-16', 'F/A-18'], true, true)).toBe(
      'Ein späteres Modul ist schon erreicht. Dieses zählt erst als erledigt, wenn alle Pflichtlektionen gespielt sind ' +
        '(die Lektionen nur für F-16 und F/A-18 zählen nicht mit) oder die Einstufung oder die Modulprüfung bestanden ist.',
    )
    expect(t('learn.path.skippedHint', [], false, true)).toBe(
      'Ein späteres Modul ist schon erreicht. Dieses zählt erst als erledigt, wenn alle Pflichtlektionen gespielt sind ' +
        'oder die Modulprüfung bestanden ist.',
    )
  })

  it('nennt nur fällige und neue Übungen, die es gibt', () => {
    expect(t('learn.path.dailyOpen', 3, 0, 5)).toMatch(/^3 fällig – etwa 5 Minuten\./)
    expect(t('learn.path.dailyOpen', 0, 2, 4)).toMatch(/^2 neu – etwa 4 Minuten\./)
    expect(t('learn.path.dailyOpen', 3, 2, 6)).toMatch(/^3 fällig, 2 neu – etwa 6 Minuten\./)
  })

  it('beugt Fehlerliste und Checkride-Versuche nach der Anzahl', () => {
    expect(t('learn.path.mistakesDrills', 1)).toBe(
      'Eine Übung, die noch nicht saß – mit der Erklärung aus der Lektion und neu gewürfelt zum Üben. Einmal richtig, und sie ist von der Liste.',
    )
    expect(t('learn.path.mistakesDrills', 4)).toBe(
      '4 Übungen, die noch nicht saßen – mit der Erklärung aus der Lektion und neu gewürfelt zum Üben. Einmal richtig, und sie sind von der Liste.',
    )
    expect(t('learn.path.mistakesSteps', 1)).toMatch(/^Ein Schritt aus einem Checkride/)
    expect(t('learn.path.mistakesSteps', 2)).toMatch(/^2 Schritte aus einem Checkride/)
    expect(t('learn.path.checkrideAttempts', 1, 80)).toBe('1 Versuch, bestes Ergebnis 80 %')
    expect(t('learn.path.checkrideAttempts', 3, 92)).toBe('3 Versuche, bestes Ergebnis 92 %')
  })
})

describe('Lern-Seiten: „Direkt zu Modul …“', () => {
  it('nennt übersprungene Kernmodule in Einzahl und Mehrzahl', () => {
    const rest =
      '. Übersprungene Module gelten nicht als erledigt – ihre Lektionen kannst du jederzeit nachholen.'
    expect(t('learn.skip.coreText', '2', [])).toBe(`Damit öffnest du Modul 2${rest}`)
    expect(t('learn.skip.coreText', '2', ['1'])).toBe(
      `Damit öffnest du Modul 2 und überspringst Modul 1${rest}`,
    )
    expect(t('learn.skip.coreText', '4', ['1', '2', '3'])).toBe(
      `Damit öffnest du Modul 4 und überspringst die Module 1, 2 und 3${rest}`,
    )
  })

  it('nennt empfohlene, noch offene Module in Einzahl und Mehrzahl', () => {
    expect(t('learn.skip.otherText', 'E1', [])).toBe(
      'Damit öffnest du Modul E1. Du kannst die Module davor jederzeit nachholen.',
    )
    expect(t('learn.skip.otherText', 'E1', ['3'])).toBe(
      'Damit öffnest du Modul E1, obwohl das empfohlene Modul 3 noch nicht erledigt ist. Darauf baut es auf – ' +
        'was dort erklärt wird, setzt es voraus. Du kannst die Module davor jederzeit nachholen.',
    )
    expect(t('learn.skip.otherText', 'E1', ['3', '4'])).toBe(
      'Damit öffnest du Modul E1, obwohl die empfohlenen Module 3 und 4 noch nicht erledigt sind. Darauf baut es auf – ' +
        'was dort erklärt wird, setzt es voraus. Du kannst die Module davor jederzeit nachholen.',
    )
  })
})

describe('Lern-Seiten: Lektion und Debriefing', () => {
  it('schreibt kleine Anzahlen am Satzanfang als Wort, größere als Ziffer', () => {
    expect(t('learn.rounds.warmupIntro', 3)).toMatch(/^Drei Übungen aus früheren Lektionen/)
    expect(t('learn.rounds.recapIntro', 5)).toMatch(/^Fünf Übungen von früheren Seiten/)
    expect(t('learn.rounds.recapIntro', 7)).toMatch(/^7 Übungen von früheren Seiten/)
  })

  it('beugt Seiten, Übungen, Runden, Schritte und Tage nach der Anzahl', () => {
    expect(t('learn.lesson.foldedTheory', 1)).toBe('Theorie dazu aufklappen (1 Seite)')
    expect(t('learn.lesson.foldedAfter', 3)).toBe('Zum Abschluss nachlesen (3 Seiten)')
    expect(t('learn.lesson.drillsRight', 1, 1)).toBe('1 von 1 Übung vollständig richtig')
    expect(t('learn.lesson.drillsRight', 2, 4)).toBe('2 von 4 Übungen vollständig richtig')
    expect(t('learn.rounds.seriesEnded', 1, 1)).toBe('Serie beendet – 1 von 1 Runde richtig.')
    expect(t('learn.rounds.seriesEnded', 2, 5)).toBe('Serie beendet – 2 von 5 Runden richtig.')
    expect(t('learn.debrief.stepsClean', 1, 1)).toBe('1 von 1 Schritt ohne Fehler')
    expect(t('learn.debrief.stepsClean', 3, 4)).toBe('3 von 4 Schritten ohne Fehler')
    expect(t('learn.result.streak', 1)).toBe('🔥 1 Tag in Folge')
    expect(t('learn.result.streak', 6)).toBe('🔥 6 Tage in Folge')
  })

  it('hängt Bedingungen nur an, wenn sie gelten', () => {
    expect(t('learn.lesson.rideResult', 70, 80, true, true)).toBe(
      'Ergebnis 70 % – nötig 80 % und kein kritischer Fehler. Das Ergebnis liegt unter der Grenze.',
    )
    expect(t('learn.lesson.rideResult', 90, 80, false, false)).toBe('Ergebnis 90 % – nötig 80 %.')
    expect(t('learn.lesson.seriesResult', 3, 4, 2)).toBe(
      'Serie: 3 von 4 Runden richtig – Runde 2 war falsch',
    )
    expect(t('learn.lesson.seriesResult', 3, 3, null)).toBe('Serie: 3 von 3 Runden richtig')
    expect(t('learn.lesson.nextLesson', 'Rollen', null)).toBe('Weiter: Rollen →')
    expect(t('learn.lesson.nextLesson', 'Rollen', '2')).toBe('Weiter: Modul 2 · Rollen →')
    expect(t('learn.lesson.header', '1', 'Platzrunde', 'abc', true)).toBe(
      'Modul 1 · Platzrunde · Mission #abc · kompakt',
    )
    expect(t('learn.answer.faultStage', 2, 'Rollen', true)).toBe('Schritt 2 · Rollen: ')
    expect(t('learn.answer.faultStage', null, 'Rollen', false)).toBe('Rollen')
  })

  it('nennt im Hinweis zu den Punkten nur die Arten, die vorkommen', () => {
    const rest = ' zählen anteilig, alles andere ganz oder gar nicht.'
    expect(t('learn.debrief.pointsNote', true, false)).toBe(
      `Die Prozentzahl sind Punkte: Szenarien${rest}`,
    )
    expect(t('learn.debrief.pointsNote', true, true)).toBe(
      `Die Prozentzahl sind Punkte: Szenarien und nicht geschaffte Serien${rest}`,
    )
    expect(t('learn.debrief.points', 40)).toBe('40 % Punkte')
    expect(t('learn.debrief.belowLimit', 70, 80)).toBe('Ergebnis 70 % – nötig 80 %')
    expect(t('learn.debrief.callPartly', 60)).toBe('Funkspruch nicht ganz richtig (60 %)')
    expect(t('learn.debrief.tuneSolution', 'Tower', '118.100')).toBe('Tower: 118.100')
    expect(t('learn.debrief.tuneSolution', 'Tower', '118.100', '3')).toBe(
      'Tower: Kanal 3 · 118.100',
    )
  })
})

describe('Lern-Seiten: Funk-Drill, Einstufung, Demo', () => {
  it('beugt die Kopfzeile und den Abschluss des Funk-Drills', () => {
    expect(t('learn.daily.header', 1, 0, 4)).toBe('1 Übung · 🔥 Serie 4')
    expect(t('learn.daily.header', 5, 2, 4)).toBe('5 Übungen + 2 nochmal · 🔥 Serie 4')
    expect(t('learn.daily.headerMistakes', 3, 0)).toBe('3 Übungen · neu gewürfelt')
    expect(t('learn.daily.mistakesNote', 0)).toContain(' – die Liste ist leer.')
    expect(t('learn.daily.mistakesNote', 1)).toContain(' – 1 Übung bleibt offen.')
    expect(t('learn.daily.mistakesNote', 2)).toContain(' – 2 Übungen bleiben offen.')
  })

  it('nennt den Weg, auf dem das Modul schon erledigt war', () => {
    expect(t('learn.placement.passedAlreadyDone', 'placement', false)).toBe(
      'Bestanden – das Modul hattest du schon per Einstufung erledigt.',
    )
    expect(t('learn.placement.passedAlreadyDone', 'lessons', true)).toBe(
      'Bestanden – das Modul hattest du schon per Lektionen erledigt, jetzt ist es auch geprüft.',
    )
    expect(t('learn.placement.stillValid', true, '01.12.2026')).toBe(
      'Deine Prüfung vom 01.12.2026 bleibt gültig – das Modul bleibt erledigt.',
    )
    expect(t('learn.placement.stillValid', false, null)).toBe(
      'Deine Einstufung bleibt gültig – das Modul bleibt erledigt.',
    )
  })

  it('zeigt die Nummer des Beispiels nur bei Lernmaterial und Übungen', () => {
    expect(t('learn.demo.eyebrow', 'Start', undefined, 30)).toBe(
      'Demo-Modus · Start · <note>nichts wird gespeichert</note>',
    )
    expect(t('learn.demo.eyebrow', 'Übung', 12, 30)).toBe(
      'Demo-Modus · Übung · 12/30 · <note>nichts wird gespeichert</note>',
    )
  })
})
