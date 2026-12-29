---
id: m2-l1
module: g4
order: 3
title: Funkgeräte – Bänder und Modulation
summary: UHF, VHF-AM, VHF-FM – welches Band wofür da ist, warum auch die Modulation passen muss und wie du Gerät und Frequenz einer Übergabe zurückliest.
minutes: 6
xp: 40
goals:
  - text: "Du weißt, welches Band wofür da ist und dass auch die Modulation passen muss."
    steps: [m2-l1-match-bands, m2-l5-horizon-low, m2-l1-modulation]
  - text: "Du stellst nach einer Übergabe Gerät und Frequenz ein und liest beides zurück."
    steps: [m2-l1-build-fm-readback, m2-l1-input-fm, m2-l1-input-uniform, m2-l1-input-victor]
sources:
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (UNIFORM, VICTOR, FOX MIKE)"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "ICAO Annex 10 Band V, Abschnitt 4.1 (Flugfunkband VHF 117,975–137 MHz)"
  - title: "FAS: AN/ARC-164 UHF Radio"
    url: https://man.fas.org/dod-101/sys/ac/equip/an-arc-164.htm
  - title: "FAS: AN/ARC-222 VHF Radio"
    url: https://man.fas.org/dod-101/sys/ac/equip/an-arc-222.htm
  - title: "Falcon BMS 4.38 Comms & Nav Book, Abschnitt UHF-Presets (Preset 6: Tactical mit dem AWACS-Controller des Packages)"
  - title: "DCS User Manual, Abschnitt Mission Editor (Frequenz und Modulation je Gruppe)"
  - title: "DCS A-10C II Flight Manual (liegt DCS bei), S. 16, 64, 167–172, 524–525, 791–792"
  - title: "Falcon BMS 4.38 Comms & Nav Book, S. 7, 31–32; Technical Manual, S. 56–57 (UHF für Stellen außen, VHF für den Flight); Training Manual, S. 27, 37"
---

## Drei Bänder, drei Welten

Ein Kampfjet hat fast immer **mehr als ein Funkgerät**. Das liegt daran, dass verschiedene Partner
auf verschiedenen Frequenzbändern funken. Die Tabelle nennt die Bänder des Flugfunks; die Funkgeräte im
Cockpit können oft mehr (nächste Lektion).

| Band | Bereich des Flugfunkbands | Modulation | Wer funkt dort typischerweise? |
|---|---|---|---|
| **UHF** | 225–400 MHz | AM | Militär: Militärplätze, Tanker, in BMS auch der AWACS |
| **VHF** | 118–137 MHz | AM | zivile Luftfahrt und zivile Lotsen, in DCS oft auch der AWACS |
| **VHF-FM** | 30–88 MHz | FM | Bodentruppen, :term[JTAC] (Fliegerleitoffizier am Boden, der :term[Luftnahunterstützung] führt) |

**UHF** ist das militärische Hauptband. Militärflugplätze haben dort ihre Frequenzen. **VHF-AM**
brauchst du, sobald du mit zivilen Stellen sprichst. **VHF-FM** ist der Bereich der Heeresfunkgeräte.
Wer Luftnahunterstützung fliegt, will die Soldaten am Boden direkt erreichen. Die Seite
[Frequenzbänder, Modulation und Reichweite](/wissen/frequenzbaender-und-reichweite) fasst Bänder, AM gegen FM und die
Reichweite zusammen. Warum VHF und UHF nur bis zum Horizont tragen, steht in Modul 1, Lektion 10 (Funk und Physik), wie Berge
abschatten in Modul 2, Lektion 17.

Und der **eigene Flight**? Dafür gibt es keine feste Regel – welches Gerät er nutzt, legt der **:term[Comm Plan]** im Briefing fest – die Liste, wer auf welcher Frequenz funkt. In der F-16 läuft er meist über VHF, das DCS-Handbuch der A-10C nennt UHF.

Beim **AWACS** hängt es von der Sim ab: In BMS liegt der AWACS-Controller auf UHF (:term[Preset] 6, das Tactical-:term[Netz]).
In DCS legt die Mission die Frequenz und die Modulation jeder Gruppe fest, das A-10C-Handbuch beschreibt als übliche
Aufteilung eine eigene VHF-AM-Frequenz für den AWACS. Auch hier gilt der Comm Plan deiner Mission.

Damit niemand lange erklären muss, welches Gerät gemeint ist, gibt es Brevity-Wörter:

- **uniform**: das UHF-Gerät
- **victor**: das VHF-AM-Gerät
- **fox mike**: das VHF-FM-Gerät

---

::drill{id=m2-l1-match-bands}

---

::drill{id=m2-l5-horizon-low}

---

## Frequenz UND Modulation

**AM** (Amplitudenmodulation) und **FM** (Frequenzmodulation) sind zwei verschiedene Arten, die
Stimme auf die Funkwelle zu packen. Ein Empfänger versteht nur die Art, auf die er eingestellt ist.
Gleiche Frequenz mit falscher Modulation heißt: **kein Kontakt.**

So sieht eine Übergabe aus, bei der es darauf ankommt:

::call{id=m2-handoff-fm}

---

::drill{id=m2-l1-modulation}

---

::drill{id=m2-l1-build-fm-readback}

---

::drill{id=m2-l1-input-fm}

---

::drill{id=m2-l1-input-uniform}

---

::drill{id=m2-l1-input-victor}

---

::hangar{id=kanalraster}

---

## Merke

:::example
**UHF-AM** = militärisches Hauptband. **VHF-AM** = zivil. **VHF-FM** = Bodentruppen, meist auch der JTAC. Auf
welchem Gerät der eigene Flight liegt, sagt der Comm Plan. Kurzformen: **uniform, victor, fox mike.**
Frequenz und Modulation müssen beide stimmen.
:::

:::sim{sim=dcs}
Mit **Easy Communication** (so heißt die Option in den DCS-Optionen, Reiter „Gameplay“) stellt DCS das
Funkgerät selbst ein, und das Funkmenü zeigt, wen du erreichen kannst. Ohne Easy Communication musst du
die richtige Frequenz einstellen und das passende Gerät tasten – wie in echt. Für das Fliegen mit SRS
solltest du dich daran gewöhnen.
:::

Welche Geräte in deinem Muster stecken und wie du mit einer Sprechtaste auf mehreren Geräten funkst, kommt in der
nächsten Lektion.
