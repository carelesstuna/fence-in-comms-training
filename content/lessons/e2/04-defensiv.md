---
id: e2-defensiv
module: e2
order: 4
title: Spiked, Notch, Break – wenn du selbst gejagt wirst
summary: Was der Radarwarner zeigt und wie du es meldest, Ausweichen mit Richtung, und der Break-Ruf, bei dem die Anweisung vor dem Grund kommt.
minutes: 13
xp: 110
goals:
  - text: "Du meldest „spiked“ mit Richtung und verstehst die Antwort des AWACS."
    steps: [e2-defensiv-rwr-match, e2-defensiv-call-spiked, e2-defensiv-spike-answer, e2-defensiv-clean, e2-defensiv-buddy]
  - text: "Du sagst deinem Flight, was du tust und wohin du ausweichst."
    steps: [e2-defensiv-call-notch, e2-defensiv-terms, e2-defensiv-naked]
  - text: "Du rufst „break“ mit der Anweisung zuerst und dem Grund danach."
    steps: [e2-defensiv-call-break, e2-defensiv-call-describe, e2-defensiv-break-order, e2-defensiv-break-answer]
sources:
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), S. 18 (BUDDY SPIKE), S. 19 (BREAK), S. 28 (DEFENDING, DEFENSIVE), S. 40 (JINK), S. 44–45 (MUD, NAILS, NAKED, NOTCH), S. 57 (SINGER), S. 60 (SPIKE(D))"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Wikipedia: Multiservice tactical brevity code (ATP 1-02.1, Stand 25.04.2025) – DEFENDING jetzt gegen eine Radarbedrohung allgemein"
    url: https://en.wikipedia.org/wiki/Multiservice_tactical_brevity_code
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), Tabelle 1 (Funkprioritäten), Kap. V-13 (SPIKE, S. 59)"
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), Abs. 4.7.1, 4.7.2.2 (Anweisung vor Beschreibung), 4.7.5.4–4.7.5.5 (Defensive Fighter), Tabelle 4.12 (Point-out-Format), Tabelle 4.14 (Notch-Beispiel)"
  - title: "Heatblur F-14 Manual (liegt DCS bei), S. 78 und 152 – Täuschkörper vorn und beim RIO"
  - title: "Heatblur F-4E Manual (liegt DCS bei), S. 594–595 – Täuschkörper von beiden Sitzen"
  - title: "SkyEye Player Guide (SPIKED und STROBE)"
    url: https://github.com/dharmab/skyeye/blob/main/docs/PLAYER.md
  - title: "Falcon BMS 4.38 Comms & Nav Book, S. 32–39 – Wingman-Menü (Break Right/Left, Say Status)"
---

## Was dein Radarwarner sagt

Bisher hast du gejagt. Jetzt dreht sich die Lage: Ein Gegner hat dich auf dem Radar. Das erste, was du davon merkst, ist dein
**Radarwarner** (:term[RWR]). Für jeden Zustand gibt es ein Wort:

| Ruf | Der Radarwarner zeigt … |
|---|---|
| :term[NAILS] | ein Jägerradar im **Such**betrieb – du wirst gesehen, aber nicht verfolgt |
| :term[SPIKED] | ein Jägerradar, das dich **verfolgt** oder auf dich **schießt** |
| :term[MUD] | ein **Boden**radar ohne Startanzeige |
| :term[SINGER] | den **Start** einer Boden-Luft-Rakete |
| :term[NAKED] | **nichts** mehr |
| :term[BUDDY SPIKE] | die Aufschaltung durch ein **eigenes** Flugzeug |

Diese Meldungen haben Vorrang: In der Rangliste der ATP 3-52.4 stehen SPIKE, DEFENDING und THREAT gleich hinter Notfällen
und Abschussbestätigungen – vor jeder Frage nach der Lage und vor jedem Picture.

---

::drill{id=e2-defensiv-rwr-match}

---

## Spiked melden

Wer gespiked wird, meldet es mit **Richtung** – als Peilung (ziffernweise) oder als Himmelsrichtung. Der AWACS sucht in
dieser Richtung (±30°) eine Gruppe und antwortet mit Entfernung, Höhe, Aspekt und Declaration (ATP 3-52.4):

::call{id=e2-spiked}

Findet er nichts, antwortet er mit **clean** und deiner Peilung. Das heißt nicht, dass dort niemand ist – nur, dass er
dort nichts sieht. Ohne Richtung braucht der AWACS gar nicht zu antworten: Er kann nichts zuordnen.

::call{id=e2-spiked-clean}

---

::drill{id=e2-defensiv-call-spiked series}

---

::drill{id=e2-defensiv-spike-answer}

---

::drill{id=e2-defensiv-clean}

---

## Ausweichen – mit Richtung

Ist der Gegner zu nah, um einfach weiter anzugreifen, weichst du aus. Für deinen Flight zählt dabei vor allem eins: **Du
greifst gerade nicht an.** Die Wörter dafür unterscheiden sich:

| Wort | Bedeutung (ATP 1-02.1) |
|---|---|
| :term[NOTCH] | defensives Manöver gegen eine Bedrohung – üblich quer zu ihr, mit Kurs oder Richtung |
| :term[DEFENDING] | defensives Manöver mit Richtung – nach der Ausgabe 2020/21 gegen eine Boden-Luft-Rakete (SAM), nach der Ausgabe 2025 gegen jede Radarbedrohung |
| :term[DEFENSIVE] | du wirst angegriffen und kannst weder ausweichen helfen noch unterstützen – der andere muss auf dich achten |

