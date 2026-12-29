---
id: z-tanker-korb
module: z-tanker
order: 3
title: Am Korb – astern, contact und Readback
summary: Am Korb fliegst du die Sonde selbst hinein. Zwei können gleichzeitig tanken, Lichter am Behälter zeigen, ob Treibstoff fließt – und im Ablauf vieler NATO-Tanker wird jede Freigabe zurückgelesen.
minutes: 12
xp: 110
layer: community
goals:
  - text: "Du liest die Lichter am Behälter des Korbs."
    steps: [z-tanker-korb-lights, z-tanker-korb-bms-back]
  - text: "Du bittest für den Flight um den Anschluss und liest jede Freigabe zurück."
    steps: [z-tanker-korb-build-join, z-tanker-korb-call-astern, z-tanker-korb-call-disconnect]
  - text: "Du kennst die Entsprechungen zwischen Boom und Korb."
    steps: [z-tanker-korb-match]
sources:
  - title: "Wikipedia: Aerial refueling (Probe-and-drogue, Lichter am Schlauchbehälter, Korb am Boom, Buddy-Tanken)"
    url: https://en.wikipedia.org/wiki/Aerial_refueling
  - title: "IVAO Deutschland – Military Phraseology, Reiter Air-to-Air Refueling (Community: Ablauf am Korb mit Readback)"
    url: https://de.ivao.aero/en/special-operations-en/military-aviation/military-phraseology/
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), PDF-S. 19 – BREAK AWAY"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "TO 1F-16CM/AM-1 BMS (Falcon BMS 4.38), Kap. 37.6 und 37.13.1 – nose cold, Breakaway"
  - title: "Falcon BMS 4.38 Training Manual, Mission 4D.5 (Basket Air-to-air refueling); Comms & Nav Book, Kap. 2.2.2"
  - title: "Heatblur F-14 Manual (liegt DCS bei) – REFUEL PROBE Switch"
  - title: "DCS: Funkmenü Tanker und Einheiten-Datenbank (Tanker KC-130, KC-135 MPRS, S-3B, IL-78M)"
---

## Du fliegst die Sonde

Am :term[Korb] gibt es keinen Boomer, der für dich andockt. Der Tanker zieht einen Schlauch hinter sich her, an dessen Ende
ein trichterförmiger Korb hängt. **Du** fliegst deine Tanksonde hinein. So tanken Navy und Marines und die meisten
westeuropäischen Luftwaffen (Wikipedia, Aerial refueling).

Der Korb ist leicht und tanzt in der Luft. Annähern heißt deshalb: gleichmäßig, mit nur wenigen Knoten mehr als der Tanker.
Zu langsam, und die Sonde rastet nicht ein; zu schnell, und der Schlauch schlägt Wellen. Schau auf den Behälter, nicht auf den
Korb – erst ganz zum Schluss auf den Korb, und jag ihm nicht hinterher (BMS Training Manual 4D.5).

Am Behälter des Schlauchs sitzen **Lichter**. Laut Wikipedia heißt grün: Treibstoff fließt; gelb begleitet eine Sperre, weil
der Schlauch zu weit oder nicht weit genug eingeschoben ist; rot ist das Zeichen des Tankers, dich zu trennen. Falcon BMS
erklärt es aus Sicht des Wartenden: rot nicht bereit, gelb bereit zum Kontakt, grün Treibstoff fließt (Training Manual 4D.5).

Viele dieser Tanker haben **zwei Behälter**, einen unter jedem Flügel – zwei Receiver tanken gleichzeitig. Tipp die Plätze an:

::sketch{kind=tanker-korb}

:::aircraft{aircraft=fa18}
**F/A-18:** Die Sonde fährt vor dem Anflug aus. Mit Falcon BMS seit Version 4.36 auch am Korb – mehr im Training Manual, Mission 4D.5.
:::

:::aircraft{aircraft=f14}
**F-14:** Der Schalter REFUEL PROBE fährt die Sonde aus: ALL EXTD für alle Tanks, FUS EXTD nur für die Rumpftanks, RET zieht
sie wieder ein (Heatblur F-14 Manual).
:::

---

