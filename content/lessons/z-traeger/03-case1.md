---
id: z-traeger-case1
module: z-traeger
order: 3
title: "Case I: see you at ten, Charlie und der Ball Call"
summary: Bei gutem Wetter über das Schiff – „see you at ten“, der Stack über dem Schiff, Charlie und Delta, ein Break ohne Funk und der Ball Call mit Side Number, Typ und Treibstoff.
minutes: 13
xp: 110
goals:
  - text: "Du meldest „see you at ten“ und antwortest Marshal mit deinem Stand."
    steps: [z-traeger-case1-call-seeyou, z-traeger-case1-call-state]
  - text: "Du verstehst „Charlie“ und „Delta“ und fliegst den Break ohne Funk."
    steps: [z-traeger-case1-charlie, z-traeger-case1-delta, z-traeger-case1-order, z-traeger-case1-break]
  - text: "Du gibst den Ball Call mit Side Number, Typ und Treibstoff."
    steps: [z-traeger-case1-call-ball, z-traeger-case1-build-ball]
sources:
  - title: "CNATRA P-1211 Carrier Qualification (T-45, 7-01) – Marshal Procedures (Case I), Carrier Pattern Entry, Carrier Approach"
    url: http://navyflightmanuals.tpub.com/P-1211/Marshal-Procedures-Case-1-43.htm
  - title: "CNATRA P-1211 – Ball Call"
    url: http://navyflightmanuals.tpub.com/P-1211/Ball-Call-38.htm
  - title: "NAVEDTRA 14342A Air Traffic Controller, Kap. 11 – Port Holding Pattern, Delta, PALS (Beispiel-Ball-Call)"
    url: https://navyaviation.tpub.com/14342A/Delta-Signal-Composition-399.html
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – CHARLIE, DELTA"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "DCS Supercarrier Operations Guide – Case I Recovery, S. 63–68 (liegt DCS bei)"
  - title: "DCS F/A-18C Early Access Guide – Case 1 Carrier Recovery, IFLOLS, Zip Lip (liegt DCS bei)"
  - title: "Heatblur F-14 Manual – Approach Indexer, APC, Special Options (Jester Landing Callouts)"
    url: https://f14.manuals.heatblur.se/f14ab.html
  - title: "Falcon BMS 4.38 Naval Ops, Kap. 4.4.1–4.4.2 (Case I, Call the Ball)"
---

## Gutes Wetter, wenig Worte

**:term[Case I]** gilt am Tag, wenn die Wolken über 3.000 ft liegen und die Sicht über 5 NM reicht (CNATRA P-1211). Dann
kommt der Flight über das Schiff und landet nach einem Break – fast wie der Overhead an Land aus Modul 1, Lektion 11. Nur
ist der Platz hier ein Schiff, die Runde geht **immer links herum**, und gefunkt wird noch weniger.

Fahr über die Skizze oder tippe die Stellen an:

::sketch{kind=traeger-case1}

Der Ablauf im Funk ist kurz: Anmeldung bei Marshal (Modul Z4, Lektion 2), bei 10 NM **„see you at ten“**, dann der Tower.
Im Stack wartet ihr auf **Charlie**. Danach schweigt der Flight – bis jeder im Groove seinen **Ball Call** gibt.

---

::drill{id=z-traeger-case1-which}

---

## See you at ten

Spätestens 10 NM vor dem Schiff soll der Flight auf seiner Höhe für den Stack sein. Sobald der Lead das Schiff sieht,
meldet er es Marshal – mit der Entfernung, die das TACAN zeigt, meist eben „ten“ (CNATRA P-1211). Marshal schickt den Flight
dann zum Tower oder lässt ihn über dem Schiff warten:

::call{id=z-traeger-see-you}

Der **Stack** im Case I liegt **über dem Schiff**: ein Linkskreis, das Schiff auf drei Uhr, nicht weiter als 5 NM. Jeder Flight
hat seine Etage, die unterste ab 2.000 ft, darüber im Abstand von 1.000 ft. Gestiegen wird zwischen Punkt 1 und 3, gesunken
zwischen 3 und 1, geflogen mit sparsamer Leistung (NAVEDTRA 14342A, Port Holding Pattern; DCS Supercarrier Guide S. 65).

---

::drill{id=z-traeger-case1-call-seeyou}

---

::drill{id=z-traeger-case1-call-state}

---

## Charlie, Delta und Spin

Aus dem Stack holt dich der Tower mit **:term[CHARLIE]**: Ihr dürft landen (ATP 1-02.1). In der Navy-Ausbildung heißt das
„Signal Charlie“; der Lead führt den Flight dann zum Initial (CNATRA P-1211). Im DCS-Funkmenü meldet sich der Flight dicht
über dem Schiff „overhead“, und der Tower gibt mit dem aktuellen BRC das Charlie:

::call{id=z-traeger-overhead}

Zwei Wörter solltest du kennen, auch wenn du sie selten hörst:

- **:term[DELTA]** – halten und Treibstoff sparen, etwa weil das Deck nicht frei ist. Mit einer Zahl nennt die Navy die
  Verzögerung in Minuten („Delta six“); im Case I gibt es der Tower (ATP 1-02.1; NAVEDTRA 14342A).
- **Spin** – raus aus dem Break und neu anfangen: Der Lead steigt am Bug in einer Linkskurve auf 1.200 ft, bleibt innerhalb
  3 NM und kommt wieder zum Initial (NAVEDTRA 14342A; CNATRA P-1211).

---

::drill{id=z-traeger-case1-charlie}

---

::drill{id=z-traeger-case1-delta}

---

## Initial, Break und Runde – ohne Funk

