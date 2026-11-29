---
id: srs-hinter-den-kulissen
title: Funk ohne Funkwellen
category: technik
teaser: SRS simuliert Funkgeräte – aber eigentlich ist es ein Sprachchat mit sehr genauen Regeln, wer wen hören darf.
sources:
  - title: "DCS-SimpleRadioStandalone (GitHub, ciribob)"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone
  - title: "DCS-SRS Wiki: SRS Server"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone/wiki/SRS-Server-(WIP)
---

**DCS-SimpleRadio Standalone** ist ein Open-Source-Projekt (GPL-3.0), das ein Entwickler mit dem
Namen *ciribob* ins Leben gerufen hat. Technisch ist es ein **Sprachchat** wie Discord oder
Teamspeak – nur entscheidet nicht ein Kanal, den du anklickst, wer dich hört, sondern das Funkgerät
in deinem Cockpit.

Hinter den Kulissen läuft das so:

1. Ein kleines **Skript in DCS** meldet laufend, was in deinem Cockpit eingestellt ist – und wo du
   gerade fliegst.
2. Der **SRS-Client** auf deinem Rechner schickt das an den **SRS-Server**, dazu deine Stimme,
   solange du die Sprechtaste hältst.
3. Der **Server** vergleicht die Einstellungen aller Spieler und leitet die Stimme weiter. Als
   „dieselbe Frequenz“ gilt dabei, was auf etwa **1 kHz** genau passt.
4. Beim Empfänger mischt der **Client** die Stimme dazu – auf Wunsch mit Rauschen und Verzerrung,
   damit es nach Funk klingt.

Weil der Server weiß, wo alle sind, kann er mehr als ein Sprachchat: Er rechnet nach, ob die
**Sichtlinie** reicht, lässt dich **während des Sendens nichts hören** wie ein echtes Funkgerät und
lässt **FM-Sendungen sich gegenseitig verdrängen**. Dazu kommen Sonderfälle: das **Intercom** für
Besatzungen, **Verschlüsselung** und ein **externer AWACS-Modus**, mit dem ein Controller ganz ohne
Flugzeug mitfunkt.

Welche dieser Optionen gelten, legt jeder Server selbst fest – deshalb steht es in der Serverinfo.
