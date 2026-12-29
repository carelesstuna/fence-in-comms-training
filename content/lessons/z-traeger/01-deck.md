---
id: z-traeger-deck
module: z-traeger
order: 1
title: Deck und Katapult – Handzeichen statt Funk
summary: Wer am Träger mit dir spricht, warum auf dem Flugdeck niemand funkt, wie du am Katapult „bereit“ sagst – und wie du dich nach dem Schuss bei Departure meldest.
minutes: 12
xp: 100
goals:
  - text: "Du weißt, wer am Träger wofür zuständig ist."
    steps: [z-traeger-deck-stations]
  - text: "Du kennst den Katapultstart mit Handzeichen statt Funk."
    steps: [z-traeger-deck-cat-order, z-traeger-deck-night, z-traeger-deck-director, z-traeger-deck-call-suspend]
  - text: "Du fliegst den Case-I-Abflug und meldest dich bei Departure."
    steps: [z-traeger-deck-clearing, z-traeger-deck-case1-departure, z-traeger-deck-call-departure]
sources:
  - title: "CNATRA P-1211 Carrier Qualification (T-45, 7-01) – Flight Deck Procedures, Catapult Procedures, Deck Procedures, Departures"
    url: http://navyflightmanuals.tpub.com/P-1211/index.htm
  - title: "NAVEDTRA 14342A Air Traffic Controller, Kap. 11, Tab. 11-1 – Shipboard Operations Terms (CATCC, Control Area, Control Zone)"
    url: https://navyaviation.tpub.com/14342A/Table-11-1-Shipboard-Operations-Terms-And-Definitions-Continued-359.html
  - title: "NAVEDTRA 14310 Aviation Boatswain's Mate E – ICCS Launching Procedures (Salut am Tag, Positionslichter nachts)"
    url: https://navyaviation.tpub.com/14310/css/Caution-192.htm
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – MOTHER"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "DCS Supercarrier Operations Guide – Launch Operations, Deck Personnel, Case I–III Departure, Glossar (liegt DCS bei)"
  - title: "DCS F/A-18C Early Access Guide – Aircraft Carrier Taxi und Launch (liegt DCS bei)"
  - title: "Heatblur F-14 Manual – Catapult Launch and Arresting Gear"
    url: https://f14.manuals.heatblur.se/f14ab.html
  - title: "Falcon BMS 4.38 Naval Ops, Kap. 4.2–4.3 (Start und Abflug vom Träger)"
---

## Ein Schiff, viele Stimmen

Am Flugzeugträger hat das Schiff selbst einen Namen im Funk: **:term[MOTHER]**, das Mutterschiff (ATP 1-02.1). Wer mit
dir spricht, sitzt an verschiedenen Stellen an Bord. Die meisten davon arbeiten unter Deck im **:term[CATCC]**, der
Flugsicherung des Schiffs:

| Stelle | Wo | Was sie mit dir zu tun hat |
|---|---|---|
| **Marshal** | CATCC | Anmeldung bei der Rückkehr: Warteraum, Höhe, Anflugzeit |
| **Approach** | CATCC | führt dich bei schlechtem Wetter aus dem Warteraum zum Schiff |
| **Departure** | CATCC | Abflug bei Wetter; behält Tanker und Flugzeuge mit wenig Sprit im Blick |
| **Tower** | Turm auf der Insel („Pri-Fly“, dort sitzt der Air Boss) | Flugdeck und Luftraum bis 5 NM und 2.500 ft, wenn man sieht |
| **Paddles** | Plattform links am Heck | der :term[LSO] – dein Endanflug |
| **Deckcrew** | auf dem Flugdeck | Handzeichen, kein Funk |

Zuständig ist das CATCC für 50 NM um das Schiff (NAVEDTRA 14342A, Tab. 11-1). Rund ums Schiff meldest du dich nicht mit
dem taktischen Rufzeichen, sondern mit der **:term[Side Number]** – wie du sie aus Modul 4, Lektion 1 kennst.

