# Changelog

What changed for users, newest first. The release workflow copies the section of the tagged version into the
GitHub release ("What's new"). Deutsch jeweils darunter.

## 0.6.0 – 2026-12-29

**New**

- New module E4, "Luftpolizei und Abfangen" (air policing and interception): scramble, let the controller guide you to an
  unknown aircraft, identify it by eye, report it and call it on Guard. Over land the state may give instructions; from a
  carrier in international waters you may only ask, warn and escort. You also learn what to do when you are the one
  being intercepted. A new topic page shows how to practise this alone with the AI in DCS and Falcon BMS, or with people
  over SRS, with role cards.
- Difficulty for radio exercises (settings → "Hören", also in the setup). "Einfach" (easy) shows the text of a call
  right away. "Mittel" (medium) shows it word by word while the voice speaks and hides it again after three seconds.
  "Schwer" (hard) is listening only: the text appears once you have answered. This needs the downloaded radio voices;
  your own calls, reading pages and model answers always stay readable.
- Stations react to your mistakes: instead of confirming a wrong readback, they answer "negative" or "correction" with
  the right part, or "say again". Without a correct "in" call the JTAC says "continue", not "cleared hot".
- Real taxiways: taxi clearances, airport charts and sketches use the taxiways that lead to the runway in use, taken
  from charts and signs in the sims and from FAA airport diagrams, instead of rolled letters.
- Approach charts for the Korean airfields show the values of the Falcon BMS charts (course, final approach fix,
  minimums, missed approach). Where a chart uses invented values, its footer says so.
- The destination's ATIS to listen to and write down, in the lessons on arrival (module 2) and approach (module 5).
- Every lesson starts with two or three learning goals; the debriefing shows which ones you reached.
- For newcomers, "Mein erster Serverabend" (my first evening on a server) recommends six lessons across the modules.
  The new topic page "Wenn du BZF/AZF kennst" is for people who hold a German radio certificate. Placement tests now
  also exist for module 3, module E2 and the full missions.
- Settings → "Anzeige" (display): font size, animations off, compact lessons, warm-up and quick check on or off. In the
  desktop app, Ctrl and plus or minus zooms.
- More keyboard control: number keys pick an answer, and positions on the radar scope can be typed as bearing and range.

**Changed**

- What you will notice first: if you have downloaded the radio voices, exercises now run on "Mittel", so the text
  disappears again after listening. If you had "Text immer gleich zeigen" (always show the text) switched on, you get
  "Einfach".
- Five long lessons in modules 1 to 4 are split in two, and reading pages alternate more with exercises. Lesson numbers
  shift, and in module 1 the overhead break now comes before the checkride. Finished lessons and modules stay finished;
  the second halves are open for you as new lessons.
- The lessons on the crew chief and the end of runway (module 2) are now marked "Vertiefung" (in-depth extra). They no
  longer count towards progress, so the numbers shown for module 2 can change.
- Checkride lessons follow the checkride rule: if you do not pass, the lesson stays open as a recommendation. Nothing is
  locked, and lessons you finished before stay finished. Briefing and debriefing list the mandatory parts. While you
  copy or read back, the radio log is folded away; "Say again" opens it and costs 2 percentage points.
- Module exams are harder: you type or say at least half of the answers yourself, and every core goal has a mandatory
  question. Exams you passed stay passed. Placement tests and exams together now give at most half of the XP for the
  next rank with a checkride; XP you already have stay.
- Grading looks at meaning: an extra word that changes the message (a "not", another number) costs points, surplus
  leading zeros are wrong. It is more lenient where the message is right: small words may be missing, more equivalent
  phrases count, and digits typed instead of words cost little and are never a critical error in a checkride.
- Feedback names the missing keyword, puts a mistake at the right part of the call and explains common errors. The
  review list shows your answer next to the model answer.
- Multiple choice: more than half of the questions have new answer options – typical real mistakes instead of joke
  answers, and the right one no longer stands out by its length.
- Speech input is faster because the app keeps the model loaded: in our measurement four to five times as fast on a
  graphics card, 10 to 20 % faster without one. The app itself also opens faster.
- Speech input rejects fewer correct calls: it knows your callsign, and brevity words count when the recognizer only
  wrote what they sound like ("booby dop" for "bogey dope"). Pressing the talk key stops a call that is playing, and key
  clicks are no longer taken for speech.
- Altitudes follow the airspace: flight levels above the transition altitude (14,000 ft in Korea, 18,000 ft in Nevada
  and the Marianas) and VFR cruising altitudes by direction of flight.
- German explanations write numbers and compass directions the German way (1.500 ft); radio calls stay English.
- Security: downloaded models are only used if their checksum matches, recordings are no longer stored as temporary
  files, and dependencies are updated, including security updates. The licenses page shows your version and a link to
  look for updates; the app never checks by itself.
- For contributors: the interface texts are prepared for translation (the app is still German only), and the texts of
  the sketches and sample documents are now content files in `content/`.

**Fixed**

- Speech input no longer crashes when the name of your Windows user folder contains an umlaut or another special
  character.
- Falcon BMS: the comm plan uses the right preset channels for departure, destination and alternate, and "request taxi"
  also counts at a cold start.
- CAS: guns and rockets only come up when the threat allows flying that low.
- Flights from A to B no longer roll the departure airfield as the destination.
- Number exercises no longer offer impossible values such as "runway 37" or "25:60", or the right answer twice.
- Fox calls, alpha check and remaining ammunition corrected in the tactical lessons and missions.
- "Prüfen" and "Funken" score an answer only once, even if you press twice.
- From this version on, progress that a newer version saved in a newer format is only read, never overwritten.

### Deutsch

**Neu**

