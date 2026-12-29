---
id: z-traeger-case3
module: z-traeger
order: 4
title: "Case III und II: Stack, Commencing, Platform und Needles"
summary: Nachts und bei Wetter aus dem Stack hinter dem Schiff – established, commencing auf die Minute, switch approach, platform, fly bullseye, say needles und der Ball Call bei Dreiviertel Meilen. Dazu der Case II.
minutes: 15
xp: 120
goals:
  - text: "Du kennst den Funk eines Case-III-Anflugs in der richtigen Reihenfolge."
    steps: [z-traeger-case3-order, z-traeger-case3-profile]
  - text: "Du meldest „established“ und „commencing“ auf die Minute."
    steps: [z-traeger-case3-call-established, z-traeger-case3-eat, z-traeger-case3-call-commencing]
  - text: "Du meldest „platform“ und antwortest auf „say needles“."
    steps: [z-traeger-case3-call-checkin, z-traeger-case3-call-platform, z-traeger-case3-needles, z-traeger-case3-needles-meaning, z-traeger-case3-call-ball]
sources:
  - title: "NAVEDTRA 14342A Air Traffic Controller, Kap. 11 – CV-1-Marshal (Tab. 11-11), Platform, 8- und 6-NM-Fix, EAT (Tab. 11-1)"
    url: https://navyaviation.tpub.com/14342A/Table-11-1-Shipboard-Operations-Terms-And-Definitions-Continued-362.html
  - title: "NAVEDTRA 14342A – PALS Modes of Aircraft Control (say needles, concur, fly bullseye)"
    url: https://navyaviation.tpub.com/14342A/Pals-Modes-Of-Aircraft-Control-397.html
  - title: "CNATRA P-1211 Carrier Qualification – Marshal Procedures (Case II), Carrier Pattern (Briefing Guide: platform, see you)"
    url: http://navyflightmanuals.tpub.com/P-1211/Carrier-Pattern-88.htm
  - title: "DCS Supercarrier Operations Guide – Case II und Case III Recovery, S. 74–81 (liegt DCS bei)"
  - title: "DCS F/A-18C Early Access Guide – Instrument Carrier Landing System (liegt DCS bei)"
  - title: "Heatblur F-14 Manual – ARA-63, APN-154, AFCS ACL, Data Link"
    url: https://f14.manuals.heatblur.se/f14ab.html
  - title: "Falcon BMS 4.38 Naval Ops, Kap. 4.4.6 (Case III Recovery)"
---

## Nachts gibt es keinen Break

**:term[Case III]** gilt nachts – immer – und am Tag, wenn die Wolken unter 1.000 ft hängen oder die Sicht unter 5 NM liegt.
Dann fliegt jedes Flugzeug einzeln, nach Instrumenten, aus einem **Stack hinter dem Schiff** gerade hinein. Das ist im Kern
ein Instrumentenanflug wie in Modul 5: eine Warteschleife wie in Modul 5, Lektion 5, und ein Radar, das deinen Endanflug
überwacht, wie beim PAR in Modul 5, Lektion 6. Nur dass der Platz fährt.

Fahr über das Profil oder tippe die Stellen an:

::sketch{kind=traeger-case3}

Den Platz im Stack hast du schon aus der Zuweisung (Modul Z4, Lektion 2): Radial, DME (angels plus 15), Höhe und Anflugzeit.
Jetzt kommt alles danach.

---

::drill{id=z-traeger-case3-order}

---

## In der Warteschleife

Die Warteschleife ist ein **6-Minuten-Racetrack mit Linkskurven**, der Schenkel zum Schiff hin führt über den Warteplatz. Bist du auf Höhe
und Radial angekommen, meldest du es – im DCS-Funkmenü so (Supercarrier Guide S. 76; NAVEDTRA 14342A, Tab. 11-11):

::call{id=z-traeger-established}

Die unterste Etage ist als Nächste dran. Wer über dir kreist, kommt eine Minute nach dir – also ist Pünktlichkeit hier keine
Höflichkeit.

---

::drill{id=z-traeger-case3-call-established}

---

## Commencing – auf die Minute

Deine :term[EAT] ist die Minute, zu der du die Schleife verlässt – **auch ohne weitere Anweisung** (NAVEDTRA 14342A, Tab.
11-1). Zwischen zwei Flugzeugen liegt mindestens eine Minute (DCS Supercarrier Guide). Du meldest den Beginn mit Höhenmesser
und Treibstoff und sinkst mit **4.000 ft pro Minute und 250 kt**:

::call{id=z-traeger-commencing}

Kurz darauf gibt Marshal dich an **Approach** ab. Den Kanal hast du aus der Zuweisung („approach button“). Beim neuen
Lotsen meldest du dich mit Entfernung und Treibstoff (DCS Supercarrier Guide S. 78):

::call{id=z-traeger-switch-approach}

---

::drill{id=z-traeger-case3-eat}

---

::drill{id=z-traeger-case3-call-commencing}

---

::drill{id=z-traeger-case3-call-checkin}

---

## Platform, 1.200 ft und bullseye

Durch **5.000 ft** – normalerweise etwa 20 NM vor dem Schiff – liegt die **:term[Platform]**: Ab hier sinkst du höchstens noch
2.000 ft pro Minute. Bei **8 NM** bist du waagerecht in **1.200 ft** und 250 kt und fängst an, Fahrwerk, Klappen und Haken
auszufahren; bei **6 NM** bist du immer noch auf 1.200 ft, jetzt in Landekonfiguration und auf Anfluggeschwindigkeit
(NAVEDTRA 14342A, Tab. 11-1).

