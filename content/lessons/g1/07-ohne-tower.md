---
id: m3-l7
module: g1
order: 6
title: In der Runde ansagen
summary: Gegenanflug, Queranflug, Endanflug, durchstarten, Piste frei – wo du in der Runde bist und was du dort sagst.
minutes: 9
xp: 80
goals:
  - text: "Du kannst dich im Gegenanflug, Queranflug und Endanflug ansagen."
    steps: [m3-l7-call-downwind, m3-l7-call-base, m3-l7-build-final]
  - text: "Du findest andere Piloten nach ihrer Ansage in der Runde."
    steps: [m3-l7-tap-say-downwind, m3-l7-tap-say-base, m3-l7-tap-no-lineup, m3-l7-tap-hear]
  - text: "Du meldest „clear of runway“ und weißt, wann du schweigst und zuhörst."
    steps: [m3-l7-tap-clear, m3-l7-call-clear, m3-l7-intent-match, m3-l7-go-around, m3-l7-silence-inbound, m3-l7-when, m3-l7-radio-check]
sources:
  - title: "FAA AIM 4-1-9 – Traffic Advisory Practices at Airports Without Operating Control Towers (Tabelle der Ansagepunkte, g.1, g.5, g.8)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "FAA AIM 4-3-23 – Option Approach (nur an Plätzen mit besetztem Tower)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html
  - title: "FAA AC 90-66C – Non-Towered Airport Flight Operations (2023), 9.8.1, 9.11.2, 10.1, 11.6"
    url: https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_90-66C.pdf
  - title: "AFMAN 11-202 Volume 3 – Flight Operations (2022, Change 1), 3.45 und 14.16 (CTAF-Ansagen nach AIM)"
    url: https://www.e-publishing.af.mil
---

## Wo bist du? Was sagst du?

In der Platzrunde sagst du dich an den Stellen an, an denen andere dich kennen müssen. Die Tabelle im FAA AIM (4-1-9)
nennt für die Ankunft: **Gegenanflug, Queranflug, Endanflug** – und **nach dem Verlassen der Piste**. Dazwischen ist
Ruhe auf der Frequenz.

Das Schema zeigt die Stellen. Fahr darüber oder tippe sie an:

::pattern{variant=rect side=left pos=downwind annotate}

Die erste Ansage in der Runde kommt im **Gegenanflug**. Hier sagst du auch, was du am Ende der Runde vorhast. Tippe auf
die Teile:

::call{id=g1-traffic-downwind}

Die Seite der Runde („left“, „right“) nennt das FAA-Rundschreiben AC 90-66C; in den Beispielen des AIM fehlt sie. Mit
ihr weiß jeder sofort, auf welcher Seite der Piste er dich suchen muss – ohne sie wirst du auch verstanden.

---

::drill{id=m3-l7-tap-say-downwind}

---

::drill{id=m3-l7-call-downwind}

---

## Was hast du vor?

Die Absicht hängt an der Ansage im Gegenanflug und im Endanflug:

- **full stop** – landen und abrollen
- **touch-and-go** – aufsetzen und ohne Halt wieder starten; danach bist du wieder im Abflug der Runde
- **low approach** – tief über die Piste, ohne aufzusetzen, dann durchstarten

Was du **nicht** sagst:

- **„for the option“** – die freie Wahl zwischen Landung, touch-and-go und Durchstarten gibt es nur mit Tower, der sie
  genehmigt (FAA AIM 4-3-23).
- **„number two“** oder eine andere Landereihenfolge – die legt nur ein Tower fest (AC 90-66C, 10.1).
- **„active runway“** – immer die Nummer.

---

## Queranflug und Endanflug

Im **Queranflug** wissen alle am Rollhalt: Gleich ist jemand im Endanflug, jetzt nicht mehr auf die Piste rollen.

::call{id=g1-traffic-base}

Im **Endanflug** kommt die letzte Ansage vor der Landung, wieder mit deiner Absicht:

::call{id=g1-traffic-final}

---

::drill{id=m3-l7-tap-say-base}

---

::drill{id=m3-l7-call-base}

---

::drill{id=m3-l7-tap-no-lineup}

---

::drill{id=m3-l7-build-final}

---

## Durchstarten

Passt der Anflug nicht – zu hoch, zu schnell, oder auf der Piste steht noch jemand –, startest du durch: Vollgas,
steigen, **geradeaus bis hinter das Pistenende** (AC 90-66C, 11.6), dann wieder in die Runde. Und du sagst es an, damit
die anderen wissen, dass du nicht landest.

:::layer{layer=community}
Für diese Ansage gibt es im FAA AIM kein Beispiel. Der Aufbau ist derselbe wie bei allen Selbstansagen; den Wortlaut
„going around“ nutzt zum Beispiel das Funkmenü von MSFS.
:::

::call{id=g1-traffic-go-around}

---

## Piste frei

Nach der Landung rollst du über einen Rollweg ab. Erst wenn du **hinter der Haltelinie** stehst, ist die Piste frei –
und dann sagst du es an. Ohne Tower ist das die Meldung, auf die alle am Rollhalt warten.

::call{id=g1-traffic-clear}

---

::drill{id=m3-l7-tap-clear}

---

::drill{id=m3-l7-call-clear}

---

::drill{id=m3-l7-intent-match}

---

::drill{id=m3-l7-go-around}

---

## Zuhören statt fragen

Weil sich jeder an denselben Stellen ansagt, fragst du nie in die Runde, wer gerade unterwegs ist. Hör zu: Wer sagt
sich wo an? Wer kommt nach dir? Einen bestimmten Piloten direkt fragen darfst du dagegen (Modul 1, Lektion 9).

:::warn
„Any traffic in the area, please advise“ hört man immer wieder. Das FAA AIM erkennt die Formulierung ausdrücklich
**nicht** an und sagt, sie solle unter keinen Umständen benutzt werden: Sie fordert alle zum Antworten auf und
blockiert die Frequenz. Wer auf der Frequenz ist, meldet sich ohnehin von selbst. AIM und Rundschreiben sind
Empfehlungen; für Piloten der US Air Force sind diese Ansagen aber Vorschrift (AFMAN 11-202, Band 3).
:::

Auch einen **Radio Check** machst du nicht auf der Platzfrequenz: Für Piloten untereinander sieht das FAA AIM dort
keinen vor, und die Frequenz gehört den Ansagen, die für die Sicherheit zählen. Ob du gehört wirst, merkst du, wenn
andere auf dich reagieren. Den Radio Check mit Lesbarkeit lernst du mit Lotsen in Modul 2, Lektion 9.

---

::drill{id=m3-l7-silence-inbound}

---

::drill{id=m3-l7-when}

---

::drill{id=m3-l7-radio-check}

---

::drill{id=m3-l7-tap-hear series}

---

::hangar{id=ein-platz-eine-frequenz}

---

## Merke

:::example
**Angesagt wird:** vor dem Rollen, vor dem Aufrollen, etwa zehn Meilen vor dem Platz, beim Einflug in den
Gegenanflug, im Queranflug, im Endanflug und nach dem Verlassen der Piste.

**In der Runde:** „left downwind runway …, touch-and-go“ – „left base runway …“ – „final runway …, full stop“ –
„clear of runway …“. Immer mit Platzname vorn und hinten, nie „option“, nie „please advise“.
:::
