---
id: e4-abgefangen
module: e4
order: 6
title: Selbst abgefangen
summary: Zwei Ziffern vertauscht, eine halbe Stunde Stille, und neben dir fliegt ein Jäger. Was du tust, was du sagst und wem du folgst.
minutes: 14
xp: 140
goals:
  - text: "Du weißt, was du als Abgefangener zuerst tust, und rufst den Jäger auf Guard."
    steps: [e4-abgefangen-reihenfolge, e4-abgefangen-call-guard]
  - text: "Du verlangst Klärung, wenn sich zwei Anweisungen widersprechen, und folgst weiter dem Jäger."
    steps: [e4-abgefangen-call-widerspruch, e4-s3-abgefangen]
  - text: "Du antwortest auch ohne gemeinsame Sprache – mit Zeichen und ICAO-Wörtern."
    steps: [e4-abgefangen-match-zeichen, e4-abgefangen-call-woerter]
sources:
  - title: "ICAO Annex 2, Anhang 2 – Interception of civil aircraft (über AIP Finnland, ENR 1.12)"
    url: https://www.ais.fi/eaip/001-2026_2026_01_22/eAIP/EF-ENR%201.12-en-GB.html
  - title: "EASA SERA.11015 Interception (Fassung der UK CAA)"
    url: https://regulatorylibrary.caa.co.uk/923-2012/Content/Regs/02770_SERA11015_Interception.htm
  - title: "GM2 SERA.11015 – Rufnamen INTERCEPTOR, INTERCEPT CONTROL, INTERCEPTED AIRCRAFT"
    url: https://regulatorylibrary.caa.co.uk/923-2012/Content/SERA%20AMC%20GM/GM2%20SERA%2011015%20Interception.htm
  - title: "FAA Aeronautical Information Manual 5-6-13 und 5-6-14 – Interception Procedures und Signals"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_6.html
  - title: "FAA Safety Team: Intercept Procedures (Merkblatt, 2010)"
    url: https://www.faasafety.gov/files/notices/2010/Oct/Intercept_Procedures.pdf
---

## Da ist einer neben dir

Du überführst einen Jet, Flight Level hoch, Autopilot an. Auf der Frequenz ist es schön ruhig. Zu ruhig: Beim letzten Wechsel
hast du zwei Ziffern vertauscht. Center ruft dich seit einer halben Stunde, und du hörst nichts davon.

Dann schaut links ein Jäger herein und wackelt mit den Flügeln. Du kennst das Zeichen von der anderen Seite (Modul E4,
Lektion 4): **Du bist abgefangen, folge mir.**

Drei Dinge helfen dir jetzt:

- **Folge ihm.** Wackle zurück und flieg seinen Kurs. Damit ist die gefährlichste Frage schon beantwortet: ob du kooperierst.
- **Bleib berechenbar.** Keine schnellen Kurven, keine überraschenden Höhenwechsel, nicht auf ihn zu.
- **Melde dich.** Zuerst dort, wo du sonst mit der Flugsicherung sprichst, dann auf Guard.

:::tip
Diese Regeln der ICAO sind für zivile Flugzeuge geschrieben. Auf einem Überführungsflug hältst du dich genauso daran – der Jäger
weiß ja nicht, wer du bist.
:::

---

::drill{id=e4-abgefangen-reihenfolge}

---

## Dein Anruf

Auf 121,5 sagst du dem Jäger, was er herausfinden soll: wer du bist, wo du bist, was das für ein Flug ist.

::call{id=e4-intercepted-call}

Meldet sich niemand, sendest du dasselbe auf **243,0**. Der Transponder kommt auf **7700**, außer die Flugsicherung sagt dir etwas
anderes – etwa, dass du deinen Code behalten sollst. Was die Codes bedeuten, steht unter
[Squawk, Transponder und IFF](/wissen/squawk-transponder-iff).

---

::drill{id=e4-abgefangen-call-guard}

---

## Zwei Stimmen, zwei Anweisungen

