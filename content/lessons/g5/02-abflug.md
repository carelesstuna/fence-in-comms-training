---
id: g5-abflug
module: g5
order: 2
title: Abflug und Steigflug nach Instrumenten
summary: Departure unter IFR – Kurse und Höhen zurücklesen, zügig steigen, Übergangshöhe in den USA und nach ICAO, resume own navigation und Radar Trail im Verband.
minutes: 11
xp: 100
goals:
  - text: "Du liest Kurse und Höhen von Departure zurück."
    steps: [g5-abflug-build-vector, g5-abflug-call-vector, g5-abflug-call-own-nav, g5-abflug-match-vectors]
  - text: "Du kennst die Übergangshöhe in den USA und nach ICAO."
    steps: [g5-abflug-lowest-fl, g5-abflug-match-icao]
  - text: "Du meldest im Radar Trail „tied“, sobald du den Lead auf dem Radar hast."
    steps: [g5-abflug-trail-tied]
sources:
  - title: "FAA AIM 5-2-8 Departure Control (Kurs vor dem Start, Vektoren aus dem Platzbereich)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_2.html
  - title: "FAA AIM 4-4-7 (Readback in der Reihenfolge der Anweisung), 4-4-10 Adherence to Clearance (sofort beginnen, 500 ft/min)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_4.html
  - title: "FAA AIM 5-3-1 ARTCC Communications (LEAVING … CLIMBING TO …), 5-3-3 Additional Reports"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_3.html
  - title: "FAA JO 7110.65 – 5-6-2 Methods (TURN LEFT/RIGHT HEADING, FLY HEADING, VECTOR TO …, RESUME OWN NAVIGATION)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap5_section_6.html
  - title: "14 CFR 91.121 Altimeter settings (18.000 ft, niedrigstes nutzbares Flight Level)"
    url: https://www.ecfr.gov/current/title-14/part-91/section-91.121
  - title: "Falcon BMS Comms & Nav Book 4.38.2, S. 80 (Abschn. 3.1.9) – Übergangshöhe und -fläche in Korea"
  - title: "FAA Pilot/Controller Glossary (Resume Own Navigation, Maintain)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-r.html
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Abs. 4.2–4.3 – Trail Procedures"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), 3.3.1 – Trail Departures"
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), S. 66 (TIED)"
---

## Departure übernimmt – jetzt nach Freigabe

Den Wechsel vom Tower zu Departure kennst du aus Modul 2, Lektion 14: Frequenz zurücklesen, umschalten, Erstanruf mit
der Höhe, die du verlässt, und der Höhe, auf die du steigst. Unter IFR ist die zweite Höhe nicht frei gewählt – es ist
die Höhe aus deiner Freigabe („maintain …“). Manchmal bekommst du schon mit der Startfreigabe einen ersten Kurs
(AIM 5-2-8).

Departure führt dich dann mit **Kursen** (Vektoren) aus dem Platzbereich und gibt die Höhe frei, die in der Freigabe
angekündigt war:

::call{id=g5-dep-vector}

Zwei Regeln für diesen Moment:

- **Zurücklesen in derselben Reihenfolge** – erst der Kurs, dann die Höhe (AIM 4-4-7).
- **Sofort ausführen.** Eindrehen und Steigen beginnst du, sobald du die Anweisung hast, zügig bis 1.000 Fuß vor der
  neuen Höhe, dann mit 500 bis 1.500 Fuß pro Minute. Schaffst du keine 500 Fuß pro Minute oder musst du zwischendurch
  abfangen, sagst du es dem Lotsen (AIM 4-4-10).

---

::drill{id=g5-abflug-build-vector}

---

::drill{id=g5-abflug-call-vector series=2/4}

---

## Durch die Übergangshöhe

Beim Steigen kommst du durch die **Übergangshöhe**. Darunter fliegst du mit dem Luftdruck der Gegend und sprichst Höhen in
Fuß, darüber stellen alle den Standarddruck ein (29,92 inHg bzw. 1013 hPa) und sprechen **Flight Levels** – mehr dazu auf
der Seite [Höhen und Höhenmesser](/wissen/hoehen-und-hoehenmesser).

- **USA:** überall **18.000 ft** (14 CFR 91.121). Liegt der Luftdruck unter dem Standard, rutscht das niedrigste
  nutzbare Flight Level nach oben – bei 29,91 bis 29,42 inHg ist es FL 185, nicht FL 180. Sonst kämen sich Flugzeuge mit
  Standarddruck und Flugzeuge mit dem Druck der Gegend zu nahe.
- **Nach ICAO** legt jedes Land bzw. jeder Platz die Übergangshöhe selbst fest und veröffentlicht sie, meist auf den
  Karten des Platzes. Darüber beginnt die erste nutzbare Fläche, der Transition Level.
