---
id: gm-checkride
module: gm
order: 2
title: "Checkride: Mission Commander"
summary: Eine ganze Mission am Stück, gewürfelt passend zu deinem Profil – DCA, CAS, vom Träger oder mit Tanker. Danach bist du Mission Commander.
minutes: 25
xp: 250
layer: community
goals:
  - text: "Du fliegst eine ganze Mission von der Vorbereitung bis zur Landung."
    steps: [gm-s1-dca]
  - text: "Du übergibst an jeder Nahtstelle sauber an die nächste Stelle."
    steps: [gm-s1-dca]
sources:
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), S. 8 (Check-in), S. 15 (Force Package), Kap. V (Commit, Fox-Call)"
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021)"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "FAA JO 7110.65 – 2-1-13 Formation Flights, 3-10-12 Overhead Maneuver, 5-10 Radar Approaches"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap3_section_10.html
  - title: "CNATRA P-1211 Carrier Qualification – Marshal Procedures (Case I), Ball Call"
    url: http://navyflightmanuals.tpub.com/P-1211/index.htm
  - title: "DCS A-10C Flight Manual, S. 784–788 (JTAC-Ablauf)"
  - title: "Korea-BEM Vol. 5 (Korean AF TTP 3-3, 2005), Kap. 6 (Luftbetankung; liegt Falcon BMS bei)"
---

## Der Checkride

Jetzt kommt alles zusammen: eine ganze Mission als Lead eines 2-ship, von der Vorbereitung bis zur Landung. Welche Mission
du fliegst, wird gewürfelt – bevorzugt eine, die zu den Flugzeugen in deinem Profil passt:

- **DCA ab Land:** Check auf dem Vorfeld, Ground, Tower und Departure für den Flight, dann AWACS, fence in, Picture, Commit,
  Zielaufteilung und Schuss (Modul E2, Lektion 1 bis 3), Bingo, Abmelden und zurück über den Overhead (Modul 1, Lektion 11).
- **CAS mit JTAC (A-10C):** Check-in beim AWACS, Übergabe an den JTAC, 9-Line mit Readback, Laser und Angriff, Schweigen,
  während Two dran ist, Check-out (Modul E3) – und bei tiefen Wolken nach Hause mit RAPCON und PAR (Modul 5, Lektion 6).
- **BARCAP vom Träger (Hornet, Tomcat):** Katapult ohne Funk, Departure mit Side Number, E-2, ein Declare, das nicht zum
  Schuss führt, und zurück an Bord mit Marshal, Charlie und Ball Call (Modul Z4, Lektion 1 bis 3).
- **Escort mit Tanker (F-16, F-15):** Tanker am Boom vor dem Push (Modul Z3, Lektion 1 und 2), pushing, what state für den
  Flight und zum Schluss knapper Treibstoff (Modul 3, Lektion 2).

Jede Mission beginnt mit der **Vorbereitung**: Frag und Comm Card liegen im **Kneeboard**, und was du dort einträgst, brauchst
du unterwegs wieder. Die Frequenzen stellst du selbst ein, jeder Funkspruch wird getippt.

:::tip
Achte auf die Nahtstellen: Wer dich entlässt, wo du dich abmeldest, wann du den Flight mit push weiterschickst – und wann du
schweigst, weil gerade jemand anderes dran ist.
:::

Als Checkride für den Rang **Mission Commander** läuft die DCA-Mission ohne Hilfen. Durchgefallen ist, wem ein Pflichtteil
fehlt – ein Rufzeichen, ein Readback, ein Brevity-Wort im Gefecht. Der Name des Rangs kommt aus großen Einsätzen: Dort führt
ein Mission Commander das ganze :term[Force Package], mehrere Flights mit gemeinsamem Auftrag (ATP 3-52.4, S. 15). So weit
gehen die Missionen hier nicht – aber wer eine ganze Mission für seinen Flight sauber funkt, hat das Handwerk dafür.

---

::scenario{pick=gm-s1-dca,gm-s2-cas,gm-s3-traeger,gm-s4-tanker}

---

## Merke

:::example
**Eine Mission, sauber gefunkt:** Vorher Frag und Comm Card lesen und die Werte aufs Kneeboard. Am Boden und mit den Lotsen
spricht der Lead für alle. Nach jedem Wechsel push und check, beim AWACS „as fragged“ mit Missionsnummer. Im Auftrag die
Wörter aus Modul E1 bis E3, Z3 und Z4 – und schweigen, wenn andere dran sind. Auf dem Heimweg erst abmelden, dann wechseln,
dann landen.
:::
