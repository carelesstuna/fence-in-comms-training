---
id: m1-l3
module: g1
order: 3
title: Die Platzfrequenz und Zahlen im Funk
summary: Wo die Platzfrequenz steht und wie du sie sprichst – Ziffer für Ziffer, mit Höhen in Fuß für die Platzrunde.
minutes: 11
xp: 80
goals:
  - text: "Du findest die Platzfrequenz in Karte und Briefing."
    steps: [m1-l3-chart-ctaf, m1-l3-where, m1-l3-where-dcs]
  - text: "Du sprichst Frequenzen Ziffer für Ziffer mit „point“."
    steps: [m1-l3-input-frequency, m1-l3-input-vhf, m1-l3-spoken-to-number]
  - text: "Du meldest Höhen in Fuß im Funkformat."
    steps: [m1-l3-input-altitude]
sources:
  - title: "FAA AIM 4-1-9 b – Common Traffic Advisory Frequency (CTAF), auch die Tower-Frequenz eines geschlossenen Towers"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "ICAO Annex 10, Volume II, Kapitel 5 – Übermittlung von Zahlen"
  - title: "FAA Order JO 7110.65 – 2-4-17 Numbers Usage"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_4.html
  - title: "DCS World – Flugplatzfenster der F10-Karte (ATC-Frequenzen je Band); Falcon BMS 4.38 Comms & Nav Book (Comm Plan, Common-Presets)"
---

## Welche Frequenz?

Bevor du dich ansagst, brauchst du die **Platzfrequenz**: die Frequenz, auf der heute alle am Platz sprechen. Im
echten Leben heißt sie an Plätzen ohne Tower **CTAF** (Common Traffic Advisory Frequency). Ist ein Tower nur zeitweise
besetzt, ist die CTAF oft einfach die Tower-Frequenz (FAA AIM 4-1-9).

Wo steht sie? Der Reihe nach:

1. **Missionsbriefing bzw. Comm Card** im Kneeboard – was die Mission vorgibt, gilt.
2. **Platzkarte** – in der Frequenzleiste steht die Tower-Frequenz (TWR).
3. **In der Sim selbst** – siehe die Kästen unten.

Hier die Platzkarte eines gewürfelten Platzes. Fahr über die Bereiche oder tippe sie an:

::chart{kind=airport annotate}

:::sim{sim=dcs}
**DCS:** Klick auf der **F10-Karte** den Platz an. Das **Flugplatzfenster** zeigt die ATC-Frequenzen, je Band eine
(UHF, VHF, oft auch Kurzwelle und tiefes VHF). Nicht jeder Platz hat UHF. Manche Missionen sagen ausdrücklich, dass
ihre Comm Card gilt und nicht das Flugplatzfenster – dann nimm die.
:::

:::sim{sim=bms}
**BMS:** Die Frequenzen stehen im **Comm Plan** des Briefings bzw. auf der **Line-up-Card** im Kneeboard. Am
Startplatz liegt der Tower auf UHF-Preset 3. Für Spieler, die ohne KI-Lotsen auf einer gemeinsamen Frequenz sprechen
wollen, gibt es feste Common-Presets: VHF 14 und UHF 14 (laut Comms & Nav Book).
:::

:::sim{sim=il2}
**IL-2** hat keine Funkfrequenzen zum Einstellen. Den Heimatplatz rufst du über das Befehlsmenü, das nur Menübefehle
versteht. Auf Servern mit SRS sagst du dich zusätzlich auf dem Kanal an, den der Server für den Platzverkehr vorsieht –
das steht in den Server-Regeln oder im Briefing.
:::

:::sim{sim=srs}
SRS zeigt nur, was an deinem Funkgerät eingestellt ist. Welche Frequenz richtig ist, sagt dir SRS nicht – die kommt aus
Briefing, Comm Card oder Platzkarte.
:::

---

::drill{id=m1-l3-chart-ctaf}

---

::hangar{id=sim-vs-wirklichkeit}

---

## Jede Ziffer einzeln

Frequenzen sprichst und liest du **Ziffer für Ziffer**. Aus 251,0 wird „two five one point zero“, nicht „two fifty-one“.
Das gilt für fast alle Zahlen im Funk.

Das klingt umständlich, ist aber robust: Wenn im Rauschen eine Silbe verloren geht, fehlt eine Ziffer – und das fällt
auf. Bei „fifty“ gegen „fifteen“ fällt es nicht auf.

Für das Komma in einer Frequenz gibt es zwei Wörter:

