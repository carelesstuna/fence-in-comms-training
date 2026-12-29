---
id: g1-runde
module: g1
order: 5
title: Die Platzrunde
summary: Abflug, Querabflug, Gegenanflug, Queranflug, Endanflug – Richtung und Höhe der Runde und die Ansage vor dem Start.
minutes: 9
xp: 80
goals:
  - text: "Du kennst die Abschnitte der Platzrunde und findest sie in Links- und Rechtsrunde."
    steps: [g1-runde-tap-downwind, g1-runde-tap-crosswind, g1-runde-tap-right-base, g1-runde-match-legs]
  - text: "Du weißt, woher Richtung und Höhe der Runde kommen."
    steps: [g1-runde-right, g1-runde-height]
  - text: "Du kannst deinen Start ansagen und die Runde richtig verlassen."
    steps: [g1-runde-call-remain, m3-l7-call-departure, g1-runde-turn-out]
sources:
  - title: "FAA AIM 4-3-2 und 4-3-3 – Components of a Traffic Pattern, Traffic Patterns (mit Abbildungen)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html
  - title: "FAA AIM 4-1-9 g.8(b) und h.2 – Selbstansage beim Abflug"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "FAA AC 90-66C – Non-Towered Airport Flight Operations (2023), 8.2, 11.6–11.8, Anhang A"
    url: https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_90-66C.pdf
---

## Ein Rechteck um die Piste

Wer an einem Platz startet und landet, fliegt nicht kreuz und quer, sondern auf einem festen Weg: der
:term[Platzrunde]. Sie ist ein Rechteck um die Piste, und alle fliegen es in derselben Richtung und auf derselben Höhe.
So weiß jeder, wo er die anderen suchen muss.

Das Rechteck hat fünf Abschnitte. Fahr über das Schema oder tippe die Abschnitte an:

::pattern{variant=rect side=left annotate}

| Englisch | Deutsch | Wo |
|---|---|---|
| **upwind** | Abflug | nach dem Start geradeaus in Startrichtung, bis hinter das Pistenende |
| **crosswind** | Querabflug | quer zur Piste, hinter ihrem Ende |
| **downwind** | Gegenanflug | parallel zur Piste, gegen die Landerichtung – der längste Abschnitt |
| **base** | Queranflug | quer vor dem Anfang der Piste |
| **final** | Endanflug | auf der verlängerten Pistenachse bis zur Piste |

Im Funk benutzt du die englischen Namen. Wer die Runde verlässt, fliegt nach dem Start einfach weiter: Dieser Teil
heißt dann **departure**. Was sonst gleich bleibt, wenn du schon BZF oder AZF hast, und was anders klingt, steht unter
[Wenn du BZF/AZF kennst](/wissen/wenn-du-bzf-azf-kennst).

---

::drill{id=g1-runde-tap-downwind}

---

::drill{id=g1-runde-tap-crosswind}

---

## Links oder rechts?

Standard ist die **Linksrunde**: Alle Kurven gehen nach links, die Runde liegt links von der Piste, wenn du in
Startrichtung schaust (FAA AIM 4-3-3). An Plätzen ohne Tower schreiben die US-Regeln die Linkskurven beim Anflug sogar
vor – außer die Unterlagen des Platzes sagen etwas anderes.

Eine **Rechtsrunde** gibt es nur, wo sie festgelegt ist: auf US-Karten steht dann „RP“ mit der Pistennummer (etwa
„RP 32“), am Boden zeigt es der **Signalkreis** neben dem Windsack. In der Sim gilt, was Missionsbriefing oder
Platzkarte sagen. Die Rechtsrunde ist das Spiegelbild:

::pattern{variant=rect side=right annotate}

---

::drill{id=g1-runde-tap-right-base}

---

::hangar{id=linksrunde}

---

::drill{id=g1-runde-match-legs}

---

## Wie hoch?

Alle in der Runde fliegen auf derselben Höhe – das ist der wichtigste Schutz gegen Zusammenstöße, wenn kein Tower
aufpasst. Wenn Karte oder Briefing nichts anderes festlegen, gilt laut FAA AIM (4-3-3):

- **Propellerflugzeuge:** **1.000 ft** über dem Platz
- **Jets und andere große oder Turbinenflugzeuge:** mindestens **1.500 ft** über dem Platz

Dein Höhenmesser zeigt die Höhe über dem Meer. Also rechnest du die **Platzhöhe** dazu. Ein Beispiel am gewürfelten
Platz – die Rechnung steht in der Beschreibung über dem Funkspruch:

::call{id=g1-traffic-remain}

:::era{era=ww2}
Mit einem Warbird fliegst du die Runde auf 1.000 ft über dem Platz – wie alle Propellerflugzeuge.
:::

Für Hubschrauber gilt eine eigene, tiefere Runde (500 ft über dem Platz). Die militärische Runde der Jets, der
Overhead, liegt noch einmal höher – das kommt in Modul 1, Lektion 11.

---

::drill{id=g1-runde-right}

---

## Die Ansage vor dem Start

Am Rollhalt hast du geschaut und gehört: Der Endanflug ist frei. Bevor du auf die Piste rollst, sagst du an, dass du
startest – und was danach kommt. Dafür gibt es zwei Formen, beide stehen fast wörtlich im FAA AIM (4-1-9):

- **In der Runde bleiben:** „departing runway …, **remaining in the pattern**“ – so wie im Funkspruch zur Rundenhöhe.
- **Die Runde verlassen:** „departing runway …, **departing the pattern to the** north“ (oder „east“, „south“, „west“),
  wenn du willst mit der Höhe, auf die du steigst: „climbing to …“.

::call{id=m3-traffic-departure}

:::warn
**Erst ansagen, dann aufrollen – und nicht auf der Piste warten.** Die Startansage kommt an der Haltelinie, sobald du
startbereit bist und Piste und Endanflug frei sind. Danach rollst du auf und startest zügig. „line up and wait“ (aufrollen
und auf der Piste warten) ist eine Anweisung des Towers – ohne Tower steht niemand auf der Piste, während andere landen
wollen.
:::

Nach dem Start fliegst du geradeaus bis **hinter das Pistenende**. Wer in der Runde bleibt, dreht dann in den
Querabflug, frühestens 300 ft unter Rundenhöhe. Wer die Runde verlässt, fliegt geradeaus weiter oder dreht um 45° zur
Seite der Runde hinaus (bei der Linksrunde also nach links) – nachdem er Rundenhöhe erreicht hat und nachdem er nach
Verkehr geschaut hat, der gerade einfliegt. Abflieger bleiben bis etwa zehn Meilen vom Platz auf der Platzfrequenz.

---

::drill{id=g1-runde-call-remain}

---

::drill{id=g1-runde-height}

---

::drill{id=m3-l7-call-departure}

---

::drill{id=g1-runde-turn-out}

---

## Merke

:::example
**Fünf Abschnitte:** upwind – crosswind – downwind – base – final. **Linksrunde** ist Standard, Rechtsrunde nur, wo
festgelegt. **Höhe:** 1.000 ft über dem Platz (Propeller), mindestens 1.500 ft (Jets) – auf dem Höhenmesser plus
Platzhöhe.

**Vor dem Start:** „departing runway …, remaining in the pattern“ oder „… departing the pattern to the …“.
:::

:::layer{layer=community}
In Sim-Missionen steht die Rundenhöhe oft im Briefing, vor allem auf Militärplätzen, wo die echten Werte je Platz
verschieden sind. Steht dort nichts, ist die Regel oben ein guter Anhalt – Hauptsache, alle fliegen dieselbe Höhe.
:::
