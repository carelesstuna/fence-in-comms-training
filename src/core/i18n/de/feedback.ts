import type { Area } from '../area'
import { germanNumbers, joinList, quoted } from './format'

/** Ein Teil des Funkspruchs mit seiner Rolle: „hold short of runway two seven“ (Anweisung). */
const part = (text: string, role: string) => `„${text}“ (${role})`
/** Begründung als eigener Satz hinter der Meldung. */
const because = (why: string | undefined) => (why ? ` ${why}.` : '')

/**
 * Rückmeldungen und Aufgabentexte, die der Kern erzeugt (Bewertung, Übungsgeneratoren, Glossar).
 *
 * `said` ist das Gesagte, `text` der Wortlaut der Musterlösung, `role` der Anzeigename der Rolle. Beides steht in
 * „…“: Bei gesprochenen Funksprüchen schreibt die Anzeige Zahlen zwischen diesen Zeichen in Worte (speech/display.ts).
 */
export const feedback = {
  // Hinweise der Funkspruch-Bewertung (scoring/score.ts); `why` ist eine Begründung aus `feedback.why`
  /** `note`: Hinweis aus dem Inhalt, warum die Form nur geduldet ist. */
  'feedback.score.tolerated': (form: string, text: string, note?: string) =>
    `Gilt, aber nicht nach Vorschrift: „${form}“ – ${note ?? `vollständig heißt es „${text}“`}.`,
  'feedback.score.digitsSingly': (said: string, text: string) =>
    `Gilt, aber nicht nach Vorschrift: „${said}“ – im Funk sprichst du Ziffern einzeln: „${text}“.`,
  'feedback.score.wordsDropped': (words: readonly string[], text: string) =>
    `${quoted(words).join(', ')} weggelassen – gilt, vollständig heißt es „${text}“.`,
  'feedback.score.digitsTyped': (said: string, text: string) =>
    `In Ziffern getippt: „${said}“ – Zahlen tippst du in Worten, so wie du sie sprichst: „${text}“.`,
  'feedback.score.spellLetters': (said: string, text: string) =>
    `Fast: „${said}“ – im Funk buchstabierst du: „${text}“.`,
  /** `tolerance`: erlaubte Abweichung, falls es eine gibt. */
  'feedback.score.wrongValue': (said: string, text: string, tolerance?: number) =>
    `Falscher Wert: „${said}“ statt „${text}“${tolerance ? ` (Toleranz ±${tolerance})` : ''}.`,
  'feedback.score.wrongPart': (said: string, text: string, role: string) =>
    `Falscher Wert: „${said}“ statt ${part(text, role)}.`,
  'feedback.score.conflicting': (values: readonly string[]) =>
    `Widersprüchlicher Wert: „${values.join(', ')}“ – im Funk muss jeder Wert eindeutig sein.`,
  'feedback.score.almost': (said: string, text: string, role: string) =>
    `Fast: „${said}“ – richtig ist ${part(text, role)}.`,
  /** `words`: Wörter, die im sonst richtigen Teil fehlen. */
  'feedback.score.wordsMissing': (
    words: readonly string[],
    text: string,
    role: string,
    why?: string,
  ) =>
    `Fast: ${joinList(quoted(words))} ${words.length > 1 ? 'fehlen' : 'fehlt'}, der Rest stimmt – richtig ist ${part(text, role)}.${because(why)}`,
  /** `extra`: das zusätzliche Wort innerhalb von `said`, das den Sinn ändert. */
  'feedback.score.meaningChanged': (said: string, extra: string, text: string, role: string) =>
    `Fast: „${said}“ – „${extra}“ ändert den Sinn, richtig ist ${part(text, role)}.`,
  'feedback.score.missing': (critical: boolean, text: string, role: string, why?: string) =>
    `${critical ? 'Pflichtteil fehlt' : 'Es fehlt'}: ${part(text, role)}.${because(why)}`,
  'feedback.score.optionalWrong': (said: string, text: string, role: string) =>
    `Falsch: „${said}“ – richtig ist ${part(text, role)}. Weglassen darfst du diesen Teil, falsch sagen nicht.`,
  'feedback.score.misplacedOrder': (text: string, role: string) =>
    `${part(text, role)} steht an der falschen Stelle – erst wen du rufst, dann wer du bist.`,
  'feedback.score.misplacedCallsignEnd': (text: string, role: string) =>
    `${part(text, role)} gilt auch an dieser Stelle – beim Zurücklesen steht das eigene Rufzeichen aber meist am Ende.`,
  'feedback.score.misplacedCallsignStart': (text: string, role: string) =>
    `${part(text, role)} gilt auch an dieser Stelle – meist steht es hier vorn.`,
  'feedback.score.misplaced': (text: string, role: string) =>
    `${part(text, role)} steht an einer anderen Stelle als üblich.`,
  'feedback.score.misheard': (got: string, want: string) =>
    `Erkannt als „${got}“ – gemeint ist „${want}“, zählt trotzdem.`,
  'feedback.score.typo': (got: string, want: string) =>
    `Tippfehler: „${got}“ statt „${want}“ – zählt trotzdem.`,
  'feedback.score.oh': '„oh“ statt „zero“ – im Funk spricht man die Null „zero“.',
  'feedback.score.fillers': (words: readonly string[]) =>
    `Überflüssig: ${quoted(words).join(', ')} – im Funk gilt: so kurz wie möglich.`,
  /** Zusätzlich Gesagtes, je Stück eingeordnet: unnötig, falsch oder optional. */
  'feedback.score.extra': (
    said: readonly string[],
    kind: 'needless' | 'wrong' | 'optional',
    why: string,
  ) => {
    const label = { needless: 'unnötig', wrong: 'falsch', optional: 'optional' }[kind]
    return `Zusätzlich gesagt: ${quoted(said).join(', ')} – ${label}: ${why}.`
  },

  // Begründungen zu fehlenden Teilen (scoring/why.ts); ohne Punkt am Ende, den setzt die Meldung
  /** `side`: „left“, „right“ oder „center“. */
  'feedback.why.runwaySide': (side: string) =>
    `Bei Parallelbahnen zählt die Bahn samt „${side}“ – sonst weiß niemand, welche du meinst`,
  'feedback.why.holdShort': 'Eine Halteanweisung vor einer Piste liest du immer vollständig zurück',
  'feedback.why.runwayClearance':
    'Anweisungen für eine Piste (aufrollen, starten, landen, kreuzen) liest du immer zurück',
  'feedback.why.altimeter':
    'Den Höhenmesserwert liest du immer zurück – ein falsch eingestellter Höhenmesser fiele sonst nicht auf',
  'feedback.why.squawk': 'Den Squawk liest du immer zurück – so fällt ein Hörfehler sofort auf',
  'feedback.why.runwayNumber':
    'Die Pistennummer gehört dazu – so meinen alle sicher dieselbe Piste',
  'feedback.why.callsign':
    'Ohne Rufzeichen weiß niemand, wer spricht – auch beim Zurücklesen nicht',
  'feedback.why.addresseeTraffic':
    'Mit „… Traffic“ vorn wissen alle auf der Frequenz, für welchen Platz die Ansage gilt',
  'feedback.why.addressee': 'Erst wen du rufst – sonst fühlt sich niemand angesprochen',
  'feedback.why.placeAtEnd':
    'Der Platzname gehört auch ans Ende: Oft teilen sich mehrere Plätze eine Frequenz, und wer den Anfang verpasst hat, hört so, welcher gemeint ist',
  'feedback.why.intent': 'Wer hinter dir fliegt, weiß so, ob die Piste gleich wieder frei ist',
  /** `count`: wie viele Wörter neben dem Wert fehlen. */
  'feedback.why.valueWords': (count: number) =>
    `${count > 1 ? 'Die Wörter sagen' : 'Das Wort sagt'}, welcher Wert gemeint ist – eine Zahl allein könnte auch Höhe, Kurs, Frequenz oder Squawk sein`,

  // Begründungen zu zusätzlich Gesagtem (scoring/why.ts); ohne Punkt am Ende
  'feedback.why.extraOption':
    '„for the option“ gibt es nur mit Tower, der die Wahl genehmigt – ohne Tower sagst du selbst, was du vorhast („full stop“, „touch-and-go“)',
  'feedback.why.extraAdvise':
    'Das fordert alle zum Antworten auf und blockiert die Frequenz – das FAA AIM rät ausdrücklich davon ab; wer da ist, meldet sich von selbst',
  'feedback.why.extraActive': '„active runway“ sagt niemandem, welche Piste – immer die Nummer',
  'feedback.why.extraNumber': 'Eine Landereihenfolge („number two“) legt nur ein Tower fest',
  'feedback.why.extraIntentWrong': (intent: string) => `Die Lage verlangt „${intent}“`,
  'feedback.why.extraIntentOptional':
    'Deine Absicht darfst du ansagen, Pflicht ist sie in diesem Funkspruch nicht',
  'feedback.why.extraPlaceSelf': 'Den Platznamen sagst du vorn und am Ende je einmal',
  'feedback.why.extraPlaceStation':
    'Den Platznamen am Ende sagst du nur in Selbstansagen ohne Tower, wo sich oft mehrere Plätze eine Frequenz teilen – beim Lotsen reicht der Name vorn',
  'feedback.why.extraCallsign': 'Dein Rufzeichen sagst du einmal',
  'feedback.why.extraOther':
    'Das gehört nicht in diesen Funkspruch – im Funk gilt: so kurz wie möglich',

  // Hinweise zum Baukasten (drills/resolve.ts); Fehlendes, Füllwörter und Reihenfolge wie bei der Bewertung
  'feedback.build.notPart': (tile: string) => `Gehört nicht hinein: „${tile}“.`,
  'feedback.build.duplicate': (tile: string, text: string, role: string) =>
    `Doppelt: „${tile}“ – ${part(text, role)} kommt nur einmal vor.`,
  'feedback.build.skipped': (text: string, role: string) =>
    `Weggelassen (optional): ${part(text, role)}.`,

  // Kritische Fehler im Checkride (scoring/checkride.ts)
  'feedback.checkride.wrongFrequency': (station: string) => `Falsche Frequenz statt ${station}`,
  'feedback.checkride.criticalPart': (text: string) => `Pflichtteil fehlt oder falsch: „${text}“`,
  'feedback.checkride.noAnswer': 'Keine Antwort',
  'feedback.checkride.shouldBeSilent': 'Funkdisziplin: Hier wäre Schweigen richtig gewesen',
  'feedback.checkride.wasSilent': 'Pflichtmeldung fehlt – du hast geschwiegen',
  'feedback.checkride.callFaulty': 'Funkspruch fehlerhaft',

  // 9-Line und 5-Line (scoring/nineline.ts): was in die Zeile gehört und Platzhalter im Feld
  'feedback.nineLine.hintIp': 'Startpunkt des Anflugs',
  'feedback.nineLine.hintHeading': 'Kurs vom IP zum Ziel (missweisend) und Seite des Versatzes',
  'feedback.nineLine.hintDistance': 'vom IP zum Ziel in NM',
  'feedback.nineLine.hintElevation': 'Zielhöhe in ft MSL',
  'feedback.nineLine.hintTarget': 'was und wie viele',
  'feedback.nineLine.hintGrid': 'MGRS: Quadrat und Ziffern',
  'feedback.nineLine.hintMark': 'Art der Markierung, bei Laser der Code',
  'feedback.nineLine.hintFriendlies': 'Richtung und Abstand vom Ziel zu den Freunden (m)',
  'feedback.nineLine.hintEgress': 'wohin nach dem Angriff',
  'feedback.nineLine.hintAttackHeading': 'erlaubter Kurssektor beim Angriff, von – bis',
  'feedback.nineLine.hintLaserLine': 'Kurs vom Laser zum Ziel',
  'feedback.nineLine.hintTime': 'Uhrzeit des Einschlags',
  'feedback.nineLine.hintObserver': 'wer den Brief gibt',
  'feedback.nineLine.hintFriendlyGrid': 'MGRS der eigenen Leute',
  'feedback.nineLine.hintTargetFromFriendlies':
    'Richtung und Abstand von den Freunden zum Ziel (m)',
  'feedback.nineLine.hintSector': 'erlaubter Angriffssektor, von – bis',
  'feedback.nineLine.placeholderName': 'Name',
  'feedback.nineLine.placeholderHeadingSide': 'Kurs + Seite',
  'feedback.nineLine.placeholderFeet': 'Fuß',
  'feedback.nineLine.placeholderTarget': 'Was, wie viele',
  'feedback.nineLine.placeholderGrid': 'Quadrat + Ziffern',
  'feedback.nineLine.placeholderMark': 'Art (+ Code)',
  'feedback.nineLine.placeholderDirectionMeters': 'Richtung + Meter',
  'feedback.nineLine.placeholderDirection': 'Richtung',
  'feedback.nineLine.placeholderSector': 'von – bis',
  'feedback.nineLine.placeholderHeading': 'Kurs',
  'feedback.nineLine.placeholderTime': 'Uhrzeit',
  'feedback.nineLine.placeholderCallsign': 'Rufzeichen',

  // 9-Line und 5-Line: Hinweise zu einer falschen Zeile
  'feedback.nineLine.empty': 'Nichts eingetragen.',
  /** `want`/`got`: „left“ oder „right“, wie im Brief. */
  'feedback.nineLine.offsetBoth': (want: string) =>
    `Links und rechts zugleich – der Offset ist ${want}.`,
  'feedback.nineLine.offsetWrong': (want: string, got: string) => `Offset ${want}, nicht ${got}.`,
  'feedback.nineLine.offsetMissing': (want: string) => `Der Offset fehlt (${want}).`,
  'feedback.nineLine.headingExact': 'Kurse schreibt man genau ab – keine Toleranz.',
  'feedback.nineLine.distanceInMeters': 'Line 3 kommt in NM, nicht in Metern.',
  'feedback.nineLine.elevationSwapped':
    'Ein Zahlendreher in Line 4 – die Waffe rechnet mit der falschen Höhe.',
  'feedback.nineLine.elevationWrong':
    'Die Höhe in Line 4 stimmt nicht – die Waffe rechnet mit der falschen Höhe.',
  'feedback.nineLine.countWrong': (count: number) => `Die Anzahl stimmt nicht: ${count}.`,
  'feedback.nineLine.gridSwapped':
    'Ein Zahlendreher in der Koordinate – genau dafür gibt es den Readback.',
  'feedback.nineLine.gridDigitWrong':
    'Eine falsche Ziffer in der Koordinate – genau dafür gibt es den Readback.',
  'feedback.nineLine.gridSquareWrong': 'Die Ziffern stimmen, das Quadrat nicht.',
  /** `got`/`want`: Namen aus `feedback.nineLine.mark…`. */
  'feedback.nineLine.markWrong': (got: string, want: string) =>
    `Das ist ${got}, gesagt war ${want}.`,
  'feedback.nineLine.markLaser': 'Laser',
  'feedback.nineLine.markWp': 'Willie Pete (weißer Phosphor)',
  'feedback.nineLine.markIr': 'IR-Pointer (sparkle)',
  'feedback.nineLine.markNone': 'keine Markierung',
  'feedback.nineLine.laserCodeWrong': (want: string, got: string) =>
    `Der Laser-Code ist ${want}, nicht ${got}.`,
  'feedback.nineLine.laserCodeMissing': 'Bei Laser gehört der Code dazu.',
  /** `want`: Himmelsrichtung, wie im Brief („south“). */
  'feedback.nineLine.twoDirections': (want: string) =>
    `Zwei Richtungen – die Freunde stehen ${want}.`,
  'feedback.nineLine.twoDistances': (meters: number) => `Zwei Abstände – richtig ist ${meters} m.`,
  'feedback.nineLine.oppositeDirection':
    'Genau die Gegenrichtung – die Richtung zeigt vom Ziel zu den Freunden.',
  'feedback.nineLine.distanceIs': (meters: number) => `Abstand: ${meters} m.`,
  'feedback.nineLine.directionIs': (want: string) => `Richtung: ${want}.`,
  'feedback.nineLine.sectorIncomplete': 'Zwei Kurse: von – bis.',
  'feedback.nineLine.sectorReversed': 'Verdreht: Der Sektor geht im Uhrzeigersinn von – bis.',

  // Aufträge, wenn der Inhalt keinen eigenen nennt (drills/resolve.ts)
  'feedback.task.react': 'Was tust du jetzt?',
  'feedback.task.ownCall': 'Du bist dran. Was funkst du?',
  'feedback.task.cloze': 'Fülle die Lücken im Funkspruch.',
  'feedback.task.build': 'Bring die Bausteine in die richtige Reihenfolge.',
  'feedback.task.nineLine': 'Schreib den 9-Line Zeile für Zeile mit.',
  'feedback.task.fiveLine': 'Schreib den 5-Line mit.',
  /** Sprecher eines eigenen Funkspruchs in der Reihenfolge-Übung. */
  'feedback.task.you': 'Du',
  /** `note`: Erklärung des Teils aus dem Inhalt. */
  'feedback.task.optionalReadback': (note?: string) =>
    `Darfst du zurücklesen, musst du aber nicht.${note ? ` ${note}` : ''}`,

  // Musterlösung als Text (drills/solution.ts)
  'feedback.solution.silence': 'Nichts sagen.',
  /** Feld eines Formulars oder Zeile eines 9-Line; ohne Wert ein Strich. */
  'feedback.solution.field': (label: string, value?: string) => `${label}: ${value ?? '–'}`,
  'feedback.solution.readback': (text: string) => `Readback: ${text}`,
  /** Die beiden Wortlaute, an denen eine Erklärung als bloße Wiederholung der Lösung erkannt wird. */
  'feedback.solution.answerIs': (answer: string) => `Richtig ist: **${answer}**`,
  'feedback.solution.answer': (answer: string) => `Richtig: ${answer}`,
  'feedback.solution.neutralTitle': 'Auf der Frequenz',

  // Erklärung unter der Korrektur einer Gegenstelle (drills/gegenstelle.ts)
  'feedback.correction.continue':
    '„continue“: weiterfliegen, aber nicht auslösen – „cleared hot“ gibt es erst auf einen sauberen IN-Call.',
  'feedback.correction.needles':
    '„disregard needles“: Deine Meldung passt nicht zu dem, was das Radar sieht – auf die Nadeln ist kein Verlass.',
  'feedback.correction.negative':
    'Die Gegenstelle korrigiert deinen Readback. Im echten Funk liest du den Teil jetzt richtig zurück.',
  'feedback.correction.sayAgain':
    'Die Gegenstelle bestätigt nicht, was falsch war oder fehlte. Im echten Funk sagst du den Funkspruch jetzt noch einmal.',

  // Gewürfelte Übungen (drills/generators.ts): Buchstabieralphabet
  'feedback.generated.letterToWord': (letter: string) =>
    `Wie heißt **${letter}** im Buchstabieralphabet (ICAO/NATO)?`,
  'feedback.generated.letterToWordExplain': (letter: string, word: string, say: string) =>
    `${letter} = **${word}** – gesprochen etwa „${say}“. Die anderen Wörter stammen aus älteren oder anderen Buchstabiertafeln.`,
  'feedback.generated.wordToLetter': (word: string) => `Welcher Buchstabe ist **${word}**?`,
  'feedback.generated.wordToLetterExplain': (word: string, letter: string) =>
    `**${word}** steht für ${letter}.`,
  'feedback.generated.spellIcao': (code: string, airfield: string) =>
    `Buchstabiere **${code}** – den ICAO-Code von ${airfield}.`,
  'feedback.generated.spellCallsign': (word: string, callsign: string) =>
    `Buchstabiere **${word}** – das Rufzeichen ${callsign}.`,
  'feedback.generated.spellPlaceholder': 'z. B. alfa bravo …',
  'feedback.generated.spellHint': (count: number) => `${count} Wörter, mit Leerzeichen getrennt.`,

  // Gewürfelte Übungen: Zahlen sprechen und hören; `label` und `rule` kommen aus `feedback.number`
  'feedback.generated.numberToSpoken': (label: string) => `Wie sagst du **${label}** im Funk?`,
  'feedback.generated.spokenToNumber': (spoken: string) =>
    `Du hörst: „${spoken}“. Welcher Wert ist gemeint?`,
  /** `written`: Wert in englischer Schreibweise. */
  'feedback.generated.spokenToNumberExplain': (rule: string, written: string) =>
    `${rule} Gemeint ist **${germanNumbers(written)}**.`,

  // Gewürfelte Übungen: Laser-Code, Koordinate, Position im Flight
  'feedback.generated.laserCode': 'Welcher Laser-Code ist **gültig**?',
  'feedback.generated.laserCodeExplain': (code: string) =>
    `Gültig sind vierstellige Codes mit 1 vorn, 1–7 an zweiter und 1–8 an dritter und vierter Stelle (1111–1788). Eine 0 oder 9 gibt es nicht. **${code}** passt.`,
  'feedback.generated.grid': (spoken: string) =>
    `Line 6 kommt: „${spoken}“. Schreib die Koordinate auf.`,
  'feedback.generated.gridPlaceholder': 'Quadrat und Ziffern',
  'feedback.generated.gridHint': 'Zwei Buchstaben, dann acht Ziffern.',
  'feedback.generated.gridExplain': (answer: string) =>
    `Richtig ist: **${answer}** – zwei Buchstaben für das 100-km-Quadrat, dann vier Ziffern Rechtswert und vier Ziffern Hochwert (10 m genau).`,
  'feedback.generated.flightPosition': (written: string, spoken: string) =>
    `Im Funk meldet sich **${written}** („${spoken}“). Welche Rolle hat dieser Pilot?`,
  'feedback.generated.flightLead': 'Flight Lead',
  'feedback.generated.flightLeadWingman': 'Wingman des Flight Leads',
  'feedback.generated.elementLead': 'Element Lead',
  'feedback.generated.elementLeadWingman': 'Wingman des Element Leads',
  /** `flight`: Name und Nummer des Flights („Colt 4“), `position`: 1 bis 4. */
  'feedback.generated.flightPositionExplain': (flight: string, position: number) => {
    const roles = [
      'Nummer 1 führt den ganzen Flight und spricht in der Regel für ihn.',
      'Nummer 2 fliegt beim Flight Lead – im Briefing „Dash 2“ genannt.',
      'Nummer 3 führt das zweite Element (3 und 4) und ist Stellvertreter des Leads.',
      'Nummer 4 fliegt beim Element Lead.',
    ]
    return `Die erste Zahl ist der Flight (${flight}), die zweite die Position darin. ${roles[position - 1]}`
  },

  // Zahlenarten der gewürfelten Übungen: Wert in der Aufgabe und Sprechregel. Werte in englischer Schreibweise.
  'feedback.number.heading': (heading: string) => `Kurs ${heading}°`,
  'feedback.number.headingRule':
    'Kurse immer dreistellig und Ziffer für Ziffer – auch mit führender Null.',
  'feedback.number.altitude': (feet: string) => `Höhe ${germanNumbers(feet)} ft (an ATC)`,
  'feedback.number.altitudeRule':
    'Bei ATC: Tausender Ziffer für Ziffer plus „thousand“, Hunderter als „hundred“: one five thousand five hundred. ' +
    'Oberhalb der Übergangshöhe (USA: 18.000 ft, in Europa meist viel tiefer) nennt man Flight Levels. ' +
    '(„angels“ ist Brevity für AWACS und GCI, und Höhen von Kontakten nennt der AWACS als ganze Zahl – Modul E1.)',
  /** `feet`: Höhe in Fuß, volle Tausender. */
  'feedback.number.angels': (feet: string) => `Höhe ${germanNumbers(feet)} ft als Angels`,
  'feedback.number.angelsRule': '„Angels“ heißt schon „Tausend Fuß“ – danach nur noch die Ziffern.',
  'feedback.number.frequency': (frequency: string) => `Frequenz ${germanNumbers(frequency)}`,
  'feedback.number.frequencyRule':
    'Frequenzen Ziffer für Ziffer, das Komma als „point“ (ICAO: „decimal“).',
  'feedback.number.altimeter': (inHg: string) => `Höhenmesser ${germanNumbers(inHg)} inHg`,
  'feedback.number.altimeterRule': 'Den Höhenmesser (inHg) sagt man als vier Ziffern ohne „point“.',
  'feedback.number.fuel': (thousandPounds: string) =>
    `Treibstoff ${germanNumbers(thousandPounds)} (Tausend Pfund) als Fuel State`,
  'feedback.number.fuelRule':
    'Fuel State in Tausend Pfund mit einer Nachkommastelle: state five point eight = 5.800 lbs.',
  'feedback.number.time': (hours: string, minutes: string) => `Uhrzeit ${hours}:${minutes} (UTC)`,
  'feedback.number.timeRule': 'Uhrzeiten vierstellig, Ziffer für Ziffer; „Zulu“ heißt UTC.',
  'feedback.number.runway': (runway: string) => `Piste ${runway}`,
  'feedback.number.runwayRule': 'Pistenbezeichnungen Ziffer für Ziffer, dann left/right/center.',
  'feedback.number.laserCode': (code: string) => `Laser-Code ${code}`,
  'feedback.number.laserCodeRule':
    'Laser-Codes Ziffer für Ziffer: erste Ziffer 1, zweite 1–7, dritte und vierte 1–8.',
  'feedback.number.elevation': (feet: string) => `Zielhöhe ${feet} ft (Line 4)`,
  'feedback.number.elevationRule':
    'Die Zielhöhe in Line 4 Ziffer für Ziffer und in Fuß – ein Zahlendreher landet direkt in der Waffe (⚠ Sprechform nicht aus der JP 3-09.3 belegt).',
  'feedback.number.distance': (nm: string) => `Distanz ${germanNumbers(nm)} NM (Line 3)`,
  'feedback.number.distanceRule':
    'Distanzen in NM Ziffer für Ziffer, mit „point“ vor der Nachkommastelle.',
  'feedback.number.grid': (grid: string) => `Koordinate ${grid} (Line 6)`,
  'feedback.number.gridRule':
    'MGRS: das Quadrat im Buchstabieralphabet, dann jede Ziffer einzeln – ohne Pause dazwischen.',

  // Gruppen der Brevity-Codes (glossary/glossary.ts) und „Mehr dazu“ (glossary/more.ts)
  'feedback.brevity.identity': 'Identität & ROE',
  'feedback.brevity.requests': 'Anfragen & Formate',
  'feedback.brevity.visual': 'Sicht & Kontakt',
  'feedback.brevity.sensors': 'Sensoren & Störung',
  'feedback.brevity.weapons': 'Waffen',
  'feedback.brevity.fuel': 'Treibstoff & Waffenstand',
  'feedback.brevity.maneuver': 'Manöver & Tempo',
  'feedback.brevity.aspect': 'Aspekt',
  'feedback.brevity.flow': 'Navigation & Ablauf',
  'feedback.brevity.picture': 'Lagebild & Gruppen',
  'feedback.brevity.control': 'Kontrolle & Systeme',
  'feedback.brevity.groupLink': (group: string) => `Brevity-Gruppe ${group}`,

  // Zitierte Funksprüche ohne genannte Station (audio/quoted.ts)
  'feedback.quoted.unknownSpeaker': 'Gegenstelle',

  // Platzhalter-Werte in Lage- und Erklärtexten (random/)
  'feedback.scene.casArea': 'Einsatzraum',
  'feedback.scene.terrainFlat': 'flaches Gelände',
  'feedback.scene.terrainHills': 'Hügelland',
  'feedback.scene.terrainMountains': 'Gebirge',
  'feedback.scene.day': 'Tag',
  'feedback.scene.night': 'Nacht',
  'feedback.scene.miles': 'Meilen',
  'feedback.scene.formFaa': 'US-Form (FAA)',
  'feedback.scene.formIcao': 'ICAO-Form',
  'feedback.scene.formFaaByProfile':
    'US-Form (FAA; laut Profil-Einstellung, real wäre an diesem Platz ICAO üblich)',
  'feedback.scene.formIcaoByProfile':
    'ICAO-Form (laut Profil-Einstellung, real wäre an diesem Platz die US-Form üblich)',

  // Funkgerät: eingestellter Kanal (scoring/tune.ts); `freq` fehlt, wenn dort niemand ist
  'feedback.tune.channel': (channel: string, freq?: string) =>
    `Kanal ${channel}${freq === undefined ? '' : ` · ${freq}`}`,

  // Lernweg und Checkride-Voraussetzungen (progress/progress.ts)
  'feedback.path.recommendedLater': 'später empfohlen',
  /** `codes`: Kürzel der Module davor („4“, „E1“). */
  'feedback.path.recommendedAfter': (codes: readonly string[]) =>
    `empfohlen nach Modul ${joinList(codes)}`,
  'feedback.path.needsRank': (rank: string) => `Dienstgrad ${rank}`,
  'feedback.path.needsXp': (needed: number, have: number) => `${needed} XP (du hast ${have})`,
  'feedback.path.needsModule': (code: string, title: string) => `Modul ${code}: ${title}`,
  'feedback.path.needsLesson': (title: string) => `Lektion „${title}“`,

  // Seitentitel (page-title.ts)
  /** `page`: Name der Seite, `app`: Name der App. */
  'feedback.title.withApp': (page: string, app: string) => `${page} – ${app}`,
  'feedback.title.path': 'Ausbildungsweg',
  'feedback.title.start': 'Einstieg',
  'feedback.title.hangar': 'Hangar-Wissen',
  'feedback.title.topics': 'Wissen',
  'feedback.title.progress': 'Fortschritt',
  'feedback.title.settings': 'Einstellungen',
  'feedback.title.glossary': 'Glossar',
  'feedback.title.daily': 'Funk-Drill des Tages',
  'feedback.title.mistakes': 'Zum Nacharbeiten',
  'feedback.title.demo': 'Demo-Modus',
  'feedback.title.licenses': 'Lizenzen und rechtliche Hinweise',
  'feedback.title.drill': 'Übung',
  'feedback.title.scenario': 'Szenario',
  'feedback.title.lesson': 'Lektion',
  /** `module` bzw. `rank` fehlt, wenn die Adresse keinen bekannten nennt. */
  'feedback.title.placement': (module?: string) =>
    module ? `Einstufungstest: ${module}` : 'Einstufungstest',
  'feedback.title.exam': (module?: string) => (module ? `Modulprüfung: ${module}` : 'Modulprüfung'),
  'feedback.title.checkride': (rank?: string) => (rank ? `Checkride: ${rank}` : 'Checkride'),

  // Schriftgröße (display.ts)
  'feedback.fontScale.standard': 'Standard',
  'feedback.fontScale.larger': 'Größer',
  'feedback.fontScale.large': 'Groß',
  'feedback.fontScale.veryLarge': 'Sehr groß',
  'feedback.fontScale.percent': (percent: number) => `${String(percent).replace('.', ',')} %`,

  // Schwierigkeit der Funkübungen mit Ton (audio/reveal.ts)
  'feedback.difficulty.easy': 'Einfach',
  'feedback.difficulty.easyText': 'Der Text steht sofort da – mitlesen und abspielen.',
  'feedback.difficulty.medium': 'Mittel',
  'feedback.difficulty.mediumText': (seconds: number) =>
    `Der Text erscheint beim Abspielen Wort für Wort und ist ${seconds} Sekunden nach dem Ende wieder weg.`,
  'feedback.difficulty.hard': 'Schwer',
  'feedback.difficulty.hardText': 'Nur hören: Den Text siehst du erst, wenn du geantwortet hast.',

  // Sprechen: Tastennamen, Hinweis zur Sprechtaste, verworfene Aufnahmen, Mikrofone (keys.ts, speech/)
  'feedback.key.space': 'Leertaste',
  'feedback.key.controlLeft': 'Strg links',
  'feedback.key.controlRight': 'Strg rechts',
  'feedback.key.altLeft': 'Alt',
  'feedback.key.altRight': 'Alt Gr',
  'feedback.key.shiftLeft': 'Umschalt links',
  'feedback.key.shiftRight': 'Umschalt rechts',
  'feedback.key.capsLock': 'Feststelltaste',
  'feedback.key.tab': 'Tab',
  'feedback.key.enter': 'Eingabe',
  'feedback.key.backquote': 'Zirkumflex (^)',
  'feedback.key.numpad': (key: string) => `Ziffernblock ${key}`,
  'feedback.key.pttIsSpace': 'Knöpfe löst du dabei mit Enter aus – die Leertaste gehört dem Funk.',
  'feedback.key.pttIsEnter': 'Knöpfe löst du dabei mit der Leertaste aus – Enter gehört dem Funk.',
  'feedback.speech.tooShort':
    'Zu kurz – halte die Sprechtaste, bis das letzte Wort gesprochen ist.',
  'feedback.speech.tooQuiet':
    'Nichts zu hören – ist das richtige Mikrofon gewählt und nicht stummgeschaltet?',
  'feedback.speech.empty': 'Nichts erkannt – bitte noch einmal deutlich sprechen.',
  'feedback.speech.microphone': (n: number) => `Mikrofon ${n}`,
} satisfies Area<'feedback'>
