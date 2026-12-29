---
id: z-crew-wer-spricht
module: z-crew
order: 1
title: Wer spricht wo?
summary: Vorn und hinten, Intercom und Funk – wer welches Gerät einstellt, wer wann nach außen spricht und warum es draußen nur das Rufzeichen des Flugzeugs gibt.
minutes: 10
xp: 90
layer: community
goals:
  - text: "Du weißt, wer im Zweisitzer was hört, einstellt und sendet."
    steps: [z-crew-wer-spricht-match-hear, z-crew-wer-spricht-f14-match, z-crew-wer-spricht-f4-comm, z-crew-wer-spricht-who-answers]
  - text: "Du sprichst vor dem Flug die Aufteilung auf dem Intercom ab."
    steps: [z-crew-wer-spricht-build-split]
  - text: "Du meldest das Flugzeug draußen mit seinem einen Rufzeichen."
    steps: [z-crew-wer-spricht-callsign, z-crew-wer-spricht-call-checkin]
sources:
  - title: "Heatblur F-14 Manual (liegt DCS bei), S. 307–309 (ICS), S. 530–535 (Jester und Iceman), S. 575 (UHF 1 „AUX“) und S. 749 (UHF 2 „PRI“)"
  - title: "Heatblur F-14 Manual: Intercom (ICS)"
    url: https://f14.manuals.heatblur.se/f14ab/systems/nav_com/com/intercom.html
  - title: "Heatblur F-4E Manual (liegt DCS bei), S. 112 und 230 (Mikrofonschalter vorn und hinten), S. 404–407 (Intercom, COMM CMD)"
  - title: "Heatblur F-4E Manual: UHF Radio (COMM, AUX, COMM CMD)"
    url: https://f4.manuals.heatblur.se/systems/nav_com/uhf.html
  - title: "DCS-SRS Quellcode: Exportskripte F14.lua, F4.lua, F15ESE.lua"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone/tree/master/Scripts/DCS-SRS/Scripts/DCS-SRS-Modules
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), S. 8 – Check-in „as fragged“"
  - title: "Wikipedia: Grumman F-14 Tomcat (nur der Pilot hat Flugsteuerung)"
    url: https://en.wikipedia.org/wiki/Grumman_F-14_Tomcat
---

## Zwei Gespräche, ein Flugzeug

Im Zweisitzer laufen immer **zwei Gespräche** nebeneinander. Das eine bleibt an Bord: das **:term[Intercom]** zwischen
vorn und hinten. Das andere geht nach außen: der **Funk** zu Tower, Flight und AWACS. Beides hörst du gleichzeitig im
Kopfhörer – und genau deshalb muss jeder Satz auf den richtigen Kanal.

Wie Intercom-Check, HOT MIC und COLD MIC grundsätzlich funktionieren, steht in Modul 4, Lektion 4. Hier geht es um die
Frage danach: **Wer spricht wann mit wem?**

| | Intercom | Funk |
|---|---|---|
| Wer hört mit? | nur die Besatzung (am Boden per Kabel auch die Bodencrew) | alle auf derselben Frequenz |
| Wie ruft man? | nach Position: „back seat“, „front seat“ – oder mit Namen | mit Rufzeichen, wie gelernt |
| Wer bist du? | „vorn“ oder „hinten“ | **das Flugzeug** – mit seinem Rufzeichen |

Die letzte Zeile ist die wichtigste. Draußen gibt es keinen Piloten und keinen :term[RIO] (bzw. :term[WSO]), sondern ein
Flugzeug mit einem Rufzeichen. Wer von euch beiden gerade drückt, hört draußen niemand – und muss auch niemand wissen.

---

::drill{id=z-crew-wer-spricht-match-hear}

---

## Wer stellt ein, wer drückt?

Ein Zweisitzer hat Funkgeräte, aber nicht unbedingt eins pro Sitz. Zwei Fragen musst du für dein Muster kennen: **Wer
stellt die Frequenz ein?** Und **wer kann senden?** Die Antworten stehen in den Kästen.

:::aircraft{aircraft=f14}
**F-14:** Jeder stellt sein eigenes Gerät ein, senden können beide auf beiden.

- **UHF 1 (ARC-159)** sitzt beim Piloten. Das Heatblur-Handbuch nennt es im Kapitel zur F-14B(U) „AUX“ – das Gerät für
  den **eigenen Flight**.
- **V/UHF 2 (ARC-182)** sitzt beim RIO. Dort heißt es „PRI“ – für alles **außerhalb des Flights**.
- **Senden:** vorn mit dem Funkschalter am Gashebel (ICS, UHF 1, UHF 2), hinten mit der **rechten Fußtaste** auf dem Gerät,
  das am Bedienteil gewählt ist. Die **linke Fußtaste** ist das Intercom.
- Steuern kann nur der Pilot – der RIO hat keinen Steuerknüppel.
:::

:::aircraft{aircraft=f4}
**F-4E:** Es gibt nur **einen** Sender (COMM), dazu einen Empfänger zum Mithören (AUX).

- Bedienteile gibt es vorn und hinten. Wer gerade einstellt, zeigt die grüne Lampe neben **:term[COMM CMD]**. Ein Druck auf
  den Knopf gibt die Bedienung an den anderen Sitz ab.