:::sim{sim=dcs}
In DCS sprechen Marshal, Approach, Tower und LSO auf **einer** Frequenz, die der Missionsersteller festlegt – sie steht im
Missionsbriefing bzw. auf dem Kneeboard (Supercarrier Operations Guide, Communications). Auf Servern mit menschlichen
Lotsen über SRS gibt es oft getrennte Frequenzen.
:::

:::sim{sim=bms}
Falcon BMS trennt die Stellen: Mit „Mother“ sprichst du auf der Anflugfrequenz des Schiffs, mit „Paddles“ auf der
Tower-Frequenz – beides über die Seite „Carrier & LSO“ im ATC-Menü (Naval Ops, Kap. 4.4).
:::

---

::drill{id=z-traeger-deck-stations}

---

## Auf dem Deck spricht die Hand

Auf dem Flugdeck ist es laut, eng und gefährlich. Geführt wirst du deshalb nicht per Funk, sondern mit **Handzeichen**:
Nur die gelben Westen dürfen dein Flugzeug bewegen – die :term[Plane Director]. Jeder führt dich ein Stück und gibt dich an
den nächsten weiter. Du folgst immer nur dem, der dich gerade anschaut. Verlierst du ihn aus den Augen: **anhalten** (CNATRA
P-1211; DCS Supercarrier Operations Guide). Funken beim Rollen ist in DCS ausdrücklich nicht vorgesehen.

Die Navy-Ausbildung nennt nur wenige Gründe, auf dem Deck den Tower zu rufen: Du weißt nicht mehr, wer dich führt; dein
Treibstoff kommt an die Mindestmenge; oder die Gewichtstafel vor dem Katapult liegt um mehr als 1.000 Pfund daneben
(CNATRA P-1211). Alles andere läuft über die Hand.

Am Katapult übernimmt der :term[Shooter], der Katapultoffizier. Der Ablauf (DCS Supercarrier Operations Guide; CNATRA
P-1211):

1. Hinter dem Strahlabweiser die **Flügel ausklappen**, auf Zeichen auf die Spur rollen.
2. **Stopp**, die **Launch Bar** am Bugrad ausfahren, vorrollen, bis sie über dem Shuttle des Katapults sitzt.
3. **Spannung** („tension“): Bremsen lösen, **volle Leistung**.
4. Anzeigen prüfen, Knüppel und Ruder einmal ganz durchbewegen („wipeout“).
5. **Bereit melden:** am Tag mit dem **Salut** an den Shooter, nachts mit den **Positionslichtern auf Dauerlicht**
   (NAVEDTRA 14310).
6. Der Shooter prüft ein letztes Mal, schaut nach vorn und hinten und **berührt das Deck** – dann der Schuss.

Bis zum Salut kann jeder anhalten. Musst du selbst abbrechen, schüttelst du deutlich den Kopf und funkst (CNATRA P-1211):

::call{id=z-traeger-suspend}

:::aircraft{aircraft=fa18}
**F/A-18C:** Der Schalter **LAUNCH BAR** auf EXTEND fährt sie aus, das grüne **L BAR** zeigt es an. In DCS verbindet die
Taste **U** mit dem Shuttle. Zum Schuss Vollgas und Nachbrenner, die Hand weg vom Knüppel – die Trimmung übernimmt (DCS
F/A-18C Early Access Guide).
:::

:::aircraft{aircraft=f14}
**F-14:** Hier „kniet“ das Bugfahrwerk: **NOSE STRUT** auf KNEEL, dann kommt die Launch Bar herunter (in DCS von selbst).
Die Taste **U** verbindet, **LShift+U** ist der Salut. Bei MIL geht das Licht LAUNCH BAR aus – „lights out“ für den Start
(Heatblur F-14 Manual). Ihr seid zu zweit: Klärt im Briefing, wer im Intercom „bereit“ sagt, bevor der Pilot salutiert –
mehr zur Crew in Modul Z1, Lektion 1 („Wer spricht wo?“).
:::

