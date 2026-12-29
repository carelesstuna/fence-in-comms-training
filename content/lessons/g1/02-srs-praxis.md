---
id: m2-l5
module: g1
order: 2
title: SRS in der Praxis
summary: Wie SimpleRadio Standalone Funk simuliert – Sprechtaste, Funkgerät auf der Platzfrequenz und die typischen Fehler, wenn dich niemand hört. Mit dem BMS-Gegenstück IVC.
minutes: 7
xp: 80
layer: community
goals:
  - text: "Du kannst in SRS auf dem Funkgerät senden, auf dem die Platzfrequenz steht."
    steps: [m2-l5-send-radio]
  - text: "Du findest die typischen Gründe, warum dich niemand hört."
    steps: [m2-l5-wrong-modulation, m2-l5-match-errors]
sources:
  - title: "DCS-SimpleRadioStandalone (GitHub, ciribob) – Release 2.4.1.0"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone/releases/tag/2.4.1.0
  - title: "DCS-SRS Wiki: SRS Server"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone/wiki/SRS-Server-(WIP)
  - title: "DCS-SRS Wiki, Startseite: Features („In Cockpit PTT“ mit Liste der Muster)"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone/wiki
  - title: "DCS-SRS Quellcode: Tastenbelegungen, Modulationen, Empfangslogik"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone
  - title: "Falcon BMS 4.38 Technical Manual (liegt BMS bei, im Installationsordner unter Docs), S. 51 (Reichweite, falsche Frequenz), S. 61 (IVC)"
  - title: "Falcon BMS 4.38 User Manual (liegt BMS bei, im Installationsordner unter Docs), S. 82 – IVC-Check mit F1/F2"
  - title: "IL-2-Forum: SRS for IL-2 Community Edition – Multiplayer Radio for Korea & Great Battles"
    url: https://forum.il2-series.com/topic/4981-srs-for-il-2-community-edition-%E2%80%93-multiplayer-radio-for-korea-great-battles/
---

## Was SRS macht

**SRS** (DCS-SimpleRadio Standalone) ist das Programm, über das in fast allen DCS-Multiplayer-Staffeln
gefunkt wird. Es läuft neben DCS und simuliert Funk über das Internet:

- SRS liest aus deinem Cockpit, welche **Funkgeräte** du hast, welche **Frequenz** und welche
  **Modulation** eingestellt sind.
- Wenn du sendest, hören dich alle, deren Gerät auf **dieselbe Frequenz und dieselbe Modulation**
  eingestellt ist. Das ist wie in echt: Ein AM-Gerät hört keine FM-Sendung.
- Je nach Server spielen auch **Entfernung** und **Sichtlinie** eine Rolle. Dann hört dich nicht, wer zu weit weg
  ist oder hinter einem Berg steckt.

Das **Overlay** zeigt deine Funkgeräte mit Frequenz und Modulation und markiert, welches Gerät gerade
zum **Senden** gewählt ist.

:::sim{sim=bms}
BMS braucht kein SRS: Es bringt mit **:term[IVC]** (Integrated Voice Communications) einen eigenen
Sprachfunk mit. Den steuerst du mit den Funkgeräten und dem :term[HOTAS] (Schalter an Gashebel und Stick) im Cockpit. Vieles hier gilt dort
genauso:
- Gehört wirst du nur auf **derselben Frequenz** – wer falsch eingestellt ist, hört dich nicht.
- Die **Reichweite** hängt an der Sichtlinie, die Verständlichkeit nimmt mit der Entfernung ab.
- Vor dem Flug, in der Oberfläche: **F2** hört nur, wer gerade in der Oberfläche ist – dort macht man
  den IVC-Check. **F1** funkt auf UHF-Preset 14 („:term[Advisory]“, 339,75), das auch im Cockpit zu hören ist.
:::

:::sim{sim=il2}
IL-2 hat kein Funkgerät zum Einstellen. Für **Great Battles und IL-2 Korea** gibt es deshalb eine
eigene Community-Fassung von SRS. Statt Frequenzen hat sie **Kanäle**, die der Server benennt. Welcher Kanal für den
Platzverkehr gilt, steht in der Serverinfo oder im Missionsbriefing.
:::

---

## Die Sprechtaste

SRS hat **eine Sprechtaste (PTT)**. Solange du sie hältst, sendest du – auf dem Funkgerät, das im Overlay zum
**Senden** markiert ist. Drück sie, bevor du zu sprechen beginnst, und lass sie erst nach dem letzten Wort los: Sonst
fehlt der Anfang oder das Ende deiner Ansage.

