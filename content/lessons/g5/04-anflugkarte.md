---
id: g5-anflugkarte
module: g5
order: 4
title: Anflugkarten lesen
summary: Die vier Teile einer Anflugkarte, die Frequenzen im Kopf, den Anflug vorher briefen – und was von der Karte im Funk vorkommt.
minutes: 10
xp: 100
goals:
  - text: "Du findest die Frequenzen im Kopf einer Anflugkarte."
    steps: [m2-l7-strip-order, m2-l7-tap-tower, m2-l7-tower-bold]
  - text: "Du briefst einen Anflug mit Entscheidungshöhe und Fehlanflug von der Karte."
    steps: [g5-anflugkarte-form, g5-anflugkarte-tap-missed, g5-anflugkarte-tap-da, g5-anflugkarte-readback-chart]
sources:
  - title: "FAA Aeronautical Chart Users' Guide, 9 Jul 2026 – Terminal Procedures Publication (S. 100–103, 122–123)"
    url: https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/aero_guide/
  - title: "FAA AIM 4-4-7 Pilot Responsibility upon Clearance Issuance (Höhen aus Verfahren nicht zurücklesen)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_4.html
  - title: "FAA AIM 5-4-6 Approach Clearance (CLEARED APPROACH ohne Art)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_4.html
  - title: "FAA JO 7110.65 – 4-8-1 Approach Clearance (Name des Anflugs wie auf der Karte), 4-8-9 Missed Approach"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_8.html
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Abs. 4.7.2 – Anflugkategorie E bzw. D"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "Falcon BMS 4.38 Comms & Nav Book (liegt BMS bei, im Installationsordner unter Docs), S. 99–121 – Karten lesen"
---

## Die Anflugkarte

Die Platzkarte aus Modul 2, Lektion 2 ist für den Boden gemacht. Für den Anflug nach Instrumenten gibt es eine eigene
Karte: die **Anflugkarte** (Approach Plate) – ein Instrumentenanflug auf eine bestimmte Bahn, auch ohne Sicht zur Bahn.
Sie hat vier Teile, von oben nach unten:

1. **Kopf (Briefing Strip)** – drei schmale Streifen:
   - **oben:** Navigationshilfe (z. B. :term[ILS] (Instrumentenlandesystem) mit Frequenz und Kennung oder TACAN-Kanal), Anflugkurs,
     Landestrecke, Aufsetzzonenhöhe (TDZE) und Platzhöhe
   - **Mitte:** Hinweise und der **Fehlanflug** als Text
   - **unten:** die **Frequenzen**, von links nach rechts in der Reihenfolge des Anflugs: ATIS →
     Approach → **Tower** (fett) → Ground → Clearance Delivery
2. **Draufsicht (Plan View):** der Weg von oben – Einflugpunkte (IAF), weitere :term[Fixes] (Wegpunkte),
   Warteschleifen (Muster, in denen du auf die nächste Freigabe wartest), der Fehlanflug gestrichelt und der
   **MSA-Kreis** mit den Mindesthöhen für Notfälle.
3. **Profil:** die Höhen entlang des Anflugs, der Gleitpfad und der **FAF** (Beginn des Endanflugs, als
   Malteserkreuz). Kurz davor übergibt Approach an den Tower.
4. **Minima:** die Mindestwerte für den Anflug. Dazu gehören die Entscheidungshöhe (dort entscheidest du,
   ob du weiterfliegst oder durchstartest, je nachdem, ob du die nötigen Sichtmerkmale hast) und die Sicht,
   je Flugzeugkategorie (eingeteilt nach Anfluggeschwindigkeit). Kampfjets sind schnell: Die F-16 zählt laut
   USAF-Vorschrift zu Kategorie E und darf, wenn es dafür keine Minima gibt, unter Bedingungen die von D nutzen
   (AFMAN 11-2F-16 V3, Abs. 4.7.2).

