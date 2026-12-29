---
id: e2-targeting
module: e2
order: 2
title: Targeted und sorted – Ziele im 2-ship aufteilen
summary: Erst bekommt jeder eine Gruppe, dann jedes Flugzeug darin einen Schützen – mit und ohne Datenlink, und was du sagst, wenn das Radar die Gruppe verliert.
minutes: 13
xp: 110
goals:
  - text: "Du teilst Gruppen mit „target“ und „targeted“ zu, auch ohne Datenlink."
    steps: [e2-targeting-meaning, e2-targeting-call-target, e2-targeting-call-two, e2-targeting-who, e2-targeting-call-bulls, e2-targeting-datalink, e2-targeting-threat-cancel]
  - text: "Du teilst innerhalb einer Gruppe mit „sort“ und „sorted“ auf."
    steps: [e2-targeting-call-strength, e2-targeting-build-sort, e2-targeting-call-sorted, e2-targeting-sort-match, e2-targeting-locked]
  - text: "Du meldest „clean“, wenn das Radar die Gruppe verliert."
    steps: [e2-targeting-call-clean]
sources:
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), Kap. IV-2 und IV-8 (GROUP, CONTACTS, STRENGTH), V-5 (TARGETED mit und ohne Datenlink, S. 49–50), V-8 (CLEAN, S. 51), V-18 (THREAT entfällt nach TARGETED)"
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), S. 25 (CONTACT), S. 42 (LOCKED), S. 59 (SORT, SORTED), S. 65 (TARGET, TARGETED)"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), Abs. 4.8.8 (Targeting, Owner und Sharer, Tabelle 4.16 Two-Ship Targeting), 4.8.9.1 (Sorting)"
  - title: "Falcon BMS 4.38 Comms & Nav Book, S. 32–36 – Wingman-Menü (Attack My Target, Weapons Free AA, Go Shooter, Go Cover)"
  - title: "Wikipedia: Multiservice tactical brevity code (ATP 1-02.1, Stand 25.04.2025)"
    url: https://en.wikipedia.org/wiki/Multiservice_tactical_brevity_code
---

## Gruppe zuteilen: target und targeted

Nach dem Commit kennt ihr die Gruppen mit Namen. Jetzt muss jede einen Besitzer bekommen – sonst schießen beide auf
dieselbe, und die andere fliegt ungestört weiter. Dafür gibt es zwei Wörter:

| Wort | Wer sagt es? | Bedeutung |
|---|---|---|
| :term[TARGET] | wer zuteilt: der Lead an Two oder der AWACS an einen Jäger | „Diese Gruppe ist deine.“ |
| :term[TARGETED] | wer übernimmt | „Ich habe sie im Sensor und trage die Verantwortung.“ |

Mit Datenlink zum AWACS reicht dafür der **Gruppenname** – der AWACS sieht deine Radarspur und vergleicht selbst (ATP
3-52.4). Im 2-ship gegen zwei Gruppen hintereinander klingt das so:

::call{id=e2-target-two}

Geschossen ist damit noch nichts. „targeted“ heißt nur: Diese Gruppe hat jetzt einen Besitzer, und der kümmert sich.

---

::drill{id=e2-targeting-meaning}

---

::drill{id=e2-targeting-call-target series}

---

::drill{id=e2-targeting-call-two series}

---

## Wer nimmt welche?

Wer welche Gruppe nimmt, steht im Briefing. Für das 2-ship nennt das Korea-BEM eine einfache Regel: **Der Lead nimmt die
nächste Gruppe, Two die zweitnächste – oder was der Lead anweist.** Bei einem Picture „two groups range“ ist das eindeutig:
Die lead group ist die nächste, die trail group die zweitnächste. Bei „azimuth“ stehen beide Gruppen etwa gleich weit weg –
dann entscheidet der Lead und sagt es an.

Egal, wer was hat: Der Lead behält den **vorderen Rand** im Blick, die Gruppen, die als Erste herankommen. Dafür lässt er
das eigene Radar oft noch suchen, während Two schon eine Gruppe hält. Two hat dabei eine einfache Aufgabe: zuhören, die
richtige Gruppe nehmen, in Formation bleiben – und den Lead nicht aus den Augen verlieren.

---

::drill{id=e2-targeting-who}

---

## Ohne Datenlink: mit Bullseye

Hat dein Flugzeug keinen Datenlink zum AWACS, sieht er deine Radarspur nicht. Dann gehört zum „targeted“ die
**Bullseye-Position** von deinem Radar. So kann der AWACS prüfen, ob du die Gruppe hast, die er meint:

::call{id=e2-targeted-bulls}

Passt alles zu seinem Bild, antwortet der AWACS **gar nicht**. Weicht etwas ab, korrigiert er. Mehr als Gruppe und Position
nennst du nur, wenn du etwas Neues weißt – etwa, dass die Gruppe ihre Höhe geändert hat oder aus mehr Flugzeugen besteht.

