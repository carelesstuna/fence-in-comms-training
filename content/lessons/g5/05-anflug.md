---
id: g5-anflug
module: g5
order: 5
title: "Anflug: Approach, Warteschleife, ILS"
summary: Die ATIS am Ziel hören, bei Approach mit dem Anflugwunsch melden, „expect“ richtig verstehen, eine Warteschleife zurücklesen, „cleared ILS … approach“ und „established“ – und vor dem FAF zum Tower.
minutes: 15
xp: 120
goals:
  - text: "Du meldest dich mit der ATIS bei Approach und fragst den Anflug an."
    steps: [g5-anflug-atis-form, g5-anflug-build-checkin]
  - text: "Du liest eine Warteschleife zurück."
    steps: [g5-anflug-call-holding, g5-anflug-match-holding]
  - text: "Du liest die Anflugfreigabe zurück und wechselst vor dem FAF zum Tower."
    steps: [g5-anflug-call-cleared, g5-anflug-not-cleared, m2-l7-faf, g5-anflug-sequence]
sources:
  - title: "FAA JO 7110.65 – 2-9-3 Content (Inhalt der ATIS, darunter der Anflug in Betrieb)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_9.html
  - title: "FAA AIM 5-4-3 Approach Control (nicht ohne Freigabe eindrehen, „report established“), 5-4-4 Advance Information on Instrument Approach"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_4.html
  - title: "FAA AIM 5-3-8 Holding, 5-3-3 Additional Reports"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_3.html
  - title: "FAA JO 7110.65 – 4-6-1 Clearance to Holding Fix, 4-6-4 Holding Instructions"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_6.html
  - title: "FAA JO 7110.65 – 4-7-5 Military Turbojet En Route Descent (EXPECT … APPROACH, RADAR VECTORS …), 4-7-10 Approach Information"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_7.html
  - title: "FAA JO 7110.65 – 5-9-4 Arrival Instructions (MAINTAIN … UNTIL ESTABLISHED ON THE LOCALIZER, CLEARED ILS RUNWAY … APPROACH, Tower vor dem FAF)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap5_section_9.html
  - title: "FAA Pilot/Controller Glossary (Established, Expect Further Clearance)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-e.html
  - title: "FAA AIM 1-1-9 Instrument Landing System"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap1_section_1.html
  - title: "Falcon BMS 4.38 Comms & Nav Book (liegt BMS bei, im Installationsordner unter Docs), S. 24–25 – Vectored instrument approach"
---

## Vorher: die ATIS am Ziel

Noch bevor Center dich abgibt, hörst du auf dem zweiten Funkgerät die ATIS des Zielplatzes. Für einen Anflug nach
Instrumenten zählt darin vor allem ein Teil: welcher **Anflug in Betrieb** ist. Dessen Karte nimmst du aus dem Kneeboard
und briefst sie, bevor Approach dich führt. Dazu kommen der **Buchstabe** für den Erstanruf und der **Luftdruck**, denn
die Höhen auf der Karte stimmen nur mit ihm.

::call{id=g5-arrival-atis}

---

::drill{id=g5-anflug-atis-form}

---

## Anmelden bei Approach

Center gibt dich vor dem Zielplatz an **Approach** ab. Den Erstanruf kennst du aus Modul 5, Lektion 4: Höhe,
ATIS-Buchstabe und der Anflug, den du fliegen willst, mit seinem Namen von der Karte. Mit dem ATIS-Buchstaben muss dir der
Lotse Wetter und Luftdruck nicht noch einmal vorlesen (FAA JO 7110.65, 4-7-10).

Die Antwort ist meist eine **Ankündigung**: welchen Anflug du erwarten sollst und dass er dich mit Kursen hinführt
(JO 7110.65, 4-7-5):

::call{id=g5-app-checkin}

„expect“ ist auch hier **keine Freigabe**. Sie gibt dir Zeit, den Anflug zu briefen und das Cockpit vorzubereiten
(AIM 5-4-4). Kannst du den angekündigten Anflug nicht fliegen oder willst du einen anderen, sag es sofort.

---

::drill{id=g5-anflug-build-checkin}

---

## Warten: die Warteschleife

Ist vor dem Platz viel los, lässt dich Approach warten – in einer **Warteschleife** (holding) über einem Funkfeuer. Ist
sie nicht auf der Karte eingezeichnet, kommen alle Angaben im Funk (FAA JO 7110.65, 4-6-1 und 4-6-4):

::call{id=g5-holding}

Was in der Anweisung steckt:

