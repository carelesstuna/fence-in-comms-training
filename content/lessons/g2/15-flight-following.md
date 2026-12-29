---
id: g2-flight-following
module: g2
order: 14
title: Flight Following – unterwegs mit Radar
summary: Radar-Begleitung unter VFR anfragen, Squawk und Ident, Verkehrshinweise nach der Uhr, Übergaben und das Ende des Dienstes.
minutes: 11
xp: 100
goals:
  - text: "Du bittest um Flight Following und liest den Squawk zurück."
    steps: [g2-flight-following-build-request, g2-flight-following-squawk, g2-flight-following-ident]
  - text: "Du verstehst Verkehrshinweise nach der Uhr und meldest, ob du den Verkehr siehst."
    steps: [g2-flight-following-clock, g2-flight-following-crab, g2-flight-following-in-sight, g2-flight-following-negative]
  - text: "Du meldest dich nach einer Übergabe und erkennst das Ende des Dienstes."
    steps: [g2-flight-following-checkin, g2-flight-following-terminate, g2-flight-following-match]
sources:
  - title: "FAA AIM 4-1-15 – Radar Traffic Information Service (Dienst nach Arbeitslage, Uhrzeit nach dem Weg über Grund, VFR-Code nach dem Ende)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "FAA AIM 4-1-20 – Transponder and ADS-B Out Operation (IDENT nur auf Anweisung, militärisch I/P, SQUAWK VFR = 1200)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "FAA JO 7110.65 – 2-1-21 Traffic Advisories (Uhrzeit, Entfernung, Richtung, Typ, Höhe; TRAFFIC NO FACTOR/NO LONGER OBSERVED)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_1.html
  - title: "FAA JO 7110.65 – 5-1-9 Radar Service Termination"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap5_section_1.html
  - title: "FAA Pilot/Controller Glossary (FLIGHT FOLLOWING, RADAR CONTACT, TRAFFIC IN SIGHT, NEGATIVE CONTACT, TRAFFIC NO FACTOR)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/
  - title: "SERA.13005 SSR transponder Mode A code setting (VFR-Code 7000 in Europa)"
    url: https://regulatorylibrary.caa.co.uk/923-2012/Content/Regs/03000_SERA13005_SSR_transponder_Mode_A_code_setting.htm
---

## Nach Sicht – aber nicht allein

Du hast den Platz verlassen und fliegst nach Sicht (**VFR**) zum Zielplatz. Niemand muss dich jetzt führen: Du
navigierst selbst, hältst Abstand zu Wolken und Gelände und schaust nach anderem Verkehr. Trotzdem kannst du dir
einen Lotsen dazuholen. Er verfolgt dich auf dem Radar und sagt dir, wenn dir ein anderes Flugzeug nahekommt. Im
Funk heißt das **Flight Following**, in der FAA-Vorschrift „traffic advisories“ (AIM 4-1-15).

Drei Dinge musst du dazu wissen:

- Der Dienst läuft **nach Arbeitslage**. Hat der Lotse zu viel zu tun, lehnt er ab oder hört auf – ohne Begründung.
- Er **ersetzt nicht dein Rausschauen**. Ausweichen, Wolkenabstand und Gelände bleiben deine Sache. Einen Kurs um den
  Verkehr herum bekommst du nur, wenn du darum bittest.
- Solange du ihn nutzt, **bleibst du auf der Frequenz**. Willst du weg, sagst du es vorher.

Die Anfrage geht an die Radarstelle, bei der du gerade bist – nach dem Abflug meist Departure:

::call{id=g2-ff-request}

---

::drill{id=g2-flight-following-build-request}

---

::drill{id=g2-flight-following-squawk}

---

## Squawk und Ident

Ein Radar sieht zuerst nur Punkte. Mit dem **Squawk**, einem eigenen vierstelligen Code, wird einer davon zu dir. Was
ein Transponder ist und welche Codes reserviert sind, steht auf der Seite
[Squawk, Transponder und IFF](/wissen/squawk-transponder-iff). Hier zählen zwei Anweisungen:

- **„squawk …“** mit vier Ziffern: Code einstellen und zurücklesen.
- **„squawk ident“** oder „squawk … and ident“: die **Ident-Taste** drücken. Dein Punkt leuchtet auf dem Schirm
  kurz auf, und der Lotse weiß sicher, welcher du bist. In Militärflugzeugen heißt die Taste oft **I/P**
  (Identification of Position). Ohne Aufforderung drückst du sie nie (FAA AIM 4-1-20).

