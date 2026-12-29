import type { Area } from '../area'

/** Skizzen und Karten: Beschriftungen, Bedienhinweise, Legenden. */
export const sketch = {
  // Gemeinsam: angeheftete Erklärung, neu würfeln, eigenes Flugzeug in den Skizzen
  'sketch.pinned': 'angeheftet',
  'sketch.reroll': '⟳ Neu würfeln',
  'sketch.otherAirfield': '⟳ Anderer Platz',
  'sketch.you': 'du',
  'sketch.radioLabel': 'Funk:',

  // Platzrunden-Schema: Namen der Stellen (deutscher Fachbegriff, ICAO)
  'sketch.pattern.name.parking': 'Abstellplatz',
  'sketch.pattern.name.taxi': 'Rollen',
  'sketch.pattern.name.holdshort': 'Rollhalt vor der Piste',
  'sketch.pattern.name.runway': 'Startposition',
  'sketch.pattern.name.upwind': 'Abflug',
  'sketch.pattern.name.crosswind': 'Querabflug',
  'sketch.pattern.name.downwind': 'Gegenanflug',
  'sketch.pattern.name.base': 'Queranflug',
  'sketch.pattern.name.final': 'Endanflug',
  'sketch.pattern.name.landed': 'Ausrollen',
  'sketch.pattern.name.clear': 'Piste verlassen',
  'sketch.pattern.name.entry': 'Einflug in die Platzrunde',
  'sketch.pattern.name.inbound': 'Anflug zum Platz',
  'sketch.pattern.name.initial': 'Initial',
  'sketch.pattern.name.break': 'Break',
  'sketch.pattern.name.closed': 'Closed',

  // Platzrunden-Schema: Lage der Stellen ohne Fachbegriff (Bildschirmleser, wenn die Beschriftung ausgeblendet ist)
  'sketch.pattern.where.parking': 'Abstellfläche neben der Piste',
  'sketch.pattern.where.taxi': 'Rollweg parallel zur Piste',
  'sketch.pattern.where.holdshort': 'Haltelinie vor dem Pistenanfang',
  'sketch.pattern.where.runway': 'Pistenanfang, auf der Mittellinie',
  'sketch.pattern.where.upwind': 'hinter dem Pistenende, in Startrichtung',
  'sketch.pattern.where.crosswind': 'quer zur Piste, hinter dem Pistenende',
  'sketch.pattern.where.downwind': 'parallel zur Piste, entgegen der Landerichtung',
  'sketch.pattern.where.base': 'quer zur Piste, vor dem Pistenanfang',
  'sketch.pattern.where.final': 'verlängerte Pistenachse vor der Schwelle',
  'sketch.pattern.where.landed': 'auf der Piste, hinter der Schwelle',
  'sketch.pattern.where.clear': 'Abrollweg neben der Piste',
  'sketch.pattern.where.entry': 'schräger Pfeil von außen auf die Runde zu',
  'sketch.pattern.where.inbound': 'langer Pfeil vom Rand',
  'sketch.pattern.where.initial': 'verlängerte Pistenachse weit vor der Schwelle',
  'sketch.pattern.where.break': 'Halbkreis über der Piste',
  'sketch.pattern.where.closed': 'Halbkreis hinter dem Pistenende',
  'sketch.pattern.where.baseOverhead': 'Halbkreis vor dem Pistenanfang',

  // Platzrunden-Schema: Zeichnung und Erklärkärtchen
  'sketch.pattern.label': (airfield: string, runway: string, overhead: boolean, left: boolean) =>
    `Platzrunde ${airfield}, Piste ${runway}, ${
      overhead
        ? `Overhead-Runde, Kurven nach ${left ? 'links' : 'rechts'}`
        : left
          ? 'Linksrunde'
          : 'Rechtsrunde'
    }`,
  'sketch.pattern.spot': (de: string, en: string) => `${de} (${en})`,
  'sketch.pattern.altitude': (altitude: string) => `Höhe: <value>${altitude}</value>`,
  'sketch.pattern.example': (byAtc: boolean) => `Beispiel · ${byAtc ? 'Lotse' : 'du'}`,
  'sketch.pattern.practice': 'Praxis, kein fester Wortlaut.',
  'sketch.pattern.radio': 'Funk',
  'sketch.pattern.hint':
    'Fahr mit der Maus über einen Abschnitt der Runde oder tippe ihn an. Mit Tab und Enter geht es auch per Tastatur.',
  'sketch.pattern.exampleHint': 'Farbige Teile antippen: Was sagen sie aus?',

  // Platz- und Anflugkarte
  'sketch.chart.airportLabel': (name: string) => `Platzkarte ${name}`,
  'sketch.chart.approachLabel': (name: string) => `Anflugkarte ${name}`,
  'sketch.chart.iafLabel': (altitude: string) => `Initial Approach Fix (IAF), ${altitude} ft`,
  'sketch.chart.noElevation':
    'Platzhöhe fehlt in den Flugplatzdaten – Höhen sind als Höhe über Platz zu lesen.',
  'sketch.chart.caption': (airport: boolean, name: string, realFreqs: boolean) =>
    `${airport ? 'Platzkarte' : 'Anflugkarte'} ${name} – schematisch, Frequenzen ${realFreqs ? 'laut echtem AIP' : 'aus Sim und Comm Plan'}.`,
  'sketch.chart.exploreHint': 'Fahr über die blauen Punkte oder tippe:',

  // Erklärkärtchen zur Platzkarte; <v> ist ein Wert wie auf der Karte, <b> derselbe fett
  'sketch.chartNote.radio.title': 'Funkblock',
  'sketch.chartNote.radio.body':
    'Ground für alles am Boden, der Tower (fett) für Start und Landung, ATIS für Wetter und aktive Bahn.',
  'sketch.chartNote.runways.title': (count: number) => (count > 1 ? 'Bahnen' : 'Bahn'),
  'sketch.chartNote.runways.body': (v: {
    list: string
    a: string
    aCourse: string
    b: string
    bCourse: string
    parallel: boolean
  }) =>
    `<v>${v.list}</v> – jedes Bahnende trägt seinen magnetischen Kurs in Zehnergrad: <v>${v.a}</v> heißt etwa ${v.aCourse}°, das Gegenende <v>${v.b}</v> etwa ${v.bCourse}°.${
      v.parallel
        ? ' L und R unterscheiden parallele Bahnen – links und rechts, in Landerichtung gesehen.'
        : ''
    }`,
  'sketch.chartNote.taxi.title': 'Rollweg und Vorfeld',
  'sketch.chartNote.taxi.body': (taxiways: string, runway: string) =>
    `<v>${taxiways}</v> zwischen Vorfeld (APRON) und Bahn <v>${runway}</v> – genau diese Namen nennt Ground in der Rollfreigabe.`,
  'sketch.chartNote.taxi.none':
    'Vom Vorfeld (APRON) zur Bahn. Echte Platzkarten schreiben an jeden Rollweg einen Buchstaben, und genau die nennt Ground in der Rollfreigabe („taxi via Alfa …“). Diese Lernkarte zeigt nur den Hauptrollweg.',
  'sketch.chartNote.taxiway': (name: string) => `Rollweg ${name}`,
  'sketch.chartNote.elevation.title': (tacan: boolean) =>
    tacan ? 'Platzhöhe und TACAN' : 'Platzhöhe',
  'sketch.chartNote.elevation.body': (elevation: string, tacan?: string) =>
    `ELEV <v>${elevation}</v>: die Höhe des Platzes in Fuß über dem Meer.${
      tacan
        ? ` TACAN <v>${tacan}</v>: der Kanal, über den du Peilung und Entfernung zum Platz bekommst.`
        : ''
    }`,

  // Erklärkärtchen zur Anflugkarte
  'sketch.chartNote.headNav.title': 'Kopf: Navigationshilfe',
  'sketch.chartNote.headNav.body': (navaid: string, course: string, decisionAltitude: boolean) =>
    `Womit du anfliegst: <v>${navaid}</v>. Darunter der Endanflugkurs <v>${course}°</v>, der FAF, die ${
      decisionAltitude ? 'Entscheidungshöhe' : 'Sinkflugmindesthöhe'
    } und die Platzhöhe – alles, was du vor dem Anflug einmal durchgehst.`,
  'sketch.chartNote.headMissed.title': 'Kopf: Fehlanflug',
  'sketch.chartNote.headMissed.body': (missed: string, altitude: string) =>
    `Was du tust, wenn die Landung nicht klappt – als Text, damit du es vorher liest: <v>${missed}</v> Kurz: steigen auf <v>${altitude}</v>, dann in die Warteschleife an dem Punkt, den der Text nennt.`,
  'sketch.chartNote.headFreqs.title': 'Kopf: Frequenzen',
  'sketch.chartNote.headFreqs.body':
    'In der Reihenfolge, in der du sie im Anflug brauchst. Der Tower ist fett: Er gibt dir die Landefreigabe.',
  'sketch.chartNote.plan.title': 'Draufsicht',
  'sketch.chartNote.plan.body': (v: {
    iafFix?: string
    iafAlt: string
    iafNm: number
    fafFix?: string
    fafNm: number
    course: string
  }) =>
    `Der Weg von oben: Einflugpunkt IAF (Dreieck)${v.iafFix ? ` <v>${v.iafFix}</v>` : ''} in <v>${v.iafAlt}</v>, ${v.iafNm} NM vor der Bahn, dann der FAF (Malteserkreuz)${
      v.fafFix ? ` <v>${v.fafFix}</v>` : ''
    } bei <v>${v.fafNm} NM</v> auf Kurs <v>${v.course}°</v>. Gestrichelt der Fehlanflug.`,
  'sketch.chartNote.msa.title': 'MSA-Kreis',
  'sketch.chartNote.msa.body': (msa: string) =>
    `Mindesthöhe für Notfälle: Mit <v>${msa}</v> bist du im Umkreis von 25 NM mindestens 1.000 ft über allen Hindernissen.`,
  'sketch.chartNote.profile.title': 'Profil',
  'sketch.chartNote.profile.body': (v: {
    fafAlt: string
    descent: 'glidepath3' | 'ils' | 'mda'
    runway: string
    approach: string
    tower: string
  }) =>
    `Der Anflug von der Seite: in <v>${v.fafAlt}</v> bis zum FAF, dann ${
      v.descent === 'glidepath3'
        ? `auf dem 3°-Gleitpfad hinunter zur Bahn ${v.runway}`
        : v.descent === 'ils'
          ? `auf dem Gleitpfad des ILS hinunter zur Bahn ${v.runway}`
          : `im Sinkflug auf die MDA und erst mit Sicht auf die Bahn ${v.runway} tiefer`
    }. Ungefähr am FAF wechselst du von Approach (<v>${v.approach}</v>) zum Tower (<b>${v.tower}</b>).`,
  'sketch.chartNote.minima.title': 'Minima',
  'sketch.chartNote.minima.body': (v: {
    label: string
    minimum: string
    aboveField?: string
    visibility: string
    decisionAltitude: boolean
  }) =>
    `Kategorie D (Kampfjets): ${v.label} <v>${v.minimum}</v>${v.aboveField !== undefined ? ` (${v.aboveField} ft über dem Platz)` : ''}, Sicht <v>${v.visibility} SM</v>. ${
      v.decisionAltitude
        ? 'Hast du an der DA die nötigen Sichtmerkmale der Bahn nicht, fliegst du den Fehlanflug.'
        : 'Tiefer als die MDA geht es nur mit Sicht auf die Bahn – sonst fliegst du den Fehlanflug.'
    }`,

  // Szenario-Skizze des Flugplatzes
  'sketch.airfield.label': (name: string) => `Schematische Skizze ${name}`,

  // Kneeboard und Fundort
  'sketch.where.title': 'Wo steht das?',
  'sketch.kneeboard.showChart': 'Karte anzeigen',
  'sketch.kneeboard.hideChart': 'Karte ausblenden',

  // Musterdokumente (::muster)
  'sketch.sampleDoc.caption': (title: string) =>
    `${title} – gewürfeltes Beispiel, kein echtes Dokument.`,
  'sketch.sampleDoc.showHints': 'Erklärungen an',
  'sketch.sampleDoc.hideHints': 'Erklärungen aus',

  // Feste Skizzen (::sketch): Bildunterschriften
  'sketch.caption.bullseye':
    'Eine Meldung für alle: Peilung und Entfernung vom Bullseye. Von A und B aus (gestrichelt) hätte der Kontakt für jeden andere Zahlen.',
  'sketch.caption.fromTo':
    'Die Bullseye-Peilung zeigt vom Bullseye weg. Zum Bullseye hin fliegst du den Gegenkurs: 300 − 180 = 120.',
  'sketch.caption.variation':
    'Derselbe Strahl, zwei Bezugsrichtungen. Grau misst das Lineal der Karte, grün meint der Funk. Die Entfernung ändert sich nicht.',
  'sketch.caption.clock':
    'Die Uhr des Lotsen: 12 Uhr ist dein Weg über Grund, so wie das Radar ihn sieht. Hältst du gegen Wind von links vor, zeigt deine Nase etwas nach links – der Verkehr steht für dich dann etwas weiter rechts, als die Zahl sagt.',
  'sketch.caption.lightSignals':
    'Die Lichtkanone des Towers: ein enger Strahl in Grün, Rot oder Weiß, als Dauerlicht (durchgezogener Ring) oder blinkend (gestrichelter Ring). Er trifft nur, wen der Lotse anpeilt – und nur, wer gerade zum Tower schaut. Bedeutungen nach FAA AIM 4-3-13.',
  'sketch.caption.tankerBoom':
    'Ein Boom-Tanker von oben. Links warten die Wingmen, hinter dem Boom die Wartestellung (in Wirklichkeit auch etwas tiefer), darunter der Kontakt, rechts sammelt sich, wer fertig ist. Nicht maßstabsgetreu.',
  'sketch.caption.tankerKorb':
    'Ein Korb-Tanker mit zwei Behältern unter den Flügeln, von oben. Zwei Receiver tanken gleichzeitig; links wird gewartet, rechts gesammelt. Nicht maßstabsgetreu.',
  'sketch.caption.carrierCase1':
    'Case I von oben: Der Flight kommt über das Initial rechts am Schiff vorbei, bricht vor dem Bug nach links und fliegt die Runde gegen die BRC zurück. Die schräge Landebahn zeigt etwa 10 Grad nach links. Nicht maßstabsgetreu.',
  'sketch.caption.carrierCase3':
    'Case III im Seitenprofil: vom Marshal-Stack hinter dem Schiff über Platform und 1.200 ft bis auf den Gleitpfad. Unten die Entfernung zum Schiff in NM. Nicht maßstabsgetreu.',

  'sketch.caption.intercept':
    'Ein Abfang von oben: Die Jäger kommen von hinten, Two bleibt als Deckung, der Lead geht links neben das Flugzeug und gibt von schräg vorn Zeichen. Nicht maßstabsgetreu.',

  // Bullseye: ein Kontakt, zwei Jäger
  'sketch.bullseye.label':
    'Skizze: ein Kontakt bei bullseye 045/40 und zwei Jäger an verschiedenen Orten',
  'sketch.bullseye.from': (fighter: string, braa: string) => `von ${fighter}: ${braa}`,
  'sketch.bullseye.contact': 'Kontakt',
  'sketch.bullseye.note': '„bullseye 045/40“ – gilt für A und B',

  // Bullseye: vom Bullseye zu dir und zurück
  'sketch.fromTo.label': 'Skizze: eigene Position bullseye 300/40, Kurs zum Bullseye 120',
  'sketch.fromTo.position': 'deine Position: bullseye 300/40',
  'sketch.fromTo.back': 'zum Bullseye: Gegenkurs 120',

  // Missweisung
  'sketch.variation.label': (east: boolean) => `Skizze: Missweisung 10° ${east ? 'Ost' : 'West'}`,
  'sketch.variation.title': (east: boolean) => `Missweisung 10° ${east ? 'Ost' : 'West'}`,
  'sketch.variation.trueNorth': 'rechtweisend',
  'sketch.variation.trueNorthUse': 'Karte, Lineal',
  'sketch.variation.magneticNorth': 'magnetisch',
  'sketch.variation.magneticNorthUse': 'Kompass, Funk',
  'sketch.variation.sum': (east: boolean, ruler: string, radio: string) =>
    `Lineal ${ruler} ${east ? '−' : '+'} 10 = Funk ${radio}`,

  // Uhr des Lotsen
  'sketch.clock.label':
    'Skizze: Uhrzeit-Richtungen um das eigene Flugzeug, Verkehr bei zwei Uhr, Nase mit Vorhaltewinkel links vom Weg über Grund',
  'sketch.clock.track': 'Weg über Grund',
  'sketch.clock.nose': 'Nase',
  'sketch.clock.wind': 'Wind',

  // Lichtsignale des Towers
  'sketch.light.label': (inAir: boolean, signal: string) =>
    `Skizze: Der Tower richtet die Lichtkanone auf dein Flugzeug ${inAir ? 'in der Luft' : 'am Boden'}, Signal ${signal}`,
  'sketch.light.labelNone':
    'Skizze: Tower mit Lichtkanone, dein Flugzeug, noch kein Signal gewählt',
  'sketch.light.choose': 'wähle unten ein Signal',
  'sketch.light.whereGroup': 'Wo bist du?',
  'sketch.light.youAre': 'Du bist',
  'sketch.light.inAir': 'in der Luft',
  'sketch.light.onGround': 'am Boden',
  'sketch.light.signals': 'Lichtsignale',
  'sketch.light.here': (inAir: boolean) => (inAir ? 'In der Luft:' : 'Am Boden:'),
  'sketch.light.there': (inAir: boolean, meaning: string) =>
    `${inAir ? 'In der Luft' : 'Am Boden'}: ${meaning}`,
  'sketch.light.hint':
    'Fahr mit der Maus über ein Signal oder tippe es an. Oben wählst du, ob du fliegst oder am Boden stehst – davon hängt die Bedeutung ab.',

  // Tanker
  'sketch.tanker.label': (boom: boolean, marked?: string) =>
    `Skizze: Tanker von oben mit den Positionen der Receiver ${boom ? 'am Boom' : 'am Korb'}${marked ? `, markiert: ${marked}` : ''}`,
  'sketch.tanker.group': 'Positionen am Tanker',
  'sketch.tanker.hint':
    'Fahr mit der Maus über eine Position oder tippe sie an – dann siehst du, wo sie liegt und was dort gefunkt wird.',

  // Träger
  'sketch.carrier.label': (case1: boolean, marked?: string) =>
    `Skizze: ${case1 ? 'Case I am Träger von oben' : 'Case-III-Anflug im Seitenprofil'} mit den Stellen des Anflugs${
      marked ? `, markiert: ${marked}` : ''
    }`,
  'sketch.carrier.group': 'Stellen des Anflugs',
  'sketch.carrier.hint':
    'Fahr mit der Maus über eine Stelle oder tippe sie an – dann siehst du, wo sie liegt und was dort gefunkt wird.',

  // Abfangen
  'sketch.intercept.label': (marked?: string) =>
    `Skizze: Abfangen von oben mit den Positionen der beiden Jäger${marked ? `, markiert: ${marked}` : ''}`,
  'sketch.intercept.group': 'Positionen beim Abfangen',
} satisfies Area<'sketch'>