Das Korea-BEM zeigt die Form im Flight: erst woher, dann wohin. Two quittiert mit dem Rufzeichen und weiß jetzt, wer
angreift und wer ausweicht:

::call{id=e2-notch}

Ist der Radarwarner wieder leer, meldest du **naked** – dann kannst du wieder angreifen oder unterstützen.

---

::drill{id=e2-defensiv-call-notch series}

---

::drill{id=e2-defensiv-terms}

---

::drill{id=e2-defensiv-naked}

---

::drill{id=e2-defensiv-buddy}

---

::hangar{id=der-notch}

---

## Break – erst die Anweisung, dann der Grund

Am gefährlichsten ist der Gegner, den du nicht siehst. Sieht ihn dein Wingman, hat er nur Sekunden. Das Korea-BEM regelt den
Ruf streng: **zuerst die Anweisung** mit dem Rufzeichen dessen, der handeln soll – dann eine kurze Pause, prüfen, ob er
reagiert, ggf. wiederholen. **Erst danach die Beschreibung** im Point-out-Format, aus Sicht des Angegriffenen:

::call{id=e2-break}

Ein paar Regeln dazu:

- **Wer den Break-Ruf bekommt, ist der Verteidiger.** Er muss auf niemanden mehr achten – die anderen weichen ihm aus.
- **Die Antwort ist das Manöver.** Funken kann er, wenn er wieder Luft hat.
- **Fehlt die Zeit**, folgen nur Anweisungen: „break right“, „:term[JINK] now“, „:term[EXTEND]“.
- **Point-out-Format:** Seite und Uhrzeit ohne „o'clock“ („right 4“), ganze Meilen (nicht „one point five“), Höhe in
  10°-Schritten („20 high“) – ohne Angabe gilt „level“.

:::layer{layer=community}
„**break right, flares**“ hört man oft – Täuschkörper sind aber kein Brevity-Code (:term[Flares] gegen Infrarot-, :term[Chaff]
gegen Radarlenkung). Ob und wann sie im Funk angesagt werden, ist Staffelpraxis.
:::

---

::drill{id=e2-defensiv-call-break series}

---

::drill{id=e2-defensiv-call-describe series}

---

::drill{id=e2-defensiv-break-order}

---

::drill{id=e2-defensiv-break-answer}

---

## Im Zweisitzer: an Bord nach der Uhr, im Funk nach dem Norden

Dein Radarwarner zeigt die Bedrohung relativ zur **Nase** – nach der Uhr. Der AWACS kennt deine Nase nicht: Für ihn zählt die
**Himmelsrichtung** oder die Peilung. Umgerechnet wird so: Jede Stunde sind 30°, rechts herum von der Nase, dazu dein Kurs.
Bei Kurs 090 und Bedrohung auf 3 Uhr steht sie im Süden.

:::aircraft{aircraft=f14,f4,f15e}
Im Zweisitzer sieht oft hinten den Radarwarner zuerst – und sagt es an Bord nach der Uhr. Auf den Funk gehört die
Himmelsrichtung:

::call{id=e2-spiked-intercom}

Und wenn es eng wird, kommt auch hinten **das Kommando zuerst**. Vorn antwortet nicht – die Antwort ist die Kurve:

::call{id=e2-break-intercom}

Täuschkörper kann in beiden Mustern auch hinten auslösen: In der F-14 hat der RIO eigene Schalter für Chaff und Flares am
Haltegriff (Heatblur F-14 Manual, S. 152), in der F-4E löst vorn oder hinten aus (F-4E Manual, S. 594–595). Wer drückt, ist
Absprache – damit nicht beide gleichzeitig das Programm verbrauchen.
:::

---

::drill{id=e2-defensiv-clock-dir series}

---

::drill{id=e2-defensiv-call-spiked-ic}

---

::drill{id=e2-defensiv-call-break-ic}

---

::drill{id=e2-defensiv-break-ic-silent}

---

## Merke

:::example
**RWR:** nails (Suche) – spiked (Verfolgung/Start) – naked (leer) – buddy spike (ein Freund) – mud/singer (Boden).
**Spiked mit Richtung** an den AWACS; Antwort „spike range …“ oder „clean …“. **Ausweichen mit Richtung:** „spiked northwest,
notch 230“ – Two quittiert mit dem Rufzeichen. **defensive** = ich kann nicht mehr auf dich achten. **Break:** Rufzeichen und
Anweisung zuerst, Pause, dann „bandit, right 4, 2 miles, 20 high“. Die Antwort auf „break“ ist das Manöver.
:::

:::sim{sim=srs}
Der KI-Controller **SkyEye** versteht „spiked“ mit Peilung und antwortet im Format dieser Lektion: „spike range …“, Höhe,
Aspekt, Declaration – oder „clean“ mit deiner Peilung. Er sucht in einem Kegel von 30° und nennt die nächste passende
Gruppe; das ist eine Schätzung, kein Beweis.
:::

:::sim{sim=bms}
Deinen KI-Wingman in Falcon BMS schickst du mit „Break Right“ oder „Break Left“ (Wingman-Menü, Seite Formation) in die
Kurve; danach schließt er wieder auf. Mit „Say Status“ meldet er, ob er offensiv, defensiv oder frei ist (Comms & Nav Book,
S. 38–39).
:::
