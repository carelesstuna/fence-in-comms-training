---
id: z-tanker-boom
module: z-tanker
order: 2
title: Am Boom – stabilized, contact, disconnect, breakaway
summary: Am Boom-Tanker fliegt der Boomer den Ausleger in deine Tanköffnung. Du meldest dich stabil, quittierst die Freigabe, löst mit „disconnect now“ – und kennst den einen Ruf, der alles unterbricht.
minutes: 13
xp: 120
goals:
  - text: "Du meldest dich am Boom stabil und quittierst die Freigabe."
    steps: [z-tanker-boom-call-ready, z-tanker-boom-call-cleared]
  - text: "Du kündigst mit „disconnect now“ die Trennung an."
    steps: [z-tanker-boom-call-disconnect]
  - text: "Du reagierst sofort auf „breakaway“."
    steps: [z-tanker-boom-call-breakaway, z-tanker-boom-observation-breakaway]
sources:
  - title: "Korea-BEM Vol. 5 (Korean AF TTP 3-3, 2005), Kap. 6.3 und 6.8–6.15 (liegt Falcon BMS bei, Ordner Docs/Real Manuals)"
  - title: "TO 1F-16CM/AM-1 BMS (Falcon BMS 4.38), Kap. 37 – Air Refueling Procedures, Breakaway, Quick Flow"
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), PDF-S. 19 – BREAK AWAY"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Abs. 3.8 – Quick Flow nach ATP-56B"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "DCS F-16C Early Access Guide, Aerial Refueling (S. 160–165); A-10C II Flight Manual, Aerial Refueling; Heatblur F-4E Manual, Air Refueling System"
  - title: "Falcon BMS 4.38 Training Manual, Mission 4D; Comms & Nav Book, Kap. 2.2.2"
---

## Pre-contact: stabil und bereit

Der Boomer – der Boom Operator am Heck des Tankers – holt dich mit „cleared pre-contact“ hinter den :term[Boom]. Du nimmst
etwas Leistung raus und rutschst zurück und nach unten in die :term[Pre-contact]-Position: etwa 50 Fuß hinter dem Boom und
leicht darunter, **ohne Annäherung**. Der häufigste Fehler: zu weit hinten oder zu tief (Korea-BEM 6.10).

Erst wenn du wirklich stillstehst, meldest du dich – mit vollem Rufzeichen, denn am Tanker hängen oft mehrere Flights:

::call{id=z-tanker-boom-ready}

„Pre-contact“ ist der Name der Position, kein Funkspruch. Gemeldet wird „stabilized and ready“ (Korea-BEM
6.10). Vorher hast du die Checks erledigt: Waffen gesichert, Radar und andere Sender auf Standby, die Tanköffnung offen
(6.9).

---

::drill{id=z-tanker-boom-call-ready}

---

## Contact – der Boomer fliegt

Auf „cleared contact“ quittierst du und schiebst dich mit einem Hauch Leistung nach vorn, ein, zwei Knoten schneller als der
Tanker. Der Boom zieht knapp neben deiner Kabine vorbei, du richtest dich an der Linie unter dem Tankerbauch aus. Am
richtigen Fleck sagt der Boomer **„stabilize“** – jetzt nicht weiter. Er fliegt den Boom mit dessen eigenen Steuerflächen in
deine Tanköffnung und meldet **„contact“**: Der Treibstoff fließt (Korea-BEM 6.11).

Ab dann hältst du Formation mit dem Tanker. Feinheiten zeigen dir die :term[Director Lights] unter seinem Rumpf: ein Buchstabe
für die Richtung, stetig für eine große Korrektur, blinkend für eine kleine. Viele Tanker verbinden dich über den Boom auch per
Bordsprechanlage – deshalb steht dein Mikrofon dann auf „hot mic“ (Korea-BEM 6.11).

:::aircraft{aircraft=f16}
**F-16:** Die Tanköffnung sitzt hinter der Kabine. Den Schalter AIR REFUEL stellst du auf OPEN – mit Außentanks 3–5 Minuten
vorher, damit sie Druck ablassen und sich füllen. Das blaue RDY-Licht zeigt: bereit; grün AR/NWS: Boom eingerastet. Getrennt
wird mit dem Knopf am Steuerknüppel (Korea-BEM 6.3, 6.9 und 6.11; DCS F-16C Guide, S. 161–164).
:::

:::aircraft{aircraft=a10}
**A-10:** Die Tanköffnung sitzt in der Nase vor der Kabine – den Boom hast du direkt vor dir. Klappe öffnen (READY-Licht),
nach dem Einrasten leuchtet LATCHED; getrennt wird mit dem Bugradlenkungs-Knopf am Knüppel (DCS A-10C II Manual, Aerial
Refueling).
:::

:::aircraft{aircraft=f15c}
**F-15C:** Die Tanköffnung liegt links hinter der Kabine. Halte dich deshalb leicht rechts vom Boom (BMS Training Manual 4D.4).
:::

:::aircraft{aircraft=f4}
**F-4E:** Der Air-Refuel-Schalter auf EXTEND fährt die Tanköffnung aus, schaltet die Lampen für den Boomer ein, und READY
leuchtet. Der Knopf Air Refueling Release am vorderen Knüppel trennt selbst. Leuchtet nach einer Trennung DISENGAGED, stellst
du den Schalter einmal auf RETRACT und zurück, bevor es weitergeht (Heatblur F-4E Manual, Air Refueling System).
:::