Und noch etwas ändert sich mit „targeted“: Für diese Gruppe entfällt die **Threat-Warnung** des AWACS (Modul E1, Lektion 5).
Sie ist ja jetzt deine – du siehst sie selbst kommen.

---

::drill{id=e2-targeting-call-bulls series}

---

::drill{id=e2-targeting-datalink}

---

::drill{id=e2-targeting-threat-cancel}

---

## Innerhalb der Gruppe: sort und sorted

Eine :term[GROUP] sind alle Kontakte innerhalb von 3 NM – das können zwei, drei oder vier Flugzeuge sein. Zeigt dein Radar
mehr als der AWACS gemeldet hat, sagst du es: **strength** ist das Wort der Jäger.

::call{id=e2-strength}

Wenn ihr zu zweit **dieselbe** Gruppe habt, wird sie aufgeteilt: :term[SORT] heißt „du nimmst dieses Flugzeug darin“, und
die Flugzeuge heißen nach ihrer Lage – western, eastern, lead, trail. Die Antwort ist :term[SORTED]:

::call{id=e2-sort}

:::warn
**locked ist nicht sorted.** Meldet Two „locked lead group“, heißt das nur: Das Radar hält ein Flugzeug in dieser Gruppe.
Welches, ist offen (ATP 1-02.1). Das Korea-BEM rät deshalb, beim :term[LOCKED] die Bullseye-Position des Flugzeugs zu nennen –
dann kann der Lead antworten: „you're sorted western“.
:::

---

::drill{id=e2-targeting-call-strength series}

---

::drill{id=e2-targeting-build-sort}

---

::drill{id=e2-targeting-call-sorted}

---

::drill{id=e2-targeting-sort-match}

---

::drill{id=e2-targeting-locked}

---

## Gruppe verloren: clean

Dein Radar zeigt deine Gruppe nicht mehr. Dann sagst du es dem AWACS mit :term[CLEAN] und dem Gruppennamen – er antwortet
mit der **vollen Position**, auch für eine Gruppe, die im Picture keinen eigenen Bullseye hatte:

::call{id=e2-clean-group}

Willst du die Gruppe lieber von dir aus, fragst du „bogey dope“ mit dem Gruppennamen und bekommst BRAA (Modul E1,
Lektion 5).

---

::drill{id=e2-targeting-call-clean}

---

## Im Zweisitzer: der Kontakt kommt von hinten

:::aircraft{aircraft=f14,f4,f15e}
In F-14, F-4E und F-15E bedient hinten das Radar. Den Kontakt meldet RIO bzw. WSO zuerst **auf dem Intercom** – und zwar
relativ zur **Nase** („thirty left“), damit vorn sofort weiß, wohin schauen. Auf den **Funk** gehört er anders: Die anderen
fliegen nicht euren Kurs, also nennt ihr die Peilung im BRAA-Format. Umgerechnet wird so: eigener Kurs, links abziehen,
rechts dazuzählen.

::call{id=e2-contact-intercom}

Wer auf dem Funk spricht, ist Absprache vor dem Flug (Modul Z1, Lektion 1). Beide Satzformen sind Crew-Praxis, die Wörter
darin – contact, BRAA, hot – sind Brevity.
:::

---

::drill{id=e2-targeting-translate-calc series}

---

::drill{id=e2-targeting-call-translate}

---

::hangar{id=drei-meilen-eine-gruppe}

---

## Merke

:::example
**Erst die Gruppe, dann das Flugzeug darin.** target – targeted teilt Gruppen zu (mit Datenlink reicht der Name, ohne kommt
der Bullseye dazu), sort – sorted teilt innerhalb einer Gruppe auf. Im 2-ship nimmt der Lead die nächste Gruppe, Two die
zweitnächste – oder was der Lead sagt. **locked ist nicht sorted.** Mehr Flugzeuge als gemeldet: „strength …“. Gruppe
verloren: „clean …“ an den AWACS.
:::

:::sim{sim=bms}
KI-Wingmen in Falcon BMS verstehen kein „target trail group“ – du führst sie über das **Wingman-Menü** (Taste „w“). „Attack
My Target“ schickt Two auf das Ziel unter deinem Radar-Cursor, „Weapons Free AA“ lässt Two selbst Ziele suchen (Standard
ist „Weapons Hold“). Mit „Go Shooter“ wird Two zum Schützen und du deckst, mit „Go Cover“ umgekehrt (Comms & Nav Book,
S. 32–36).
:::

:::sim{sim=dcs}
KI-Wingmen in DCS führst du über das Funkmenü (F1 Wingman). Mit Menschen über SRS funkst du target und targeted so wie hier –
und viele Staffeln briefen vorab, wer im 2-ship welche Gruppe nimmt.
:::
