---
id: m1-l7
module: g1
order: 8
title: Funk und Physik
summary: "Warum du mehr hörst als deinen Platz – und warum dich manchmal niemand hört: Sichtlinie, Funkhorizont, Bänder, Rauschen und Lesbarkeit."
minutes: 10
xp: 90
goals:
  - text: "Du schätzt ab, wie weit Funk über die Sichtlinie reicht."
    steps: [m1-l7-horizon-order, m1-l7-horizon-match]
  - text: "Du erkennst, warum ein Funkspruch verrauscht oder abreißt."
    steps: [m1-l7-noise, m1-l7-match-propagation]
sources:
  - title: "Telecom Glossary der Alliance for Telecommunications Industry Solutions: Radio horizon range (RHR) – R = 1,23 · (√h₁ + √h₂) in Seemeilen, Höhen in Fuß, effektiver Erdradius 4/3"
    url: https://glossary.atis.org/glossary/radio-horizon-range-rhr/
  - title: "Wikipedia: Airband (Bänder, AM, Kurzwelle über Ozeanen)"
    url: https://en.wikipedia.org/wiki/Airband
  - title: "Wikipedia: Skywave (Rückwurf von Kurzwellen an der Ionosphäre)"
    url: https://en.wikipedia.org/wiki/Skywave
---

## Funk ist Licht, das du nicht siehst

Bisher ging es darum, **was** du sagst. Hier geht es darum, ob dich überhaupt jemand hört, und das entscheidet die
Physik. Eine Funkwelle ist wie Licht eine elektromagnetische Welle, nur unsichtbar. Ihre Eigenschaften hängen von der
**Frequenz** ab: Je höher die Frequenz, desto **kürzer** die Welle, und desto mehr verhält sie sich wie ein
Lichtstrahl. Die Wellenlänge in Metern ist ungefähr 300 geteilt durch die Frequenz in MHz.

| Band | Wellenlänge (etwa) | Ausbreitung | Im Flugfunk |
|---|---|---|---|
| **HF** (Kurzwelle) | 10 bis 100 m | Die Ionosphäre, eine hohe, elektrisch geladene Luftschicht, wirft sie zur Erde zurück: Sie trägt weit über den Horizont. | Ozeane und abgelegene Gebiete, in den Sims kaum |
| **VHF** (Very High Frequency) | 2 bis 3 m (Flugfunk), 3 bis 10 m (FM-Bereich) | fast **geradeaus**, bis zum Funkhorizont | zivile Luftfahrt und viele Plätze; im FM-Bereich (30 bis 88 MHz) der Heeresfunk |
| **UHF** (Ultra High Frequency) | rund 1 m | fast **geradeaus**, bis zum Funkhorizont | Militär, z. B. Militärflugplätze |

Die MHz-Bereiche, wer wo funkt und welche Brevity-Wörter dazugehören (uniform, victor, fox mike), stehen auf der
Seite [Frequenzbänder, Modulation und Reichweite](/wissen/frequenzbaender-und-reichweite) und in Modul 4, Lektion 3. Hier zählt:
**Das, was du auf der Platzfrequenz sprichst, läuft fast immer über VHF oder UHF – also geradeaus.** Die Grenze, bis zu der sich zwei Antennen „sehen“, heißt
**Funkhorizont**. Wie weit er reicht, steht gleich in einer kleinen Merktabelle.

---

## Sichtlinie und Funkhorizont

„Geradeaus“ heißt: Die Erde ist rund und biegt sich unter der Sichtlinie weg. Zwei Antennen erreichen sich nur, solange
sie sich „sehen“. Die Grenze ist der **Funkhorizont**. Er liegt etwas weiter als der Horizont fürs Auge, weil die Luft
die Wellen leicht zur Erde hin krümmt.

Wie weit das reicht, hängt fast nur von der **Höhe** ab. Rechnen musst du dafür nicht. Diese fünf Werte für ein Flugzeug
und eine Antenne am Boden reichen, um es abzuschätzen:

| Flughöhe | Funkhorizont etwa |
|---|---|
| 100 ft (Hubschrauber im Tiefflug) | gut 10 NM |
| 1.000 ft | 40 NM |
| 5.000 ft | 90 NM |
| 10.000 ft | 120 NM |
| 30.000 ft | 210 NM |

