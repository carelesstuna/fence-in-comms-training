import type { Area } from '../area'
import { joinList } from './format'

/** Szenarien, Sprechfunk-Eingabe, Audio und Auswertung im Szenario. */
export const scenario = {
  // Hinweise zur Eingabe von Zahlen
  'scenario.input.typedDigits': 'Tippen: Zahlen darfst du hier auch als Ziffern schreiben.',
  'scenario.input.typedWords': 'Tippen: Zahlen in Worten, so wie du sie sprichst.',
  'scenario.speech.spokenNumbers':
    'Die Erkennung schreibt Zahlen als Ziffern – hier ausgeschrieben. Ob du sie Ziffer für Ziffer gesprochen hast, kann sie nicht unterscheiden.',

  // Eingabe eines eigenen Funkspruchs (CallInput)
  'scenario.callInput.inputLabel': 'Dein Funkspruch',
  'scenario.callInput.placeholderSpeak': '… oder tippen (Teile mit Komma trennen)',
  'scenario.callInput.placeholderType': 'Funkspruch eintippen … (Teile mit Komma trennen)',
  'scenario.callInput.send': 'Funken',
  'scenario.callInput.silentTitle': 'Bewusst nicht funken',
  'scenario.callInput.silent': '🔇 Nichts sagen',
  'scenario.callInput.hint': (hint: string) => `Hinweis: ${hint}`,
  'scenario.callInput.showHint': 'Hinweis anzeigen',
  'scenario.callInput.blindSilent': '🔇 Du schweigst.',
  'scenario.callInput.sent': 'Gesendet:',
  'scenario.callInput.sentSpoken': 'Gesendet (gesprochen):',
  'scenario.callInput.heardSlotTitle': (role: string, text: string) => `${role}: ${text}`,
  'scenario.callInput.heardNoSlot': 'passt zu keinem Teil',
  'scenario.callInput.criticalParts':
    'Pflichtteile – jeder fehlende oder falsche ist ein kritischer Fehler:',
  'scenario.callInput.partMissing': 'fehlt',
  'scenario.callInput.partWrong': (heard: string) => `– du: <said>„${heard}“</said>`,
  'scenario.callInput.partDigitsOnly': 'richtig, nur in Ziffern getippt (kein KO)',
  'scenario.callInput.correctSilent': '✓ Richtig – hier sagt man nichts.',
  'scenario.callInput.weak': (percent: number) =>
    `✓ Gilt – aber nicht ganz nach Vorschrift (${percent} %)`,
  'scenario.callInput.clean': '✓ Sauber gefunkt',
  'scenario.callInput.shouldHaveCalled': '✗ Hier hättest du funken müssen.',
  'scenario.callInput.shouldBeSilent': '✗ Hier wäre Schweigen richtig gewesen.',
  'scenario.callInput.notQuite': (percent: number) => `✗ Nicht ganz (${percent} %)`,
  'scenario.callInput.recognized': 'Erkannt:',
  'scenario.callInput.respoken': (count: number) => `(${count}× neu gesprochen)`,
  'scenario.callInput.you': 'Du:',
  'scenario.callInput.modelCorrect':
    'Musterlösung, aufgeschlüsselt – mit ✓ grün umrandet, was du gesagt hast:',
  'scenario.callInput.modelWrong':
    'So wäre es richtig (Musterlösung) – ✓ gesagt, ✗ falsch oder fehlt, ~ gilt mit Abstrichen:',
  /** `<list>`: die weggelassenen Teile. */
  'scenario.callInput.skipped': (count: number) =>
    `Optional, von dir weggelassen: <list></list> – tippe darauf, wofür ${count > 1 ? 'sie gut sind' : 'es gut ist'}.`,

  // Funk-Wiedergabe (audio/)
  /** `speaker` fehlt bei eigenen Funksprüchen. */
  'scenario.audio.playFrom': (speaker?: string) =>
    speaker === undefined ? 'Funkspruch von dir abspielen' : `Funkspruch von ${speaker} abspielen`,
  /** `speaker` fehlt bei eigenen Funksprüchen. */
  'scenario.audio.listenFrom': (speaker?: string) =>
    speaker === undefined ? 'Funkspruch von dir anhören' : `Funkspruch von ${speaker} anhören`,
  'scenario.audio.stopLabel': 'Wiedergabe stoppen',
  'scenario.audio.preparing': 'Stimme wird gerechnet … (Klick stoppt)',
  'scenario.audio.stop': 'Stopp',
  'scenario.audio.play': 'Abspielen',
  'scenario.audio.playAll': 'Alle abspielen',
  'scenario.audio.listenTitle': 'Anhören',
  'scenario.audio.soon': '… gleich',
  'scenario.audio.listen': '▶ Anhören',
  'scenario.audio.hiddenUntilAnswer': 'Text nach deiner Antwort',
  'scenario.audio.hiddenUntilPlay': 'Text beim Abspielen',
  'scenario.audio.setupLabel': 'Funk-Audio einrichten',
  /** `<b>`: hervorgehobener Anfang. */
  'scenario.audio.setupIntro': (megabytes: number) =>
    `<b>Funk hörbar machen:</b> Die Sprachausgabe (Kokoro-82M mit acht Stimmen) wird einmalig geladen – ${megabytes} MB von huggingface.co, danach geht alles offline. Ohne sie bleibt alles als Text lesbar.`,
  'scenario.audio.downloadLabel': 'Download',
  'scenario.audio.load': (megabytes: number) => `Laden (${megabytes} MB)`,
  'scenario.audio.notNow': 'Nicht jetzt',

  // Sprachmodell nachladen (speech/ModelDownload.tsx)
  'scenario.model.busy': (other: string) => `Es lädt gerade ${other} – es lädt immer nur eins.`,
  /** `<b>`: Name des Modells. */
  'scenario.model.missing': (label: string, files: readonly string[]) =>
    `Das Modell <b>${label}</b> fehlt noch (${files.join(', ')}).`,
  'scenario.model.invalid': (files: readonly string[]) =>
    files.length === 1
      ? `${files[0]} liegt zwar im Ordner, die Prüfsumme passt aber nicht (beschädigt oder ein anderer Stand). Die App nutzt die Datei nicht; „Laden“ ersetzt sie.`
      : `${files.join(', ')} liegen zwar im Ordner, die Prüfsummen passen aber nicht (beschädigt oder ein anderer Stand). Die App nutzt die Dateien nicht; „Laden“ ersetzt sie.`,
  /** `done`/`total`: Größen mit Einheit, z. B. „120 MB“. */
  'scenario.model.progress': (done: string, total: string) =>
    `${done} von ${total} von huggingface.co`,
  'scenario.model.load': (size: string) => `Laden (${size} von huggingface.co)`,
  /** `<folder>`: Knopf, der den Ordner öffnet; `<dir>`: sein Pfad. */
  'scenario.model.ownCopy': (dir: string) =>
    `oder selbst in den <folder>Modell-Ordner</folder> legen: <dir>${dir}</dir>`,
  'scenario.model.source':
    'Quelle: die whisper.cpp-Modelle auf Hugging Face (fester Stand). Die App prüft Größe und Prüfsumme, auch bei selbst abgelegten Dateien; sonst geht sie nicht ins Internet.',
  /** `<b>`: Name des Modells. */
  'scenario.model.loaded': (label: string) => `✓ <b>${label}</b> geladen und geprüft.`,

  // Sprechen statt tippen (speech/)
  'scenario.speech.inputGroup': 'Eingabe',
  'scenario.speech.type': '⌨ Tippen',
  'scenario.speech.speak': '🎙 Sprechen',
  'scenario.speech.pttSending': '● Sendet …',
  'scenario.speech.pttHold': 'PTT halten',
  'scenario.speech.micLevel': 'Mikrofonpegel',
  'scenario.speech.sendingToggle': (key: string) =>
    `● Sendet – ${key} noch einmal drücken, wenn du fertig bist.`,
  'scenario.speech.sendingHold': '● Sendet – loslassen, wenn du fertig bist.',
  'scenario.speech.recognizing': 'Erkenne …',
  'scenario.speech.howToToggle': (key: string) =>
    `${key} drücken, sprechen, ${key} wieder drücken – oder den Knopf mit der Maus.`,
  'scenario.speech.howToHold': (key: string) =>
    `${key} halten, sprechen, nach dem letzten Wort loslassen – oder den Knopf mit der Maus.`,
  /** `percent`: Fortschritt des Ladens, null solange keiner gemeldet ist. */
  'scenario.speech.preparingEngine': (engine: string, percent: number | null) =>
    `Spracherkennung wird vorbereitet (${engine}) …${percent !== null ? ` ${percent} %` : ''}`,
  'scenario.speech.typingStillWorks': 'Tippen geht weiterhin.',
  'scenario.speech.readyToggle': (key: string) => `Bereit – ${key} drücken und sprechen.`,
  'scenario.speech.readyHold': (key: string) => `Bereit – ${key} halten und sprechen.`,
  'scenario.speech.preparing': 'Spracherkennung wird vorbereitet …',
  'scenario.speech.discardedRaw': (raw: string) => `(erkannt: „${raw}“)`,
  'scenario.speech.failed': (error: string) => `Erkennung fehlgeschlagen: ${error}`,
  'scenario.speech.again': 'Nochmal',
  'scenario.speech.willSend': 'So wird gesendet:',
  'scenario.speech.reviewQuestion': 'Laut Bewertung nicht ganz richtig. Stimmt das Transkript?',
  'scenario.speech.send': 'Senden',
  'scenario.speech.accept': 'Werten',
  'scenario.speech.reject': 'Nicht richtig erkannt? Nochmal',
  'scenario.speech.orPressPtt': 'oder gleich die Sprechtaste drücken',
  'scenario.speech.rejected': (count: number) => `Verworfen: ${count}×`,

  // Funk-Log im Szenario
  'scenario.log.modelLabel': 'Musterlösung',

  // Checkride-Briefing (src/ui/debriefing.ts)
  'scenario.checkride.andList': (items: readonly string[]) => joinList(items),
  'scenario.checkride.ruleScoreOnly': (percent: number) =>
    `Bestanden ab ${percent} %. Fehlende oder falsche Pflichtteile zeigt das Debriefing, sie entscheiden hier aber nicht.`,
  'scenario.checkride.rulePass': (percent: number) =>
    `Bestanden ab ${percent} % und ohne kritischen Fehler.`,
  /** `kinds`: die Arten der Pflichtteile als Aufzählung (leer: keine), `examples`: Beispiele aus dem Szenario. */
  'scenario.checkride.ruleCriticalParts': (kinds: string, examples: readonly string[]) => {
    const quoted = examples.map((e) => `„${e}“`).join(', ')
    const parts = kinds
      ? ` Pflichtteile sind in dieser Mission: ${kinds}${quoted ? ` – z. B. ${quoted}` : ''}.`
      : ''
    return `Jeder fehlende oder falsche Pflichtteil ist ein kritischer Fehler – in jedem Schritt, nicht nur in den als kritisch markierten.${parts}`
  },
  'scenario.checkride.ruleCriticalSteps': (count: number) =>
    count === 1
      ? 'Dazu gibt es einen kritischen Schritt: Dort zählt jeder Fehler – auch eine falsche Frequenz oder Funk, wo Schweigen gilt.'
      : `Dazu gibt es ${count} kritische Schritte: Dort zählt jeder Fehler – auch eine falsche Frequenz oder Funk, wo Schweigen gilt.`,

  // Schlusssatz des Debriefings (src/ui/debriefing.ts)
  'scenario.debrief.closingFailed':
    'Nicht bestanden. Unten steht Schritt für Schritt, was Pflicht war und was gefehlt hat oder falsch war.',
  'scenario.debrief.closingPassed':
    'Bestanden – jeder Pflichtteil hat gesessen. Ein neuer Versuch würfelt eine andere Mission.',
  'scenario.debrief.closingPassedCritical':
    'Bestanden. Die kritischen Fehler oben zählen in diesem Checkride nicht – unten steht, was Pflicht gewesen wäre.',
  'scenario.debrief.closingPerfect':
    'Jeder Schritt ohne Fehler – vom ersten bis zum letzten Funkspruch.',
  'scenario.debrief.closingMistakes':
    'Unten steht Schritt für Schritt, was gefragt war und was du gesagt hast – Fehler zum Aufklappen.',

  // Funkgerät einstellen (ScenarioPlayer); <b> ist die Station, <freq> Kanal oder Frequenz
  'scenario.tune.heading': 'Funkgerät einstellen',
  'scenario.tune.instruction': (station: string) =>
    `Stell dein Funkgerät auf <b>${station}</b>. Kanal oder Frequenz stehen auf deinem Kneeboard.`,
  'scenario.tune.inputLabel': 'Kanal oder Frequenz',
  'scenario.tune.placeholder': 'z. B. Kanal 4, Kanal A oder 251.25',
  'scenario.tune.submit': 'Einstellen',
  'scenario.tune.unreadable':
    'Das kann ich nicht lesen – gib einen Kanal („Kanal 4“, „Kanal A“) oder eine Frequenz („251.25“) ein.',
  'scenario.tune.wrongStation': (tuned: string, reached: string, station: string) =>
    `Auf ${tuned} meldet sich ${reached} – nicht ${station}.`,
  'scenario.tune.silent': (tuned: string) => `Auf ${tuned} ist es still.`,
  'scenario.tune.silentNoAnswer': (tuned: string) =>
    `Auf ${tuned} ist es still – niemand antwortet.`,
  'scenario.tune.blindRetune': 'Du suchst die richtige Frequenz und stellst um.',
  'scenario.tune.correction': (target: string, station: string) =>
    `Richtig wäre <freq>${target}</freq>. Du stellst um – erst jetzt hörst du ${station}.`,
  /** Soll-Einstellung: Kanal (falls vorgegeben) und Frequenz. */
  'scenario.tune.target': (channel: string | undefined, freq: string) =>
    `${channel ? `Kanal ${channel} · ` : ''}${freq}`,

  // Briefing vor dem Szenario
  'scenario.briefing.kicker': (seed: string) => `Briefing · Mission #${seed}`,
  'scenario.briefing.checkrideKicker': (label: string, seed: string) =>
    `Checkride ${label} · Mission #${seed}`,
  'scenario.briefing.checkrideHeading': 'Prüfungsflug – so läuft er ab',
  'scenario.briefing.ruleNoHelp':
    'Keine Hinweise, keine Farben, keine Bausteine: Jeden Funkspruch tippst du selbst.',
  'scenario.briefing.ruleDebrief':
    'Bewertet wird erst im Debriefing – wie bei einem echten Checkride. Wie im echten Funk bestätigen die Gegenstellen aber nichts Falsches: Sie korrigieren, fragen nach oder geben keine Freigabe.',
  'scenario.briefing.ruleSayAgain': (points: number) =>
    `Beim Mitschreiben und beim Zurücklesen ist das Funk-Log zugeklappt – wiedergegeben wird, was du gehört hast. „Say again“ klappt es auf und kostet ${points} ${points === 1 ? 'Prozentpunkt' : 'Prozentpunkte'}.`,
  'scenario.briefing.ruleKneeboard': 'Das Kneeboard darfst du jederzeit benutzen.',
  'scenario.briefing.kneeboardIntro':
    'Das ist dein Kneeboard für diese Mission. Die Frequenzen stellst du gleich selbst ein – du kannst das Kneeboard jederzeit wieder aufklappen.',
  'scenario.briefing.whereTitle': 'Wo stehen die Frequenzen in deiner Sim?',
  'scenario.briefing.start': 'Los geht’s →',
  'scenario.briefing.startCheckride': 'Checkride starten →',

  // Ablauf eines Szenarios; <phrase> ist die englische Funk-Wendung
  'scenario.player.buildPrompt': 'Bau deinen Funkspruch.',
  'scenario.player.choicePrompt': 'Was funkst du?',
  'scenario.player.notTuned': 'nicht eingestellt',
  'scenario.player.stagesLabel': 'Ablauf',
  'scenario.player.stageDone': '(erledigt)',
  'scenario.player.kneeboardToggle': '📋 Kneeboard',
  'scenario.player.logTitle': 'Funk-Log',
  'scenario.player.logClosed': 'Funk-Log zugeklappt.',
  'scenario.player.logClosedDecode': 'Schreib mit, was du gehört hast – wie im echten Funk.',
  'scenario.player.logClosedReadback': 'Lies zurück, was du gehört hast – wie im echten Funk.',
  'scenario.player.earlierCalls': (count: number) =>
    count === 1 ? '(1 früherer Funkspruch)' : `(${count} frühere Funksprüche)`,
  'scenario.player.sayAgain': (points: number) =>
    `<phrase>„Say again“</phrase> – Log aufklappen (−${points} ${points === 1 ? 'Prozentpunkt' : 'Prozentpunkte'})`,
  'scenario.player.logEmpty': 'Noch ist es still auf der Frequenz.',
  'scenario.player.corrected':
    'Der Ablauf geht weiter, als wäre dein Funkspruch richtig angekommen.',
  'scenario.player.yourTurn': 'Du bist dran',
  'scenario.player.whatNow': 'Und jetzt?',
  'scenario.player.listen': 'Hör zu.',
  'scenario.player.listenOnly': 'Hör zu – hier musst du nichts funken.',
  'scenario.player.finish': 'Abschließen',
  'scenario.player.sketchRunway': 'Runway:',
  'scenario.player.sketchWind': (wind: string) => `Wind: ${wind}`,

  // Vorbereitungsschritt (Formular) im Debriefing
  'scenario.form.allCorrect': '✓ Alles richtig eingetragen',
  'scenario.form.notAllCorrect': '✗ Nicht alles richtig:',
  'scenario.form.notFilled': '✗ Nicht ausgefüllt – richtig wäre:',
  'scenario.form.fieldCorrect': (answer: string) => `✗ richtig: ${answer}`,

  // Debriefing nach einem Übungsszenario; <freq> ist Kanal oder Frequenz
  'scenario.debrief.kicker': (seed: string) => `Debriefing · Szenario #${seed}`,
  'scenario.debrief.perfectSteps': (perfect: number, total: number) =>
    `${perfect} von ${total} ${total === 1 ? 'Schritt' : 'Schritten'} ohne Fehler`,
  'scenario.debrief.countsForLesson': 'Das Ergebnis zählt für die Lektion – weiter geht es unten.',
  'scenario.debrief.again': '⟳ Nochmal (neu gewürfelt)',
  /** `tuned` fehlt, wenn nichts eingestellt wurde. */
  'scenario.debrief.radio': (station: string, tuned?: string) =>
    `Funkgerät ${station}: ${tuned === undefined ? 'nicht eingestellt' : `eingestellt ${tuned}`}`,
  'scenario.debrief.radioCorrect': (target: string) => `– richtig: <freq>${target}</freq>`,
  'scenario.debrief.silenceWasRight': 'Richtig war: nichts sagen.',
  'scenario.debrief.called': 'Gefunkt:',
  'scenario.debrief.model': 'Musterlösung:',
  'scenario.debrief.you': 'Du:',
  'scenario.debrief.wasSilent': 'geschwiegen',
  'scenario.debrief.decodeLabel': 'Mitgeschrieben:',
  'scenario.debrief.decodeLines': (right: number, total: number) =>
    `${right} von ${total} ${total === 1 ? 'Zeile' : 'Zeilen'} richtig`,
  'scenario.debrief.notDecoded': 'nicht mitgeschrieben',
  'scenario.debrief.whatHappened': 'Was war los?',
  'scenario.debrief.buildMismatch': 'Bausteine oder Auswahl passten nicht zur Musterlösung oben.',

  // Debriefing nach einem Checkride; <phrase> ist die englische Funk-Wendung, <note> der Zusatz zur Überschrift
  'scenario.checkrideDebrief.kicker': (label: string, seed: string) =>
    `Debriefing · Checkride ${label} · Mission #${seed}`,
  'scenario.checkrideDebrief.passed': '✓ Bestanden',
  'scenario.checkrideDebrief.failed': '✗ Nicht bestanden',
  /** `score` und `needed` sind fertig formatierte Prozentangaben. */
  'scenario.checkrideDebrief.result': (score: string, needed: string, noCritical: boolean) =>
    `Ergebnis ${score} – nötig ${needed}${noCritical ? ' und kein kritischer Fehler' : ''}.`,
  'scenario.checkrideDebrief.sayAgain': (count: number, deducted: number, each: number) =>
    `<phrase>„Say again“</phrase> ${count}× – ${deducted} ${deducted === 1 ? 'Prozentpunkt' : 'Prozentpunkte'} abgezogen (je ${each}).`,
  'scenario.checkrideDebrief.belowLimit': 'Das Ergebnis liegt unter der Grenze.',
  /** `ignored`: kritische Fehler entscheiden in diesem Checkride nicht. */
  'scenario.checkrideDebrief.criticalHeading': (ignored: boolean) =>
    ignored
      ? 'Kritische Fehler<note> – zählen in diesem Checkride nicht</note>'
      : 'Kritische Fehler',
  'scenario.checkrideDebrief.stepLabel': (step: number, stage: string) =>
    `Schritt ${step} · ${stage}:`,
  'scenario.checkrideDebrief.retry': '⟳ Neuer Versuch (neu gewürfelt)',
  'scenario.checkrideDebrief.stepsHeading': 'Schritt für Schritt',
  'scenario.checkrideDebrief.criticalStep': 'kritischer Schritt',
  'scenario.checkrideDebrief.notDecoded': '✗ Nicht mitgeschrieben',
  'scenario.checkrideDebrief.noAnswer': '✗ Keine Antwort',
} satisfies Area<'scenario'>