::call{id=g2-squawk-ident}

Bekommst du keinen Code, fliegst du mit dem Code für Sichtflug: in den USA **1200**, in Europa meist **7000**. Die
Anweisung dazu heißt **„squawk VFR“**.

---

::drill{id=g2-flight-following-ident}

---

## Verkehr nach der Uhr

Sieht der Lotse ein anderes Flugzeug auf deinem Weg, meldet er es dir. Die Richtung kommt **nach der Uhr**: 12 Uhr ist
vorn, 3 Uhr rechts, 6 Uhr hinten, 9 Uhr links. Dazu Entfernung, Flugrichtung, Typ und Höhe, soweit er sie kennt
(FAA JO 7110.65, 2-1-21):

::call{id=g2-traffic-advisory}

::sketch{kind=clock}

Eine Feinheit: Das Radar sieht, wohin du dich **über Grund** bewegst – nicht, wohin deine Nase zeigt. Hältst du gegen
Seitenwind vor, steht der gemeldete Verkehr deshalb etwas neben der Zahl (AIM 4-1-15).

Deine Antwort ist kurz:

| Du sagst | Bedeutung |
|---|---|
| traffic in sight | Ich sehe ihn. |
| negative contact | Ich sehe ihn nicht. Dahinter darfst du um einen Kurs bitten, der dich um ihn herumführt. |
| looking | Ich suche noch. (Praxis, kein Wort aus der Vorschrift) |

„tally“ und „no joy“ meinen im Einsatz dasselbe – das ist Brevity, nicht die Sprache der Flugsicherung.

---

::drill{id=g2-flight-following-clock}

---

::drill{id=g2-flight-following-crab}

---

::drill{id=g2-flight-following-in-sight}

---

::drill{id=g2-flight-following-negative}

---

## Übergaben und das Ende

Unterwegs verlässt du den Bereich eines Lotsen. Er gibt dich weiter, mit „contact“ und der neuen Frequenz – wie beim
Wechsel vom Tower zu Departure. Beim neuen Lotsen meldest du dich nur mit **Rufzeichen und Höhe**. Deine Daten hat er
schon vom alten.

::call{id=g2-ff-handoff}

Ändert sich deine Reiseflughöhe, sagst du es dem Lotsen vorher. Am Ende gibt es zwei Wege:

- Du fliegst einen Platz **mit Tower** an: Der Lotse schickt dich mit „contact tower“ weiter. Damit endet sein Dienst
  von selbst.
- Du fliegst einen Platz **ohne Tower** an, oder du willst nicht mehr: Er beendet den Dienst ausdrücklich. Du liest
  zurück und stellst den VFR-Code ein.

::call{id=g2-ff-terminate}

Willst du selbst aufhören, sag es, bevor du die Frequenz verlässt (AIM 4-1-15).

---

::drill{id=g2-flight-following-checkin}

---

::drill{id=g2-flight-following-terminate}

---

::drill{id=g2-flight-following-match}

---

::hangar{id=uhr-am-himmel}

---

## Merke

:::example
**Flight Following** = Radar-Begleitung unter VFR, nach Arbeitslage. Anfrage: Adressat, Rufzeichen, Höhe, „VFR to …“,
„request flight following“. **squawk** = Code einstellen und zurücklesen, **ident** = Taste drücken. Verkehr kommt nach
der Uhr – Antwort „traffic in sight“ oder „negative contact“. Beim neuen Lotsen nur Rufzeichen und Höhe. Am Ende
„squawk VFR“: 1200 (USA), meist 7000 (Europa).
:::

:::layer{layer=community}
Mit menschlichen Lotsen auf Sim-Servern (z. B. LotATC über SRS) läuft Flight Following genau so. Wer gerade lotst,
legt die Frequenzen im Missionsbriefing fest – schau dort nach, welche Stelle für die Strecke zuständig ist.
:::

:::sim{sim=dcs}
Die KI-Lotsen in DCS bieten keine Radar-Begleitung und keine Verkehrshinweise. Auf Servern ohne menschliche Lotsen
übst du den Funk deshalb hier – und schaust in der Sim selbst raus.
:::

:::tip
**Außerhalb der USA:** In Europa heißt der vergleichbare Dienst je nach Land anders, etwa „traffic information“ oder Fluginformationsdienst.
Die App bleibt bei der US-Form.
:::