::drill{id=z-tanker-korb-lights}

---

::drill{id=z-tanker-korb-f14-probe}

---

## Ein Ablauf mit Readback

Für den Funk am Korb gibt es keinen öffentlich zugänglichen Wortlaut einer Vorschrift; maßgeblich ist das NATO-Handbuch zur
Luftbetankung, das nicht frei erhältlich ist. Weit verbreitet ist ein Ablauf, in dem der Tanker jeden Schritt freigibt und der
Receiver **jede Freigabe zurückliest** – so beschreibt ihn auch die Community-Seite von IVAO Deutschland. Erst bittet der Lead,
sich anschließen zu dürfen, und bestätigt für alle, dass Radar und Waffen aus sind:

::call{id=z-tanker-korb-join}

:::warn
**„… flight“ nicht abkürzen.** Ohne den Zusatz klingt das Flight-Rufzeichen wie ein einzelnes Flugzeug. Wer gemeint ist, muss
am Tanker eindeutig sein.
:::

---

::drill{id=z-tanker-korb-build-join}

---

## Astern, contact, disconnect

Dann holt der Tanker jeden Receiver hinter einen bestimmten Korb – mit Seite, damit niemand den falschen anfliegt. Die
Wartestellung dort heißt **astern**; sie entspricht pre-contact am Boom:

::call{id=z-tanker-korb-astern}

Ist die Menge drin, sagt der Tanker, wie viel du bekommen hast, und gibt die Trennung frei. Wer fertig ist, sammelt sich
rechts. Wenn alle durch sind, bittet der Lead um die Freigabe, den Tanker zu verlassen:

::call{id=z-tanker-korb-disconnect}

::call{id=z-tanker-korb-leave}

**Breakaway** gilt am Korb genauso wie am Boom: Rufzeichen des Tankers und dreimal „breakaway“, jeder darf rufen (ATP
1-02.1; TO 1F-16CM/AM-1 BMS, 37.13.1). Du nimmst Leistung raus und fällst nach hinten unten, bis du den ganzen Tanker siehst.

---

::drill{id=z-tanker-korb-call-astern}

---

::drill{id=z-tanker-korb-call-disconnect}

---

::drill{id=z-tanker-korb-match}

---

::drill{id=z-tanker-korb-bms-back}

---

::hangar{id=boom-oder-korb}

---

## Merke

:::example
**Am Korb fliegst du selbst:** Sonde raus, gleichmäßig mit wenigen Knoten annähern, den Korb nicht jagen. Grünes Licht am
Behälter: Treibstoff fließt. **Ablauf mit Readback (Praxis):** „request to join“ → „confirm nose cold, switches safe“ →
„cleared echelon left“ → „cleared astern right/left“ → „cleared contact“ → „you received …, cleared disconnect“ → „join echelon
right“ → „request to leave“. Jede Freigabe mit Rufzeichen zurücklesen, „… flight“ nie abkürzen. **Breakaway** wie am Boom.
:::

:::sim{sim=dcs}
In DCS tankst du am Korb hinter KC-130, KC-135 MPRS (Behälter unter den Flügeln), S-3B oder IL-78M. Das Funkmenü ist dasselbe
wie am Boom: „Intent to refuel“, dann „Ready pre-contact“ – einen Ablauf mit Readback kennt der KI-Tanker nicht.
:::

:::sim{sim=bms}
Seit Version 4.36 tanken in BMS auch Flugzeuge mit Sonde, etwa F/A-18, Mirage 2000 und Harrier. Hat der Tanker mehrere Schläuche, sagt
er dir beim Erstanruf, welchen Korb du nimmst. Schiebst du zu weit vor, trennt der Korb und das Licht wird rot: zurück in
pre-contact und im Tanker-Menü „Back in Pre-Contact Position“ (Training Manual 4D.5; Comms & Nav Book 2.2.2).
:::

:::sim{sim=srs}
Mit menschlichen Tankern über SRS entscheidet das Briefing, ob der kurze USAF-Stil oder der Ablauf mit Readback gilt. Wer
unsicher ist, liest zurück – das kostet wenig und verhindert Verwechslungen.
:::
