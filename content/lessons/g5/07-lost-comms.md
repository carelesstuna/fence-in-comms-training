---
id: g5-lost-comms
module: g5
order: 7
title: Durchstarten und Funkausfall unter IFR
summary: Fehlanflug fliegen und melden, und wenn der Funk in den Wolken ausfällt – Route, Höhe und Zeitpunkt nach der FAA-Regel, Squawk 7600 und was der Lotse dann tut.
minutes: 12
xp: 110
goals:
  - text: "Du meldest einen Fehlanflug und fliegst ihn nach Verfahren."
    steps: [g5-lost-comms-call-missed, g5-lost-comms-missed-what]
  - text: "Du weißt bei Funkausfall in den Wolken Route, Höhe und Zeitpunkt."
    steps: [g5-lost-comms-route, g5-lost-comms-altitude, g5-lost-comms-leave-hold]
  - text: "Du handelst richtig, wenn nur der Sender schweigt oder du klare Sicht hast."
    steps: [g5-lost-comms-ident-silence, g5-lost-comms-vfr]
sources:
  - title: "FAA AIM 5-4-21 Missed Approach, 5-4-3 Approach Control"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_4.html
  - title: "FAA AIM 5-3-3 Additional Reports (Fehlanflug melden, nächste Freigabe erbitten)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_3.html
  - title: "FAA JO 7110.65 – 4-8-9 Missed Approach"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_8.html
  - title: "14 CFR 91.185 IFR operations: Two-way radio communications failure"
    url: https://www.ecfr.gov/current/title-14/part-91/section-91.185
  - title: "FAA AIM 6-4-1 Two-way Radio Communications Failure, 6-4-2 Transponder, 6-4-3 Reestablishing Radio Contact"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_4.html
  - title: "FAA JO 7110.65 – 10-4-4 Communications Failure (REPLY NOT RECEIVED, … OBSERVED)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap10_section_4.html
  - title: "FAA Pilot/Controller Glossary (Missed Approach, Lost Communications, Expect (Altitude) at (Time) or (Fix))"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-m.html
---

## Durchstarten nach Instrumenten

Siehst du an der Entscheidungshöhe die Bahn nicht, startest du durch und fliegst den **Fehlanflug** (missed approach).
Welchen, steht auf der Anflugkarte – die Freigabe für den Anflug schließt ihn ein (FAA JO 7110.65, 4-8-9). Gibt dir der
Lotse stattdessen Kurse, gelten die (AIM 5-4-21). Und startest du früher durch, fliegst du erst bis zum Fehlanflugpunkt
weiter, bevor du drehst – nur dort ist der Weg frei von Hindernissen.

Gefunkt wird danach, nicht davor: erst das Flugzeug sicher in den Steigflug bringen, dann „missed approach“ melden. Nach
einem Fehlanflug sagst du außerdem, was du jetzt willst – noch einen Anflug oder einen anderen Platz (AIM 5-3-3):

::call{id=g5-missed-approach}

---

::drill{id=g5-lost-comms-call-missed}

---

::drill{id=g5-lost-comms-missed-what}

---

## Funkausfall: die Regel für die Wolken

Fällt unter IFR der Funk aus, weiß der Lotse nicht, was du tust – es sei denn, du tust, was die Regel sagt. Genau darauf
baut er: Er hält den Luftraum frei, in dem er dich erwartet (AIM 6-4-1). Die Regel steht in **14 CFR 91.185**:

**Bist du in Sichtflugbedingungen** oder kommst hinein: nach Sicht weiterfliegen und landen, sobald es vernünftig geht.

**Bist du in den Wolken**, gilt:

| | Was | So steht es in der Regel |
|---|---|---|
| **Route** | die erste, die es gibt | **A**ssigned – aus der letzten Freigabe; **V**ectored – wirst du geführt, direkt zu dem Punkt, zu dem die Kurse führen sollten; **E**xpected – die angekündigte Route; **F**iled – die aus dem Flugplan |
| **Höhe** | die **höchste** von dreien, je Streckenabschnitt | **M**inimum – die Mindesthöhe für IFR; **E**xpected – die angekündigte Höhe, ab der genannten Zeit bzw. dem Punkt; **A**ssigned – die zuletzt zugewiesene |
| **Wann runter** | | Ist die Freigabegrenze der Punkt, an dem dein Anflug beginnt: so nah wie möglich an der Zeit aus „expect further clearance“, sonst an deiner geplanten Ankunftszeit |

Die Merkwörter **AVEF** und **MEA** sind Eselsbrücken aus der Pilotenausbildung, keine Wörter der Vorschrift. Hier zeigt
sich, warum du „expect …“ aus Freigabe und Warteschleife immer zurückliest: Ohne Funk sind das deine Anweisungen.

Dazu kommen zwei Handgriffe: den Transponder auf **7600** stellen (AIM 6-4-2) und weiter versuchen, jemanden zu erreichen
– auf der letzten Frequenz, über eine andere Stelle oder auf der Notfrequenz 121,5 (AIM 6-4-3). Was unter Sichtflug bei
Funkausfall gilt – Lichtzeichen vom Tower und Landung über die Platzrunde –, ist Thema in Modul 3 (Guard & Notfälle).

---

::drill{id=g5-lost-comms-route}

---

::drill{id=g5-lost-comms-altitude series=2/4}

---

::drill{id=g5-lost-comms-leave-hold}

---

## Wenn nur der Sender schweigt

Oft fällt nicht das ganze Funkgerät aus, sondern nur der Sender – du hörst den Lotsen, er dich nicht. Dann sucht er dich
mit anderen Mitteln (FAA JO 7110.65, 10-4-4): Er ruft dich auf Notfrequenzen, über die Sprachkanäle von Funkfeuern oder
über andere Stellen, und er bittet dich, **mit dem Transponder oder mit Kurven** zu antworten:

::call{id=g5-lostcomms-ident}

Du sagst nichts – du drückst die Ident-Taste oder fliegst die verlangte Kurve. Sieht er es, sagt er „ident observed“, und
ihr könnt euch so weiter verständigen.

:::tip
Auch im Verband kann der Funk ausfallen. Wie man sich im Flight ohne Worte verständigt, steht in Modul 4, Lektion 10.
:::

---

::drill{id=g5-lost-comms-ident-silence}

---

::drill{id=g5-lost-comms-vfr}

---

::hangar{id=was-der-lotse-tut}

---

## Merke

:::example
**Fehlanflug:** fliegen, dann melden – „missed approach“ und gleich die nächste Bitte. Ohne andere Anweisung gilt der
Fehlanflug der Karte. **Funkausfall nach Sicht:** nach Sicht weiter, sobald es vernünftig ist, landen. **Funkausfall in
Wolken:** Route nach AVEF, Höhe die höchste nach MEA, Anflug zur Zeit aus „expect further clearance“. Transponder
**7600**, weiter rufen. Hörst du den Lotsen noch, antworte mit Ident oder Kurven.
:::

:::sim{sim=dcs}
Die KI-Lotsen in DCS bemerken einen Funkausfall nicht und werten 7600 nicht aus. Mit menschlichen Lotsen (etwa LotATC über
SRS) gilt dasselbe wie hier – und das Briefing kann eigene Regeln für den Ausfall festlegen.
:::
