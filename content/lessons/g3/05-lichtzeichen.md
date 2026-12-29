---
id: g3-lichtzeichen
module: g3
order: 5
title: Lichtzeichen – landen ohne Funk
summary: Die Lichtkanone des Towers in der Luft und am Boden, der Anflug auf einen Platz mit Tower ohne Funk – und wie du ein Lichtzeichen quittierst.
minutes: 7
xp: 50
goals:
  - text: "Du verstehst die Lichtzeichen des Towers in der Luft und am Boden."
    steps: [g3-funkausfall-match-air, g3-funkausfall-match-ground, g3-funkausfall-final-red]
  - text: "Du fliegst ohne Funk einen Platz mit Tower an und landest erst mit grünem Dauerlicht."
    steps: [g3-funkausfall-order, g3-funkausfall-final-red]
sources:
  - title: "FAA AIM 4-2-13 – Communications with Tower when Aircraft Transmitter or Receiver or Both are Inoperative"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_2.html
  - title: "FAA AIM 4-3-13 – Traffic Control Light Signals (Tabelle Airport Traffic Control Tower Light Gun Signals)"
    url: https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html
  - title: "FAA JO 7110.65 – 3-2-1 Light Signals, 3-2-2 Warning Signal, 3-2-3 Receiver-Only Acknowledgment"
    url: https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap3_section_2.html
  - title: "FAA Pilot/Controller Glossary – TRANSMITTING IN THE BLIND, LIGHT GUN"
    url: https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/
  - title: "SERA (Verordnung (EU) Nr. 923/2012), Anlage 1, Abschnitt 3 – Signale für den Flugplatzverkehr (übernimmt ICAO Annex 2, Appendix 1; Wortlaut bei der UK CAA)"
    url: https://regulatorylibrary.caa.co.uk/923-2012/Content/Regs/03820_3._SIGNALS_FOR_AERODROME_TRAFFIC.htm
  - title: "DCS User Manual (liegt DCS bei, Ordner Doc) – Trigger-Aktion SIGNAL FLARE im Missionseditor"
---

## Die Lichtkanone

Bleibt nur noch Licht. Der Tower hat dafür eine **Lichtkanone** (*light gun*): einen Handscheinwerfer mit engem Strahl in
Grün, Rot oder Weiß, als Dauerlicht oder blinkend (FAA Pilot/Controller Glossary). Der Lotse richtet ihn auf genau ein
Flugzeug. Damit kann er nur **erlauben oder verbieten**, was du erkennbar vorhast – erklären kann er nichts (AIM 4-3-13).
Und er erreicht dich nur, wenn du gerade zum Tower schaust.

Probier die Signale aus, in der Luft und am Boden:

::sketch{kind=light-signals}

| Signal | In der Luft | Am Boden |
|---|---|---|
| Grün, Dauerlicht | Landung frei | Start frei |
| Grün, blinkend | zur Landung zurückkommen, grünes Dauerlicht folgt | Rollen frei |
| Rot, Dauerlicht | anderen Verkehr vorlassen und weiter kreisen | Halt |
| Rot, blinkend | Platz nicht sicher – nicht landen | runter von der Piste, die in Benutzung ist |
| Weiß, blinkend | bei der FAA nicht vorgesehen | zurück zum Ausgangspunkt am Platz |
| Rot und Grün im Wechsel | äußerste Vorsicht | äußerste Vorsicht |

Rot und Grün im Wechsel ist die **allgemeine Warnung**, etwa bei Kollisionsgefahr oder einem technischen Problem, das du
selbst nicht bemerkt hast. Sie verbietet nichts, danach kann jedes andere Signal folgen (FAA JO 7110.65 3-2-2).

:::tip
So behältst du es: In der Luft heißt Grün landen (Dauerlicht) oder wiederkommen (blinkend), Rot warten (Dauerlicht) oder
nicht hier (blinkend). Am Boden ist Grün blinkend schon das Rollen, erst grünes Dauerlicht der Start.
:::

