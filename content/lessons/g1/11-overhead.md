---
id: g1-overhead
module: g1
order: 9
title: "Die militärische Runde: Overhead Break"
summary: Initial, Break, zwei Halbkreise statt eines Rechtecks – wie Jets landen, mit Tower und ohne.
minutes: 10
xp: 90
requiredFor: jets
goals:
  - text: "Du kennst die Abschnitte eines Overhead Break in der richtigen Reihenfolge."
    steps: [g1-overhead-tap-initial, g1-overhead-tap-break, g1-overhead-height, g1-overhead-order]
  - text: "Du kannst dich ohne Tower am Initial ansagen und weißt, wann „gear down“ kommt."
    steps: [g1-overhead-call-initial, g1-overhead-gear]
  - text: "Du fliegst einen Overhead ohne Tower mit allen Ansagen am Stück."
    steps: [m3-s3-ohne-atc]
sources:
  - title: "FAA AIM 5-4-27 – Overhead Approach Maneuver (mit Abbildung „Overhead Maneuver“)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_4.html
  - title: "FAA Pilot/Controller Glossary – OVERHEAD MANEUVER"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-o.html
  - title: "FAA JO 7110.65 – 3-10-12 Overhead Maneuver (Beispiele des Lotsen)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap3_section_10.html
  - title: "FAA AC 90-66C – Non-Towered Airport Flight Operations (2023), 9.12.5.3, 10.3"
    url: https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_90-66C.pdf
  - title: "AFMAN 11-2F-16 Volume 3 – F-16 Operations Procedures (2020, Change 3), 3.16 (gear down), 3.20, 3.24"
    url: https://www.e-publishing.af.mil
  - title: "AFMAN 11-202 Volume 3 – Flight Operations (2022, Change 1), 3.45 und 14.16 (CTAF-Ansagen nach AIM)"
    url: https://www.e-publishing.af.mil
---

## Zwei Halbkreise statt eines Rechtecks

Jets kommen oft nicht über die Rechteckrunde, sondern über den **:term[Overhead]**: schnell und höher als die normale
Runde gerade auf die Piste zu, darüber eine scharfe Kurve und mit einer zweiten Kurve in den Endanflug. Das ist kein
Instrumentenanflug, sondern ein Sichtflugverfahren. Fahr über das Schema oder tippe die Abschnitte an:

::pattern{variant=overhead side=left annotate}

So legt es die FAA fest (AIM 5-4-27, Pilot/Controller Glossary):

- **Initial:** die gerade Strecke in Landerichtung auf die Piste zu, etwa **3 bis 5 NM** lang.
- **Break:** über der Piste beginnt die erste **180°-Kurve** in den Gegenanflug. Die Stelle heißt Break Point.
- **Gegenanflug:** zwischen den beiden Kurven parallel zur Piste zurück.
- **Base:** die zweite **180°-Kurve** in den Endanflug. Ausgerollt ist sie spätestens **¼ NM** vor der Schwelle und
  nicht unter **300 ft** über Grund.
- **Höhe:** mindestens **500 ft über der normalen Runde** – mit einem Jet also mindestens 2.000 ft über dem Platz.

Wann das Fahrwerk kommt, legt die FAA dort nicht fest. In der Praxis fährst du Fahrwerk und Klappen im Gegenanflug
aus. Die US Air Force verlangt zu Beginn der Kurve in den Endanflug die Meldung „gear down“ (AFMAN 11-2F-16, Band 3,
3.16).

Wer nach dem Aufsetzen gleich wieder hochzieht und in der Runde bleibt, fliegt eine geschlossene Runde
(:term[closed traffic]) – bei der US Air Force beginnt sie am Ende der Piste mit einer Kurve direkt in den Gegenanflug.

---

::drill{id=g1-overhead-tap-initial}

---

::drill{id=g1-overhead-tap-break}

---

## Mit Tower

