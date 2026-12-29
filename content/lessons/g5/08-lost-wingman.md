---
id: g5-lost-wingman
module: g5
order: 8
title: Lost wingman in den Wolken
summary: "Anschluss verloren: Abstand zuerst, Lead informieren, der Lead gibt seine Werte – je nach Lage wegdrehen, auch im Anflug, dann eine eigene Freigabe und Wiederanschluss nur mit Erlaubnis."
minutes: 11
xp: 100
goals:
  - text: "Du setzt bei verlorenem Anschluss die Prioritäten und informierst den Lead."
    steps: [m4-l7-priorities, m4-l7-call-two, m4-l7-call-lead]
  - text: "Du kommst je nach Lage weg und holst dir eine eigene Freigabe."
    steps: [g5-lost-wingman-cases, g5-lost-wingman-separate, g5-lost-wingman-call-clearance]
  - text: "Du schließt erst mit Erlaubnis wieder an."
    steps: [m4-l7-rejoin]
sources:
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Abs. 7.9 – Lost Wingman (PDF-S. 42–43)"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "FAA JO 7110.65 – 2-1-13 Formation Flights (ein Verkehr, eigener Code beim Aufteilen)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_1.html
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei) – Lost Wingman"
---

## Der Anschluss ist weg

Im Verband durch die Wolken hängt der Wingman eng am Lead – und manchmal ist der Lead plötzlich weg: eine dichte Wolke,
eine harte Kurve, die Sonne. Dann ist der Wingman nahe an einem Flugzeug, das er nicht mehr sieht. Dafür gibt es ein
festes Verfahren, **:term[lost wingman]**. Die USAF-Vorschrift für die F-16 legt die Reihenfolge fest (AFMAN 11-2F-16 V3,
Abs. 7.9):

1. **Sicheren Abstand** (englisch *separation*) zu den anderen Flugzeugen herstellen – Wingman, Tanker, wer
   auch immer in der Nähe fliegt. Erst danach kommt eine eigene Freigabe, die Hindernis- und Verkehrsfreiheit sichert.
2. **Gleichzeitig** auf Instrumente gehen und den **Lead informieren**.
3. Der Lead **bestätigt** und gibt dir **Fluglage, Kurs, Höhe und Geschwindigkeit** durch (Fluglage = die Lage seines
   Flugzeugs im Raum, etwa die Querlage, also die Seitenneigung).
4. **Wiederanschluss nur mit Erlaubnis des Leads.**

Wie das Wegdrehen genau aussieht, hängt von der Lage ab – im Geradeausflug etwa ein Abbiegen mit
15 Grad Querlage für 15 Sekunden und danach wieder Kurs halten. Die anderen Fälle kommen gleich.

:::warn
Fliegen geht vor Funken. Der Ruf ist kurz, und er kommt **gleichzeitig** mit dem Wegdrehen, nicht danach.
:::

---

## Der Funkspruch

Den Wortlaut des Rufs legt die Vorschrift nicht fest. Belegt ist nur, **dass** du den Lead informierst
und **was** er dir durchgibt. Die Form unten ist deshalb Praxis (`community`). Als Two meldest du dich
mit vollem Rufzeichen, denn du funkst von dir aus:

::call{id=m4-lost-wingman}

Der Lead sagt dir seine **Fluglage, seinen Kurs, seine Höhe und seine Geschwindigkeit**. Damit weißt du,
wo er ist und wie er fliegt – auch wenn du ihn nicht siehst.

---

::drill{id=m4-l7-priorities}

---

::drill{id=m4-l7-call-two}

---

::drill{id=m4-l7-call-lead}

---

## Je nach Lage – und danach eine eigene Freigabe

Wie du wegkommst, hängt davon ab, wo du gerade bist (AFMAN 11-2F-16 V3, Abs. 7.9.4 und 7.9.5):

| Lage | Was du tust |
|---|---|
| Geradeausflug, auch im Steig- oder Sinkflug | 15° Querlage für 15 Sekunden vom Lead weg, dann Kurs halten |
| außen in der Kurve | die Kurve für 15 Sekunden umkehren, geradeaus bleiben, bis der Abstand sicher ist |
| innen in der Kurve | kurz Leistung raus, den Lead bitten auszurollen; er kurvt erst weiter, wenn der Abstand sicher ist |
| im Endanflug | kurz wegdrehen, Lead informieren und den **veröffentlichten Fehlanflug** fliegen |
| im Fehlanflug | kurz wegdrehen und **500 Fuß über die Fehlanflughöhe** steigen |
| als Nummer 4 im Vierer | stärker weg – im Geradeausflug 30° für 30 Sekunden; Nummer 4 muss annehmen, dass auch Nummer 3 den Anschluss verloren hat |

In jedem Fall gilt danach: Du fliegst jetzt allein in den Wolken und brauchst eine **eigene Freigabe**. Für die
Flugsicherung war der Flight bisher ein einziger Verkehr mit einem Code (FAA JO 7110.65, 2-1-13) – jetzt bekommst du
einen eigenen. Den Wortlaut der Anfrage legt die Vorschrift nicht fest; so klingt es in der Praxis:

::call{id=g5-lw-clearance}

---

::drill{id=g5-lost-wingman-cases}

---

::drill{id=g5-lost-wingman-separate}

---

::drill{id=g5-lost-wingman-call-clearance}

---

## Wiederanschluss nur mit Freigabe

Hast du wieder eine sichere Lage und siehst den Lead, ist die Versuchung groß, einfach wieder
heranzufliegen. Das ist genau falsch: Der Lead weiß nicht, wo du bist. Erst fragst du, dann bekommst du
die **Freigabe** – oder du bleibst auf Abstand (siehe Funkspruch oben).

:::layer{layer=community}
„Request rejoin“ und „cleared to rejoin“ sind Praxis, keine Einträge der ATP 1-02.1. Belegt ist nur: Der
Lead muss den Wiederanschluss erlauben. Im Vierer geht Nummer 4 davon aus, dass Nummer 3 ebenfalls
getrennt ist.
:::

---

::drill{id=m4-l7-rejoin}

---

::hangar{id=lost-wingman}

---

## Merke

:::example
**Lost wingman:** Abstand zuerst, gleichzeitig auf Instrumente und den Lead informieren. Der Lead gibt Fluglage – Kurs –
Höhe – Geschwindigkeit. Wegdrehen je nach Lage, im Endanflug den Fehlanflug fliegen, im Fehlanflug 500 Fuß darüber.
Danach eine **eigene Freigabe** mit eigenem Code – und Wiederanschluss nur mit Erlaubnis des Leads.
:::

:::sim{sim=dcs}
Die KI-Wingmen in DCS kennen das Verfahren nicht. Üben kannst du es nur mit Menschen über **SRS** – verabrede vorher, wer
wann den Anschluss „verliert“.
:::

:::sim{sim=bms}
Falcon BMS kennt das Verfahren für die KI-Wingmen ebenfalls nicht. Mit menschlichen Piloten über die Voice-Kommunikation
kannst du es üben – mit Absprache vor dem Flug.
:::

Damit hast du alles beisammen, was ein Flight nach Instrumenten braucht. Im Checkride führst du ihn selbst – von der
Freigabe bis zur Landung, und vielleicht verliert dabei auch dein Wingman den Anschluss.
