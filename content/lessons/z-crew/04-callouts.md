---
id: z-crew-callouts
module: z-crew
order: 4
title: Callouts im Flug
summary: Kurs und Entfernung von hinten, „that's us“ bei einer Freigabe, Joker an Bord und im Flight, Fahrt beim Start – und wer fliegt, wenn hinten ein Steuerknüppel ist.
minutes: 12
xp: 100
layer: community
goals:
  - text: "Du gibst Kurs und Entfernung als kurzen Callout und bestätigst ihn."
    steps: [z-crew-callouts-call-steer, z-crew-callouts-call-steer-readback]
  - text: "Du sagst „that's us“ und meldest Joker erst an Bord, dann im Flight."
    steps: [z-crew-callouts-call-thats-us, z-crew-callouts-call-joker, z-crew-callouts-f4-fuel]
  - text: "Du übergibst die Steuerung eindeutig – und weißt, wo es keine Übergabe gibt."
    steps: [z-crew-callouts-f4-takeoff, z-crew-callouts-call-controls, z-crew-callouts-controls-order, z-crew-callouts-nordo, z-crew-callouts-no-stick]
sources:
  - title: "AFMAN 11-2F-16 Volume 3 (2020), Abs. 3.25.2 (Anflüge vom hinteren Sitz), 3.32 (Change of Aircraft Control), 3.33.1 (Joker Fuel)"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – JOKER, BINGO"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Heatblur F-4E Manual (liegt DCS bei), S. 180 (Steuerknüppel in beiden Cockpits), S. 308 (Steuern von hinten, Übergabe), S. 808–809 (Jester: keine Treibstoffanzeige hinten, Start- und Landehilfe), S. 846–847 (Normal Takeoff, Cruise mit Ops Check für beide Sitze), S. 967 (Landing Callouts)"
  - title: "Heatblur F-14 Manual (liegt DCS bei), S. 535 (Iceman), S. 543–545 (Treibstoffanzeige des RIO), S. 1175 (Jester Landing Callouts)"
  - title: "Wikipedia: McDonnell Douglas F-15E Strike Eagle (Steuerknüppel und Gashebel hinten)"
    url: https://en.wikipedia.org/wiki/McDonnell_Douglas_F-15E_Strike_Eagle
  - title: "Wikipedia: Grumman F-14 Tomcat (nur der Pilot hat Flugsteuerung)"
    url: https://en.wikipedia.org/wiki/Grumman_F-14_Tomcat
  - title: "AOPA Pilot, Februar 2024: „Flying Smart – Your airplane“ (Dreischritt-Übergabe in der zivilen Ausbildung)"
    url: https://www.aopa.org/news-and-media/all-news/2024/february/pilot/flying-smart-your-airplane
---

## Ein Callout ist eine Zahl mit Absender

Ein **Callout** ist eine kurze Ansage an Bord, die beiden dasselbe Bild gibt: ein Kurs, eine Entfernung, ein
Treibstoffstand, eine Fahrt. Der eine sieht etwas, der andere braucht es. Gute Callouts haben drei Eigenschaften: **die
Zahl zuerst**, **kein Satz drumherum** – und **eine Antwort**, damit klar ist, dass er angekommen ist.

Eine öffentliche Liste, welche Callouts ein Kampfjet-Zweisitzer kennt, gibt es nicht. Was belegt ist und was Praxis:

| Wann | Beispiel | Woher |
|---|---|---|
| Navigation | „steer 270, 25 miles to waypoint 3“ | Praxis |
| Eine Freigabe galt euch | „that's us – left 090, climb 8 thousand“ | Praxis |
| Treibstoff | „joker“, „bingo“ | Brevity (ATP 1-02.1) |
| Startlauf | Fahrt-Werte aus der Checkliste | Werte belegt, Ansage Praxis |
| Steuerung | „you have the aircraft“ – „I have the aircraft“ | Vorschrift (AFMAN 11-2F-16 V3) |

Den Anfang macht die Navigation. Hinten liegen meist die Wegpunkte, vorn der Steuerknüppel:

::call{id=z-crew-steering}

---

::drill{id=z-crew-callouts-call-steer series}

---

::drill{id=z-crew-callouts-call-steer-readback}

---

## That's us

Auf dem Funk ruft Departure euer Rufzeichen – und vorn kommt nichts. Vielleicht ist der Pilot gerade mit dem Steigflug
beschäftigt, vielleicht hat er das Rufzeichen überhört. Hinten hat mitgehört. Dann gehört **ein kurzer Satz aufs
Intercom**, nicht auf den Funk:

::call{id=z-crew-thats-us}

Den Readback gibt trotzdem vorn – laut Absprache spricht vorn mit den Lotsen. Würde hinten zurücklesen, wüsste vorn
womöglich gar nicht, was gerade freigegeben wurde. Wie der Readback selbst aussieht, steht in Modul 2, Lektion 8.

---

::drill{id=z-crew-callouts-call-thats-us}

---

## Treibstoff – erst an Bord, dann im Flight

:term[JOKER] und :term[BINGO] kennst du aus Modul 4, Lektion 9. An Bord gelten sie genauso. Wer sie zuerst sieht, hängt
vom Muster ab:

:::aircraft{aircraft=f14}
In der **F-14** hat der RIO eine eigene Treibstoffanzeige und prüft sie schon vor dem Anlassen (Heatblur F-14 Manual,
S. 543–545). Hinten kann also mitzählen – und zuerst „joker“ sagen.
:::