- **„point“**: US-Militär und FAA (Federal Aviation Administration, die US-Flugsicherung)
- **„decimal“**: ICAO und die meisten europäischen Stellen

260,0 ist also „two six zero point zero“ oder „two six zero decimal zero“.

**Punkt oder Komma?** Im Englischen trennt ein Punkt die Nachkommastellen und ein Komma die Tausender. Auf Comm Cards,
Platzkarten und Kneeboards steht deshalb „260.0“ und „15,000 ft“ – sie sind englisch wie der Funk. In den deutschen
Texten der App steht dieselbe Zahl deutsch: 260,0 MHz und 15.000 ft.

| Ziffer | US-Militär | streng ICAO/NATO |
|---|---|---|
| 0 | zero | zero |
| 1 | one | wun |
| 2 | two | too |
| 3 | three | **tree** |
| 4 | four | fower |
| 5 | five | **fife** |
| 6 | six | six |
| 7 | seven | seven |
| 8 | eight | ait |
| 9 | **niner** | **niner** |

„niner“ hörst du überall, es unterscheidet sich klar von „five“. „tree“ und „fife“ gehören zur strengen
:term[ICAO]/NATO-Aussprache und werden im US-Militär oft weggelassen. Beides ist richtig. „wun“, „too“ und „ait“
sind nur Lesehilfen für die Aussprache. Hörbar anders klingen vor allem tree, fower, fife und niner.

**Hinweis zur App:** Alle Beispiele und Texte sprechen die US-Form: three, five, niner. In deinen
Antworten ist die strenge ICAO-Form (tree, fife) genauso erlaubt. Wessen Regeln dahinterstehen, erklärt die Seite
[Wessen Regeln?](/wissen/regelwerke-icao-faa-atp). Eine Übersicht aller Zahlenarten steht auf der Seite
[Zahlen im Funk](/wissen/zahlen-im-funk). Wer die ICAO-Form aus BZF oder AZF kennt, findet die Unterschiede zur US-Form
gesammelt unter [Wenn du BZF/AZF kennst](/wissen/wenn-du-bzf-azf-kennst).

:::warn
„oh“ statt „zero“ ist Alltags-Englisch. Im Funk heißt die Null immer „zero“.
:::

---

::drill{id=m1-l3-input-frequency series}

---

::drill{id=m1-l3-where}

---

## UHF oder VHF

Militärische Flugzeuge funken meist auf :term[UHF] (225 bis 400 MHz), die zivile Luftfahrt und viele Warbirds auf
:term[VHF] (118 bis 137 MHz). Welches Gerät du für die Platzfrequenz nimmst, hängt also davon ab, was im Briefing
steht und was dein Flugzeug hat. Mehr dazu auf der Seite
[Frequenzbänder, Modulation und Reichweite](/wissen/frequenzbaender-und-reichweite).

---

::drill{id=m1-l3-input-vhf}

---

::drill{id=m1-l3-spoken-to-number}

---

::drill{id=m1-l3-where-dcs}

---

## Höhen in Fuß

In der Platzrunde nennst du Höhen **in Fuß**: die Tausender Ziffer für Ziffer, dann das Wort „thousand“; Hunderter
folgen als „hundred“. So spricht auch die Flugsicherung (:term[ATC], Seite [Die ATC-Stellen](/wissen/atc-stellen)).

- 1.500 ft → „one thousand five hundred“
- 2.500 ft → „two thousand five hundred“
- 15.000 ft → „one five thousand“

Gemeint ist die Höhe, die dein **Höhenmesser** zeigt: die Höhe über dem Meer. Wie hoch die Platzrunde liegt, kommt in
Modul 1, Lektion 6, und wie du den Höhenmesser auf den QNH stellst (den auf Meereshöhe umgerechneten Luftdruck), in
Modul 1, Lektion 8.

:::tip
Auf der Platzfrequenz sprichst du Höhen immer so, in Fuß. Andere Höhenwörter wie „angels“ kommen erst im Einsatz
(Seite [ATC oder AWACS?](/wissen/atc-oder-awacs)).
:::

---

::drill{id=m1-l3-input-altitude series}

---

## Merke

:::example
**Platzfrequenz:** zuerst Missionsbriefing bzw. Comm Card, dann Platzkarte oder die Sim (DCS: F10-Karte, BMS: Comm
Plan). **Ziffer für Ziffer**, Frequenzen mit „point“ oder „decimal“. **Höhen in Fuß:** „two thousand five hundred“.
:::
