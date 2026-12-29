---
id: g3-funkausfall
module: g3
order: 4
title: Funkausfall unter VFR
summary: Still auf der Frequenz – erst den eigenen Fehler suchen, dann 7600, blind senden, wenn nur der Empfänger schweigt, und mit Ident antworten, wenn nur der Sender schweigt.
minutes: 8
xp: 60
goals:
  - text: "Du suchst bei Stille erst den eigenen Fehler und stellst dann 7600 ein."
    steps: [g3-funkausfall-check-first, g3-funkausfall-code]
  - text: "Du erkennst, ob Sender oder Empfänger schweigt, und funkst „transmitting blind“."
    steps: [g3-funkausfall-call-blind, g3-funkausfall-which-half]
sources:
  - title: "FAA AIM 4-2-2 – Radio Technique (Lautstärke und Frequenz prüfen, hängende Sprechtaste, Reichweite)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_2.html
  - title: "FAA AIM 4-2-13 – Communications with Tower when Aircraft Transmitter or Receiver or Both are Inoperative"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_2.html
  - title: "FAA AIM 6-4-1 bis 6-4-3 – Two-way Radio Communications Failure, Transponder 7600, Reestablishing Radio Contact"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_4.html
  - title: "FAA AIM 4-1-20 – Transponder and ADS-B Out Operation (Codewechsel ohne 7500/7700, IDENT nur auf Anweisung)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "FAA JO 7110.65 – 5-2-4 Radio Failure, 10-4-4 Communications Failure (Antwort per Ident, Code oder Kurve)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap10_section_4.html
  - title: "FAA Pilot/Controller Glossary – TRANSMITTING IN THE BLIND, LIGHT GUN"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/
  - title: "ICAO Annex 10, Volume II (7. Ausgabe 2016), 5.2.2.7 – Voice communications failure (TRANSMITTING BLIND, … DUE TO RECEIVER FAILURE)"
---

## Still auf der Frequenz

Unterwegs nach Sicht, alles ruhig – vielleicht zu ruhig. Seit Minuten kein Wort, und auf deinen letzten Ruf kam nichts.
Bevor du von **:term[NORDO]** ausgehst (no radio, Funkausfall), suchst du den Fehler bei dir. Die FAA rät, auch auf die
*Stille* im Kopfhörer zu achten: Lautstärke prüfen, Frequenz nachsehen und schauen, ob die Sprechtaste hängt (FAA AIM
4-2-2). Meist ist es ein Handgriff:

| Prüfen | Typischer Fehler |
|---|---|
| Lautstärke und Rauschsperre (Squelch) | Gerät leise gedreht, die Rauschsperre schluckt schwache Stationen |
| Frequenz | Zahlendreher, oder die Frequenz steht auf dem anderen Gerät |
| Sprechtaste | Sie hängt: Du sendest ohne Pause und hörst deshalb niemanden („stuck mike“) |
| Headset | Stecker locker |
| Zweites Funkgerät | Kommst du über das andere Gerät durch? |
| Letzte Frequenz | Zurück, wo dich zuletzt jemand gehört hat, und dort rufen |

Die letzte Frequenz ist auch der erste Weg, den FAA und ICAO für ein abgerissenes Gespräch nennen (AIM 6-4-3, ICAO
Annex 10 Bd. II, 5.2.2.7). Und denk an die Physik: Bist du zu tief oder steht ein Berg zwischen dir und der Station, ist
es ein Funkschatten, kein Ausfall (Modul 2, Lektion 17). Dann hilft Steigen.

:::sim{sim=srs}
Mit SRS kommen drei Fragen dazu: Ist der Client noch mit dem Server verbunden? Ist im Overlay das Gerät zum **Senden**
gewählt, auf dem die Frequenz steht? Stimmt die **Modulation**? Die Tabelle „Typische Fehler“ in Modul 1, Lektion 2 (SRS
in der Praxis) hilft beim Suchen.
:::

:::sim{sim=bms}
In BMS prüfst du dasselbe am Funkgerät im Cockpit: richtige Frequenz, richtiges Gerät. Auch über IVC hört dich nur, wer
in Sichtlinie ist (Modul 1, Lektion 2).
:::

Erst wenn das alles nichts bringt, hast du wirklich einen Funkausfall.

---

::drill{id=g3-funkausfall-check-first}

---

## 7600 – und weiter nach Sicht

Ist der Funk wirklich weg, stellst du am Transponder **7600** ein (FAA AIM 6-4-2; die ICAO verlangt ebenso den Code für
Funkausfall, Annex 10 Bd. II, 5.2.2.7). Auf dem Radarschirm steht dann neben deinem Punkt ein Kürzel für „radio failure“,
und jeder Lotse weiß Bescheid (FAA JO 7110.65 5-2-4). Mehr zum Gerät steht auf der Seite
[Squawk, Transponder und IFF](/wissen/squawk-transponder-iff). Beim Umstellen drehst du so, dass unterwegs weder
**7500** noch **7700** kurz im Fenster stehen – sonst löst du einen falschen Alarm aus (AIM 4-1-20).

