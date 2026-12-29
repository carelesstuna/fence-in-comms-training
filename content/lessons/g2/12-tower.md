---
id: m3-l5
module: g2
order: 11
title: Tower – line up und Start
summary: Abflugbereit melden, „line up and wait“ von der Startfreigabe unterscheiden und richtig zurücklesen.
minutes: 7
xp: 80
goals:
  - text: "Du unterscheidest „line up and wait“ von der Startfreigabe."
    steps: [m3-l5-match-tower, m3-l5-unsure]
  - text: "Du meldest dich abflugbereit und liest die Startfreigabe zurück."
    steps: [m3-l5-build-ready, m3-l5-build-takeoff-readback, m3-l5-input-takeoff]
sources:
  - title: "FAA JO 7110.65 – 3-9 Departure Procedures"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap3_section_9.html
  - title: "ICAO Doc 4444 (PANS-ATM), 12.3.4 – Phraseologie Abflug (READY FOR DEPARTURE)"
  - title: "SKYbrary: B742 / B741, Tenerife Canary Islands Spain, 1977"
    url: https://skybrary.aero/accidents-and-incidents/b742-b741-tenerife-canary-islands-spain-1977
  - title: "Falcon BMS 4.38 Comms & Nav Book, S. 12, 15–16 – Ready for departure, position and hold"
  - title: "DCS-Warbird-Handbücher (Bf 109 K-4, Fw 190 A-8/D-9, P-51D, P-47D, Spitfire, Mosquito) – ATC-Ablauf"
---

## Der Tower besitzt die Bahn

Am Rollhalt wechselst du von Ground zum **Tower**. Der Tower ist für alles zuständig, was **auf** der
Bahn passiert: Starts, Landungen, Überqueren. Ohne seine ausdrückliche Freigabe rollst du nicht über
die gelben Linien.

Als Lead meldest du den Flight abflugbereit:

::call{id=m3-ready-departure}

**line up and wait** heißt: auf die Bahn rollen, ausrichten – und **warten**. Es ist keine
Startfreigabe. Der Tower nutzt es, um dich schon in Position zu bringen, während noch jemand landet
oder die Bahn verlässt.

---

::drill{id=m3-l5-match-tower}

---

::drill{id=m3-l5-build-ready}

---

## Die Startfreigabe

Nur drei Wörter erlauben dir zu starten: **cleared for takeoff**. Dazu nennt der Tower die Bahn und
meist den Wind. Du liest Bahn und Freigabe zurück:

::call{id=m3-takeoff-clearance}

:::warn
Hast du eine Startfreigabe nicht sicher **dir** zuordnen können – weil sie verstümmelt war, weil ein
ähnliches Rufzeichen auf der Frequenz ist –, dann ist sie keine. Bleib stehen und frag nach.
:::

---

::drill{id=m3-l5-build-takeoff-readback}

---

::drill{id=m3-l5-input-takeoff}

---

::drill{id=m3-l5-unsure}

---

::hangar{id=line-up-and-wait}

---

## Merke

:::example
Am Rollhalt zum Tower: „holding short runway …, ready for departure“. **line up and wait** = rauf
und warten. **cleared for takeoff** = starten. Bahn und Freigabe immer zurücklesen. Wie das im Flight läuft – wer quittiert, mit welchem Abstand gestartet
wird –, kommt in Modul 4, Lektion 7.
:::

:::sim{sim=dcs}
Die KI-Lotsen in DCS geben die Startfreigabe über das Funkmenü (F5 – ATC) und kennen kein „line up
and wait“. Sie vergeben Freigaben manchmal trotz belegter Bahn. Schau beim Start immer selbst nach.
:::

:::era{era=ww2}
In den DCS-Warbirds läuft der Tower über dasselbe Funkmenü (F5 – ATC) wie in den Jets: Anlassen,
Rollen und Start anfragen. Dazu muss das Funkgerät an sein und auf dem Kanal stehen, auf dem laut
Briefing der Tower liegt. Dein Flight (Rotte oder Schwarm) folgt dem Führungsflugzeug.
:::

:::sim{sim=bms}
In BMS heißt der Menüeintrag am Rollhalt genau **„Ready for departure“**. Der Tower antwortet mit
„hold short“, „cleared for takeoff“ – oder mit **„position and hold“**, der alten US-Formulierung für
„line up and wait“. Vorsicht: „position and hold“ und „hold position“ klingen ähnlich, bedeuten aber
„auf die Bahn und warten“ bzw. „stehen bleiben“.
:::
