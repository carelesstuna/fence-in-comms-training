---
id: m2-l7
module: g2
order: 2
title: Platzkarten lesen
summary: Wo auf einer Flugplatzkarte die Frequenzen stehen, was der Rest bedeutet – und welche Quelle gilt, wenn Karten sich widersprechen.
minutes: 7
xp: 80
goals:
  - text: "Du liest die Frequenzen aus dem Funkblock einer Platzkarte."
    steps: [m2-l7-airport-form]
  - text: "Du kennst die wichtigsten Abkürzungen auf Platz- und Anflugkarten."
    steps: [m2-l7-match-abbr]
  - text: "Du weißt, welche Quelle gilt, wenn sich Karten widersprechen."
sources:
  - title: "FAA Aeronautical Chart Users' Guide, 9 Jul 2026 – Terminal Procedures Publication (S. 100–103, 122–123)"
    url: https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/aero_guide/
  - title: "Falcon BMS 4.38 Comms & Nav Book (liegt BMS bei, im Installationsordner unter Docs), S. 99–121 – Karten lesen"
  - title: "DCS World, Kneeboard-Karten der Terrains Caucasus, Nevada, Kola, Syria (im DCS-Ordner Mods\\terrains)"
---

## Die Karte für den Boden

Für jeden Flugplatz gibt es Karten, die dir beim Funken helfen. Für einen Flug nach Sicht brauchst du vor allem eine:
die **Platzkarte** (Airport Diagram), den Flugplatz von oben. Sie ist für die **Bewegungen am Boden** gemacht: Bahnen,
Rollwege, Parkplätze. Ganz oben steht ein **Funkblock** mit den Platzfrequenzen.

Fliegst du nach Instrumenten, kommt die **Anflugkarte** dazu – ein Anflug auf eine bestimmte Bahn, auch ohne Sicht. Sie
kommt in Modul 5, Lektion 4 (Anflugkarten lesen).

Militärische und zivile Karten sehen sich sehr ähnlich: Die US-Streitkräfte nutzen dasselbe
Grundformat wie die FAA. Was du hier lernst, gilt in DCS und BMS gleichermaßen.

---

## Die Platzkarte

Was auf einer Platzkarte steht:

- **Funkblock:** ATIS, Tower, Ground (GND CON), oft :term[Clearance Delivery] (CLNC DEL) – in der Reihenfolge der
  Ankunft, wie im Kopf der Anflugkarte. An Militärplätzen kommen :term[Base Ops] (Platzbetrieb des Militärplatzes) und
  :term[PMSV] (Wetterberatung) dazu. Beim Tower stehen häufig zwei Frequenzen – UHF und VHF.
- **Bahnen** mit Nummer, genauem magnetischem Kurs, Länge und Breite, Höhe der Bahnenden.
- **Rollwege** mit ihren Buchstaben – genau die, die Ground dir in der Rollfreigabe nennt.
- **:term[Fangseile]** (arresting gear) an Militärplätzen, Parkflächen, Tower, Navigationshilfen (:term[TACAN]).
- **Hot Spots**: Kreuzungen, an denen es schon öfter Missverständnisse gab.
- **Platzhöhe** und Missweisung (der Unterschied zwischen magnetischem und rechtweisendem Norden, mehr dazu in Modul E1, Lektion 3).

So sieht das an einem Platz aus deiner Sim aus. Fahr mit der Maus über die blauen Punkte – oder tippe sie an –,
dann erklärt dir die Karte, was dort steht:

::chart{kind=airport annotate}

Mit der Platzkarte auf dem Knie verstehst du eine Rollfreigabe wie „taxi via Alfa, Charlie, hold short
runway …“ auf Anhieb – und brauchst kein :term[progressive taxi] (bei dem Ground dich Abschnitt für Abschnitt führt).

---

::drill{id=m2-l7-airport-form repeat=2}

---

::hangar{id=hot-spots}

---

::drill{id=m2-l7-match-abbr}

---

## Wenn sich Karten widersprechen

Echte Karten und Sims passen nicht immer zusammen. In DCS hat jeder Platz standardmäßig nur **eine**
ATC-Frequenz pro Band, obwohl die echte Karte getrennte Frequenzen für Ground und Tower nennt. In BMS
weichen die echten Anflugkarten im Kartenordner teils von den Frequenzen der BMS-Lotsen ab.

:::example
**Rangfolge der Quellen:** Briefing und Comm Card der Mission → Karte der Sim → echte Karte. Und
immer gilt: Was dir ein Lotse gerade sagt, schlägt alles Gedruckte.
:::

:::sim{sim=dcs}
DCS bringt echte Karten im Kneeboard mit (RShift+K), aber nicht für jede Karte:
- **Caucasus:** Platzkarte, Sichtanflugkarte und teils PAR-Karte je Platz. Unten steht ein
  Frequenzstreifen Tower | Radar | Final | TACAN | ILS.
- **Nevada:** FAA/USAF-Platzkarten und Anflugkarten, z. B. Nellis.
- **Kola:** echte Anflugkarten aus Finnland, Norwegen und Schweden.
- **Syria:** Platzkarten für Akrotiri, Incirlik und Beirut.

Für Persian Gulf, Afghanistan, Iraq, Sinai und Germany Cold War liegen keine Karten bei. Dort hilft
nur das Missionsbriefing – oder Karten aus der Community.
:::

:::sim{sim=bms}
BMS erzeugt für alle Plätze in Korea vier eigene Karten. Sie liegen im BMS-Installationsordner unter
`Docs\03 KTO Charts` (standardmäßig `C:\Falcon BMS 4.38\Docs\03 KTO Charts`):
- **AGC:** Platzkarte mit grünem Funkblock oben rechts, TACAN und Platzhöhe in der Fußzeile
- **APC:** Parkplätze je Bahn
- **LOC:** Umgebungskarte 50 × 50 NM mit MSA-Rose und einer kompletten Frequenztabelle – die beste
  Funkkarte auf einer Seite
- **EOR:** Flächen zum Scharf- und Entschärfen am Bahnende samt Platzfrequenzen

Dazu kommen echte Anflug- und Abflugkarten für Südkorea und Japan. Verlass dich bei Frequenzen auf die
BMS-eigenen Karten und das Briefing.
:::

---

## Merke

:::example
**Platzkarte:** für den Boden – Funkblock oben (ATIS, Tower, Ground, oft Clearance Delivery), Bahnen, Rollwege, Hot Spots.
**Widerspruch?** Briefing vor Sim-Karte vor echter Karte – und was ein Lotse gerade sagt, schlägt alles Gedruckte. Die
Anflugkarte für den Flug nach Instrumenten kommt in Modul 5.
:::
