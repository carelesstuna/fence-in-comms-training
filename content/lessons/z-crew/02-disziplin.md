---
id: z-crew-disziplin
module: z-crew
order: 2
title: Intercom-Disziplin
summary: Kurz sprechen, dem Funk den Vortritt lassen, „standby“ im Cockpit, schweigen, wenn der andere sendet – und merken, wenn das Bordgespräch auf der Frequenz landet.
minutes: 11
xp: 100
layer: community
goals:
  - text: "Du kennst die Stellungen am Intercom und merkst, wenn das Bordgespräch auf dem Funk landet."
    steps: [z-crew-disziplin-match-mic, z-crew-disziplin-hotmic-srs, z-crew-disziplin-hot-cause, z-crew-disziplin-f14-feet]
  - text: "Du sprichst kurz und lässt dem Funk den Vortritt."
    steps: [z-crew-disziplin-concise, z-crew-disziplin-call-standby, z-crew-disziplin-order]
  - text: "Du schweigst, wenn der andere sendet."
    steps: [z-crew-disziplin-silent]
sources:
  - title: "Heatblur F-14 Manual (liegt DCS bei), S. 307–309 – ICS: HOT MIC, COLD MIC, RADIO OVERRIDE, Fußtasten des RIO"
  - title: "Heatblur F-4E Manual (liegt DCS bei), S. 112 und 403–405 – Intercom-Taste dämpft den übrigen Ton wie RADIO OVERRIDE"
  - title: "Heatblur F-4E Manual: Intercom"
    url: https://f4.manuals.heatblur.se/systems/nav_com/intercom.html
  - title: "DCS-SRS Quellcode: F14.lua (Hot Mic je Sitz), UDPClientAudioProcessor.cs (Intercom ohne Taste, Sprachaktivierung), GlobalSettingsStore.cs (VOX standardmäßig aus)"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone
  - title: "FAA Pilot/Controller Glossary (STANDBY, GO AHEAD)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/
  - title: "14 CFR § 121.542 – Flight crewmember duties (sterile Cockpit)"
    url: https://www.law.cornell.edu/cfr/text/14/121.542
---

## Hot Mic: Alles, was du sagst

Die drei Stellungen am Intercom – :term[Hot Mic], :term[Cold Mic] und :term[Radio Override] – kennst du aus Modul 4,
Lektion 4. Für die Disziplin an Bord zählt vor allem eine Frage:
**Hört der andere mich gerade, ohne dass ich drücke?**

| Stellung | Im Cockpit | Was das für dich heißt |
|---|---|---|
| HOT MIC | Intercom ohne Taste | Jedes Wort, jedes Seufzen, jeder Fluch kommt hinten an. |
| COLD MIC | Intercom nur mit Taste | Ruhe an Bord – aber jeder Satz braucht die richtige Taste. |
| RADIO OVERRIDE | Intercom wie HOT MIC, der Funk wird leiser | Für Momente, in denen das Bordgespräch wichtiger ist als alles draußen. |

In SRS ist es genauso, mit einem Haken: Steht die F-14 auf HOT MIC und ist in SRS die **Sprachaktivierung (VOX)** aus – so
ist es eingestellt, wenn man nichts ändert –, sendet SRS dein Mikrofon **ununterbrochen** aufs Intercom. Mit VOX geht es
nur auf, wenn SRS Sprache erkennt. Mehr dazu auf der Hangar-Karte „Was SRS aus deinem Intercom-Panel liest“
(Modul Z1, Lektion 1).

Ob HOT MIC wirklich läuft, prüft ihr mit einem Satz, für den niemand eine Taste drückt:

::call{id=z-crew-hotmic-check}

---

::drill{id=z-crew-disziplin-match-mic}

---

::drill{id=z-crew-disziplin-hotmic-srs}

---

## Kurz, klar, quittiert

Auf dem Intercom sprechen nur zwei – trotzdem ist es keine Telefonleitung. Jedes Wort an Bord kann das Wort sein, das
den Funk übertönt. Was sich bewährt hat (Praxis, keine Vorschrift):

- **Erst denken, dann sprechen.** Ein Gedanke pro Satz, das Wichtigste zuerst: die Zahl, die Richtung, die Warnung.
- **Anrede nur, wenn nötig.** Mit HOT MIC zeigt „back seat“ oder „front seat“, dass jetzt etwas für den anderen kommt.
  Mitten im Gespräch reicht der Satz.
- **Jede Ansage bekommt eine Antwort.** „copy“ oder die Zahl kurz zurück. Schweigen heißt an Bord: nicht angekommen.
- **Unter Last nur Arbeit.** Am Boden, beim Start, im Anflug und wenn der Funk dicht ist, gehört das Intercom der Aufgabe.
  Plaudern kann warten. Im Linienflug ist das als :term[Sterile Cockpit] sogar Gesetz (Hangar-Karte „Das sterile
  Cockpit“ am Ende der Lektion).