Unter VFR ist die Regel dann einfach: **weiter nach Sicht fliegen und landen, sobald es sinnvoll möglich ist** – „as soon
as practicable“ (AIM 6-4-1, nach 14 CFR 91.185). Das heißt nicht „so schnell wie möglich“: Du musst weder auf einem Platz
landen, der für dein Flugzeug nicht taugt, noch ein paar Minuten vor deinem Ziel. Ob dein Funkausfall ein Notfall ist,
entscheidest du nach Lage (AIM 6-4-1). Wie du einen Notfall erklärst, steht in Modul 3, Lektion 2.

Unterwegs versuchst du weiter, Verbindung zu bekommen: auf der vorigen Frequenz, bei einer anderen Station, notfalls auf
:term[Guard] (Modul 3, Lektion 1) – die FAA schließt 121,5 ausdrücklich nicht aus (AIM 6-4-3). Auch ein anderes Flugzeug
kann für dich weiterreichen (ICAO Annex 10 Bd. II, 5.2.2.7).

:::tip
Im Instrumentenflug gelten bei Funkausfall eigene Regeln für Route und Höhe, abhängig von der letzten Freigabe. Sie
kommen in Modul 5, Lektion 7.
:::

---

::drill{id=g3-funkausfall-code}

---

## Sender oder Empfänger?

„Funk ausgefallen“ heißt nicht immer: alles tot. Oft ist nur eine Hälfte kaputt, und davon hängt ab, was du tust (FAA AIM
4-2-13):

| Was kaputt ist | Was du merkst | Was du tust |
|---|---|---|
| nur der **Empfänger** | Du hörst nichts mehr, auf keinem Gerät – der Tower hört dich vielleicht trotzdem | blind senden |
| nur der **Sender** | Du hörst den Tower, aber er reagiert nicht auf dich | zuhören und ohne Worte antworten |
| **beides** | Stille, und niemand reagiert | nur noch Lichtzeichen |

Hörst du nichts mehr, weißt du nicht, ob dein Sender noch geht. Also sendest du trotzdem: **:term[transmitting blind]**.
Bei der ICAO steht dieses Vorwort vor der Nachricht; ist nur der Empfänger kaputt, lautet es „transmitting blind due to
receiver failure“. Danach kommt die ganze Nachricht **noch einmal** – eine Rückfrage kann es ja nicht geben (ICAO Annex 10
Bd. II, 5.2.2.7). Was hineingehört, sagt die FAA für den Anflug auf einen Platz mit Tower: Typ, Position, Höhe,
Landeabsicht und die Bitte, dich mit Lichtzeichen zu führen (AIM 4-2-13). Etwa 3–5 NM vor dem Platz meldest du deine
Position noch einmal, in der Runde dann Gegenanflug und Queranflug.

::call{id=g3-blind-receiver}

:::warn
„transmitting blind“ hat mit dem Brevity-Wort :term[BLIND] nichts zu tun. BLIND heißt im Verband: Ich sehe ein eigenes
Flugzeug nicht. „transmitting blind“ heißt: Ich weiß nicht, ob mich jemand hört.
:::

---

::drill{id=g3-funkausfall-call-blind}

---

## Nur der Sender schweigt

Hörst du den Tower, er dich aber nicht, ist dein Sender tot. Mit 7600 sieht der Lotse das und kann dich trotzdem führen:
Er bittet dich, **ohne Worte** zu antworten – mit der Ident-Taste, einem anderen Code oder einer Kurve (FAA JO 7110.65
10-4-4). Sieht er die Antwort, sagt er „ident observed“ oder Ähnliches, sonst „reply not received“. Die Ident-Taste kennst
du aus Modul 2, Lektion 15 (Flight Following).

::call{id=g3-ident-acknowledge}

Am Platz quittierst du mit dem Flugzeug selbst (FAA AIM 4-2-13, JO 7110.65 3-2-3):

- **in der Luft bei Tag:** mit den Flächen wackeln
- **am Boden bei Tag:** Querruder oder Seitenruder bewegen
- **nachts:** mit den Lande- oder Positionslichtern blinken

Hör weiter auf der Tower-Frequenz mit – und schau trotzdem zum Tower hinüber: Auch dir kann er ein Lichtzeichen geben.

---

::drill{id=g3-funkausfall-which-half}

---

## Merke

:::example
**Erst prüfen:** Lautstärke, Frequenz, Sendegerät, Sprechtaste, letzte Frequenz. **Dann 7600** und nach Sicht weiter,
landen „as soon as practicable“. **Nur der Empfänger tot:** „transmitting blind due to receiver failure“ – Tower,
Rufzeichen, Position, Höhe, Absicht, „request light signals“, alles zweimal. **Nur der Sender tot:** zuhören und mit
Ident oder Kurve antworten.
:::

Fliegst du im Verband, kommt das NORDO-Verfahren der Formation dazu (Modul 4, Lektion 10).

:::sim{sim=srs}
Lichtzeichen gibt es über SRS nicht. Mit einem menschlichen Lotsen lässt sich ein Funkausfall aber üben, nach Absprache
vorher: Zeigt sein Radarbild Transpondercodes, sieht er deinen 7600 und kann dich mit Ident oder einer Kurve antworten
lassen, so wie in dieser Lektion.
:::

Wie dich der Tower ohne Funk mit Licht in die Runde und auf die Piste bringt, kommt in der nächsten Lektion.
