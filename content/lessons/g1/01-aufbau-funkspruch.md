---
id: m1-l1
module: g1
order: 1
title: Wer ruft wen? – die Selbstansage
summary: Kein Tower, alle auf einer Frequenz – wie eine Selbstansage aufgebaut ist und warum der Platzname zweimal kommt.
minutes: 7
xp: 60
goals:
  - text: "Du kannst eine Selbstansage in Adressat, Rufzeichen und Absicht zerlegen."
    steps: [m1-l1-anatomy-traffic, m1-l1-anatomy-intent, m1-l1-addressee-traffic]
  - text: "Du weißt, warum der Platzname am Anfang und am Ende steht."
    steps: [m3-l7-why-name-twice]
  - text: "Du sagst ohne Tower an, statt zu fragen – und hörst erst hinein, bevor du drückst."
    steps: [m1-l1-no-request, m1-l1-ptt-order]
sources:
  - title: "FAA AIM 4-1-9 – Traffic Advisory Practices at Airports Without Operating Control Towers (g.1, g.8)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "FAA AC 90-66C – Non-Towered Airport Flight Operations (2023), 9.8 und 10.1"
    url: https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_90-66C.pdf
  - title: "ICAO Doc 9432 – Manual of Radiotelephony (Grundaufbau von Funksprüchen)"
---

## Funk ist eine Telefonkonferenz

Dein erster Flug: ein Platz, auf dem heute **niemand im Tower sitzt**, und du allein im Flugzeug. So geht es an vielen
kleinen Plätzen im echten Leben zu – und in Multiplayer-Missionen, wenn kein Mitspieler die Flugsicherung übernimmt.

Alle Piloten am Platz sprechen auf **einer** Frequenz, der Platzfrequenz. Jeder hört jeden: wer am Boden rollt, wer in
der Platzrunde fliegt, wer gerade von außen dazukommt. In einer Multiplayer-Mission mit :term[SRS] (SimpleRadio, dem
Funkprogramm vieler Server) hört dich jeder, der dieselbe Frequenz eingestellt hat. Senden kann aber immer nur
**einer**. Wer zu zweit drückt, übertönt sich gegenseitig.

Ohne Tower gibt niemand Freigaben. Stattdessen sagt jeder selbst an, was er tut: die **Selbstansage** (englisch *self-announce*).
Jede Selbstansage beantwortet dieselben drei Fragen, immer in dieser Reihenfolge:

1. **Wen rufe ich?** – alle am Platz: „*Platzname* Traffic“
2. **Wer bin ich?** – dein :term[Rufzeichen], in diesem Durchlauf **{callsign}**
3. **Was tue ich?** – wo du bist und was du vorhast

Und zum Schluss kommt der **Platzname noch einmal**. Tippe auf die farbigen Teile, um zu sehen, was sie bedeuten:

::call{id=m3-traffic-taxi}

Zahlen wie die Pistennummer sprichst du **Ziffer für Ziffer**: Aus 27 wird „two seven“. Die Neun heißt im Funk
**„niner“**, damit sie nicht wie „five“ klingt. Mehr zu Zahlen im Funk kommt in Modul 1, Lektion 3.

:::tip
Du hast schon BZF oder AZF? Was gleich bleibt und was hier anders klingt, steht auf der Seite
[Wenn du BZF/AZF kennst](/wissen/wenn-du-bzf-azf-kennst).
:::

---

## Erst denken, dann drücken

Weil immer nur einer senden kann, zählt jede Sekunde auf der Frequenz. Der häufigste Anfängerfehler hat nichts mit
Vokabeln zu tun: Man drückt die Sprechtaste (:term[PTT], *push to talk*) und überlegt *dann*, was man sagen will. Die
Frequenz ist blockiert, alle hören „ähm …“.

Besser:

1. **Hineinhören** – ist gerade frei? Sagt sich gerade jemand an?
2. **Formulieren** – den ganzen Funkspruch im Kopf zurechtlegen.
3. **Drücken** – und eine halbe Sekunde warten, bis das Funkgerät wirklich sendet.
4. **Sprechen** – ruhig, deutlich, in normalem Tempo.

Füllwörter wie „please“ brauchst du nicht. Auch ein „over“ am Ende ist im Flugfunk überflüssig: Dass du fertig bist,
hört jeder, wenn du die Taste loslässt.

:::tip
Schreib dir für die ersten Flüge die Ansagen auf dein :term[Kneeboard], den Notizblock am Oberschenkel – mit dem
Platznamen und der Piste schon eingetragen. Echte Piloten machen das auch.
:::

---

::drill{id=m1-l1-anatomy-traffic}

---

::drill{id=m1-l1-anatomy-intent}

---

## Warum der Platzname zweimal kommt

Benachbarte Plätze nutzen oft **dieselbe Frequenz**. Wer nur „… taxiing to runway two seven …“ hört, weiß nicht, an
welchem Platz das passiert. Deshalb empfiehlt das FAA AIM (4-1-9), den Platznamen an den **Anfang und ans Ende** jeder
Ansage zu stellen. Wer den Anfang verpasst hat, hört am Ende, welcher Platz gemeint ist.

Dabei zählt der **Name des Platzes**, wie er in Karte und Briefing steht – nicht der Name der Stadt daneben.

**Und der Flugzeugtyp?** Die FAA empfiehlt, ihn in der Selbstansage mitzunennen, damit die anderen dich einordnen
können (AC 90-66C, 9.8.1). In der Sim-Community mit taktischen Rufzeichen lässt man ihn meist weg – hier im Kurs auch.

---

::drill{id=m3-l7-why-name-twice}

---

## Du fragst nicht, du sagst an

Zwei Dinge unterscheiden die Selbstansage von einem Funkspruch an einen Tower:

- **Du bittest um nichts.** Statt „request taxi“ sagst du „taxiing“: Du tust es, nachdem du geschaut und gehört hast,
  dass nichts im Weg ist.
- **Niemand antwortet.** Eine Selbstansage ist eine Information, keine Frage. Stille danach ist der Normalfall.

Darum fragt man auch nicht in die Runde, wer gerade unterwegs ist. Wer das wissen will, hört zu – jeder sagt sich ja
selbst an. Mehr dazu in Modul 1, Lektion 7.

---

::drill{id=m1-l1-no-request}

---

::drill{id=m1-l1-addressee-traffic}

---

::hangar{id=erster-sprechfunk}

---

::drill{id=m1-l1-ptt-order}

---

## Merke

:::example
**„*Platz* Traffic – Rufzeichen – Position und Absicht – *Platz*“**

Wen rufe ich (alle am Platz), wer bin ich, was tue ich – und der Platzname noch einmal am Ende. Ohne Tower fragst du
nicht, du sagst an, und niemand antwortet.
:::

:::layer{layer=community}
In Multiplayer-Missionen über SRS ist diese Disziplin noch wichtiger als im echten Leben: Oft teilen sich ein Dutzend
Spieler eine Frequenz, und viele fliegen zum ersten Mal auf diesem Platz. Eine kurze, sauber aufgebaute Ansage sagt
allen in zwei Sekunden, wo du bist.
:::

In den nächsten Lektionen stellst du die Platzfrequenz ein, lernst Zahlen und Buchstaben im Funk und rollst zur Piste.