- Neues Modul E4 „Luftpolizei und Abfangen“: auf Alarm starten, sich von der Leitstelle an ein unbekanntes Flugzeug
  heranführen lassen, es auf Sicht identifizieren, melden und auf Guard ansprechen. An Land darf der Staat Anweisungen
  geben, vom Träger in internationalen Gewässern darfst du nur fragen, warnen und begleiten. Dazu die andere Seite: was
  du tust, wenn du selbst abgefangen wirst. Eine neue Themenseite zeigt, wie du das allein mit der KI in DCS und Falcon
  BMS oder mit Menschen über SRS übst, mit Rollenkarten.
- Schwierigkeit der Funkübungen (Einstellungen → „Hören“, auch bei der Einrichtung). „Einfach“ zeigt den Text eines
  Funkspruchs sofort. „Mittel“ zeigt ihn Wort für Wort im Takt der Stimme und blendet ihn nach drei Sekunden wieder aus.
  „Schwer“ heißt nur hören: Der Text erscheint, sobald du geantwortet hast. Das gilt mit geladenen Funkstimmen; deine
  eigenen Funksprüche, Leseseiten und Musterlösungen bleiben immer lesbar.
- Gegenstellen reagieren auf deine Fehler: Statt einen falschen Readback zu bestätigen, antworten sie „negative“ oder
  „correction“ mit dem richtigen Teil oder „say again“. Ohne richtigen IN-Call sagt der JTAC „continue“ statt
  „cleared hot“.
- Echte Rollwege: Rollfreigaben, Platzkarten und Skizzen nutzen die Rollwege, die zur Piste in Betrieb führen – aus
  Karten und Schildern der Sims und aus FAA-Platzdiagrammen – statt gewürfelter Buchstaben.
- Anflugkarten der koreanischen Plätze zeigen die Werte der Karten aus Falcon BMS (Kurs, Endanflugpunkt, Mindesthöhe,
  Fehlanflug). Wo eine Karte erfundene Werte hat, steht das in ihrer Fußzeile.
- Die ATIS des Zielplatzes zum Anhören und Mitschreiben, in den Lektionen zur Ankunft (Modul 2) und zum Anflug
  (Modul 5).
- Jede Lektion beginnt mit zwei oder drei Lernzielen; das Debriefing zeigt, welche du erreicht hast.
- Für Einsteiger empfiehlt „Mein erster Serverabend“ sechs Lektionen quer durch die Module. Die neue Themenseite „Wenn
  du BZF/AZF kennst“ ist für alle mit deutschem Sprechfunkzeugnis. Einstufungstests gibt es jetzt auch für Modul 3,
  Modul E2 und die Gesamtmissionen.
- Einstellungen → „Anzeige“: Schriftgröße, Animationen aus, Kompaktmodus für Lektionen, Aufwärmen und Kurz-Check an oder
  aus. In der Desktop-App zoomt Strg und Plus bzw. Minus.
- Mehr Tastatur: Zifferntasten wählen eine Antwort, und Positionen im Lagebild lassen sich als Peilung und Entfernung
  eintippen.

**Geändert**

- Was dir zuerst auffällt: Hast du die Funkstimmen geladen, laufen Übungen jetzt auf „Mittel“ – der Text verschwindet
  nach dem Hören wieder. War „Text immer gleich zeigen“ an, bekommst du „Einfach“.
- Fünf lange Lektionen in den Modulen 1 bis 4 sind geteilt, und Leseseiten wechseln sich öfter mit Übungen ab. Die
  Lektionsnummern verschieben sich, und in Modul 1 steht der Overhead Break jetzt vor dem Checkride. Erledigte Lektionen
  und Module bleiben erledigt; die zweiten Hälften stehen dir als neue Lektionen offen.
- Die Lektionen zum Crew Chief und zum Bahnende (Modul 2) heißen jetzt „Vertiefung“. Sie zählen nicht mehr zum
  Fortschritt; die Anzeige für Modul 2 kann sich deshalb ändern.
- Checkride-Lektionen folgen der Checkride-Regel: Bestehst du nicht, bleibt die Lektion als Empfehlung offen. Gesperrt
  wird nichts, und früher erledigte Lektionen bleiben erledigt. Briefing und Debriefing nennen die Pflichtteile. Beim
  Mitschreiben und Zurücklesen ist das Funk-Log zugeklappt; „Say again“ öffnet es und kostet 2 Prozentpunkte.
- Modulprüfungen sind schwerer: Mindestens die Hälfte der Antworten tippst oder sprichst du selbst, und zu jedem
  Kernziel gibt es eine Pflichtfrage. Bestandene Prüfungen bleiben bestanden. Einstufungen und Prüfungen bringen
  zusammen höchstens die Hälfte der XP für den nächsten Rang mit Checkride; deine bisherigen XP bleiben.
- Die Bewertung achtet auf den Sinn: Ein Zusatz, der die Aussage ändert (ein „not“, eine andere Zahl), kostet Punkte,
  überzählige führende Nullen sind falsch. Nachsichtiger ist sie, wo die Aussage stimmt: Kleine Wörter dürfen fehlen,
  mehr gleichwertige Formulierungen gelten, und Ziffern statt Worten kosten wenig und sind im Checkride nie ein
  kritischer Fehler.
- Die Rückmeldung nennt das fehlende Schlüsselwort, ordnet einen Fehler dem richtigen Teil des Funkspruchs zu und
  erklärt häufige Fehler. „Zum Nacharbeiten“ zeigt deine Eingabe neben der Musterlösung.
- Auswahlfragen: Mehr als die Hälfte hat neue Antwortmöglichkeiten – typische echte Fehler statt Scherzantworten, und
  die richtige fällt nicht mehr durch ihre Länge auf.
- Die Spracheingabe ist schneller, weil die App das Modell geladen hält: in unserer Messung vier- bis fünfmal so schnell
  mit Grafikkarte, 10 bis 20 % schneller ohne. Auch die App selbst öffnet schneller.
