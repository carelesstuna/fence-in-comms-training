---
id: z-traeger-checkride
module: z-traeger
order: 6
title: "Checkride: Zurück an Bord"
summary: Eine ganze Rückkehr zum Träger – bei Tag im Case I als Lead oder nachts im Case III, in der Hornet allein oder in der Tomcat als Crew. Mit Marshal, Readback, Ball Call und einem Anflug, der nicht beim ersten Mal klappt.
minutes: 16
xp: 170
goals:
  - text: "Du meldest dich bei Marshal an und liest die Zuweisung zurück."
    steps: [z-traeger-s1-case1]
  - text: "Du fliegst den Anflug mit Ball Call bis an Bord – auch wenn er nicht gleich klappt."
    steps: [z-traeger-s1-case1]
sources:
  - title: "CNATRA P-1211 Carrier Qualification (T-45, 7-01)"
    url: http://navyflightmanuals.tpub.com/P-1211/index.htm
  - title: "NAVEDTRA 14342A Air Traffic Controller, Kap. 11 – Shipboard Operations"
    url: https://navyaviation.tpub.com/14342A/Aircraft-Recovery-Information-388.html
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – CHARLIE, MOTHER, BINGO"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "DCS Supercarrier Operations Guide – Recovery Operations (liegt DCS bei)"
  - title: "Heatblur F-14 Manual – ICS und Funkgeräte"
    url: https://f14.manuals.heatblur.se/f14ab.html
---

## Der Checkride

Jetzt kommt das ganze Modul zusammen: Ihr kehrt zum Schiff zurück und landet. Was dich erwartet, wird gewürfelt – bevorzugt
passend zu deinem Flugzeug im Profil:

- **Case I bei Tag**, als Lead eines Zweierflights, in Hornet oder Tomcat: Anmeldung bei Marshal (Modul Z4, Lektion 2),
  „see you at ten“, Charlie, ein Break ohne Funk und der Ball Call (Modul Z4, Lektion 3).
- **Case III bei Nacht in der Hornet**: allein im Cockpit – Zuweisung mitschreiben und zurücklesen, auf die Minute
  „commencing“, Approach, platform, Needles und Ball Call (Modul Z4, Lektion 4).
- **Case III bei Nacht in der Tomcat**: zu zweit. Laut Absprache führt der RIO den Funk mit dem Schiff und gibt die Zahlen über
  das Intercom nach vorn; Needles und Ball Call sagt der Pilot. Du sitzt hinten.

In jedem Fall klappt ein Anflug nicht beim ersten Mal – was dann zu tun ist und wann du schweigst, steht in Modul Z4,
Lektion 5. Die Frequenzen findest du im **Kneeboard**. Jeder Funkspruch wird getippt.

:::tip
Ein falscher Readback der Case-III-Zuweisung lässt den Checkride durchfallen – eine falsche Höhe im Stack ist eine Gefahr für
alle darüber und darunter.
:::

---

::scenario{pick=z-traeger-s1-case1,z-traeger-s2-case3-hornet,z-traeger-s3-case3-tomcat}

---

## Merke

:::example
**Zurück an Bord in fünf Sätzen:** Bei Marshal meldet sich, wer den Funk führt – mit Side Number, Position vom Schiff, angels
und Treibstoff. Im Case I „see you at ten“, dann wartet ihr auf Charlie und brecht ohne Funk; im Case III liest du Radial, DME,
angels und Anflugzeit zurück und verlässt den Stack auf die Minute. Im Groove nennt der Ball Call Side Number, Typ, „ball“ und
Treibstoff. Auf den LSO antwortest du mit dem Flugzeug. Wer nicht dran ist – der Wingman, der Pilot oder der RIO –, schweigt.
:::