:::tip
Bei einigen Mustern kann SRS auch den Funkschalter im Cockpit selbst als Sprechtaste nehmen („In Cockpit
PTT“). Das SRS-Wiki nennt dafür unter anderem UH-1H, Mi-8, F-86, MiG-15, F-5E, P-51D und F-14 – mit dem Hinweis,
dass die Liste veraltet sein kann. Hornet, Viper und A-10C stehen nicht darin ⚠. Probier es in deinem Muster aus.
:::

## Das Funkgerät auf die Platzfrequenz

Die Frequenz stellst du am **Funkgerät im Cockpit** ein, nicht in SRS – SRS liest sie nur ab. Hast du mehr als ein
Gerät, kommt die Platzfrequenz auf das, auf dem du **sendest**; das Overlay zeigt es dir. Wie du mit zwei Geräten
zugleich arbeitest, kommt erst im Verband (Modul 4, Lektion 4).

Prüf im Overlay auch die **Modulation**: Flugfunk läuft in AM. Und bevor du dich zum ersten Mal ansagst, **hörst du
zu**: Wer ist schon am Platz, welche Piste nehmen die anderen?

---

::drill{id=m2-l5-send-radio}

---

## Typische Fehler – wenn dich niemand hört

Ohne Tower antwortet dir niemand: Eine Selbstansage ist eine Information. Ob du gehört wirst, merkst du daran, dass
andere am Platz auf dich reagieren. Kommt nichts an, liegt es meist an einem dieser Punkte:

| Symptom | Ursache | Abhilfe |
|---|---|---|
| Du hörst die anderen, aber niemand reagiert auf dich | falsches Gerät zum Senden gewählt | Overlay prüfen, das Gerät mit der Platzfrequenz wählen |
| Frequenz stimmt, du hörst niemanden | falsche Modulation (AM/FM) | Modulation angleichen |
| Alle hören dich atmen | Sprechtaste hängt (Taste, Pedal, Belegung) | Taste lösen, Belegung prüfen |
| Wer weit weg oder hinter einem Berg ist, hört dich nicht | Sichtlinie oder Entfernung (Servereinstellung) | steigen, näher heran |
| Ein Gerät ist stumm | Gerät im Cockpit aus oder leise | Cockpit-Schalter und Lautstärke prüfen |

Einen **Radio Check** machst du dafür nicht auf der Platzfrequenz – sie gehört den Ansagen (Modul 1, Lektion 7). Prüf
stattdessen selbst: Sendegerät, Frequenz und Modulation im Overlay.

Welche Server-Optionen gelten, steht in der Serverinfo: ob Sichtlinie und Entfernung zählen oder ob du andere hörst,
während du sendest. Wie weit dein Funk bei eingeschalteter Sichtlinie reicht, lernst du in Modul 1, Lektion 10 (Funk
und Physik).

---

::drill{id=m2-l5-wrong-modulation}

---

::drill{id=m2-l5-match-errors}

---

::hangar{id=srs-hinter-den-kulissen}

---

## Merke

:::example
**Gesendet wird nur auf dem markierten Gerät** – darauf gehört die Platzfrequenz. Frequenz UND Modulation müssen
stimmen. Erst zuhören, dann ansagen. Reagiert niemand, prüfst du das Overlay statt einen Radio Check zu rufen.
:::

:::sim{sim=srs}
**Dein erster Abend mit SRS** – eine Checkliste vom Verbinden bis zur ersten Ansage:

1. **Tasten belegen**, vor dem Abend: Im SRS-Client unter den Controls mindestens „Push To Talk – PTT“ und „Overlay
   Toggle“ auf Stick oder Tastatur legen. Die Tasten für mehrere Funkgeräte und das Intercom kommen in Modul 4,
   Lektion 4 dazu.
2. **Verbinden:** Die Server-Adresse steht im Missionsbriefing oder in der Serverinfo. Im Client eintragen und
   verbinden – manche Server bieten das Verbinden beim Beitritt selbst an.
3. **Ins Cockpit, Overlay öffnen:** Stehen deine Funkgeräte mit Frequenz und Modulation da?
4. **Platzfrequenz einstellen** – auf dem Gerät, das zum Senden markiert ist.
5. **Zuhören, dann ansagen.** Reagiert niemand, obwohl du andere hörst: Sendegerät, Frequenz und Modulation im
   Overlay prüfen (Tabelle „Typische Fehler“).
:::

Als Nächstes suchst du die Platzfrequenz und sprichst sie Ziffer für Ziffer.