- Die Spracheingabe lehnt weniger richtige Funksprüche ab: Sie kennt dein Rufzeichen, und Brevity-Wörter gelten auch,
  wenn die Erkennung nur schreibt, wie sie klingen („booby dop“ für „bogey dope“). Die Sprechtaste stoppt einen
  laufenden Funkspruch, und Tastenklicks gelten nicht mehr als Sprache.
- Höhen passen zum Luftraum: Flight Levels über der Übergangshöhe (14.000 ft in Korea, 18.000 ft in Nevada und auf den
  Marianen) und VFR-Reiseflughöhen nach der Flugrichtung.
- Deutsche Erklärungen schreiben Zahlen und Himmelsrichtungen auf deutsche Art (1.500 ft); Funksprüche bleiben englisch.
- Sicherheit: Geladene Modelle gelten nur mit passender Prüfsumme, Aufnahmen liegen nicht mehr als temporäre Dateien auf
  der Platte, und die Abhängigkeiten sind aktualisiert, samt Sicherheitsupdates. Die Lizenzseite zeigt deine Version und
  einen Link, um nach Updates zu suchen; von selbst sucht die App nie.
- Für Mitwirkende: Die Oberflächentexte sind für Übersetzungen vorbereitet (die App gibt es weiterhin nur auf Deutsch),
  und die Texte der Skizzen und Musterdokumente liegen jetzt als Inhaltsdateien in `content/`.

**Behoben**

- Die Spracheingabe stürzt nicht mehr ab, wenn der Name deines Windows-Benutzerordners einen Umlaut oder ein anderes
  Sonderzeichen enthält.
- Falcon BMS: Der Comm Plan nutzt die richtigen Preset-Kanäle für Start-, Ziel- und Ausweichplatz, und „request taxi“
  gilt auch beim Kaltstart.
- CAS: Bordkanone und Raketen kommen nur vor, wenn die Bedrohung so tiefes Fliegen zulässt.
- Flüge von A nach B würfeln den Startplatz nicht mehr als Ziel.
- Zahlen-Übungen bieten keine unmöglichen Werte wie „Piste 37“ oder „25:60“ mehr an und die richtige Antwort nicht
  doppelt.
- Fox-Calls, Alpha Check und Restmunition in den Taktik-Lektionen und Missionen berichtigt.
- „Prüfen“ und „Funken“ werten eine Antwort nur einmal, auch bei doppeltem Drücken.
- Fortschritt, den eine neuere Version in einem neueren Format gespeichert hat, liest die App ab jetzt nur und
  überschreibt ihn nicht.

## 0.5.0 – 2026-11-30

**New**

- The whole curriculum is now built: every module of basic training, the additional qualifications and mission
  training can be played, up to full missions. Every rank from Wingman to Mission Commander has its own checkride.
- Module 2 "Überlandflug mit ATC" (cross-country with ATC) is complete: flight following with traffic advisories by
  the clock, arriving at the destination (first call, traffic pattern with a tower, go around, taxi to parking), the
  radio horizon on the route (when the destination hears you, radio shadow in a valley, what helps) and a checkride
  "Von A nach B" between two airfields on the same map.
- Module 3 "Guard & Notfälle" (guard and emergencies) is complete: mayday, pan-pan and fuel emergencies (minimum fuel,
  mayday fuel, emergency fuel, squawk 7700), lost (the five Cs, vectors, a DF steer on guard), radio failure under VFR
  with the tower's light signals, emergency landing (straight-in, engine failure in the pattern, flameout approach for
  single-engine jets, arresting cable) and helping others (relay, someone else's mayday, emergency beacon, pilot
  down). The checkride rolls one of four emergencies: fuel, radio failure, engine or a relay for another aircraft.
- Module 4 "Im Verband" (formation) extended: on the ground and at takeoff as a flight (the lead talks for everyone,
  who acknowledges what, takeoff intervals, one squawk for the flight) and "two transmitters at once" (half duplex,
  the AM whistle, the FM capture effect, antenna shadowing). The Wingman checkride is now a VFR formation flight from
  A to B with ATC, flown as Two; the same flight can be played as Lead.
- Module 5 "IFR" with nine lessons: IFR clearance, departure and climb, en route with center, approach charts,
  approach with holding and ILS, RAPCON and PAR, missed approach and lost comms, lost wingman in the clouds.
  Checkride for Element Lead: an IFR formation flight as lead of a rolled 2-ship or 4-ship.
- Module Z1 "Mehrsitzer-Crew" (multi-crew) for F-14, F-4E and F-15E: who talks on intercom and on the radio,
  intercom discipline, checklists on the ground, callouts in flight and handing over the controls. The checkride
  rolls your seat – front or back.
- Module Z3 "Luftbetankung" (air-to-air refueling): tanker card and first call, rendezvous, boom and breakaway, probe
  and basket, refueling under EMCON, tracks, anchors and fuel math. The checkride picks boom or basket to match your
  aircraft.
- Module Z4 "Trägerbetrieb" (carrier operations) for F/A-18 and F-14: deck and catapult, the marshal check-in, case I
  with the ball call, case III and II with platform and needles, LSO calls, bolter, wave-off and bingo. The checkride
  rolls case I as lead, case III in the Hornet or case III in the Tomcat with the RIO on the radio.
- Module E2 "Luftkampf im Verband" (air combat as a flight): commit, targeting and sorting in a 2-ship, fox calls,
  crank and pitbull, spiked, notch and break, merged, engaged and supporting, splash, knock it off and bugout.
  Checkride for Flight Lead: a 2-ship sweep against an AWACS picture.
- Module GM "Gesamtmissionen" (full missions): the frag as a timetable, the hand-offs between stations, and four
  whole missions as lead of a 2-ship from preparation to landing – DCA from land, CAS with a JTAC (A-10C), BARCAP from
  the carrier and an escort with a tanker. The checkride rolls the mission that fits your aircraft; the DCA mission is
  the checkride for Mission Commander.