Mit Charlie geht es hinunter auf **800 ft** zum **Initial**, 3 NM hinter dem Schiff, parallel zur BRC, knapp rechts am Schiff
vorbei. Vor dem Bug bricht der Lead nach links, jeder folgt **15 bis 20 Sekunden** später – das gibt 40 bis 60 Sekunden zwischen
den Landungen. Im Downwind auf **600 ft**, Fahrwerk, Klappen, Haken. Kommst du nicht bis 4 NM vor dem Schiff zum Break, fliegst
du weiter, steigst auf 1.200 ft und kommst im Bogen zurück zum Initial (DCS Supercarrier Guide S. 66–67).

Und der Funk? **Keiner.** In der Navy-Ausbildung meldet der Lead am Initial dem Tower die Zahl im Flight (CNATRA P-1211). Im
Flottenbetrieb am Tag gilt aber oft :term[Zip Lip] – Funk nur, wenn es sein muss (DCS F/A-18C Guide) –, und auch DCS kennt im
Break keinen Ruf. „Kiss off“ ist dort nur ein Menübefehl, mit dem du KI-Wingmen in den Break schickst.

:::warn
**Nicht im Break funken.** Wer jetzt drückt, blockiert die Frequenz für den, der gerade im Groove ist – und der braucht den
LSO.
:::

---

::drill{id=z-traeger-case1-order}

---

::drill{id=z-traeger-case1-break}

---

## Der Ball Call

Rollst du hinter dem Schiff auf der Mittellinie der schrägen Landebahn aus, bist du im **:term[Groove]**, etwa ¾ NM vor dem
Heck. Jetzt kommt der einzige Funkspruch dieser Runde (CNATRA P-1211):

1. **Side Number**
2. **Typ** – „Hornet“ oder „Tomcat“
3. **„ball“** – du siehst den :term[Meatball]
4. **Treibstoff** in Tausend Pfund, mit einer Nachkommastelle

::call{id=z-traeger-ball}

Mit Typ und Treibstoff weiß das Deck, wie schwer du bist – danach werden die Fangseile eingestellt. **„Roger ball“** heißt:
Der LSO hat dich, du darfst landen, und ab jetzt führt er (DCS Supercarrier Guide, Glossar). Was er dir dann noch sagt, kommt
in der übernächsten Lektion.

:::aircraft{aircraft=fa18}
**F/A-18C:** „Hornet ball“. Das Beispiel im Lotsenhandbuch der Navy lautet „201 Hornet ball, five point three“ (NAVEDTRA
14342A). Fliegst du mit Autothrottle, hängen die Navy-Beispiele „auto“ an,
sonst „manual“ (⚠ Deutung, die Quelle erklärt es nicht). Den richtigen Anstellwinkel zeigt das E-Bracket im HUD; der LSO
sieht ihn an den Anfluglichtern am Bugfahrwerk.
:::

:::aircraft{aircraft=f14}
**F-14:** „Tomcat ball“. Den Ball Call gibt der **Pilot** – er sieht den Ball und fliegt danach. Der RIO hält die Frequenz frei
und hilft im Intercom (Praxis; eure Absprache entscheidet). Die Tomcat darf mit höchstens 54.000 Pfund auf dem Träger landen;
wie viel Treibstoff das je nach Beladung erlaubt, steht als „Max Trap Fuel“ im Heatblur F-14 Manual. Ihre Autothrottle heißt
APC. Den Anstellwinkel zeigen
Indexer und die Anfluglichter am Bugfahrwerk – auch für den LSO.
:::

---

::drill{id=z-traeger-case1-call-ball series}

---

::drill{id=z-traeger-case1-build-ball}

---

::drill{id=z-traeger-case1-f14-who}

---

::drill{id=z-traeger-case1-fa18-auto}

---

::drill{id=z-traeger-case1-dcs}

---

::drill{id=z-traeger-case1-bms}

---

::hangar{id=wind-ueber-deck}

---

## Merke

:::example
**Case I** (Tag, Wolken über 3.000 ft, Sicht über 5 NM): Bei 10 NM Side Number und **„see you at ten“** an Marshal, dann
zum Tower. Im **Stack über dem Schiff** auf eurer Etage warten, bis **Charlie** kommt (**Delta** = halten und Sprit sparen).
Initial in 800 ft, Break nach links **ohne Funk**, Downwind 600 ft. Im Groove der **Ball Call**: Side Number – **Hornet**
oder **Tomcat** – „ball“ – Treibstoff. „Roger ball“ ist deine Landefreigabe.
:::

:::sim{sim=dcs}
Im DCS-Funkmenü der Trägerflugsicherung wählst du **See you at 10**, sobald du innerhalb 10 NM das Schiff siehst; die
Overhead-Meldung innerhalb 3 NM sendet DCS selbst, und im Groove wählst du **Ball** (oder **Clara**, wenn du ihn nicht
siehst). Das Supercarrier Guide zeigt den Case-I-Ball-Call ohne Typ – die Navy-Ausbildung nennt ihn immer; über SRS sagst
du ihn deshalb mit (Supercarrier Guide S. 64–68; CNATRA P-1211). Die Option „Jester Landing Callouts“ lässt den KI-RIO der
F-14 im Anflug helfen (Heatblur F-14 Manual).
:::

:::sim{sim=bms}
Falcon BMS: „Report See You“ an Mother, die schickt dich zum Tower. Charlie gibt es mit neuem BRC, wenn ihr auf 2.000 ft die
Untersten seid. Neu gegenüber der echten Navy: **„Report Overhead Break“** ist Pflicht, sonst bleibt der LSO stumm. Bei etwa
1½ NM meldet sich der LSO mit „Paddles contact“ und „call the ball“; dein Ball Call nennt Rufzeichen und Treibstoff (Naval
Ops, Kap. 4.4.1–4.4.2).
:::
