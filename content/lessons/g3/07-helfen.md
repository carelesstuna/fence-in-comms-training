---
id: g3-helfen
module: g3
order: 6
title: Anderen helfen
summary: Funksprüche weiterleiten, bei einem fremden Mayday schweigen – oder es weitergeben, wenn niemand antwortet –, einen Notsender auf Guard melden und über einer Absturzstelle bleiben.
minutes: 11
xp: 100
goals:
  - text: "Du gibst Meldungen weiter, wenn einer nicht durchkommt."
    steps: [g3-helfen-build-relay]
  - text: "Du schweigst bei einem fremden Mayday – und gibst es weiter, wenn niemand antwortet."
    steps: [g3-helfen-silence, g3-helfen-build-mayday-relay]
  - text: "Du meldest einen Notsender, den du auf Guard hörst."
    steps: [g3-helfen-build-elt]
sources:
  - title: "ICAO Annex 10, Volume II (7. Ausgabe 2016), 5.2.2.4, 5.2.2.7, 5.2.3.2.3 (Relais), 5.3.1.4, 5.3.2 (Notfunk: Funkstille, Weitergabe, STOP TRANSMITTING, DISTRESS TRAFFIC ENDED)"
  - title: "FAA JO 7110.65 – 2-4-7 Authorized Relays"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_4.html
  - title: "FAA JO 7110.65 – 4-2-2 Clearance Prefix, 4-2-4 Clearance Relay"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap4_section_2.html
  - title: "FAA JO 7110.65 – 10-2-5 Emergency Situations, 10-2-10 Emergency Locator Transmitter (ELT) Signals"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap10_section_2.html
  - title: "FAA AIM 6-3-1 Distress and Urgency Communications"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_3.html
  - title: "FAA AIM 6-2-4 Emergency Locator Transmitter, 6-2-6 Search and Rescue (Observance of Downed Aircraft)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_2.html
  - title: "UK CAA CAP 413 Radiotelephony Manual (Ausgabe 24, 2026), 8.24–8.27 und 8.34 (Relayed Emergency Message, Imposition of Silence)"
    url: https://www.caa.co.uk/data-and-publications/publications/documents/content/cap-413/
  - title: "AFMAN 11-2F-16 Volume 3 (2020, Change 3), 7.12 Search and Rescue (SAR) Procedures"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
---

## Wenn einer nicht durchkommt

Aus Modul 2, Lektion 17 kennst du das **Relais**: Wer hoch fliegt, hört beide Seiten und reicht Meldungen weiter. Die ICAO
sieht das ausdrücklich vor – wer seine Stelle nicht erreicht, nutzt jedes geeignete Relais, und eine Bodenstation darf
andere Flugzeuge bitten, eine Verbindung herzustellen und weiterzugeben (Annex 10, 5.2.2.4.1 und 5.2.2.7.2.1).

Einen festen Wortlaut für das Weitergeben gibt es nicht. Vier Regeln machen es trotzdem sauber:

1. **Die Quelle nennen.** Wessen Meldung ist das? Genau das verlangt die FAA von Lotsen, die etwas weitergeben (JO 7110.65,
   2-4-7).
2. **Wörtlich weitergeben** – nichts weglassen, nichts umformulieren (4-2-4).
3. **Die Quittung zurückreichen.** Erst wenn der Lotse hört, dass seine Anweisung richtig angekommen ist, ist das Relais
   fertig (Annex 10, 5.2.3.2.3).
4. **Kurz bleiben.** Du bist Briefträger, nicht Gesprächspartner.

::call{id=g3-relay}

---

::drill{id=g3-helfen-build-relay}

---

## Ein Mayday, das nicht dir gilt

Hörst du auf deiner Frequenz ein Mayday, hat es **absoluten Vorrang**: Du sendest dort nicht mehr, außer du wirst gebraucht
(Annex 10, 5.3.2.4.1; FAA AIM 6-3-1). Und du hörst weiter zu, bis klar ist, dass geholfen wird (5.3.2.4.2). Antwortet die
gerufene Stelle, führt sie den Notfunk:

::call{id=g3-distress-heard}

„**stop transmitting – mayday**“ dürfen nur zwei sagen: das Flugzeug in Not und die Stelle, die den Notfunk führt (Annex 10,
5.3.2.3). Ist alles vorbei, hebt diese Stelle die Funkstille mit „**distress traffic ended**“ auf (5.3.2.5.3).