---

::drill{id=z-crew-disziplin-concise}

---

## Funk geht vor

Kommt ein Ruf auf dem Funk, ist das Bordgespräch sofort zweitrangig – denn draußen wartet jemand auf eine Antwort, und
der Lotse wiederholt sich nur ungern. In der F-4E kommt die Technik dazu: Wer die Intercom-Taste drückt, macht dabei den
Funk leiser (Heatblur F-4E Manual, S. 405). Wer weiterredet, überhört womöglich den eigenen Rufnamen.

Zwei Standardwörter aus Modul 2, Lektion 7 regeln das auch an Bord:

- **standby** – auf dem Intercom: „Kurz still, der Funk geht vor.“
- **go ahead** – „Funk erledigt, sprich weiter.“

::call{id=z-crew-standby}

Wer unterbrochen wurde, fängt danach den Satz **von vorn** an – nicht mitten drin. Und manchmal ist er überholt: Hier
hat Departure einen neuen Kurs gegeben, der Weg zum nächsten Wegpunkt muss warten.

:::tip
Die Ausnahme hat einen Schalter: **RADIO OVERRIDE**. Bei Gefahr – ein Flugzeug zu nah, eine Warnung im Cockpit – ist das
Bordgespräch wichtiger als jeder Lotse. Dann darf hinten auch mitten in einen Funkspruch hinein warnen.
:::

---

::drill{id=z-crew-disziplin-call-standby}

---

::drill{id=z-crew-disziplin-order}

---

## Einer spricht – der andere schweigt

Laut Absprache spricht hinten mit dem AWACS. Ruft der AWACS euer Flugzeug, antwortet hinten. Vorn schweigt – auch auf
dem Intercom, solange hinten sendet. Wer dazwischenredet, lenkt den ab, der gerade draußen spricht.

::call{id=z-crew-one-answer}

Warum nicht beide antworten? Weil in F-14 und F-4E beide senden können. Drücken beide gleichzeitig, überlagern sich die
Sendungen, und der AWACS hört nur Pfeifen (Modul 2, Lektion 13). Die Absprache aus Lektion 1 ist deshalb keine Höflichkeit,
sondern Technik.

---

::drill{id=z-crew-disziplin-silent}

---

## Wenn das Intercom auf dem Funk landet

Die klassische Panne im Zweisitzer: Ein Satz für den anderen Sitz geht über das Funkgerät hinaus. Meist merkt ihr es,
weil jemand draußen es euch sagt:

::call{id=z-crew-hot-on-freq}

Danach sucht ihr die Ursache – an Bord, nicht auf der Frequenz:

| Ursache | Wo nachsehen |
|---|---|
| Falsche Taste | F-14: vorn der Schalter am Gashebel auf UHF statt ICS, hinten die rechte statt der linken Fußtaste. F-4E: Schalter nach vorn (Funk) statt nach hinten (Intercom) |
| In SRS das Funkgerät statt des Intercoms gewählt | Overlay: Welches Gerät ist zum Senden markiert? |
| Eine Taste hängt | Taste, Pedal, Tastenbelegung |

Die Sprachaktivierung (VOX) von SRS ist es übrigens nicht: Sie öffnet laut Quellcode nur das Intercom, nie ein Funkgerät.

---

::drill{id=z-crew-disziplin-hot-cause}

---

::drill{id=z-crew-disziplin-f14-feet}

---

::hangar{id=steriles-cockpit}

---

## Merke

:::example
**HOT MIC** = hinten hört alles; in SRS ohne VOX ununterbrochen. **Kurz, klar, quittiert**: das Wichtigste zuerst, jede
Ansage bekommt „copy“ oder die Zahl zurück. **Funk geht vor**: „standby“ auf dem Intercom, Funk erledigen, „go ahead“,
der Unterbrochene fängt von vorn an. **Einer antwortet** – laut Absprache, der andere schweigt auch an Bord. Landet das
Bordgespräch draußen: kurz quittieren, an Bord die Taste suchen.
:::

:::sim{sim=dcs}
**Mit Jester in der F-14:** Jester spricht von selbst auf dem Intercom – Kontakte, Warnungen, Bestätigungen. Unterbrechen
kannst du ihn nicht mit „standby“, er hört dich nicht. Was du von ihm lernen kannst: kurze Sätze, das Wichtigste zuerst.
:::

:::sim{sim=srs}
**Zu zweit über SRS:** Sprecht vor dem Flug ab, ob ihr HOT MIC nutzt. Wenn ja, stellt beide die Sprachaktivierung (VOX)
im SRS-Client ein – sonst hört der andere Sitz jedes Atmen. Ein kurzer Hot-Mic-Check am Boden zeigt, ob es klappt.
:::