---

::drill{id=g3-funkausfall-match-air}

---

::drill{id=g3-funkausfall-match-ground}

---

## Ankunft ohne Funk

So fliegst du ohne Funk einen Platz mit Tower an (FAA AIM 4-2-13):

1. **Draußen bleiben** – außerhalb oder oberhalb des Tower-Luftraums, bis du weißt, in welche Richtung gelandet wird und
   wie die Runde läuft: Windsack, andere Flugzeuge, Seite der Runde.
2. **Normal einfliegen**, wie in Modul 1, Lektion 8 (Von außen dazukommen), und ab dann **den Tower im Blick behalten**.
   Geht nur dein Empfänger nicht, meldest du dich dabei blind.
3. **Landen erst mit grünem Dauerlicht.** Kommt keins, gilt dasselbe wie mit Funk: ohne Freigabe keine Landung (Modul 2,
   Lektion 16). Also noch eine Runde, und weiter zum Tower schauen.
4. **Quittieren:** bei Tag mit den Flächen wackeln, nachts mit den Lichtern blinken.

An welcher Stelle der Runde das Licht kommt, legt keine Vorschrift fest – der Lotse gibt es, wenn es passt. Fahr über das
Schema: Die Kärtchen zeigen, was die anderen an jeder Stelle mit dem Tower funken. Du hörst davon nichts, aber der Ablauf
ist derselbe, und der Tower rechnet dich genauso in die Reihenfolge ein.

::pattern{variant=rect atc=tower pos=downwind annotate}

Fällt der Funk erst nach dem Losrollen aus, schaust du ebenso zum Tower (AIM 4-2-13) – für dich gelten dann die
Bedeutungen am Boden. Nachts machst du dich bemerkbar, indem du neben der Piste mit eingeschaltetem Landelicht so stehen
bleibst, dass der Tower es sieht (AIM 4-3-13).

:::tip
**ICAO:** Nach ICAO (in Europa als SERA übernommen) ist fast alles gleich. Die Unterschiede: Im Queranflug und Endanflug
wackelst du nicht mit den Flächen, und nachts blinkst du die Lichter zweimal. Weiß blinkend heißt dort auch in der Luft
etwas: hier landen und zum Vorfeld rollen – die Freigaben folgen. Dazu kommt eine rote Leuchtkugel für „vorerst nicht
landen“. Rot und Grün im Wechsel steht nicht in der ICAO-Liste.
:::

---

::drill{id=g3-funkausfall-final-red}

---

::drill{id=g3-funkausfall-order}

---

::hangar{id=lichtkanone}

---

## Merke

:::example
**Lichtzeichen:** Grünes Dauerlicht = in der Luft landen, am Boden starten. Grün blinkend = zurückkommen bzw. rollen.
Rotes Dauerlicht = weiter kreisen bzw. halt, rot blinkend = nicht hier bzw. runter von der Piste. **Am Platz:** draußen
warten, bis du den Verkehrsfluss kennst, normal in die Runde, zum Tower schauen. Quittung: Flächen wackeln, nachts
Lichter blinken.
:::

:::sim{sim=dcs}
In den Handbüchern von DCS kommt ein Tower mit Lichtzeichen nicht vor – rechne nicht damit, dass dir ein KI-Lotse Licht
gibt ⚠. Der Missionsbau kann aber über die Trigger-Aktion **SIGNAL FLARE** Leuchtkugeln in einer wählbaren Farbe
abschießen lassen. Was sie in einer Mission bedeuten, steht dann im Missionsbriefing.
:::

:::sim{sim=bms}
Auch in den Handbüchern von Falcon BMS steht kein Verfahren mit Lichtzeichen des Towers ⚠. 7600 kannst du im Cockpit
trotzdem einstellen – wichtig wird er, wo ein Mensch auf das Radarbild schaut.
:::