---

::drill{id=z-traeger-deck-cat-order}

---

::drill{id=z-traeger-deck-night}

---

::drill{id=z-traeger-deck-director}

---

::drill{id=z-traeger-deck-call-suspend}

---

::drill{id=z-traeger-deck-fa18-launchbar}

---

::drill{id=z-traeger-deck-f14-kneel}

---

::hangar{id=farben-des-flugdecks}

---

## Nach dem Schuss

Direkt nach dem Abheben kommt der **Clearing Turn**: von den Bug-Katapulten 1 und 2 nach rechts, von den seitlichen
Katapulten 3 und 4 nach links – damit zwei Flugzeuge, die fast gleichzeitig starten, sich nicht treffen. Danach hängt der
Abflug am Wetter, also am **:term[Case]** (DCS Supercarrier Operations Guide; CNATRA P-1211):

| | Wetter | Abflug |
|---|---|---|
| **Case I** | Tag, Wolken über 3.000 ft, Sicht über 5 NM | in **500 ft** mit **300 kt** parallel zur :term[BRC] bis **7 NM**, dann steigen |
| **Case II** | Tag, Wolken über 1.000 ft | wie Case I, bei 7 NM auf den **10-NM-Bogen** unter den Wolken bis zum Abflugradial, dann steigen |
| **Case III** | nachts oder darunter | mindestens 30 s Abstand, in 5 NM mindestens 1.500 ft, bei 7 NM auf den 10-NM-Bogen bis zum Abflugradial |

Im Case I bleibst du nach dem Start beim Tower, bis er dich zu **Departure** schickt. Dort meldest du dich mit der Side
Number; Departure übernimmt dich und gibt dir oft einen Squawk (CNATRA P-1211). Einen festen Wortlaut für die Meldung gibt
die Vorschrift nicht – so ist es üblich:

::call{id=z-traeger-departure-checkin}

---

::drill{id=z-traeger-deck-clearing}

---

::drill{id=z-traeger-deck-case1-departure}

---

::drill{id=z-traeger-deck-call-departure}

---

::drill{id=z-traeger-deck-dcs-salute}

---

::hangar{id=katapult}

---

## Merke

:::example
**Mother** ist das Schiff. Marshal, Approach und Departure sitzen im **CATCC**, der Tower (Air Boss) hat Deck und Nahbereich,
**Paddles** den Endanflug. Rund ums Schiff gilt die **Side Number**. **Auf dem Deck wird nicht gefunkt:** Gelbe Westen
führen, im Zweifel anhalten. Am Katapult: Spannung, volle Leistung, prüfen, dann **Salut** (nachts Positionslichter auf
Dauerlicht). Abbrechen: Kopf schütteln und **„suspend, suspend, suspend“**. Nach dem Schuss Clearing Turn (Bug rechts,
Mitte links), im Case I 500 ft und 300 kt bis 7 NM, dann auf Anweisung zu **Departure**.
:::

:::sim{sim=dcs}
Den Salut gibst du im Funkmenü unter **Ground Crew → Salute** oder mit LCtrl+LShift+LAlt+S – auch auf dem Parkplatz, um der
Deckcrew zu sagen, dass du anlassen bzw. rollen willst. Einen violetten Marker über dem gerade zuständigen Director blendest
du mit LCtrl+LShift+LAlt+H ein (Supercarrier Operations Guide).
:::

:::sim{sim=bms}
Falcon BMS hat keine Deckcrew: Gestartet wird per Funk wie an Land, mit Startfreigabe vom Tower. Volle Leistung, und
der Schuss kommt binnen Sekunden. Nach dem Start meldest du dich bei Mother in der Luft („airborne“) und fliegst auf Kurs
(Naval Ops, Kap. 4.2–4.3).
:::

:::sim{sim=srs}
Über SRS funkt auf dem Deck niemand – auch nicht „ready“. Wer es trotzdem tut, blockiert die Frequenz für die Flugzeuge im
Anflug.
:::
