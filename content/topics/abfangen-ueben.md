---
id: abfangen-ueben
title: Abfangen üben – allein und zu mehreren
summary: Was DCS, BMS und SkyEye beim Abfangen allein können, welche Missionen passen – und Rollenkarten für zwei bis fünf Leute am Funk.
layer: community
terms: [QRA, VID, EYEBALL, SHOOTER, SHADOW]
sources:
  - title: "DCS User Manual – Trigger-Aktionen RADIO ITEM ADD, … FOR COALITION, … FOR GROUP, S. 165–166 (liegt DCS bei)"
  - title: "DCS-Funkmenüs für AWACS und Wingman; F-14-Mission „Bear Intercept“, F-16C-QuickStart „Runway Refused“ (liegen den Modulen bei)"
  - title: "Falcon BMS 4.38 Comms & Nav Book – AWACS-Menü, S. 46–49; Weapons Hold und Rückfrage des Wingman, S. 35 (liegt BMS bei)"
  - title: "Falcon BMS 4.38 Training Manual – Mission 17A und 17B „IFF – Intercept“, S. 253–277 (liegt BMS bei)"
  - title: "SkyEye Player Guide – was das Programm versteht"
    url: https://github.com/dharmab/skyeye/blob/main/docs/PLAYER.md
  - title: "SimpleRadio Standalone – Guard-Empfänger je Flugzeugmuster (Exportskripte)"
    url: https://github.com/ciribob/DCS-SimpleRadioStandalone
  - title: "132nd Virtual Wing: OPAC Standing SPINS – Identität und Waffenstatus als Beispiel aus der Community"
    url: https://132nd-vwing.github.io/OPAC-Brief/MISSION%20INFORMATION/OPAC%20STANDING%20SPINS.pdf
---

Beim Abfangen hängt alles an einem Gegenüber: jemand führt dich, jemand antwortet auf Guard – oder schweigt. Allein übst du den
Weg zum Fremden und die Meldungen. Zu mehreren kommt der Teil dazu, den keine Sim spielt: das Gespräch.

## Was die Sims allein können

| | DCS | Falcon BMS | SkyEye (DCS über SRS) |
|---|---|---|---|
| Zum Kontakt führen | ja, per Menü | ja, per Menü, dazu eigene Warnungen | ja, du sprichst mit ihm |
| Fragen, wer das ist | ja, Menüpunkt „DECLARE“ | ja, Menüpunkt „Declare“ | ja, „declare“ mit Position |
| Alarmstart befehlen | nur, wenn die Mission es vorsieht | in der Kampagne ja, dann aber zum Abschuss | nein |
| Auf Guard antworten | nicht beschrieben ⚠ | nicht beschrieben ⚠ | nein |
| Den Fremden lenken | nur, wenn die Mission es vorsieht | in Trainingsmission 17B | nein |

⚠ Ob die KI auf einen Guard-Ruf reagiert, haben wir nur in den Handbüchern und Menüs nachgesehen, nicht im Spiel getestet.

:::warn
**DCS sagt „unknown“, gemeint ist „bogey“.** Beides heißt: Niemand weiß, wer das ist. Mit Menschen am Funk hörst du „bogey“.
:::

## Allein: diese Missionen passen

- **DCS, F-14: „Bear Intercept“** (Einzelmission, auch zu zweit im Koop). Alarmstart vom Träger, eine Tu-142 finden und
  begleiten. Geschossen wird nur, wenn sie angreift. Das kommt Modul E4 am nächsten.
- **DCS, F-16C: „Runway Refused“** (QuickStart, Persian Gulf). Eine C-130 auf Sicht identifizieren. Abschießen darfst du sie
  nicht.
- **DCS, F/A-18C: „Hornet 1989 – Alert 5“** und **F-14B(U): „Kola Alert 5“**. Gut für den Alarmstart vom Deck, danach folgt ein
  normales Gefecht.
- **BMS: Training 17B „IFF – Intercept“**. Seoul GCI führt dich zu einem möglichen Überläufer. Du fragst sein IFF ab, setzt dich
  links daneben und bringst ihn nach Seoul.
- **BMS: Training 17A**. Identifizieren auf Sicht, endet aber mit einem Abschuss.

**So wird Funk daraus:** Bevor du einen Menüpunkt drückst, sprich den Ruf laut, so wie in Modul E4. Neben dem Fremden meldest du
die ID, auch wenn niemand zuhört. Danach vergleichst du mit den Lektionen.

:::warn
**Die 30-Sekunden-Falle in BMS:** Dein Wingman steht zu Beginn auf Weapons Hold und fragt, bevor er angreift. Antwortest du 30
Sekunden lang nicht, nimmt er das als Freigabe (Comms & Nav Book, S. 35). Neben einem Verkehrsflugzeug wäre das eine
Katastrophe. Antworte ihm sofort, auch wenn du gerade etwas anderes tust.
:::

## Allein mit Antwort: eine eigene DCS-Mission

Im Mission Editor kannst du dem Fremden beibringen, auf dich zu hören. Der Trick ist ein eigener Menüpunkt:

1. Setz ein Flugzeug auf einen Kurs, der an der Grenze oder am Schiff vorbeiführt.
2. Leg eine Trigger-Aktion an, die einen Menüpunkt unter **F10 Other** erzeugt, zum Beispiel „Guard call sent“. Der Menüpunkt
   setzt eine Flagge.
