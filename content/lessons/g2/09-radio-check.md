---
id: g2-radio-check
module: g2
order: 9
title: Radio Check – wie hörst du mich?
summary: Wie du prüfst, ob dein Funkgerät sendet und empfängt, wer in der Antwort zuerst steht – und wie man sagt, wie gut man jemanden hört.
minutes: 6
xp: 40
goals:
  - text: "Du machst einen Radio Check und weißt, wer in der Antwort zuerst steht."
    steps: [m1-l1-anatomy-addressee, m1-l1-who-answers, m1-l1-build-radio-check]
  - text: "Du sagst mit der Lesbarkeitsskala, wie gut du jemanden hörst."
    steps: [m1-l6-radio-check-answer, m1-l6-listen-readability]
sources:
  - title: "ICAO Doc 9432 – Manual of Radiotelephony (Readability Scale)"
  - title: "ICAO Annex 10, Volume II, 5.2.1.8.4 – Lesbarkeitsskala 1 bis 5"
  - title: "ACP 125 – Communication Instructions, Radiotelephone Procedures (LOUD, CLEAR; über Wikipedia)"
  - title: "Wikipedia: Signal strength and readability report"
    url: https://en.wikipedia.org/wiki/Signal_strength_and_readability_report
---

## Radio Check: Wie hörst du mich?

Mit einem **Radio Check** prüfst du, ob dein Funkgerät sendet und empfängt. Auf der Platzfrequenz ohne Tower macht man
das nicht (Modul 1, Lektion 7) – jetzt gibt es eine Stelle, die dir antwortet:

::call{id=m1-radio-check}

**Die Antwort folgt derselben Regel.** Achte auf die Antwort des Towers: Jetzt steht **dein** Rufzeichen vorn. Der
Tower ruft nun dich – also bist du der Adressat. Die Regel „wen – wer – was“ dreht sich nicht um, sie gilt für beide
Seiten. Nach dem ersten Kontakt kürzen Lotsen oft ab und lassen ihren eigenen Namen weg. Du dagegen nennst **immer**
dein Rufzeichen.

:::sim{sim=dcs}
Wenn du in DCS über das Funkmenü (`\` bzw. die F-Tasten) eine Anfrage schickst, spricht dein virtueller Pilot genau
diese Struktur. Hör beim nächsten Flug einmal bewusst darauf.
:::

---

::drill{id=m1-l1-anatomy-addressee}

---

::drill{id=m1-l1-who-answers}

---

::drill{id=m1-l1-build-radio-check}

---

## Lesbarkeit 1 bis 5

Die Antwort auf einen Radio Check ist eine Zahl auf der **Lesbarkeitsskala** von 1 bis 5:

| Stufe | Bedeutung |
|---|---|
| 1 | unlesbar |
| 2 | zeitweise lesbar |
| 3 | lesbar, aber nur mit Mühe |
| 4 | gut lesbar |
| 5 | einwandfrei lesbar |

Woher die Antworten kommen:

- **ICAO:** Du nennst die Stufe, z. B. **„read you five“** (Annex 10 Bd. II, 5.2.1.8.4).
- **Militär:** Üblich ist **„loud and clear“**. Es stammt aus dem militärischen Funkverfahren ACP 125. „loud“ steht
  dort für die Signalstärke, „clear“ für die Lesbarkeit. Weit verbreitet ist es auch außerhalb des Militärs.
- **Slang:** **„five by five“** heißt Lesbarkeit 5 *mal* Signalstärke 5, zwei Skalen in einem Ausdruck.
  :term[Lima Charlie] sind die Anfangsbuchstaben von *loud and clear* im Alphabet.

::call{id=m1-radio-check-readability}

So klingen die Stufen (mehr auf der Seite [Lesbarkeit 1 bis 5 zum Anhören](/wissen/lesbarkeit-zum-anhoeren)):

::call{id=m1-readability-samples}

---

::drill{id=m1-l6-radio-check-answer}

---

::drill{id=m1-l6-listen-readability}

---

## Merke

:::example
**Radio Check:** Lesbarkeit 1–5. ICAO: „read you five“. Militär: „loud and clear“. Slang: „five by five“,
„Lima Charlie“. In der Antwort steht **dein** Rufzeichen vorn – du bist jetzt der Adressat.
:::

:::layer{layer=community}
In vielen Multiplayer-Missionen gehört ein Radio Check vor dem Anlassen dazu. Beim Check im eigenen
Flight („{flightName}, check“) zeigt jede Antwort zugleich, dass Funkgerät, Frequenz und PTT-Taste
stimmen. Wer nicht antwortet, hat meist das falsche Funkgerät gewählt (Modul 1, Lektion 2).
:::

Als Nächstes rollst du mit Ground über einen fremden Platz (Modul 2, Lektion 10).