- **Freigabegrenze:** das Funkfeuer, an dem du wartest – „cleared to … TACAN“.
- **Richtung und Radial:** Die Schleife liegt in dieser Richtung vom Funkfeuer, auf dem Radial fliegst du hin.
- **Kurven:** normal rechts herum. Linkskurven sagt der Lotse ausdrücklich an (AIM 5-3-8).
- **Höhe** und **expect further clearance** mit einer Uhrzeit: Dann geht es voraussichtlich weiter. Die Zeit liest du
  zurück – fällt der Funk aus, verlässt du die Schleife genau dann.

Wartest du ohne Radarführung, meldest du dem Lotsen Zeit und Höhe, wenn du die Schleife erreichst, und wenn du sie
verlässt (AIM 5-3-3). Wie schnell du darin fliegen darfst, ist festgelegt; an Plätzen der USAF sind es bis zu 310 Knoten,
wenn nichts anderes dasteht (AIM 5-3-8).

---

::drill{id=g5-anflug-call-holding series=2/4}

---

::drill{id=g5-anflug-match-holding}

---

## Cleared for the approach

Zum Schluss führt dich Approach mit einem letzten Kurs schräg auf den Endanflug zu – und gibt die **Freigabe** für den
Anflug, mit dem Namen von der Karte (FAA JO 7110.65, 5-9-4):

::call{id=g5-app-cleared}

Drei Dinge darin:

- **Wo du bist:** ein paar Meilen vor dem FAF.
- **„maintain … until established on the localizer“:** Diese Höhe hältst du, bis du stabil auf dem Kurs des ILS bist –
  „established“ heißt genau das (Pilot/Controller Glossary). Danach gelten die Höhen der Karte und der Gleitpfad.
- **„cleared ILS runway … approach“:** Erst jetzt drehst du auf den Endanflug ein. Ohne diese Freigabe bleibst du auf dem
  Kurs des Lotsen, auch wenn die Anzeige des Localizers schon wandert (AIM 5-4-3).

Manchmal bittet dich der Lotse, zu melden, wenn du auf dem Endanflugkurs bist – vor allem, wenn Center selbst den Anflug
betreut und das Radar weniger genau ist (AIM 5-4-3). Dann sagst du „established“ mit deinem Rufzeichen.

---

::drill{id=g5-anflug-call-cleared series=2/4}

---

::drill{id=g5-anflug-not-cleared}

---

## Kurz vor dem FAF: zum Tower

Bevor du den FAF erreichst, schickt dich Approach zum **Tower** (JO 7110.65, 5-9-4). Die Frequenz steht im Kopf der
Anflugkarte, fett gedruckt. Beim Tower meldest du dich mit Anflug und Bahn – einen festen Wortlaut dafür gibt die FAA
nicht vor. Die Landefreigabe liest du zurück wie in Modul 2:

::call{id=g5-app-tower}

---

::drill{id=m2-l7-faf}

---

::drill{id=g5-anflug-sequence}

---

::hangar{id=ils-zwei-strahlen}

---

## Merke

:::example
**ATIS am Ziel:** Buchstabe, Anflug in Betrieb, Luftdruck – die Karte dazu briefen.
**Approach:** Erstanruf mit Höhe, ATIS und Anflugwunsch. **„expect … approach“** = briefen, nicht fliegen.
**Warteschleife:** Funkfeuer, Richtung und Radial, Kurven (links nur auf Ansage), Höhe, „expect further clearance“ mit
Uhrzeit – alles zurücklesen. **„maintain … until established“**, dann **„cleared ILS runway … approach“** – erst jetzt
eindrehen. Vor dem FAF zum Tower, Landefreigabe mit Bahn zurücklesen.
:::

:::sim{sim=dcs}
Die KI-Lotsen in DCS geben keine Anflugfreigaben und keine Warteschleifen – über das Funkmenü meldest du dich nur zum
Landen an. Mit menschlichen Lotsen (etwa LotATC über SRS) läuft der Anflug wie hier.
:::

:::sim{sim=bms}
In BMS fragst du bei Approach über das ATC-Menü „Request Vectors for Instrument Approach“ an, am besten vor dem IAF der
Karte. Approach führt dich dann mit Kurs, Höhe und Geschwindigkeit von Punkt zu Punkt des Anflugs und schickt dich am
Endanflugpunkt zum Tower; dort meldest du dich im Endanflug und bekommst die Landefreigabe (BMS Comms & Nav Book 4.38,
S. 24–25). Die Frequenzen am Zielplatz stehen im Comm Plan (UHF 7 Approach, 8 Tower) bzw. auf der Platzkarte.
:::