**Antwortet niemand**, bist du dran. Dann helfen die anderen, die den Notruf gehört haben (Annex 10, 5.3.1.4; AIM 6-3-1):
Du gibst ihn weiter und sagst klar, dass nicht du in Not bist (Annex 10, 5.3.2.1.1). Warte vorher ein paar Sekunden – die
gerufene Stelle soll zuerst antworten können.

::call{id=g3-mayday-relay}

---

::drill{id=g3-helfen-silence}

---

::drill{id=g3-helfen-build-mayday-relay}

---

## Ein Heulton auf Guard

Ein Notsender (:term[ELT]) springt bei einem Absturz von selbst an. Ältere Geräte senden nur auf 121,5 und 243,0, mit
einem Heulton, der immer wieder von hoch nach tief gleitet. Seit 2009 hören Satelliten diese beiden Frequenzen nicht mehr
ab. Solche Sender findet nur, wer in der Nähe ist: eine Bodenstation oder ein Flugzeug, das Guard mithört (FAA AIM 6-2-4).
Also vielleicht du. Mehr zum Notsender steht auf der Seite [Guard und Notfunk](/wissen/guard-und-notfunk).

Gemeldet wird bei der nächsten Flugsicherungsstelle – meist der, mit der du gerade sprichst –, auf ihrer Frequenz, nicht
auf Guard. Hinein gehört nach
der AIM (6-2-4):

- wo du ihn **zuerst** gehört hast,
- wo du ihn **zuletzt** gehört hast,
- wo er **am stärksten** war,
- deine **Höhe** und die **Frequenz** (121,5 oder 243,0).

Die Positionen nennst du am besten bezogen auf ein Funkfeuer oder einen Platz. Der Lotse gibt sie an die
Rettungsleitstelle weiter und fragt andere Flugzeuge in der Gegend, ob sie das Signal auch hören (JO 7110.65, 10-2-10).

::call{id=g3-elt-report}

---

::drill{id=g3-helfen-build-elt}

---

## Pilot down: über der Stelle bleiben

Steigt jemand in deiner Nähe aus, bist du oft der Erste, der helfen kann – als Augen für die Retter. Die US Air Force gibt
dafür in der F-16-Vorschrift fünf Schritte vor (AFMAN 11-2F-16 V3, 7.12):

1. **Squawk:** Übung abbrechen (:term[KNOCK IT OFF]), :term[IFF] auf Notfall (EMER) – das alarmiert Lotsen, Leitstellen
   und AWACS.
2. **Talk:** Einer übernimmt vor Ort (On Scene Commander) und meldet sofort, was passiert ist und was ihr vorhabt – wenn
   nötig auf Guard.
3. **Mark:** die letzte bekannte Position festhalten (Sicht, TACAN, Navigationssystem) und an die Retter weitergeben.
4. **Separate:** über den Fallschirmen bleiben. Ein Schirm sinkt etwa **1.000 ft pro Minute**.
5. **Bingo:** den eigenen Treibstoff neu rechnen und den Bingo-Wert nicht überfliegen. Kommen besser ausgerüstete Retter,
   übergibst du an sie.

Die FAA rät allen, die aus der Luft ein Wrack sehen, dasselbe: Position möglichst genau bestimmen, nach Überlebenden schauen,
melden und über der Stelle kreisen, bis Hilfe da ist (AIM 6-2-6). Einen festen Wortlaut gibt keine der Quellen vor. So
kann die Meldung klingen:

::call{id=g3-pilot-down}

Wie sich Überlebende ohne Funkgerät mit dir verständigen, zeigt die nächste Karte.

---

::hangar{id=zeichen-am-boden}

---

## Merke

:::example
**Relais:** Quelle nennen, wörtlich weitergeben, die Quittung zurückreichen. **Fremdes Mayday:** schweigen und zuhören;
auf „stop transmitting – mayday“ antwortet man nicht. Antwortet niemand: „mayday, mayday, mayday, *Stelle*, *Rufzeichen*,
relaying mayday from …“ und seine Angaben. **Notsender:** bei der Flugsicherung melden – zuerst gehört, zuletzt gehört, am
stärksten, Höhe, Frequenz. **Pilot down:** Squawk, Talk, Mark, Separate, Bingo – über der Stelle, über dem Schirm, nie über
Bingo hinaus.
:::
