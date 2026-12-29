---
id: e2-wvr
module: e2
order: 5
title: Merged, Engaged, Supporting – Kurvenkampf auf Sicht
summary: Wenn der AWACS „merged“ sagt, sprechen die Jäger – mit tally und visual, mit Positionsangaben nach der Uhr und mit drei Rollen, die jeder kennen muss.
minutes: 14
xp: 110
goals:
  - text: "Du weißt, was sich nach „merged“ auf der Frequenz ändert."
    steps: [e2-wvr-call-anchored, e2-wvr-merged-meaning]
  - text: "Du meldest Sicht und Position im Point-out-Format."
    steps: [e2-wvr-sight-match, e2-wvr-call-pointout, e2-wvr-pointout-format]
  - text: "Du kennst die Rollen im Kurvenkampf und tauschst sie nur mit Bestätigung."
    steps: [e2-wvr-roles, e2-wvr-call-engaged, e2-wvr-call-supporting, e2-wvr-role-order, e2-wvr-call-entry, e2-wvr-call-press, e2-wvr-call-defensive, e2-wvr-call-ack-defensive, e2-wvr-padlocked, e2-wvr-fox-two]
sources:
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), S. 15 (ANCHORED), S. 18 (BLIND), S. 28 (DEFENSIVE), S. 30 (ENGAGED), S. 43 (MERGED), S. 46 (PADLOCKED), S. 49 (PRESS), S. 64 (SUPPORTING, SWITCHED), S. 65 (TALLY), S. 69 (VISUAL)"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), Tabelle 7 (Sprechreihenfolge im Merge), Kap. V-15 (ENGAGE/MERGE, ANCHORED, SEPARATION, S. 59–60)"
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), Abs. 4.7.1–4.7.6 (Rollen, ACM-Kommunikation, Rollenwechsel), Tabellen 4.11–4.13, Abs. 4.8.8.4.1.1 (unable, padlocked)"
  - title: "DCS F-16C Early Access Guide (liegt DCS bei), S. 281–282 – Engaged und Supporting Fighter"
  - title: "Wikipedia: Multiservice tactical brevity code (ATP 1-02.1, Stand 25.04.2025)"
    url: https://en.wikipedia.org/wiki/Multiservice_tactical_brevity_code
---

## Merged – jetzt sprechen die Jäger

Auf wenige Meilen kann der AWACS Freund und Gegner kaum noch trennen. Bei etwa **3–5 NM** oder wenn seine Auflösung nicht mehr
reicht, meldet er :term[MERGED]. Du antwortest mit der Gruppe, an der du jetzt kämpfst – :term[ANCHORED] heißt
„Kurvenkampf an diesem Ort“:

::call{id=e2-merged}

Ab hier gilt die Sprechreihenfolge für den Merge: zuerst, wer kämpft, dann der Unterstützer, zuletzt der AWACS (ATP 3-52.4,
Tabelle 7). Der AWACS meldet sich nur noch, wenn du ihn fragst, wenn eine andere Gruppe zur Bedrohung wird oder wenn sich
die Zahl der Gegner ändert. Willst du wissen, wie weit die nächste Gruppe hinter deiner steht, fragst du „separation“.

---

::drill{id=e2-wvr-call-anchored}

---

::drill{id=e2-wvr-merged-meaning}

---

## Sehen und gesehen werden

Auf Sicht zählen vier Wörter – zwei für Gegner, zwei für Freunde:

| | in Sicht | nicht in Sicht |
|---|---|---|
| Gegner | :term[TALLY] | :term[NO JOY] |
| Freund | :term[VISUAL] | :term[BLIND] |

Dazu kommt :term[PADLOCKED]: Ich kann den Blick nicht abwenden, ohne die Sicht zu verlieren – sprich mich jetzt nicht an.

Wer etwas sieht, sagt es im **Point-out-Format** des Korea-BEM. Bei kurzer Entfernung und fast gleichem Kurs passt die Uhr
für beide; die Zahl steht **ohne „o'clock“**, die Entfernung in **ganzen Meilen**, die Höhe in **10°-Schritten** über oder
unter dem Horizont (ohne Angabe: level):

::call{id=e2-tally-pointout}

Dieselbe Form gilt für Freunde: „visual left 9, 10 low“ sagt Two, wo der Lead zu finden ist.

---

::drill{id=e2-wvr-sight-match}

---

::drill{id=e2-wvr-call-pointout series}

---

::drill{id=e2-wvr-pointout-format}

---

## Drei Rollen

Im Kurvenkampf hat jeder eine Rolle – und mit ihr die Frage, wer wem ausweicht (Korea-BEM, Tabelle 4.11):

| Rolle | Ruf | weicht aus … |
|---|---|---|
| Verteidiger | :term[DEFENSIVE] | niemandem – er kämpft nur ums Überleben |
| Angreifer | :term[ENGAGED] | dem Verteidiger |
| Unterstützer | :term[SUPPORTING] | dem Verteidiger und dem Angreifer |

