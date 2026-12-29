---
id: g5-rapcon-par
module: g5
order: 6
title: "Militärische Anflüge: RAPCON und PAR"
summary: Recovery bei der Radar-Anflugkontrolle einer Air Base und der Präzisions-Radaranflug – ein Lotse spricht dich bis zur Entscheidungshöhe herunter, und du antwortest nicht mehr.
minutes: 11
xp: 100
requiredFor: jets
goals:
  - text: "Du meldest dich bei der Radar-Anflugkontrolle einer Air Base."
    steps: [g5-rapcon-par-build-checkin, g5-rapcon-par-angels]
  - text: "Du folgst einem PAR-Anflug und weißt, wann du nicht mehr antwortest."
    steps: [g5-rapcon-par-commcheck, g5-rapcon-par-one-freq, g5-rapcon-par-silence, g5-rapcon-par-match, g5-rapcon-par-sequence]
sources:
  - title: "FAA Pilot/Controller Glossary (Radar Approach Control Facility, Ground Controlled Approach, Precision Approach Radar)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-r.html
  - title: "FAA AIM 5-4-11 Radar Approaches (PAR und ASR)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_4.html
  - title: "FAA JO 7110.65 – 4-7-4 Radio Frequency and Radar Beacon Changes for Military Aircraft, 4-7-5 Military Turbojet En Route Descent"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_7.html
  - title: "FAA JO 7110.65 – 5-10 Radar Approaches (5-10-2, 5-10-4, 5-10-8, 5-10-9, 5-10-10, 5-10-13, 5-10-14)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap5_section_10.html
  - title: "FAA JO 7110.65 – 5-12 PAR Approaches (Gleitpfad, Kurs, Entfernung, Entscheidungshöhe)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap5_section_12.html
  - title: "FAA JO 7110.65 – 2-1-25 Wheels Down Check (nur Army und Navy)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_1.html
  - title: "Falcon BMS 4.38 Comms & Nav Book (liegt BMS bei, im Installationsordner unter Docs), S. 17 – Erstanruf bei Approach"
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), 3.18.4 – Precision Approach Radar"
---

## RAPCON – Approach der Air Base

An einer Air Base heißt die Radar-Anflugkontrolle **RAPCON** (Radar Approach Control). Gerufen wird sie wie überall als
„Approach“. Sie macht dasselbe wie Approach an einem zivilen Platz – und kann zusätzlich Anflüge allein über das Radar
führen (Pilot/Controller Glossary).

Der Erstanruf auf dem Rückweg (Recovery) enthält, was der Lotse für die Planung braucht: Größe des Flights, Position,
Höhe, ATIS – und welchen Anflug ihr wollt. Ein Beispiel dieser Form steht auch im BMS Comms & Nav Book. Zwei Dinge sind
für Jet-Piloten neu:

- **Höhen in Fuß**, nicht in „angels“. „angels“ ist Brevity für AWACS und GCI – bei der Flugsicherung heißt dieselbe Höhe
  „one six thousand“ bzw. über der Übergangshöhe Flight Level.
- **„PAR“ statt „GCA“.** Den Radaranflug mit Höhenführung fragst du als „PAR“ an. „GCA“ ist der Name der Einrichtung,
  das FAA-Glossar rät davon ab, ihn für den Anflug zu verwenden.

::call{id=g5-rapcon-checkin}

Die Position nennst du hier als Entfernung und Richtung vom Platz. An manchen Basen ist Radial und Entfernung vom TACAN
üblich – welche Form erwartet wird, steht im Briefing.

---

::drill{id=g5-rapcon-par-build-checkin}

---

::drill{id=g5-rapcon-par-angels}

---

## Der PAR-Anflug: ein Lotse fliegt mit

Beim **PAR** (Precision Approach Radar) sieht ein Lotse dich auf zwei Schirmen: einer zeigt die Richtung zur verlängerten
Bahnmitte, einer die Höhe zum Gleitpfad. Er sagt dir laufend, wo du bist, bis zur Entscheidungshöhe. Im Flugzeug brauchst
du dafür nur ein funktionierendes Funkgerät (AIM 5-4-11).

