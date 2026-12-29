---
id: gm-mission
module: gm
order: 1
title: Eine ganze Mission
summary: Was in der Frag steht, welche Phasen daraus folgen und wo die Nahtstellen liegen – der Fahrplan für die Missionen dieses Moduls.
minutes: 11
xp: 100
goals:
  - text: "Du liest deine Zeile der Frag und weißt, wofür du sie brauchst."
    steps: [gm-mission-match-frag, gm-mission-frag-form, gm-mission-spins]
  - text: "Du kennst die Phasen einer Mission und ihre Nahtstellen."
    steps: [gm-mission-phases, gm-mission-call-push, gm-mission-seam-choice]
sources:
  - title: "Wikipedia: Air tasking order (ATO, Frag, „as fragged“)"
    url: https://en.wikipedia.org/wiki/Air_tasking_order
  - title: "JP 3-56.1 Command and Control for Joint Air Operations (1994), Kap. IV – Joint Air Tasking Cycle"
    url: https://irp.fas.org/doddir/dod/jp3-56_1/3-56_1ch4.htm
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), S. 7–8 (Check-in, SPINS), S. 15 (Force Package)"
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – PUSH, FENCE IN/OUT, RTB, PIGEONS, ABORT"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "FAA Pilot/Controller Glossary – Resume Own Navigation; FAA JO 7110.65 – Frequency Change Approved"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-r.html
  - title: "Falcon BMS 4.38 Comms & Nav Book (4.38.2), S. 45–46 (UHF-Presets, Tactical Net)"
---

## Nichts Neues – alles zusammen

In diesem Modul lernst du kein neues Wort. Eine Mission reiht aneinander, was du schon kannst: Am Boden und beim Start
sprichst du für den Flight (Modul 4, Lektion 7), auf dem Weg in den Einsatz meldest du dich beim AWACS an (Modul E1,
Lektion 2), dort erledigst du den Auftrag – Luftkampf (Modul E2), CAS (Modul E3) oder Tanker (Modul Z3) – und am Ende
landest du an Land (Modul 5) oder auf dem Träger (Modul Z4).

Neu sind nur die **Nahtstellen**: Wann verlässt du eine Stelle, wer gibt dich ab, auf welches Funkgerät wechselst du –
und was nimmst du in die nächste Phase mit?

Wo der Ablauf steht, weißt du aus Modul E1: in deiner Zeile aus der ATO, der :term[Frag]. Lies sie wie einen Fahrplan
(gewürfelt, passend zu deinem Rufzeichen):

::muster{doc=frag}

- **Base** sagt, wo es los- und wieder zurückgeht – Ground, Tower, Departure und auf dem Heimweg Approach und Tower.
- **Control** nennt den AWACS mit Kanal – bei ihm meldest du dich nach dem Abflug an.
- **Tasking** sagt, was in der Mitte passiert: DCA heißt CAP mit dem AWACS, CAS heißt JTAC auf FM.
- **Tanker** ist eine eigene Phase vor oder nach dem Auftrag.
- **Mission** und **IFF** brauchst du beim Check-in und am Transponder, die Zeiten für Start und Push.

Was in ATO, SPINS und SOP sonst noch steht: [Comm Plan, Comm Card und Missionsunterlagen](/wissen/comm-plan-und-missionsunterlagen).

---

::drill{id=gm-mission-match-frag}

---

::hangar{id=ato-ein-tag}

---

## Die Phasen einer Mission

Aus der Frag ergibt sich die Reihenfolge. Für eine Mission ab Land sieht sie so aus:

| Phase | Mit wem | Was du sagst | Gelernt in |
|---|---|---|---|
| Vorbereitung | – | Frag, SPINS und Comm Card lesen, Kneeboard füllen | Modul 2, Lektion 4 |
| Boden | Flight, ATIS, Ground | „check“, Rollfreigabe für den Flight | Modul 4, Lektion 7 |
| Start und Abflug | Tower, Departure | push und check, Readbacks | Modul 2, Lektion 12 und 14 |
| In den Einsatz | Flight, AWACS | push aufs AWACS-Netz, „as fragged“, fence in | Modul E1, Lektion 1 und 2 |
| Auftrag | AWACS, JTAC, Tanker | je nach Tasking | Module E2, E3, Z3 |
| Ende der Arbeit | Flight | joker, bingo, RTB, fence out | Modul 4, Lektion 9; Modul E1, Lektion 1 |
| Rückweg | AWACS | RTB, pigeons | Modul E1, Lektion 2 |
| Landung | Approach, Tower – am Träger Marshal | Erstanruf, Readbacks | Modul 1, Lektion 11; Modul 5, Lektion 6; Modul Z4 |

Hinweg und Rückweg sind Spiegelbilder: Flugsicherung – Einsatz – Flugsicherung. :term[FENCE IN] und :term[FENCE OUT]
rahmen den Einsatzraum ein, das An- und Abmelden beim AWACS den Teil ohne Lotsen.

:::sim{sim=bms}
In Falcon BMS sieht man den Fahrplan an den UHF-Presets: Am Startplatz 2 Ground, 3 Tower, 4 Departure, im Einsatz 6 für das
taktische Netz des Package (AWACS und JTAC), 13 für den Tanker – den gibt es nur, wenn dein Flight laut Frag tankt. Zurück
geht es über 4, 3 und 2 bzw. 7, 8 und 9 an einem anderen Zielplatz. Wer nicht von der Flugsicherung geführt wird, gehört
aufs taktische Netz (Comms & Nav Book 4.38.2, S. 45–46).
:::