- **Korea (Falcon BMS):** Übergangshöhe **14.000 ft**, Übergangsfläche **FL 140** – so steht es auch auf den
  KTO-Anflugkarten. Wer in Korea auf 15.000 ft steigt, meldet also schon „flight level one five zero“.

Auch die Sprache unterscheidet sich: „climb and maintain“ und „leaving“ in der US-Form, „climb to“ und „passing“ nach ICAO.
Die App spricht standardmäßig überall die US-Form, mit der Einstellung „Kartenabhängig“ in den
[Einstellungen](/einstellungen/flugprofil) in Georgien und am Golf die ICAO-Form. Du liest zurück, wie der Lotse spricht.

---

::drill{id=g5-abflug-lowest-fl}

---

::drill{id=g5-abflug-match-icao}

---

## Kurse und eigene Navigation

Solange dich Departure mit Kursen führt, fliegst du genau diese – auch wenn deine Route woanders liegt. Die Anweisungen
sind kurz (FAA JO 7110.65, 5-6-2):

| Lotse | Bedeutung |
|---|---|
| turn left heading … | links herum auf den Kurs drehen |
| fly heading … | diesen Kurs fliegen, Drehrichtung nach Wahl |
| vector to … | die Kurse führen dich zu einem Punkt, etwa zum Endanflug |
| resume own navigation | Ende der Vektoren – du navigierst wieder selbst |

Zum Schluss sagt dir der Lotse, wo du bist, und gibt die Navigation an dich zurück. Höhe und Frequenz bleiben, wie sie
sind:

::call{id=g5-dep-own-nav}

---

::drill{id=g5-abflug-call-own-nav}

---

::drill{id=g5-abflug-match-vectors}

---

## Im Verband durch die Wolken: Radar Trail

Im engen Verband durch dichte Wolken zu steigen, ist anstrengend – der Wingman klebt am Lead und kann leicht die
Orientierung verlieren. Für längere Strecken in Wolken fliegen Jets deshalb lieber **hintereinander** mit Abstand, im
**Radar Trail** (Korea-BEM 3.3.1). Die USAF-Vorschrift für die F-16 regelt das so (AFMAN 11-2F-16 V3, Abs. 4.3):

- Start mit mindestens **20 Sekunden** Abstand, danach etwa 2 bis 3 NM hintereinander.
- Der Lead bittet die Flugsicherung um eine **nicht-standardmäßige Formation**. Was der Lotse dem Lead sagt, gilt für
  den ganzen Flight.
- Wer den Vordermann sicher auf dem Radar hat, meldet **„tied“**. Bis dahin melden sich die Vorderen bei jedem
  Kurswechsel und bei jeweils 5.000 Fuß mit Höhe und Kurs, und alle halten 1.000 Fuß Höhenunterschied.
- Wird es zu viel, gilt: **Instrumente zuerst**. Radar vergessen, sauber fliegen, dann den Lead informieren – der Lead
  sagt es der Flugsicherung.

Den genauen Wortlaut der Meldungen legen die Quellen nicht fest; so klingt es in der Praxis:

::call{id=g5-radar-trail}

---

::drill{id=g5-abflug-trail-tied}

---

::hangar{id=radar-trail}

---

## Merke

:::example
**Erstanruf** bei Departure: „leaving …, climbing to …“ mit der Höhe aus der Freigabe. **Kurs und Höhe** zurücklesen, in
der Reihenfolge der Anweisung, und sofort ausführen – unter 500 Fuß pro Minute dem Lotsen sagen. **Übergangshöhe:** USA
18.000 ft (bei niedrigem Druck FL 185 als unterstes Flight Level), nach ICAO je Land und Platz – Korea in BMS 14.000 ft
bzw. FL 140. **resume own navigation**
= Ende der Vektoren. Im **Radar Trail** meldet jeder „tied“, sobald er den Vordermann auf dem Radar hat.
:::

:::sim{sim=dcs}
Die KI-Lotsen in DCS geben nach dem Start keine Kurse und keine Steigfreigaben. Mit menschlichen Lotsen (etwa LotATC über
SRS) läuft es wie hier – welche Stelle zuständig ist, steht im Missionsbriefing.
:::

:::sim{sim=bms}
In BMS ruft der Lead Departure, wenn der ganze Flight in der Luft ist. Departure antwortet mit einem Kurs und „resume own
navigation“ – genau die Wörter aus dieser Lektion.
:::

Oben angekommen, verlässt du den Bereich von Departure. Wer dich auf der Strecke betreut, kommt in der nächsten Lektion.