Militärische und zivile Karten sehen sich sehr ähnlich: Die US-Streitkräfte nutzen dasselbe Grundformat wie die FAA. Die
Lernkarten in dieser App sind schematisch und kürzer: Der Kopf ist in drei Spalten geteilt, und die Frequenzen stehen
rechts untereinander, in derselben Reihenfolge. Geh die Karte einmal von oben nach unten durch – jeder blaue Punkt
erklärt dir einen Teil mit den Werten genau dieses Anflugs:

::chart{kind=approach annotate}

---

::drill{id=m2-l7-strip-order}

---

::drill{id=m2-l7-tap-tower}

---

## Den Anflug briefen

Im Endanflug ist keine Zeit zum Suchen. Deshalb gehst du die Karte vorher einmal durch – am besten schon im Reiseflug,
spätestens wenn Approach dir sagt, welchen Anflug du erwarten sollst. Vier Werte gehören immer dazu:

| Was | Wo auf der Karte | Wozu |
|---|---|---|
| **Endanflugkurs** und Navigationshilfe | Kopf, oben | Funkfeuer einstellen, Kurs setzen |
| **Höhe am FAF** | Profil | auf dieser Höhe den Gleitpfad bzw. den Endanflug beginnen |
| **Mindesthöhe** (DA bzw. MDA) | Kopf bzw. Minima | spätestens hier entscheiden: landen oder durchstarten |
| **Fehlanflug** | Kopf, Mitte, und Draufsicht | was du fliegst, wenn es nicht klappt |

Dazu ein Blick auf die **Frequenzen** (in der Reihenfolge, in der du sie brauchst) und auf die **MSA** – die Höhe, auf
die du steigst, wenn du die Orientierung verlierst.

Probier es an der Karte aus: Die nächste Übung zeigt dir einen gewürfelten Anflug.

---

::drill{id=g5-anflugkarte-form}

---

::drill{id=g5-anflugkarte-tap-missed}

---

::drill{id=g5-anflugkarte-tap-da}

---

## Die Karte im Funk

Was auf der Karte steht, taucht im Funk an drei Stellen auf:

- **Der Name des Anflugs.** Lotsen nennen ihn so, wie er auf der Karte steht – Art und Bahn, etwa „ILS runway …“
  (FAA JO 7110.65, 4-8-1). So fragst du ihn auch an. Sagt der Lotse nur „cleared approach“ ohne Art, darfst du jeden
  Anflug dieses Platzes wählen (AIM 5-4-6).
- **Die Höhen.** Höhen, die in einem veröffentlichten Verfahren stehen, liest du **nicht** zurück – außer der Lotse nennt
  sie ausdrücklich (AIM 4-4-7). Was er sagt, liest du zurück.
- **Der Fehlanflug.** Die Freigabe für den Anflug schließt den Fehlanflug der Karte ein (JO 7110.65, 4-8-9). Braucht der
  Lotse etwas anderes, sagt er es dir.

So klingt der Erstanruf bei Approach, wenn du den Anflug von der Karte anfragst:

::call{id=g5-app-checkin}

---

::drill{id=m2-l7-tower-bold}

---

::drill{id=g5-anflugkarte-readback-chart}

---

::hangar{id=jeppesen-black-book}

---

## Merke

:::example
**Anflugkarte:** Kopf mit Navigationshilfe, Fehlanflug und den Frequenzen in Gebrauchsreihenfolge (Tower fett), darunter
Draufsicht, Profil, Minima. **Vorher briefen:** Kurs, Höhe am FAF, Mindesthöhe, Fehlanflug – dazu Frequenzen und MSA.
**Im Funk:** den Anflug mit dem Namen von der Karte anfragen, Kartenhöhen nur zurücklesen, wenn der Lotse sie nennt.
:::

:::sim{sim=dcs}
DCS bringt echte Anflugkarten im Kneeboard mit (RShift+K), aber nicht für jede Karte – welche es gibt, steht in Modul 2,
Lektion 2. Wo keine beiliegen, hilft das Missionsbriefing oder eine Karte aus der Community.
:::

:::sim{sim=bms}
BMS bringt für Südkorea und Japan echte Anflug- und Abflugkarten mit (im BMS-Ordner unter `Docs\03 KTO Charts`). Bei
Frequenzen gelten die BMS-eigenen Karten und das Briefing.
:::
