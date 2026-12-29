---
id: z-traeger-marshal
module: z-traeger
order: 2
title: Side Number, Mother und der Marshal-Check-in
summary: Zurück zum Schiff – die Anmeldung bei Marshal mit Position vom Schiff und niedrigstem Treibstoff, die kurze Quittung im Case I und der Readback der Case-III-Zuweisung mit Radial, DME, angels und Anflugzeit.
minutes: 13
xp: 110
goals:
  - text: "Du meldest dich bei Marshal mit Position vom Schiff und niedrigstem Treibstoff an."
    steps: [z-traeger-marshal-build-checkin, z-traeger-marshal-position, z-traeger-marshal-lowstate, z-traeger-marshal-call-checkin]
  - text: "Du quittierst die Antwort von Marshal im Case I kurz."
    steps: [z-traeger-marshal-call-ack]
  - text: "Du schreibst die Case-III-Zuweisung mit und liest sie zurück."
    steps: [z-traeger-marshal-decoder, z-traeger-marshal-call-readback, z-traeger-marshal-dme, z-traeger-marshal-radial]
sources:
  - title: "CNATRA P-1211 Carrier Qualification (T-45, 7-01) – Marshal Procedures (Case I und II)"
    url: http://navyflightmanuals.tpub.com/P-1211/Marshal-Procedures-Case-1-43.htm
  - title: "NAVEDTRA 14342A Air Traffic Controller, Kap. 11 – Aircraft Recovery Information (Check-in und Case-III-Zuweisung)"
    url: https://navyaviation.tpub.com/14342A/Aircraft-Recovery-Information-388.html
  - title: "NAVEDTRA 14342A, Tab. 11-11 – Standard CV-1 Marshal Pattern (Radial, DME = angels + 15)"
    url: https://navyaviation.tpub.com/14342A/Table-11-11-Standard-Cv-1-Marshal-Pattern-389.html
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – MOTHER, HOLDING HANDS"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "DCS Supercarrier Operations Guide – Recovery Operations, Marshal (Case I und Case II/III), S. 62–77 (liegt DCS bei)"
  - title: "Heatblur F-14 Manual – ICS und Funkgeräte (beide Sitze senden auf beiden Geräten)"
    url: https://f14.manuals.heatblur.se/f14ab.html
  - title: "Falcon BMS 4.38 Naval Ops, Kap. 4.4 (Inbound Mother, Case I und III)"
---

## Zurück zu Mother

Wer zum Träger zurückkommt, meldet sich zuerst bei **:term[Marshal]**. Zuständig ist das CATCC für 50 NM um das Schiff –
spätestens dort rufst du an (NAVEDTRA 14342A; DCS Supercarrier Guide). Der **Lead** meldet den ganzen Flight an, die
Wingmen hören zu. Rund ums Schiff gilt die :term[Side Number]: Die Beispiele der Navy-Lotsen sprechen Flugzeuge mit ihrer
Nummer an, und DCS macht es durchgehend so. Manche Verbände melden den Flight mit dem taktischen Rufzeichen an – das regelt
dann das Briefing.

Was in die Anmeldung gehört, nennt die Navy-Ausbildung in dieser Reihenfolge (CNATRA P-1211):

1. **Rufzeichen** – deine Side Number
2. **Anzahl** im Flight
3. **Position** – vom Schiff aus: „mother's 220 for 35“
4. **Höhe** – als angels
5. **low state** – der **niedrigste** Treibstoff im Flight
6. **lineup** – wer dabei ist; DCS sagt dazu „holding hands with …“ (:term[HOLDING HANDS], ATP 1-02.1)

::call{id=z-traeger-marshal-checkin}

:::warn
**Vom Schiff aus, nicht zum Schiff.** Die Position ist das Radial des TACAN an Bord. Zeigt dein Instrument die Peilung zum
Schiff, meldest du deren Gegenkurs – wer „zum Schiff 040“ als „mother's 040“ meldet, steht für Marshal auf der falschen
Seite.
:::

---

::drill{id=z-traeger-marshal-build-checkin}

---

::drill{id=z-traeger-marshal-position series}

---

## Was Marshal im Case I sagt

Im Case I bekommst du den :term[Case], den erwarteten :term[BRC] – den Kurs des Schiffs beim Landen –, den Höhenmesser und
die Bitte, dich zu melden, sobald du das Schiff siehst („see me at ten“). In der Navy-Ausbildung kommen die Höhe im Stack,
Bingo-Daten und die erwartete Zeit dazu (CNATRA P-1211); DCS lässt sie weg, dort hat jeder Flight die Höhe aus dem
Briefing.

Die Antwort darauf ist kurz: **nur die Side Number**. So quittiert das DCS-Funkmenü (Supercarrier Guide S. 64). Hat Marshal
dir eine Höhe zugewiesen, liest du sie mit zurück – eine Höhe gehört immer in den Readback (Modul 2, Lektion 8).

Was dann im Case I passiert – „see you at ten“, Stack, Charlie –, kommt in der nächsten Lektion.

---

::drill{id=z-traeger-marshal-lowstate}

---

::drill{id=z-traeger-marshal-call-checkin}

---

