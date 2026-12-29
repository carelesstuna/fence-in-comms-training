---
id: z-traeger-lso
module: z-traeger
order: 5
title: "Paddles: LSO-Calls, Bolter, Wave-off und Bingo"
summary: Was nach „roger ball“ kommt – Hinweise und Befehle des LSO, auf die du mit dem Flugzeug antwortest, Lichter statt Funk, Clara, Wave-off und Bolter und der Weg zum Ausweichflugplatz mit Bingo und Pigeons.
minutes: 14
xp: 120
goals:
  - text: "Du verstehst die Calls des LSO und weißt, welche du sofort befolgst."
    steps: [z-traeger-lso-match, z-traeger-lso-respond, z-traeger-lso-must, z-traeger-lso-lights]
  - text: "Du meldest „clara“ und weißt, was bei Wave-off und Bolter zu tun ist."
    steps: [z-traeger-lso-call-clara, z-traeger-lso-wave-off, z-traeger-lso-bolter, z-traeger-lso-call-state]
  - text: "Du meldest Bingo und liest den Weg zum Ausweichflugplatz zurück."
    steps: [z-traeger-lso-call-bingo, z-traeger-lso-call-bingo-readback]
sources:
  - title: "CNATRA P-1211 Carrier Qualification (T-45, 7-01) – Landing Signal Officer (Informative, Advisory, Imperative Calls)"
    url: http://navyflightmanuals.tpub.com/P-1211/Landing-Signal-Officer-24.htm
  - title: "CNATRA P-1211 – Ball Call (Clara, Funkausfall, Lichtzeichen)"
    url: http://navyflightmanuals.tpub.com/P-1211/Ball-Call-38.htm
  - title: "CNATRA P-1211 – Touch and Go/Bolter, Waveoff; Bingo Procedures"
    url: http://navyflightmanuals.tpub.com/P-1211/Touch-And-Go-Bolter-49.htm
  - title: "NAVEDTRA 14342A Air Traffic Controller – Tab. 11-1 (Bingo, Clara), Tanking Terms (Hawk, Sweet, Sour)"
    url: https://navyaviation.tpub.com/14342A/Tanking-Terms-400.html
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – BINGO, PIGEONS"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "DCS Supercarrier Operations Guide – Call the Ball, Clara, Inside ¾ Mile, Landing, Waveoff or Bolter, S. 68–87 (liegt DCS bei)"
  - title: "DCS F/A-18C Early Access Guide – IFLOLS, Bingo am IFEI (liegt DCS bei)"
  - title: "Falcon BMS 4.38 Naval Ops, Kap. 4.4.4 (LSO-Calls, Wave-off, Bolter)"
---

## Nach „roger ball“ spricht der LSO

Mit „roger ball“ übernimmt der **:term[LSO]** – Rufname „Paddles“. Er steht auf seiner Plattform links am Heck, sieht dich
kommen und sagt kurz an, was du tun sollst. Die Navy-Ausbildung teilt seine Calls in drei Gruppen (CNATRA P-1211):

| Art | Beispiele | Was du tust |
|---|---|---|
| **Hinweis** (informative) | „you're a little high“, „you're lined up left“, „you're drifting right“, „you're fast“, „winds are slightly starboard“ | korrigieren |
| **Warnung** (advisory) | „don't settle“, „don't go high“, „easy with the power“ | einen Fehler verhindern |
| **Befehl** (imperative) | „power“, „right for lineup“, „come left“, „attitude“, „wave off“, „bolter“ | **sofort** ausführen |

DCS benutzt dieselben Wörter (Supercarrier Guide S. 69–70). Und die wichtigste Regel: **Du antwortest mit dem Flugzeug, nicht
mit dem Funk.** Wer zu spät oder gar nicht reagiert, kann in der Navy-Ausbildung an der Trägerqualifikation scheitern (CNATRA
P-1211). Ein „roger“ würde nur den nächsten Call blockieren.

::call{id=z-traeger-lso-groove}

---

::drill{id=z-traeger-lso-match}

---

::drill{id=z-traeger-lso-respond}

---

::drill{id=z-traeger-lso-must}

---

## Licht statt Funk

Am :term[Meatball] sitzen zwei Arten Lichter, die der LSO von Hand schaltet (CNATRA P-1211; DCS Supercarrier Guide):

- **Cut Lights** – vier grüne Lichter über dem Ball. Kurz an beim Einrollen in den Groove: „roger ball“. Noch einmal an:
  „power“.
- **Wave-off-Lichter** – rote Lichter links und rechts. Blinken sie: sofort durchstarten.
- **Beide im Wechsel:** zum gebrieften Ausweichflugplatz fliegen.

Das braucht der LSO unter :term[Zip Lip] – am Tag im Case I oft der Normalfall – und wenn dein Funk ausfällt: Hörst du noch,
kannst aber nicht senden, führt er dich trotzdem. Geht dein Empfänger kaputt, wackelst du in der Runde mit den Flügeln – dann
weiß er Bescheid, und beim nächsten Anflug wird gelandet (CNATRA P-1211). Wie Funkausfall an Land geht, steht in Modul 3,
Lektion 4 und 5.

---

::drill{id=z-traeger-lso-lights}

---

::hangar{id=zip-lip}

---

## Clara – kein Ball

Siehst du im Groove keinen Ball, sagst du es **sofort**: **:term[Clara]**. Dann führt dich der LSO mit Worten, bis du ihn
siehst – und ohne Ball gehst du nie unter 300 ft (CNATRA P-1211). Taucht er auf, meldest du „ball“:

::call{id=z-traeger-clara}

---

::drill{id=z-traeger-lso-call-clara}

---

## Wave-off und Bolter