Belegt ist der Overhead vor allem **mit Tower**. Der Lotse gibt Piste, Wind und – wenn sie vom Standard abweichen –
Rundenhöhe und Kurvenrichtung, und er will hören, wann du auf dem Initial bist. So klingt das in den Beispielen der FAA
(JO 7110.65, 3-10-12):

- „… runway six, wind zero seven zero at eight, pattern altitude six thousand, **report initial**.“
- „… **break at midfield**, report break.“
- „… **cleared to land**.“

Die Landefreigabe kommt dort **nach** dem Break. Den Funk mit Tower übst du in Modul 2.

::pattern{variant=overhead side=left atc=tower annotate}

:::layer{layer=community}
In der Praxis mit KI-Lotsen und auf Servern gibt Approach Piste, Rundenhöhe und Break-Richtung oft schon vorab, bevor er
dich zum Tower schickt, und die Landefreigabe kann schon auf den Initial-Call kommen. Lass dich davon nicht
verunsichern – entscheidend ist, was der Lotse sagt.
:::

---

::drill{id=g1-overhead-height}

---

## Ohne Tower ansagen

Auch ohne Tower darf man den Overhead fliegen. Die FAA rechnet damit, dass ihn Piloten auf Plätzen ohne Tower ankündigen
(AC 90-66C, 9.12.5.3). Die US Air Force verlangt, dass alle Ansagen dem FAA AIM folgen. **Einen festen Wortlaut** für Initial, Break und Base ohne Tower gibt es aber **nirgends**. Was hier steht, ist abgeleitet: der Aufbau
der Selbstansagen mit den Begriffen aus dem Verfahren mit Tower.

:::layer{layer=community}
So sagt man sich ohne Tower an – Praxis, kein festgeschriebener Wortlaut:

- **Zehn Meilen vorher:** „*Platz* Traffic, *Rufzeichen*, ten miles north, *Höhe*, overhead runway …, full stop,
  *Platz*“. „overhead runway …“ ist die saubere Form: Die FAA rät, „to“ und „for“ möglichst ganz zu meiden, weil man
  sie mit Zahlen wie „two“ und „four“ verwechseln kann (AC 90-66C, 10.3). „inbound for the overhead“ hört man trotzdem
  oft.
- **Auf dem Initial:** „*Platz* Traffic, *Rufzeichen*, initial runway …, *Platz*“.
- **Im Break** sagen sich Flights oft nur intern an („Lead, in the break“, „Two, in the break“).
- **Base:** „*Platz* Traffic, *Rufzeichen*, base, gear down, full stop, *Platz*“ – jedes Flugzeug einzeln. „gear down“
  ist bei der US Air Force an dieser Stelle Pflicht (AFMAN 11-2F-16, Band 3, 3.16).
- **Piste frei** wie immer: „clear of runway …“.
:::

::call{id=g1-overhead-initial}

::call{id=g1-overhead-base}

---

::drill{id=g1-overhead-call-initial}

---

## Straight-in

Statt Overhead oder Runde kommt ein Jet manchmal **gerade von hinten** auf die Piste (*straight-in*). Ohne Tower rät die
FAA bei Sichtflug davon ab: Wer so kommt, hat **keinen Vorrang** vor dem Verkehr in der Runde und sagt sich 8 bis 10
Meilen vorher an (FAA AIM 4-1-9 g.4). Die US Air Force verlangt dann „gear down“ spätestens drei Meilen vor der Piste.

---

::drill{id=g1-overhead-gear}

---

::drill{id=g1-overhead-order}

---

::scenario{id=m3-s3-ohne-atc}

---

::hangar{id=overhead-break}

---

## Merke

:::example
**Overhead:** Initial (gerade, 3–5 NM) – Break über der Piste (180°) – Gegenanflug – Base (180°, „gear down“) –
Endanflug. Mindestens 500 ft über der normalen Runde.

**Mit Tower:** „report initial“ – „break at …“ – „cleared to land“. **Ohne Tower:** dieselben Begriffe im Aufbau der
Selbstansage – Praxis, kein festgeschriebener Wortlaut.
:::