- Gesendet wird auf der Frequenz des Bedienteils, das gerade die Kontrolle hat. Das Heatblur-Handbuch rät deshalb: die
  zweite Frequenz schon hinten vorbereiten und mit COMM CMD hin- und herschalten (S. 407).
- **Senden:** vorn und hinten derselbe Schalter am Gashebel – **nach vorn = Funk, nach hinten = Intercom**. Senden können
  also beide, aber immer auf derselben Frequenz.
:::

:::aircraft{aircraft=f15e}
**F-15E:** SRS kennt zwei UHF-Geräte (UHF-1, UHF-2) und das Intercom. Eine Sprechtaste im Cockpit liest SRS bei diesem
Muster nicht aus – du sendest mit den SRS-Tasten. ⚠ Wie das echte Flugzeug die Geräte auf die Sitze verteilt, ist hier
nicht geprüft. In DCS ist die F-15E derzeit nicht zu kaufen; in Falcon BMS fliegst du sie allein (die Handbücher kennen
keinen zweiten Spieler im selben Flugzeug).
:::

---

::drill{id=z-crew-wer-spricht-f14-match}

---

::drill{id=z-crew-wer-spricht-f4-comm}

---

## Die Absprache vor dem Flug

Weil beide senden können, braucht es eine **Absprache**: Wer spricht mit wem? Eine Vorschrift dafür ist nicht
öffentlich. Bewährt hat sich, die Gesprächspartner zu **verteilen**: Vorn spricht mit den Lotsen und dem eigenen Flight,
hinten mit dem AWACS und dem Rest der Taktik. In der F-14 passt das zu den Geräten – vorn das Gerät für den Flight,
hinten das für draußen. In der F-4E heißt es nur, wer spricht – gesendet wird auf demselben Gerät.

Was gilt, steht im **Missionsbriefing**. An Bord wird es vor dem Anlassen noch einmal kurz gesagt:

::call{id=z-crew-split}

:::layer{layer=community}
Der Wortlaut ist ein Vorschlag. Viele Crews sprechen sich mit Namen an, manche mit Rufzeichen der Person. Wichtig sind
zwei Dinge: Die Aufteilung ist ausgesprochen, **bevor** der erste Funkspruch fällt – und hinten bestätigt sie mit der
Frequenz von der Comm Card. Hat einer eine andere im Kopf, fällt es jetzt auf.
:::

Und wenn einer gerade nicht kann? Dann übernimmt der andere – aber angesagt, nicht stillschweigend. In der F-4E heißt
„übernehmen“ ganz wörtlich: COMM CMD drücken.

::call{id=z-crew-comm-cmd}

---

::drill{id=z-crew-wer-spricht-build-split}

---

::drill{id=z-crew-wer-spricht-who-answers}

---

## Draußen gibt es nur das Flugzeug

Laut Absprache meldet hinten das Flugzeug beim AWACS an. Der Funkspruch ist **derselbe** wie in Modul E1, Lektion 2 –
mit dem Rufzeichen des Flugzeugs, ohne „RIO“ oder „WSO“ davor:

::call{id=z-crew-rear-checkin as=rear}

Vorn hört mit und sagt nichts. Der AWACS hat euch, der Pilot weiß jetzt auch, dass er euch hat – eine Bestätigung an
Bord braucht es nicht. Zwei Stimmen auf der AWACS-Frequenz würden sich nur überlagern.

---

::drill{id=z-crew-wer-spricht-callsign}

---

::drill{id=z-crew-wer-spricht-call-checkin}

---

::hangar{id=srs-intercom-panel}

---

## Merke

:::example
**Zwei Kanäle:** Intercom an Bord, Funk nach außen. **Draußen gibt es nur das Flugzeug** – wer auch spricht, nennt
das Rufzeichen des Flugzeugs. **Wer mit wem spricht**, steht im Briefing und wird vor dem Anlassen an Bord gesagt;
hinten bestätigt mit der Frequenz. F-14: jeder stellt sein Gerät ein, beide können auf beiden senden. F-4E: ein Sender,
COMM CMD regelt, wer einstellt.
:::

:::sim{sim=dcs}
**Mit der KI hinten (F-14):** Jester hört nicht, was du sagst – er bekommt seine Befehle über das Jester-Menü (Taste A,
mit Rad zum Auswählen). Manche Menüblätter werden dabei zum Tastenfeld, etwa für Frequenzen (Heatblur F-14 Manual,
S. 532). Er antwortet auf dem Intercom und meldet sich von selbst, wenn es etwas zu sagen gibt. Wechselst du im
Einzelspieler nach hinten, hält die KI „Iceman“ vorn Kurs und Höhe. Sprachsteuerung des KI-Hintersitzes gibt es nur über Zusatzsoftware (das
Community-Projekt VAICOM, Erweiterung zu VoiceAttack) ⚠ – nicht geprüft und nicht Teil dieser App.
:::

:::sim{sim=srs}
**Mit einem Menschen hinten:** Jeder von euch hat seinen eigenen SRS-Client, beide im selben Flugzeug. SRS zeigt das
Intercom als eigenes Gerät neben den Funkgeräten. Legt euch vor dem Flug eine Taste für das Intercom zurecht (in den
SRS-Tasten „Intercom Select“ bzw. eine eigene Intercom-Sprechtaste) – dann landet ein Satz für den anderen Sitz nicht
aus Versehen beim AWACS. Die Frequenzen stellt ihr wie immer im Cockpit ein, SRS liest sie nur ab.
:::
