---
id: g3-notlandung
module: g3
order: 5
title: Notlandung
summary: Triebwerk weg in Platznähe – Notlage erklären, gerade zur Piste, der Ausfall in der Platzrunde, mit einem Jet der Flameout-Anflug über High Key und Low Key und das Fangseil.
minutes: 12
xp: 110
goals:
  - text: "Du setzt früh einen kurzen Notruf ab und bittest um den kürzesten Weg zur Piste."
    steps: [g3-notlandung-build-mayday]
  - text: "Du findest ein Flugzeug in Not in der Platzrunde."
    steps: [g3-notlandung-tap-hear]
  - text: "Du meldest mit einem einmotorigen Jet die Punkte des Flameout-Anflugs."
    steps: [g3-notlandung-keys-match, g3-notlandung-base-key]
sources:
  - title: "ICAO Annex 10, Volume II (7. Ausgabe 2016), 5.3.1 und 5.3.2 – Distress and urgency radiotelephony procedures"
  - title: "ICAO Doc 4444 (PANS-ATM, 16. Ausgabe 2016), 7.1.2, 7.7.3 (Vorrang für Landungen), 12.3.3 und 12.3.4.13 (STRAIGHT-IN), 15.1"
  - title: "FAA JO 7110.65 – 10-1-1 Emergency Determinations, 10-1-7 Inflight Emergencies Involving Military Fighter-type Aircraft"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap10_section_1.html
  - title: "FAA JO 7110.65 – 10-2-1 Information Requirements"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap10_section_2.html
  - title: "FAA JO 7110.65 – 3-10-5 Landing Clearance, 3-10-13 Simulated Flameout (SFO) Approaches (mit Abbildung Flameout Pattern)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap3_section_10.html
  - title: "FAA JO 7110.65 – 3-3-6 Arresting System Operation"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap3_section_3.html
  - title: "FAA AIM 6-3-1 Distress and Urgency Communications, 6-3-2 Obtaining Emergency Assistance"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_3.html
  - title: "FAA Pilot/Controller Glossary – STRAIGHT-IN APPROACH VFR"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-s.html
  - title: "AFMAN 11-2F-16 Volume 3 (2020, Change 3), 3.16 (gear down), 7.4.1 (Cable, Cable, Cable), 7.11 (SFO)"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "UK CAA CAP 413 Radiotelephony Manual (Ausgabe 24, 2026), 8.13 (Mayday mit straight-in)"
    url: https://www.caa.co.uk/data-and-publications/publications/documents/content/cap-413/
  - title: "Falcon BMS Training Manual 4.38.2 (liegt BMS bei, im Installationsordner unter Docs), Mission 7 „Flameout Landing“, S. 143–145"
---

## Kurz, laut, früh

Das Triebwerk wird leiser, eine Warnleuchte geht an – und der Platz liegt ein paar Meilen vor dir. Jetzt gilt: **Fliegen
geht vor, der Funk ist kurz.** Die FAA hält sogar die Lotsen an, einen Kampfjet in Not mit so wenig Funk wie möglich zu
führen und Frequenz- oder Codewechsel zu vermeiden (JO 7110.65, 10-1-7).

Fällt in einem Flugzeug mit nur einem Triebwerk das Triebwerk aus, ist das eine Notlage: **mayday**. Die Grundform kennst
du aus Modul 3, Lektion 1, ausführlich aus Modul 3, Lektion 2. Hier geht es um das, was danach
kommt – die Landung:

- **Vorrang** hast du mit dem Mayday schon. Wer wegen eines Triebwerksausfalls landen muss, bekommt ihn ausdrücklich
  (ICAO Doc 4444, 7.7.3 und 15.1.2). Extra darum bitten musst du nicht.
- **Was der Lotse zuerst braucht:** wer du bist, was los ist, was du willst (JO 7110.65, 10-2-1). Alles andere fragt er
  nach, wenn er es braucht.
- **Was du willst:** die Piste auf dem kürzesten Weg – **straight-in**, also ohne Platzrunde gerade in den Endanflug (FAA
  Pilot/Controller Glossary). „request straight-in“ ist auch die ICAO-Form (Doc 4444, 12.3.3). Eine feste Formel wie
  „request immediate landing“ steht in keiner dieser Vorschriften.

::call{id=g3-mayday-straight-in}

Der Tower bestätigt mit „roger mayday“ und genehmigt den Anflug. Die Landefreigabe liest du zurück wie immer. Rettung und
Feuerwehr alarmiert er von sich aus (Doc 4444, 7.1.2.1) – bestellen musst du sie nicht.

---

::drill{id=g3-notlandung-build-mayday}

---

## Ausfall in der Platzrunde

In der Platzrunde bist du schon nah an der Piste, und der Notruf wird noch kürzer. Wo du bist, sagst du mit den Namen der
Runde aus Modul 1, Lektion 6 – Gegenanflug, Queranflug, Endanflug. Die kennen alle auf der Frequenz, und alle wissen
sofort, wo sie dich suchen müssen. Fahr über das Schema: So sieht die Runde mit Tower aus.

::pattern{variant=rect atc=tower pos=downwind annotate}

::call{id=g3-mayday-downwind}

Ob du die Piste noch erreichst, hängt von Höhe, Wind und Flugzeug ab – das entscheidest du im Cockpit, nicht im Funk.

**Für alle anderen in der Runde** heißt ein Mayday: nicht mehr senden, Ausschau halten, den Anweisungen des Towers folgen.
Der Notfunk hat absoluten Vorrang (ICAO Annex 10, 5.3.2.4; FAA AIM 6-3-1). Der Tower schickt die anderen aus dem Weg –
verlängern, durchstarten, warten. Wer gerade nur „downwind“ melden wollte, lässt es.

