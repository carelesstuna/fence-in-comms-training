---
id: z-tanker-rendezvous
module: z-tanker
order: 1
title: Zum Tanker – Briefing, Erstanruf und Rendezvous
summary: Wo und wann der Tanker wartet, steht im Briefing. Du meldest den Flight auf der Tankerfrequenz an, bleibst 1.000 Fuß unter ihm, bis du ihn siehst, und schickst deine Wingmen an seinen linken Flügel.
minutes: 13
xp: 110
goals:
  - text: "Du liest die Tankerkarte aus dem Briefing."
    steps: [z-tanker-rendezvous-card]
  - text: "Du meldest den Flight beim Tanker an und bittest mit „push it up“ um mehr Fahrt."
    steps: [z-tanker-rendezvous-build-checkin, z-tanker-rendezvous-push]
  - text: "Du weißt, wer am Tanker wohin fliegt."
    steps: [z-tanker-rendezvous-observation, z-tanker-rendezvous-order]
sources:
  - title: "Korea-BEM Vol. 5 (Korean AF TTP 3-3, 2005), Kap. 6.2–6.9 (liegt Falcon BMS bei, Ordner Docs/Real Manuals)"
  - title: "TO 1F-16CM/AM-1 BMS (Falcon BMS 4.38), Kap. 37.12 – Point Parallel Rendezvous"
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Abs. 3.8 und Tabelle A2.3 – Briefing-Punkte Luftbetankung"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "C-141 Dash-2 Air Refueling Supplement – Erstanruf rund 15 Minuten vor der ARCT (Rufzeichen, Höhe, Zeit)"
    url: https://robrobinette.com/C-141/dash2_ar.htm
  - title: "FAA JO 7110.65 – 9-2-13 Military Aerial Refueling (der Tanker spricht für die Receiver mit ATC, MARSA)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap9_section_2.html
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), PDF-S. 15 (ANCHOR), 69 (VISUAL)"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Falcon BMS 4.38 Comms & Nav Book, Kap. 2.2.2 (Tanker); Training Manual, Mission 4D"
  - title: "DCS F-16C Early Access Guide, Aerial Refueling (S. 160–165); A-10C II Flight Manual, Funkmenü Tanker und AWACS"
---

## Ein Termin am Himmel

Einen Tanker triffst du nicht zufällig. Er ist ein **Termin**: Wann und wo er wartet, wie er heißt, auf welcher Frequenz
er hört und wie viel du bekommst, steht vorher in den Unterlagen der Mission (Korea-BEM 6.2; die USAF zählt das zu
den Pflichtpunkten im Briefing, AFMAN 11-2F-16 V3, Tabelle A2.3). Eine solche Tankerkarte sieht etwa so aus – würfle ruhig
ein paar Mal:

::muster{doc=tanker}

Die Strecke des Tankers hat feste Punkte. Am :term[ARIP] steigst du ein, am :term[ARCP] wartet der Tanker, und zur
:term[ARCT] sollt ihr euch dort treffen. Im Funk buchstabiert man die Punkte: A-R-I-P, A-R-C-P (FAA JO 7110.65, 9-2-13).
Kreist der Tanker an einem Ort, heißt die Strecke **Anchor** (:term[ANCHOR]), sonst **Track**. Die Höhe ist ein **Block** aus
mehreren Flight Levels – der Tanker oben, du anfangs darunter.

:::tip
Auf dem Weg zum Tanker bist du meist noch bei einer Radarstelle. Ab dem Treffpunkt spricht der **Tanker für dich**: Während
der Betankung führt er den Funk mit der Flugsicherung auch für die Receiver (FAA JO 7110.65, 9-2-13). Du bleibst auf der
Tankerfrequenz.
:::

---

::drill{id=z-tanker-rendezvous-card}

---

## Der Erstanruf

Funkkontakt mit dem Tanker gibt es **vor dem ARIP** (Korea-BEM 6.5.1) – bei den USAF-Tankern etwa 15 Minuten vor der
ARCT (C-141-AR-Supplement). Der Lead meldet den ganzen Flight an: wer ihr seid, wie viele, wo, in welcher Höhe – und ob ihr
pünktlich seid. Die Menge je Flugzeug steht schon im Briefing; du kannst sie im Erstanruf noch einmal nennen.

::call{id=z-tanker-checkin}

Achte auf die Höhe: **1.000 Fuß unter dem Tanker**, bis du ihn siehst. So bleibt ihr getrennt, auch wenn das Rendezvous
schiefgeht (Korea-BEM 6.5 und 6.5.1). Über der Übergangshöhe sprichst du sie als Flight Level, wie bei der
Flugsicherung. Erst mit der Freigabe des Tankers – oder der Radarstelle – fliegst du vom ARIP aus los.

