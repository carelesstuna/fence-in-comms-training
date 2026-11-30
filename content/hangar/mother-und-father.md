---
id: mother-und-father
title: Mother, Father und ein Flugplatz, der fährt
category: technik
era: modern
teaser: Dein Warteplatz hängt an einem Schiff, das davonfährt. Das TACAN an Bord macht trotzdem einen festen Punkt daraus.
sources:
  - title: "DCS Supercarrier Operations Guide – TACAN, ICLS, Glossar (Father, Mother, Mark your Father, Sweet Lock) – liegt DCS bei"
  - title: "NAVEDTRA 14342A Air Traffic Controller, Tab. 11-1 (Carrier Control Area, Marshal) und Tab. 11-11 (CV-1-Marshal)"
    url: https://navyaviation.tpub.com/14342A/Table-11-11-Standard-Cv-1-Marshal-Pattern-389.html
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – MOTHER"
    url: https://www.alssa.mil/MTTPs/Brevity/
---

An Land steht das Funkfeuer, und die Warteschleife liegt fest auf der Karte. Auf dem Meer ist der Flugplatz ein Schiff –
und das fährt. Deshalb hängt am Träger alles an seinem eigenen **TACAN**: Es sendet Radial und Entfernung (DME) vom Schiff
aus, egal wo es gerade ist. In der Navy-Sprache heißt das Schiff **Mother**, sein TACAN **Father**; „mark your father“ ist
die Bitte, Peilung und Entfernung vom Schiff zu melden (DCS Supercarrier Guide, Glossar). MOTHER steht auch in der
Brevity-Liste (ATP 1-02.1).

Daraus wird ein bewegliches Koordinatensystem:

- **Deine Position** gibst du als Radial und Entfernung vom Schiff an: „mother's 220 for 35“. Zeigt dein TACAN dagegen die
  Peilung **zum** Schiff, ist das Radial deren Gegenkurs.
- **Dein Warteplatz im Case III** liegt auf einem Radial, das sich nach dem Endanflug richtet: normalerweise der Gegenkurs
  zum Final Bearing, in einer Entfernung von Höhe in Tausend Fuß plus 15 (NAVEDTRA 14342A, Tab. 11-11). Ändert das Schiff
  den Kurs, wandert der Warteplatz mit.
- **Die Carrier Control Area** reicht 50 NM um das Schiff. Wer hineinfliegt, meldet sich bei Marshal (NAVEDTRA 14342A, Tab.
  11-1).

Ein TACAN zeigt eine Entfernung schräg zum Sender, nicht über Grund. In 6.000 ft Höhe macht das auf 21 NM fast nichts aus –
dicht am Schiff aber schon. Die Reichweite hängt an der Sichtlinie: hoch oben siehst du das Schiff auf über 100 NM, tief
unten weit weniger.

„Sweet lock“ heißt übrigens: Das TACAN hat das Schiff sicher erfasst (DCS Supercarrier Guide, Glossar).