- Module E1 gets lesson 9 "Ein Einsatz im Verband" (a mission as a flight) with the former Wingman checkride, as Two
  and as Lead.
- Scenarios can start with a preparation step: fill in values from the chart before you fly; the debriefing shows the
  correct ones. A scenario can also switch to another sketch on the way, e.g. the traffic pattern at the destination.
- Checkride lessons roll one of several scenarios on every run, preferably one that fits the aircraft in your profile.
- New sketches: traffic by the clock and, to tap and explore, the tower's light signals (in the air and on the
  ground), the positions behind a boom and a basket tanker, the carrier's case I from above and case III in profile.
- 38 new hangar cards (100 in total), new glossary entries and badges for modules Z1, Z3, Z4, E2 and GM.

**Changed**

- Your progress carries over: finished lessons stay finished, also where parts of a lesson moved to another module.
  Modules you had finished stay finished although some gained lessons (modules 2 and 4, E1) – the new lessons are
  open for you and lock nothing. Module 3 was marked as under construction, so it is open again with its new lessons
  unless you passed its exam; the guard lesson stays finished.
- Ranks: Element Lead, Flight Lead and Mission Commander now each need their checkride (modules 5, E2 and GM). If you
  had reached one of these ranks with XP alone, you are shown as Wingman until you pass the next checkride; your XP
  and badges stay. A passed Wingman checkride stays passed.
- Everything you would hold in your hands in the sim world is now in English like the real thing: kneeboards, comm
  cards, line-up and tanker cards, frag, SPINS and SOP extracts, chart footers and sketch labels. Explanations and the
  app stay in German.
- Topics moved to where they are needed: the IFR clearance, the approach chart and lost wingman to module 5, the
  flight on the ground to module 4, AM and FM to module 4's radio physics, mountains and radio shadow to module 2's
  radio horizon. Your review list and mistakes carry over.
- The badge "Alle Prüfungen bestanden" (all exams passed) now needs the exams of all eleven modules that have one;
  if you already have it, you keep it.
- The welcome screen lists all modules.

**Fixed**

- SRS voice activation (VOX) only opens the intercom, never a radio. Modules 1 and 2, the glossary, the topic page on
  operating the radio and two exercises no longer say otherwise; the mistake that reaches everyone is a stuck
  push-to-talk key.
- The F-16 is approach category E (D only under certain conditions), not D.
- Glossary: ANCHOR corrected – the call in a dogfight is ANCHORED.
- Lesson numbers and cross-references in module 4 and between modules match the new lessons.
- Radio voices spell out ATC, PAR, ELT, SFO and BRC and say "case one" and "case three".
- Kneeboards write the cruise altitude in English format (8,500 ft).
- The exercise "push to the AWACS net" gives the channel in the situation – there is no comm card there.

### Deutsch

**Neu**

- Der ganze Lehrplan ist gebaut: Jedes Modul der Grundausbildung, der Zusatzqualifikationen und der
  Einsatzausbildung ist spielbar, bis zu ganzen Missionen. Jeder Rang von Wingman bis Mission Commander hat seinen
  eigenen Checkride.
- Modul 2 „Überlandflug mit ATC“ ist fertig: Flight Following mit Verkehrshinweisen nach der Uhr, Ankunft am Zielplatz
  (Erstanruf, Platzrunde mit Tower, Durchstarten, Rollen zum Abstellplatz), der Funkhorizont auf der Strecke (ab wann
  dich der Zielplatz hört, Funkschatten im Tal, was hilft) und ein Checkride „Von A nach B“ zwischen zwei Plätzen
  derselben Karte.
- Modul 3 „Guard & Notfälle“ ist fertig: Mayday, Pan-Pan und Treibstoff-Notfälle (minimum fuel, mayday fuel,
  emergency fuel, Squawk 7700), verirrt (die fünf C, Vektoren, Peilung auf Guard), Funkausfall unter VFR mit den
  Lichtzeichen des Towers, Notlandung (straight-in, Ausfall in der Platzrunde, Flameout-Anflug für einmotorige Jets,
  Fangseil) und anderen helfen (Relais, fremdes Mayday, Notsender, Pilot down). Der Checkride würfelt eine von vier
  Notlagen: Treibstoff, Funkausfall, Triebwerk oder Relais für ein anderes Flugzeug.
- Modul 4 „Im Verband“ erweitert: am Boden und beim Start als Flight (der Lead spricht für alle, wer was quittiert,
  Startintervalle, ein Squawk für den Flight) und „Zwei Sender gleichzeitig“ (Halbduplex, Pfeifen auf AM,
  Capture-Effekt auf FM, Abschattung der Antenne). Der Checkride für Wingman ist jetzt ein VFR-Verbandsflug mit Lotsen
  von A nach B als Two; derselbe Flug lässt sich als Lead spielen.
- Modul 5 „IFR“ mit neun Lektionen: IFR-Freigabe, Abflug und Steigflug, unterwegs mit Center, Anflugkarten, Anflug
  mit Warteschleife und ILS, RAPCON und PAR, Fehlanflug und Funkausfall, lost wingman in den Wolken. Checkride für
  Element Lead: ein IFR-Verbandsflug als Lead eines gewürfelten Zweier- oder Vierer-Flights.
- Modul Z1 „Mehrsitzer-Crew“ für F-14, F-4E und F-15E: wer auf Intercom und Funk spricht, Intercom-Disziplin,
  Checklisten am Boden, Callouts im Flug und die Übergabe der Steuerung. Der Checkride würfelt deinen Sitz – vorn
  oder hinten.
- Modul Z3 „Luftbetankung“: Tankerkarte und Erstanruf, Rendezvous, Boom und Breakaway, Sonde und Korb, Tanken unter
  EMCON, Tankerstrecken, Anchor und Rechnen. Der Checkride nimmt Boom oder Korb passend zu deinem Flugzeug.
