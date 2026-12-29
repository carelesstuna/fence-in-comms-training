import type { Area } from '../area'
import { joinList } from './format'

/** Übungen und ihre Bausteine (src/components). */
export const drills = {
  // Tastenhinweis neben „Weiter“
  'drills.keyHint.title': 'Weiter mit Enter oder →, zurück mit ←',

  // Hangar-Karte
  'drills.hangar.kicker': 'Hangar-Wissen',
  'drills.hangar.sources': 'Quellen',

  // „Mehr dazu“ unter der Erklärung eines Funkspruch-Teils
  'drills.moreLink.label': 'Mehr dazu:',
  'drills.moreLink.newTab': '(öffnet in neuem Tab)',

  // ⚠ im Text
  'drills.uncertain.label': 'nicht eindeutig belegt',
  'drills.uncertain.title':
    'Nicht eindeutig belegt: Die Quellen weichen voneinander ab, nennen keinen festen Wortlaut oder ließen sich nicht prüfen.',

  // Lernziele einer Lektion
  'drills.goals.heading': 'Lernziele',
  'drills.goals.introHeading': 'Lernziele dieser Lektion',
  'drills.goals.reached': 'erreicht',
  'drills.goals.practice': 'noch üben',
  'drills.goals.open': 'diesmal nicht dabei',
  'drills.goals.practiceNote':
    '„Noch üben“ heißt: Die Übungen zu diesem Ziel saßen noch nicht sicher – unten steht, welche.',

  // Referenz für Feedback
  'drills.refTag.title': 'Referenz für Feedback – Klick kopiert sie',
  'drills.refTag.copyLabel': (ref: string) => `${ref} – kopieren`,
  'drills.refTag.copied': '✓ kopiert',
  'drills.refTag.selected': '– markiert, Strg+C kopiert',

  // Kopf, Fuß und Ergebnisring von Lektionen und Einstufung
  'drills.stepper.progress': (step: number, total: number) => `Schritt ${step} von ${total}`,
  'drills.stepper.finish': 'Abschließen',
  'drills.scoreRing.label': (percent: number, unit?: string) =>
    `${percent} Prozent${unit ? ` ${unit}` : ''}`,

  // Rahmenleiste, Lage und Auftrag
  'drills.frame.callsign': 'Rufzeichen',
  'drills.frame.place': 'Ort',
  'drills.frame.radio': 'Funk',
  'drills.frame.situation': 'Lage',
  'drills.frame.task': 'Auftrag',

  // Bullseye-Karte
  'drills.scope.label': 'Bullseye-Karte',
  'drills.scope.legendBullseye': 'Bullseye',
  'drills.scope.legendOwn': 'Du (Nase = Kurs)',
  'drills.scope.legendGroup': 'Gruppe, Strich = Kurs, Zahl = Höhe in Tausend Fuß',
  'drills.scope.legendNorth': 'Oben = missweisend Nord (360), wie im Funk',

  // Abzeichen
  'drills.achievements.toastTitle': 'Abzeichen erreicht',
  'drills.achievements.more': (count: number) => `… und ${count} weitere.`,
  'drills.achievements.showAll': 'Alle ansehen',
  'drills.achievements.dismiss': 'Meldung schließen',
  'drills.achievements.heading': 'Abzeichen',
  'drills.achievements.secretTitle': 'Geheimes Abzeichen',
  'drills.achievements.secretText': 'Wird verraten, sobald du es hast.',
  'drills.achievements.earnedAt': (date: string) => `erreicht am ${date}`,

  // Glossar im Text
  'drills.glossary.readMore': 'Ausführlich lesen →',
  'drills.glossary.open': 'Im Glossar ansehen →',

  // Funkspruch-Anatomie
  'drills.anatomy.verdictRight': 'richtig',
  'drills.anatomy.verdictWrong': 'falsch oder fehlt',
  'drills.anatomy.verdictWarn': 'gilt, aber nicht nach Vorschrift',
  'drills.anatomy.verdictDim': 'optional, weggelassen',
  'drills.anatomy.radioUhf': 'gesendet auf UHF (AM)',
  'drills.anatomy.radioVhf': 'gesendet auf VHF-AM',
  'drills.anatomy.radioFm': 'gesendet auf VHF-FM („fox mike“)',
  'drills.anatomy.radioIntercom': 'Bordsprechanlage (Intercom)',
  'drills.anatomy.you': 'Du',
  'drills.anatomy.tapHint': 'Tippe auf einen farbigen Teil, um zu sehen, was er aussagt.',
  'drills.anatomy.onFrequency': 'Auf der Frequenz',
  'drills.anatomy.missing': (id: string) => `Funkspruch „${id}“ fehlt.`,
  'drills.anatomy.rerollTitle': 'Andere Flugplätze, Frequenzen und Werte würfeln',
  'drills.anatomy.reroll': '⟳ Neu würfeln',

  // Rückmeldung nach einer Übung
  'drills.feedback.correct': '✓ Richtig',
  'drills.feedback.notQuite': '✗ Nicht ganz',

  // Gemeinsame Teile der Übungsansichten (src/components/Drills.tsx)
  'drills.action.send': 'Funken',
  'drills.action.reset': 'Zurücksetzen',
  'drills.log.quiet': 'Frei – niemand spricht.',
  'drills.hear.noAudio': (text: string) => `Ohne Ton: ${text}`,
  'drills.hear.quotedCalls': 'Zum Anhören:',

  // Verziehene Tippfehler bei Buchstabierwörtern; <word> ist das gemeinte Wort
  'drills.spelling.spokenLabel': 'Erkannt als:',
  'drills.spelling.typedLabel': 'Schreibung:',
  'drills.spelling.spokenItem': (got: string, want: string) =>
    `„${got}“ – gemeint <word>${want}</word>`,
  'drills.spelling.typedItem': (got: string, want: string) => `<word>${want}</word> statt „${got}“`,

  // Auswahl
  'drills.choice.kind': 'Auswahl',
  'drills.choice.kindMulti': 'Mehrfachauswahl',
  'drills.choice.multiHint': 'Alles Zutreffende ankreuzen, dann prüfen.',
  'drills.choice.keys': (keys: string) => `Tasten ${keys}`,
  'drills.choice.keysTitle': 'Antwort mit den Zifferntasten wählen',
  'drills.choice.keysTitleMulti': 'Antworten mit den Zifferntasten an- und abwählen',
  'drills.choice.right': '✓ richtig',
  'drills.choice.wrong': '✗ falsch',

  // Zuordnen (Karten tauschen); swapped, picked, putBack und dragCancelled sind Ansagen für Screenreader
  'drills.match.kind': 'Zuordnen',
  'drills.match.intro':
    'Neben jeder Zeile liegt rechts eine Karte. Ziehe eine Karte auf eine andere, dann tauschen beide die Plätze – oder klicke zwei Karten nacheinander an.',
  'drills.match.keyboard':
    'Tastatur: Enter oder Leertaste nimmt eine Karte auf, ↑ ↓ wählt das Ziel, Enter tauscht, Esc legt zurück.',
  'drills.match.swapped': (rowA: number, cardA: string, rowB: number, cardB: string) =>
    `Getauscht. Zeile ${rowA}: „${cardA}“, Zeile ${rowB}: „${cardB}“.`,
  'drills.match.picked': (card: string) =>
    `„${card}“ aufgenommen. Pfeil hoch oder runter wählt das Ziel, Enter tauscht, Escape legt zurück.`,
  'drills.match.putBack': 'Zurückgelegt.',
  'drills.match.dragCancelled': 'Ziehen abgebrochen.',
  /** `correct` fehlt, solange nicht geprüft ist. */
  'drills.match.cardLabel': (card: string, beside: string, correct?: boolean) =>
    `„${card}“ neben „${beside}“${correct === undefined ? '' : correct ? ' – richtig' : ' – falsch'}`,
  'drills.match.badgePicked': 'aufgenommen',
  'drills.match.badgeTarget': '⇄ tauschen',
  'drills.match.correctLabel': 'richtig:',
  'drills.match.result': (right: number, total: number) =>
    `${right} von ${total} richtig. In den roten Zeilen steht, welche Karte dorthin gehört.`,

  // Funkspruch-Baukasten
  'drills.build.kind': 'Funkspruch-Baukasten',
  'drills.build.you': 'Du ▸',
  'drills.build.empty': 'Tippe unten die Bausteine in der richtigen Reihenfolge an …',
  'drills.build.tileMoved': 'steht woanders als in der Musterlösung',
  'drills.build.tileExtra': 'gehört nicht in diesen Funkspruch',
  'drills.build.tileDuplicate': 'doppelt',
  'drills.build.missingTitle': 'fehlt',
  'drills.build.missingLabel': 'fehlt:',
  'drills.build.legendExtra': '✗ gehört nicht hinein',
  'drills.build.legendMoved': '⇄ steht woanders',
  'drills.build.legendMissing': 'gestrichelt: fehlt',
  'drills.build.solutionWrong': 'Richtig wäre:',
  'drills.build.solutionReordered': 'Auch richtig – üblicher ist diese Reihenfolge:',
  'drills.build.solutionCorrect': 'So sieht dein Funkspruch aufgeschlüsselt aus:',

  // Funkspruch-Anatomie
  'drills.anatomy.kind': 'Funkspruch-Anatomie',
  /** Rollen-Label aus `content/glossary/roles.yaml` mit bestimmtem Artikel („das Rufzeichen“, „der Adressat“). */
  'drills.anatomy.roleWithArticle': (role: string, label: string) => {
    const article: Record<string, string> = {
      addressee: 'der',
      callsign: 'das',
      position: 'die',
      intent: 'die',
      info: 'die',
      request: 'die',
      instruction: 'die',
      value: 'der',
      proword: 'das',
      brevity: 'der',
    }
    return Object.hasOwn(article, role) ? `${article[role]} ${label}` : label
  },
  /** `picked` und `target` kommen aus `drills.anatomy.roleWithArticle`. */
  'drills.anatomy.wrongPick': (text: string, picked: string, target: string) =>
    `Du hast „${text}“ gewählt – das ist ${picked}, gesucht war ${target}.`,

  // Freitext
  'drills.input.kind': 'Freitext',
  'drills.input.answerLabel': 'Deine Antwort',
  'drills.input.placeholderSpeak': '… oder tippen',
  'drills.input.placeholderType': 'Funkspruch eintippen …',
  'drills.input.hint': (hint: string) => `Hinweis: ${hint}`,
  'drills.input.showHint': 'Hinweis anzeigen',
  'drills.input.digitsOnly': 'Der Wert stimmt – getippt zählt aber nur die Funk-Form in Worten.',
  'drills.input.recognized': 'Erkannt:',
  'drills.input.you': 'Du:',
  'drills.input.expected': 'Erwartet:',

  // Lückentext; <answer> ist die Lösung
  'drills.cloze.kind': 'Lückentext',
  'drills.cloze.hint': 'Jede Lücke ist ein ganzer Teil des Funkspruchs, oft mehrere Wörter.',
  'drills.cloze.blankLabel': (n: number) => `Lücke ${n}`,
  'drills.cloze.digitsOnly':
    'Der Wert stimmt – getippt zählen Zahlen aber nur in Worten, so wie du sie sprichst.',
  'drills.cloze.solution': (answer: string) => `Richtig: <answer>${answer}</answer>`,

  // Reihenfolge
  'drills.sequence.kind': 'Reihenfolge',
  'drills.sequence.playOrder': 'Deine Reihenfolge anhören',
  'drills.sequence.empty': 'Tippe die Einträge unten in der richtigen Reihenfolge an …',

  // Mitschreiben
  'drills.form.kind': 'Mitschreiben',
  'drills.form.fieldCorrect': (answer: string) => `Richtig: ${answer}`,
  'drills.form.submitBlind': 'Eintragen',
  'drills.form.noted': 'Eingetragen. Die Auswertung kommt im Debriefing.',

  // Funkspruch-Übung
  'drills.call.kind': 'Funkspruch',
  'drills.call.kindSilence': 'Funkdisziplin',

  // Lagebild (Bullseye und BRAA)
  'drills.plot.kind': 'Lagebild',
  'drills.plot.youMarker': 'du',
  'drills.plot.placeHint':
    'Tippe auf die Karte, wo die Gruppe steht – oder trag Peilung und Entfernung ein. Peilung VOM Bullseye, Entfernung in NM.',
  'drills.plot.bearingFromBullseye': 'Peilung vom Bullseye (°)',
  'drills.plot.rangeFromBullseye': 'Entfernung vom Bullseye (NM)',
  'drills.plot.bearingPlaceholder': 'z. B. 045',
  'drills.plot.rangePlaceholder': 'z. B. 40',
  'drills.plot.readHintBraa': 'Peilung und Entfernung VON DIR (blaues Dreieck) zur roten Gruppe.',
  'drills.plot.readHintBullseye': 'Peilung und Entfernung VOM Bullseye zur roten Gruppe.',
  'drills.plot.bearing': 'Peilung (°)',
  'drills.plot.range': 'Entfernung (NM)',
  'drills.plot.placeResult': (you: string, truth: string, miss: number, allowed: number) =>
    `Du hast bullseye ${you} gesetzt, richtig ist ${truth} – Abweichung ${miss} NM (erlaubt ${allowed} NM).`,
  'drills.plot.readResult': (
    you: string,
    truth: string,
    bearingTolerance: number,
    rangeTolerance: number,
  ) => `Du: ${you}, richtig: ${truth} (Toleranz ±${bearingTolerance}° / ±${rangeTolerance} NM).`,
  'drills.plot.reversedTip':
    'Tipp: Du hast die Gegenrichtung genommen – die Peilung zeigt immer VOM Bezugspunkt ZUR Gruppe.',

  // Elemente einer Platz- oder Anflugkarte
  'drills.chart.atis': 'ATIS-Frequenz',
  'drills.chart.clearance': 'Clearance Delivery',
  'drills.chart.ground': 'Ground-Frequenz',
  'drills.chart.tower': 'Tower-Frequenz',
  'drills.chart.approach': 'Approach-Frequenz',
  'drills.chart.departure': 'Departure-Frequenz',
  'drills.chart.elevation': 'Platzhöhe',
  'drills.chart.tacan': 'TACAN',
  'drills.chart.navaid': 'Navigationshilfe',
  'drills.chart.course': 'Endanflugkurs',
  'drills.chart.faf': 'Final Approach Fix (FAF)',
  'drills.chart.da': 'Entscheidungs- bzw. Mindesthöhe',
  'drills.chart.msa': 'Mindestsicherheitshöhe (MSA)',
  'drills.chart.missed': 'Fehlanflugverfahren',
  'drills.chart.minima': 'Minima-Zeile',
  'drills.chart.iaf': 'Initial Approach Fix (IAF)',
  'drills.chart.runway': (runway: string) => `Runway ${runway}`,

  // Platzrunde antippen
  'drills.pattern.kind': 'Platzrunde',
  'drills.pattern.kindMulti': 'Platzrunde · Mehrfachauswahl',
  'drills.pattern.hint': 'Tippe auf die passende Stelle im Schema.',
  'drills.pattern.hintMulti': 'Tippe alle zutreffenden Stellen im Schema an, dann prüfen.',
  'drills.pattern.wrongPicked': (names: string[]) =>
    `Du hast ${names.map((n) => `„${n}“`).join(', ')} gewählt.`,
  'drills.pattern.solution': (names: string[]) => `Richtig: ${joinList(names)} (grün markiert).`,

  // Karte antippen
  'drills.chartTap.kind': 'Karte',
  'drills.chartTap.hint': 'Tippe auf das passende Element der Karte.',
  'drills.chartTap.wrong': (picked: string, targets: string[]) =>
    `Du hast „${picked}“ gewählt. Richtig: ${joinList(targets, 'oder')} (grün markiert).`,

  // Merk-Übung zum Readback
  'drills.memory.kind': 'Merken und zurücklesen',
  'drills.memory.levelGroup': 'Stufe',
  'drills.memory.levelStayFew': 'Text bleibt, wenig Angaben',
  'drills.memory.levelStayMany': 'Text bleibt, viele Angaben',
  'drills.memory.levelSlowFew': 'Text verschwindet langsam, wenig Angaben',
  'drills.memory.levelSlowMany': 'Text verschwindet langsam, viele Angaben',
  'drills.memory.levelFastFew': 'Text verschwindet schnell, wenig Angaben',
  'drills.memory.levelFastMany': 'Text verschwindet schnell, viele Angaben',
  'drills.memory.levelListenFew': 'Nur hören, wenig Angaben',
  'drills.memory.levelListenMany': 'Nur hören, viele Angaben',
  'drills.memory.levelLine': (level: number, label: string) => `Stufe ${level}: ${label}`,
  'drills.memory.noSound': '– ohne Ton: Text verschwindet schnell',
  'drills.memory.introListen': 'Du hörst nur – Text gibt es auf dieser Stufe nicht.',
  'drills.memory.introStay':
    'Der Text erscheint Teil für Teil und bleibt stehen, bis du zurückliest.',
  'drills.memory.introFade': (seconds: number) =>
    `Der Text erscheint Teil für Teil und ist nach ${String(seconds).replace('.', ',')} Sekunden wieder weg.`,
  'drills.memory.writeDown': 'Schreib mit, was du brauchst.',
  'drills.memory.yourTurn': 'Jetzt du: Lies zurück, was du gehört hast.',
  'drills.memory.kneeboard': 'Kneeboard – deine Notizen',
  'drills.memory.notScored': 'wird nicht bewertet',
  'drills.memory.notesPlaceholder': 'z. B. RWY 27 · A, B · HS 27',
  'drills.memory.play': '▶ Funkspruch abspielen',
  'drills.memory.show': '▶ Funkspruch zeigen',
  'drills.memory.readBack': 'Zurücklesen – Text ausblenden',
  'drills.memory.nextLevel': (level: number, label: string) => `Nächste Stufe (${level}: ${label})`,
  'drills.memory.again': 'Noch einmal, neu gewürfelt',

  // 9-Line- und 5-Line-Decoder
  'drills.nineLine.lineRunning': 'läuft …',
  'drills.nineLine.linePlay': 'abspielen',
  'drills.nineLine.lineReveal': 'antippen zum Aufdecken',
  'drills.nineLine.lineLater': 'kommt danach',
  'drills.nineLine.tempoSlow': 'Tempo: langsam',
  'drills.nineLine.tempoNormal': 'Tempo: normal',
  'drills.nineLine.continueRunning': '… läuft',
  'drills.nineLine.continuePlay': '▶ Weiter hören',
  'drills.nineLine.continueReveal': 'Weiter hören ▸',
  'drills.nineLine.shouldBe': 'richtig',
  'drills.nineLine.formTitle': 'Kneeboard · Mitschrift',
  /** `<value>`: der richtige Wert (englisch, Schreibmaschinenschrift). */
  'drills.nineLine.fieldCorrect': (expected: string) => `Richtig: <value>${expected}</value>`,
  'drills.nineLine.finishCopy': 'Mitschrift abschließen',
  'drills.nineLine.waitForBrief': 'Erst den ganzen Brief hören.',
  'drills.nineLine.noted': 'Notiert. Die Auswertung kommt im Debriefing.',
  'drills.nineLine.allCorrect': '✓ Alle Zeilen richtig mitgeschrieben.',
  'drills.nineLine.linesCorrect': (count: number, total: number) =>
    `${count} von ${total} Zeilen richtig.`,
  'drills.nineLine.decoder': (format: string) => `${format}-Decoder`,
  /** `<callsign>`: das eigene Rufzeichen. */
  'drills.nineLine.intro': (callsign: string) =>
    `Du bist <callsign>${callsign}</callsign>. Schreib mit, während der Brief kommt – wie auf dem Kneeboard: Ziffern, Abkürzungen (S, NW, WP) und Kommas sind erlaubt.`,
  'drills.nineLine.readbackHeading': 'Readback',
  'drills.nineLine.readbackHint':
    'Lies jetzt zurück, was Pflicht ist. Lies aus dem Brief zurück, nicht aus deiner Mitschrift – wenn du dich verschrieben hast, merkt es sonst niemand.',
  'drills.nineLine.extraReadback': (extras: readonly string[]) =>
    `Zusätzlich zurückgelesen: ${extras.map((e) => `„${e}“`).join(', ')} – kein Fehler, aber auf einem vollen Netz kostet jedes Wort Zeit.`,
  'drills.nineLine.copyResult': (count: number, total: number) =>
    `Mitschrift: ${count} von ${total} Zeilen richtig.`,
  'drills.nineLine.readbackIncomplete':
    'Der Readback war nicht vollständig – Pflicht sind Line 4, Line 6 und jede Restriktion.',

  // Lageskizze des Einsatzraums (CAS)
  'drills.cas.sketchLabel': 'Lageskizze des Einsatzraums',
  'drills.cas.target': 'Ziel',
  'drills.cas.friendly': (meters: number) => `Freunde/JTAC · ${meters} m`,
  /** `from`/`to`: Final Attack Heading dreistellig, `magVar`: Missweisung in Grad (negativ = West). */
  'drills.cas.caption': (from: string, to: string, laser: boolean, magVar: number) =>
    `Schematisch, nicht maßstäblich. Grün: Anflugsektor (Final Attack Heading ${from}–${to})${laser ? ', rot gestrichelt: Laser-Target-Line' : ''}. Missweisung ${Math.abs(magVar)}° ${magVar < 0 ? 'W' : 'E'}.`,

  // Kästen in Leseseiten
  'drills.notes.collapsed': (label: string) =>
    `${label} – nicht in deinem Profil, zum Anzeigen klicken`,
  'drills.notes.simTitle': (sim: string) => `In ${sim}`,
  'drills.notes.layerCommunity': 'Praxis: Verbands-SOP und Sim-Staffeln',
  'drills.notes.layerSim': 'Sim-Detail',
  'drills.notes.layerOfficial': 'Offizielles Verfahren',
  'drills.notes.tip': 'Tipp',
  'drills.notes.warn': 'Typischer Fehler',
  'drills.notes.example': 'Merke',
  'drills.notes.note': 'Hinweis',

  // Epochen (src/ui/labels.ts)
  'drills.era.ww2': '2. Weltkrieg',
  'drills.era.coldWar': 'Kalter Krieg (inkl. Korea)',
  'drills.era.modern': 'Moderne',
  'drills.era.ww2Short': '2. Weltkrieg',
  'drills.era.coldWarShort': 'Kalter Krieg',
  'drills.era.modernShort': 'Moderne',
  'drills.era.ww2Note': 'Im Warbird (2. Weltkrieg)',
  'drills.era.coldWarNote': 'Im Kalten Krieg',
  'drills.era.modernNote': 'In modernen Mustern',

  // Kategorien der Hangar-Karten (src/ui/labels.ts)
  'drills.hangar.categoryTech': 'Technik',
  'drills.hangar.categoryPhysics': 'Physik',
  'drills.hangar.categoryHistory': 'Geschichte',
  'drills.hangar.categoryBackground': 'Hintergrund',
  'drills.hangar.categoryPractice': 'Praxis',

  // Modulstand im Lernweg (src/ui/labels.ts)
  'drills.path.openedByUpdate': 'aus deinem bisherigen Stand geöffnet',
  'drills.path.openedByUpdateTitle':
    'Der Lehrplan ist neu geordnet. Dieses Modul enthält Lektionen, die du vorher schon spielen konntest – darum bleibt es offen. Erledigt ist es damit nicht.',
  'drills.path.buildingDone': 'alle bisherigen Lektionen gespielt',
  'drills.path.buildingTitle':
    'Zu diesem Modul kommen noch Lektionen dazu. Sind sie da, ist es wieder offen, bis du auch sie gespielt hast.',

  // Rechtlicher Hinweis (Lizenzseite und Einrichtung)
  'drills.legal.notice':
    'Fence In Comms Training ist ein unabhängiges, nicht kommerzielles Hobbyprojekt und nur für das Training in Flugsimulationen gedacht – ' +
    'keine offizielle Quelle und nicht für die reale Luftfahrt. Genannte Spiele, Programme und Flugzeugmuster gehören ihren Inhabern; ' +
    'sie werden nur zur Beschreibung genannt, eine Verbindung zu ihnen besteht nicht. Die Stimmen der Gegenstellen sind computergeneriert. ' +
    'Alle Angaben ohne Gewähr – in der Sim gelten Missionsbriefing und Handbuch.',
  'drills.legal.short':
    'Unabhängiges Hobbyprojekt, nur für die Simulation – keine offizielle Quelle, nicht für die reale Luftfahrt.',

  // Technische Details der Fehlerseite
  'drills.errorDetails.error': (name: string, message: string) => `Fehler: ${name}: ${message}`,
  'drills.errorDetails.version': (version: string) => `Version: ${version}`,
  'drills.errorDetails.route': (route: string) => `Route: ${route}`,
  'drills.errorDetails.seed': (seed: string) => `Seed (letzter Durchlauf): ${seed}`,
  'drills.errorDetails.time': (at: string) => `Zeit: ${at}`,
  'drills.errorDetails.browser': (userAgent: string) => `Browser: ${userAgent}`,
  'drills.errorDetails.components': (stack: string) => `Komponenten:${stack}`,
} satisfies Area<'drills'>
