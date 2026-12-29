---
id: e4-scramble
module: e4
order: 2
title: Alarmstart
summary: Die Sirene geht. Du schreibst den Befehl mit, antwortest, meldest dich nach dem Start und lässt dich bis zum Sichtkontakt führen.
minutes: 11
xp: 100
layer: community
goals:
  - text: "Du schreibst einen Scramble-Befehl mit und antwortest darauf."
    steps: [e4-scramble-form, e4-scramble-call-answer]
  - text: "Du meldest dich nach dem Start bei der Leitstelle."
    steps: [e4-scramble-call-airborne]
  - text: "Du lässt dich zum Ziel führen und meldest „tally“ oder „no joy“."
    steps: [e4-scramble-sequence, e4-scramble-build-declare, e4-scramble-call-tally]
sources:
  - title: "Bundeswehr: Alarmstart an der Ostsee – die QRA fliegt von Laage aus (2020; Alpha und Tango Scramble, 15 Minuten, Authentifizierung)"
    url: https://www.bundeswehr.de/de/organisation/luftwaffe/aktuelles/alarmstart-an-der-ostsee-qra-fliegt-von-laage-aus-1857270
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – SCRAMBLE, VECTOR, ANGELS, BUSTER, GATE, LINER, TALLY, NO JOY"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), S. 22–26 (BRAA) und S. 50–52 (Declare, Bogey Dope)"
  - title: "WISEArchive: Scramble, Scramble, Scramble – Erinnerungen eines RAF-Offiziers 1979–2000 (Aufbau des Befehls, Zeitzeuge)"
    url: https://www.wisearchive.co.uk/story/scramble-scramble-scramble-raf-officer-1979-2000/
  - title: "DCS F-14 Missionen (HB Tomcat Bear Intercept); DCS F-16C Quick Start (Persian Gulf – Runway Refused)"
  - title: "Falcon BMS 4.38 Training Manual, Mission 17B (S. 267–277); Comms & Nav Book, S. 46–49"
---

## Die Sirene

Zwei Jäger stehen in der Halle, betankt und bewaffnet. Die Piloten warten gleich nebenan, rund um die Uhr. Dann geht die
Sirene. Spätestens **15 Minuten** danach sollen beide in der Luft sein, das ist die Vorgabe der NATO. Oft geht es viel
schneller.

Während du anschnallst, kommt über die Alarmleitung der Befehl:

::call{id=e4-scramble-order}

Er ist kurz, weil du im ersten Moment nur vier Dinge brauchst: **wohin, wie hoch, wie schnell, bei wem melden.** Um wen es
geht, erfährst du in der Luft. ⚠ Ein amtliches Muster für diesen Befehl ist nicht öffentlich. Die Reihenfolge hier folgt
Berichten von früheren Alarmpiloten, die Wörter stehen in der ATP 1-02.1.

:::tip
Ernstfall oder Übung? Die Bundeswehr unterscheidet **Alpha Scramble** (Ernstfall) und **Tango Scramble** (Übung). Der Ablauf
ist derselbe.
:::

---

::drill{id=e4-scramble-form}

---

::drill{id=e4-scramble-call-answer}

---

## Der erste Ruf in der Luft

Fahrwerk drin, Frequenz gewechselt. Die Leitstelle sieht jetzt zwei neue Punkte am Flugplatz. Mit deiner Meldung weiß sie,
dass ihr das seid:

::call{id=e4-airborne}

Achte auf die zwei Kurse. Der Kurs aus dem Scramble-Befehl war grob, er sollte euch nur schnell in die richtige Richtung
bringen. Jetzt kommt der **Abfangkurs**. Er zeigt meist nicht auf den Fremden, sondern dorthin, wo er gleich sein wird.

In echt weist sich die Rotte hier noch mit einem Code aus, damit niemand Fremdes die Leitstelle täuscht. In den Sims lassen
fast alle das weg.

---

::drill{id=e4-scramble-call-airborne}

---

::drill{id=e4-scramble-sequence}

---

## Vom Radar zu den Augen

Der Weg zum Fremden hat drei Stufen, und in jeder hast du ein Wort:

1. **Du hast ihn noch nicht auf dem Radar:** :term[BOGEY DOPE]. Die Leitstelle nennt dir BRAA.
2. **Er steht auf deinem Radar:** :term[DECLARE] mit Position und Höhe. Ist er immer noch „bogey“, fliegst du weiter hin.
3. **Du bist auf wenige Meilen heran:** hinausschauen. :term[TALLY], wenn du ihn siehst, :term[NO JOY], wenn nicht.

::call{id=e4-tally}

„Tally“ gilt nur für **Fremde**. Siehst du deinen Two, heißt es :term[VISUAL]. Wer das verwechselt, meldet der Leitstelle, er
habe den Falschen gefunden.

---

::drill{id=e4-scramble-build-declare}

---

::drill{id=e4-scramble-call-tally}

---

::hangar{id=alarmrotte-2023}

---

## Merke

:::example
**Befehl:** scramble – vector – angels – buster – Frequenz. Mitschreiben, mit dem Rufzeichen antworten. **In der Luft:**
Leitstelle – Rufzeichen – airborne – flight of two – passing angels … **Zum Ziel:** bogey dope (wo?), declare (wer?), tally
oder no joy (sehe ich ihn?).
:::

:::sim{sim=dcs}
**Allein:** Am besten passt die F-14-Mission **„Bear Intercept“**: Alarmstart vom Träger, Tu-142 finden, begleiten. Mit der
F-16C geht der Quick Start **„Runway Refused“** (Persischer Golf). Einen gesprochenen Scramble-Befehl gibt nur die Mission
selbst, im AWACS-Menü (**F7**) steht keiner. **Mit Menschen:** „Bear Intercept“ gibt es auch für mehrere.
:::

:::sim{sim=bms}
**Allein:** Trainingsmission **17B** („IFF – Intercept“): Seoul GCI führt dich zu einem möglichen Überläufer (Training Manual,
S. 267–277). In der Kampagne gibt es auch Alarmstarts, aber „INTERCEPT“ heißt dort **zerstören**, nicht nachsehen. **Mit
Menschen:** Der Lead funkt, die Leitstelle spielt ein Mitspieler.
:::

:::sim{sim=srs}
**Allein:** SkyEye führt dich auf DCS-Servern mit VECTOR, BOGEY DOPE und DECLARE bis zum Kontakt. Einen Scramble kennt es
nicht. **Mit Menschen:** Die Leitstelle liest den Befehl auf einer verabredeten Frequenz vor, danach wechselt ihr auf ihre
Führungsfrequenz. So übt ihr auch das Mitschreiben.
:::
