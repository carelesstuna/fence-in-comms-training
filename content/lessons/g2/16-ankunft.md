---
id: g2-ankunft
module: g2
order: 15
title: Ankunft am Zielplatz
summary: Die ATIS am Ziel, Erstanruf beim Tower, Zwei-Wege-Funk, die Platzrunde aus Modul 1 – jetzt mit Tower –, Landefreigabe, Durchstarten und der Weg zum Abstellplatz.
minutes: 14
xp: 120
goals:
  - text: "Du meldest dich mit der ATIS beim Tower des Zielplatzes."
    steps: [g2-ankunft-atis-form, g2-ankunft-build-initial, g2-ankunft-readback, g2-ankunft-standby]
  - text: "Du fliegst die Runde mit Tower und landest erst mit Freigabe."
    steps: [g2-ankunft-tap-hear, g2-ankunft-number-two, g2-ankunft-cleared, g2-ankunft-no-clearance, g2-ankunft-go-around]
  - text: "Du verlässt die Piste und rollst mit Ground zum Abstellplatz."
    steps: [g2-ankunft-vacate, g2-ankunft-taxi, g2-ankunft-order]
sources:
  - title: "FAA AIM 4-3-2 – Airports with an Operating Control Tower (Erstanruf etwa 15 NM vorher, keine Landung ohne Freigabe)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html
  - title: "FAA AIM 3-2-5 – Class D Airspace (Position, Höhe, Ziel; Verbindung erst mit dem eigenen Rufzeichen)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap3_section_2.html
  - title: "FAA JO 7110.65 – 3-10-1 Landing Information, 3-10-5 Landing Clearance, 3-10-9 Runway Exiting"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap3_section_10.html
  - title: "FAA JO 7110.65 – 3-8-1 Sequence/Spacing Application (NUMBER …, FOLLOW …, GO AROUND)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap3_section_8.html
  - title: "FAA AIM 4-4-7 – Pilot Responsibility upon Clearance Issuance (Pisten zurücklesen)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_4.html
---

## Ankommen beginnt vor dem Platz

Am Zielplatz schließt sich der Kreis: Die Platzrunde aus Modul 1 fliegst du wieder – nur sagt diesmal ein Tower, was
du tust. Die Vorbereitung beginnt, bevor du ihn rufst:

1. **ATIS hören.** Die Frequenz steht auf deiner Comm Card. Wind, Piste und Luftdruck hast du dann schon, und der
   Tower muss sie dir nicht vorlesen (Modul 2, Lektion 5).
2. **Rechtzeitig rufen**, etwa **15 NM** vor dem Platz (FAA AIM 4-3-2). In den Luftraum des Towers fliegst du erst
   ein, wenn die Verbindung steht – dazu gleich mehr.

Die ATIS am Ziel klingt wie die am Startplatz. Du hörst nur auf andere Dinge: Die Bahn ist jetzt deine **Landebahn**,
der Wind bestimmt, aus welcher Richtung du landest, und den **Luftdruck** stellst du ein, bevor du sinkst. Sonst zeigt
der Höhenmesser in der Platzrunde eine falsche Höhe.

::call{id=g2-arrival-atis}

---

::drill{id=g2-ankunft-atis-form}

---

## Erstanruf beim Tower

Kommst du mit Flight Following (Modul 2, Lektion 15), schickt dich Approach mit „contact tower“ weiter. Der
Erstanruf beim Tower ist derselbe: wer, wo, wie hoch, was du vorhast, welche ATIS.

::call{id=g2-arrival-initial}

Die Antwort sagt dir Piste, Seite der Runde und wo du dich wieder meldest. Piste und Seite liest du zurück.

---

::drill{id=g2-ankunft-build-initial}

---

::drill{id=g2-ankunft-readback}

---

## Die Verbindung steht erst mit deinem Rufzeichen

In den Luftraum eines Towers darfst du erst, wenn **Zwei-Wege-Funk** besteht. Das ist der Fall, sobald der Lotse
**dein Rufzeichen** nennt – auch wenn er dich nur warten lässt (FAA AIM 3-2-5):

::call{id=g2-standby}

