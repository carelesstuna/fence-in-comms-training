---
id: g3-verirrt
module: g3
order: 3
title: Verirrt – um Hilfe bitten
summary: Orientierung verloren unter VFR – steigen, rufen, zugeben, befolgen, sparen. Pan-Pan an die Radarstelle, Squawk und Ident, Vektoren zurücklesen und Guard, wenn niemand antwortet.
minutes: 11
xp: 100
goals:
  - text: "Du kennst die fünf C, wenn du dich verflogen hast."
    steps: [g3-verirrt-match-cs]
  - text: "Du bittest mit „pan pan“ um Hilfe und liest Kurse zurück."
    steps: [g3-verirrt-build-pan, g3-verirrt-vector-readback]
  - text: "Du weißt, was du tust, wenn niemand antwortet."
    steps: [g3-verirrt-no-answer]
sources:
  - title: "FAA AIM 6-1-2 Emergency Condition – Request Assistance Immediately (Zweifel an der Position = mindestens Dringlichkeit)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_1.html
  - title: "FAA AIM 6-2-1 Radar Service for VFR Aircraft in Difficulty, 6-2-2 Transponder Emergency Operation"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_2.html
  - title: "FAA AIM 6-3-1 Distress and Urgency Communications, 6-3-2 Obtaining Emergency Assistance (steigen, letzte bekannte Position, Anweisungen befolgen)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_3.html
  - title: "FAA Pilot's Handbook of Aeronautical Knowledge (FAA-H-8083-25C), Kap. 16 „Lost Procedures“"
    url: https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/faa-h-8083-25c.pdf
  - title: "FAA JO 7110.65 – 5-3-2/5-3-3 Identifizieren (Kurven, SQUAWK … AND IDENT), 5-3-6/5-3-7 Position und RADAR CONTACT"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap5_section_3.html
  - title: "FAA JO 7110.65 – 5-6-2 Vectoring Methods (TURN LEFT/RIGHT HEADING, FLY HEADING, VECTOR TO …)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap5_section_6.html
  - title: "FAA JO 7110.65 – 10-2-1 Information Requirements, 10-2-3 Aircraft Orientation, 10-2-4 Altitude Change for Improved Reception"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap10_section_2.html
  - title: "FAA Pilot/Controller Glossary (VECTOR, FLY HEADING, RADAR CONTACT, RESUME OWN NAVIGATION)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/
  - title: "ICAO Doc 4444 (PANS-ATM, 16. Ausgabe), 15.4.1 – Strayed VFR flights (verirrter VFR-Flug gilt als Notfall)"
  - title: "UK CAA CAP 413 Radiotelephony Manual (Ausgabe 24), 6.39 („transmit for DF“), 8.8 und 8.23 (klar sagen, dass man verirrt ist)"
    url: https://www.caa.co.uk/cap413
  - title: "DCS World: Scripts\\UI\\RadioCommandDialogPanel\\Config\\Common\\ATC.lua und Scripts\\Speech\\common_events.lua („I'm lost“); DCS User Manual EN, F10 View Options"
  - title: "Falcon BMS Comms & Nav Book 4.38.2 (liegt BMS bei, im Installationsordner unter Docs), 2.2 – Tactical Net, Vektor-Seite der AWACS"
---

## Plötzlich passt nichts mehr