:::aircraft{aircraft=f4}
In der **F-4E** hat der WSO **keine** Treibstoffanzeige (Heatblur F-4E Manual, S. 808). Was im Tank ist, erfährt hinten
nur von vorn. Der Ops Check der Reise-Checkliste gilt deshalb für beide Sitze (S. 847) – vorn sagt den Stand an.
:::

::call{id=z-crew-joker}

Eine eigene Quittung an Bord braucht der Funkspruch an den Lead nicht: Hinten hört ihn mit und weiß, dass die Meldung
draußen ist. Und in der F-4E, wo hinten die Anzeige fehlt:

::call{id=z-crew-fuel-check}

---

::drill{id=z-crew-callouts-call-joker}

---

::drill{id=z-crew-callouts-f4-fuel}

---

::hangar{id=flug-173}

---

## Start und Landung

Im Startlauf schauen die Augen vorn nach draußen. Fahrtwerte, an denen etwas passiert, kann hinten ansagen. In der F-4E
stehen sie in der Checkliste: bei **70 Knoten** die Bugradsteuerung aus, bei **80 Knoten** den Knüppel nach hinten
(Heatblur F-4E Manual, S. 846). Die Jester-KI der F-4E sagt beim Start genau solche Werte an (S. 809).

Im Landeanflug kann Jester – in F-4E und F-14 – Höhen ansagen, ähnlich wie in Verkehrsflugzeugen. Das ist eine
Option für die Sim: Echte Phantom-WSOs taten das laut Heatblur nicht (F-4E Manual, S. 967). Was hinten im Anflug wirklich
zählt, steht für die zweisitzige F-16 in der USAF-Vorschrift: Wer nicht fliegt, schaut nach draußen, behält Werte und
Konfiguration im Blick und ist bereit, ein Durchstarten anzusagen oder zu übernehmen (AFMAN 11-2F-16 V3, Abs. 3.25.2).

---

::drill{id=z-crew-callouts-f4-takeoff}

---

## Wer fliegt? Die Übergabe der Steuerung

In F-4E und F-15E gibt es hinten einen Steuerknüppel. Dann muss jederzeit klar sein, **wer fliegt**. Die USAF-Vorschrift
für die zweisitzige F-16 regelt das in zwei Sätzen (AFMAN 11-2F-16 V3, Abs. 3.32):

- Wer abgibt, sagt **„you have the aircraft“**.
- Wer übernimmt, bestätigt **„I have the aircraft“** – erst dann lässt der andere los.
- Wer übernommen hat, behält die Steuerung, bis er sie **genauso** wieder abgibt.

::call{id=z-crew-controls}

Und wenn das Intercom ausfällt? Dann wackelt vorn – sofern vorn gerade nicht fliegt – mit den Flügeln und übernimmt
Steuerung, Funk und Navigation, wenn nichts anderes gebrieft ist (Abs. 3.32).

:::layer{layer=community}
In der zivilen Flugausbildung ist eine dritte Bestätigung üblich: „You have the flight controls“ – „I have the flight
controls“ – „You have the flight controls“. Das ist nicht falsch, steht aber nicht in der USAF-Vorschrift. Dort heißt es
„aircraft“, nicht „flight controls“, und zwei Schritte genügen.
:::

:::aircraft{aircraft=f4}
In der F-4E hat der hintere Knüppel keinen eigenen Kraftsensor. Die Flugregelung arbeitet Eingaben von hinten entgegen –
das Handbuch rät, mit eingeschalteter Flugregelung (AFCS) nicht von hinten zu fliegen und bei der Übergabe im Rollen
vorsichtig zu sein (Heatblur F-4E Manual, S. 308).
:::

:::aircraft{aircraft=f14}
In der F-14 gibt es keine Übergabe: Nur der Pilot hat eine Flugsteuerung. Wechselst du im Einzelspieler nach hinten,
hält die KI „Iceman“ vorn Kurs und Höhe (Heatblur F-14 Manual, S. 535).
:::

---

::drill{id=z-crew-callouts-call-controls}

---

::drill{id=z-crew-callouts-controls-order}

---

::drill{id=z-crew-callouts-nordo}

---

::drill{id=z-crew-callouts-no-stick}

---

## Merke

:::example
**Callout = Zahl zuerst, kein Satz drumherum, mit Antwort.** Navigation von hinten: „steer …“, vorn liest die Zahl
zurück. **„That's us“** gehört aufs Intercom, den Readback gibt, wer laut Absprache mit den Lotsen spricht. **Joker und
bingo** gelten an Bord wie im Funk; der Funkspruch an den Lead ist zugleich die Quittung nach hinten. **Steuerung:**
„you have the aircraft“ – „I have the aircraft“, und wer hat, behält, bis er ausdrücklich abgibt.
:::

:::sim{sim=dcs}
**Jester als Vorbild – und als Ausnahme:** In F-14 und F-4E kann Jester im Anflug Höhen ansagen (in den Optionen
abschaltbar). Die F-4E-KI erinnert vorn außerdem an die Treibstoffkontrolle, weil sie selbst keine Anzeige hat (Heatblur F-4E
Manual, S. 808). Mit einem Menschen hinten sprecht ihr vor dem Flug ab, welche Callouts ihr wollt – und welche nicht.
:::

:::sim{sim=srs}
**Zu zweit über SRS:** Callouts laufen über das Intercom, nie über ein Funkgerät. Wer hinten „that's us“ sagt und dabei
die Taste für das Funkgerät erwischt, macht aus einer Gedächtnisstütze einen falschen Readback.
:::
