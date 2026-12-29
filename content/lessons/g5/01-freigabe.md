---
id: g5-freigabe
module: g5
order: 1
title: Die IFR-Freigabe
summary: Freigabegrenze, Route, Höhe, Frequenz und Squawk – die Streckenfreigabe vor dem Rollen anfordern, mitschreiben und vollständig zurücklesen, auch für den ganzen Flight.
minutes: 12
xp: 110
goals:
  - text: "Du kennst die Teile einer IFR-Freigabe in ihrer Reihenfolge."
    steps: [g5-freigabe-order, g5-freigabe-expect-meaning]
  - text: "Du schreibst die Freigabe mit und liest sie vollständig zurück."
    steps: [m3-l3-build-clearance-readback, m3-l3-memory-clearance, g5-freigabe-call-expect]
  - text: "Du forderst die Freigabe für den ganzen Flight an."
    steps: [g5-freigabe-flight-ack, g5-freigabe-call-request]
sources:
  - title: "FAA JO 7110.65 – 4-2-1 Clearance Items (Reihenfolge der Freigabe, CLEARED TO … AIRPORT)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_2.html
  - title: "FAA JO 7110.65 – 4-3-2 Departure Clearances, 4-3-3 Abbreviated Departure Clearance (AS FILED, MAINTAIN …, EXPECT … MINUTES AFTER DEPARTURE)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_3.html
  - title: "FAA AIM 4-4-3 Clearance Items, 4-4-7 Pilot Responsibility upon Clearance Issuance (aufschreiben, Zahlen zurücklesen)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_4.html
  - title: "FAA AIM 5-2-6 Abbreviated IFR Departure Clearance (Erstanruf „IFR …“, „as filed“ ohne Reiseflughöhe, nachfragen)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_2.html
  - title: "FAA Pilot/Controller Glossary (Stereo Route; Expect (Altitude) at (Time) or (Fix))"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-s.html
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Abs. 3.30.2 – Clearance Acknowledgement"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), 3.3.1.1 – alle bestätigen die Freigabe"
  - title: "IVAO Deutschland – Military Phraseology (Community-Dokument: Last Chance, IFR-Freigabe)"
    url: https://de.ivao.aero/en/special-operations-en/military-aviation/military-phraseology/
---

## Nach Instrumenten heißt: freigegeben

Bisher bist du nach Sicht geflogen: Wolken, Gelände und anderen Verkehr hattest du selbst im Blick. Nach
**Instrumentenflugregeln** (:term[IFR]) geht es auch durch die Wolken – dafür legt die Flugsicherung deinen Weg fest und
hält dich auf Abstand zu anderen. Bevor du rollst, holst du deshalb eine **Streckenfreigabe** (clearance) ab: wohin, auf
welchem Weg, in welcher Höhe.

Die Freigabe gibt an großen Plätzen eine eigene Stelle, :term[Clearance Delivery], sonst Ground. Ihre Frequenz steht auf
der Comm Card oder im Funkblock der Platzkarte (CLNC DEL). Der Erstanruf ist kurz – wer du bist, dass du nach
Instrumenten fliegen willst und wohin. Die FAA-Beispiele kommen sogar mit „IFR“ und dem Ziel aus (AIM 5-2-6).

Die Antwort kommt immer in derselben Reihenfolge (FAA JO 7110.65, 4-2-1):

| | Teil | So klingt es |
|---|---|---|
| **C** | Freigabegrenze (clearance limit), meist der Zielplatz | cleared to … airport |
| **R** | Route: Abflugroute oder Vektoren, dann die Strecke | as filed |
| **A** | Höhe (altitude), die zunächst gilt | maintain … |
| **F** | Abflugfrequenz | departure frequency … |
| **T** | Transponder: der Squawk | squawk … |

Viele merken sich das als **CRAFT**. Das ist eine Eselsbrücke aus der Pilotenausbildung, kein Wort aus der Vorschrift –
die Reihenfolge selbst steht dort genau so. Tipp die Teile an:

::call{id=m3-ifr-clearance}

Wer die Stellen sind, steht auf der Seite [Die ATC-Stellen](/wissen/atc-stellen), was ein Squawk ist, auf der Seite
[Squawk, Transponder und IFF](/wissen/squawk-transponder-iff). Die App übt die Freigabe in der US-Form – was davon
nach ICAO anders klingt, steht unter [Wenn du BZF/AZF kennst](/wissen/wenn-du-bzf-azf-kennst).

---

::drill{id=m3-l3-build-clearance-readback}

---

::drill{id=g5-freigabe-order}

---

## Mitschreiben statt merken

Fünf Teile, mehrere Zahlen – das behält keiner nebenbei. Die FAA rät ausdrücklich, die Freigabe **aufzuschreiben**
(AIM 4-4-7). Bereite dir vor dem Anruf eine Zeile auf dem Kneeboard vor:

| C | R | A | F | T |
|---|---|---|---|---|
| Ziel | Route | Höhe | Frequenz | Code |

