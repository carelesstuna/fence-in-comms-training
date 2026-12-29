---
id: g4-boden
module: g4
order: 6
title: Am Boden und beim Start als Flight
summary: Der Lead spricht für alle, die Wingmen hören mit – wer welche Freigabe quittiert, Startintervalle, Abbruch im Startlauf und ein Squawk für den ganzen Flight.
minutes: 9
xp: 90
goals:
  - text: "Du bittest als Lead für den ganzen Flight um die Rollfreigabe."
    steps: [g4-boden-build-taxi]
  - text: "Du weißt, wer im Flight welche Freigabe quittiert – und wann du schweigst."
    steps: [g4-boden-silent-taxi, g4-boden-who-answers]
  - text: "Du kennst den Funk beim Startabbruch und den Squawk für den Flight."
    steps: [m3-l5-abort-call, g4-boden-squawk-match]
sources:
  - title: "AFMAN 11-2F-16 Volume 3 (2020), Abs. 3.5, 3.6.8, 3.30.2, 7.3.1, 7.4.1 – Lineup, Startintervall, Abbruch, Freigaben im Flight"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei) – Freigaben im Formationsflug"
  - title: "FAA JO 7110.65 – 2-1-13 Formation Flights"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_1.html
  - title: "FAA Pilot/Controller Glossary (Formation Flight)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-f.html
  - title: "IVAO Deutschland – Military Phraseology (Community-Dokument: squawk in sequence)"
    url: https://de.ivao.aero/en/special-operations-en/military-aviation/military-phraseology/
---

## Ein Flight, eine Stimme

Am Platz hast du in Modul 2 allein mit Ground und Tower gesprochen. Im Verband ändert sich daran fast nichts – nur
spricht jetzt **einer für alle**. Nach dem Anlassen meldet sich der Flight zuerst auf seiner eigenen Frequenz
(„…, check“ – „Two“, Modul 4, Lektion 6). Dann ruft der Lead Ground, mit seinem eigenen Rufzeichen und der Zahl der
Flugzeuge. Die Wingmen haben dieselbe Ground-Frequenz eingestellt, hören mit und rollen hinterher:

::call{id=g4-flight-taxi}

Warum hören die Wingmen überhaupt mit, wenn sie nichts sagen? Weil sie die Anweisungen kennen müssen: den Rollweg,
das „hold short“, später die Startfreigabe. Wer nur der Nase des Leads folgt, rollt auch in einen Fehler hinterher.

---

::drill{id=g4-boden-build-taxi}

---

::drill{id=g4-boden-silent-taxi}

---

## Wer quittiert die Freigabe?

In USAF-F-16-Verbänden bestätigt **jeder** im Flight die erste ATC-Freigabe (AFMAN 11-2F-16 V3, Abs.
3.30.2). Gemeint ist die Flugfreigabe vor dem Rollen; das Korea-BEM (2005) sagt es genauso:
Alle im Flight quittieren die Flugfreigabe. Hört ein Wingman die Frequenz nicht mit, gibt der Lead alle
Anweisungen weiter. Spätere Anweisungen quittiert der Flügel nur, wenn der Lead es verlangt. Die Quittung auf
einen Ruf ist bei den Wingmen nur die Nummer („Two“, „Three“).

Eine zweite Regel betrifft den Tower: Freigaben auf die Bahn werden **immer** quittiert, etwa „on to hold“
oder „cleared for takeoff“ (Korea-BEM). **On to hold** ist eine ältere, nicht von der FAA
benutzte Form von „line up and wait“: auf die Bahn rollen und warten.

In den Sims ist das anders: **BMS- und DCS-ATC sprechen nur mit dem Lead**, Readbacks der anderen
erwartet niemand. Wer in einem Verband mit Menschen fliegt, richtet sich nach dem Briefing.

---

::drill{id=g4-boden-who-answers}

---

## Zahlen für den Start im Flight

Für F-16 der US Air Force schreibt die Vorschrift feste Werte vor. Sie gilt nur für diesen Typ, andere Muster und
Einheiten regeln es im Briefing (AFMAN 11-2F-16 V3):

