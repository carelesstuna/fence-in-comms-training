---
id: der-notch
title: Der Notch – unsichtbar, weil quer
category: physik
era: modern
teaser: Ein modernes Radar sieht Flugzeuge an ihrer Geschwindigkeit. Wer quer zu ihm fliegt, hat für das Radar fast keine – und verschwindet zwischen Bäumen und Bergen.
sources:
  - title: "Wikipedia: Pulse-Doppler radar (Clutter-Filter, Blindgeschwindigkeiten)"
    url: https://en.wikipedia.org/wiki/Pulse-Doppler_radar
  - title: "DCS F-16C Early Access Guide (liegt DCS bei), S. 387–391 (Pulse-Doppler-Radar, Bodenecho-Filter), S. 271 (Chaff gegen Radarlenkung)"
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), S. 45 – NOTCH(ING)"
    url: https://www.alssa.mil/MTTPs/Brevity/
---

Ein Jägerradar, das nach unten schaut, sieht vor allem eins: den **Boden**. Jeder Berg, jeder Wald, jedes Haus wirft ein
Echo zurück – viel stärker als ein kleines Flugzeug. Wie findet das Radar darin ein Ziel?

Über den **Doppler-Effekt**. Ein Echo von etwas, das sich auf das Radar zu oder von ihm weg bewegt, kommt mit leicht
verschobener Frequenz zurück – wie die Sirene, die beim Vorbeifahren tiefer klingt. Ein **Pulse-Doppler-Radar** misst diese
Verschiebung und damit die **Radialgeschwindigkeit**: wie schnell der Abstand wächst oder schrumpft. Das Bodenecho hat (vom
eigenen Flug abgesehen) keine eigene Bewegung. Also filtert das Radar alles heraus, was sich zu wenig bewegt – und übrig
bleiben die Flugzeuge.

**Genau da setzt der Notch an.** Ein Flugzeug, das **quer** zum Radar fliegt, kommt weder näher noch entfernt es sich. Seine
Radialgeschwindigkeit liegt nahe null, so wie die des Bodens. Der Filter wirft es mit den Bodenechos weg – das Flugzeug fällt
für einen Moment aus dem Radarbild, obwohl es noch da ist.

Darum ist NOTCH ein Wort mit Richtung: „notch 230“ heißt, ich fliege Kurs 230, quer zur Bedrohung. Dazu kommt oft
**Chaff**: eine Wolke aus Metallstreifen, die dem Radar ein zweites Echo anbietet. Moderne Radare und Raketen haben
Gegenmittel – ein Notch ist kein Zaubertrick, sondern ein Versuch, Zeit zu gewinnen.

:::tip
Im Funk heißt das für dich: Wer „notch“ ruft, fliegt gerade **nicht** auf den Gegner zu. Für den Wingman ist das die
wichtigste Information – er weiß jetzt, wer angreift und wer ausweicht.
:::