Während der Lotse spricht, füllst du nur noch aus. Dann liest du alles in derselben Reihenfolge zurück, dein Rufzeichen
am Ende. Ein „roger“ reicht bei einer Streckenfreigabe nie. Erst wenn der Lotse **„readback correct“** sagt, ist sie
angekommen – dann rufst du Ground zum Rollen.

Hast du einen Teil nicht verstanden, frag nach, bevor du zurückliest: „say again“ mit dem Teil, der fehlt. Die FAA
verlangt das ausdrücklich, sobald irgendetwas an der Freigabe unklar ist (AIM 5-2-6).

---

::drill{id=m3-l3-memory-clearance}

---

## „as filed“ – und was darin fehlt

„as filed“ heißt: die Route aus deinem Flugplan. Die **Reiseflughöhe** aus dem Flugplan gehört nicht dazu (AIM 5-2-6).
Deshalb nennt der Lotse immer eine Höhe, die du zunächst hältst – oft deutlich niedriger als geplant. Wann es höher geht,
hängt er als Ankündigung an (FAA JO 7110.65, 4-3-2 und 4-3-3):

::call{id=g5-clearance-expect}

„expect“ ist **keine Freigabe**. Nach dem Start steigst du nur bis zur Höhe hinter „maintain“ und wartest, bis Departure
dich höher schickt. Gebraucht wird die Ankündigung, wenn der Funk ausfällt: Dann gilt sie als Plan, nach dem du zur
genannten Zeit selbst steigst (Pilot/Controller Glossary, „Expect (Altitude) at (Time) or (Fix)“). Wie das genau geht,
kommt in Modul 5, Lektion 7.

---

::drill{id=g5-freigabe-call-expect series=2/4}

---

::drill{id=g5-freigabe-expect-meaning}

---

## Eine Freigabe für den ganzen Flight

Im Verband holt **der Lead** die Freigabe – für alle, so wie er auch sonst nach außen spricht. Für die Flugsicherung ist
eine Formation ein einziger Verkehr mit einem Squawk (Modul 2, Lektion 14). Den Erstanruf ergänzt er deshalb um die
Größe des Flights: „flight of two“ bzw. „flight of four“.

Nach dem Readback sind die Wingmen dran: Laut USAF-Vorschrift für die F-16 bestätigen **alle im Flight**, dass sie die
erste Freigabe verstanden haben (AFMAN 11-2F-16 V3, Abs. 3.30.2; ebenso das Korea-BEM für den Abflug im Verband). Wer
die Frequenz der Lotsen nicht mithört, bekommt die Anweisungen vom Lead auf der Flight-Frequenz.

:::layer{layer=community}
Wie die Wingmen bestätigen, legt die Vorschrift nicht fest – das regelt das Briefing. Üblich ist die eigene Nummer, der
Reihe nach wie beim Check-in: „Two“, „Three“, „Four“.

An deutschen Militärplätzen läuft es oft anders herum: Die Jets rollen erst zum **Last Chance** (der letzten
Kontrollstelle) am Bahnende, und dort holt der Lead die Freigabe beim Tower ab („ready to copy IFR“). So steht es in
Community-Unterlagen (IVAO Deutschland); was an deinem Platz gilt, sagt das Briefing.
:::

:::tip
**Militärische Kurzformen:** Manche Militärplätze haben mit der Flugsicherung feste Standardrouten mit Codenamen
vereinbart. Das FAA-Glossar nennt sie „Stereo Route“ (Beispiel dort: „ALPHA 2“). Im Flugplan steht dann nur der Name.
Wie eine Freigabe für eine solche Route im Funk genau klingt, ist hier nicht belegt – das Prinzip bleibt dasselbe:
Ziel, Route, Höhe, Frequenz, Code.
:::

:::sim{sim=dcs}
Die KI-Flugsicherung in DCS gibt keine IFR-Freigaben. Mit menschlichen Lotsen gibt es sie manchmal,
meist aber nur auf Servern, die Wert auf Verfahren legen.
:::

:::sim{sim=bms}
Auch die BMS-KI kennt keine Streckenfreigabe: Nach dem Anlassen rufst du direkt Ground zum Rollen.
:::

---

::drill{id=g5-freigabe-flight-ack}

---

::drill{id=g5-freigabe-call-request}

---

::hangar{id=grand-canyon-1956}

---

## Merke

:::example
**Anfordern:** Adressat, Rufzeichen (mit „flight of …“), ATIS, „IFR“ und Ziel. **Mitschreiben** in der Reihenfolge
C – R – A – F – T: Freigabegrenze, Route, Höhe, Abflugfrequenz, Squawk. **Zurücklesen:** alles, in derselben Reihenfolge,
Rufzeichen am Ende – erst nach „readback correct“ zu Ground. **„as filed“** = Route, nicht die Reiseflughöhe.
**„expect“** = Ankündigung, keine Freigabe. Im Flight bestätigen alle die erste Freigabe.
:::

Mit der Freigabe in der Tasche rollst du wie gewohnt zum Start. Was danach unter IFR anders ist, kommt in der nächsten
Lektion.