- Modul Z4 „Trägerbetrieb“ für F/A-18 und F-14: Deck und Katapult, Anmeldung bei Marshal, Case I mit dem Ball Call,
  Case III und II mit Platform und Needles, LSO-Calls, Bolter, Wave-off und Bingo. Der Checkride würfelt Case I als
  Lead, Case III in der Hornet oder Case III in der Tomcat mit dem RIO am Funk.
- Modul E2 „Luftkampf im Verband“: Commit, Zielaufteilung und sort im 2-ship, Fox-Calls, crank und pitbull, spiked,
  Notch und Break, merged, engaged und supporting, splash, knock it off und bugout. Checkride für Flight Lead: ein
  2-ship auf Sweep gegen das Lagebild vom AWACS.
- Modul GM „Gesamtmissionen“: die Frag als Fahrplan, die Übergänge zwischen den Stellen und vier ganze Missionen als
  Lead eines 2-ship von der Vorbereitung bis zur Landung – DCA ab Land, CAS mit JTAC (A-10C), BARCAP vom Träger und
  Escort mit Tanker. Der Checkride würfelt die Mission, die zu deinem Flugzeug passt; die DCA-Mission ist der
  Checkride für Mission Commander.
- Modul E1 bekommt Lektion 9 „Ein Einsatz im Verband“ mit dem bisherigen Wingman-Checkride, als Two und als Lead.
- Szenarien können mit einem Vorbereitungsschritt beginnen: Werte aus der Karte eintragen, bevor du losfliegst; das
  Debriefing zeigt die richtigen. Ein Szenario kann unterwegs auch die Skizze wechseln, z. B. zur Platzrunde am
  Zielplatz.
- Checkride-Lektionen würfeln bei jedem Durchgang eines von mehreren Szenarien, bevorzugt eines, das zum Flugzeug in
  deinem Profil passt.
- Neue Skizzen: Verkehr nach der Uhr und zum Antippen die Lichtzeichen des Towers (in der Luft und am Boden), die
  Positionen hinter einem Boom- und einem Korb-Tanker, der Träger im Case I von oben und im Case III im Profil.
- 38 neue Hangar-Karten (100 insgesamt), neue Glossar-Einträge und Abzeichen für die Module Z1, Z3, Z4, E2 und GM.

**Geändert**

- Dein Fortschritt bleibt: Erledigte Lektionen bleiben erledigt, auch wo Teile einer Lektion in ein anderes Modul
  gezogen sind. Erledigte Module bleiben erledigt, obwohl manche Lektionen dazubekommen haben (Module 2 und 4, E1) –
  die neuen Lektionen stehen dir offen und sperren nichts. Modul 3 war als „im Aufbau“ gekennzeichnet; es ist mit
  seinen neuen Lektionen wieder offen, außer du hast seine Prüfung bestanden. Die Guard-Lektion bleibt erledigt.
- Ränge: Element Lead, Flight Lead und Mission Commander verlangen jetzt je ihren Checkride (Module 5, E2 und GM).
  Hattest du einen dieser Ränge allein über XP erreicht, zeigt die App dich als Wingman, bis du den nächsten Checkride
  bestanden hast; XP und Abzeichen bleiben. Ein bestandener Wingman-Checkride bleibt bestanden.
- Alles, was du in der Sim-Welt in die Hand bekommst, ist jetzt englisch wie echte Unterlagen: Kneeboards, Comm
  Cards, Line-up- und Tankerkarten, Auszüge aus Frag, SPINS und SOP, die Fußzeile der Karten und die Beschriftung der
  Skizzen. Erklärungen und die App bleiben deutsch.
- Themen stehen jetzt dort, wo sie gebraucht werden: IFR-Freigabe, Anflugkarte und lost wingman in Modul 5, der
  Flight am Boden in Modul 4, AM und FM in der Physik von Modul 4, Berge und Funkschatten beim Funkhorizont in
  Modul 2. Deine Liste „Zum Nacharbeiten“ und deine Fehler bleiben erhalten.
- Das Abzeichen „Alle Prüfungen bestanden“ verlangt jetzt die Prüfungen aller elf Module, die eine haben; wer es
  schon hat, behält es.
- Der Begrüßungstext nennt alle Module.

**Behoben**

- Die Sprachaktivierung (VOX) von SRS öffnet nur das Intercom, nie ein Funkgerät. Module 1 und 2, das Glossar, die
  Themenseite „Funkgerät bedienen“ und zwei Übungen sagen nichts anderes mehr; was alle hören, ist eine hängende
  Sprechtaste.
- Die F-16 hat Anflugkategorie E (D nur unter Bedingungen), nicht D.
- Glossar: ANCHOR berichtigt – im Kurvenkampf heißt es ANCHORED.
- Lektionsnummern und Querverweise in Modul 4 und zwischen den Modulen passen zu den neuen Lektionen.
- Die Funkstimmen buchstabieren ATC, PAR, ELT, SFO und BRC und sagen „case one“ und „case three“.
- Kneeboards schreiben die Reiseflughöhe im englischen Format (8,500 ft).
- Die Übung „push aufs AWACS-Netz“ nennt den Kanal in der Lage – eine Comm Card gibt es dort nicht.

## 0.4.0 – 2026-11-29

**New**

- The course now follows the order of a flight school: basic training (module 1 traffic pattern without a tower,
  then cross-country with ATC, guard and emergencies, formation, IFR), additional qualifications and mission training.
  The old tracks are gone. Nothing is locked: every module can be opened directly, the path only recommends.
- New module 1 "Platzrunde ohne Tower" (traffic pattern without a tower): self-announcements on the CTAF, taxiing and
  the hold short line, the traffic pattern, joining from outside, a checkride flying a whole pattern, and the overhead
  break.
