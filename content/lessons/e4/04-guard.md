---
id: e4-guard
module: e4
order: 4
title: Ansprechen auf Guard
summary: Ein Flugzeug neben dir, dessen Rufzeichen du nicht kennst. Wie du es auf Guard ansprichst, was du bei Schweigen tust und wie du es entlässt.
minutes: 12
xp: 120
layer: community
goals:
  - text: "Du sprichst ein unbekanntes Flugzeug auf Guard an – vor der Grenze fragend, dahinter mit einer Anweisung."
    steps: [e4-guard-build-draussen, e4-guard-call-drinnen]
  - text: "Du reagierst passend, wenn es antwortet, dich falsch versteht oder schweigt."
    steps: [e4-guard-wer-spricht, e4-guard-reaktion]
  - text: "Du führst und entlässt es mit Zeichen und ICAO-Wörtern."
    steps: [e4-guard-match-zeichen, e4-guard-call-entlassen]
sources:
  - title: "ICAO Annex 2, Anhang 2 und Beilage A – Interception of civil aircraft (über AIP Finnland, ENR 1.12)"
    url: https://www.ais.fi/eaip/001-2026_2026_01_22/eAIP/EF-ENR%201.12-en-GB.html
  - title: "EASA SERA.11015 Interception (Fassung der UK CAA)"
    url: https://regulatorylibrary.caa.co.uk/923-2012/Content/Regs/02770_SERA11015_Interception.htm
  - title: "GM2 SERA.11015 – Rufnamen INTERCEPTOR, INTERCEPT CONTROL, INTERCEPTED AIRCRAFT"
    url: https://regulatorylibrary.caa.co.uk/923-2012/Content/SERA%20AMC%20GM/GM2%20SERA%2011015%20Interception.htm
  - title: "FAA Aeronautical Information Manual 5-6-13 – Interception Procedures"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_6.html
  - title: "NWP 1-14M The Commander's Handbook on the Law of Naval Operations (März 2022), 2.7.1 und 2.7.2 – Luftraum"
  - title: "Defense of Japan 2020 (Verteidigungsministerium Japan), S. 250 – Stufen beim Ansprechen fremder Militärflugzeuge"
---

## Einer spricht

Der Lead fliegt jetzt links neben dem Unbekannten, Two deckt von hinten. Das Rufzeichen kennt ihr nicht. Bleibt die Frequenz,
die fast jeder mithört: [Guard](/wissen/guard-und-notfunk). Für zivile Flugzeuge heißt das zuerst **121,5**, auf 243,0 hören
vor allem Militärflugzeuge.

Dabei teilt ihr euch die Funkgeräte auf:

- **Lead** spricht auf Guard – und nur er.
- **Two** und die **Leitstelle** bleiben auf der taktischen Frequenz.

So redet immer nur eine Stimme auf den Piloten ein. Tipp die Teile an:

::call{id=e4-guard-call-outside as=lead}

⚠ Einen amtlichen Mustersatz für diesen Anruf gibt es nicht, zumindest keinen veröffentlichten. Belegt sind die Frequenzen und
der Rufname „interceptor“ (ICAO). Der Satz oben ist ein typischer Aufbau: **wen – wer – Lage – Frage**.

---

::drill{id=e4-guard-wer-spricht}

---

::drill{id=e4-guard-build-draussen}

---

## Draußen fragen, drinnen anweisen

Ein Wort entscheidet, wie du weitersprichst: **approaching** oder **in**.

Im internationalen Luftraum darf jeder fliegen. Dort fragst du und weist auf die Grenze hin. Hat das Flugzeug sie ohne Freigabe
überflogen, ist es im Luftraum eines Staates – und der darf ihm sagen, wohin es fliegen soll:

::call{id=e4-guard-call-inside}

Wohin er drehen soll, entscheidet nicht der Lead. Das sagt ihm die Leitstelle auf der taktischen Frequenz, er gibt es auf Guard
weiter. Wie du dich gegenüber fremden Flugzeugen verhalten darfst, steht im Missionsbriefing (:term[ROE]).

---

::drill{id=e4-guard-call-drinnen}

---

## Und dann?

Drei Dinge können jetzt passieren. Würfle, bis du alle drei gesehen hast:

::call{id=e4-guard-reaktion as=lead}

