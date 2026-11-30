---
id: srs-intercom-panel
title: Was SRS aus deinem Intercom-Panel liest
category: technik
teaser: Steht der Schalter im Cockpit auf HOT MIC, sendet SRS dein Mikrofon ohne Taste – je nach Muster und Einstellung bis zum letzten Atemzug.
sources:
  - title: "DCS-SRS Quellcode: Exportskripte F14.lua, F4.lua, F15ESE.lua (Funkgeräte, intercomHotMic, Cockpit-Sprechtaste)"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone/tree/master/Scripts/DCS-SRS/Scripts/DCS-SRS-Modules
  - title: "DCS-SRS Quellcode: UDPClientAudioProcessor.cs (Intercom ohne Taste, Sprachaktivierung) und GlobalSettingsStore.cs (VOX aus als Standard)"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone
  - title: "Heatblur F-14 Manual: Intercom (ICS)"
    url: https://f14.manuals.heatblur.se/f14ab/systems/nav_com/com/intercom.html
---

SRS weiß nicht von selbst, welches Funkgerät du hast. Für jedes Muster gibt es ein kleines **Exportskript**, das
laufend aus dem Cockpit liest: welche Geräte es gibt, welche Frequenz eingestellt ist, welche Taste gedrückt ist. Bei
den Zweisitzern steht an erster Stelle immer dasselbe Gerät: das **Intercom**. Es hat keine echte Frequenz, nur die
Besatzung desselben Flugzeugs hört es.

Was die Skripte der drei Zweisitzer melden:

| | F-14 | F-4E | F-15E |
|---|---|---|---|
| Funkgeräte | ARC-159 und ARC-182 | ARC-164 COMM, dazu AUX (nur Empfang) und auf Wunsch des Servers ein ARC-186 | zwei ARC-164 (UHF-1, UHF-2) |
| Sprechtaste im Cockpit | ja – auch für das Intercom | ja | nein, nur die SRS-Tasten |
| HOT MIC | je Sitz aus dem Schalter gelesen | aus dem Intercom-Gerät gelesen | je Sitz aus dem Schalter gelesen |

Spannend ist die letzte Zeile. Meldet das Skript „hot mic“, schickt SRS dein Mikrofon **ohne Taste** auf das Intercom –
genau wie im echten Flugzeug. Ob es dabei wirklich alles sendet, hängt an einer Einstellung im Client: Ist die
**Sprachaktivierung (VOX)** aus – so ist SRS eingestellt, wenn man nichts ändert –, läuft das Intercom ununterbrochen.
Der andere Sitz hört dich atmen, husten und fluchen. Mit VOX geht das Mikrofon nur auf, wenn SRS Sprache erkennt, und
bleibt danach noch einen Moment offen.

Wer HOT MIC nicht will, stellt im Cockpit COLD MIC ein. Dann gilt wieder: Taste drücken, sprechen, loslassen – in der
F-14 mit dem Schalter am Gashebel oder der linken Fußtaste, sonst mit der Intercom-Taste von SRS.