- Interactive traffic pattern diagram: hover over or tap a leg and a card explains it, with a sample call that matches
  the drawn runway – playable and in colored parts. Hold short bars are drawn at every taxiway entrance and crossing.
- New exercise: hear a call from another pilot and tap where that aircraft is – in the pattern, inbound, outbound or
  on the ground. Each round rolls a different call.
- Learning mechanics: series (a rolled exercise repeats until you get three in a row), a short warm-up from earlier
  lessons and a quick check before the summary.
- Review list ("Zum Nacharbeiten"): every mistake from lessons, exams and drills lands on a list. Open the
  explanation, practise the exercise again or practise all of them; an entry disappears once you solve it.
- Keyboard: Enter or → continues, ← goes back, focus moves to "Next" and to the top of the page, and the tappable spots
  on charts and diagrams can be reached with Tab.
- Demo mode (settings → "Demo-Modus starten"): one example of every kind of learning material and exercise to click
  through and show – skip any of them, roll new values, nothing is recorded.

**Changed**

- Your progress carries over to the new structure: finished lessons stay finished, and modules you had played stay
  open.
- Matching exercises: swap cards by dragging, by clicking two cards or with the keyboard; after checking, each row shows
  ✓ or ✗ and the correct partner.
- Build-the-call exercises draw their distractors from a pool of similar phrases, so they differ each round.
- Airport chart: radio frequencies in arrival order (ATIS, approach, tower, ground, delivery, departure), clickable
  markers, cleaner taxiways; exercises in module 1 show a full randomized comm plan.
- Speech input: the airfield name goes to the recognizer, and names count when the recognizer only wrote what they
  sound like ("UZ" or "UC" for Uzi, "Ozen" for Osan, "So San" for Seosan, "spring fuel" for Springfield). A correctly
  recognized wrong name, a filler word or a forgotten name still counts as wrong.
- Traffic pattern frequency without a tower: briefing and kneeboard show UHF and VHF where an airfield has both, and
  either one counts when you tune the radio – for warbirds with VHF only.
- Modules that are still being built (module 3 "Guard & Notfälle") are marked as such and stay open for lessons
  added later.
- Before an update converts your progress, the app keeps a backup of the previous state.

**Fixed**

- A missing "point zero" now counts as a mistake ("three seven one" for 371.0).
- Speech input: "texting to" counts as "taxiing to"; a wrong position ("at the ramp" on a taxiway) counts as a mistake.
- Going back after the debriefing no longer scores a lesson a second time; "show explanation" in lessons with a
  warm-up counts as a full run.
- Traffic pattern diagram: tapping the lined-up aircraft no longer selects final; labels stay off a parallel runway.
- Content: the hold short line without a tower (check the runway is clear, no "line up and wait"), ramp and apron
  explained, SRS lesson and its error exercise reworked, sources and wording checked again (AC 90-66C, AIM), answer
  options of similar length.

### Deutsch

**Neu**

- Die Ausbildung folgt jetzt der Reihenfolge einer Flugschule: Grundausbildung (Modul 1 Platzrunde ohne Tower, dann
  Überlandflug mit ATC, Guard und Notfälle, Verband, IFR), Zusatzqualifikationen und Einsatzausbildung. Die Spuren
  entfallen. Gesperrt ist nichts: Jedes Modul lässt sich direkt öffnen, der Weg gibt nur Empfehlungen.
- Neues Modul 1 „Platzrunde ohne Tower“: Selbstansagen auf der Platzfrequenz, Rollen und Haltelinie, die Platzrunde,
  von außen dazukommen, ein Checkride über eine ganze Runde und der Overhead Break.
- Interaktives Platzrunden-Schema: Über einen Abschnitt fahren oder ihn antippen, und ein Kärtchen erklärt ihn – mit
  einem Beispiel-Funkspruch passend zur gezeichneten Piste, abspielbar und in farbigen Bausteinen. Haltebalken an jeder
  Einmündung und Kreuzung von Rollweg und Piste.
- Neue Übung: einen Funkspruch aus einem anderen Flugzeug hören und antippen, wo es ist – in der Runde, inbound,
  outbound oder am Boden. Jede Runde würfelt einen anderen Funkspruch.
- Lern-Mechaniken: Serien (eine gewürfelte Übung kommt wieder, bis sie dreimal in Folge sitzt), ein kurzes Aufwärmen
  mit früheren Lektionen und ein Kurz-Check vor „Merke“.
- Seite „Zum Nacharbeiten“: Jeder Fehler aus Lektionen, Prüfungen und Funk-Drill landet auf einer Liste. Erklärung
  ansehen, die Übung neu üben oder alle üben; ein Eintrag verschwindet, sobald du ihn richtig löst.
- Tastatur: Enter oder → geht weiter, ← zurück, der Fokus springt auf „Weiter“ und an den Seitenanfang, und die
  antippbaren Stellen in Karten und Schema sind per Tab erreichbar.
- Demo-Modus (Einstellungen → „Demo-Modus starten“): je ein Beispiel jeder Art von Lernmaterial und Übung zum
  Durchklicken und Vorführen – jedes überspringbar, neu würfelbar, ohne Aufzeichnung.

**Geändert**

- Dein Fortschritt zieht in die neue Gliederung um: Erledigte Lektionen bleiben erledigt, gespielte Module bleiben
  offen.
- Zuordnen-Übungen: Karten per Ziehen, durch Anklicken zweier Karten oder per Tastatur tauschen; nach dem Prüfen
  zeigt jede Zeile ✓ oder ✗ und die richtige Karte.
- Baukasten-Übungen ziehen ihre Stolpersteine aus einem Pool ähnlicher Wendungen und sehen jede Runde anders aus.
- Platzkarte: Frequenzen in Anflug-Reihenfolge (ATIS, Approach, Tower, Ground, Delivery, Departure), anklickbare
  Punkte, sauberere Rollwege; Übungen in Modul 1 mit vollständigem gewürfeltem Comm Plan.
