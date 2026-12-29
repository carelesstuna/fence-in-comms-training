---
id: g4-physik
module: g4
order: 10
title: "Physik: Zwei Sender gleichzeitig"
summary: Was passiert, wenn im Flight zwei gleichzeitig drücken – auf AM und auf FM –, warum du beim Senden taub bist und wie der eigene Rumpf die Antenne abschattet.
minutes: 8
xp: 80
goals:
  - text: "Du erkennst, was passiert, wenn zwei gleichzeitig senden – auf AM und auf FM."
    steps: [g4-physik-am-squeal, g4-physik-fm-capture, g4-physik-order]
  - text: "Du erkennst, wann der eigene Rumpf die Antenne abschattet."
    steps: [g4-physik-shadow, g4-physik-match]
sources:
  - title: "NASA Technical Reports: Simultaneous transmissions on AM radio channels"
    url: https://ntrs.nasa.gov/citations/20090020584
  - title: "Wikipedia: Capture effect (FM: nur das stärkere Signal wird empfangen)"
    url: https://en.wikipedia.org/wiki/Capture_effect
  - title: "SKYbrary: Frequency Blocking"
    url: https://skybrary.aero/articles/frequency-blocking
  - title: "FAA AIM 4-1-20 – Transponder and ADS-B Out Operation (Abschattung der Antenne durch das eigene Flugzeug)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "Wikipedia: Duplex (telecommunications) – Halbduplex beim Sprechfunk"
    url: https://en.wikipedia.org/wiki/Duplex_(telecommunications)
---

## Ein Kanal, zwei Daumen

Funk ist **Halbduplex**: Auf einer Frequenz kann immer nur einer sprechen. Solange du die Sprechtaste drückst, hörst du
auf diesem Funkgerät niemanden – auch den nicht, der gerade gleichzeitig mit dir drückt. Deshalb merkt keiner der beiden,
dass er überfunkt wurde (Modul 2, Lektion 13).

Was die anderen hören, hängt von der **Modulation** ab. Wie AM und FM die Stimme auf die Welle legen, steht in Modul 4,
Lektion 3. Für zwei gleichzeitige Sender heißt das:

| Modulation | Wo im Verband | Zwei senden gleichzeitig – was die anderen hören |
|---|---|---|
| **AM** | UHF und VHF der Flugzeuge: Flight-Frequenz, Lotsen, AWACS | beide Stimmen durcheinander und einen **Pfeifton**. Hässlich, aber jeder merkt: Da ist etwas schiefgegangen. |
| **FM** | Heeresfunk, z. B. der JTAC auf „fox mike“ (Modul E3) | nur den **stärkeren** Sender, sauber. Der schwächere verschwindet spurlos – der **Capture-Effekt**. |

Warum der Flugfunk deshalb bei AM geblieben ist, erzählt die Hangar-Karte „Warum Flugfunk immer noch AM ist“
(Modul 2, Lektion 13).

---

::drill{id=g4-physik-am-squeal}

---

::drill{id=g4-physik-fm-capture}

---

## Was das für den Flight heißt

Im Verband drücken oft mehrere fast gleichzeitig – zum Beispiel, wenn alle auf denselben Ruf antworten. Darum gibt es
feste Regeln, die du schon kennst, und jetzt weißt du, warum:

- **Feste Reihenfolge beim Check:** „Two“ – „Three“ – „Four“, jeder wartet auf den vor ihm (Modul 4, Lektion 6).
  Antworten zwei gleichzeitig, hört der Lead auf AM nur ein Pfeifen.
- **Kurz warten vor dem Drücken:** Wer direkt nach einer Antwort lossendet, erwischt oft den Nächsten.
- **Auf FM nicht auf das Pfeifen verlassen:** Mit dem JTAC merkt niemand, dass ein Funkspruch verschluckt wurde. Erwarte
  die Bestätigung – bleibt sie aus, frag nach.
- **„blocked“ oder Pfeifen gehört:** Wer gemeint ist, wiederholt, wenn der Lead ihn aufruft. Ruft niemand auf: kurz
  hineinhören, dann wiederholen.

---

::drill{id=g4-physik-order}

---

## Der eigene Rumpf im Weg

Auch zwischen zwei Flugzeugen, die nur ein paar hundert Meter auseinander sind, kann der Funk wegbrechen. Funk läuft in
Sichtlinie (Modul 1, Lektion 10), und das gilt schon an Bord: Die Antennen sitzen an bestimmten Stellen von Rumpf oder
Leitwerk. Liegt das eigene Flugzeug zwischen Antenne und Gegenstelle – in einer steilen Kurve, beim Rollen hinter
einem Hangar, in enger Formation unter dem Lead –, wird das Signal schwächer. Für den Transponder nennt die FAA das
ausdrücklich: Die Abschattung der Antenne durch das eigene Flugzeug kann die Reichweite verringern (AIM 4-1-20). Für
die Funkantennen gilt dieselbe Physik.

Im Flugzeug merkst du es als kurzes Rauschen oder Aussetzer, die mit der Fluglage kommen und gehen. Meist hilft es,
die Kurve zu beenden oder die Position zu wechseln – und wichtige Funksprüche nicht mitten im Manöver zu senden.

---

::drill{id=g4-physik-shadow}

---

::drill{id=g4-physik-match}

---

::hangar{id=halbduplex}

---

## Merke

:::example
**Halbduplex:** Wer drückt, hört nichts. **AM** (Flugzeug-Funk): Zwei gleichzeitig = Pfeifen, alle merken es. **FM**
(Heeresfunk, JTAC): Der Stärkere gewinnt, der Schwächere verschwindet unbemerkt – Bestätigung abwarten. Im Flight
darum feste Reihenfolge und kurz warten. Aussetzer, die mit der Fluglage kommen, sind oft die eigene Antenne im
Schatten.
:::

Als Nächstes fliegst du den Checkride dieses Moduls – im Verband, aus dem Gedächtnis.
