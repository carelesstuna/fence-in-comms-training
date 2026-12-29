---
id: e2-fox
module: e2
order: 3
title: Fox, Crank, Pitbull – Waffen und Zeitleiste
summary: Welcher Fox-Call zu welcher Rakete gehört, wie ein Schuss im Funk aussieht, was nach dem Start kommt – und wie du meldest, was noch übrig ist.
minutes: 13
xp: 110
goals:
  - text: "Du ordnest jeder Rakete ihren Fox-Call zu und machst ihn."
    steps: [e2-fox-match, e2-fox-guidance, e2-fox-call-shot, e2-fox-build, e2-fox-two-ship, e2-fox-call-combined]
  - text: "Du kennst die Zeitleiste nach dem Schuss."
    steps: [e2-fox-timeline-order, e2-fox-call-crank, e2-fox-pitbull, e2-fox-call-timeout, e2-fox-skate, e2-fox-call-shoot]
  - text: "Du meldest deinen Waffenstand."
    steps: [e2-fox-call-state, e2-fox-call-weapons, e2-fox-state-match]
sources:
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), S. 17 (BANZAI), S. 26 (CRANK), S. 32 (FOX, FOX … SHIP), S. 49 (PITBULL), S. 56 (SHOOT, SHOTGUN), S. 57 (SKATE, SKOSH), S. 66 (TIMEOUT), S. 70 (WHAT STATE, WINCHESTER)"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), Kap. V-5 (Targeted mit Fox-Call, S. 49), V-7 (Fox-Call mit Bullseye, Höhe, Hostile, S. 51), V-9 (SHOOT, S. 52)"
  - title: "Wikipedia: Multiservice tactical brevity code (ATP 1-02.1, Stand 25.04.2025)"
    url: https://en.wikipedia.org/wiki/Multiservice_tactical_brevity_code
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), Anhang Brevity (CRANK, FOX 3, SKATE, PITBULL)"
  - title: "DCS F-16C Early Access Guide (liegt DCS bei), S. 269–272 (Crank), S. 596 (Zeit bis aktiv und Ende)"
  - title: "Heatblur F-14 Manual (liegt DCS bei), S. 143 – A/A LAUNCH beim RIO"
  - title: "Falcon BMS 4.38 Comms & Nav Book, S. 36–37 – Grinder (Crank, Pitbull) im Wingman-Menü"
---

## Eins, zwei, drei

Der Fox-Call sagt: **Eine Luft-Luft-Rakete ist gestartet.** Die Zahl dahinter sagt, wie sie ihr Ziel findet – nicht, wie
weit sie fliegt (ATP 1-02.1):

| Ruf | Lenkart | Beispiele |
|---|---|---|
| :term[FOX ONE] | halbaktiv radargelenkt – das Radar des Schützen beleuchtet das Ziel | AIM-7 Sparrow, R-27R/ER |
| :term[FOX TWO] | Infrarot – der Suchkopf sieht die Wärme des Ziels | AIM-9 Sidewinder, R-73, R-27T/ET |
| :term[FOX THREE] | aktiv radargelenkt – die Rakete hat ein eigenes Radar | AIM-120 AMRAAM, AIM-54 Phoenix, R-77 |
| :term[GUNS] | Bordkanone | – |

Fliegst du ein Muster mit russischen Raketen, zählt also die Lenkart: Die R-27 gibt es halbaktiv (R) und mit Infrarot (T) –
das sind zwei verschiedene Fox-Calls. Warum die Lenkart so wichtig ist, erklärt die Hangar-Karte weiter hinten.

---

::drill{id=e2-fox-match}

---

::drill{id=e2-fox-guidance series}

---

## Der Fox-Call

Ein Schuss auf große Entfernung wird **auf der AWACS-Frequenz** gemeldet – mit dem Ziel. Die ATP 3-52.4 nennt dafür die
**Gruppe mit Bullseye und Höhe**: So können der AWACS und die anderen Jäger den Schuss zuordnen, und niemand schießt ein
zweites Mal auf dieselbe Gruppe.

::call{id=e2-fox-call}

Hast **du** die Gruppe selbst als feindlich bestimmt (und die Einsatzregeln erlauben den Schuss), hängst du „hostile“ an –
dann weiß der AWACS, dass die Gruppe jetzt hostile ist. Den Track nennst du nur, wenn er hilft. Und der AWACS? Passt alles
zu seinem Bild, **schweigt** er. Weicht etwas ab, korrigiert er dich.

---

::drill{id=e2-fox-call-shot series}

---

::drill{id=e2-fox-build}

---

## Zwei Raketen, ein Funkspruch

Wer eine Gruppe übernimmt und sofort schießt, muss nicht zweimal funken: Der Fox-Call darf direkt hinter „targeted“ stehen.
Und wer auf **mehrere** Flugzeuge in der Gruppe schießt, sagt die Zahl dazu:

::call{id=e2-fox-targeted}

