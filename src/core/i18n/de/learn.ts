import type { Area } from '../area'
import { joinList } from './format'

/** Kleine Anzahlen als Wort am Satzanfang („Zwei Übungen …“), größere als Ziffer. */
const NUMBER_WORDS = ['Keine', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf']
const countWord = (count: number) => NUMBER_WORDS[count] ?? String(count)

/** Lernweg, Lektionen, Tagesübung, Einstufung, Fehlerliste, Prüfungsflug, Glossar, Wissen, Hangar, Vorschau, Demo. */
export const learn = {
  // Mehrfach genutzt: Wege zurück, eigene Antworten, Ergebnisse, Hinweise im Fuß, Referenzen
  'learn.nav.toPath': 'Zum Ausbildungsweg',
  'learn.nav.backToTraining': '← Zur Ausbildung',
  'learn.answer.yourInput': 'Deine Eingabe: ',
  'learn.answer.silent': '(geschwiegen)',
  'learn.answer.shouldBe': 'Richtig wäre: ',
  'learn.answer.quoted': (text: string) => `„${text}“`,
  /** Abschnitt eines fehlerhaften Schritts, `step` ab 1; mit Doppelpunkt, wenn ein Grund folgt. */
  'learn.answer.faultStage': (step: number | null, stage: string, withReason: boolean) =>
    `${step !== null ? `Schritt ${step} · ` : ''}${stage}${withReason ? ': ' : ''}`,
  'learn.answer.explain': 'Erklärung ansehen',
  'learn.answer.practice': 'Üben',
  'learn.result.xp': (xp: number) => `+${xp} XP`,
  'learn.result.streak': (days: number) => `🔥 ${days} ${days === 1 ? 'Tag' : 'Tage'} in Folge`,
  'learn.result.streakRecord': (days: number) =>
    `🔥 ${days} ${days === 1 ? 'Tag' : 'Tage'} in Folge<muted> – Rekord</muted>`,
  'learn.hint.solveDrill': 'Erst die Übung lösen',
  'learn.hint.solveDrills': 'Erst die Übungen lösen',
  'learn.hint.finishSeries': 'Erst die Serie beenden',
  'learn.ref.round': (round: number) => `Runde ${round}`,
  'learn.ref.demo': 'Demo',

  // Ausbildungsweg (PathPage)
  'learn.path.title': 'Ausbildungsweg',
  'learn.path.statePlanned': 'in Vorbereitung',
  'learn.path.stateAvailable': 'offen',
  'learn.path.stateDone': 'erledigt',
  'learn.path.minutes': (minutes: number) => `~${minutes} min`,
  'learn.path.requiredForJets': 'Jets',
  'learn.path.coreTitle': 'Grundausbildung',
  'learn.path.coreIntro':
    'Der Weg einer Flugschule – von der Platzrunde ohne Tower über den Überlandflug bis zum Verband. Modul für Modul, die Lektionen darin in freier Wahl. Was du schon kannst, überspringst du per Einstufungstest (jederzeit und beliebig oft) oder bewusst mit „Direkt zu Modul …“.',
  'learn.path.extraTitle': 'Zusatzqualifikationen',
  'learn.path.extraIntro':
    'Was bestimmte Muster zusätzlich brauchen – je nach Flugzeug empfohlen. Sie bringen XP und Abzeichen, sind aber keine Voraussetzung für Checkrides. Jedes Modul sagt, wonach es empfohlen ist; öffnen lässt es sich jederzeit.',
  'learn.path.opsTitle': 'Einsatzausbildung',
  'learn.path.opsIntro':
    'Funk im Einsatz – mit AWACS, im Luftkampf und mit dem JTAC. Jedes Modul sagt, wonach es empfohlen ist; öffnen lässt es sich jederzeit.',
  'learn.path.finalTitle': 'Gesamtmissionen',
  'learn.path.finalIntro': 'Komplette Missionen, in denen alles Gelernte zusammenkommt.',
  /** Hinweis an einem noch nicht offenen Modul: wonach empfohlen (Modulcodes) und wie es sich gleich öffnen lässt. */
  'learn.path.recommendedHint': (after: readonly string[], code: string, placement: boolean) => {
    const many = after.length > 1
    const ways = [placement && 'mit bestandenem Einstufungstest', `mit „Direkt zu Modul ${code} …“`]
      .filter(Boolean)
      .join(' oder ')
    const first = after.length
      ? `Empfohlen nach Modul ${joinList(after)} – es öffnet sich von selbst, wenn ${many ? 'sie' : 'es'} erledigt ${many ? 'sind' : 'ist'}. `
      : ''
    return `${first}Öffnen kannst du es jederzeit: ${ways}.`
  },
  /** Wann ein übersprungenes Modul als erledigt zählt; `onlyFor`: Flugzeuge mit eigenen Pflichtlektionen. */
  'learn.path.skippedHint': (onlyFor: readonly string[], placement: boolean, exam: boolean) => {
    const lessons = `alle Pflichtlektionen gespielt sind${onlyFor.length ? ` (die Lektionen nur für ${joinList(onlyFor)} zählen nicht mit)` : ''}`
    const tests = [placement && 'die Einstufung', exam && 'die Modulprüfung'].filter(
      (x): x is string => !!x,
    )
    const or = tests.length ? ` oder ${joinList(tests, 'oder')} bestanden ist` : ''
    return `Ein späteres Modul ist schon erreicht. Dieses zählt erst als erledigt, wenn ${lessons}${or}.`
  },
  'learn.path.fitsAircraft': 'empfohlen für dein Flugzeug',
  'learn.path.placementRepeat': 'Einstufung wiederholen',
  'learn.path.placementAgain': (lastPercent: number | null) =>
    `Einstufung nochmal${lastPercent !== null ? ` (zuletzt ${lastPercent} %)` : ''}`,
  'learn.path.placementStart': 'Kenne ich schon – Einstufungstest',
  'learn.path.examRepeat': 'Modulprüfung wiederholen',
  'learn.path.examTitle':
    'Neue Fragen zu allen Lektionen des Moduls. Wer besteht, hat das Modul abgeschlossen.',
  'learn.path.examAgain': (lastPercent: number | null) =>
    `Modulprüfung nochmal${lastPercent !== null ? ` (zuletzt ${lastPercent} %)` : ''}`,
  'learn.path.examStart': 'Modulprüfung ablegen',
  'learn.path.building': 'im Aufbau',
  'learn.path.placed': 'eingestuft',
  'learn.path.examined': 'geprüft',
  'learn.path.skipped': 'übersprungen',
  'learn.path.playedCount': (done: number, total: number) => `${done} von ${total} gespielt`,
  'learn.path.unlocked': 'direkt freigeschaltet',
  'learn.path.checkrideModuleRequirement': (ranks: readonly string[]) =>
    `Voraussetzung für den Checkride zum ${joinList(ranks)}: alle Lektionen spielen oder Einstufung bzw. Modulprüfung bestehen.`,
  /** Lektionen, die ein Checkride verlangt; `lessons` sind die Titel (einer je Verlangen). */
  'learn.path.checkrideLessonRequirement': (ranks: readonly string[], lessons: readonly string[]) =>
    `Voraussetzung für den Checkride zum ${joinList(ranks)}: die Lektion${lessons.length > 1 ? 'en' : ''} ${joinList(lessons.map((l) => `„${l}“`))}.`,
  'learn.path.deepDiveLabel': 'Vertiefung',
  'learn.path.deepDiveTitle':
    'Zur Vertiefung: Abläufe über den Funk hinaus, die es in den Sims so nicht gibt. Freiwillig – zählt nicht für den Fortschritt und nicht dafür, ob das Modul erledigt ist.',
  'learn.path.dutyAircraft': 'Pflicht für dein Flugzeug',
  'learn.path.dutyAircraftTitle': (aircraft: string) =>
    `Pflicht für ${aircraft} – zählt für deinen Fortschritt, aber nicht dafür, ob das Modul erledigt ist.`,
  'learn.path.dutyOptional': 'optional',
  'learn.path.dutyOptionalTitle': (aircraft: string) =>
    `Pflicht für ${aircraft} – mit den Flugzeugen in deinem Profil freiwillig.`,
  'learn.path.doneSr': 'erledigt:',
  'learn.path.recommended': 'empfohlen',
  'learn.path.rideOpen': 'Checkride noch nicht bestanden',
  'learn.path.rideOpenTitle':
    'Gespielt, aber nach der Checkride-Regel noch nicht bestanden. Gesperrt wird dadurch nichts – nochmal fliegen, wenn du magst.',
  'learn.path.freeChoice': 'Jede Lektion ist frei wählbar – die empfohlene folgt der Reihenfolge.',
  'learn.path.refreshLesson': (title: string) => `Auffrischen: ${title}`,
  'learn.path.startLesson': (title: string) => `Starten: ${title}`,
  'learn.path.continueLesson': (title: string) => `Weiter: ${title}`,
  'learn.path.learningPathEyebrow': 'Empfohlen',
  'learn.path.learningPathStatus': (done: number, total: number, duration: string) =>
    `${done} von ${total} gespielt · ${duration}`,
  'learn.path.learningPathLessonMeta': (duration: string, moduleCode: string | null) =>
    `${duration}${moduleCode !== null ? ` · aus Modul ${moduleCode}` : ''}`,
  'learn.path.learningPathNote':
    'Eine Empfehlung, keine Pflicht: Die Lektionen stammen aus verschiedenen Modulen und lassen sich direkt öffnen. Gezählt werden sie wie sonst auch – im Modul, zu dem sie gehören.',
  'learn.path.continueWith': (title: string) => `Weiter mit „${title}“`,
  'learn.path.startWith': (title: string) => `Starten mit „${title}“`,
  'learn.path.dailyEyebrow': 'Täglich',
  'learn.path.dailyTitle': 'Funk-Drill des Tages',
  'learn.path.dailyDone': 'heute erledigt',
  /** Fällige und neue Übungen (0 = nicht genannt) und die geschätzte Dauer in Minuten. */
  'learn.path.dailyOpen': (due: number, fresh: number, minutes: number) =>
    `${[due && `${due} fällig`, fresh && `${fresh} neu`].filter(Boolean).join(', ')} – etwa ${minutes} Minuten. Was sitzt, kommt seltener; Fehler kommen bald wieder.`,
  'learn.path.dailyNothingDue': (nextDue: string | null) =>
    `Heute ist nichts fällig.${nextDue ? ` Nächste Übung: ${nextDue}.` : ''}`,
  'learn.path.dailyContinue': (open: number) => `Weiter üben (${open})`,
  'learn.path.dailyStart': 'Drill starten',
  'learn.path.freeTraining': 'Freies Training',
  'learn.path.mistakesEyebrow': 'Fehler',
  'learn.path.mistakesTitle': (count: number) => `Zum Nacharbeiten · ${count}`,
  'learn.path.mistakesDrills': (count: number) =>
    `${count === 1 ? 'Eine Übung, die' : `${count} Übungen, die`} noch nicht saß${count === 1 ? '' : 'en'} – mit der Erklärung aus der Lektion und neu gewürfelt zum Üben. Einmal richtig, und sie ${count === 1 ? 'ist' : 'sind'} von der Liste.`,
  'learn.path.mistakesSteps': (count: number) =>
    `${count === 1 ? 'Ein Schritt' : `${count} Schritte`} aus einem Checkride mit Fehler – zum Nachlesen, bis du den Checkride wieder fliegst.`,
  'learn.path.mistakesList': 'Liste ansehen',
  'learn.path.mistakesPracticeAll': 'Alle üben',
  'learn.path.checkrideEyebrow': 'Checkride',
  'learn.path.checkrideTitle': (rank: string) => `Prüfungsflug zum ${rank}`,
  /** Beschreibung des Einsatzes (aus den Inhalten), dann die Regeln. */
  'learn.path.checkrideRules': (summary: string, passPercent: number, noCritical: boolean) =>
    `${summary} Ohne Hinweise, bewertet erst im Debriefing. Bestanden ab ${passPercent} %${noCritical ? ' und ohne kritischen Fehler' : ''}.`,
  'learn.path.checkrideRepeat': 'Checkride wiederholen',
  'learn.path.checkrideFly': 'Checkride fliegen',
  'learn.path.checkrideAttempts': (attempts: number, bestPercent: number) =>
    `${attempts} Versuch${attempts === 1 ? '' : 'e'}, bestes Ergebnis ${bestPercent} %`,
  'learn.path.checkrideMissing': 'Zulassung fehlt noch: ',
  'learn.path.planned': 'In Vorbereitung',

  // Einstufung & Abkürzungen (FastTrackSection, auf der Seite Fortschritt)
  'learn.fastTrack.title': 'Einstufung & Abkürzungen',
  'learn.fastTrack.intro':
    'Für alle, die die Grundlagen schon kennen: Jeder Einstufungstest geht jederzeit und beliebig oft – bestanden bleibt bestanden, und das Modul gilt als erledigt.',
  'learn.fastTrack.passed': (date: string | null, bestPercent: number) =>
    `bestanden${date ? ` am ${date}` : ''} · bestes Ergebnis ${bestPercent} %`,
  'learn.fastTrack.notPassed': (lastPercent: number, attempts: number) =>
    `noch nicht bestanden · zuletzt ${lastPercent} %${attempts > 1 ? ` · ${attempts} Versuche` : ''}`,
  'learn.fastTrack.doneByExam': 'per Modulprüfung erledigt',
  'learn.fastTrack.doneBuilding': (label: string) => `${label} (Modul im Aufbau)`,
  'learn.fastTrack.doneByLessons': 'per Lektionen erledigt',
  'learn.fastTrack.noTestYet': 'noch kein Test',
  'learn.fastTrack.noPlacement': 'ohne Einstufungstest',
  'learn.fastTrack.started': (played: number, total: number) =>
    `${played} von ${total} Lektionen gespielt`,
  'learn.fastTrack.skipped': 'übersprungen',
  'learn.fastTrack.unlocked': 'direkt freigeschaltet',
  'learn.fastTrack.moduleTitle': (code: string, title: string) => `Modul ${code}: ${title}`,
  'learn.fastTrack.relockTitle':
    'Das Modul ist dann wieder erst nach dem Modul davor bzw. den empfohlenen Modulen offen. Gespielte Lektionen bleiben.',
  'learn.fastTrack.relock': 'Freischaltung zurücknehmen',
  'learn.fastTrack.repeatTest': 'Test wiederholen',
  'learn.fastTrack.startTest': 'Einstufungstest',
  'learn.fastTrack.skipNote':
    'Module, die erst später empfohlen sind, lassen sich im Ausbildungsweg jederzeit mit „Direkt zu Modul …“ öffnen – sie zählen dann aber nicht als erledigt.',
  'learn.fastTrack.compactNote':
    'Leseseiten in Lektionen einklappen: <link>Kompaktmodus in den Einstellungen</link>',

  // „Direkt zu Modul …“ (SkipToModule)
  'learn.skip.button': (code: string) => `Direkt zu Modul ${code} …`,
  'learn.skip.question': (code: string, title: string) => `Direkt zu Modul ${code}: ${title}?`,
  /** Kernmodul: übersprungene Kernmodule davor (Codes). */
  'learn.skip.coreText': (code: string, skipped: readonly string[]) =>
    `Damit öffnest du Modul ${code}${skipped.length ? ` und überspringst ${skipped.length === 1 ? 'Modul' : 'die Module'} ${joinList(skipped)}` : ''}. Übersprungene Module gelten nicht als erledigt – ihre Lektionen kannst du jederzeit nachholen.`,
  /** Anderes Modul: empfohlene, noch nicht erledigte Module davor (Codes). */
  'learn.skip.otherText': (code: string, recommended: readonly string[]) =>
    `Damit öffnest du Modul ${code}${
      recommended.length
        ? `, obwohl ${recommended.length === 1 ? 'das empfohlene Modul' : 'die empfohlenen Module'} ${joinList(recommended)} noch nicht erledigt ${recommended.length === 1 ? 'ist' : 'sind'}. Darauf baut es auf – was dort erklärt wird, setzt es voraus`
        : ''
    }. Du kannst die Module davor jederzeit nachholen.`,
  /** Checkrides (Ränge), für die die genannten Module (Codes) als Ganzes noch erledigt werden müssen. */
  'learn.skip.checkrideNote': (ranks: readonly string[], modules: readonly string[]) =>
    `Für den Checkride zum ${joinList(ranks)} zählt ${joinList(modules.map((c) => `Modul ${c}`))} erst, wenn alle Lektionen gespielt sind oder die Einstufung bestanden ist.`,
  'learn.skip.placementTip':
    'Tipp: Mit bestandenem Einstufungstest gilt das Modul gleich als erledigt.',
  'learn.skip.confirm': (code: string) => `Ja, Modul ${code} öffnen`,

  // Lektionsspieler (LessonPlayer)
  'learn.lesson.notFound': 'Lektion nicht gefunden. <link>Zurück</link>',
  'learn.lesson.foldedTheory': (pages: number) =>
    `Theorie dazu aufklappen (${pages} ${pages === 1 ? 'Seite' : 'Seiten'})`,
  'learn.lesson.foldedAfter': (pages: number) =>
    `Zum Abschluss nachlesen (${pages} ${pages === 1 ? 'Seite' : 'Seiten'})`,
  'learn.lesson.header': (code: string, title: string, seed: string, compact: boolean) =>
    `Modul ${code} · ${title} · Mission #${seed}${compact ? ' · kompakt' : ''}`,
  'learn.lesson.jumpedTitle': (atDrill: boolean) =>
    `Erklärung zu deinem Fehler${atDrill ? ' – darunter die Übung' : ''}.`,
  'learn.lesson.jumpedText': (atDrill: boolean, partial: boolean) =>
    `Danach geht es mit ${atDrill ? '' : 'der Übung und '}dem Rest der Lektion weiter${partial ? ' – das zählt nicht als Lektionsdurchgang.' : '.'}`,
  'learn.lesson.practiceOnly': 'Nur die Übung üben →',
  'learn.lesson.debriefEyebrow': (seed: string) => `Debriefing · Mission #${seed}`,
  'learn.lesson.scoreLabel': 'Punkte',
  'learn.lesson.drillsRight': (right: number, total: number) =>
    `${right} von ${total} ${total === 1 ? 'Übung' : 'Übungen'} vollständig richtig`,
  'learn.lesson.checkrideLine': (title: string, result: string) =>
    `Checkride „${title}“: ${result}`,
  'learn.lesson.scenarioLine': (title: string, result: string) => `Szenario „${title}“: ${result}`,
  'learn.lesson.percent': (percent: number) => `${percent} %`,
  'learn.lesson.replayHint': 'Spiel es nochmal – jeder Durchlauf wird neu gewürfelt.',
  'learn.lesson.partialNote': (page: number) =>
    `Ab Seite ${page} gespielt (Einstieg bei der Erklärung) – das zählt nicht als Lektionsdurchgang und bringt keine XP. Deine Antworten zählen für deine Wiederholungen und die Liste zum Nacharbeiten.`,
  'learn.lesson.warmupResult': (right: number, total: number) =>
    `Aufwärmen: ${right} von ${total} richtig`,
  'learn.lesson.recapResult': (right: number, total: number) =>
    `Kurz-Check: ${right} von ${total} richtig`,
  /** Ergebnisse von Aufwärmen und Kurz-Check, mit „ · “ verbunden. */
  'learn.lesson.practiceNote': (results: string) =>
    `${results} – ohne Wertung, zählt für deine Wiederholungen`,
  'learn.lesson.callsign': (callsign: string) =>
    `Dein Rufzeichen in diesem Durchlauf: <callsign>${callsign}</callsign>`,
  'learn.lesson.ridePassed': '✓ Checkride bestanden',
  'learn.lesson.rideFailed': '✗ Checkride nicht bestanden',
  'learn.lesson.rideResult': (
    scorePercent: number,
    passPercent: number,
    noCritical: boolean,
    belowLimit: boolean,
  ) =>
    `Ergebnis ${scorePercent} % – nötig ${passPercent} %${noCritical ? ' und kein kritischer Fehler' : ''}.${belowLimit ? ' Das Ergebnis liegt unter der Grenze.' : ''}`,
  'learn.lesson.criticalHeading': 'Kritische Fehler',
  'learn.lesson.criticalHeadingNotCounted':
    'Kritische Fehler<muted> – zählen in diesem Checkride nicht</muted>',
  'learn.lesson.criticalStep': (step: number, stage: string) => `Schritt ${step} · ${stage}:`,
  'learn.lesson.rideFailedNote':
    'Die Lektion bleibt offen, gesperrt wird nichts. Empfehlung: die Schritte unten nachlesen und den Checkride noch einmal fliegen – jeder Flug wird neu gewürfelt.',
  'learn.lesson.reviewHeading': 'Das solltest du dir nochmal ansehen',
  'learn.lesson.practiceMistakes': (count: number) => `Fehler jetzt üben (${count})`,
  'learn.lesson.mistakesNote':
    'Neu gewürfelt üben oder die Erklärung in der Lektion nachlesen. Die Übungen stehen auch unter <link>Zum Nacharbeiten</link>, bis du sie einmal richtig hast.',
  'learn.lesson.rideFaultsNote':
    'Die fehlerhaften Schritte des Checkrides stehen auch unter <link>Zum Nacharbeiten</link>, bis du den Checkride wieder fliegst.',
  /** Serie im Debriefing; `wrongRound` ab 1, null = keine falsche Runde. */
  'learn.lesson.seriesResult': (right: number, total: number, wrongRound: number | null) =>
    `Serie: ${right} von ${total} Runden richtig${wrongRound !== null ? ` – Runde ${wrongRound} war falsch` : ''}`,
  'learn.lesson.restartWhole': '⟳ Ganze Lektion (neu gewürfelt)',
  'learn.lesson.restartCheckride': '⟳ Checkride nochmal (neu gewürfelt)',
  'learn.lesson.restart': '⟳ Nochmal (neu gewürfelt)',
  /** Nächste Lektion; mit Modulcode, wenn sie in einem anderen Modul liegt. */
  'learn.lesson.nextLesson': (title: string, moduleCode: string | null) =>
    `Weiter: ${moduleCode !== null ? `Modul ${moduleCode} · ` : ''}${title} →`,
  'learn.lesson.sources': 'Quellen dieser Lektion',

  // Auswertung fürs Debriefing (debrief.ts)
  'learn.debrief.wrongFrequency': (name: string) => `Falsche Frequenz statt ${name}`,
  'learn.debrief.notTuned': (name: string) => `${name} nicht eingestellt`,
  'learn.debrief.noAnswer': 'Keine Antwort',
  'learn.debrief.silenceExpected': 'Hier wäre Schweigen richtig gewesen',
  'learn.debrief.callExpected': 'Geschwiegen – hier war ein Funkspruch gefragt',
  'learn.debrief.callPartly': (percent: number) => `Funkspruch nicht ganz richtig (${percent} %)`,
  'learn.debrief.decodePartly': (percent: number) => `Mitschrift nicht ganz richtig (${percent} %)`,
  'learn.debrief.formPartly': 'Vorbereitung nicht ganz richtig',
  'learn.debrief.tuneSolution': (name: string, freq: string, channel?: string) =>
    `${name}: ${channel ? `Kanal ${channel} · ` : ''}${freq}`,
  'learn.debrief.silenceSolution': 'Nichts sagen.',
  'learn.debrief.belowLimit': (scorePercent: number, passPercent: number) =>
    `Ergebnis ${scorePercent} % – nötig ${passPercent} %`,
  'learn.debrief.pointsNote': (scenarios: boolean, series: boolean) =>
    `Die Prozentzahl sind Punkte: ${[scenarios && 'Szenarien', series && 'nicht geschaffte Serien'].filter(Boolean).join(' und ')} zählen anteilig, alles andere ganz oder gar nicht.`,
  'learn.debrief.points': (percent: number) => `${percent} % Punkte`,
  'learn.debrief.stepsClean': (clean: number, total: number) =>
    `${clean} von ${total} ${total === 1 ? 'Schritt' : 'Schritten'} ohne Fehler`,

  // Serien, Aufwärmen und Kurz-Check (Rounds)
  'learn.rounds.missingDrill': 'Diese Übung gibt es nicht mehr.',
  'learn.rounds.nextRound': 'Nächste Runde',
  'learn.rounds.nextDrill': 'Nächste Übung',
  'learn.rounds.streakSr': (streak: number, goal: number) =>
    `${streak} von ${goal} richtig in Folge`,
  'learn.rounds.seriesHead': (round: number, max: number, goal: number) =>
    `Serie · Runde ${round} von höchstens ${max} · Ziel: ${goal} richtig in Folge, jede Runde neu gewürfelt`,
  'learn.rounds.seriesReached': (goal: number, right: number, total: number) =>
    `✓ Serie geschafft: ${goal} richtig in Folge – ${right} von ${total} ${total === 1 ? 'Runde' : 'Runden'} richtig.`,
  'learn.rounds.seriesEnded': (right: number, total: number) =>
    `Serie beendet – ${right} von ${total} ${total === 1 ? 'Runde' : 'Runden'} richtig.`,
  'learn.rounds.warmupTitle': 'Aufwärmen – was weißt du noch?',
  'learn.rounds.warmupLabel': 'Aufwärmen',
  'learn.rounds.warmupIntro': (count: number) =>
    `${countWord(count)} Übungen aus früheren Lektionen dieses Moduls – zuerst, was zuletzt nicht saß; was du eben erst richtig hattest, kommt später wieder. Sie zählen nicht für die Wertung dieser Lektion, aber für deine Wiederholungen. Abschalten lässt sich das unter Einstellungen → Anzeige.`,
  'learn.rounds.recapTitle': 'Kurz-Check – ohne Nachschauen',
  'learn.rounds.recapLabel': 'Kurz-Check',
  'learn.rounds.recapIntro': (count: number) =>
    `${countWord(count)} Übungen von früheren Seiten dieser Lektion, neu gewürfelt mit anderen Werten. Versuch es aus dem Kopf. Sie zählen nicht für die Wertung, aber für deine Wiederholungen.`,
  /** Kopfzeile einer Übung auf Aufwärm- bzw. Kurz-Check-Seite; `origin`: Lektion, aus der sie stammt. */
  'learn.rounds.practiceHead': (label: string, drill: number, total: number, origin?: string) =>
    `${label} · Übung ${drill} von ${total}${origin ? ` · aus „${origin}“` : ''}`,
  'learn.rounds.practiceDone': (label: string, right: number, total: number) =>
    `${label} erledigt: ${right} von ${total} richtig.`,
  'learn.rounds.practiceSkip': (label: string) => `${label} überspringen`,

  // Funk-Drill des Tages, freies Training, Nacharbeiten (DailyDrill)
  'learn.daily.titleDaily': 'Funk-Drill des Tages',
  'learn.daily.titleFree': 'Freies Training',
  'learn.daily.titleMistakes': 'Nacharbeiten',
  'learn.daily.nothingToRework': 'Nichts zum Nacharbeiten',
  'learn.daily.drillGone':
    'Diese Übung gibt es nicht mehr, oder sie passt nicht zu deinem Flugprofil.',
  'learn.daily.allReworked':
    'Was falsch war, hast du inzwischen richtig beantwortet. Neue Fehler landen wieder auf der Liste.',
  'learn.daily.nothingYet': 'Noch nichts zu wiederholen',
  'learn.daily.nothingYetText':
    'Erledige zuerst eine Lektion – ihre Übungen landen dann hier und kommen in klugen Abständen wieder.',
  'learn.daily.nothingDue': 'Für heute ist nichts fällig',
  'learn.daily.nothingDueText': (nextDue: string | null, freeSize: number) =>
    `${nextDue ? `Die nächste Übung ist ${nextDue} dran.` : 'Alles wiederholt.'} Wer trotzdem üben will: freies Training mit ${freeSize} zufälligen Übungen, die du schon kennst – ohne Einfluss auf den Plan.`,
  'learn.daily.doneEyebrow': (title: string) => `${title} · erledigt`,
  'learn.daily.firstTryRight': (right: number, total: number) =>
    `${right} von ${total} Übungen beim ersten Versuch richtig`,
  /** Nacharbeiten: danach noch offene Einträge der Liste. */
  'learn.daily.mistakesNote': (left: number) =>
    `Was du beim ersten Versuch richtig hattest, ist von der Liste „Zum Nacharbeiten“ verschwunden${left ? ` – ${left} ${left === 1 ? 'Übung bleibt' : 'Übungen bleiben'} offen` : ' – die Liste ist leer'}. Wiederholungsplan und Serie ändert das nicht.`,
  'learn.daily.dailyNote': (nextDue: string | null) =>
    nextDue
      ? `Was du richtig hattest, kommt in ein paar Tagen wieder, Fehler schon früher. Nächste Übung: ${nextDue}.`
      : 'Was du richtig hattest, kommt in ein paar Tagen wieder, Fehler schon früher.',
  'learn.daily.freeNote': (streakCounts: boolean) =>
    `Freies Training ändert den Wiederholungsplan nicht.${streakCounts ? '' : ' Für die Serie zählt heute der Funk-Drill des Tages – dort ist noch etwas fällig.'}`,
  'learn.daily.toMistakes': (left: number) => `Zum Nacharbeiten (${left} offen)`,
  'learn.daily.tagNew': 'neu',
  'learn.daily.tagDue': 'Wiederholung',
  'learn.daily.tagAgain': 'nochmal – war eben falsch',
  'learn.daily.tagFree': 'freies Training',
  'learn.daily.tagMistake': 'zum Nacharbeiten',
  /** Kopfzeile: Übungen beim ersten Versuch, dazu Wiederholungen falscher Antworten, und die Serie. */
  'learn.daily.header': (count: number, again: number, streak: number) =>
    `${count} ${count === 1 ? 'Übung' : 'Übungen'}${again ? ` + ${again} nochmal` : ''} · 🔥 Serie ${streak}`,
  'learn.daily.headerMistakes': (count: number, again: number) =>
    `${count} ${count === 1 ? 'Übung' : 'Übungen'}${again ? ` + ${again} nochmal` : ''} · neu gewürfelt`,
  'learn.daily.fromLesson': (title: string) => `aus „${title}“`,
  'learn.daily.lessonUnplayed': 'Lektion noch nicht gespielt',
  'learn.daily.explainFirst':
    'Erst die Erklärung lesen – die Lektion dazu hast du noch nicht gespielt',
  'learn.daily.drillMissing': (id: string) => `Übung „${id}“ gibt es nicht mehr.`,
  'learn.daily.ref': 'Funk-Drill',

  // Einstufungstest und Modulprüfung (PlacementTest)
  'learn.placement.passed': 'Bestanden – das Modul gilt als erledigt.',
  /** Bestanden, aber das Modul war schon erledigt – und auf welchem Weg. */
  'learn.placement.passedAlreadyDone': (via: 'placement' | 'exam' | 'lessons', isExam: boolean) =>
    `Bestanden – das Modul hattest du schon ${{ placement: 'per Einstufung', exam: 'per Modulprüfung', lessons: 'per Lektionen' }[via]} erledigt${isExam ? ', jetzt ist es auch geprüft' : ''}.`,
  'learn.placement.right': 'Richtig: ',
  'learn.placement.toLesson': (title: string) => `Zur Lektion „${title}“ →`,
  'learn.placement.explainedLocked': (title: string) =>
    `Erklärt in der Lektion „${title}“ (öffnet sich mit dem Modul).`,
  'learn.placement.noExam': 'Für dieses Modul gibt es keine Modulprüfung. <link>Zurück</link>',
  'learn.placement.noPlacement':
    'Für dieses Modul gibt es keinen Einstufungstest. <link>Zurück</link>',
  'learn.placement.examEyebrow': (code: string) => `Modulprüfung · Modul ${code}`,
  'learn.placement.placementEyebrow': (code: string) => `Einstufung · Modul ${code}`,
  'learn.placement.questionsRight': (right: number, total: number) =>
    `${right} von ${total} Fragen richtig`,
  'learn.placement.passedAgain': 'Wieder bestanden – das Modul bleibt erledigt.',
  /** XP-Deckel für Tests erreicht: `gotXp`, ob es diesmal noch XP gab. */
  'learn.placement.xpCap': (gotXp: boolean, capXp: number, rank: string) =>
    `${gotXp ? 'Mehr XP gibt es hier nicht' : 'Keine XP'}: Einstufungen und Modulprüfungen bringen zusammen höchstens ${capXp} XP vor dem Rang ${rank}. Die übrigen XP dafür kommen aus Lektionen und dem Funk-Drill.`,
  'learn.placement.lessonsStayOpen':
    'Die Lektionen bleiben offen – du kannst sie jederzeit zum Auffrischen spielen.',
  'learn.placement.failedThisTime': 'Diesmal nicht bestanden.',
  'learn.placement.stillValid': (isExam: boolean, date: string | null) =>
    `${isExam ? 'Deine Prüfung' : 'Deine Einstufung'}${date ? ` vom ${date}` : ''} bleibt gültig – das Modul bleibt erledigt.`,
  'learn.placement.notYetPassed': 'Noch nicht bestanden – kein Problem.',
  'learn.placement.howToPass': (passPercent: number, isExam: boolean) =>
    `Zum Bestehen brauchst du ${passPercent} %. Unten steht, was noch nicht saß – mit der passenden Lektion. Du kannst ${isExam ? 'die Prüfung' : 'den Test'} jederzeit wiederholen, jedes Mal neu gewürfelt${isExam ? ' und mit anderen Fragen' : ''}.`,
  'learn.placement.wrongHeading': (wrong: number, total: number) =>
    `Falsch beantwortet (${wrong} von ${total})`,
  'learn.placement.examReviewNote':
    'Diese Fragen kommen in den nächsten Tagen im Funk-Drill wieder.',
  'learn.placement.mistakesNote':
    'Sie stehen jetzt unter <link>Zum Nacharbeiten</link>, bis du sie einmal richtig hast.',
  'learn.placement.examRef': (moduleId: string) => `Prüfung ${moduleId}`,
  'learn.placement.placementRef': (moduleId: string) => `Einstufung ${moduleId}`,
  'learn.placement.nextPlacement': 'Nächster Einstufungstest →',
  'learn.placement.toPath': 'Zum Ausbildungsweg →',
  'learn.placement.retry': '⟳ Nochmal versuchen (neu gewürfelt)',
  'learn.placement.examHeader': (title: string) => `Modulprüfung: ${title}`,
  'learn.placement.placementHeader': (title: string) => `Einstufung: ${title}`,
  'learn.placement.headerSub': (code: string, questions: number) =>
    `Modul ${code} · ${questions} Fragen`,

  // Zum Nacharbeiten (MistakesPage)
  'learn.mistakes.title': 'Zum Nacharbeiten',
  'learn.mistakes.lastTime': 'Beim letzten Mal',
  'learn.mistakes.remove': 'Entfernen',
  'learn.mistakes.removeTitle': 'Von der Liste nehmen',
  'learn.mistakes.noLesson': 'Ohne Lektion',
  'learn.mistakes.lessonLabel': (lessonTitle: string, moduleCode: string | null) =>
    `${moduleCode !== null ? `Modul ${moduleCode} · ` : ''}${lessonTitle}`,
  'learn.mistakes.wrongOn': (date: string) => `falsch am ${date}`,
  'learn.mistakes.drillFallback': (id: string) => `Übung „${id}“`,
  'learn.mistakes.toLesson': 'Zur Lektion',
  'learn.mistakes.explainedLocked': 'Erklärt in der Lektion (öffnet sich mit dem Modul).',
  'learn.mistakes.ref': 'Nacharbeiten',
  'learn.mistakes.stepRef': (step: number) => `Schritt ${step}`,
  'learn.mistakes.retryCheckride': 'Checkride nochmal fliegen',
  'learn.mistakes.intro':
    'Übungen, die in einer Lektion falsch waren (oder in einer bestandenen Einstufung bzw. Modulprüfung). Sie bleiben hier, bis du sie einmal richtig hast – egal wo: in einer Lektion, im Funk-Drill, im freien Training oder hier. Geübt wird jedes Mal neu gewürfelt; dein Wiederholungsplan und deine Serie bleiben, wie sie sind.',
  'learn.mistakes.practiceAll': (count: number) => `Alle üben (${count})`,
  'learn.mistakes.nothingOpen': 'Gerade ist nichts offen. <link>Zum Ausbildungsweg</link>',
  'learn.mistakes.openHeading': (count: number) => `Offen (${count})`,
  'learn.mistakes.fromCheckrides': (count: number) => `Aus Checkrides (${count})`,
  'learn.mistakes.fromCheckridesIntro':
    'Schritte, die im letzten Flug eines Checkrides nicht saßen. Einzeln üben lassen sie sich nicht – lies die Erklärung nach und flieg den Checkride noch einmal. Der nächste Flug ersetzt diese Einträge.',

  // Checkride (CheckridePage)
  'learn.checkride.notFound': (rankId: string) => `Kein Checkride „${rankId}“`,
  'learn.checkride.eyebrow': (rank: string) => `Checkride · ${rank}`,
  'learn.checkride.notAdmitted': 'Noch nicht zugelassen',
  'learn.checkride.missingIntro': (rank: string) => `Für den Checkride zum ${rank} fehlt noch:`,
  'learn.checkride.alreadyPassed': 'Schon bestanden – dieser Flug zählt nur zur Übung.',
  'learn.checkride.promotion': 'Beförderung',
  'learn.checkride.newRank': (rank: string) => `Neuer Dienstgrad: ${rank}`,
  'learn.checkride.ref': (rankId: string) => `Checkride ${rankId}`,

  // Glossar (GlossaryPage)
  'learn.glossary.title': 'Glossar',
  'learn.glossary.tabAll': 'Alle',
  'learn.glossary.tabBasics': 'Grundbegriffe',
  'learn.glossary.tabBrevity': 'Brevity',
  'learn.glossary.tabProwords': 'Standardwörter',
  'learn.glossary.tabAlphabet': 'Alphabet & Zahlen',
  'learn.glossary.hitCount': (count: number, query: string) =>
    `${count} ${count === 1 ? 'Eintrag' : 'Einträge'}${query ? ` für „${query}“` : ''}`,
  'learn.glossary.intro': (basics: number, brevity: number, prowords: number) =>
    `${basics} Grundbegriffe, ${brevity} Brevity-Codes, ${prowords} Standardwörter, Alphabet und Zahlen. Suche auf Englisch oder Deutsch – im Begriff und in der Erklärung. Längere Erklärungen stehen auf den <link>Themenseiten</link>.`,
  'learn.glossary.searchPlaceholder': 'z. B. bogey, Treibstoff, fox',
  'learn.glossary.searchLabel': 'Glossar durchsuchen',
  'learn.glossary.clearSearch': 'Suche leeren',
  'learn.glossary.filterLabel': 'Bereich',
  'learn.glossary.brevityGroupLabel': 'Brevity-Gruppe',
  'learn.glossary.nothingFound':
    'Nichts gefunden. Probier ein anderes Wort – oder den Filter „Alle“.',
  'learn.glossary.sourcesNote':
    'Brevity sinngemäß nach den Multi-Service Brevity Codes (ATP 1-02.1, Ausgabe April 2025), abgeglichen mit der USAF Test Pilot School „Flight Test Brevity“ und Wikipedia. Maßgeblich ist das Original. ⚠ heißt: Die Quellen weichen voneinander ab, oder der Begriff steht nicht in allen Brevity-Listen.',
  'learn.glossary.licenseNote':
    'Enthält bearbeitetes Material aus dem Wikipedia-Artikel <article>„Multiservice tactical brevity code“</article> (Wikipedia-Autorinnen und -Autoren, <license>CC BY-SA 4.0</license>), ins Deutsche übertragen und ergänzt. Die Erklärungen hier stehen ebenfalls unter CC BY-SA 4.0.',
  'learn.glossary.aliases': (aliases: string) => `auch: <term>${aliases}</term>`,
  'learn.glossary.kindBrevity': 'Brevity',
  'learn.glossary.kindProword': 'Standardwort',
  'learn.glossary.kindBasic': 'Grundbegriff',
  'learn.glossary.practiceChip': 'Praxis',
  'learn.glossary.uncertain': '⚠ nicht eindeutig belegt',
  'learn.glossary.uncertainTitle':
    'Die Quellen weichen voneinander ab, oder der Begriff steht nicht in allen Brevity-Listen',
  'learn.glossary.example': (example: string) => `„<example>${example}</example>“`,
  'learn.glossary.readMore': (title: string) => `Ausführlich lesen: ${title} →`,
  'learn.glossary.see': 'siehe',
  'learn.glossary.letters': 'Buchstaben (ICAO/NATO)',
  'learn.glossary.digits': 'Zahlen',

  // Themenseiten (Wissen)
  'learn.wissen.title': 'Wissen',
  'learn.wissen.intro':
    'Ausführliche Erklärungen zu Grundbegriffen des Flugfunks. Die Lektionen und das Glossar verlinken hierher, wenn ein Begriff mehr Platz braucht.',
  'learn.wissen.allTopics': 'Alle Themenseiten',
  'learn.wissen.notFound': 'Diese Themenseite gibt es nicht. <link>Alle Themenseiten</link>',
  'learn.wissen.practiceChip': 'Praxis',
  'learn.wissen.eyebrow': 'Wissen',
  'learn.wissen.inGlossary': 'Im Glossar',
  'learn.wissen.sources': 'Quellen',

  // Hangar
  'learn.hangar.title': 'Hangar-Wissen',
  'learn.hangar.intro': (seen: number, total: number) =>
    `Technik, Physik, Geschichte und Hintergründe rund um den Flugfunk. Karten, die du in Lektionen entdeckt hast, kannst du hier jederzeit nachlesen. (${seen} von ${total} entdeckt)`,
  'learn.hangar.eraFilterLabel': 'Nach Epoche filtern',
  'learn.hangar.eraAll': 'Alle',
  'learn.hangar.allCards': '← Alle Karten',
  'learn.hangar.undiscovered': 'Noch nicht entdeckt',
  'learn.hangar.undiscoveredTeaser': 'Diese Karte findest du in einer der Lektionen.',

  // Vorschau einzelner Szenarien und Übungen
  'learn.scenarioPage.notFound': (id: string) => `Szenario „${id}“ nicht gefunden`,
  'learn.scenarioPage.previewLabel': (rank?: string) => (rank ? `${rank} (Vorschau)` : 'Vorschau'),
  'learn.scenarioPage.eyebrow': (seed: string) => `Szenario · Mission #${seed}`,
  'learn.scenarioPage.eyebrowPreview': (seed: string) => `Checkride-Vorschau · Mission #${seed}`,
  'learn.scenarioPage.playAsTraining': '→ Als Training spielen',
  'learn.scenarioPage.playAsCheckride': '→ Als Checkride spielen (Vorschau, zählt nicht)',
  'learn.scenarioPage.ref': 'Szenario',
  'learn.scenarioPage.refPreview': 'Szenario (Checkride-Vorschau)',
  'learn.drillPreview.notFound': (id: string) => `Übung „${id}“ nicht gefunden`,
  'learn.drillPreview.available': 'Vorhandene Übungen:',
  'learn.drillPreview.eyebrow': (type: string) => `Vorschau · ${type}`,
  'learn.drillPreview.right': 'richtig',
  'learn.drillPreview.wrong': 'falsch',
  'learn.drillPreview.reroll': '⟳ Neu würfeln',

  // Demo-Modus (DemoPage)
  'learn.demo.eyebrow': (part: string, index?: number, total?: number) =>
    `Demo-Modus · ${part}${index !== undefined ? ` · ${index}/${total}` : ''} · <note>nichts wird gespeichert</note>`,
  'learn.demo.rerollTitle': 'Dasselbe Beispiel mit anderen Werten',
  'learn.demo.reroll': '⟳ Neu würfeln',
  'learn.demo.overview': 'Übersicht',
  'learn.demo.exit': 'Demo beenden',
  'learn.demo.pageOf': (page: number, total: number) => `Seite ${page} von ${total}`,
  'learn.demo.aboutLabel': 'Was ist das?',
  'learn.demo.skip': 'Überspringen →',
  'learn.demo.start': 'Los geht’s →',
  'learn.demo.next': 'Weiter →',
  'learn.demo.hint': 'Antworten oder überspringen – gezählt wird nichts',
  'learn.demo.missingHangar': (card: string) => `Hangar-Karte „${card}“ fehlt in den Inhalten.`,
  'learn.demo.missingPage': (heading: string, lessonId: string) =>
    `Seite „${heading}“ der Lektion ${lessonId} fehlt in den Inhalten.`,
  'learn.demo.missingTopic': (id: string) => `Themenseite „${id}“ fehlt in den Inhalten.`,
  'learn.demo.missingDrill': (id: string) => `Übung „${id}“ fehlt in den Inhalten.`,
  'learn.demo.missingScenario': (id: string) => `Szenario „${id}“ fehlt in den Inhalten.`,
  'learn.demo.material': 'Lernmaterial',
  'learn.demo.exercises': 'Übungen',
  'learn.demo.overviewNote':
    'Blättern mit „Weiter“ bzw. Enter oder →, zurück mit ←. Übungen lassen sich mit „Überspringen“ auslassen. Platz, Wetter, Rufzeichen und Frequenzen sind gewürfelt – „Neu würfeln“ zeigt dasselbe Beispiel mit anderen Werten.',
  'learn.demo.fromModule': (code: string, lesson: string) => `Aus Modul ${code} · ${lesson}`,
  'learn.demo.topicEyebrow': 'Wissen',
  /** Schlussseite: was es rund um die Lektionen gibt (Markdown-Liste). */
  'learn.demo.outro': [
    '- **Ausbildungsweg:** Module in der Reihenfolge einer Flugschule, darin die Lektionen. Jede Lektion endet mit ' +
      'einem Debriefing samt XP; Aufwärmen und Kurz-Check wiederholen unterwegs Übungen aus früheren Lektionen.',
    '- **Einstufung und Modulprüfung:** Wer die Grundlagen schon kennt, überspringt Module per Test – freiwillig, ' +
      'jedes Modul lässt sich auch direkt öffnen.',
    '- **Checkride:** ein Prüfungsszenario ohne Hilfen für den nächsten Dienstgrad.',
    '- **Funk-Drill des Tages:** fällige Wiederholungen nach dem Lernkarten-Prinzip, dazu eine Serie über die Tage.',
    '- **Zum Nacharbeiten:** falsch beantwortete Übungen, bis sie einmal sitzen.',
    '- **Hangar, Wissen und Glossar:** zum Stöbern und Nachschlagen.',
  ].join('\n'),
  'learn.demo.restart': '⟳ Demo von vorn (neu gewürfelt)',

  // Demo-Modus: Abschnitte und Beispiele (steps.ts); Erklärungen als Markdown, `:term[…]` öffnet das Glossar
  'learn.demoStep.partStart': 'Start',
  'learn.demoStep.partMaterial': 'Lernmaterial',
  'learn.demoStep.partExercise': 'Übung',
  'learn.demoStep.partEnd': 'Ende',
  'learn.demoStep.startTitle': 'Demo-Modus',
  'learn.demoStep.startAbout':
    'Ein Rundgang durch alle Arten von Lernmaterial und Übungen – je ein Beispiel aus dem Kurs. Übungen dürfen ' +
    'beantwortet werden und geben die gewohnte Rückmeldung, aber **nichts wird gespeichert**: kein Fortschritt, keine ' +
    'XP, keine Wiederholungen, nichts zum Nacharbeiten.',
  'learn.demoStep.lesetextTitle': 'Lesetext',
  'learn.demoStep.lesetextAbout':
    'Jede Lektion erklärt zuerst auf kurzen Leseseiten, worum es geht – mit Funksprüchen zum Anhören, Hinweiskästen ' +
    'und Begriffen zum Antippen. Das hier ist die erste Seite des Kurses.',
  'learn.demoStep.funkspruchTitle': 'Funkspruch-Anatomie',
  'learn.demoStep.funkspruchAbout':
    'Musterfunksprüche stehen farbig in ihre Teile zerlegt da: wer gerufen wird, wer ruft, was er will. Ein Teil zum ' +
    'Antippen erklärt sich selbst, ▶ spielt den Funkspruch mit Funkklang ab. So wird der Aufbau klar, bevor man selbst funkt.',
  'learn.demoStep.glossarTitle': 'Glossar-Begriffe',
  'learn.demoStep.glossarAbout':
    'Fachwörter im Text sind zum Antippen: Ein kleines Fenster zeigt die Bedeutung, mit Link ins Glossar und – wo es ' +
    'eine gibt – zur ausführlichen Themenseite.',
  /** Beispieltext mit Glossar-Begriffen (Markdown); die Begriffe in `:term[…]` müssen im Glossar stehen. */
  'learn.demoStep.glossarText':
    'Vor dem Anlassen hört man die :term[ATIS], am Rollhalt gilt :term[hold short], und in der Luft meldet der ' +
    ':term[AWACS] Gruppen als :term[BRAA] – Peilung, Entfernung, Höhe und Aspekt.',
  'learn.demoStep.hinweiseTitle': 'Hinweiskästen',
  'learn.demoStep.hinweiseAbout':
    'Kästen heben hervor, was man sich merken sollte, typische Fehler, Praxis aus Verbänden und Sim-Staffeln sowie ' +
    'Details für eine bestimmte Sim oder Epoche. Was nicht zum eigenen Flugprofil passt, bleibt eingeklappt. Hier die ' +
    'Merke-Seite einer Lektion.',
  'learn.demoStep.platzrundeTitle': 'Platzrunden-Schema',
  'learn.demoStep.platzrundeAbout':
    'Die Platzrunde als Schema – mit gewürfeltem Platz, Piste und Wind. Eine Stelle zum Antippen zeigt, was dort passiert ' +
    'und was man funkt.',
  'learn.demoStep.kartenTitle': 'Platz- und Anflugkarte',
  'learn.demoStep.kartenAbout':
    'Vereinfachte Karten wie in Briefing und Kneeboard: Frequenzen, Pisten, Anflughöhen. Die Beschriftung erklärt, wo ' +
    'was steht – in Übungen wird später darauf getippt.',
  'learn.demoStep.skizzeTitle': 'Lageskizze',
  'learn.demoStep.skizzeAbout':
    'Skizzen für Begriffe, die man sehen muss, um sie zu verstehen – hier das Bullseye, der gemeinsame Bezugspunkt für ' +
    'Positionsangaben im Luftkampf.',
  'learn.demoStep.musterTitle': 'Musterdokument',
  'learn.demoStep.musterAbout':
    'Missionsunterlagen zum Nachschlagen, etwa Comm Card, Frag oder SPINS. Frequenzen und Kanäle sucht man dort selbst ' +
    'heraus – wie vor einem Flug in der Sim.',
  'learn.demoStep.hangarTitle': 'Hangar-Karte',
  'learn.demoStep.hangarAbout':
    'Geschichte und Hintergründe rund um den Funk, als Abwechslung zwischen den Übungen einer Lektion. Gesehene Karten ' +
    'sammeln sich im Hangar.',
  'learn.demoStep.themaTitle': 'Themenseite',
  'learn.demoStep.themaAbout':
    'Ausführliche Erklärung eines Grundbegriffs zum Nachlesen – erreichbar aus Lektionen, aus dem Glossar und unter ' +
    '„Wissen“.',
  'learn.demoStep.auswahlTitle': 'Auswahl',
  'learn.demoStep.auswahlAbout':
    'Eine oder – wie hier – mehrere richtige Antworten ankreuzen. Die Antworten stehen bei jedem Durchlauf in anderer ' +
    'Reihenfolge.',
  'learn.demoStep.hoerprobeTitle': 'Hörprobe',
  'learn.demoStep.hoerprobeAbout':
    'Über der Frage steht ein Funkspruch zum Anhören, mit Funkklang und Störungen. Erst hören, dann antworten – den Text ' +
    'gibt es auf Wunsch dazu.',
  'learn.demoStep.zuordnenTitle': 'Zuordnen',
  'learn.demoStep.zuordnenAbout':
    'Paare bilden, etwa Standardwort und Bedeutung. Gut für Vokabeln des Funks.',
  'learn.demoStep.reihenfolgeTitle': 'Reihenfolge',
  'learn.demoStep.reihenfolgeAbout':
    'Schritte oder Funksprüche in die richtige Ordnung bringen – hier die Stellen am Platz bis zum Abflug.',
  'learn.demoStep.anatomieTitle': 'Funkspruch zerlegen',
  'learn.demoStep.anatomieAbout':
    'Im Funkspruch auf den gesuchten Teil tippen. Übt, beim Hören sofort zu erkennen, wer was von wem will.',
  'learn.demoStep.baukastenTitle': 'Baukasten',
  'learn.demoStep.baukastenAbout':
    'Den eigenen Funkspruch aus Bausteinen zusammensetzen – zwischen Bausteinen, die nicht hineingehören. Der Schritt ' +
    'vor dem freien Funken.',
  'learn.demoStep.lueckentextTitle': 'Lückentext',
  'learn.demoStep.lueckentextAbout':
    'Einzelne Teile eines Funkspruchs fehlen und werden eingetippt – der Rest steht als Gerüst da.',
  'learn.demoStep.freitextTitle': 'Freitext',
  'learn.demoStep.freitextAbout':
    'Eine kurze Antwort tippen oder sprechen, etwa eine Frequenz im Funkformat. Die Bewertung lässt gängige Schreibweisen gelten.',
  'learn.demoStep.gewuerfeltTitle': 'Gewürfelte Aufgabe',
  'learn.demoStep.gewuerfeltAbout':
    'Aufgaben aus einem Generator – Buchstabieralphabet, Zahlen, Laser-Codes, Koordinaten. Jedes Mal mit neuen Werten, ' +
    'zum Drillen.',
  'learn.demoStep.serieTitle': 'Serie',
  'learn.demoStep.serieAbout':
    'Dieselbe Übung mehrmals hintereinander, jede Runde neu gewürfelt. Geschafft ist sie mit drei richtigen Antworten ' +
    'in Folge, nach höchstens fünf Runden ist Schluss.',
  'learn.demoStep.funkenTitle': 'Selbst funken',
  'learn.demoStep.funkenAbout':
    'Den eigenen Funkspruch frei formulieren – getippt oder gesprochen, mit Sprechtaste und Spracherkennung. Bewertet ' +
    'wird Teil für Teil gegen die Musterlösung.',
  'learn.demoStep.schweigenTitle': 'Schweigen erkennen',
  'learn.demoStep.schweigenAbout':
    'Manchmal ist nichts zu sagen die richtige Antwort, etwa nach „push“. Die Übung prüft, ob man das erkennt, statt ' +
    'die Frequenz zu belegen.',
  'learn.demoStep.merkenTitle': 'Merken und zurücklesen',
  'learn.demoStep.merkenAbout':
    'Eine Anweisung hören, sich merken und zurücklesen. Acht Stufen: vom Mitlesen bis zum reinen Hören, mit wenigen ' +
    'oder vielen Angaben.',
  'learn.demoStep.formularTitle': 'Mitschreiben',
  'learn.demoStep.formularAbout':
    'Aus einer Durchsage, einer Karte oder einem Dokument mehrere Werte herausschreiben – hier Kennung, Piste und ' +
    'Luftdruck aus der ATIS.',
  'learn.demoStep.karteTippenTitle': 'Auf der Karte tippen',
  'learn.demoStep.karteTippenAbout':
    'Auf der Platz- oder Anflugkarte die gesuchte Stelle antippen, etwa die Frequenz für die Landefreigabe.',
  'learn.demoStep.platzrundeTippenTitle': 'Platzrunde tippen',
  'learn.demoStep.platzrundeTippenAbout':
    'Im Platzrunden-Schema ohne Beschriftung die gesuchte Stelle antippen. Danach erklärt ein Kärtchen die Stelle samt ' +
    'Funkspruch.',
  'learn.demoStep.platzrundeHoerenTitle': 'Hören und tippen',
  'learn.demoStep.platzrundeHoerenAbout':
    'Ein anderer Pilot sagt sich an – wo ist er? Aus Funksprüchen ein Bild vom Verkehr am Platz bekommen, auch ohne Tower.',
  'learn.demoStep.lagebildTitle': 'Lagebild',
  'learn.demoStep.lagebildAbout':
    'Positionsangaben auf der Bullseye-Karte setzen oder Peilung und Entfernung ablesen – so wie der AWACS sie meldet.',
  'learn.demoStep.ninelineTitle': '9-Line mitschreiben',
  'learn.demoStep.ninelineAbout':
    'Der Auftrag des JTAC für die Luftnahunterstützung kommt Übertragung für Übertragung. Man schreibt Zeile für Zeile ' +
    'mit; bewertet wird jede Zeile mit passenden Toleranzen.',
  'learn.demoStep.szenarioTitle': 'Szenario',
  'learn.demoStep.szenarioAbout':
    'Ein ganzer Flugabschnitt am Stück: Funkgerät einstellen, zuhören, selbst funken – mit Kneeboard, Platzskizze und ' +
    'Funk-Log. Hier ein Abflug vom Anlassen bis zum Wechsel zu Departure.',
  'learn.demoStep.endeTitle': 'Ende der Demo',
  'learn.demoStep.endeAbout':
    'Das waren alle Arten von Lernmaterial und Übungen. Rund um die Lektionen gibt es außerdem:',
} satisfies Area<'learn'>