- Spracheingabe: Der Platzname geht an die Erkennung, und Namen gelten auch, wenn die Erkennung nur schreibt, wie sie
  klingen („UZ“ oder „UC“ für Uzi, „Ozen“ für Osan, „So San“ für Seosan, „spring fuel“ für Springfield). Ein richtig
  erkannter falscher Name, ein Füllwort oder ein vergessener Name bleibt falsch.
- Platzfrequenz ohne Tower: Briefing und Kneeboard zeigen UHF und VHF, wo ein Platz beides hat, und beim Einstellen
  gilt beides – für Warbirds, die nur VHF haben.
- Module, die noch im Aufbau sind (Modul 3 „Guard & Notfälle“), sind gekennzeichnet und bleiben für später
  dazukommende Lektionen offen.
- Bevor ein Update deinen Fortschritt umstellt, legt die App eine Sicherung des alten Stands an.

**Behoben**

- Ein fehlendes „point zero“ zählt jetzt als Fehler („three seven one“ für 371.0).
- Spracheingabe: „texting to“ gilt als „taxiing to“; ein falscher Standort („at the ramp“ am Rollweg) zählt als Fehler.
- Zurück nach dem Debriefing wertet eine Lektion nicht noch einmal; „Erklärung ansehen“ in Lektionen mit Aufwärmen
  zählt als vollständiger Durchgang.
- Platzrunden-Schema: Antippen des aufgerollten Flugzeugs wählt nicht mehr den Endanflug; Beschriftungen liegen nicht
  auf einer Parallelbahn.
- Inhalte: Haltelinie ohne Tower (prüfen, ob die Piste frei ist, kein „line up and wait“), Vorfeld (ramp/apron)
  erklärt, SRS-Lektion und ihre Fehlerübung überarbeitet, Quellen und Formulierungen noch einmal geprüft (AC 90-66C,
  AIM), Antwortmöglichkeiten ähnlich lang.

## 0.3.0 – 2026-11-24

**New**

- Module 2 has its own lesson "Bullseye – Positionen im Funk": reading and saying bullseye positions, magnetic
  variation (east is least, west is best), what a forgotten degree costs, bullseye displays in the cockpit – with
  ten exercises plus exam and placement questions.
- Lesson 2.7 (approach charts) shows a randomized airfield and approach chart right in the text. Hover over or tap a
  highlighted area and a card explains it with the values of exactly this chart.
- New memory drill for readbacks: the call appears in time with the radio voice and fades away again – eight levels
  from "text stays" to "listen only", with a kneeboard (M1-L6, M3-L3 and the 9-line in Track C).
- You can now speak in free-text exercises too ("Say the frequency …", "Spell …"), e.g. in the daily drill and in
  module exams.
- Sample documents (frag, comm card, SPINS, SOP), a topic page with readability 1 to 5 to listen to, and the
  Tenerife 1977 radio traffic re-enacted with overlapping transmissions.
- Every exercise shows a small reference line ("Ref m5-l1 · 2/20 · …"). Click copies it – paste it into an issue
  when you report a problem.

**Changed**

- Your progress carries over: if you finished module 2 in 0.2, it stays finished, and module 3 and Track W stay
  open. The new bullseye lesson waits for you as an extra. Modules you finish from now on stay finished when lessons
  are added later.
- Typed answers: numbers count in words wherever the radio call has words ("Enfield one one", not "Enfield 1-1").
  Digits where words belong cost points and show a hint, and every input field says what is accepted. Track C still
  takes digits for all numbers (grids, altitudes, laser codes). Spoken answers are not affected.
- Speech input shows recognized numbers the way you say them on the radio. Known limitation: the app cannot tell
  "three five zero point five" from "three hundred fifty point five" – the recognizer writes both as digits.
- Radio exercises and scenarios share one layout: a bar with callsign, location and radio ("Ground · 121.800 VHF"),
  then situation and task, then "on frequency" with what was said before your turn. Situation and task no longer give
  away words of the answer.
- Radio sound: readability 1–5 and interference per transmission (otherwise randomly 4 or 5), louder background
  noise and a profile option "reception: realistic / always clear". Natural pauses (before "correction", after the
  call-up, the 9-line line by line), a short burst of noise before the voice and a gap between calls. The radio
  check comes with a sample at the matching readability.
- The profile is split into "Progress" and "Settings" (flight profile, listening, speaking); old links redirect.
- Glossary pop-ups close with ×, Escape or a click outside, and only one is open at a time.

**Fixed**

- Content: AWACS altitude corrected, weather and traffic information is acknowledged instead of read back, radio
  horizon as a lookup table instead of a square-root calculation, guard exercise with a concrete situation, new
  glossary entries (frag, closed traffic, progressive taxi, magnetic variation).
- The ICAO identifier on approach charts was empty ("Kutaisi ()").
- Speech input: callsigns recognized as "Enfield 1,1" or "1/1" count as "Enfield one one".
- Setup no longer overflows, and microphone names load by themselves.

### Deutsch

**Neu**

- Modul 2 hat eine eigene Lektion „Bullseye – Positionen im Funk“: Bullseye-Angaben lesen und sprechen, Missweisung
  (east is least, west is best), was ein vergessenes Grad kostet, Bullseye-Anzeigen im Cockpit – mit zehn Übungen
  sowie Prüfungs- und Einstufungsfragen.
- Lektion 2.7 (Anflugkarten) zeigt eine gewürfelte Platz- und Anflugkarte direkt im Text. Fährst du über einen
  markierten Bereich oder tippst ihn an, erklärt ihn ein Kärtchen mit den Werten genau dieser Karte.
