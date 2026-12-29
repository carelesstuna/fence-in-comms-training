import type { Area } from '../area'

/** „3 Lektionen, 120 XP“ – Kurzfassung eines Stands. */
const progressSummary = (lessons: number, xp: number) =>
  `${lessons} ${lessons === 1 ? 'Lektion' : 'Lektionen'}, ${xp} XP`

/** „ (0.9.0)“ hinter „neueren Version der App“, leer ohne Angabe. */
const appVersionSuffix = (appVersion: string | undefined) => (appVersion ? ` (${appVersion})` : '')

/** Sekunden mit einer Nachkommastelle, aus Millisekunden. */
const seconds = (ms: number) => (ms / 1000).toFixed(1)

/** Einstellungen, Profil, Fortschritt, Einrichtung beim ersten Start, Lizenzen, Entwicklerseiten. */
export const settings = {
  // Einstellungsseite und ihre Reiter
  'settings.page.title': 'Einstellungen',
  'settings.page.tabsLabel': 'Bereiche der Einstellungen',
  'settings.page.licensesLink': 'Lizenzen und rechtliche Hinweise',
  'settings.page.version': (version: string) => `Fence In Comms Training, Version ${version}`,
  'settings.tab.flightProfile': 'Flugprofil',
  'settings.tab.listen': 'Hören',
  'settings.tab.speak': 'Sprechen',
  'settings.tab.display': 'Anzeige',
  'settings.flightProfile.simsHeading': 'Sims und Flugzeuge',
  'settings.flightProfile.callsignHeading': 'Rufzeichen',
  'settings.flightProfile.phraseologyHeading': 'Phraseologie der Lotsen',
  'settings.demo.heading': 'Demo-Modus',
  'settings.demo.text':
    'Alle Arten von Lernmaterial und Übungen mit je einem Beispiel zum Durchklicken – etwa um die App vorzuführen. Übungen lassen sich beantworten, aber nichts wird gespeichert: kein Fortschritt, keine XP, keine Wiederholungen.',
  'settings.demo.start': 'Demo-Modus starten',

  // Sims und Flugzeuge
  'settings.sims.heading': 'Welche Sims nutzt du?',
  'settings.sims.note':
    'Hinweise zu deinen Sims werden in den Lektionen aufgeklappt, alle anderen bleiben einklappbar sichtbar.',
  /** `name`: Anzeigename von SRS. */
  'settings.sims.srsNote': (name: string) =>
    `<b>${name}</b> ist kein Flugsimulator, sondern ein Funkprogramm, mit dem auf vielen DCS-Multiplayer-Servern gefunkt wird. Nicht sicher? Lass es an.`,
  'settings.aircraft.heading': 'Welche Flugzeuge fliegst du?',
  /** `hidden`: so viele Muster sind ausgeblendet; ohne Angabe ist „alle zeigen“ schon an. */
  'settings.aircraft.showOthers': (hidden?: number) =>
    `Auch Muster anderer Sims zeigen${hidden !== undefined ? ` (${hidden} weitere)` : ''}`,
  'settings.aircraft.note':
    'Kästen zu deinen Flugzeugen und ihrer Epoche werden in den Lektionen aufgeklappt. Ohne Auswahl sind alle offen.',

  // Rufzeichen
  'settings.callsign.randomTitle': 'Bei jeder Übung neu würfeln',
  'settings.callsign.randomBadge': 'empfohlen',
  'settings.callsign.randomText':
    'Du bist mal Uzi 3-1, mal Hawg 7-1 – so gewöhnst du dich an wechselnde Rufzeichen wie im Multiplayer. „3-1“ heißt: Flight 3, Position 1 (der Lead); mehr dazu in Modul 4.',
  'settings.callsign.fixedTitle': 'Festes Rufzeichen',
  'settings.callsign.fixedText': 'Zum Beispiel ein festes Rufzeichen aus dem Missionsbriefing.',
  'settings.callsign.roll': 'würfeln',

  // Phraseologie der Lotsen
  'settings.phraseology.usTitle': 'Immer US-Form (FAA)',
  'settings.phraseology.usBadge': 'Standard',
  'settings.phraseology.usText':
    '„altimeter“ in inHg, „descend and maintain …“, Sicht in Meilen – so funkt man in den meisten Sim-Staffeln, auch auf Karten außerhalb der USA.',
  'settings.phraseology.mapTitle': 'Kartenabhängig',
  'settings.phraseology.mapBadge': 'realistischer',
  'settings.phraseology.mapText':
    'An Plätzen in Georgien und am Golf nach ICAO: „QNH“ in hPa, „descend to …“, Sicht in km. In Nevada, auf Guam und in Korea die US-Form.',
  'settings.phraseology.note':
    'Liest du die jeweils andere Form zurück, zählt das als richtig, aber nicht voll. Mindesthöhen richten sich immer nach dem Platz. Gilt ab der nächsten Lektion oder Übung.',

  // Anzeige und Lektionen
  'settings.display.heading': 'Anzeige',
  'settings.display.lessonsHeading': 'Lektionen',
  'settings.fontScale.legend': 'Schriftgröße',
  'settings.fontScale.note':
    'Vergrößert Schrift, Abstände und Kästen der ganzen App. Zusätzlich zoomt Strg und Plus bzw. Minus (oder Strg und Mausrad) alles einschließlich Karten und Skizzen; Strg+0 setzt den Zoom zurück.',
  'settings.motion.title': 'Animationen ausschalten',
  'settings.motion.text':
    'Pulsierende Punkte in Karten, blinkende Lichter in Skizzen und Übergänge bleiben ruhig. Ist im System „Animationen anzeigen“ ausgeschaltet, gilt das ohnehin.',
  'settings.compact.title': 'Kompaktmodus für Lektionen',
  /** Danach folgt ein Satz, ab wann es gilt (`settings.compact.noteDefault` oder ein eigener). */
  'settings.compact.text':
    'Leseseiten werden eingeklappt und hängen an der nächsten Übung – zum Aufklappen, wenn du etwas nachlesen willst. Übungen und Szenarien bleiben vollständig.',
  'settings.compact.noteDefault': 'Gilt ab dem nächsten Lektionsstart.',
  'settings.practicePages.title': 'Aufwärmen und Kurz-Check',
  'settings.practicePages.text':
    'Vor einer Lektion ein paar Übungen aus früheren Lektionen (zuerst, was zuletzt nicht saß), vor „Merke“ ein Kurz-Check mit neu gewürfelten Übungen dieser Lektion. Beides zählt nicht für die Wertung, aber für deine Wiederholungen. Ausgeschaltet geht es direkt mit der Lektion los. Gilt ab dem nächsten Lektionsstart.',

  // Hören
  'settings.audio.heading': 'Hören',
  'settings.audio.intro':
    'Tower, AWACS, JTAC, Wingman und Crew Chief sprechen ihre Funksprüche – mit Funkklang (UHF/VHF-AM, FM beim JTAC, trocken über Intercom) und je eigener Stimme. Ohne Ton bleibt alles als Text lösbar.',
  'settings.audio.enable': 'Gegenstellen hörbar machen',
  'settings.audio.ttsLabel': 'Sprachausgabe: ',
  'settings.audio.checking': 'wird geprüft …',
  'settings.audio.loaded': (voices: number) =>
    `<ok>✓ geladen</ok> – Kokoro-82M mit ${voices} Stimmen (US und GB)`,
  'settings.audio.engineStarting': (percent: number) => `· startet … ${percent} %`,
  'settings.audio.engineReady': '· bereit, rechnet auf der CPU',
  /** `rtf`: Sekunden Rechenzeit je Sekunde Sprache. */
  'settings.audio.rtf': (rtf: number) =>
    `· ${rtf.toFixed(2).replace('.', ',')} s Rechenzeit pro Sekunde Sprache`,
  'settings.audio.notLoaded': 'noch nicht geladen',
  'settings.audio.removeFromBrowser': (mb: number) => `Aus dem Browser entfernen (${mb} MB)`,
  'settings.audio.openModelDir': 'Modell-Ordner öffnen',
  'settings.audio.volume': 'Lautstärke',
  'settings.audio.volumeValue': (percent: number) => `${percent} %`,
  'settings.audio.tempo': 'Tempo',
  'settings.audio.tempoSlower': 'langsamer',
  'settings.audio.tempoNormal': 'normal',
  'settings.audio.tempoFaster': 'schneller',
  /** „schneller (1,15)“ */
  'settings.audio.tempoValue': (word: string, tempo: number) =>
    `${word} (${tempo.toFixed(2).replace('.', ',')})`,
  'settings.audio.reception': 'Empfang',
  'settings.audio.noiseRealistic': 'realistisch (vier oder fünf auf fünf, mal mit Störungen)',
  'settings.audio.noiseClear': 'immer klar (fünf auf fünf)',
  'settings.audio.radioCheckNote':
    'Übungen zum Radio Check klingen immer so schlecht, wie die Aufgabe sagt.',
  'settings.audio.autoplay': 'Funksprüche im Szenario sofort abspielen, wenn sie kommen',
  'settings.audio.samplesIntro':
    'Hörproben – AM, FM, Intercom, zwei Sender gleichzeitig („blocked“), dein eigener Funkspruch:',
  /** Sprecher der Hörprobe, in der zwei Sender sich überlagern. */
  'settings.audio.sampleBlockedSpeaker': 'zwei Stationen gleichzeitig',

  // Schwierigkeit der Funkübungen
  'settings.difficulty.legend': 'Schwierigkeit der Funkübungen',
  'settings.difficulty.intro':
    'Wie sehr du dich aufs Hören verlassen musst. Gilt in Übungen und Szenarien, in denen Funksprüche abspielbar sind, und nur mit geladener Sprachausgabe – ohne Ton steht der Text immer da. Deine eigenen Funksprüche, Leseseiten und Musterlösungen bleiben immer lesbar.',
  'settings.difficulty.examples': 'Beispiele',
  /** `call`: die englische Startfreigabe. */
  'settings.difficulty.exampleSituation': (call: string) =>
    `Du stehst in Kutaisi am Rollhalt, Tower funkt: <call>„${call}“</call>. Deine Aufgabe: zurücklesen.`,
  'settings.difficulty.easyExample':
    '<b>Einfach:</b> Die Freigabe steht im Funkkasten, sobald die Übung offen ist. Du liest mit, während du sie mit ▶ hörst – gut zum Einstieg und um neue Wendungen kennenzulernen.',
  'settings.difficulty.mediumExample': (afterglowSeconds: number) =>
    `<b>Mittel:</b> Im Kasten steht nur ▯▯▯ und „▶ Anhören“. Beim Abspielen erscheint die Freigabe Wort für Wort, im Takt der Stimme; ${afterglowSeconds} Sekunden nach dem Ende ist sie wieder weg. Zurücklesen musst du aus dem Kopf oder von deinen Notizen – wie im Cockpit. Noch mal abspielen geht jederzeit.`,
  'settings.difficulty.hardExample':
    '<b>Schwer:</b> Du hörst die Freigabe nur, der Text bleibt verdeckt. Erst wenn du zurückgelesen hast, siehst du, was Tower gesagt hat, und kannst es mit deinem Readback vergleichen. Im Szenario gilt das je Schritt: Was eine Station sagt, erscheint, sobald du darauf geantwortet hast.',
  'settings.difficulty.quotedNote':
    'Auf Mittel und Schwer sind auch Funksprüche verdeckt, die als Zitat in der Aufgabe stehen – sie lassen sich darunter anhören.',
  'settings.difficulty.tryOut': (level: string) => `Ausprobieren – ${level}:`,
  'settings.difficulty.restart': 'Noch mal von vorn',
  'settings.difficulty.simulateAnswer': 'Antwort geben (simuliert)',

  // Sprechen
  'settings.speech.heading': 'Sprechen',
  'settings.speech.intro':
    'Eigene Funksprüche sprechen statt tippen. Die Erkennung läuft auf diesem Rechner; Aufnahmen werden nicht gespeichert. Tippen geht immer.',
  'settings.speech.knownLimit':
    'Bekannte Grenze: Die Erkennung schreibt Zahlen als Ziffern. Ob du „three five zero“ oder „three hundred fifty“ sagst, kann die App deshalb nicht unterscheiden – beides zählt. Sprich trotzdem Ziffer für Ziffer, so wie im Funk.',
  'settings.speech.inputType': 'Tippen',
  'settings.speech.inputSpeak': 'Sprechen',
  'settings.speech.pttKey': 'Sprechtaste',
  'settings.speech.pickKeyWaiting': 'Taste drücken … (Esc bricht ab)',
  'settings.speech.pickKey': 'Andere Taste',
  'settings.speech.spaceKey': 'Leertaste',
  'settings.speech.pttMode': 'Bedienung',
  'settings.speech.pttHold': 'Halten (wie am Funkgerät)',
  'settings.speech.pttToggle': 'Umschalten (drücken – sprechen – drücken)',
  'settings.speech.mic': 'Mikrofon',
  'settings.speech.model': 'Modell',
  'settings.speech.modelLabel': 'Modell der Spracherkennung',
  /** Eintrag der Modellauswahl; `missing`: Das Modell liegt noch nicht im Modell-Ordner. */
  'settings.speech.modelOption': (label: string, sizeMb: number, note: string, missing = false) =>
    `${label} (${sizeMb} MB, ${note})${missing ? ' – fehlt' : ''}`,
  'settings.speech.webgpuTitle':
    'WebGPU: schneller, wenn die Grafikkarte mitspielt. Sonst rechnet die CPU.',
  'settings.speech.webgpu': 'Grafikkarte nutzen (experimentell)',
  'settings.speech.click': 'Klick',
  'settings.speech.squelch': 'Squelch-Klick beim Drücken und Loslassen',
  'settings.speech.recognitionLabel': 'Erkennung: ',
  'settings.speech.ready': (engine: string) => `bereit (${engine})`,
  /** `percent`: Fortschritt beim Laden, ohne Angabe noch keiner. */
  'settings.speech.loading': (engine: string, percent?: number) =>
    `wird vorbereitet (${engine}) …${percent !== undefined ? ` ${percent} %` : ''}`,
  'settings.speech.loadNow': (engine: string) => `jetzt laden (${engine})`,
  'settings.speech.micTest': 'Mikrofontest',
  'settings.speech.readyToSpeak': 'Spracherkennung bereit – du kannst sprechen.',
  'settings.speech.preparing': 'Spracherkennung wird vorbereitet …',
  'settings.speech.desktopGpu': 'Grafikkarte nutzen',
  'settings.speech.notIncluded': 'Die Spracherkennung ist in dieser Version nicht enthalten.',
  'settings.speech.modelDirLabel': 'Modell-Ordner:',
  'settings.speech.openDir': 'Ordner öffnen',
  'settings.speech.recheck': 'Neu prüfen',
  'settings.speech.gpuNoVulkan':
    'Diese Version enthält keine Vulkan-Unterstützung – es rechnet die CPU.',
  'settings.speech.gpuNoDevice':
    'Keine Grafikkarte mit Vulkan gefunden – es rechnet die CPU. Nach einem Neustart der App wird es erneut versucht.',
  'settings.speech.gpuVulkan':
    'Vulkan: auf der Grafikkarte etwa fünfmal schneller. Klappt es nicht, rechnet von selbst die CPU.',

  // Hinweise an den Modellen der Spracherkennung (src/platform/*-config.ts)
  'settings.speechModel.recommended': 'empfohlen',
  'settings.speechModel.fasterRejects': 'schneller, lehnt öfter ab',
  'settings.speechModel.preciseGpu': 'etwas genauer, nur mit Grafikkarte',
  'settings.speechModel.default': 'Standard',
  'settings.speechModel.fasterLessPrecise': 'schneller, ungenauer',
  'settings.speechModel.comparison': 'zum Vergleich',

  // Mikrofon wählen
  'settings.mic.default': (name?: string) =>
    name ? `Standardmikrofon (${name})` : 'Standardmikrofon',
  'settings.mic.savedMissing': 'Gewähltes Mikrofon fehlt – es nimmt das Standardmikrofon',
  'settings.mic.saved': 'Gewähltes Mikrofon',
  'settings.mic.searching': 'Suche Mikrofone …',
  'settings.mic.filtersTitle':
    'Rauschunterdrückung und automatische Lautstärke des Browsers. Für die Erkennung meist besser aus. Die Echounterdrückung ist immer an.',
  'settings.mic.filters': 'Browser-Filter',
  'settings.mic.retry': 'Erneut versuchen',

  // Mikrofontest
  /** `call`: ein englischer Beispiel-Funkspruch. */
  'settings.micTest.example': (call: string) => `Sag zum Beispiel: „${call}“`,
  'settings.micTest.end': 'Test beenden',
  'settings.micTest.headset':
    'Headset empfohlen: Über Lautsprecher kann die Gegenstelle trotz Echounterdrückung in der Aufnahme landen.',
  'settings.micTest.device': (name: string) => `Mikrofon: ${name}`,
  'settings.micTest.recognizing': 'Erkenne …',
  'settings.micTest.recognized': 'Erkannt:',
  /** Messwerte der letzten Aufnahme; `voicedMs` fehlt, wenn nichts Hörbares gemessen wurde. */
  'settings.micTest.stats': (heldMs: number, peakDbfs: number, voicedMs?: number) =>
    `${seconds(heldMs)} s gehalten, Spitze ${peakDbfs.toFixed(0)} dBFS${voicedMs === undefined ? '' : `, hörbar ${seconds(voicedMs)} s`}`,
  'settings.micTest.recognizedIn': (ms: number) => `erkannt in ${seconds(ms)} s`,
  'settings.micTest.cancelled': 'abgebrochen',

  // Fortschritt
  'settings.progress.title': 'Fortschritt',
  'settings.progress.statusHeading': 'Stand',
  'settings.progress.summary': (lessons: number, xp: number) =>
    `${lessons} ${lessons === 1 ? 'Lektion' : 'Lektionen'} abgeschlossen, ${xp} XP.`,
  /** Der Pfad kommt in `<path></path>` (setzt die Oberfläche ein). */
  'settings.progress.mirror': 'Gespeichert in der App und zusätzlich als Datei: <path></path>',
  'settings.progress.browserOnly': 'Der Fortschritt wird nur in diesem Browser gespeichert.',
  'settings.progress.mistakesHeading': 'Zum Nacharbeiten',
  /** „3 Übungen und 1 Checkride-Schritt sind noch offen – …“ */
  'settings.progress.mistakesOpen': (mistakes: number, steps: number) => {
    const parts = [
      mistakes > 0 && `${mistakes} ${mistakes === 1 ? 'Übung' : 'Übungen'}`,
      steps > 0 && `${steps} ${steps === 1 ? 'Checkride-Schritt' : 'Checkride-Schritte'}`,
    ].filter(Boolean)
    return `${parts.join(' und ')} ${mistakes + steps === 1 ? 'ist' : 'sind'} noch offen – falsch beantwortet, noch nicht wieder richtig.`
  },
  'settings.progress.mistakesNone':
    'Nichts offen. Falsch beantwortete Übungen und Checkride-Schritte aus Lektionen landen hier, bis du sie einmal richtig hast.',
  'settings.progress.mistakesLink': 'Liste ansehen und üben',
  'settings.progress.resetHeading': 'Neu anfangen',
  'settings.progress.resetText': 'Löscht Fortschritt, XP, Abzeichen und alle Einstellungen.',
  'settings.progress.resetButton': 'Alles zurücksetzen …',
  'settings.progress.resetConfirm':
    'Fortschritt, XP und Profil wirklich löschen? Das lässt sich nicht rückgängig machen.',
  'settings.progress.resetYes': 'Ja, zurücksetzen',

  // Fortschritt sichern und übertragen
  'settings.transfer.heading': 'Fortschritt sichern',
  'settings.transfer.intro':
    'Der Fortschritt liegt nur in diesem Browser auf diesem Gerät, es gibt kein Konto und keinen Server. Wer die Browserdaten löscht oder das Gerät wechselt, verliert ihn – außer es gibt eine Sicherungsdatei. Mit ihr lässt er sich wiederherstellen oder auf ein anderes Gerät übertragen.',
  'settings.transfer.tooLarge':
    'Die Datei ist zu groß für eine Sicherung von Fence In Comms Training.',
  'settings.transfer.imported': (lessons: number, xp: number) =>
    `Sicherung eingelesen: ${progressSummary(lessons, xp)}.`,
  'settings.transfer.persistDenied':
    'Der Browser hat abgelehnt. Dann hilft nur, ab und zu eine Sicherungsdatei herunterzuladen.',
  /** `appVersion`: Version, die den Stand geschrieben hat (fehlt bei älteren Ständen); `current`: diese Version. */
  'settings.transfer.newerStored': (appVersion: string | undefined, current: string) =>
    `Der gespeicherte Stand stammt aus einer neueren Version der App${appVersionSuffix(appVersion)}. Diese Version (${current}) liest ihn nur und speichert nichts, damit er beim Wechsel zurück zur neueren Version vollständig bleibt.`,
  'settings.transfer.newerHint':
    'Wer mit dieser Version weitermachen will, kann ab jetzt speichern lassen. Der Stand der neueren Version bleibt dann als Sicherung erhalten.',
  'settings.transfer.keepSaving': 'Mit dieser Version weiterspeichern',
  'settings.transfer.persisted': '✓ Der Browser löscht diese Daten nicht von selbst.',
  'settings.transfer.notPersisted':
    'Der Browser darf diese Daten bei Speichermangel oder nach längerer Zeit ohne Besuch löschen (Safari nach sieben Tagen).',
  'settings.transfer.askPersist': 'Dauerhaft speichern anfragen',
  'settings.transfer.downloaded': 'Die Sicherungsdatei wurde heruntergeladen.',
  'settings.transfer.downloadFailed': 'Der Download ist fehlgeschlagen.',
  'settings.transfer.download': 'Sicherung herunterladen',
  'settings.transfer.import': 'Sicherung einlesen …',
  'settings.transfer.fileInputLabel': 'Sicherungsdatei auswählen',
  /** Der Dateiname kommt in `<file></file>` (setzt die Oberfläche ein); `date` fehlt, wenn die Datei keins nennt. */
  'settings.transfer.pendingFile': (date: string | null, lessons: number, xp: number) =>
    `<file></file>${date ? ` vom ${date}` : ''}: ${progressSummary(lessons, xp)}.`,
  'settings.transfer.replaceWarning': (lessons: number, xp: number) =>
    `Einlesen ersetzt den aktuellen Stand (${progressSummary(lessons, xp)}) samt Profil vollständig. Das lässt sich nur mit einer vorher heruntergeladenen Sicherung rückgängig machen.`,
  'settings.transfer.pendingNewer': (appVersion: string | undefined, current: string) =>
    `Die Datei stammt aus einer neueren Version der App${appVersionSuffix(appVersion)}. Was diese Version (${current}) noch nicht kennt, kann beim Einlesen verloren gehen – besser mit der neueren Version einlesen.`,
  'settings.transfer.pendingRepaired': (count: number) =>
    count === 1
      ? 'Ein Wert in der Datei war ungültig und wird durch einen Standardwert ersetzt.'
      : `${count} Werte in der Datei waren ungültig und werden durch Standardwerte ersetzt.`,
  'settings.transfer.confirmImport': 'Ja, einlesen',
  'settings.transfer.backupCurrentFirst': 'Aktuellen Stand vorher sichern',
  /** `date`: wann gesichert wurde; ohne Angabe „beim Laden“. */
  'settings.transfer.backupNote': (date: string | null) =>
    `${date ? `Am ${date} hat` : 'Beim Laden hat'} die App gespeicherte Daten repariert, umgestellt oder ersetzt. Das Original liegt als Sicherung bereit.`,
  'settings.transfer.downloadOriginal': 'Original herunterladen',
  'settings.transfer.deleteBackup': 'Sicherung löschen',

  // Einrichtung beim ersten Start
  'settings.onboarding.stepsLabel': 'Einrichtung',
  'settings.onboarding.stepWelcome': 'Willkommen',
  'settings.onboarding.stepSims': 'Sims & Flugzeuge',
  'settings.onboarding.stepCallsign': 'Rufzeichen',
  'settings.onboarding.stepVoice': 'Hören & Sprechen',
  'settings.onboarding.stepPlacement': 'Einstufung',
  'settings.onboarding.kicker': 'Willkommen an Bord',
  'settings.onboarding.title': 'Funken wie ein echter Kampfpilot.',
  'settings.onboarding.intro':
    'Fence In Comms Training bringt dir militärischen Flugfunk bei – von der ersten Platzrunde über Tower und Überlandflug bis zu Formationsfunk und AWACS, dazu eigene Module für Luftkampf, Luftpolizei, Luftnahunterstützung mit JTAC, Träger, Tanker, Mehrsitzer und Warbirds – und zum Schluss ganze Missionen. Erklärt auf Deutsch, gefunkt im englischen Original.',
  'settings.onboarding.pointAnatomy':
    'Jeder Funkspruch wird <b>zerlegt und erklärt</b> – du siehst, wofür jeder Satzteil da ist.',
  'settings.onboarding.pointMix':
    'Theorie und Praxis wechseln sich ab, dazwischen Wissen aus Technik, Physik und Geschichte.',
  'settings.onboarding.pointRandom':
    'Rufzeichen, Flugplätze und Zahlen werden <b>jedes Mal neu gewürfelt</b>.',
  'settings.onboarding.pointSims':
    'Gilt für alle Sims – Details zu DCS, BMS, IL-2 und SRS bekommst du dort, wo sie wichtig sind.',
  'settings.onboarding.legalMore':
    'Mehr dazu unter Einstellungen → Lizenzen und rechtliche Hinweise.',
  'settings.onboarding.simsHeading': 'Womit fliegst du?',
  'settings.onboarding.callsignHeading': 'Dein Rufzeichen',
  'settings.onboarding.callsignNote':
    'Das kannst du später unter Einstellungen → Flugprofil jederzeit ändern.',
  'settings.onboarding.placementHeading': 'Wo willst du einsteigen?',
  'settings.onboarding.placementIntro':
    'Einstufungstests sind freiwillig. Markiere, was du schon sicher beherrschst – dann machst du dafür einen kurzen Test, und wer besteht, hat das Modul erledigt.',
  'settings.onboarding.placementSkip':
    'Ohne Test geht es genauso: Im Ausbildungsweg lässt sich jedes Modul mit „Direkt zu Modul …“ gleich öffnen – mit einem Hinweis, was davor empfohlen ist.',
  'settings.onboarding.module': (code: string, title: string) => `Modul ${code}: ${title}`,
  'settings.onboarding.noPlacement': 'Noch keine Einstufungstests verfügbar.',
  'settings.onboarding.nothingMarked':
    'Nichts markiert? Dann startest du ganz vorne – auch gut. Jeder Einstufungstest lässt sich später jederzeit im Ausbildungsweg oder unter Fortschritt machen und wiederholen.',
  'settings.onboarding.compactHeading': 'Lieber kurz und praktisch?',
  'settings.onboarding.compactNote':
    'Lässt sich unter Einstellungen → Anzeige jederzeit wieder ausschalten.',
  'settings.onboarding.startPlacement': 'Einstufung starten',
  'settings.onboarding.letsGo': 'Los geht’s',

  // Einrichtung: Hören und Sprechen
  'settings.voice.heading': 'Hören und sprechen',
  'settings.voice.intro':
    'Beides ist freiwillig: Ohne Download bleibt jede Übung als Text lösbar. Alles läuft offline auf diesem Rechner – ins Internet geht die App nur, wenn du hier auf „Laden“ klickst. Ändern kannst du alles später unter Einstellungen → Hören und Sprechen.',
  'settings.voice.downloadContinues':
    'Ein laufender Download geht weiter, wenn du schon auf „Weiter“ klickst.',
  'settings.voice.listenTitle': 'Gegenstellen hören',
  'settings.voice.listenIntro': (mb: number) =>
    `Tower, AWACS, JTAC, Wingman und Crew Chief sprechen ihre Funksprüche – mit Funkklang und je eigener Stimme. Dafür lädt die App einmalig die Sprachausgabe (${mb} MB).`,
  'settings.voice.listenYes': 'Ja, Funksprüche hören',
  'settings.voice.listenNo': 'Nein, nur lesen',
  'settings.voice.ttsChecking': 'Sprachausgabe wird geprüft …',
  /** `model`: Name des Spracherkennungs-Modells, das gerade lädt. */
  'settings.voice.blockedByAsr': (model: string) =>
    `Erst wenn ${model} fertig geladen ist – es lädt immer nur eins.`,
  'settings.voice.blockedByTts':
    'Erst wenn die Sprachausgabe fertig geladen ist – es lädt immer nur eins.',
  'settings.voice.ttsLoaded': '✓ Sprachausgabe geladen.',
  'settings.voice.listenHint': 'Hör mal rein – mit ▶ an der Zeile:',
  'settings.voice.listenSettingsHint':
    'Lautstärke, Tempo und Empfang stellst du unter Einstellungen → Hören ein.',
  'settings.voice.speakTitle': 'Selbst funken',
  /** `key`: Name der Sprechtaste. */
  'settings.voice.speakIntro': (key: string) =>
    `Deine eigenen Funksprüche sprichst du, statt sie zu tippen: ${key} halten, sprechen, nach dem letzten Wort loslassen. Die Erkennung (Whisper) läuft auf diesem Rechner, Aufnahmen werden nicht gespeichert. Tippen geht in jeder Übung trotzdem.`,
  'settings.voice.speakYes': 'Ja, Funksprüche sprechen',
  'settings.voice.speakNo': 'Nein, tippen',
  'settings.voice.browserModelSource':
    '– im Browser liefert es der Dev-Server (<code>npm run fetch-asr</code>).',
  'settings.voice.test': 'Test',
  'settings.voice.testAfterModel':
    'Sobald das Modell geladen ist, kannst du hier ausprobieren, was die Erkennung versteht.',
  'settings.voice.testMic': 'Mikrofon testen',

  // Lizenzen und rechtliche Hinweise
  'settings.licenses.title': 'Lizenzen und rechtliche Hinweise',
  'settings.licenses.updatesHeading': 'Version und Updates',
  'settings.licenses.installed': (version: string) => `Installiert: <version>${version}</version>`,
  'settings.licenses.installedWithChanges': (version: string) =>
    `Installiert: <version>${version}</version> (<link>Änderungen dieser Version</link>)`,
  'settings.licenses.checkUpdates': 'Nach Updates suchen',
  'settings.licenses.checkUpdatesNote':
    'öffnet die Release-Seite auf GitHub im Browser; die App selbst prüft nichts im Hintergrund.',
  'settings.licenses.downloadSource':
    'Lade die App nur von der Release-Seite auf GitHub (github.com/carelesstuna/fence-in-comms-training/releases). Der Installer ist nicht signiert, deshalb lässt sich eine umgepackte Kopie aus Discord, Foren oder Mod-Seiten nicht von der echten unterscheiden. Prüfsumme (SHA256SUMS.txt) und Herkunftsnachweis stehen auf der Release-Seite.',
  'settings.licenses.colPackage': 'Paket',
  'settings.licenses.colVersion': 'Version',
  'settings.licenses.colLicense': 'Lizenz',
  'settings.licenses.colSource': 'Quelle',
  'settings.licenses.ownLicense':
    'Der Programmcode steht unter der <b>MIT-Lizenz</b>, die Lerninhalte (Lektionen, Übungen, Funksprüche, Szenarien, Glossar) unter <b>CC BY-SA 4.0</b> (Namensnennung, Weitergabe unter gleichen Bedingungen).',
  'settings.licenses.thirdParty':
    'Teile des Brevity-Glossars beruhen auf dem Wikipedia-Artikel „Multiservice tactical brevity code“ (Wikipedia-Autorinnen und -Autoren, CC BY-SA 4.0), ins Deutsche übertragen und ergänzt. Zitate aus Werken Dritter (etwa Funksprüche oder Menütexte aus Handbüchern) und Marken Dritter stehen nicht unter diesen Lizenzen; die Quellen stehen jeweils bei den Inhalten.',
  'settings.licenses.privacy':
    'Die App sendet keine Nutzungsdaten. Ins Internet geht sie nur auf Klick: Sprachmodelle und Stimmen von huggingface.co (die Dateien liefern dessen CDN-Server aus); jede Datei wird per SHA-256 geprüft. Pfade und Fehlermeldungen in der App können deinen Windows-Benutzernamen enthalten – vor dem Teilen eines Screenshots oder einer Fehlermeldung kurz prüfen. Die App nutzt die folgenden Bausteine Dritter, jeweils unter deren Lizenz. Alle Lizenztexte liegen der App auch als Datei „LICENSES.txt“ bei.',
  'settings.licenses.legalHeading': 'Rechtliche Hinweise',
  'settings.licenses.legalContact':
    'Wer meint, dass hier Rechte verletzt werden, eröffnet bitte ein Issue unter github.com/carelesstuna/fence-in-comms-training/issues. Betroffene Inhalte werden nach Prüfung umgehend entfernt. Die vollständigen Hinweise stehen in „LICENSES.txt“ (Abschnitt „Legal notice“).',
  'settings.licenses.listMissing':
    'Die Liste der Drittbausteine entsteht beim Build (npm run build) und fehlt im Entwicklungsmodus.',
  'settings.licenses.textsMissing': 'Die Lizenztexte entstehen beim Build (npm run build).',
  'settings.licenses.tableNpm': 'Bausteine der Oberfläche (npm)',
  'settings.licenses.tableCargo': 'Bausteine der Desktop-App (Rust)',
  'settings.licenses.tableAsr': 'Spracherkennung der Desktop-App (whisper.cpp und Modell)',
  'settings.licenses.tableData': 'Daten im Paket',
  'settings.licenses.tableTts': 'Sprachausgabe (auf Klick nachgeladen, nicht im Paket)',
  'settings.licenses.ttsKokoro': 'Kokoro-82M (Modell und Stimmen, hexgrad)',
  'settings.licenses.ttsKokoroOnnx': 'Kokoro-82M als ONNX (onnx-community)',
  'settings.licenses.generated': (date: string) => `Stand der Liste: ${date}`,
  'settings.licenses.showTexts': 'Alle Lizenztexte anzeigen',

  // Entwicklerseite: Messreihe für die Spracherkennung
  'settings.dev.title': 'Messreihe: Aufnahmen für die Spracherkennung',
  'settings.dev.intro':
    'Nur im Entwicklungsmodus. Die Aufnahmen bleiben auf diesem Rechner und werden nur gespeichert, wenn du es unten einschaltest.',
  'settings.dev.howTo': 'So geht’s',
  'settings.dev.step1':
    'Mikrofon einschalten, Pegel prüfen: beim Sprechen etwa im gelben Bereich, nicht rot.',
  'settings.dev.step2':
    '<b>Leertaste halten</b> (oder den PTT-Knopf mit der Maus), <b>erst dann</b> sprechen, nach dem letzten Wort loslassen.',
  'settings.dev.step3':
    'Den Text so sprechen, wie er dasteht – auch die absichtlich falschen Stellen (gelb markiert). Ziffern einzeln, wie im Funk („niner“, „tree“ und „fife“ sind erlaubt).',
  'settings.dev.step4': 'Versprochen? „Verwerfen“ und noch einmal. Sonst Eingabe oder „Weiter“.',
  'settings.dev.target': (
    correct: number,
    wrongNumber: number,
    wrongCallsign: number,
    silence: number,
    total: number,
  ) =>
    `Ziel: ${correct} richtige, ${wrongNumber} mit falscher Zahl, ${wrongCallsign} mit falschem Rufzeichen und ${silence}× Stille, zusammen ${total}. Mehrere kurze Runden sind besser als eine lange.`,
  'settings.dev.save': 'Aufnahmen speichern',
  'settings.dev.filtersTitle':
    'Echo- und Rauschunterdrückung sowie automatische Lautstärke des Browsers',
  'settings.dev.filters': 'Browser-Filter',
  'settings.dev.micOn': 'Mikrofon einschalten',
  'settings.dev.micOff': 'Mikrofon aus',
  'settings.dev.defaultMic': 'Standardmikrofon',
  'settings.dev.serverDown': (error: string) => `Dev-Server nicht erreichbar: ${error}`,
  /** Der Ordner kommt in `<dir></dir>` (setzt die Oberfläche ein); `counts`: je Art „gespeichert/Ziel Art“. */
  'settings.dev.status': (total: number, counts: readonly string[]) =>
    `Ordner: <dir></dir> · gespeichert: ${total} (${counts.join(', ')})`,
  'settings.dev.count': (count: number, target: number, kind: string) =>
    `${count}/${target} ${kind}`,
  'settings.dev.kindCorrect': 'Richtig sprechen',
  'settings.dev.kindSilence': 'Stille',
  'settings.dev.kindWrong': (kind: string) => `Absichtlich falsch: ${kind}`,
  'settings.dev.silenceTask':
    'Sprechtaste etwa zwei Sekunden halten und <b>nichts sagen</b>. Atmen, Räuspern oder Tastengeräusche sind in Ordnung.',
  'settings.dev.shouldBe': (text: string) => `richtig wäre: ${text}`,
  'settings.dev.otherCall': 'Anderer Funkspruch',
  'settings.dev.processing': 'verarbeite …',
  'settings.dev.takeStats': (heldMs: number, peakDbfs: number, rmsDbfs: number, rateKhz: number) =>
    `gehalten ${seconds(heldMs)} s · Spitze ${peakDbfs.toFixed(0)} dBFS · Mittel ${rmsDbfs.toFixed(0)} dBFS · Mikrofon ${rateKhz} kHz`,
  'settings.dev.savedAs': (id: string) => `✓ gespeichert als ${id}`,
  'settings.dev.notSaved': 'nicht gespeichert (Speichern ist aus)',
  'settings.dev.discard': 'Verwerfen',
  'settings.dev.saveFailed': (error: string) => `Nicht gespeichert: ${error}`,
  'settings.dev.deleteFailed': (error: string) => `Nicht gelöscht: ${error}`,
} satisfies Area<'settings'>
