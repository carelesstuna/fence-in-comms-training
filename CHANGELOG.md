# Changelog

What changed for users, newest first. The release workflow copies the section of the tagged version into the
GitHub release ("What's new"). Deutsch jeweils darunter.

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