:::sim{sim=dcs}
In DCS steht, was die Frag enthält, im Missionsbriefing und auf den Kneeboard-Seiten, die der Missionsersteller beilegt.
Wie vollständig das ist, hängt von der Mission ab – fehlt etwas, frag im Text-Chat des Servers, nicht auf Guard.
:::

---

::drill{id=gm-mission-phases}

---

## Nahtstellen: Wer gibt dich ab?

An jeder Nahtstelle passiert dasselbe in zwei Schritten: Die alte Stelle lässt dich gehen – oder du meldest dich ab. Dann
schickst du den Flight mit :term[PUSH] weiter und prüfst auf der neuen Frequenz mit „check“. Drei Nahtstellen kommen in
fast jeder Mission vor:

- **Flugsicherung → Einsatz:** Departure entlässt dich mit „resume own navigation“ und „frequency change approved“. Erst
  dann darfst du die Frequenz verlassen.
- **AWACS → JTAC:** Der AWACS gibt dich weiter („contact … fox mike“), die Frequenz steht auf der Comm Card (Modul E3,
  Lektion 1).
- **Einsatz → Flugsicherung:** Du meldest dich beim AWACS ab (RTB, pigeons) und schickst den Flight zu Approach – am Träger
  zu Marshal.

So klingt die erste Nahtstelle am Stück – drei Stellen in einem Atemzug:

::call{id=gm-naht-awacs}

Dabei arbeiten zwei Funkgeräte: Die Stelle, mit der du gerade sprichst, liegt auf dem einen, die Flight-Frequenz auf dem
anderen (Modul 4, Lektion 4). In der A-10C kommt für den JTAC das FM-Gerät dazu.

:::layer{layer=community}
Wer eine Stelle verlässt, ohne sich abzumelden, wird dort weiter gesucht: Der AWACS ruft dich, während du schon bei Approach
bist. Deshalb erst abmelden, dann wechseln. Wie die Abmeldung klingt, legt keine Vorschrift fest – „RTB, request pigeons“
ist verbreitete Praxis (Modul E1, Lektion 2).
:::

::call{id=m5-awacs-checkout}

---

::drill{id=gm-mission-call-push}

---

::drill{id=gm-mission-seam-choice}

---

## Was du von Phase zu Phase mitnimmst

Manche Werte brauchst du nicht da, wo du sie liest, sondern eine oder zwei Phasen später. Am besten stehen sie vor dem Start
auf dem Kneeboard:

| Wert | Woher | Wofür |
|---|---|---|
| Missionsnummer | Frag | Check-in beim AWACS |
| Joker und Bingo | Frag oder SOP | Ende der Arbeit, Heimweg |
| Push-Zeit | Frag | „pushing“ an den AWACS |
| ATIS-Buchstabe | ATIS | Ground – bei der Rückkehr neu hören |
| Codename des Bullseye, Abbruch-Codewort, Fence-in-Linie | SPINS | Lagebild, Abbruch, fence in |
| Side Number | Frag bzw. Briefing | Marshal und Ball Call am Träger |

Die SPINS liefern die Regeln, die für alle Flights gleich sind – so ein Auszug sieht etwa so aus:

::muster{doc=spins}

---

::drill{id=gm-mission-frag-form}

---

::drill{id=gm-mission-spins}

---

## Wie die Missionen hier laufen

Die Missionen in diesem Modul sind lange Szenarien. In jeder führst du ein 2-ship, die App spielt Two und alle Stellen:

- **DCA ab Land** (F-16, Hornet, Eagle, Strike Eagle, Tomcat): vom Check auf dem Vorfeld über den AWACS und einen Commit bis
  zum Overhead.
- **CAS mit JTAC** (A-10C): AWACS, JTAC, 9-Line und Angriff, nach Hause bei schlechtem Wetter mit dem Präzisionsradar.
- **BARCAP vom Träger** (Hornet, Tomcat): Katapult ohne Funk, E-2, Declare, Marshal und Ball Call.
- **Escort mit Tanker** (F-16, F-15C, F-15E): Tanker am Boom vor dem Push, Zustand an den AWACS, knapper Treibstoff am Ende.

Welche drankommt, wird gewürfelt – bevorzugt eine, die zu den Flugzeugen in deinem Profil passt. Jede Mission beginnt mit
der **Vorbereitung**: Frag und Comm Card liegen englisch im Kneeboard, wie echte Unterlagen. Was du dort einträgst, brauchst du
später. Die erste Mission beginnt am Boden, die anderen dort, wo es spannend wird; was sich innerhalb einer Mission wiederholt,
steht manchmal nur in der Lage („Two hat sich beim Check gemeldet“) – dann hast du es gemacht.

---

## Merke

:::example
**Eine Mission in fünf Sätzen:** Die Frag ist der Fahrplan – Base, Control, Tasking, Tanker. Hinweg und Rückweg sind
Spiegelbilder: Flugsicherung, Einsatz, Flugsicherung. An jeder Nahtstelle erst gehen lassen oder abmelden, dann push und
check. Missionsnummer, Joker und Bingo, Push-Zeit und Codewörter stehen vor dem Start auf dem Kneeboard. Neu ist kein
Wort – nur die Reihenfolge.
:::
