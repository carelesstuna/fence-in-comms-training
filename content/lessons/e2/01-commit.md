---
id: e2-commit
module: e2
order: 1
title: Commit – vom Lagebild in den Angriff
summary: Der rote Faden eines Gefechts auf große Entfernung, wer ab dem Commit zuerst spricht, wer den Commit geben darf – und der Ruf bei 45 Meilen.
minutes: 12
xp: 100
goals:
  - text: "Du kennst den roten Faden eines Gefechts auf große Entfernung."
    steps: [e2-commit-chain-order, e2-commit-priority]
  - text: "Du nimmst einen Commit an oder forderst ihn an."
    steps: [e2-commit-call-accept, e2-commit-committing, e2-commit-build-request, e2-commit-call-directed]
  - text: "Du verstehst Labels und den Ruf bei 45 Meilen nach dem Commit."
    steps: [e2-commit-labels, e2-commit-plot-trail, e2-commit-call-tac, e2-commit-tac-who, e2-commit-match]
sources:
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), Kap. V-2 (Tabelle 7: Sprechreihenfolge je Phase), V-3 (Commit-Kriterien, -Befugnis, Beispiele S. 48–49), V-4 (TAC range, S. 49), IV-9 bis IV-16 (Picture mit Label, Leading Edge)"
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), S. 25 (COMMIT), S. 49 (PITBULL), S. 65 (TARGETED)"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Wikipedia: Multiservice tactical brevity code (ATP 1-02.1, Stand 25.04.2025)"
    url: https://en.wikipedia.org/wiki/Multiservice_tactical_brevity_code
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), Abs. 4.8.8 (Intercept Flow, Element Targeting, Tabelle 4.16)"
  - title: "SkyEye Player Guide (welche Anfragen der KI-Controller versteht)"
    url: https://github.com/dharmab/skyeye/blob/main/docs/PLAYER.md
---

## Der rote Faden

Bis hierher hast du mit dem AWACS das Lagebild aufgebaut: Bullseye, BRAA, Picture, Declare (Modul E1). Jetzt wird
daraus ein Gefecht. Auf große Entfernung – :term[BVR], jenseits der Sicht – läuft es fast immer in derselben Reihenfolge
ab, und jeder Schritt hat sein Wort:

| Schritt | Wort | Wer spricht? |
|---|---|---|
| Lagebild | picture | AWACS |
| Angriff | :term[COMMIT] | Lead (oder der befugte AWACS) |
| Zielaufteilung | :term[TARGETED], :term[SORTED] | jeder Jäger für sich |
| Schuss | :term[FOX THREE] | der Schütze |
| Rakete unterwegs | :term[CRANK], :term[PITBULL] | der Schütze |
| Ergebnis | :term[SPLASH], :term[TRASHED], :term[TIMEOUT] | wer es sieht bzw. der Schütze |

Danach geht es entweder auf Sicht weiter (:term[WVR], Lektion 5) oder hinaus (Lektion 6). So sieht der Anfang am Stück aus –
du bist Lead eines 2-ship:

::call{id=e2-faden}

Sechs Funksprüche, und jeder hat genau eine Aufgabe. In diesem Modul nimmst du sie einzeln auseinander. Diese Lektion
klärt den ersten: den **Commit**.

---

::drill{id=e2-commit-chain-order}

---

## Ab jetzt sprechen die Jäger zuerst

Auf der AWACS-Frequenz gibt es eine Rangliste – du kennst sie von der Hangar-Karte „Wer spricht zuerst?“ (Modul E1,
Lektion 8). Mit dem Commit kippt sie: Bis dahin spricht zuerst der AWACS, danach haben die Jäger Vorrang. Im Merge spricht
zuerst, wer kämpft, dann der Unterstützer, zuletzt der AWACS (ATP 3-52.4, Tabelle 7).

Der Grund ist einfach: **Zuerst spricht, wer die zeitkritischste Information hat.** Vor dem Commit ist das der AWACS mit
seinem Überblick. Danach sind es die, die gleich schießen – ein „targeted“ oder ein „spiked“ darf nicht hinter einem
Lagebild warten.

---

::drill{id=e2-commit-priority}

---

## Commit – wer darf?

