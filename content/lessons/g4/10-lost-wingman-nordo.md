---
id: m4-l7
module: g4
order: 9
title: Wenn etwas schiefgeht – beide blind, NORDO
summary: "Beide blind, Funk ausgefallen: Wer jetzt führt, wie ihr die Höhen staffelt und wie man sich im Verband ohne Worte verständigt."
minutes: 9
xp: 80
goals:
  - text: "Du weißt, was gilt, wenn beide „blind“ sind, und wer die Höhen staffelt."
    steps: [m4-l7-both-blind, m4-l7-both-blind-who]
  - text: "Du verständigst dich bei Funkausfall im Verband mit Zeichen."
    steps: [m4-l7-nordo-first, m4-l7-nordo-match]
sources:
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Abs. 3.12.2 – Loss of Visual (PDF-S. 20)"
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Abs. 7.6.1 und 7.6.5 – NORDO im Verband und im Anflug (PDF-S. 40–41)"
---

## Beide blind

Im Verband gibt es zwei Dinge, die den Plan sprengen können: Ihr verliert euch gegenseitig aus den Augen, oder jemandes
**Funk fällt aus**. Beide Fälle sind geregelt – du musst sie nicht erfinden, nur kennen. Verliert ein Wingman im engen
Verband in den Wolken den Anschluss, gilt ein eigenes Verfahren, **lost wingman**; das kommt beim Instrumentenflug in
Modul 5, Lektion 8.

In Lektion 8 hast du „blind“ gelernt: ich sehe dich nicht, plus Höhe auf hundert Fuß. Was passiert, wenn
**auch der Lead blind** ist?

Beide rufen „blind“ mit der Höhe. Dann ist der **Lead direktiv**: Er weist Höhen und Flugrichtung zu.
Zwischen den Flugzeugen bleiben mindestens **500 Fuß** (über 5.000 Fuß über Grund **1.000 Fuß**), und
niemand steigt oder sinkt durch die Höhe des anderen. Alle schauen auf ihren Flugweg.

::call{id=m4-blind-both}

Kommt auf einen „blind“-Ruf keine Antwort, dreht der Rufer von der letzten bekannten Position des
anderen weg und steigt oder sinkt bei Bedarf; der Lead übernimmt weitere Maßnahmen. In taktischer
Formation geht die Verantwortung für den Flugweg bei „blind“ oder **padlocked** (Blick fest auf einen
Gegner gerichtet) auf den Lead über, bis der Wingman wieder Sicht bestätigt (AFMAN 11-2F-16 V3,
Abs. 3.12.1–3.12.2). Wird der Anschluss danach neu hergestellt, gilt dasselbe wie beim lost wingman: nur mit
Freigabe des Leads.

---

::drill{id=m4-l7-both-blind}

---

::drill{id=m4-l7-both-blind-who}

---

## NORDO – wenn der Funk schweigt

**:term[NORDO]** heißt „no radio“: Der Sender oder Empfänger ist ausgefallen. Dann nützt dir die ganze
Phraseologie dieses Moduls nichts – du musst dich **ohne Worte** verständlich machen. Das ist ebenfalls
vorgeschrieben (AFMAN 11-2F-16 V3, Abs. 7.6). Ausschlaggebend ist, wo du gerade fliegst:

- **Im engen Verband:** Du manövrierst innerhalb der Grenzen deiner Position (close bzw. route) auffällig, bis
  ein anderer Pilot aufmerksam wird – wer nur sauber Position hält, fällt niemandem auf. Dann gibst du
  **Sichtzeichen**. Die Mission wird beendet, und die NORDO-Maschine wird zum
  Landeplatz geführt – meist mit einem formationsmäßigen Anflug, bei dem sich der Verband erst auf Final auflöst („drop-off“).
- **Nicht im engen Verband:** Du rückst auf etwa **500 Fuß** an ein anderes Flugzeug heran und hältst
  Abstand, bis dieses **mit den Flächen wippt** („wingrock“). Das ist die **Freigabe für dich, anzuschließen**.
  Erst dann schließt du an und gibst deine Zeichen. Bis dahin bist du für deine Abstände selbst
  verantwortlich. Ist bei Bingo noch kein Anschluss gelungen, fliegst du selbstständig zum Landeplatz.
- **Transponder:** Der Code **7600** steht weltweit für Funkausfall – mehr dazu auf der Karte unten.
  Er gehört zur allgemeinen Luftfahrt, nicht zu den hier zitierten F-16-Absätzen. Was sonst bei Funkausfall und im
  Notfall gilt, steht auf der Seite [Guard und Notfunk](/wissen/guard-und-notfunk).
- **Im Anflug:** Willst du am Pistenende ein **Fangseil**, signalisierst du das: Haken ausfahren, wenn du
  im Verband fliegst, bzw. mit dem Landelicht blinken, wenn du allein anfliegst.

:::layer{layer=community}
Wie der Lead das Ganze handhabt, steht im Briefing – das Verfahren gilt ausdrücklich „nach Briefing“.
Wer für die NORDO-Maschine mit der Flugsicherung spricht, regelt in der Praxis der Lead nach Briefing.
Die einzelnen Sichtzeichen stehen in **AFPAM 11-205** und im Flight Information Handbook; sie liegen
nicht im Umfang dieser App. Nachts gibt es für Notlandung, Führungswechsel und Quittung
eigene Lichtzeichen – auch sie stehen dort.
:::

---

::drill{id=m4-l7-nordo-first}

---

::drill{id=m4-l7-nordo-match}

---

::hangar{id=squawk-parrot}

---

## Merke

:::example
**Beide blind:** Der Lead ist direktiv und staffelt die Höhen (500 Fuß, über 5.000 Fuß über Grund 1.000 Fuß), niemand
fliegt durch die Höhe des anderen. **NORDO:** im Verband innerhalb der Positionsgrenzen auffällig manövrieren und
Sichtzeichen geben, sonst auf etwa 500 Fuß anrücken und auf das Wingrock warten. Squawk 7600, Haken oder Landelicht für
das Fangseil. **Wiederanschluss** immer nur mit Freigabe des Leads.
:::

:::sim{sim=dcs}
Die KI-Wingmen in DCS kennen weder die Höhenstaffelung bei „beide blind“ noch NORDO-Zeichen. Üben kannst du das nur mit
Menschen über **SRS** – verabrede vorher, wer wann „funkausfall“ spielt, und nimm den Lead dazu.
:::

:::sim{sim=bms}
Falcon BMS kennt das Verfahren für die KI-Wingmen ebenfalls nicht. Mit menschlichen Piloten über die
Voice-Kommunikation kannst du es üben – mit Absprache vor dem Flug.
:::

:::sim{sim=srs}
Mit echten Mitspielern über SRS lässt sich das Verfahren üben. Vorher absprechen, wer wann einen
Funkausfall spielt; die Zeichen (auffällig manövrieren, Wingrock) gibst du dann im Spiel.
:::
