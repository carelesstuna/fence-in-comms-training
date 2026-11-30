---
id: fox-eins-zwei-drei
title: Eins, zwei, drei – wie eine Rakete ihr Ziel findet
category: technik
era: modern
teaser: Die Zahl im Fox-Call sagt nicht, wie weit eine Rakete fliegt, sondern wie sie ihr Ziel findet – und damit, was der Schütze nach dem Start tun muss.
sources:
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), S. 32 – FOX ONE/TWO/THREE"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Wikipedia: Semi-active radar homing"
    url: https://en.wikipedia.org/wiki/Semi-active_radar_homing
  - title: "Wikipedia: Infrared homing"
    url: https://en.wikipedia.org/wiki/Infrared_homing
  - title: "Wikipedia: Active radar homing"
    url: https://en.wikipedia.org/wiki/Active_radar_homing
  - title: "DCS F-16C Early Access Guide (liegt DCS bei), S. 269–272 (Crank, Verteidigung gegen Radarraketen), S. 596 (Zeit bis „aktiv“ und bis zum Ende nach dem AIM-120-Start)"
---

**Fox One – halbaktiv radargelenkt** (AIM-7 Sparrow, R-27R). Die Rakete hat nur einen **Empfänger**. Das Radar des
Schützen beleuchtet das Ziel, und die Rakete fliegt auf das reflektierte Echo zu. Das heißt: Der Schütze muss das Ziel **bis
zum Einschlag** im Radar halten – und fliegt dabei weiter in Richtung Gegner. Verliert sein Radar das Ziel, ist die Rakete
blind.

**Fox Two – Infrarot** (AIM-9 Sidewinder, R-73). Der Suchkopf sieht die **Wärme** des Ziels, vor allem die Triebwerke. Die
Rakete braucht vom Schützen nach dem Start nichts mehr. Dafür reicht sie nicht weit, und heißere Köder – **Flares** – können
sie ablenken.

**Fox Three – aktiv radargelenkt** (AIM-120 AMRAAM, AIM-54 Phoenix, R-77). Die Rakete trägt ein **eigenes kleines Radar**.
Den größten Teil des Wegs fliegt sie nach den Daten, die sie beim Start mitbekommen hat, und nach Updates vom Schützen. Nah
am Ziel schaltet sie ihr Radar ein und sucht selbst. Diesen Moment meldet das Brevity-Wort **pitbull** – ab da kann der
Schütze sich abwenden. Man nennt das *fire and forget*.

Darum gehören die Rufe nach dem Schuss zur Lenkart: Bei einer Fox Three dreht der Flight mit **crank** nur so weit ab, dass
das Radar das Ziel noch am Rand hält, bis pitbull. Bei einer Fox One müsste der Schütze das Ziel bis zum Schluss
beleuchten. Und bei einer Fox Two gibt es nach dem Ruf gar nichts mehr zu tun – außer zu sehen, ob sie trifft.

:::sim{sim=dcs}
In DCS siehst du den Unterschied am Display: Nach einem AIM-120-Start zählt die F-16 die Sekunden herunter, bis der
Suchkopf der Rakete aktiv wird (A), danach bis zum Ende ihres Flugs (T). Wann „pitbull“ und wann „timeout“ ist, zeigt dir
also dein Flugzeug – darum ruft beides meist der Schütze.
:::