:::layer{layer=community}
**Ohne Tower** schickt niemand die anderen aus dem Weg. In der Praxis geht der Notruf dann auf der Platzfrequenz an alle,
mit Mayday vorweg und deiner Stelle in der Runde. Dass ein Notruf an alle gehen darf, wenn keine Stelle antwortet, steht in
der AIM (6-3-1); einen festen Wortlaut für die Platzfrequenz gibt es nicht.
:::

---

::drill{id=g3-notlandung-tap-hear series}

---

## Mit einem Jet: der Flameout-Anflug

*Dieser Teil gilt für Jets mit nur einem Triebwerk, etwa die F-16.*

Ohne Triebwerk gleitet ein Jet steil und schnell. Damit er die Piste trotzdem trifft, fliegt er keine Platzrunde, sondern
eine feste Spirale über dem Platz – den **Flameout-Anflug**. Geübt wird er als **SFO** (Simulated Flameout): Das Triebwerk
läuft im Leerlauf, und am Ende steht ein Low Approach statt einer Landung (AFMAN 11-2F-16 V3, 7.11). Drei Punkte gliedern
die Spirale, die **Keys**:

| Punkt | Wo | Höhe (F-16) |
|---|---|---|
| **High Key** | über der Piste, etwa ein Drittel hinter ihrem Anfang | 7.000–10.000 ft |
| **Low Key** | im Gegenanflug, querab der Stelle, an der du aufsetzen würdest | 3.000–5.000 ft |
| **Base Key** | in der Mitte der Kurve in den Endanflug | nicht unter 2.000 ft über Grund |

Die Höhen stammen aus dem Trainingshandbuch von Falcon BMS, nicht aus einer Vorschrift, und steigen mit dem Gewicht ⚠.

**Im Funk** (FAA JO 7110.65, 3-10-13; AFMAN 11-2F-16 V3, 7.11.2.4): Der Tower will vorher deine High-Key-Höhe wissen und
lässt dich den Einstiegspunkt melden („report high key“), danach Low Key. An Low Key kommt die Freigabe. Deine
Pflichtmeldungen sind kurz: „High Key“, „Low Key“ und „Base Key, gear down“ mit deiner Absicht – das Fahrwerk meldest du
beim SFO genau dort (3.16). Wie man den SFO anfragt, regelt jeder Platz selbst; „request SFO“ mit der High-Key-Höhe ist
Praxis.

::call{id=g3-sfo}

Kommst du gerade von hinten, ist es ein **straight-in SFO**: Der Tower lässt sich eine Entfernung im Endanflug melden
(„report five mile simulated flameout final“) und gibt die Freigabe normalerweise nicht näher als 3 NM.

**Im Ernstfall** fliegst du dieselbe Spirale, mit „mayday“ vorweg, und landest. Die FAA rechnet damit, dass ein
einmotoriger Kampfjet bei Triebwerksausfall einen Flameout-Anflug fliegt und ihn an die Lage anpasst (JO 7110.65, 10-1-7).

:::aircraft{aircraft=f16}
**F-16:** Laut BMS-Trainingshandbuch gleitet die F-16 mit rund **200 kt** (mit Fahrwerk etwa 190 kt) und kommt aus 5.000 ft
etwa 7 NM weit. Hydraulik und Notstrom liefert dann die EPU, ihr Hydrazin reicht für etwa **10 Minuten**. Geübt wird der
SFO nur bei Tag und guter Sicht, nur mit Rettungsdienst und besetztem Tower (AFMAN 11-2F-16 V3, 7.11.1).
:::

:::sim{sim=bms}
Das BMS-Trainingshandbuch hat dafür eine eigene Trainingsmission: **Mission 7 „Flameout Landing“** – ein echter
Triebwerksausfall aus 21.000 ft südlich von Osan, mit allen Key-Höhen zum Mitfliegen.
:::

---

::drill{id=g3-notlandung-keys-match}

---

::drill{id=g3-notlandung-base-key}

---

## Mit Haken: das Fangseil

Viele Kampfjets haben einen Fanghaken, und auf Militärplätzen liegen Seile quer über der Piste (:term[Fangseil]). Wer mit
kaputten Bremsen oder ohne Hydraulik landet, plant das Seil ein. Dafür musst du sagen, welches Seil du meinst (FAA JO
7110.65, 3-3-6):

- „**cable**“ oder „**barrier**“ allein heißt für den Tower: das Seil bzw. Netz am **Bahnende**.
- Das Seil am **Pistenanfang** verlangst du ausdrücklich: „request approach-end cable“.
- Der Tower meldet, was seine Anzeige zeigt – „cable indicates up“ –, und gibt dann die Freigabe.

::call{id=g3-approach-end-cable}

Muss es sofort gehen, ist **„cable, cable, cable“** bzw. **„barrier, barrier, barrier“** der Notruf für das Seil oder Netz
(JO 7110.65, 3-3-6). Dieselben Wörter ruft man in der F-16, wenn man nach einem Startabbruch ins Seil am Bahnende rollt –
das kennst du aus Modul 2, Lektion 12.

---

::hangar{id=fangseil}

---

## Merke

:::example
**Notlandung:** Fliegen geht vor, der Funk ist kurz. „mayday, mayday, mayday, *Stelle*, *Rufzeichen*, *was los ist*,
request straight-in runway …, *Position*, *Höhe*“ – den Vorrang hast du damit schon. **In der Runde** nennst du deine Stelle
mit ihrem Namen („left downwind runway …“); alle anderen schweigen und weichen aus. **Jet:** High Key über der Piste – Low
Key im Gegenanflug querab – Base Key mit „gear down“ und Absicht. **Fangseil:** „cable“ allein heißt Bahnende, sonst
„request approach-end cable“; sofort: „cable, cable, cable“.
:::