:term[COMMIT] heißt: Der Flight fängt die genannte Gruppe ab und nimmt die gebriefte Angriffsgeometrie ein. Wann das
passiert, steht vorher fest – als **Commit-Kriterien** im Briefing. Die ATP 3-52.4 nennt vier Arten: nach Entfernung (zu den
Jägern oder zu einem geschützten Objekt), nach Ort (etwa Gegner nahe der eigenen Route), nach Bedrohung (nur gegen bestimmte
Typen) oder nach Waffen (sobald die eigene Rakete reicht).

Wer den Commit **rufen** darf, steht ebenfalls fest – in den SPINS bzw. im Missionsbriefing. Daraus ergeben sich drei
Fälle. Im häufigsten darf der Lead selbst, und der AWACS darf empfehlen:

::call{id=e2-commit-recommend}

Gerufen wird der **Flight-Name ohne Nummer** plus „commit“. Das gilt dem eigenen Flight und dem AWACS zugleich – alle
wissen jetzt, dass ihr angreift. Eine Antwort wie „committing“ steht in keiner Vorschrift.

---

::drill{id=e2-commit-call-accept series}

---

::drill{id=e2-commit-committing}

---

## Wenn nur der AWACS darf

Manchmal behält die Leitstelle die Befugnis – etwa, wenn sie mehrere Flights koordiniert und keiner zu früh losfliegen soll.
Dann **befiehlt** der AWACS den Commit, und der Lead quittiert mit dem Rufzeichen. Diese Quittung ist Pflicht: Die Vorschrift
verlangt bei einem befohlenen oder empfohlenen Commit, dass beide Seiten gesprochen haben.

::call{id=e2-commit-directed}

Sieht der Lead die Gruppe zuerst, darf er den Commit **empfehlen** – nicht rufen:

::call{id=e2-commit-request}

---

::drill{id=e2-commit-build-request}

---

::drill{id=e2-commit-call-directed series}

---

## Nach dem Commit: Label und TAC range

Mit dem Commit wechselt der AWACS die Form des Lagebilds. Vorher gab es **Core Information** – Gesamtzahl, je Gruppe Bullseye.
Jetzt kommt das **Picture mit Label** (Modul E1, Lektion 6) oder ein :term[LEADING EDGE] Picture, das nur die vorderen
Gruppen beschreibt. Die Gruppennamen aus dem Label braucht ihr gleich: Über sie teilt ihr die Ziele auf.

::call{id=e2-commit-self}

Dann kommen die Gruppen näher. Im Briefing steht eine Entfernung, ab der die heiße Phase beginnt – die **TAC range**,
Standard **45 NM** vom nächsten Jäger zur nächsten Gruppe. Wer es zuerst merkt, AWACS oder Jäger, ruft das Rufzeichen des
nächsten Jägers, den Namen der nächsten Gruppe und die Entfernung:

::call{id=e2-tac-range}

---

::drill{id=e2-commit-labels}

---

::drill{id=e2-commit-plot-trail}

---

::drill{id=e2-commit-call-tac series}

---

::drill{id=e2-commit-tac-who}

---

::hangar{id=vertraege-im-flight}

---

::drill{id=e2-commit-match}

---

## Merke

:::example
**Commit = „[Flight] commit“.** Wer ihn geben darf, steht in den SPINS: der Lead (der AWACS darf „recommend … commit“ sagen)
oder nur der AWACS (dann quittiert der Lead mit dem Rufzeichen, empfehlen darf er mit „recommend commit“). Nach dem Commit
sprechen die Jäger zuerst, und das Picture kommt mit Label. **TAC range:** Rufzeichen des nächsten Jägers – nächste Gruppe –
„forty-five miles“ (Standard).
:::

:::sim{sim=srs}
Der KI-Controller **SkyEye** beantwortet picture, bogey dope, declare, snaplock und spiked und meldet von sich aus threat,
merged und faded. „commit“, „targeted“ und Fox-Rufe wertet er nicht aus – sie gelten deinem Flight und menschlichen
Controllern. Mehr auf der Hangar-Karte „SkyEye“ (Modul E1, Lektion 8).
:::

:::sim{sim=dcs}
Der KI-AWACS in DCS ruft keinen Commit; über das Funkmenü (F7) fragst du u. a. Picture, Bogey Dope und Declare ab. Den
ganzen Faden funkst du mit Menschen über SRS – im Flight und mit einem menschlichen Controller.
:::

:::sim{sim=bms}
Auch die AWACS-KI in Falcon BMS ruft keinen Commit. Deine KI-Wingmen führst du über das Wingman-Menü (Taste „w“); wie
sie auf Angriffs-Anweisungen reagieren, steht in Lektion 2.
:::