:::warn
„Aircraft calling …, standby“ klingt nach Antwort, ist aber keine: Der Lotse weiß noch nicht, wer gerufen hat. Bleib
draußen, flieg notfalls einen Kreis und warte, bis er dich mit Rufzeichen anspricht. Sofort noch einmal zu rufen
verstopft nur die Frequenz.
:::

---

::drill{id=g2-ankunft-standby}

---

## Die Runde – diesmal mit Tower

Die Runde selbst kennst du: Gegenanflug, Queranflug, Endanflug. Neu ist, wer entscheidet. Ohne Tower hast du dich
angesagt, jetzt **meldest** du dich dort, wo der Tower es verlangt, und er legt die Reihenfolge fest. Fahr über das
Schema: Die Kärtchen zeigen, was an jeder Stelle mit Tower gefunkt wird.

::pattern{variant=rect atc=tower pos=downwind annotate}

Ist schon jemand vor dir, bekommst du eine Nummer und ein Flugzeug, dem du folgst (FAA JO 7110.65, 3-8-1). Folgen
kannst du nur, was du siehst – also erst suchen, dann melden:

::call{id=g2-number-two}

Andere Anweisungen, die dir in der Runde begegnen: **extend downwind** (Gegenanflug verlängern, der Tower sagt dir,
wann du eindrehst), **make short approach** (früher eindrehen), **make straight-in** (ohne Runde direkt in den
Endanflug), **make right traffic** (Rechtsrunde). Was eine Piste oder Richtung ändert, liest du zurück.

---

::drill{id=g2-ankunft-tap-hear series=3/5}

---

::drill{id=g2-ankunft-number-two}

---

## Landefreigabe und Durchstarten

Gelandet wird nur mit **„cleared to land“** (FAA AIM 4-3-2). Die Piste steht vor der Freigabe, und du liest beides
zurück:

::call{id=g2-cleared-to-land}

Kommt die Freigabe nicht, frag im Endanflug kurz nach. Kommt sie dann immer noch nicht rechtzeitig, startest du durch.
Umgekehrt kann der Tower dich durchstarten lassen, auch mit Landefreigabe – etwa weil noch jemand auf der Piste steht:

::call{id=g2-go-around}

---

::drill{id=g2-ankunft-cleared}

---

::drill{id=g2-ankunft-no-clearance}

---

::drill{id=g2-ankunft-go-around}

---

## Runter von der Piste

Nach der Landung sagt dir der Tower, wo du abrollst, und schickt dich zu Ground (FAA JO 7110.65, 3-10-9). Gewechselt
wird erst, wenn du **hinter der Haltelinie** des Abrollwegs bist – vorher bist du noch auf der Piste, und die gehört
dem Tower.

::call{id=g2-vacate}

Bei Ground meldest du, dass die Piste frei ist, und bittest um den Weg zum Abstellplatz. Die Rollanweisung liest du
zurück wie beim Abflug, jedes „hold short“ mit der Piste.

::call{id=g2-taxi-parking}

---

::drill{id=g2-ankunft-vacate}

---

::drill{id=g2-ankunft-taxi}

---

::drill{id=g2-ankunft-order}

---

::hangar{id=have-numbers}

---

## Merke

:::example
**Vorher:** ATIS hören, rund 15 NM vorher beim Tower melden – wer, wo, wie hoch, was, welche ATIS. Einfliegen erst,
wenn der Tower **dein Rufzeichen** nennt. **In der Runde:** melden, wo er es verlangt; „number two, follow …“ →
„traffic in sight“. **Landen** nur mit „runway …, cleared to land“, zurückgelesen mit Piste. „go around“ → „going
around“. **Danach:** hinter die Haltelinie, dann zu Ground: „clear of runway …, request taxi to parking“.
:::

:::sim{sim=dcs}
Auch die Ankunft holst du bei den KI-Lotsen in DCS über das Funkmenü (F5 – ATC). Wie die Einträge heißen, hängt vom
Flugzeug ab. Eine Landereihenfolge mit „number two“ und Meldepunkte in der Runde kommen dort kaum vor – so arbeiten
menschliche Lotsen auf den Servern.
:::

Damit hast du einen ganzen Flug von A nach B im Funk beisammen. Bevor du ihn im Checkride am Stück fliegst, kommt noch
ein Stück Physik: warum dich der Zielplatz nicht von überall hört.