Du fliegst nach Sicht zu einem anderen Platz. Der Fluss, der links liegen sollte, kommt nicht. Die Stadt unter dir steht
so nicht auf der Karte. Das passiert auch guten Piloten. Gefährlich wird es, wenn man es zu lange für sich behält – vor
allem mit wenig Treibstoff (FAA Pilot's Handbook, Kap. 16).

Die FAA ist deutlich: Sobald du an deiner Position **zweifelst**, bist du **mindestens in einer Dringlichkeit** – und genau
dann ist die Zeit, um Hilfe zu bitten (AIM 6-1-2). Die ICAO sieht es vom Lotsen aus genauso: Ein VFR-Flug, der seine
Position nicht kennt, wird wie ein Notfall behandelt – ruhig und ohne nach Schuld zu fragen (Doc 4444, 15.4.1.1).

## Die fünf C

In der Flugausbildung merkt man sich die Schritte als **fünf C**. Die Merkhilfe selbst steht nicht in den FAA-Handbüchern,
die Schritte schon – ausdrücklich „nicht unbedingt in dieser Reihenfolge“ (AIM 6-3-2):

| | Was du tust | Warum |
|---|---|---|
| **Climb** | steigen, soweit Wolken und Luftraum es erlauben | mehr Funk-, Radar- und Peilreichweite, mehr Landschaft im Blick |
| **Communicate** | eine Stelle rufen: die, mit der du sprichst, sonst die Radarstelle der Gegend | Radar sieht dich, Peiler hören dich |
| **Confess** | klar sagen, dass du dich verflogen hast | wer nur um „Bestätigung der Position“ bittet, bekommt weniger Vorrang (CAP 413, 8.8) |
| **Comply** | Anweisungen befolgen, zurücklesen, nachfragen | der Lotse sieht mehr als du (AIM 6-3-2) |
| **Conserve** | Treibstoff sparen: sparsame Leistung statt planlos suchen | jede Minute in der Luft kostet Reserve |

:::sim{sim=dcs}
Verfliegen ist in DCS leicht, sobald die F10-Karte dich nicht mehr zeigt: Die Mission kann die Anzeige **Map Only**
erzwingen – dann siehst du die Karte, aber kein Symbol für dein Flugzeug (DCS User Manual, F10 View Options). Wie du mit
der Karte navigierst, steht in Modul 2, Lektion 1.
:::

:::sim{sim=il2}
In IL-2 hängt es an der Realismus-Einstellung „Navigationsmarker“: Viele Server schalten sie ab, dann fehlt dein
Flugzeug auf der Karte (Modul 2, Lektion 1). Kompass, Uhr und Landmarken sind dann alles, was du hast.
:::

---

::drill{id=g3-verirrt-match-cs}

---

## Um Hilfe bitten

**Wen rufst du?** Die Stelle, mit der du gerade sprichst. Sprichst du mit niemandem, die Radarstelle der Gegend – ihre
Frequenz steht auf deiner Comm Card, im Missionsbriefing oder auf dem Kneeboard.

**Mit oder ohne Pan-Pan?** Nach der FAA genügt es zur Not, die Stelle zu rufen und zu sagen, was los ist, was du vorhast
und welche Hilfe du willst. Der Weg mit dem Signal hat aber klare Vorteile (AIM 6-3-1): Mit „pan pan“ weiß jeder auf der
Frequenz, dass du Vorrang hast. Je knapper Treibstoff, Tageslicht oder Wetter sind, desto weniger zögerst du.

**Was sagst du?** Wie beim Notruf in Modul 3, Lektion 2 – mit einem Unterschied: Statt der Position, die du nicht kennst,
nennst du die **letzte sichere Position mit Uhrzeit** und den **Kurs seitdem** (AIM 6-3-2). Daraus schätzt der Lotse ab,
wo er suchen muss.

::call{id=g3-lost-pan}

Um dich unter den Punkten auf seinem Schirm zu finden, gibt dir der Lotse einen eigenen Code und lässt dich **Ident**
drücken (JO 7110.65, 5-3-3) – wie beim Flight Following in Modul 2, Lektion 15. Er kann dich auch einen Kurs fliegen
lassen und schauen, welcher Punkt mitdreht (5-3-2).

---

::drill{id=g3-verirrt-build-pan}

---

## Radar contact – und dann Kurse

Hat er dich gefunden, sagt dir der Lotse **„radar contact“** und, wo du bist (JO 7110.65, 5-3-6 und 5-3-7). Dann bekommst
du **Vektoren**: Kurse, die dich zum Ziel bringen – „turn left heading …“ oder „fly heading …“, dazu der Zweck, etwa
„vector to …“ (5-6-2). Ohne Drehrichtung drehst du den kürzeren Weg (Pilot/Controller Glossary, „fly heading“). Jeden
Kurs liest du zurück und fliegst ihn.

::call{id=g3-lost-vector}

:::warn
Vektoren sind eine Hilfe, **keine Erlaubnis**: Für das Flugzeug bleibst du verantwortlich (AIM 6-2-1). Führt dich ein
Kurs auf Wolken zu, sag es dem Lotsen – und fliegst du ohne Instrumentenberechtigung, auch das. Wer nach Sicht fliegt,
bleibt in Sicht.
:::

Kennst du dich wieder aus oder hast den Platz in Sicht, endet die Führung: Mit **„resume own navigation“** navigierst du
wieder selbst (Pilot/Controller Glossary).

---

::drill{id=g3-verirrt-vector-readback series=3/5}

---

## Wenn niemand antwortet

Bleibt es auf der Frequenz still, bist du vielleicht zu tief oder zu weit weg. Dann (FAA Pilot's Handbook, Kap. 16;
AIM 6-2-2 und 6-3-1):

1. **steigen**, wenn das Wetter es zulässt,
2. **7700** einstellen,
3. auf **Guard** rufen – 121,5 bzw. 243,0. Dort hören Türme, Radarstellen, Peilstationen und andere Flugzeuge mit. Weißt
   du nicht, wer zuhört, rufst du **„any station“**.

Wer antwortet, hat vielleicht kein Radar, aber einen **Peiler**: Dann sollst du ein paar Sekunden senden, und aus der
Richtung deines Signals bestimmt er, wo du bist.

::call{id=g3-lost-guard}

Wenn Kontakt besteht, bleibst du auf dieser Frequenz. Musst du doch wechseln, sagst du vorher, wohin – und klappt es
dort nicht, kehrst du sofort zurück (AIM 6-3-2).

:::sim{sim=dcs}
Bei den KI-Lotsen gibt es dafür einen eigenen Eintrag: Im ATC-Funkmenü steht in der Luft **„I'm lost“**. Dein Pilot
funkt dann „request navigation assistance“, und der Platz antwortet mit einem Kurs zu sich.
:::

:::sim{sim=bms}
In BMS hilft die AWACS: Die zweite Seite des Tactical-Net-Menüs (Taste A bzw. Q) bietet Vektoren an – laut Comms & Nav
Book auch, um deinen Ausweichplatz zu finden. Ohne AWACS in der Mission antwortet dort niemand.
:::

---

::drill{id=g3-verirrt-no-answer}

---

::hangar{id=peilung-per-sprechtaste}

---

## Merke

:::example
**Zweifel an der Position = mindestens Dringlichkeit.** Climb, Communicate, Confess, Comply, Conserve. **Ruf:** pan pan
(dreimal) – Stelle – Rufzeichen – „lost“ – letzte sichere Position mit Uhrzeit – Kurs seitdem – Höhe – „request
vectors to …“. **squawk … and ident** zurücklesen und drücken. Jeden **Kurs zurücklesen** – und in Sicht bleiben.
**Niemand antwortet:** steigen, 7700, Guard (121,5 / 243,0), „any station“.
:::

:::layer{layer=community}
Auf Servern mit menschlichen Lotsen läuft es genauso: Wer sagt, dass er sich verflogen hat, bekommt Kurse. Peinlich ist
das nicht – peinlich ist ein leerer Tank zwanzig Meilen neben dem Platz.
:::