- **Lineup:** zwischen getrennten Elementen mindestens 500 ft, im Element Flügelspitzenabstand (Abs. 3.5).
- **Startintervall:** mindestens 10 Sekunden zwischen Maschinen oder Elementen, 15 Sekunden mit
  Nachbrenner. 20 Sekunden bei :term[Join-up on top] (Formation über den Wolken sammeln) und mit scharfen Luft-Boden-Waffen (nicht gemeint: BDU-33,
  Raketen, 20-mm-Munition) (Abs. 3.6.8).
- **Ausfall vor dem Start:** Der Lead nummeriert den Flight neu, nach dem Start behalten alle ihr
  Rufzeichen (Abs. 7.3.1).
- **Abbruch im Startlauf:** Der Pilot nennt sein Rufzeichen und seine Absicht, soweit möglich. Die
  Nachfolgenden ändern ihren Startlauf oder brechen ab. Fängt das Seil am Pistenende, heißt es „Cable,
  Cable, Cable“, beim Netz „Barrier, Barrier, Barrier“ (Abs. 7.4.1).

---

::drill{id=m3-l5-abort-call}

---

## Ein Squawk für den ganzen Flight

Was ein Transponder und ein Squawk sind, steht auf der Seite [Squawk, Transponder und IFF](/wissen/squawk-transponder-iff).

Für die Flugsicherung ist eine Formation **ein** Verkehr. In einer Standard-Formation bleibt jeder
Wingman höchstens 1 NM seitlich oder hinter dem Lead und höchstens 100 ft darüber oder darunter. Dann
gilt:

- **Nur der Lead** squawkt den zugewiesenen Code und spricht mit dem Lotsen.
- Alle anderen schalten den Transponder auf **standby** („squawk standby“): Das Gerät bleibt an, antwortet
  aber nicht. Sonst zeigt das Radar mehrere Punkte, wo nur einer sein soll. (Mit dem Standardwort
  „standby“ für „warten“ hat das nichts zu tun.)
- Erst wenn der Flight sich aufteilt, bekommt jedes Flugzeug einen eigenen Code und eigene Freigaben.

:::layer{layer=community}
In deutscher Militärpraxis hört man auch „squawk 2431 in sequence“: Jeder stellt den Code plus seine
Position im Flight ein, also 2431, 2432 und so weiter. Das steht so in Community-Unterlagen (IVAO
Deutschland, VATSIM Germany), eine offizielle Quelle dafür fehlt. Was gilt, sagt das Briefing.
:::

:::sim{sim=dcs}
Die KI-Lotsen in DCS werten den Transponder nicht aus. Mit menschlichen Lotsen (z. B. LotATC) zeigt ein
Flight mit nur einem Code ein ruhigeres Radarbild – wie es gemacht wird, legt das Briefing fest.
:::

:::sim{sim=bms}
Auch die BMS-KI achtet nicht darauf, wer squawkt. Im Verband mit Menschen gilt das Briefing.
:::

---

::drill{id=g4-boden-squawk-match}

---

::hangar{id=ein-punkt-auf-dem-schirm}

---

## Merke

:::example
**Am Boden spricht der Lead für alle:** eigenes Rufzeichen, „flight of …“, er liest zurück. Die Wingmen hören auf
derselben Frequenz mit und schweigen – außer beim Check des Leads und (USAF) bei der ersten Freigabe. Gestartet wird
mit Abstand nach Briefing (F-16: mindestens 10 Sekunden). Im Verband squawkt nur der Lead, die anderen stehen auf
standby.
:::

:::layer{layer=community}
Wie ein Flight startet – einzeln mit Abstand, als Paar nebeneinander oder alle vier im Intervall
(Richtwerte aus der F-16-Vorschrift siehe oben) – legt der Lead im Briefing fest. Auf der Bahn kommt dann oft nur noch ein kurzes
Kommando des Leads oder ein Handzeichen. Das ist Staffelpraxis und unterscheidet sich je nach Einheit.
:::