- **fox three two ship** – zwei Raketen auf zwei **verschiedene** Ziele, je eine.
- **second fox three** – eine weitere Rakete auf ein Ziel, das schon eine hat.

---

::drill{id=e2-fox-two-ship}

---

::drill{id=e2-fox-call-combined}

---

## Nach dem Schuss: die Zeitleiste

Eine AIM-120 braucht in der ersten Phase das Radar des Schützen. Darum fliegt der Flight nach dem Schuss nicht stur weiter
auf den Gegner zu, sondern dreht mit :term[CRANK] ab – nur so weit, dass das Radar das Ziel am Rand seines Schwenkbereichs
noch hält. Ist die Rakete nah genug, schaltet sie ihr eigenes Radar ein: :term[PITBULL]. Und wenn ihre Flugzeit vorbei ist:
:term[TIMEOUT].

::call{id=e2-fox-timeline}

Wer welchen Ruf macht, legt die Definition nicht fest. Üblich ist: Den Crank gibt der Lead für den Flight, pitbull und
timeout ruft der Schütze – sein Display zeigt ihm die Sekunden bis dahin.

Was nach dem Schuss passiert, steht ebenfalls im Briefing – oder der Lead sagt es mit einem Wort: :term[SKATE] heißt schießen
und auf gebriefte Entfernung abdrehen (*launch and leave*), :term[BANZAI] heißt schießen und danach in den Kampf auf Sicht
gehen.

:::aircraft{aircraft=f14}
In der **F-14** kann auch der RIO auslösen: Mit dem A/A-LAUNCH-Knopf startet er AIM-7 und AIM-54 (Heatblur F-14 Manual,
S. 143). Wer abdrückt, ist Absprache an Bord. Auf den Funk gehört der Fox-Call trotzdem nur einmal – mit dem Rufzeichen des
Flugzeugs, von dem Sitz, der laut Absprache draußen spricht.
:::

---

::drill{id=e2-fox-timeline-order}

---

::drill{id=e2-fox-call-crank series}

---

::drill{id=e2-fox-pitbull}

---

::drill{id=e2-fox-call-timeout}

---

::drill{id=e2-fox-skate}

---

::hangar{id=fox-eins-zwei-drei}

---

## Shoot – ein Schuss außer der Reihe

Manchmal soll jemand auf eine Gruppe schießen, die nicht seine ist – etwa weil sie schneller herankommt als gedacht.
Dafür gibt es :term[SHOOT]: Waffeneinsatz auf diese Gruppe, aber **ohne** die Zielaufteilung zu ändern. Two bleibt für
seine eigene Gruppe verantwortlich (ATP 3-52.4).

::call{id=e2-shoot}

---

::drill{id=e2-fox-call-shoot}

---

## Was noch übrig ist

Nach den ersten Schüssen muss der Lead wissen, was der Flight noch kann. Er fragt mit :term[WHAT STATE] – die Antwort kennst
du aus Modul 4, Lektion 9: aktive, halbaktive, Infrarot-Raketen, „by“, Treibstoff.

::call{id=e2-what-state-fight}

Ungefragt meldest du, wenn eine Waffenart ganz fehlt. Das braucht der Lead für den nächsten Angriff:

::call{id=e2-weapons-state}

| Wort | Bedeutung |
|---|---|
| :term[SKOSH] | keine aktiv radargelenkten Raketen mehr |
| :term[REMINGTON] | nur noch Kanone oder Selbstschutz-Munition |
| :term[WINCHESTER] | gar keine Munition mehr |
| :term[SHOTGUN] | der gebriefte Waffenstand ist erreicht – was dann folgt, steht im Briefing |

---

::drill{id=e2-fox-call-state}

---

::drill{id=e2-fox-call-weapons series}

---

::drill{id=e2-fox-state-match}

---

## Merke

:::example
**Fox one – halbaktiv, fox two – Infrarot, fox three – aktiv, guns – Kanone.** Fox-Call: Rufzeichen – fox … – Gruppe mit
Bullseye – Höhe (hostile, wenn du es selbst bestimmt hast); „targeted, fox three …“ geht in einem Ruf. **Zeitleiste:** crank
(abdrehen, Radar hält das Ziel) – pitbull (Rakete sucht selbst) – timeout (Flug zu Ende). **Waffenstand:** what state (aktiv,
halbaktiv, IR, by, Treibstoff), skosh, remington, winchester, shotgun.
:::

:::sim{sim=bms}
Die KI-Wingmen in Falcon BMS fliegen diese Zeitleiste auf Befehl: „Grinder“ im Wingman-Menü lässt ein Element schießen,
mit Crank die Rakete stützen und nach pitbull abdrehen, während das andere angreift (Comms & Nav Book, S. 36–37). Den
Fox-Call funkst du mit Menschen trotzdem selbst.
:::

:::sim{sim=srs}
Über SRS hören alle auf der Frequenz deinen Fox-Call. Gerade in vollen Missionen gilt: einmal, kurz, mit Gruppe – ein „fox
three, fox three“ ohne Ziel hilft niemandem.
:::