::call{id=z-traeger-platform}

Bist du auf dem Final Bearing, schickt Approach dich auf das Instrumentenlandesystem des Schiffs, das :term[ICLS] – im Funk
„bullseye“. Mit dem BULLSEYE der Luftkampf-Brevity hat das nichts zu tun:

::call{id=z-traeger-bullseye}

---

::drill{id=z-traeger-case3-call-platform}

---

::drill{id=z-traeger-case3-profile}

---

## Say needles

Zwischen etwa 8 und 3,5 NM erfasst dich das Anflugradar des Schiffs, das :term[ACLS], und schickt dir eigene Nadeln ins
Cockpit. Ob Radar und Cockpit dasselbe sehen, prüft Approach mit **„say needles“** (NAVEDTRA 14342A, PALS):

::call{id=z-traeger-needles}

:::warn
**Sag, wohin du fliegen musst – nicht, wo du bist.** Die Nadeln zeigen den Weg: Liegst du zu tief und links, sagen sie
„up and right“. Erst der Gleitpfad, dann der Kurs (DCS Supercarrier Guide S. 80).
:::

Bei etwa 4 NM kommt „approaching glidepath“, du quittierst mit der Side Number. Bei **¾ NM** sagt dir Approach noch einmal,
wo du stehst, und fordert den Ball. Dein Ball Call ist derselbe wie im Case I – mit Typ und Treibstoff:

::call{id=z-traeger-case3-ball}

:::aircraft{aircraft=fa18}
**F/A-18C:** Die ICLS-Nadeln holst du dir am UFC („ILS“, Kanal aus dem Briefing) und am HSI ins HUD (DCS F/A-18C Early Access
Guide). Allein im Cockpit fliegst, funkst und rechnest du selbst – leg dir den Approach-Kanal schon in der Warteschleife auf
das zweite Funkgerät.
:::

:::aircraft{aircraft=f14}
**F-14:** Den ICLS-Kanal stellt der Pilot am ARA-63-Pult vorn ein, die Radarbake APN-154 schaltet der RIO auf ACLS. Das
Schiff kann über den Datenlink Hinweise ins Cockpit schicken – etwa, dass die Landecheckliste fällig ist oder dass ihr
durchstarten sollt (Heatblur F-14 Manual). Die Nadeln liest der Pilot, also beantwortet meist er „say needles“; der RIO
behält Entfernung, Höhe und Uhr im Blick und kann „platform“ melden, wenn ihr es so abgesprochen habt (Praxis).
:::

---

::drill{id=z-traeger-case3-needles series}

---

::drill{id=z-traeger-case3-needles-meaning}

---

::drill{id=z-traeger-case3-call-ball}

---

::drill{id=z-traeger-case3-fa18-icls}

---

::drill{id=z-traeger-case3-f14-who}

---

## Case II – halb und halb

Am Tag mit Wolken zwischen 1.000 und 3.000 ft gilt **Case II**: draußen wie Case III, ab 10 NM wie Case I. Du sinkst wie im
Case III durch die Wolken, meldest dich bei 10 NM mit „see you at ten“, wechselst zum Tower und landest über Break und Runde –
aber ohne den Stack über dem Schiff. Höchstens zwei Flugzeuge fliegen zusammen (DCS Supercarrier Guide S. 74; CNATRA P-1211).
Im Stack bleibt dafür eine Etage frei: Siehst du das Schiff bei 5 NM nicht, wird aus dem Case II ein Case III, und die beiden
trennen sich (NAVEDTRA 14342A, Tab. 11-11).

---

::drill{id=z-traeger-case3-case2}

---

::drill{id=z-traeger-case3-dcs}

---

::hangar{id=acls-und-needles}

---

## Merke

:::example
**Case III** (nachts immer): Warteschleife hinter dem Schiff, **„established angels …, state …“**. Zur Anflugzeit
**„commencing“** mit Höhenmesser und Treibstoff, 4.000 ft/min und 250 kt. **„switch approach“** → **„checking in, … miles,
state …“**. Durch 5.000 ft **„platform“**, ab 8 NM waagerecht in 1.200 ft. Auf dem Final Bearing **„fly bullseye“**. **„say
needles“** → erst Gleitpfad, dann Kurs, **wohin du fliegen musst**. Bei ¾ NM „call the ball“ → Ball Call. **Case II:** draußen
Case III, ab 10 NM Case I.
:::

:::sim{sim=dcs}
Im DCS-Funkmenü wählst du **Established**, **Commencing**, nach „switch approach“ **Check In**, bei 5.000 ft **Platform** und im
Groove **Ball**. Readbacks und kurze Quittungen sendet DCS selbst. Marshal, Approach und Tower teilen sich dort eine Frequenz –
„switch approach“ ist dann nur ein Menüschritt (Supercarrier Guide S. 76–81, 97).
:::

:::sim{sim=bms}
Falcon BMS: Mother führt dich zum Warteplatz (angels plus 15), eine Anflugzeit gibt es nicht – du wartest auf dein „Charlie“.
Dann 4.000 ft/min, bei 5.000 ft „Report Platform“, auf Anweisung zum Tower, waagerecht auf 1.200 ft. Wenn alles passt, sagt
der LSO „Fly the Needles“ (Naval Ops, Kap. 4.4.6).
:::

:::sim{sim=srs}
Mit menschlichem Marshal und Approach über SRS spricht jeder Pilot diese Meldungen selbst – oft auf getrennten Frequenzen. Die
Kanäle stehen im Briefing; der Approach-Kanal kommt in der Zuweisung.
:::
