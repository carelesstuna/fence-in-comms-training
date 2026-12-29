---
id: g1-verkehr
module: g1
order: 8
title: Mit anderem Verkehr sprechen
summary: Andere Piloten nach ihrer Ansage finden, nachfragen mit „say again“, antworten mit „affirm“ oder „negative“ – und warum „roger“ nur „verstanden“ heißt.
minutes: 6
xp: 40
goals:
  - text: "Du findest einen anderen Piloten nach seiner Ansage in der Runde."
    steps: [g1-einflug-tap-hear]
  - text: "Du sprichst mit anderem Verkehr mit „say again“, „affirm“, „negative“ und „standby“."
    steps: [g1-einflug-input-say-again, g1-einflug-confirm-negative, g1-einflug-match-words, g1-einflug-build-correction, g1-einflug-standby]
  - text: "Du weißt, dass „roger“ nur „verstanden“ heißt."
    steps: [g1-einflug-roger]
sources:
  - title: "FAA AC 90-66C – Non-Towered Airport Flight Operations (2023), 9.11.1, 10.1"
    url: https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_90-66C.pdf
  - title: "FAA Pilot/Controller Glossary (Roger, Affirmative, Negative, Say Again, Standby)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/
  - title: "ICAO Annex 10, Volume II, 5.2.1.5.8 – Standard words and phrases"
---

## Mit anderem Verkehr sprechen

Meistens hörst du nur zu. Manchmal musst du aber einen anderen Piloten direkt ansprechen: wenn du etwas nicht
verstanden hast oder er dich etwas fragt. Ohne Tower ist das ausdrücklich erwünscht – wer unsicher ist, soll nachfragen
(AC 90-66C, 10.1). Dann ist sein Rufzeichen der Adressat, deins kommt dahinter.

Dafür gibt es eine Handvoll **Standardwörter** mit genau einer Bedeutung:

| Wort | Bedeutung |
|---|---|
| **affirm** / **affirmative** | Ja. „affirm“ ist die ICAO-Form, „affirmative“ sagen die FAA und das US-Militär – beides wird verstanden. |
| **negative** | Nein – danach das Richtige. |
| **say again** | Bitte wiederholen – am besten mit dem fehlenden Teil: „say again position“. Nie „repeat“. |
| **say position** | Wo bist du? |
| **correction** | Ich habe mich versprochen, richtig ist … |
| **standby** | Moment, ich melde mich gleich. Weder ja noch nein – du schuldest danach eine Antwort. |
| **roger** | Verstanden – mehr nicht. Kein Ja und keine Zusage, etwas zu tun. |

So klingt „say again“ mit einem anderen Piloten in der Runde:

::call{id=g1-say-again-position}

Und so beantwortest du eine Frage mit „affirm“:

::call{id=g1-confirm-runway}

:::warn
Sag **niemals „repeat“**. In der Feuerunterstützung von Artillerie und Marine heißt „repeat“: dieselbe Salve noch
einmal abfeuern.
:::

Siehst du den anderen, sagst du „**traffic in sight**“. Weitere Standardwörter – vor allem „wilco“ und „unable“ –
kommen mit den Lotsen in Modul 2, Lektion 7.

---

::drill{id=g1-einflug-tap-hear series}

---

::drill{id=g1-einflug-input-say-again}

---

::drill{id=g1-einflug-confirm-negative}

---

::drill{id=g1-einflug-match-words}

---

::drill{id=g1-einflug-build-correction}

---

::drill{id=g1-einflug-roger}

---

::drill{id=g1-einflug-standby}

---

## Merke

:::example
**Andere finden:** Wo jemand ist, sagt seine Ansage – Abschnitt der Runde oder Entfernung und Richtung vom Platz.

**Mit anderen sprechen:** sein Rufzeichen zuerst, deins dahinter. affirm, negative, say again (nie repeat),
correction, standby – und roger heißt nur „verstanden“.
:::
