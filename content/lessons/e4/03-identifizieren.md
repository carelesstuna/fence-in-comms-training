---
id: e4-identifizieren
module: e4
order: 3
title: Identifizieren und melden
summary: Einer fliegt heran, einer deckt. Du meldest Typ, Nationalität, Bewaffnung und Verhalten – und bleibst dran, wenn die Leitstelle „shadow“ sagt.
minutes: 11
xp: 110
layer: community
goals:
  - text: "Du weißt, was Lead und Two beim Annähern tun und wer schweigt."
    steps: [e4-identifizieren-roles, e4-identifizieren-order, e4-identifizieren-two-silent]
  - text: "Du meldest, wer das Flugzeug ist: Typ, Nationalität, Waffen, Verhalten."
    steps: [e4-identifizieren-build-id, e4-identifizieren-call-id]
  - text: "Du begleitest auf „shadow“ und weißt, wann Waffen tabu sind."
    steps: [e4-identifizieren-call-shadow, e4-identifizieren-weapons]
sources:
  - title: "EASA/UK SERA.11015 mit GM2 – Annäherung in drei Phasen, 300 m, zweites Flugzeug hinten"
    url: https://regulatorylibrary.caa.co.uk/923-2012/Content/SERA%20AMC%20GM/GM2%20SERA%2011015%20Interception.htm
  - title: "FAA Aeronautical Information Manual 5-6-13 – Interception Procedures"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_6.html
  - title: "Bundeswehr: Funkkreis 87 – Wächter des Luftraumes (Rollen in der Alarmrotte)"
    url: https://www.bundeswehr.de/de/mediathek/transkription-funkkreis-87-waechter-des-luftraumes-5207976
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – ID, FLAVOR, SHADOW, EYEBALL, SHOOTER"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Chicagoer Abkommen, Art. 3 bis – keine Waffen gegen zivile Flugzeuge im Flug"
    url: https://www.vestnesis.lv/ta/id/211720
  - title: "Falcon BMS 4.38 Training Manual, Missionen 17A und 17B; Comms & Nav Book, S. 35 (Freigabe nach 30 Sekunden)"
---

## Einer geht hin, einer passt auf

Du hast „tally“. Die Leitstelle will jetzt wissen, wer das ist:

::call{id=e4-id-order as=lead}

Neben einem fremden Flugzeug fliegt nur **einer**: der :term[EYEBALL], meist der Lead. Two bleibt zur Deckung hinten. Tipp die
Positionen an:

::sketch{kind=abfangen}

So läuft es bei einem Verkehrsflugzeug ab (GM2 SERA.11015):

1. **Annähern:** von hinten, ruhig. Der Lead geht links neben das Flugzeug, leicht darüber und davor, zunächst nicht näher als
   **300 Meter**. Two bleibt dahinter und darüber.
2. **Identifizieren:** vorsichtig näher, nur so weit wie nötig, um alles zu erkennen.
3. **Lösen:** flach nach unten vom Flugzeug weg, dann sammelt ihr euch wieder.

Das steigende Wegdrehen aus der Skizze ist etwas anderes. Es ist ein Zeichen und heißt: Du darfst weiterfliegen (Lektion 4).

---

::drill{id=e4-identifizieren-roles}

---

::drill{id=e4-identifizieren-order}

---

## Was du meldest

Die Leitstelle sieht nur einen Punkt. Alles, was sie über den Fremden erfährt, kommt von dir:

::call{id=e4-id-report}

Vier Dinge, immer in derselben Reihenfolge:

- **Typ:** „ID …“. Bei fremden Militärflugzeugen nimmst du den NATO-Namen, etwa „Flanker“.
- **Nationalität:** „flavor …“, so wie du sie am Flugzeug siehst.
- **Bewaffnung:** „armed“ oder „no weapons seen“.
- **Verhalten:** Kurs, Kurven, Reaktion auf dich.

Du meldest, was du **siehst**, nicht, was du vermutest. Kennzeichen liest du nur ab, wenn es sicher geht. Nachts oder in
Wolken reicht der Typ (FAA AIM 5-6-13). ⚠ Ein amtliches Muster für die ganze Meldung ist nicht öffentlich, das hier ist ein
typischer Aufbau.

---

::drill{id=e4-identifizieren-build-id}

---

::drill{id=e4-identifizieren-call-id}

---

## Dranbleiben, schweigen, Waffen aus

Nach der Meldung entscheidet die Leitstelle. Oft sagt sie nur ein Wort: :term[SHADOW]. Folge ihm und bleib dran. Das ist ein
Auftrag, deshalb antwortest du mit „wilco“. Bei einem Militärflugzeug klingt der ganze Austausch so:

::call{id=e4-id-military}

**Wer schweigt?** Two. Auch beim Begleiten redet nur der Lead mit der Leitstelle. Two meldet sich, wenn er etwas sieht, das
der Lead nicht sehen kann.

:::warn
**Waffen sind tabu**, außer zur Selbstverteidigung oder mit Freigabe laut Missionsbriefing. Gegen zivile Flugzeuge im Flug
verbietet sie das Völkerrecht (Chicagoer Abkommen, Art. 3 bis). Dass der andere Raketen trägt, ist kein Angriff. Schalt ihn
auch nicht mit dem Radar auf: Das kann er als Bedrohung verstehen.
:::

---

::drill{id=e4-identifizieren-call-shadow}

---

::drill{id=e4-identifizieren-two-silent}

---

::drill{id=e4-identifizieren-weapons}

---

::hangar{id=acht-stufen}

---

## Merke

:::example
**Einer hin, einer deckt.** Von hinten, links daneben, zunächst 300 Meter Abstand, Two hinten und still. **ID-Meldung:**
Leitstelle – Rufzeichen – ID Typ – flavor Nationalität – armed oder no weapons seen – was er tut. Auf „shadow“ antwortest du
„wilco“ und begleitest. Waffen nur zur Selbstverteidigung oder mit Freigabe.
:::

:::sim{sim=dcs}
**Allein:** Für ID-Meldung und „shadow“ gibt es kein Menü, die Meldung sprichst du für dich. Der KI-Wingman kennt Formation
und Cover Me, aber kein Identifizieren. Der Fremde reagiert nur auf dich, wenn die Mission es vorsieht. **Mit Menschen:** Ein
Mitspieler fliegt den Fremden und verrät vorher nicht, was für ein Flugzeug er nimmt.
:::

:::sim{sim=bms}
**Allein:** In **17B** setzt du dich links neben den Fremden und begleitest ihn nach Seoul, in **17A** identifizierst du vor
dem Schuss. Vorsicht mit dem KI-Wingman: Fragt er, ob er schießen darf, und du antwortest **30 Sekunden** nicht, nimmt er das
als Freigabe (Comms & Nav Book, S. 35). **Mit Menschen** fällt das weg, dort gilt nur das Briefing.
:::

:::sim{sim=srs}
**Allein** bleibt nur die eigene Stimme: SkyEye führt bis zum Kontakt, versteht aber keine ID-Meldung. **Mit Menschen** hört
die Leitstelle deine Meldung und fragt nach, wenn etwas fehlt. Two hört beide Frequenzen mit und schweigt.
:::