Jetzt hören dich alle, und plötzlich wollen auch alle etwas von dir. Der Jäger sagt links, der Lotse sagt rechts:

::call{id=e4-intercepted-conflict}

Die Regel ist überall gleich: **sofort Klärung verlangen und dabei weiter dem Jäger folgen.** Das gilt für Funksprüche von jeder
anderen Stelle, und es gilt auch, wenn der Jäger nur Zeichen gibt. Die FAA schreibt dazu: bis du ausdrücklich entlassen bist.

Warum der Jäger? Er sitzt neben dir. Dreht er links und du rechts, sieht das für ihn nach Flucht aus.

---

::drill{id=e4-abgefangen-call-widerspruch}

---

## Antworten ohne Sätze

Auch du hast Zeichen, falls der Funk ausfällt:

| Du zeigst | Das heißt |
|---|---|
| Alle Lichter **gleichmäßig** an und aus | Ich kann nicht folgen |
| Alle Lichter **unregelmäßig** blinken | Ich bin in Not |
| Über der Bahn Fahrwerk einfahren, Landelicht blinken, in 1.000 bis 2.000 ft über dem Platz weiter kreisen | Dieser Platz reicht für mich nicht |

Und du hast Wörter, falls die gemeinsame Sprache fehlt – jedes zweimal:

| Du sendest | Klingt wie | Das heißt |
|---|---|---|
| wilco | VILL-ko | Verstanden, mache ich |
| can not | KANN NOTT | Kann ich nicht |
| repeat | ree-PEET | Bitte noch einmal |
| am lost | AM LOSST | Ich weiß nicht, wo ich bin |
| call sign … | KOL SA-IN | Mein Rufzeichen ist … |

„Mayday“ bleibt „mayday“. Für eine Entführung gibt es „hijack“ (HI-JACK) – ob man das in dieser Lage aussprechen kann, ist eine
andere Frage. Das sagt sogar die Fußnote der ICAO.

::call{id=e4-intercepted-words}

**Fertig** bist du, wenn der Jäger steil wegdreht und steigt oder „proceed“ sendet. Wackle noch einmal zum Dank und als
Bestätigung.

---

::drill{id=e4-abgefangen-match-zeichen}

---

::drill{id=e4-abgefangen-call-woerter series}

---

::hangar{id=piper-und-traegergruppe}

---

::scenario{id=e4-s3-abgefangen}

---

## Merke

:::example
**Folgen – Flugsicherung – 121,5 – 243,0 – 7700.** Anruf: interceptor, dein Rufzeichen, Position, Art des Fluges.
**Widerspruch:** „unable, following interceptor, request clarification“ und beim Jäger bleiben. **Lichter** gleichmäßig: kann nicht
folgen; unregelmäßig: Not. Du bleibst dran, bis er dich **entlässt**. Und am besten hörst du Guard immer mit – dann kommt es gar
nicht so weit.
:::

:::sim{sim=dcs}
**Allein:** In der Mission F-16C „Runway Refused“ und im F-14-„Bear Intercept“ sitzt du im Jäger. Selbst abgefangen wirst du nur in
Missionen, die jemand dafür gebaut hat.
**Mit Menschen:** Stell auf dem zweiten Funkgerät Guard ein, bevor du losfliegst.
:::

:::sim{sim=bms}
**Allein:** Dass die KI dich abfängt und auf Guard anspricht, ist nicht beschrieben ⚠. Übe hier das Mithören: COM 1 auf **BOTH** hört
neben deinem Preset auch 243,0.
**Mit Menschen:** Der Abfang klappt nur, wenn vorher feststeht, wer auf welcher Guard-Frequenz ruft.
:::

:::sim{sim=srs}
Auf Servern taucht oft plötzlich ein Mensch neben dir auf. Wackelt er mit den Flügeln, wackle zurück und antworte auf Guard mit
Rufzeichen und Absicht. Willst du selbst jemanden abfangen: anfliegen, dass er dich sieht, wackeln, einmal klar auf Guard rufen und ihm
Zeit lassen. Was danach erlaubt ist, steht im Missionsbriefing.
:::
