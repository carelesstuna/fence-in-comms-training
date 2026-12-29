---
id: z-tanker-track
module: z-tanker
order: 5
title: Track, Anchor und Rechnen am Tanker
summary: Warum der Tanker in einem Rechteck kreist, wer mit der Flugsicherung spricht, was bei Funkausfall gilt – und wie lange ein Flight am Boom hängt.
minutes: 8
xp: 80
goals:
  - text: "Du meldest Center deine Position an der Tankerstrecke."
    steps: [z-tanker-track-call-arip]
  - text: "Du weißt, was bei Funkausfall und ohne Tanker gilt."
    steps: [z-tanker-track-lost-comms, z-tanker-track-abort]
  - text: "Du rechnest aus, wie lange ein Flight am Boom hängt."
    steps: [z-tanker-track-minutes]
sources:
  - title: "FAA JO 7610.14A – Non-Sensitive Procedures and Requirements for Special Operations, Kap. 5 (Aerial Refueling): 5-1-6, 5-2-1 bis 5-2-5, 5-3-1 bis 5-3-3, 5-5-1, 5-5-3"
    url: https://www.faa.gov/air_traffic/publications/atpubs/so_html/chap_5.html
  - title: "FAA JO 7110.65 – 9-2-13 Military Aerial Refueling (Phraseologie, MARSA, Squawk nahe am Tanker, Funkausfall)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap9_section_2.html
  - title: "TO 1F-16CM/AM-1 BMS (Falcon BMS 4.38), Kap. 37.2 und 37.4 – Geschwindigkeit, Höhe, Übergaberate"
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Tabelle A2.3 – Bingo mit Abbruchpunkten und Ausweichplätzen als Briefing-Punkt"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "Korea-BEM Vol. 5 (Korean AF TTP 3-3, 2005), Kap. 6.5.1.1 – Point Parallel (liegt Falcon BMS bei)"
---

## Ein Rechteck am Himmel

Tankerstrecken liegen nicht zufällig. In den USA stehen sie in einem eigenen Verzeichnis und sind so geplant, dass sie den
übrigen Verkehr möglichst wenig stören (FAA JO 7610.14A, 5-1-2). Ein **Track** hat drei feste Punkte: den :term[ARIP] für die
Receiver, den :term[ARCP] für den Tanker und einen Ausflugpunkt. Am ARCP wartet der Tanker in einem Rechteck – für Jets
typisch 60 NM lang und 25 NM breit, meist mit Linkskurven (5-2-1, 5-2-5). Ein **Anchor** ist eine Rennbahn mit mindestens
50 NM langen Schenkeln, 20 NM auseinander; sein ARIP liegt meist 70 NM oder mehr davor (5-3-1, 5-3-3).

In der Höhe bekommt die Strecke einen **Block** aus mindestens drei aufeinanderfolgenden Flight Levels (5-5-1). Darin regeln
Tanker und Receiver ihren Abstand selbst – :term[MARSA]. Für den Funk heißt das:

- **Bis zum ARIP** sprichst du mit der Flugsicherung. Die kann sich den ARIP melden lassen und gibt dich spätestens dort an
  die Tankerfrequenz ab (JO 7110.65, 9-2-13; JO 7610.14A, 5-1-6).
- **Während der Betankung** spricht der **Tanker** für dich mit der Flugsicherung. Unter 5 NM vor dem Tanker verlangt der
  Lotse keinen Codewechsel mehr; schon mit der Freigabe kann er dich bitten, ab 3 NM vor dem Tanker den Transponder auf
  Standby zu schalten (9-2-13).
- **Funkausfall** auf der Strecke: Der Tanker verlässt sie am oberen, der Receiver am unteren Ende des Blocks, beide mit 7600
  mindestens zwei Minuten vorher (9-2-13).

::call{id=z-tanker-report-arip}

---

::drill{id=z-tanker-track-call-arip}

---

::drill{id=z-tanker-track-lost-comms}

---

## Rechnen am Tanker

Wie lange hängt ein Flight am Boom? Die KC-135 gibt einer F-16 im Schnitt rund **2.000 Pfund pro Minute**, die KC-10 rund
3.000 (TO 1F-16CM/AM-1 BMS, 37.4). Vier Flugzeuge mit je 4.000 Pfund brauchen an der KC-135 also gut acht Minuten reine
Tankzeit – dazu kommen die Wechsel am Boom. Genau dafür gibt es Quick Flow.

Und wenn der Tanker nicht kommt? Dann muss der Rest reichen. Für jeden Tankpunkt stehen deshalb im Briefing ein **Bingo** und
die Ausweichplätze, falls die Betankung ausfällt (AFMAN 11-2F-16 V3, Tabelle A2.3). Am Tanker zählt wie immer der niedrigste
Stand im Flight – Joker und Bingo kennst du aus Modul 4, Lektion 9.

---

::drill{id=z-tanker-track-minutes}

---

::drill{id=z-tanker-track-abort}

---

::hangar{id=rendezvous-geometrie}

---

## Merke

:::example
**Track:** ARIP (Receiver), ARCP (Tanker wartet im Rechteck), Ausflugpunkt. **Anchor:** Rennbahn mit langen Schenkeln. Höhe
als **Block**, darin MARSA. **Bis zum ARIP** Flugsicherung (A-R-I-P melden), **danach** spricht der Tanker für dich.
**Funkausfall:** Tanker oben, Receiver unten raus, 7600. **Rechnen:** rund 2.000 Pfund pro Minute an der KC-135. Bingo für den
Fall, dass der Tanker nicht kommt, steht im Briefing.
:::

:::sim{sim=dcs}
In DCS legt der Missionsbau fest, wo der Tanker kreist – meist eine Rennbahn zwischen zwei Wegpunkten in fester Höhe. Ein
Verzeichnis echter Strecken gibt es dort nicht; ARIP und ARCP stehen, wenn überhaupt, im Missionsbriefing.
:::

:::sim{sim=bms}
In BMS hat dein Flugplan einen Tankpunkt, wenn die Mission eine Betankung vorsieht; der Tanker kreist dort in rund 20.000 bis
24.000 Fuß und mit 280 bis 300 Knoten (Training Manual 4D). Die Rechnung mit 2.000 bzw. 3.000 Pfund pro Minute steht im BMS-Dash-1.
:::
