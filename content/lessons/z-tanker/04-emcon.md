---
id: z-tanker-emcon
module: z-tanker
order: 4
title: EMCON – tanken (fast) ohne Worte
summary: Vier Stufen von „alles erlaubt“ bis „völlige Funkstille“. Im Normalfall bleibt am Tanker nur ein Pflichtruf, Lichter ersetzen die Freigaben – und einen Ruf gibt es immer.
minutes: 11
xp: 100
goals:
  - text: "Du kennst die vier EMCON-Stufen beim Tanken."
    steps: [z-tanker-emcon-match, z-tanker-emcon-what-stays]
  - text: "Du tankst in EMCON 2 nach Lichtern und schweigst, wo nötig."
    steps: [z-tanker-emcon-silent-ready, z-tanker-emcon-f-light]
  - text: "Du rufst „breakaway“ in jeder EMCON-Stufe."
    steps: [z-tanker-emcon-call-breakaway]
sources:
  - title: "Korea-BEM Vol. 5 (Korean AF TTP 3-3, 2005), Kap. 6.5.1, 6.6 (Emission Control Options), 6.10–6.11 (Freigabe per Licht) und 6.15 (liegt Falcon BMS bei)"
  - title: "C-141 Dash-2 Air Refueling Supplement – EMCON-Optionen 1–4, Lichter unter dem Tanker"
    url: https://robrobinette.com/C-141/dash2_ar.htm
  - title: "TO 1F-16CM/AM-1 BMS (Falcon BMS 4.38), Kap. 37.6, 37.12.1 (RV Echo) und 37.13.1 (Breakaway)"
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Tabelle A2.3 – EMCON-Stufe und Sichtzeichen als Briefing-Punkte"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), PDF-S. 14 (ALARM), 19 (BREAK AWAY), 59 (SNOOZE)"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Wikipedia: Aerial refueling (Lichter am Schlauchbehälter)"
    url: https://en.wikipedia.org/wiki/Aerial_refueling
---

## Wer sendet, wird gefunden

Jedes Funkgerät, jedes Radar, jeder TACAN-Sender verrät, wo du bist. **:term[EMCON]** – Emission Control – legt fest, was noch
senden darf. Am Tanker hängt daran auch, **was gesprochen wird**: Das Korea-BEM nennt vier Stufen, deren Funk der Stufe der
Emissionen folgt (6.6), das C-141-Supplement beschreibt dieselben vier Optionen aus Sicht der Tankercrew:

| Stufe | Emissionen und Funk | Wann |
|---|---|---|
| EMCON 1 | ohne Einschränkung, alle Rufe | Ausbildung; laut Korea-BEM die erste Betankung, danach gilt EMCON 2 |
| EMCON 2 | teilweise eingeschränkt – nur noch wenige Pflichtrufe | der **Normalfall** (Korea-BEM 6.5.1) |
| EMCON 3 | stark eingeschränkt – Funk nur, wenn nötig | nach Lage |
| EMCON 4 | keine Emissionen, kein Funk – nur zuhören | nach Lage |

Welche Stufe gilt, steht im **Briefing** – ebenso die Sichtzeichen, die dann den Funk ersetzen (AFMAN 11-2F-16 V3, Tabelle
A2.3). Im Flug schaltet der Lead den Flight mit :term[SNOOZE] auf Emissionskontrolle und mit :term[ALARM] wieder zurück (ATP
1-02.1):

::call{id=z-tanker-snooze}

---

::drill{id=z-tanker-emcon-match}

---

## Was in EMCON 2 bleibt

Im Normalfall schrumpft der Funk am Boom auf wenig. Der Boomer **muss** nur noch einen Ruf sagen: **„cleared pre-contact“**
(Korea-BEM 6.6). Alles andere ersetzen Lichter:

- **Kontaktfreigabe:** Statt „cleared contact“ leuchtet das **„F“** unter dem Tanker stetig – geh nach vorn (Korea-BEM 6.10).
- **Stabilize:** Am richtigen Fleck gehen die Lichter aus oder blinken (6.11).
- **Am Korb** übernehmen die Lichter am Schlauchbehälter: gelb bereit, grün Treibstoff fließt, rot trennen.

Was du als Receiver in EMCON 2 noch sagst, steht im Briefing. Das C-141-Supplement zählt den Erstanruf, Änderungen von Höhe
oder Zeit, den Ruf an der Wartestellung und die Meldung nach dem Tanken zu den Rufen dieser Stufe. In EMCON 3 und 4 fallen
selbst Rückfragen weg, ob dein Radar aus ist – das ist dann allein deine Sache (TO 1F-16CM/AM-1 BMS, 37.6).

---

::drill{id=z-tanker-emcon-silent-ready}

---

::drill{id=z-tanker-emcon-f-light}

---

## Was immer gilt: Breakaway

Eine Ausnahme für die Funkstille nennen die Handbücher beim Breakaway nicht: Wer eine Gefahr sieht, ruft **auf der
Tankerfrequenz** das Rufzeichen des Tankers und dreimal „breakaway“ (TO 1F-16CM/AM-1 BMS, 37.13.1). Gleichzeitig blinken alle
Lichter unter dem Tanker (Korea-BEM 6.15.1). Laut BMS-Handbuch schaltet er dazu das untere Drehlicht ein. Sicherheit geht
vor Stille. ⚠ Die NATO-Vorschrift zur Luftbetankung regelt es im Einzelnen, sie ist aber nicht öffentlich.

Was ohne Funk noch zählt:

- **Vorher absprechen.** Ablauf, Reihenfolge und Sichtzeichen stehen im Briefing (AFMAN 11-2F-16 V3, Tabelle A2.3) –
  unterwegs fragt niemand nach.
- **Rausschauen.** Bei einem Treffen nach Uhrzeit können andere Receiver aus allen Richtungen kommen (BMS 37.12.1).

---

::drill{id=z-tanker-emcon-call-breakaway}

---

::drill{id=z-tanker-emcon-what-stays}

---

::hangar{id=rv-echo}

---

## Merke

:::example
**EMCON** steht im Briefing. **1** alles, **2** Normalfall mit wenigen Pflichtrufen, **3** nur das Nötigste, **4** kein Funk.
In EMCON 2 sagt der Boomer nur noch **„cleared pre-contact“** – stetiges F heißt „cleared contact“, Lichter aus oder blinkend
heißt „stabilize“. Am Korb sprechen die Lichter am Behälter. **SNOOZE** schaltet den Flight auf EMCON, **ALARM** zurück.
**Breakaway** wird immer gerufen – mit Tanker-Rufzeichen, dreimal.
:::

:::sim{sim=dcs}
In DCS beginnt das Tanken beim KI-Tanker mit der Anfrage im Funkmenü („Intent to refuel“); ein EMCON-Verfahren für den Tanker
beschreiben die Handbücher nicht. Stilles Tanken übst du deshalb mit Menschen.
:::

:::sim{sim=bms}
Auch in BMS meldet der Lead den Flight über das Tanker-Menü an („Request Air Flight Refueling“). Die BMS-Handbücher kennen
EMCON-Stufen beim Tanken im Dash-1 (Kap. 37), ein stilles Verfahren für den KI-Tanker steht dort nicht.
:::

:::sim{sim=srs}
Mit einem menschlichen Tanker über SRS lässt sich EMCON gut üben: Die Stufe kommt ins Briefing, und auf der Frequenz bleibt
es dann wirklich still. Ob ein Tanker in der Sim Lichter zeigt, hängt vom Modell ab – was sie ersetzt, legt das Briefing fest.
:::