3. Ist die Flagge gesetzt, wechselt der Fremde auf einen neuen Kurs. Mit einer Zufallsbedingung reagiert er nur manchmal –
   dann weißt du vorher nicht, was kommt.
4. Im Flug sprichst du den Ruf laut und drückst **danach** den Menüpunkt.

Die einfache Aktion RADIO ITEM ADD geht laut Handbuch nur im Einzelspieler. Im Mehrspieler nimmst du **FOR COALITION** oder
**FOR GROUP**.

## Zu mehreren: die Rollenkarten

Fünf Rollen, eine Mission. Die Frequenz der Leitstelle legt ihr im Missionsbriefing fest, Guard ist immer gleich: **243,0** im
UHF-Band, **121,5** im VHF-Band. Fliegt ihr über Land, fällt das Schiff weg, und der Lead ruft selbst auf Guard. Statt
„Magic“ und „Viper“ nehmt ihr die Rufzeichen aus dem Briefing.

### Leitstelle (GCI oder E-2)

**Aufgabe:** Alarm auslösen, die Rotte heranführen, Meldungen entgegennehmen, begleiten lassen, entlassen. **Frequenz:** das Netz
aus dem Briefing.

- „Viper one one, Magic, scramble, vector two seven zero, angels two five, buster.“
- „Viper one one, Magic, group bullseye zero four five, forty, twenty-five thousand, track south, bogey.“
- „Viper one one, Magic, shadow.“

### Schiff

**Aufgabe:** den Fremden auf Guard fragen, bitten, warnen. Auf dem Rückweg seid ihr auch Red Crown. **Frequenz:** Guard, für Red
Crown eine eigene.

- „Unidentified aircraft, heading two four zero, speed three zero zero, altitude one two thousand, this is coalition warship,
  bearing two three zero, forty miles from you, operating in international waters. Request you state your intentions.“
- „… you are standing into danger. Request you alter course immediately to three four zero.“
- „Four zero five, Red Crown, sweet, contact Strike.“

### Lead

**Aufgabe:** hinfliegen, auf Sicht identifizieren, melden, begleiten. **Frequenz:** das Netz der Leitstelle, Guard hört er mit.

- „Magic, Viper one one, airborne, flight of two, passing angels five.“
- „Magic, Viper one one, ID Bear, flavor Russian, no weapons seen, steady, heading two four zero.“
- „Magic, Viper one one, Bear turning right, new heading three four zero.“

### Two

**Aufgabe:** hinter und über dem Fremden bleiben, decken, zuhören. **Frequenz:** wie der Lead.

- „Two, tally, visual.“
- „Two, joker.“
- Sonst: nichts. Wer deckt, redet nur, wenn er etwas sieht, das der Lead wissen muss.

### Der Fremde

**Aufgabe:** den Kurs aus dem Briefing fliegen und sich eine von drei Karten ziehen: antworten, schweigen oder ohne ein Wort
abdrehen. Die anderen erfahren nicht, welche. **Frequenz:** Guard.

- „Warship on guard, this is November one two three Alfa Bravo, civilian aircraft, turning right heading three four zero.“
- „Station calling on guard, say again.“
- Oder gar nichts – dann muss der Lead melden, was er sieht.

## Zu zweit reicht es auch

Einer ist Leitstelle **und** Schiff, der andere fliegt. Den Fremden spielt die KI auf einem festen Kurs. Wer am Boden sitzt,
öffnet die Karte (F10 in DCS), liest Kurs und Höhe ab und spricht auf zwei Frequenzen: Guard als Schiff, das Netz als
Leitstelle. Danach tauscht ihr. Mit einer eigenen DCS-Mission löst die Person am Boden den Menüpunkt aus, sobald ihr der Ruf auf
Guard gefallen hat.

## Prüfliste vor dem Flug

1. **Hören alle Guard?** Einmal testen, bevor es losgeht – auf einer Übungsfrequenz, wenn auf dem Server noch andere spielen. In
   SRS braucht die F-16 die Stellung BOTH, die Hornet GRCV.
2. **Welche Einsatzregeln gelten?** Sie stehen im Missionsbriefing. Ein Beispiel aus einer Sim-Staffel: über
   internationalen Gewässern WEAPONS TIGHT, Selbstverteidigung immer erlaubt.
3. **Vor jedem Angriff „declare“.** Und „bogey“ heißt: nicht schießen.
4. **Abbruchwort klar?** „Knock it off“ beendet die Übung für alle, jeder darf es sagen.
5. **Abstand vereinbart?** Neben dem Fremden zunächst nicht näher als 300 Meter, nie seine Flugbahn kreuzen.

## Wo dir das begegnet

- [Vom Träger: fragen, bitten, warnen](/lesson/e4-traeger) (Modul E4): das Schiff auf Guard, SHADOW und Red Crown.
- [Checkride: Alarm](/lesson/e4-checkride) (Modul E4): eine ganze Mission, an Land oder vom Träger.
- [Guard – die Frequenz, die alle hören](/lesson/m2-l3) (Modul 3): wann du auf Guard sendest und wann nicht.
