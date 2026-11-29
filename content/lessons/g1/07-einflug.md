---
id: g1-einflug
module: g1
order: 7
title: Von außen dazukommen
summary: Zehn Meilen vorher ansagen, den Luftdruck einstellen, unter 45° einfliegen – und mit anderem Verkehr sprechen.
minutes: 10
xp: 90
sources:
  - title: "FAA AIM 4-1-9 – Traffic Advisory Practices at Airports Without Operating Control Towers (c, f, g.4, g.8)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "FAA AIM 4-3-3 – Traffic Patterns (Abbildung „Traffic Pattern Operations Single Runway“), 4-3-4 Signalkreis"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html
  - title: "FAA AC 90-66C – Non-Towered Airport Flight Operations (2023), 9.11.1, 10.1, 11.2, 11.3, 11.10"
    url: https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_90-66C.pdf
  - title: "FAA Pilot/Controller Glossary (Roger, Affirmative, Negative, Say Again, Standby)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/
  - title: "ICAO Annex 10, Volume II, 5.2.1.5.8 – Standard words and phrases"
---

## Zehn Meilen vorher

Du warst unterwegs und kommst zurück zum Platz. Ab etwa **zehn Meilen** vor dem Platz hörst du die Platzfrequenz und
sagst dich an (FAA AIM 4-1-9). Die Ansage sagt drei Dinge:

- **wo** du bist – vom Platz aus gesehen, mit Entfernung und Himmelsrichtung: „ten miles north“
- **wie hoch** – in Fuß, wie der Höhenmesser sie zeigt
- **was** du vorhast – landen, und ob du gerade sinkst

::call{id=g1-traffic-inbound}

Schon vorher findest du heraus, welche Piste benutzt wird: aus dem Wind (Briefing, Wetteransage) und aus dem, was die
anderen auf der Frequenz ansagen. Wer unsicher ist, überfliegt den Platz **höher als die Runde** und schaut sich
Windsack und Signalkreis von oben an (AC 90-66C, 11.2).

---

::drill{id=g1-einflug-call-inbound}

---

## Der Luftdruck: QNH bzw. altimeter

Damit dein Höhenmesser dieselbe Höhe zeigt wie bei allen anderen in der Runde, stellst du vor dem Einflug den
**Luftdruck des Platzes** ein. Der :term[QNH] ist der auf Meereshöhe umgerechnete Luftdruck: Eingestellt, zeigt der
Höhenmesser die Höhe über dem Meer. Ohne Tower sagt ihn dir niemand – du holst ihn dir aus dem Missionsbriefing, aus
einer automatischen Wetteransage des Platzes oder eines Nachbarplatzes (FAA AIM 4-1-9 f) oder aus der Sim.

Im Funk kommt er **Ziffer für Ziffer**:

- **US-Form (FAA):** in Zoll Quecksilbersäule (inHg), ohne den Punkt – also immer vier Ziffern: 29.92 →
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

## Mit anderem Verkehr sprechen

Meistens hörst du nur zu. Manchmal musst du aber einen anderen Piloten direkt ansprechen: wenn du etwas nicht
verstanden hast oder er dich etwas fragt. Ohne Tower ist das ausdrücklich erwünscht – wer unsicher ist, soll nachfragen
(AC 90-66C, 10.1). Dann ist sein Rufzeichen der Adressat, deins kommt dahinter.

Dafür gibt es eine Handvoll **Standardwörter** mit genau einer Bedeutung:

| Wort | Bedeutung |
|---|---|
| **affirm** / **affirmative** | Ja. „affirm“ ist die ICAO-Form, „affirmative“ sagen die FAA und das US-Militär – beides wird verstanden. |
| **negative** | Nein – danach das Richtige. |
| **say again** | Bitte wiederholen – am besten mit dem fehlenden Teil: „say again position“. Nie „repeat“. |
| **say position** | Wo bist du? |
| **correction** | Ich habe mich versprochen, richtig ist … |
| **standby** | Moment, ich melde mich gleich. Weder ja noch nein – du schuldest danach eine Antwort. |
| **roger** | Verstanden – mehr nicht. Kein Ja und keine Zusage, etwas zu tun. |

So klingt „say again“ mit einem anderen Piloten in der Runde:

::call{id=g1-say-again-position}

Und so beantwortest du eine Frage mit „affirm“:

::call{id=g1-confirm-runway}

:::warn
Sag **niemals „repeat“**. In der Feuerunterstützung von Artillerie und Marine heißt „repeat“: dieselbe Salve noch
einmal abfeuern.
:::

Siehst du den anderen, sagst du „**traffic in sight**“. Weitere Standardwörter – vor allem „wilco“ und „unable“ –
kommen mit den Lotsen in Modul 2, Lektion 7.

---

::drill{id=g1-einflug-input-say-again}

---

::drill{id=g1-einflug-confirm-negative}

---

::drill{id=g1-einflug-entry}

---

::drill{id=g1-einflug-match-words}

---

::drill{id=g1-einflug-build-correction}

---

::drill{id=g1-einflug-roger}

---

::drill{id=g1-einflug-standby}

---

::drill{id=g1-einflug-tap-hear series}

---

## Merke

:::example
**Zehn Meilen vorher:** „*Platz* Traffic, *Rufzeichen*, ten miles north, *Höhe*, descending, landing, *Platz*“. Vorher
Luftdruck einstellen – „altimeter“ (inHg, ohne den Punkt) bzw. „QNH“ (hPa), Ziffer für Ziffer.

**Einflug:** weit draußen auf Rundenhöhe, unter 45° in den Gegenanflug, querab der Pistenmitte: „entering left
downwind runway …, full stop“.

**Mit anderen:** affirm, negative, say again (nie repeat), correction, standby – und roger heißt nur „verstanden“.
:::