- Neue Merk-Übung zum Readback: Der Funkspruch erscheint im Takt der Funkstimme und verschwindet wieder – acht Stufen
  von „Text bleibt“ bis „nur hören“, mit Kneeboard (M1-L6, M3-L3 und der 9-Line in Spur C).
- Auch in Freitext-Übungen („Sprich die Frequenz …“, „Buchstabiere …“) kannst du jetzt sprechen, etwa im Funk-Drill
  des Tages und in Modulprüfungen.
- Musterdokumente (Frag, Comm Card, SPINS, SOP), eine Themenseite „Lesbarkeit 1 bis 5 zum Anhören“ und der
  Funkverkehr von Teneriffa 1977, nachgestellt mit Überlagerung.
- Unter jeder Übung steht eine kleine Referenzzeile („Ref m5-l1 · 2/20 · …“). Ein Klick kopiert sie – füge sie in
  ein Issue ein, wenn du einen Fehler meldest.

**Geändert**

- Dein Fortschritt kommt mit: Wer Modul 2 in 0.2 abgeschlossen hatte, behält es erledigt, Modul 3 und Spur W bleiben
  offen. Die neue Bullseye-Lektion wartet als Zusatz. Module, die du ab jetzt abschließt, bleiben erledigt, auch wenn
  später Lektionen dazukommen.
- Getippte Antworten: Zahlen zählen in Worten, wo der Funkspruch Worte hat („Enfield one one“, nicht „Enfield 1-1“).
  Ziffern, wo Worte hingehören, kosten Punkte und bringen einen Hinweis; unter jedem Eingabefeld steht, was gilt.
  Spur C nimmt weiter Ziffern für alle Zahlen (Grids, Höhen, Laser-Codes). Gesprochene Antworten betrifft das nicht.
- Die Spracheingabe zeigt erkannte Zahlen so, wie man sie im Funk spricht. Bekannte Grenze: Ob du „three five zero
  point five“ oder „three hundred fifty point five“ gesagt hast, kann die App nicht unterscheiden – die Erkennung
  schreibt beides als Ziffern.
- Funk-Übungen und Szenarien haben einen festen Aufbau: oben eine Leiste mit Rufzeichen, Ort und Funk („Ground ·
  121.800 VHF“), darunter Lage und Auftrag, dann „Auf der Frequenz“ mit dem, was vor deinem Zug gesendet wurde. Lage
  und Auftrag verraten keine Lösungswörter mehr.
- Funkklang: Lesbarkeit 1–5 und Störungen je Übertragung (sonst gewürfelt 4 oder 5), lauteres Grundrauschen und im
  Profil „Empfang: realistisch / immer klar“. Natürliche Sprechpausen (vor „correction“, nach der Anrufgruppe, beim
  9-Line Zeile für Zeile), kurzes Rauschen vor der Stimme und eine Pause zwischen Funksprüchen. Der Radio Check
  kommt mit einer Hörprobe in passender Lesbarkeit.
- Das Profil ist geteilt in „Fortschritt“ und „Einstellungen“ (Flugprofil, Hören, Sprechen); alte Links leiten
  weiter.
- Glossar-Fenster schließen mit ×, Escape oder einem Klick daneben, und es ist immer nur eines offen.

**Behoben**

- Inhalte: AWACS-Höhe richtiggestellt, Wetter und Verkehrsinfos werden quittiert statt zurückgelesen, Funkhorizont als
  Merktabelle statt Wurzelrechnung, Guard-Übung mit konkreter Lage, neue Glossar-Einträge (Frag, closed traffic,
  progressive taxi, Missweisung).
- Die ICAO-Kennung auf Anflugkarten war leer („Kutaisi ()“).
- Spracheingabe: Als „Enfield 1,1“ oder „1/1“ erkannte Rufzeichen zählen als „Enfield one one“.
- Das Setup läuft nicht mehr über, und Mikrofonnamen laden von selbst.

## 0.2.0 – 2026-11-22

- First start: a new step "Hören & Sprechen" sets up radio voices and speech input in one place – download,
  listening sample, model choice, microphone selection and a microphone test. A running download continues when
  you move on.
- Radio calls are synthesized as soon as a page shows them, not only when you press play. Voices stay in memory
  only, nothing is written to disk.
- Speech input: a callsign recognized as "Enfield 1.1" now counts as "Enfield one one" when that yields the expected
  number.

### Deutsch

- Erster Start: Ein neuer Schritt „Hören & Sprechen“ richtet Funkstimmen und Spracheingabe an einer Stelle ein –
  Download, Hörprobe, Modellwahl, Mikrofon und Mikrofontest. Ein laufender Download geht weiter, wenn du weiterklickst.
- Funksprüche werden gerechnet, sobald eine Seite sie zeigt, nicht erst beim Abspielen. Die Stimmen bleiben nur im
  Arbeitsspeicher, auf die Platte kommt nichts.
- Spracheingabe: Ein als „Enfield 1.1“ erkanntes Rufzeichen zählt als „Enfield one one“, wenn so die erwartete Zahl
  herauskommt.

## 0.1.0 – 2026-11-22

First public release: modules 1–5, Track C (CAS/JTAC) and Track W (warbirds), every call dissected into its parts,
randomized missions, scenarios with a kneeboard, placement tests, module exams and checkrides. Optional speech
recognition (whisper.cpp) and radio voices (Kokoro-82M) run entirely on your own PC.

### Deutsch

Erste öffentliche Version: Module 1–5, Spur C (CAS/JTAC) und Spur W (Warbirds), jeder Funkspruch in seine Teile
zerlegt, gewürfelte Missionen, Szenarien mit Kneeboard, Einstufungstests, Modulprüfungen und Checkrides. Spracherkennung
(whisper.cpp) und Funkstimmen (Kokoro-82M) laufen auf Wunsch komplett auf deinem eigenen PC.
