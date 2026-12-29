---
id: g3-notruf
module: g3
order: 2
title: Mayday, Pan-Pan und der Treibstoff
summary: Der vollständige Notruf auf der Frequenz, auf der du bist, Squawk 7700 und Entwarnung – und warum „minimum fuel“ kein Notfall ist, „mayday fuel“ und „emergency fuel“ aber schon.
minutes: 12
xp: 110
goals:
  - text: "Du setzt einen vollständigen Notruf auf der Frequenz ab, auf der du schon bist."
    steps: [g3-notruf-build-mayday, g3-notruf-squawk-readback]
  - text: "Du wählst „mayday“ oder „pan pan“ passend zur Lage."
    steps: [g3-notruf-call-pan]
  - text: "Du weißt, warum „minimum fuel“ kein Notfall ist."
    steps: [g3-notruf-match-fuel]
sources:
  - title: "ICAO Annex 10, Volume II (7. Ausgabe 2016), 5.3 – Distress and urgency radiotelephony communication procedures (Aufbau, Funkstille, Aufheben, DISTRESS TRAFFIC ENDED)"
  - title: "FAA AIM 6-3-1 Distress and Urgency Communications, 6-3-2 Obtaining Emergency Assistance"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_3.html
  - title: "FAA AIM 6-1-2 Emergency Condition – Request Assistance Immediately"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_1.html
  - title: "FAA AIM 6-2-2 Transponder Emergency Operation (7700)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_2.html
  - title: "FAA AIM 5-5-15 Minimum Fuel Advisory"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_5.html
  - title: "FAA JO 7110.65 – 10-1-1 Emergency Determinations, 10-1-7 Inflight Emergencies Involving Military Fighter-Type Aircraft"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap10_section_1.html
  - title: "FAA JO 7110.65 – 10-2-1 Information Requirements"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap10_section_2.html
  - title: "FAA JO 7110.65 – 5-2-3 Emergency Code Assignment (SQUAWK MAYDAY ON 7700)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap5_section_2.html
  - title: "FAA JO 7110.65 – 2-1-8 Minimum Fuel"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_1.html
  - title: "FAA Pilot/Controller Glossary (MAYDAY, PAN-PAN, DISTRESS, URGENCY, MINIMUM FUEL, FUEL REMAINING)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/
  - title: "ICAO Doc 4444 (PANS-ATM, 16. Ausgabe), 8.5.2.1 (7700/7600/7500), 12.3.1.3 (MINIMUM FUEL), 12.4.3.9 (SQUAWK MAYDAY), 15.5.4 (MAYDAY FUEL)"
  - title: "UK CAA CAP 413 Radiotelephony Manual (Ausgabe 24), Kap. 8 – roger MAYDAY, MAYDAY FUEL, cancel MAYDAY, früh erklären"
    url: https://www.caa.co.uk/cap413
  - title: "AFMAN 11-202 Volume 3 (Change 1), 3.20.2 und Anhang 1 – minimum fuel und emergency fuel erklären"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-202v3/afman11-202v3.pdf
  - title: "AFMAN 11-2F-16 Volume 3 (4. Februar 2020), 3.33.4 – Minimum/Emergency Fuel der F-16"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "Falcon BMS Training Manual 4.38.2 (liegt BMS bei, im Installationsordner unter Docs) – IFF-Knopf auf EMER"
  - title: "DCS World: Scripts\\UI\\RadioCommandDialogPanel\\Config\\Common\\ATC.lua (Einträge des ATC-Funkmenüs, im DCS-Ordner)"
---

## Der Notruf geht dorthin, wo du schon bist

In Modul 3, Lektion 1 hast du den kurzen Notruf auf Guard gehört. Meist ist die Lage eine andere: Du sprichst schon mit
einer Stelle – Approach, Tower oder Center. Dann geht dein Mayday **auf genau diese Frequenz** (ICAO Annex 10, Bd. II,
5.3.2.1.1; FAA AIM 6-3-1). Der Lotse kennt dein Rufzeichen, sieht dich auf dem Radar und hat die Plätze in der Nähe vor
sich. Guard nimmst du, wenn dort niemand antwortet oder du mit niemandem sprichst.

## Der vollständige Notruf

Nach ICAO nennst du, so weit Zeit ist, in dieser Reihenfolge:

1. **mayday** – möglichst dreimal
2. die gerufene Stelle
3. dein Rufzeichen
4. was los ist
5. was du vorhast
6. Position, Höhe und Kurs