Dazu zwei Merksätze:

- **Vierfache Höhe, doppelte Reichweite.** Höhe zahlt sich nur langsam aus: Von 1.000 auf 4.000 ft wird aus 40 NM
  nur rund 80 NM. Ein Hubschrauber im Tiefflug verliert deshalb schon nach wenigen Meilen den Kontakt.
- **Zwei Antennen in der Luft: Reichweiten addieren.** Zwei Flugzeuge auf je 10.000 ft hören sich rund 240 NM weit,
  doppelt so weit wie eines von ihnen eine Antenne am Boden.

**Höhe** heißt hier: Höhe der Antenne über dem Gelände dazwischen. Der Höhenmesser zählt dagegen ab Meereshöhe.
Fliegst du über einem Hochplateau, reicht dein Funk deshalb weniger weit, als die Anzeige vermuten lässt. Und mehr
Sendeleistung hilft nicht: Sie verschiebt den Horizont nicht.

Was zwischen den Antennen steht, zählt genauso: Ein Bergrücken schattet den Funk ab wie die Erdkrümmung. Wie man
damit auf der Strecke umgeht, kommt in Modul 2, Lektion 17.

**Und das heißt für die Platzrunde:** Schon auf 1.000 ft über dem Platz reicht dein Funk rund 40 NM weit – und du hörst
umgekehrt jeden, der auf derselben Frequenz sendet, auch an Plätzen 30 Meilen weiter. Genau deshalb gehört der
Platzname an den Anfang und ans Ende jeder Selbstansage (Modul 1, Lektion 1).

:::tip
Für Neugierige: Die Tabelle stammt aus der Faustformel **Reichweite (NM) ≈ 1,23 · √(Höhe in ft)**, für zwei Antennen
1,23 · (√Höhe₁ + √Höhe₂). Die Wurzel erklärt den ersten Merksatz: √4 = 2. Im Funk rechnet damit niemand im Kopf.
:::

---

::drill{id=m1-l7-horizon-order}

---

## Rauschen und Lesbarkeit

Jeder Empfänger rauscht ein wenig, und die Luft selbst auch. Mit der Entfernung wird das Signal schwächer, das Rauschen
bleibt gleich. Erst knistert es hinter den Worten, dann gehen Silben verloren, am Ende hörst du nur noch Rauschen.
Dasselbe passiert kurz vor dem Funkhorizont oder am Rand eines Funkschattens. Deshalb gibt es
beim Radio Check die **Lesbarkeitsskala von 1 bis 5** (Modul 2, Lektion 9), und deshalb sagst du Zahlen Ziffer für Ziffer
(Modul 1, Lektion 3): Geht im Rauschen eine Silbe verloren, fehlt nur eine Ziffer. Die **Rauschsperre**
(:term[Squelch]) schaltet den Empfänger stumm, solange kein Signal anliegt. Ohne sie hörst du dauernd Rauschen. Ist sie
zu hoch eingestellt, schneidet sie aber auch schwache Stationen weg. Hörst du eine schwache Station nicht, öffne den
Squelch kurz.

Wie die Stimme überhaupt auf die Welle kommt (AM oder FM) und was passiert, wenn zwei gleichzeitig senden, kommt im
Verband: Modul 4, Lektion 3 und 11.

---

::drill{id=m1-l7-horizon-match}

---

::drill{id=m1-l7-noise}

---

::drill{id=m1-l7-match-propagation}

---

::hangar{id=funkhorizont}

---

## Merke

:::example
**VHF und UHF laufen geradeaus.** 1.000 ft ≈ 40 NM, 10.000 ft ≈ 120 NM; vierfache Höhe, doppelte Reichweite; zwei
Flugzeuge addieren ihre Reichweiten – darum hörst du in der Runde auch andere Plätze. Gezählt wird die Höhe über dem
Gelände, und Berge schatten ab. Rauschen heißt meist: Das Signal ist zu schwach. Prüf erst
Entfernung, Höhe und Gelände, dann das Gerät.
:::