::drill{id=z-traeger-marshal-call-ack}

---

## Die Zuweisung im Case III

Nachts oder bei schlechtem Wetter (:term[Case III]) fliegt jedes Flugzeug einzeln, und Marshal gibt dir einen festen Platz
in einem **Stack hinter dem Schiff** (NAVEDTRA 14342A; DCS Supercarrier Guide S. 76):

- **Radial:** normalerweise der Gegenkurs zum :term[Final Bearing], dem Kurs der schrägen Landebahn.
- **Entfernung (DME):** Höhe in Tausend Fuß **plus 15** – angels 6 liegt auf 21 DME, angels 7 auf 22 DME.
- **Höhe:** ab angels 6, jede Etage 1.000 ft höher, ein Flugzeug pro Etage.
- **:term[EAT]:** die Minute, zu der du die Schleife verlässt – zwischen zwei Flugzeugen mindestens eine Minute.
- **Approach-Kanal** („approach button“): wo dich später Approach führt.

Dazu sagt Marshal den Case, die Anflugart, das erwartete Final Bearing und den Höhenmesser. Zurückgelesen werden die
Teile, nach denen du fliegst: **Radial, DME, angels, Anflugzeit** und der Kanal. Final Bearing und Höhenmesser darfst du
dazusagen, verlangt sind sie nicht (DCS Supercarrier Guide S. 76). Wie jeder Readback endet er erst mit Marshals
„readback correct“:

::call{id=z-traeger-marshal-case3}

:::tip
**Die Plus-15-Regel** prüft deinen Readback gleich mit: Passt die DME nicht zur Höhe, hast du dich verhört.
:::

---

::drill{id=z-traeger-marshal-decoder}

---

::drill{id=z-traeger-marshal-call-readback}

---

::drill{id=z-traeger-marshal-dme series}

---

::drill{id=z-traeger-marshal-radial series}

---

## Einer oder zwei im Cockpit

:::aircraft{aircraft=fa18}
**F/A-18C – du allein:** Du funkst, fliegst und schreibst mit. Schreib die Zuweisung sofort auf das Kneeboard – Radial, DME,
angels, Anflugzeit, Kanal – und lies sie dann zurück. Den Approach-Kanal legst du dir schon auf ein Funkgerät, solange du
in der Schleife Zeit hast.
:::

:::aircraft{aircraft=f14}
**F-14 – ihr seid zu zweit:** Pilot und RIO können beide auf beiden Funkgeräten senden; der Pilot hat UHF 1 (ARC-159) vor
sich, der RIO V/UHF 2 (ARC-182) (Heatblur F-14 Manual). Wer mit Marshal spricht, legt eure Absprache fest – oft übernimmt
der RIO den Funk mit dem Schiff, schreibt mit und liest zurück, während der Pilot fliegt (Praxis). Dann gibt er die Zahlen
über das Intercom nach vorn:

::call{id=z-traeger-f14-marshal-ics}

Mehr zur Arbeitsteilung in Modul Z1, Lektion 1 („Wer spricht wo?“).
:::

---

::drill{id=z-traeger-marshal-f14-ics}

---

::drill{id=z-traeger-marshal-dcs-inbound}

---

::drill{id=z-traeger-marshal-bms-inbound}

---

::hangar{id=mother-und-father}

---

## Merke

:::example
**Anmeldung bei Marshal** (innerhalb 50 NM, der Lead für den Flight): Side Number – Anzahl – Position **vom Schiff**
(„mother's 220 for 35“) – angels – **niedrigster** Treibstoff („low state“) – wer dabei ist. **Case I:** Marshal nennt
Case, BRC, Höhenmesser und „see me at ten“; du quittierst mit der Side Number. **Case III:** Zuweisung mit Radial (Gegenkurs
zum Final Bearing), DME (**angels + 15**), angels, Anflugzeit und Approach-Kanal – Radial, DME, angels und Anflugzeit liest du
zurück, bis „readback correct“ kommt.
:::

:::sim{sim=dcs}
Im DCS-Funkmenü der Trägerflugsicherung wählst du **Inbound**, sobald du 50 NM oder näher bist. Deine Anmeldung, die
Quittung und der Readback laufen danach von selbst; DCS sagt „marking mom's …“ und hängt die Wingmen mit „holding hands
with …“ an (Supercarrier Guide S. 64 und 76). Über SRS mit einem menschlichen Marshal sprichst du dasselbe selbst.

In der F-14 mit **Jester** als KI-RIO wählst du die Meldungen selbst – Jester spricht nur über das Intercom mit dir und
bedient die Geräte hinten (Heatblur F-14 Manual, Jester). Fliegt ein Mensch hinten, gilt eure Absprache.
:::

:::sim{sim=bms}
In Falcon BMS rufst du bei etwa 30 NM über die ATC-Seite **Carrier & LSO** „Inbound Mother“ auf der Anflugfrequenz. Mother
nennt Case, Wetter, Höhe und BRC. Im Case III wartest du auch dort hinter dem Schiff nach der Plus-15-Regel, aber ohne
Anflugzeit – jedes Flugzeug bekommt sein „Charlie“ einzeln (Naval Ops, Kap. 4.4).
:::