Die FAA setzt den **Flugzeugtyp** hinter das Rufzeichen. Bleibt Zeit, kommen Wetter, **Treibstoff in Minuten** und
Personen an Bord dazu (AIM 6-3-2). Fahr über die Teile – und über die Antwort des Lotsen:

::call{id=g3-mayday-approach}

Der Lotse bestätigt sofort und hilft – hier mit dem direkten Anflug. Den liest du zurück wie jede Anweisung.

:::tip
**Im Kampfjet** weiß auch der Lotse, dass du die Hände voll hast. Die FAA-Vorschrift für Lotsen verlangt, dir möglichst
keine Frequenz- und Codewechsel zuzumuten und den Funk knapp zu halten. In Bodennähe fragt er dich nur das Nötigste:
wer, was los ist, was du willst (JO 7110.65, 10-1-7 und 10-2-1). Erst fliegen, dann funken.
:::

---

::drill{id=g3-notruf-build-mayday}

---

## Squawk 7700

Was du mit dem Transponder machst, hängt davon ab, ob du schon mit jemandem sprichst (FAA AIM 6-2-2 und 6-3-2):

- **Du hast Kontakt und einen zugewiesenen Code:** Der Code bleibt, bis der Lotse etwas anderes sagt. Unter diesem Code
  kennt er dich.
- **Du hast keinen Kontakt:** Stell **7700** ein, dann ruf. Auf den Radarschirmen in Reichweite löst der Code einen Alarm
  aus.

Rufst du ohne passenden Code, sagt dir der Lotse, was du einstellen sollst:

::call{id=g3-squawk-mayday}

Zwei weitere Codes sind weltweit reserviert (ICAO Doc 4444, 8.5.2.1): **7600** für Funkausfall – das kommt in Modul 3,
Lektion 4 – und **7500** für eine Entführung. Mehr dazu steht auf der Seite
[Squawk, Transponder und IFF](/wissen/squawk-transponder-iff).

## Funkstille – und Entwarnung

Ein Mayday hat Vorrang vor allem anderen Funk. Wer mithört, schweigt auf der Frequenz, bis der Notfall vorbei ist oder
der Lotse jemanden sprechen lässt (Annex 10, 5.3.2.4). Stört doch einer, bringt ihn der Lotse mit „stop transmitting,
mayday“ zum Schweigen.

Ist die Gefahr vorbei, **hebst du den Notruf auf**. Die ICAO verlangt das, schreibt aber keinen Wortlaut vor (5.3.2.5).
Das britische Funkhandbuch nimmt **„cancel mayday“** (CAP 413, 8.33). Danach gibt der Lotse die Frequenz wieder frei:

::call{id=g3-cancel-mayday}

:::tip
Lieber früh erklären und später aufheben als zu lange warten – so rät es auch das britische Funkhandbuch (CAP 413, 8.8).
Ein aufgehobener Notruf kostet dich nichts.
:::

:::sim{sim=bms}
In der F-16 von BMS stellst du den Notfallcode am IFF-Bedienteil ein: Knopf auf **EMER**. Das Training Manual empfiehlt
das bei einem Notfall ausdrücklich.
:::

---

::drill{id=g3-notruf-squawk-readback}

---

## Mayday oder Pan-Pan?

Zwei Stufen, beide möglichst dreimal gesprochen (Annex 10, 5.3.1; FAA Pilot/Controller Glossary):

| | mayday | pan pan |
|---|---|---|
| Stufe | Notlage (distress) | Dringlichkeit (urgency) |
| Heißt | ernste, unmittelbare Gefahr – du brauchst sofort Hilfe | deine Sicherheit ist betroffen, Hilfe muss aber nicht sofort sein |
| Zum Beispiel | Feuer, Rauch im Cockpit, Triebwerksausfall im Einstrahler | Vogelschlag mit normalen Anzeigen, Generator aus, Position unsicher |
| Vorrang | vor allem | vor allem außer Mayday |

Die FAA zieht die Grenze bewusst tief: Du bist **mindestens** in einer Dringlichkeit, sobald du an deiner Position, am
Treibstoff oder am Wetter zweifelst. Dann ist die Zeit, um Hilfe zu bitten – nicht erst, wenn es brennt (AIM 6-1-2). Wird
es schlimmer, stufst du auf Mayday hoch. „pan“ sprichst du wie das französische Wort „panne“ (Annex 10, 5.3.3.1.1).

Der Aufbau ist derselbe wie beim Mayday:

::call{id=g3-pan-pan}

Fehlt das Signal, soll ein US-Lotse eine erkennbare Notlage trotzdem als Notfall behandeln (JO 7110.65, 10-1-1). Verlass
dich nicht darauf – die Hangar-Karte am Ende dieser Lektion zeigt, warum.

In der folgenden Serie ist mal eine Notlage dran, mal eine Dringlichkeit. Welches Signal passt, entscheidest du.

---

::drill{id=g3-notruf-call-pan series=2/4}

---

## Treibstoff: minimum fuel ist kein Notfall

**:term[minimum fuel]** sagt dem Lotsen: Der Treibstoff reicht bis zur Landung, aber du kannst keine unnötige Verzögerung
mehr hinnehmen. Das ist **kein Notfall** und bringt **keinen Vorrang** (AIM 5-5-15, JO 7110.65 2-1-8). Du sagst es beim
Erstanruf direkt hinter dem Rufzeichen. Der Lotse gibt es an jede nächste Stelle weiter. Nach ICAO sagt er dir außerdem,
ob du mit Verzögerung rechnen musst (Doc 4444, 12.3.1.3).

::call{id=g3-minimum-fuel}

Reicht es nur noch, wenn du sofort landest, ist es ein Notfall – und den musst du **erklären**. Nach ICAO heißt das
**„mayday, mayday, mayday fuel“** (Doc 4444, 15.5.4). Die FAA sagt dasselbe mit anderen Worten: Notfall erklären und
den Rest **in Minuten** nennen (AIM 5-5-15). Gemeint ist, wie lange du noch fliegen kannst, die Reserve eingerechnet
(Pilot/Controller Glossary, „fuel remaining“).

::call{id=g3-mayday-fuel}

## Emergency fuel – die Form der US Air Force

Die US Air Force hat für beide Stufen feste Begriffe: Ihre Piloten erklären „minimum fuel“ oder
**:term[emergency fuel]** (AFMAN 11-202V3, 3.20.2). „emergency fuel“ heißt: Du musst direkt zum Platz, Vorrang ist nötig
und wird erwartet. Für die F-16 nennt die Vorschrift feste Grenzen. Sie gelten, wenn absehbar ist, mit wie viel
Treibstoff du den Anflug beginnst – beim Overhead-Anflug auf Initial, sonst zu Beginn des Endanflugs nach Instrumenten
(AFMAN 11-2F-16 V3, 3.33.4):

| F-16 | minimum fuel | emergency fuel |
|---|---|---|
| Block 10 bis 32 | 800 lb oder weniger | 600 lb oder weniger |
| Block 40 und höher | 1.000 lb oder weniger | 800 lb oder weniger |

Für andere Muster gilt, was Handbuch oder Missionsbriefing nennen. Einen festen Funkwortlaut gibt die Air Force nicht
vor ⚠. Die Form hier folgt dem Verb der Vorschrift („declare“) und der FAA-Regel mit den Minuten:

::call{id=g3-emergency-fuel}

---

::drill{id=g3-notruf-match-fuel}

---

::hangar{id=avianca-52}

---

## Merke

:::example
**mayday** = Notlage, **pan pan** = Dringlichkeit, beide dreimal – auf der Frequenz, auf der du bist; Guard, wenn dort
niemand antwortet. **Aufbau:** Signal – Stelle – Rufzeichen (Typ) – was los ist – was du vorhast – Position, Höhe, Kurs.
**Transponder:** mit Kontakt den Code behalten, ohne Kontakt **7700**. Vorbei? **„cancel mayday“**. **minimum fuel** =
kein Notfall, kein Vorrang. Vorrang nur mit erklärtem Notfall: **„mayday, mayday, mayday fuel“** (ICAO) bzw.
**„emergency fuel“** (US Air Force), den Rest **in Minuten**.
:::

:::sim{sim=dcs}
Die KI-Lotsen in DCS kennen keinen Notruf: Das ATC-Funkmenü hat dafür keinen Eintrag. Mayday und Pan-Pan funkst du dort,
wo Menschen zuhören – bei Lotsen auf dem Server oder im eigenen Flight über SRS.
:::

:::layer{layer=community}
Auf Servern mit menschlichen Lotsen gilt dasselbe wie im echten Funk: Wer „mayday“ hört, schweigt, bis der Lotse die
Frequenz wieder freigibt. Und auch in der Sim gilt: Lieber einmal zu früh „pan pan“ als einmal zu spät.
:::