- **Er antwortet klar.** Meist war nur die Frequenz falsch. Schick ihn zu seiner Flugsicherung, dann ist Guard wieder frei.
- **Er hat dich nicht verstanden.** Lange Sätze helfen nicht. Nimm eines der festen ICAO-Wörter, zweimal.
- **Er schweigt.** Ruf noch einmal mit Kurs und Höhe. Danach dasselbe auf **243,0**. Die Flugsicherung versucht es
  gleichzeitig auf ihren Wegen.

:::warn
Schweigen heißt nicht „feindlich“. Oft ist es ein Funkausfall, eine falsche Frequenz oder ein leise gedrehtes Funkgerät.
:::

---

::drill{id=e4-guard-reaktion series}

---

## Zeigen statt reden

Neben dem Funk hast du dein Flugzeug. Drei Zeichen versteht jeder Pilot der Welt. Die Skizze in Modul E4, Lektion 3 zeigt,
wo du dabei fliegst:

| Du willst | Du fliegst | Du sendest | Klingt wie |
|---|---|---|---|
| Folge mir | links, leicht über und vor ihm: Flügel wackeln, Positionslichter unregelmäßig blinken, flache Kurve | „follow, follow“ | FOL-lo |
| Lande hier | Fahrwerk raus, Landelicht an, über die Landebahn | „you land, you land“ | you LAAND |
| Flieg weiter | abrupt weg und steigen, 90 Grad oder mehr, nie vor ihm durch | „proceed, proceed“ | pro-SEED |

Dazu kommen zwei Wörter ohne Zeichen: „call sign, call sign“ (KOL SA-IN) fragt nach dem Rufzeichen, „descend, descend“
(dee-SEND) verlangt den Sinkflug zur Landung. Bei Nacht sieht er nur die Lichter, also blinken nicht vergessen.

Hat er verstanden, macht er dein Zeichen nach: Er wackelt zurück und folgt, oder er fährt das Fahrwerk aus.

---

::drill{id=e4-guard-match-zeichen}

---

## Führen und entlassen

So klingt es, wenn nur die festen Wörter funktionieren. Achte auf die Leitstelle dazwischen – sie entscheidet, wann Schluss
ist:

::call{id=e4-guard-icao-words}

Am Ende steht immer eins von dreien: Er **landet**, ihr **begleitet** ihn hinaus, oder er ist **entlassen**. Entlassen musst du
ihn ausdrücklich. Er folgt dir nämlich, bis du ihm sagst, dass er weiterfliegen darf.

---

::drill{id=e4-guard-call-entlassen}

---

::hangar{id=zahlendreher-2017}

---

## Merke

:::example
**Einer spricht auf Guard**, zivil zuerst 121,5, dann 243,0. **Anruf:** unidentified aircraft, Kurs, Höhe – interceptor und
Rufzeichen – Lage – Frage oder Anweisung. **Draußen** fragst du, **im eigenen Luftraum** weist du an. **Keine Antwort:**
wiederholen, zweite Frequenz, Zeichen. **ICAO-Wörter** immer zweimal: „follow, follow“, „proceed, proceed“. Sobald er
antwortet, schickst du ihn auf eine Arbeitsfrequenz.
:::

:::sim{sim=dcs}
**Allein:** Ein Menü für Guard gibt es nicht, und dass ein KI-Flugzeug auf einen Ruf reagiert, ist nirgends beschrieben ⚠. Es dreht
nur ab, wenn die Mission das so vorsieht. Sprich den Anruf trotzdem laut mit, sobald du neben ihm bist.
**Mit Menschen:** F/A-18C – Guard über Kanal **G** oder den Guard-Empfänger (GRCV). F-16C – COM 1 auf **GD** sendet auf 243,0, COM 2 auf
**GD** auf 121,5.
:::

:::sim{sim=bms}
**Allein:** Training 17B „IFF – Intercept“ übt das Heranfliegen und Begleiten. Eine Antwort der KI auf Guard-Rufe ist nicht
beschrieben ⚠.
**Mit Menschen:** COM 1 auf **GD** ist 243,0, COM 2 auf **GD** ist 121,5.
:::

:::sim{sim=srs}
**Mit Menschen** wird die Lektion erst richtig lebendig: Einer fliegt den Unbekannten und entscheidet vorher heimlich, ob er
antwortet, stammelt oder schweigt. Prüft vor dem Start, ob beide Seiten Guard hören – nicht jedes Muster hat auf jedem Funkgerät
einen zweiten Empfänger.
:::
