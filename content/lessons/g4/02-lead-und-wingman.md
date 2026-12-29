---
id: m4-l1
module: g4
order: 2
title: Lead und Wingman – wer spricht, wer bestätigt
summary: Der Lead führt und spricht nach außen, die Wingmen bestätigen mit ihrer Nummer – und jeder darf „knock it off“ rufen.
minutes: 9
xp: 80
goals:
  - text: "Du bestätigst als Wingman nur mit deiner Nummer – und schweigst bei „push“."
    steps: [m4-l1-answer, m4-l1-push-silence, m4-l1-ack-order]
  - text: "Du weißt, wann der Wingman von sich aus funkt."
    steps: [m4-l1-wing-tasks, m4-l1-self-call]
  - text: "Du kannst „knock it off“ rufen und bestätigen."
    steps: [m4-l1-kio-build]
sources:
  - title: "AFMAN 11-2F-16 Vol. 3 (2020), Abs. 3.30 – Funkverfahren im Flight"
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei) – Funkverfahren im Flight"
  - title: "Wikipedia: Multiservice tactical brevity code (ATP 1-02.1, Stand 25.04.2025) – KNOCK IT OFF, PUSH"
    url: https://en.wikipedia.org/wiki/Multiservice_tactical_brevity_code
  - title: "USAF TPS: Flight Test Brevity, Appendix B (KNOCK IT OFF, TERMINATE)"
    url: https://usaftps.github.io/flight-test-brevity/multiservice-codes-applicable-to-flight-test.html
  - title: "ALSSA: Multi-Service Brevity Codes"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Wikipedia: Dowding system"
    url: https://en.wikipedia.org/wiki/Dowding_system
---

## Einer führt, alle hören zu

In Lektion 1 hast du gelernt, wie ein Flight aufgebaut ist: **1-1** ist der Lead, **1-2** sein Wingman,
**1-3** und **1-4** das zweite Element. Jetzt geht es darum, wie dieser Flight miteinander funkt.

Die Arbeitsteilung ist klar:

- **Der Lead** navigiert, entscheidet und spricht **nach außen** – mit AWACS, Flugsicherung oder
  Package. Er spricht für den ganzen Flight.
- **Die Wingmen** halten Position, schauen raus, hören mit und **bestätigen** Anweisungen. Ungefragt
  melden sie sich nur, wenn der Lead etwas wissen muss.

So klingt das Grundmuster. Du spielst zufällig Two, Three oder Four – tippe auf die Teile:

::call{id=m4-lead-directive}

---

## Nur die Nummer

Auf eine Anweisung des Leads antwortet jeder **nur mit seiner Nummer**, immer in der Reihenfolge
**2 – 3 – 4**. Die Nummer heißt: verstanden, wird gemacht. Im Flight ersetzt sie „wilco“.

Warum so knapp? Auf derselben Frequenz hören oft noch andere Flights mit. Vier Mal „roger, :term[fence in],
wilco“ blockiert die Frequenz zehn Sekunden lang. Vier Nummern dauern eine.

Die Nummer ist aber nur die **Antwort auf einen Ruf des Leads**. Wer von sich aus funkt – oder erst
verspätet antwortet –, beginnt mit dem **vollen Flight-Rufzeichen**, z. B. „{two|spoken}, joker“ (der gebriefte Treibstoffstand ist erreicht, mehr in Lektion 9). So
wissen auch andere Flights auf der Frequenz, dass sie nicht gemeint sind. Taktische oder persönliche
Rufzeichen und „man erkennt mich an der Stimme“ gelten dabei nicht.

:::warn
„Roger“ allein ist im Flight die schlechteste Antwort: Der Lead weiß dann nicht einmal, **wer** es
gesagt hat.
:::

:::layer{layer=core}
Dass der Wingman auf einen Lead-Ruf nur mit der Nummer antwortet und jede selbst begonnene Meldung das
volle Flight-Rufzeichen trägt, steht in der USAF-Vorschrift für die F-16 (AFMAN 11-2F-16 V3, Abs. 3.30);
das ältere Korea-BEM (2005) beschreibt es genauso. Die
ATP 1-02.1 regelt dagegen nur die einzelnen Wörter. Im Missionsbriefing kann eine andere Form vereinbart
sein. Die App akzeptiert bei Meldungen von dir beide Formen: das volle Rufzeichen („{two|spoken}, joker“)
und die Kurzform („Two, joker“). Die Kurzform hört man oft, das Korea-BEM nennt sie aber ausdrücklich eine
schlechte Angewohnheit: Wer im kleinen Flight darauf verzichtet, macht es auch im großen Verband falsch.
Gewöhn dir das volle Rufzeichen an.
:::

