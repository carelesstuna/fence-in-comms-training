---
id: g2-funkhorizont
module: g2
order: 16
title: "Physik: Funkhorizont und Berge auf der Strecke"
summary: Ab wann dich der Zielplatz hört, warum du Approach hinter einem Kamm verlierst und was dann hilft – höher, zurück oder über ein Relais.
minutes: 8
xp: 80
goals:
  - text: "Du schätzt ab, ab welcher Entfernung und Höhe dich eine Bodenstation hört."
    steps: [g2-funkhorizont-atis, g2-funkhorizont-climb]
  - text: "Du weißt, was hilft, wenn ein Berg den Funk abschattet."
    steps: [m1-l7-mountain, g2-funkhorizont-ridge, g2-funkhorizont-relay]
sources:
  - title: "Telecom Glossary der Alliance for Telecommunications Industry Solutions: Radio horizon range (RHR) – R = 1,23 · (√h₁ + √h₂) in Seemeilen, Höhen in Fuß"
    url: https://glossary.atis.org/glossary/radio-horizon-range-rhr/
  - title: "FAA AIM 4-1-15 – Radar Traffic Information Service (Radar sieht nur in Sichtlinie)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html
  - title: "FAA Pilot/Controller Glossary – REMOTE COMMUNICATIONS AIR/GROUND FACILITY"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-r.html
---

## Ab wann hört dich der Zielplatz?

Aus Modul 1, Lektion 10 kennst du die Merkwerte: Auf **1.000 ft** reicht dein Funk zu einer Antenne am Boden rund
**40 NM**, auf **5.000 ft** rund **90 NM**, auf **10.000 ft** rund **120 NM**. Gezählt wird die Höhe über dem Gelände
dazwischen. Auf der Strecke wird daraus eine ganz praktische Frage: Wann kannst du den Zielplatz hören – und wann hört
er dich?

- **Die ATIS** sendet ständig. Du hörst sie, sobald du über ihren Horizont kommst. Tief unterwegs ist das spät: Auf
  1.000 ft kommt sie erst rund 40 NM vor dem Platz herein, auf 5.000 ft schon viel früher.
- **Der Tower** hört dich ebenso weit – nur ist er dafür gar nicht zuständig. Gerufen wird er rund 15 NM vorher
  (Modul 2, Lektion 16). Wer ihn früher erreichen will, um sich anzumelden, muss hoch genug sein.
- **Die Radarstellen** sehen dich nur in Sichtlinie. Auch das Radar ist Funk: Fliegst du zu tief, verschwindest du vom
  Schirm, und Flight Following endet mit „radar contact lost“.

Bekommst du die ATIS nicht herein, obwohl die Frequenz stimmt, liegt es meist nicht am Gerät: Du bist zu weit weg
oder zu tief. Warte ein paar Meilen oder steig.

---

::drill{id=g2-funkhorizont-atis}

---

::drill{id=g2-funkhorizont-climb}

---

## Berge schatten ab

Der Funkhorizont gilt nicht nur für die gekrümmte Erde, sondern für **alles**, was zwischen den Antennen liegt.
Ein Bergrücken schattet VHF und UHF weitgehend ab. Dahinter entsteht ein **Funkschatten**, und dort kommt kaum etwas
an, auch wenn die Frequenz stimmt, die Modulation passt und die Station nur 20 NM entfernt ist. Ein wenig wird über
den Grat gebeugt, auf FM mehr als auf UHF. Verlassen kannst du dich darauf nicht. Wer im Tal fliegt, hört die
Ansagen vom Platz hinter dem Berg meist nicht, und dort hört ihn ebenso wenig jemand. Am Boden genauso: Wer am Rollhalt
hinter einem Hügel steht, hört den Anflieger nicht.

Auf der Strecke passiert das oft im **Sinkflug**: Eben war Approach noch gut zu lesen, dann sinkst du Richtung
Zielplatz in ein Tal, der Kamm schiebt sich zwischen dich und seine Antenne – und auf einmal rauscht es nur noch.
Deine Rufe kommen genauso wenig an.

:::sim{sim=srs}
SRS kann den Funkschatten nachbilden: Ist auf dem Server **Line of Sight** aktiv, prüft SRS, ob zwischen Sender und
Empfänger Gelände liegt. Wer im Tal funkt, wird dann nicht gehört. Mehr dazu in Modul 1, Lektion 2.
:::

---

::drill{id=m1-l7-mountain}

---

## Was dann hilft

Ein Funkschatten ist kein Funkausfall: Dein Gerät ist in Ordnung, nur der Weg der Welle ist versperrt. Darum hilft
nicht lauter sprechen und nicht öfter rufen, sondern eine andere **Position** oder ein anderer **Weg**:

- **Höher steigen**, bis du über dem Kamm wieder Sichtlinie hast.
- **Zurück**, dorthin, wo du die Stelle eben noch gut gehört hast, und dort erneut rufen.
- **Eine andere Stelle** versuchen, die näher liegt oder auf deiner Seite des Berges steht – etwa schon den Tower.
- **Ein Relais:** Ein anderes Flugzeug, das hoch genug fliegt, hört beide Seiten. Du bittest es, deine Meldung
  weiterzugeben, und es reicht die Antwort zurück. In Sim-Missionen kann das ein AWACS oder ein Tanker sein, weil sie
  hoch fliegen.

Erst wenn nichts davon hilft und du sicher bist, dass dein Gerät nicht mehr sendet, gilt das Verfahren für
Funkausfall – das kommt mit den Notfällen in Modul 3.

---

::drill{id=g2-funkhorizont-ridge}

---

::drill{id=g2-funkhorizont-relay}

---

::hangar{id=antenne-auf-dem-berg}

---

## Merke

:::example
**Auf der Strecke:** 1.000 ft ≈ 40 NM, 5.000 ft ≈ 90 NM, 10.000 ft ≈ 120 NM – über Gelände gezählt. Kommt die ATIS
nicht herein, bist du meist zu weit weg oder zu tief. **Berge** schatten ab, oft im Sinkflug ins Tal. Dann: steigen,
zurück, eine andere Stelle oder ein Relais über ein höheres Flugzeug. Ein Funkschatten ist kein Funkausfall.
:::
