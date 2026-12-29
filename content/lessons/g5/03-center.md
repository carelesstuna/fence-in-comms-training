---
id: g5-center
module: g5
order: 3
title: Unterwegs mit Center
summary: Übergabe an die Streckenkontrolle, Erstanruf mit Höhe, Sinkflug mit Luftdruck, „at pilot's discretion“, ein Höhenblock für Übungen und der Weg ins MOA und wieder heraus.
minutes: 12
xp: 100
goals:
  - text: "Du liest die Übergabe an Center zurück und meldest dich mit deiner Höhe."
    steps: [g5-center-handoff, g5-center-build-checkin]
  - text: "Du verstehst Sinkfreigaben, auch „at pilot's discretion“."
    steps: [g5-center-call-descent, g5-center-pd]
  - text: "Du bittest um einen Höhenblock und weißt, wer über das MOA entscheidet."
    steps: [g5-center-build-block, g5-center-call-block, g5-center-moa-who]
sources:
  - title: "FAA AIM 5-3-1 ARTCC Communications (Sektoren, Frequenzwechsel, Erstanruf LEVEL … bzw. LEAVING … CLIMBING TO …)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_3.html
  - title: "FAA AIM 4-4-3 Clearance Items (Höhenwechsel vorher anfragen), 4-4-10 Adherence to Clearance (at pilot's discretion)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_4.html
  - title: "FAA JO 7110.65 – 4-5-7 Altitude Information (DESCEND AT PILOT'S DISCRETION, MAINTAIN BLOCK … THROUGH …)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_5.html
  - title: "FAA JO 7110.65 – 4-2-5 Route or Altitude Amendments (CLEARED DIRECT … AIRPORT)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_2.html
  - title: "FAA JO 7110.65 – 2-1-11 Use of MARSA (Zugang zu Sperr- und Übungsgebieten regelt die militärische Seite)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_1.html
  - title: "FAA AIM 3-4-5 Military Operations Areas"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap3_section_4.html
  - title: "FAA Pilot/Controller Glossary (Pilot's Discretion, Maintain)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-p.html
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), 4.2.3.1.2.5 – Höhenblock für eine Übung unter ATC"
---

## Center – die Strecke zwischen den Plätzen

Departure kümmert sich um den Abflug, Approach um den Anflug. Dazwischen liegt die **Streckenkontrolle**, :term[Center].
Sie betreut große Gebiete und ist in **Sektoren** geteilt, jeder mit eigener Frequenz. Fliegst du von einem Sektor in den
nächsten, gibt dich der Lotse weiter (AIM 5-3-1) – das kennst du schon vom Flight Following in Modul 2, Lektion 15.

Wie Center in deiner Mission heißt und auf welcher Frequenz sie sitzt, steht im **Missionsbriefing** bzw. auf der
**Comm Card**. Im echten US-Luftraum tragen die Stellen den Namen einer Stadt („Los Angeles Center“); in den Übungen hier
heißt sie einfach „Center“.

Beim Erstanruf nennst du nur Rufzeichen und Höhe, auf hundert Fuß genau. Hältst du deine Höhe, sagst du **„level“**,
im Steigflug „leaving …, climbing to …“ (AIM 5-3-1):

::call{id=g5-center-checkin}

---

::drill{id=g5-center-handoff}

---

::drill{id=g5-center-build-checkin}

---

## Höher, tiefer – und wann

Eine andere Höhe fragst du an, **bevor** du sie brauchst: „request flight level …“ (AIM 4-4-3). Wird sie dir nicht
gleich gegeben, hörst du oft, wann es klappt.

Zum Zielplatz hin lässt Center dich sinken. Sinkst du unter die Übergangshöhe, kommt der **Luftdruck** der Gegend mit –
du stellst ihn ein, wenn du die Übergangshöhe durchfliegst, und liest ihn zurück:

::call{id=g5-center-descent}

Eine Sinkfreigabe führst du sofort aus (AIM 4-4-10). Anders bei **„descend at pilot's discretion, maintain …“** (FAA
JO 7110.65, 4-5-7): Dann bestimmst du selbst, wann und wie schnell du sinkst, und darfst unterwegs eine Zwischenhöhe
halten. Nur: Eine Höhe, die du einmal verlassen hast, fliegst du ohne neue Freigabe nicht wieder an (Pilot/Controller
Glossary).

---

::drill{id=g5-center-call-descent series=2/4}

---

::drill{id=g5-center-pd}

---

## Ein Block statt einer Höhe

Manche Aufgaben unterwegs brauchen Platz nach oben und unten – etwa eine Übung mit dem Radar, bei der der Flight um seine
Höhe herum manövriert. Dann bittet der Lead nicht um eine Höhe, sondern um einen **Block**. Die FAA kennt dafür die
Anweisung „maintain block … through …“ (JO 7110.65, 4-5-7): Jede Höhe zwischen Unter- und Obergrenze ist frei, ohne
weitere Meldung. Das Korea-BEM beschreibt genau diesen Fall – der Lead fragt den Block an, und alle bleiben jederzeit
darin.

::call{id=g5-center-block}

---

::drill{id=g5-center-build-block}

---

::drill{id=g5-center-call-block}

---

## Ins MOA und wieder heraus

Ein **MOA** (Military Operations Area) ist ein Luftraum, in dem Militärflugzeuge üben – Luftkampf, Abfangen,
Formationsflug. Ist es aktiv, hält die Flugsicherung anderen IFR-Verkehr davon fern oder führt ihn mit Abstand hindurch
(AIM 3-4-5).

Wer hinein darf, entscheidet **nicht** der Center-Lotse: Das Gebiet meldet die militärische Planung vorher an, und die
Piloten müssen die Freigabe dafür haben (FAA JO 7110.65, 2-1-11). Im Gebiet staffeln sich die Militärflugzeuge oft selbst
– das heißt :term[MARSA]. Für dich heißt das: Was im MOA gilt, steht im **Missionsbriefing**.

Fertig mit der Übung, brauchst du wieder eine Freigabe für den Weg nach Hause. Den genauen Wortlaut der Anfrage legen die
FAA-Quellen nicht fest – die Antwort des Lotsen schon:

::call{id=g5-center-moa-exit}

:::sim{sim=dcs}
In DCS gibt es keine KI-Streckenkontrolle. Center gibt es nur mit menschlichen Lotsen, etwa über LotATC und SRS – welche
Stelle wofür zuständig ist und wo die Übungsgebiete liegen, steht im Missionsbriefing.
:::

:::sim{sim=bms}
Auch BMS hat keine Center-Stelle für die KI-Flüge. Die Übungsgebiete und ihre Höhen stehen im Briefing; mit menschlichen
Lotsen über die Voice-Kommunikation läuft es wie hier.
:::

---

::drill{id=g5-center-moa-who}

---

::hangar{id=nellis-1958}

---

## Merke

:::example
**Übergabe:** „contact Center …“ – Frequenz zurücklesen, wechseln, melden mit Rufzeichen und „level …“ bzw. „leaving …,
climbing to …“. **Sinkflug:** Höhe und Luftdruck zurücklesen, sofort sinken – außer bei „at pilot's discretion“: dann
selbst wählen, aber nie zurück auf eine verlassene Höhe. **Block:** „maintain block … through …“ = jede Höhe dazwischen.
**MOA:** Zugang regelt das Missionsbriefing, zurück auf die Strecke nur mit neuer Freigabe.
:::

Auf der Strecke geht es dem Zielplatz entgegen – und der wird nach Instrumenten mit einer Anflugkarte angeflogen. Die
kommt in der nächsten Lektion.