**:term[Wave-off]** – „wave off, wave off, wave off“, dazu die roten Lichter – ist **Pflicht**: volle Leistung, Bremsklappen
ein, Lage halten, Flügel gerade, die schräge Landebahn hinauf steigen; erst am Bug parallel zur BRC (CNATRA P-1211). Mit
„foul deck“ ist die Landebahn nicht frei; mit „wave off, gear“ oder „wave off, flaps“ fehlt dir etwas in der Konfiguration
(DCS Supercarrier Guide).

::call{id=z-traeger-wave-off}

Ein **:term[Bolter]** ist das Gegenstück: Du setzt auf, aber der Haken erwischt kein Seil. Deshalb gibst du auf dem Träger
beim Aufsetzen **immer** volle Leistung und fährst die Bremsklappen ein – fängt der Haken, hält dich das Seil; fängt er nicht,
fliegst du einfach weiter (DCS Supercarrier Guide S. 71). Der LSO ruft „bolter, bolter, bolter“, du antwortest nicht.

Danach geht es zurück: im Case I auf 600 ft in die Runde, mit Abstand zum Vordermann. Im **Case III** steigst du auf 1.200 ft
und 150 kt, Fahrwerk ein, Klappen unten, auf Anweisung von Approach in den Gegenanflug – und querab vom Schiff meldest du deinen
Treibstoff (DCS Supercarrier Guide S. 87):

::call{id=z-traeger-bolter-state}

---

::drill{id=z-traeger-lso-wave-off}

---

::drill{id=z-traeger-lso-bolter}

---

::drill{id=z-traeger-lso-call-state}

---

## Bingo – der Weg an Land

Jeder Bolter kostet Treibstoff. Irgendwann reicht er nur noch für den Flug zum Ausweichflugplatz: :term[BINGO] (ATP 1-02.1).
Das meldest du **selbst und sofort** – nicht warten, bis jemand fragt (CNATRA P-1211). Das Schiff schickt dich dann zum
Ausweichflugplatz und gibt dir :term[PIGEONS], Peilung und Entfernung dorthin:

::call{id=z-traeger-bingo}

Dann sofort auf Kurs, Haken und Fahrwerk ein, ins Steigprofil für Bingo und zur Abflugkontrolle (CNATRA P-1211). Einen
festen Wortlaut für die Antwort des Schiffs gibt keine öffentliche Vorschrift vor – die Teile schon: der Platz, Peilung und
Entfernung.

Es gibt eine zweite Möglichkeit: den **Tanker** über dem Schiff. Die Navy-Lotsen kennen dafür „hawk“ – ein Tanker behält ein
Flugzeug mit wenig Treibstoff im Anflug im Auge, um nach einem Bolter oder Wave-off sofort zu ihm zu kommen (NAVEDTRA 14342A,
Tanking Terms). Wie Tanken am Korb geht, steht in Modul Z3, Lektion 3.

:::aircraft{aircraft=fa18}
**F/A-18C:** Den Bingo-Wert stellst du am IFEI mit den Pfeiltasten ein, in Schritten von 100 Pfund; erreichst du ihn, sagt
die Hornet „Bingo“ (DCS F/A-18C Early Access Guide). Allein im Cockpit: erst fliegen – Kurs und Steigflug –, dann funken.
:::

:::aircraft{aircraft=f14}
**F-14:** Zu zweit geht es schneller, wenn die Rollen klar sind: Der Pilot fliegt sofort Kurs und Steigprofil, der RIO
navigiert, behält den Treibstoff im Blick und funkt, wie abgesprochen (Praxis). Mehr zur Crew in Modul Z1, Lektion 1
(„Wer spricht wo?“).
:::

---

::drill{id=z-traeger-lso-call-bingo}

---

::drill{id=z-traeger-lso-call-bingo-readback}

---

::drill{id=z-traeger-lso-fa18-bingo}

---

::drill{id=z-traeger-lso-f14-bingo}

---

::drill{id=z-traeger-lso-dcs-grade}

---

::hangar{id=noten-vom-lso}

---

## Merke

:::example
Nach **„roger ball“** führt der LSO. Seine Calls sind Hinweise, Warnungen oder **Befehle** („power“, „right for lineup“,
„wave off“) – du antwortest **mit dem Flugzeug, nicht im Funk**. Ohne Funk: **Cut Lights** = roger ball, noch einmal = power;
**rote Lichter** = wave off; beide im Wechsel = zum Ausweichflugplatz. Kein Ball: sofort **„Clara“**. **Wave-off** ist
Pflicht. Beim Aufsetzen immer volle Leistung – beim **Bolter** fliegst du weiter, im Case III danach querab den Treibstoff
melden. **Bingo** meldest du selbst; das Schiff gibt Platz und Pigeons.
:::

:::sim{sim=dcs}
Der LSO von DCS spricht die Calls aus der Tabelle und benotet jeden Anflug – die Note steht oben rechts. „Clara“ wählst du im
Trägermenü; kommst du zurück auf den Gleitpfad, sendet DCS „ball“ von selbst. Auf Servern mit menschlichen LSOs sitzen sie
auf der LSO-Station (LAlt+F9) und sprechen über SRS (Supercarrier Guide S. 68–72, 88).
:::

:::sim{sim=bms}
In Falcon BMS meldet sich der LSO bei 1½ NM mit „Paddles contact“ und „call the ball“; deine Antwort im Menü „Carrier & LSO“
ist Pflicht, sonst schweigt er. Alle anderen LSO-Calls brauchen keine Antwort. Wave-off und Bolter laufen wie in der Navy;
Noten gibt es nicht (Naval Ops, Kap. 4.4.4).
:::
