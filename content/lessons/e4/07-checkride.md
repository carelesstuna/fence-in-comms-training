---
id: e4-checkride
module: e4
order: 7
title: "Checkride: Alarm"
summary: Ein unbekanntes Flugzeug, ein Alarmstart, eine ganze Mission – an Land mit der Alarmrotte oder vom Träger mit der E-2. Danach geht es in der Sim weiter, allein oder zu mehreren.
minutes: 15
xp: 170
goals:
  - text: "Du gehst vom Alarmstart bis zur ID-Meldung ohne Hilfe durch den Funk."
    steps: [e4-s1-alarmrotte, e4-s2-traeger]
  - text: "Du begleitest, meldest Änderungen und weißt, wann du schweigst."
    steps: [e4-s1-alarmrotte, e4-s2-traeger]
sources:
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – SCRAMBLE, DECLARE, TALLY, ID, SHADOW, SWEET"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "NWP 1-14M The Commander's Handbook on the Law of Naval Operations (2022), 2.7.2 und 4.4"
    url: https://usnwc.libguides.com/ld.php?content_id=66281931
  - title: "ICAO Annex 2, Anhang 2 (über AIP Finnland, ENR 1.12) – Abfangen ziviler Flugzeuge"
    url: https://www.ais.fi/eaip/001-2026_2026_01_22/eAIP/EF-ENR%201.12-en-GB.html
---

## Der Checkride

Der Alarm kommt, und du weißt noch nicht, wohin es geht. Gewürfelt wird, wo du startest – vom Träger aber nur, wenn in deinem
Profil Hornet, Tomcat oder kein Flugzeug steht:

- **An Land:** Alarmrotte, Leitstelle am Boden. Der Luftraum gehört einem Staat – du sprichst den Fremden selbst auf Guard an
  (Modul E4, Lektion 4).
- **Vom Träger:** Die E-2 führt dich über See. Auf Guard spricht das Schiff, nicht du (Modul E4, Lektion 5).

In beiden Fällen führst du eine Rotte und tippst jeden Funkspruch. Die Frequenzen stehen im **Kneeboard**, ebenso die
Einsatzregeln. Wer der Fremde ist und was er vorhat, zeigt sich erst unterwegs.

:::tip
Lies zuerst die Zeile „ROE“ im Kneeboard. Sie sagt dir, was du darfst – und was nicht, egal wie verdächtig der Fremde aussieht.
:::

---

::scenario{pick=e4-s1-alarmrotte,e4-s2-traeger}

---

## Allein oder zu mehreren weiter üben

Jetzt fehlt nur noch das Gegenüber. Beides lohnt sich:

- **Allein** fliegst du eine fertige Mission und sprichst die Rufe laut mit. In DCS passt „Bear Intercept“ (F-14) oder „Runway
  Refused“ (F-16C), in BMS die Trainingsmission 17B.
- **Zu mehreren** verteilt ihr Rollen: Leitstelle, Schiff, Lead, Two und der Fremde. Zu zweit geht es auch.

Rollenkarten mit Beispielrufen, die Prüfliste vor dem Flug und eine Anleitung für eine eigene DCS-Mission stehen unter
[Abfangen üben – allein und zu mehreren](/wissen/abfangen-ueben).

## Merke

:::example
**Abfangen in fünf Sätzen:** Nach dem Alarmstart meldest du dich, dann fliegst du, was die Leitstelle sagt. Vor allem anderen kommt
**declare**, dann **tally**. Neben dem Fremden meldest du **ID**, Nationalität, Bewaffnung, Verhalten. **„Shadow“** heißt begleiten,
nicht drängen, und jede Änderung meldest du ungefragt. Auf Guard spricht nur einer – an Land oft du, auf See das Schiff.
:::
