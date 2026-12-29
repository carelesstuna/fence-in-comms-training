---
id: g1-einflug
module: g1
order: 7
title: Von außen dazukommen
summary: Zehn Meilen vorher ansagen, den Luftdruck einstellen und unter 45° in den Gegenanflug einfliegen.
minutes: 8
xp: 50
goals:
  - text: "Du kannst dich zehn Meilen vorher und beim Einflug in die Runde ansagen."
    steps: [g1-einflug-call-inbound, g1-einflug-tap-entry, g1-einflug-tap-entry-right, g1-einflug-call-entering, g1-einflug-entry]
  - text: "Du sprichst den Luftdruck als „altimeter“ bzw. „QNH“."
    steps: [g1-einflug-input-pressure, m1-l3-match-kinds]
sources:
  - title: "FAA AIM 4-1-9 – Traffic Advisory Practices at Airports Without Operating Control Towers (c, f, g.4, g.8)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "FAA AIM 4-3-3 – Traffic Patterns (Abbildung „Traffic Pattern Operations Single Runway“), 4-3-4 Signalkreis"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html
  - title: "FAA AC 90-66C – Non-Towered Airport Flight Operations (2023), 11.2, 11.3, 11.10"
    url: https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_90-66C.pdf
---

## Zehn Meilen vorher

Du warst unterwegs und kommst zurück zum Platz. Ab etwa **zehn Meilen** vor dem Platz hörst du die Platzfrequenz und
sagst dich an (FAA AIM 4-1-9). Die Ansage sagt drei Dinge:

- **wo** du bist – vom Platz aus gesehen, mit Entfernung und Himmelsrichtung: „ten miles north“
- **wie hoch** – in Fuß, wie der Höhenmesser sie zeigt
- **was** du vorhast – landen, und ob du gerade sinkst

„ten miles“ weicht von der Regel „Ziffer für Ziffer“ ab ([Die Platzfrequenz und Zahlen im Funk](/lesson/m1-l3)): Runde
Entfernungen hört man auf der Platzfrequenz oft als Wort. Lotsen sprechen Meilen ziffernweise, „one zero miles“ (FAA JO
7110.65 2-4-17). Beides ist richtig, die App nimmt beides an.

::call{id=g1-traffic-inbound}

Schon vorher findest du heraus, welche Piste benutzt wird: aus dem Wind (Briefing, Wetteransage) und aus dem, was die
anderen auf der Frequenz ansagen. Wer unsicher ist, überfliegt den Platz **höher als die Runde** und schaut sich
Windsack und Signalkreis von oben an (AC 90-66C, 11.2).

---

::drill{id=g1-einflug-call-inbound}

---

## Der Luftdruck: QNH bzw. altimeter

Damit dein Höhenmesser dieselbe Höhe zeigt wie bei allen anderen in der Runde, stellst du vor dem Einflug den
**:term[QNH]** ein, in der US-Form das *altimeter setting*. Der QNH ist der auf Meereshöhe umgerechnete Luftdruck:
Eingestellt, zeigt der Höhenmesser die Höhe über dem Meer. Nicht verwechseln mit dem :term[QFE], dem Luftdruck in
Platzhöhe – mit ihm zeigt der Höhenmesser am Boden 0. Ohne Tower sagt dir den QNH niemand – du holst ihn dir aus dem
Missionsbriefing, aus einer automatischen Wetteransage des Platzes oder eines Nachbarplatzes oder aus der Sim (FAA AIM
4-1-9 f).

Im Funk kommt er **Ziffer für Ziffer**:

- **US-Form (FAA):** in Zoll Quecksilbersäule (inHg), ohne das Komma – also immer vier Ziffern: 29,92 →
  „**altimeter** two niner niner two“
- **ICAO:** in Hektopascal, so wie die Zahl dasteht: 1013 → „**QNH** one zero one three“, 998 → „**QNH** niner
  niner eight“

**Welche Form gilt?** Standardmäßig spricht die App überall die US-Form (FAA), so funkt man in den meisten
Sim-Staffeln. Mit der Einstellung „Kartenabhängig“ in den [Einstellungen](/einstellungen/flugprofil) richtet sich die
App nach dem gewürfelten Platz: In Nevada, auf Guam und in Korea bleibt es bei der US-Form, in Georgien und am Golf
gilt die ICAO-Form. Mehr zu Höhenwörtern und Luftdruck steht auf der Seite
[Höhen und Höhenmesser](/wissen/hoehen-und-hoehenmesser).

:::sim{sim=dcs}
Russische bzw. sowjetische Flugzeuge in DCS (z. B. MiG-29, Su-27) zeigen Höhen in **Metern** und nutzen oft QFE: Der
Höhenmesser zeigt am Boden 0. Westliche Muster nutzen Fuß und QNH bzw. inHg. Im gemischten Multiplayer lohnt ein Satz
im Briefing, welches System gilt.
:::

---

::drill{id=g1-einflug-input-pressure}

---

::drill{id=m1-l3-match-kinds}

---

::hangar{id=hoehenmesser}

---

## Unter 45° in den Gegenanflug

Den Einflug zeigt die Abbildung im FAA AIM (4-3-3), so geht er:

1. **Weit außerhalb** der Runde auf Rundenhöhe sinken – nicht im Sinkflug in die Runde fliegen.
2. Im Horizontalflug **unter 45° auf den Gegenanflug** zu, etwa **querab der Pistenmitte**.
3. Dabei ansagen: „**entering** left downwind runway …“ – mit deiner Absicht.

::pattern{variant=rect side=left pos=entry annotate}

::call{id=g1-traffic-entering}

Fliegst du gerade von hinten auf die Piste zu (*straight-in*), hast du **keinen Vorrang** vor dem Verkehr in der Runde.
Die FAA rät davon ab; wer es trotzdem tut, sagt sich 8 bis 10 Meilen vorher an (FAA AIM 4-1-9 g.4). Treffen zwei
Anflieger zusammen, hat der tiefere Vorrang – er darf aber niemandem im Endanflug vor die Nase schneiden (AC 90-66C,
11.10).

---

::drill{id=g1-einflug-tap-entry}

---

::drill{id=g1-einflug-tap-entry-right}

---

::drill{id=g1-einflug-call-entering}

---

::drill{id=m1-l1-build-clear}

---

::drill{id=g1-einflug-entry}

---

## Merke

:::example
**Zehn Meilen vorher:** „*Platz* Traffic, *Rufzeichen*, ten miles north, *Höhe*, descending, landing, *Platz*“. Vorher
Luftdruck einstellen – „altimeter“ (inHg, ohne das Komma) bzw. „QNH“ (hPa), Ziffer für Ziffer.

**Einflug:** weit draußen auf Rundenhöhe, unter 45° in den Gegenanflug, querab der Pistenmitte: „entering left
downwind runway …, full stop“.
:::

Was du tust, wenn du eine Ansage nicht verstanden hast oder ein anderer Pilot dich etwas fragt, kommt in der nächsten
Lektion.