---

::drill{id=m4-l1-answer}

---

## Die eine Ausnahme: push

Auf **push** antwortet niemand. Laut ATP 1-02.1 ist bei einem Frequenzwechsel keine Bestätigung
nötig. Jeder dreht sofort am Funkgerät, und die Bestätigung ist der **Check** auf der neuen Frequenz.
Im Checkride gilt diese Form. In deiner Mission kann das Briefing eine Bestätigung vereinbaren
(Lektion 5).

::call{id=m4-push-net}

Wer nach „push“ noch „Two“ sagt, kostet Zeit und kann den Check auf dem neuen Netz überlagern – der Lead
dreht im selben Moment am Funkgerät.

---

::drill{id=m4-l1-push-silence}

---

::drill{id=m4-l1-ack-order}

---

## Wenn der Wingman von sich aus funkt

Ungefragt spricht ein Wingman nur, wenn der Lead etwas wissen **muss**. Typische Fälle lernst du in
diesem Modul: Treibstoff (**:term[joker]**, **:term[bingo]**; Lektion 9) und Sichtkontakt (**:term[blind]**, den Freund nicht mehr sehen; Lektion 8). Dafür gilt das **volle
Flight-Rufzeichen**, denn niemand hat dich gerufen. So klingt das:

::call{id=m4-joker}

Der Lead antwortet knapp mit „copy“ und beendet das laufende Ereignis (mehr in Lektion 9). ⚠ „copy“ ist
informell, aber weit verbreitet. Manche Verbände antworten nur mit „One“. Das ist keine belegte Vorgabe,
sondern Praxis nach SOP.

---

::drill{id=m4-l1-wing-tasks}

---

## Knock it off – die Notbremse

**KNOCK IT OFF** heißt laut ATP 1-02.1: Alle Übungs- bzw. Gefechtsmanöver sofort beenden. Im Training
ist das die wichtigste Sicherheitsregel überhaupt. **Jeder** im Flight darf es rufen – und muss es,
wenn er eine Gefahr sieht: zu wenig Abstand, zu niedrig, jemand ist verloren gegangen.

::call{id=m4-kio as=two}

Bestätigt wird mit dem **vollen Rufzeichen** und dem Wort selbst, damit jeder weiß, wer aufgehört
hat. ⚠ Diese Form stammt aus Trainingsregeln der USAF, nicht aus den Brevity-Listen – Details regelt
das Missionsbriefing.

:::tip
Verwechsle es nicht mit **TERMINATE**: Das beendet nur einen einzelnen Gefechtsablauf, die übrige
Übung läuft weiter.
:::

---

::drill{id=m4-l1-self-call}

---

::drill{id=m4-l1-kio-build}

---

::hangar{id=ein-kanal-fuer-ein-geschwader}

---

## Merke

:::example
**Lead führt und spricht nach außen. Wingmen bestätigen nur mit der Nummer – 2, 3, 4.**

Auf push antwortet niemand, der Check auf der neuen Frequenz ist die Bestätigung. Ungefragt spricht
ein Wingman nur, wenn der Lead etwas wissen muss – dann mit dem vollen Flight-Rufzeichen. „Knock it off“
darf jeder rufen – bestätigt wird mit vollem Rufzeichen.
:::

:::sim{sim=dcs}
Die KI-Wingmen in DCS steuerst du über das Funkmenü (**F1** Wingman, **F2** Flight, **F3** zweites
Element). Sie verstehen keine Brevity-Sprache – echte Phraseologie übst du nur mit Menschen über SRS.
:::

:::sim{sim=bms}
In Falcon BMS gibst du Wingman-Befehle über das Funkmenü (Tasten **w**, **e** und **r**). Die Menütexte sind dort die eigentliche BMS-Phraseologie.
:::