:::layer{layer=community}
Eine feste Reihenfolge für den Erstanruf schreibt keine öffentlich zugängliche Vorschrift vor. Die Bausteine hier
(Rufzeichen, Anzahl, Position, Höhe, Zeit, Menge) stammen aus den Handbüchern; wie viel davon wirklich gesagt wird, regelt das
Briefing.
:::

---

::drill{id=z-tanker-rendezvous-build-checkin}

---

## Rendezvous: push it up

Der Tanker wartet am ARCP in einer Warteschleife. Beim üblichen **Point Parallel** fliegst du vom ARIP auf ihn zu, er kommt
dir versetzt entgegen und dreht kurz vorher auf deinen Kurs – im Idealfall rollt er einige Meilen vor dir aus (Korea-BEM
6.5.1.1; TO 1F-16CM/AM-1 BMS, 37.12). Der Lead beobachtet das auf dem Radar und sagt dem Tanker auch, wann er drehen soll. Beim **Fighter Turn-on**
drehst du statt des Tankers (6.5.2).

Der Tanker wartet langsamer, als ihr tankt. Wird der Abstand zu schnell kleiner, holst du ihn auf Tankgeschwindigkeit:

::call{id=z-tanker-push-it-up}

Schießt du trotzdem vorbei (Overrun), warnst du sofort und fliegst **1.000 Fuß unter ihm** durch. Der Tanker gibt Gas, du
nimmst Fahrt raus, bis er wieder vor dir ist (Korea-BEM 6.7).

---

::drill{id=z-tanker-rendezvous-push}

---

## Visual – und wer wohin fliegt

Erst wenn du den Tanker siehst, gibst du die 1.000 Fuß Abstand auf. Das meldest du mit :term[VISUAL] – ein eigenes Flugzeug
in Sicht. Kurz vor dem Tanker kann der Boomer prüfen, ob er alle hört: ein **Funkcheck**, den dann jeder im Flight
quittiert (Korea-BEM 6.8). Dann geht es auf feste Plätze. Tipp sie an:

::sketch{kind=tanker-boom}

::call{id=z-tanker-visual}

- Die **Wingmen** gehen an den linken Flügel, die :term[Observation Position] – aber erst, wenn der Lead sie schickt.
- Den Platz hinter dem Boom gibt der **Boomer** frei: „cleared pre-contact“. Ab da gehört der Funk am Boom ihm.
- Wer fertig ist, sammelt sich rechts, in der :term[Reform]-Position.

:::warn
Vor dem Tanker gehen **Radar und Waffen aus**: Master Arm auf SAFE, Radar, Störsender und andere Sender auf Standby
(Korea-BEM 6.4 und 6.9). Niemand will einen Tanker in der Waffenreichweite eines scharfen Jägers.
:::

---

::drill{id=z-tanker-rendezvous-observation}

---

::drill{id=z-tanker-rendezvous-order}

---

::hangar{id=erste-luftbetankung}

---

## Merke

:::example
**Zum Tanker:** Rufzeichen, Strecke (ARIP, ARCP), Höhe, ARCT, Menge und Frequenz stehen im Briefing. **Erstanruf vor dem ARIP**
durch den Lead: Tanker – Rufzeichen – flight of … – Position – Höhe (1.000 Fuß unter dem Tanker) – (Zeit, Menge). Vom ARIP
erst mit Freigabe. Zu schnell? „push it up“. Erst mit **visual** an den Tanker: Wingmen nach links (observation), wer tankt,
hinter den Boom (pre-contact), wer fertig ist, nach rechts (reform).
:::

:::sim{sim=dcs}
Die Tanker stehen im **Missionsbriefing**; auf der F10-Karte erscheinen sie mit „K“, Rufzeichen und Höhe, wenn die Mission das
zulässt. Ein AWACS gibt dir auf Anfrage einen Kurs zum nächsten Tanker (F-16C Guide, S. 160). Ein TACAN hat der Tanker nur,
wenn die Mission ihm eines gibt – steht dann im Briefing (A-10C II Manual). Im Funkmenü ruft der Eintrag **Tanker → „Intent
to refuel“** den Tanker; der KI-Tanker antwortet mit der Freigabe in pre-contact, seiner Höhe und seiner Geschwindigkeit.
:::

:::sim{sim=bms}
Die Tankerfrequenz steht in der **Comm Ladder** des Briefings; hat dein Flugplan einen Tankpunkt, liegt sie auf **UHF-Preset 13**.
Fehlt sie, gibt dir der AWACS mit „Vector to Tanker“ Position, TACAN-Kanal und UHF-Frequenz (Comms & Nav Book 2.2.2). Im
Tanker-Menü (`y`) meldet „Request Air Flight Refueling“ den ganzen Flight an – innerhalb von 10 NM; weiter weg nennt der
Tanker Kurs und Entfernung zu sich (Training Manual 4D.1).
:::

:::sim{sim=srs}
Mit einem menschlichen Tanker auf SRS stellst du die Tankerfrequenz wie jede andere ein – Frequenz, Treffpunkt und Ablauf
stehen im Missionsbriefing.
:::