Der Wingman ist Unterstützer, solange nichts anderes gilt. Der Unterstützer hält Sicht auf den Angreifer, schaut nach
weiteren Gegnern, schießt, wenn er sicher kann – und gibt am Ende das Signal zum Ausstieg.

::call{id=e2-engaged}

---

::drill{id=e2-wvr-roles}

---

::drill{id=e2-wvr-call-engaged}

---

::drill{id=e2-wvr-call-supporting}

---

## Rollen tauschen – nur mit Bestätigung

Manchmal kommt der Angreifer nicht weiter, und der Unterstützer hätte die bessere Lage. Dann tauschen sie – aber **kein
Rollenwechsel ist fertig, bevor beide ihn bestätigt haben** (Korea-BEM). Two bittet mit :term[ENTRY], dazu Richtung und hoch
oder tief. Der Lead antwortet mit :term[PRESS] („greif an, ich decke“), „cleared“ (weiter, aber ich sehe dich noch nicht) oder
„negative“. Erst Twos „engaged“ schließt den Wechsel ab:

::call{id=e2-role-change}

:::layer{layer=community}
ENTRY, „cleared“ und „negative“ als Antwort stehen so im Korea-BEM, nicht in der ATP 1-02.1. PRESS steht dort allgemeiner:
Erbetenes ist genehmigt, die gegenseitige Unterstützung bleibt. In Sim-Staffeln hört man den Wechsel oft kürzer – wichtig
ist nur, dass beide ihn bestätigen.
:::

---

::drill{id=e2-wvr-role-order}

---

::drill{id=e2-wvr-call-entry series}

---

::drill{id=e2-wvr-call-press}

---

## Wenn der Gegner wechselt

Lässt der Gegner vom Angreifer ab und geht auf den Unterstützer los, ruft dieser **defensive**. Die Quittung mit dem
Rufzeichen macht den Wechsel fertig: Ab jetzt weicht der andere aus und bekämpft den Gegner. Ist die Gefahr vorbei, geht es mit
„supporting“ (vom Wingman) oder „press“ (vom Lead) zurück:

::call{id=e2-defensive-switch}

Bekommst du eine Aufgabe, die dich die Sicht kosten würde, sag es: „unable, padlocked“ ist besser als ein „wilco“, nach dem du
blind bist. Und wenn du als Unterstützer einen sicheren Schuss hast, nimmst du ihn – mit **fox two** oder **guns** im Funk,
damit der Angreifer davon weiß.

---

::drill{id=e2-wvr-call-defensive}

---

::drill{id=e2-wvr-call-ack-defensive}

---

::drill{id=e2-wvr-padlocked}

---

::drill{id=e2-wvr-fox-two}

---

## Im Zweisitzer: vier Augen

:::aircraft{aircraft=f14,f4,f15e}
Hinten fliegt fast nie selbst und hat dafür Zeit zum Schauen – nach hinten, wo vorn nicht hinsieht.
Sieht hinten einen Gegner, führt hinten den Blick von vorn, bis vorn ihn hat. An Bord zählt die Uhr mit „o'clock“, die Wörter
tally und no joy gelten wie im Funk:

::call{id=e2-lookout-intercom}
:::

---

::drill{id=e2-wvr-call-lookout}

---

::hangar{id=sidewinder-1958}

---

## Merke

:::example
**merged → anchored/standby + Gruppe.** Im Merge sprechen zuerst die Kämpfenden. **tally/no joy** für Gegner,
**visual/blind** für Freunde, **padlocked** = kann nicht wegschauen. Point-out: „tally two, left 10, 5 miles, 20 high“.
**Rollen:** defensive weicht niemandem aus, engaged dem Verteidiger, supporting beiden. **Wechsel nur mit Bestätigung:** entry –
press – engaged; defensive – Rufzeichen – supporting.
:::

:::sim{sim=dcs}
Der F-16-Leitfaden von Eagle Dynamics beschreibt dieselben Rollen: Meist ist der Lead der Angreifer und der Wingman der
Unterstützer – geht der Gegner auf den Unterstützer los, tauschen sie, auch mehrmals im selben Kampf (DCS F-16C Early Access
Guide, S. 281–282). Mit Menschen über SRS funkst du die Wechsel wie hier.
:::

:::sim{sim=bms}
Die KI-Wingmen in Falcon BMS kennen die Rollen über das Wingman-Menü: „Go Shooter“ macht Two zum Angreifer, „Go Cover“ zum
Unterstützer (Comms & Nav Book, S. 36). Den Rollenwechsel per Funk gibt es nur mit Menschen.
:::

Woher das Paar aus Angreifer und Unterstützer kommt, erzählt die Hangar-Karte „Warum ein Flight aus zwei Paaren besteht“
(Modul 4, Lektion 1).