Den letzten Teil übernimmt meist ein eigener **Final Controller** auf eigener Frequenz. Er prüft zuerst die Verbindung,
sagt dir die Art des Anflugs – und dann den Satz, der den PAR ausmacht (FAA JO 7110.65, 5-10-8 bis 5-10-10):

::call{id=g5-par-start}

Weil Jets mit nur einem Piloten in Wolken oder nachts möglichst wenig umschalten sollen – das Greifen und Umschauen im
Cockpit kann die Orientierung stören –, halten die Lotsen Frequenzwechsel im Anflug so knapp wie möglich (JO 7110.65,
4-7-4).

---

::drill{id=g5-rapcon-par-commcheck}

---

::drill{id=g5-rapcon-par-one-freq}

---

## Zuhören und fliegen

Nach „do not acknowledge further transmissions“ redet nur noch der Lotse, etwa alle fünf Sekunden (JO 7110.65, 5-12-4).
Er sagt dir, **wo du bist** – korrigieren musst du selbst:

| Lotse | Bedeutung |
|---|---|
| approaching glidepath | in 10 bis 30 Sekunden beginnt der Sinkflug |
| begin descent | jetzt auf den Gleitpfad sinken |
| on glidepath, on course | alles richtig |
| slightly / well above glidepath | etwas / deutlich zu hoch – mehr sinken |
| slightly / well left of course | etwas / deutlich zu weit links – nach rechts korrigieren |
| heading … | neuer Kurs zum Korrigieren |
| … miles from touchdown | Entfernung, mindestens einmal pro Meile |
| at decision altitude | entscheiden: Bahn in Sicht – landen, sonst durchstarten |

Oft hängt er an, wohin es gerade geht („coming down“, „holding“, „correcting“). Die Landefreigabe holt er beim Tower und
gibt sie mit dem Wind weiter (5-10-13). Ist ein sicherer Anflug fraglich, sagt er: „if runway not in sight, execute
missed approach“ (5-10-14). Und bleibt er im Endanflug fünf Sekunden still, ist die Verbindung verdächtig – dann gilt das
Verfahren für Funkausfall dieses Anflugs (5-10-4).

::call{id=g5-par-talkdown}

:::tip
Eine Erinnerung ans Fahrwerk („wheels should be down“) geben nur Lotsen von Army und Navy (JO 7110.65, 2-1-25). Bei der
US Air Force meldet der Pilot sein Fahrwerk selbst.
:::

---

::drill{id=g5-rapcon-par-silence}

---

::drill{id=g5-rapcon-par-match}

---

::drill{id=g5-rapcon-par-sequence}

---

::hangar{id=gca-luftbruecke}

---

## Merke

:::example
**RAPCON** = Approach der Air Base. Erstanruf: Flight, Position, Höhe in Fuß (nie „angels“), ATIS, „request PAR runway
…“. **PAR:** Wechsel zum Final Controller, Funkcheck („loud and clear“), „this will be a PAR approach …“, dann **„do not
acknowledge further transmissions“** – ab jetzt nur noch fliegen. Der Lotse sagt, wo du bist: zu hoch heißt mehr sinken,
zu weit links heißt rechts korrigieren. An der Entscheidungshöhe: Bahn in Sicht oder durchstarten.
:::

:::sim{sim=dcs}
Einen KI-Lotsen für PAR gibt es in DCS nicht. Auf Servern mit menschlichen Lotsen (etwa LotATC über SRS) wird er
manchmal gespielt. Auf der Karte Kaukasus liegen bei vielen Plätzen PAR-Karten im Kneeboard, mit einem Frequenzstreifen
für Tower, Radar und Final.
:::

:::sim{sim=bms}
Auch BMS hat keinen PAR-Lotsen. Der vektorielle Instrumentenanflug über das ATC-Menü kommt dem am nächsten – mit Kursen
und Höhen, aber ohne laufende Korrekturen zum Gleitpfad.
:::

:::aircraft{aircraft=f16}
Das Korea-BEM rät für den PAR: Entscheidungshöhe, Platzhöhe und Bahnkurs vorher durchgehen, den Anweisungen folgen und
dabei die Fluginstrumente gegenprüfen. Das HUD hilft – mit dem Flugbahnmarker lässt sich der Gleitwinkel direkt halten.
:::