---

::drill{id=z-tanker-boom-call-cleared}

---

## Disconnect

Bekommst du nicht volle Tanks, sagt dir der Boomer, wann die geplante Menge drin ist. Dann löst **du**: Die meisten Piloten
kündigen es mit „disconnect now“ an und drücken den Knopf. Bleib in Position, bis der Boom frei ist – beide quittieren die
Trennung (Korea-BEM 6.14.1). Mit vollen Tanks trennt der Boom von selbst.

::call{id=z-tanker-boom-disconnect}

Danach geht es zurück in pre-contact und von dort, wie im Briefing festgelegt, an den rechten Flügel – die :term[Reform]-Position.
Tanköffnung schließen, Treibstoff prüfen. Trennt der Boom unerwartet, etwa weil du an eine Grenze kommst: zurück in
pre-contact, stabilisieren und auf die neue Freigabe warten (Korea-BEM 6.14).

:::tip
**Quick Flow:** Abgestimmt mit dem Tanker – etwa mit „quick flow“ im Erstanruf – wartet der Nächste schon direkt neben dir
(„on deck“) und rückt nach, sobald du fertig bist. Nur bei guter Sicht (TO 1F-16CM/AM-1 BMS, 37.12.13; AFMAN 11-2F-16 V3,
3.8.3).
:::

---

::drill{id=z-tanker-boom-call-disconnect}

---

## Breakaway

Ein Ruf unterbricht alles: :term[BREAK AWAY]. Er heißt, dass Tanker und Receiver **sofort** auseinander müssen – nach unten
und nach hinten (ATP 1-02.1). Rufen darf ihn **jeder** in Tanker oder Receiver, der eine Gefahr sieht: zu schnelle Annäherung,
ein Receiver schießt am Tanker vorbei, ein Triebwerk fällt aus. Du musst dafür nicht am Boom hängen (TO 1F-16CM/AM-1 BMS,
37.13.1). Die Form ist fest: **Rufzeichen des Tankers, dann dreimal „breakaway“** (Korea-BEM 6.15.1).

::call{id=z-tanker-breakaway}

Was dann passiert:

- **Am Boom oder dahinter:** trennen, Leistung raus, nach hinten unten fallen, bis du den ganzen Tanker siehst; notfalls mit
  Luftbremse (Korea-BEM 6.15.2).
- **In der Beobachtung am Flügel:** bleib beim Tanker (Korea-BEM 6.15.3). Wurde gerufen, bevor jemand die Beobachtung
  erreicht hat, macht der ganze Flight die Trennung mit (TO 1F-16CM/AM-1 BMS, 37.13.1).
- **Der Tanker** gibt Gas und lässt alle Lichter unter dem Rumpf blinken. Ob er dabei leicht steigt, sagen die Quellen
  verschieden: das Korea-BEM ja (6.15.1), das BMS-Dash-1 nein – er beschleunigt in gleicher Höhe (37.13.1).

---

::drill{id=z-tanker-boom-call-breakaway}

---

::drill{id=z-tanker-boom-observation-breakaway}

---

::drill{id=z-tanker-boom-dcs-menu}

---

::hangar{id=der-boomer}

---

## Merke

:::example
**Am Boom:** „cleared pre-contact“ → stillstehen → **Rufzeichen, „stabilized and ready“** → „cleared contact“ quittieren →
„stabilize“ → „contact“. Menge drin: **Rufzeichen, „disconnect now“**, beide quittieren, zurück in pre-contact, dann an den
rechten Flügel. **Breakaway:** Rufzeichen des Tankers und dreimal „breakaway“ – jeder darf es rufen. Am Boom: trennen,
Leistung raus, nach hinten unten. Am Flügel: beim Tanker bleiben.
:::

:::sim{sim=dcs}
Im Funkmenü stehen nach „Intent to refuel“ nur zwei Einträge: **„Ready pre-contact“** (gesprochen „ready pre-contact“) und
„Abort refuel“. Der KI-Boomer antwortet mit „cleared contact“, „contact“, „you are taking fuel“, „transfer complete“ oder
„disconnect“, bei einer ungeplanten Trennung „return pre-contact“. Im Notfall ruft er „breakaway, breakaway!“ – zweimal und
ohne Rufzeichen (Funkmenü und Sprachdateien von DCS; F-16C Guide, S. 162–165).
:::

:::sim{sim=bms}
In BMS ruft der Lead im Tanker-Menü (`y`) „Request Air Flight Refueling“; der Boomer holt dich in pre-contact und gibt „cleared
to contact position“. Nach dem Einrasten melden sich Piloten meist selbst mit Rufzeichen und „contact“ – das ist Praxis, kein
Menüeintrag. Bist du fertig, sagst du es mit **„Done Refueling“**; erst dann holt der Boomer den Nächsten. Am Ende beendet der
Lead mit „Terminate Flight Refuel“ (Training Manual 4D.2–4D.3; Comms & Nav Book 2.2.2).
:::

:::layer{layer=community}
Mit menschlichen Boomern über SRS hört man oft noch kleine Zusätze: die Menge, die gerade drin ist, oder „1000 to go“ als
Vorwarnung für den Nächsten. Das steht so in keiner Vorschrift – was gilt, sagt das Briefing.
:::
