---
id: e2-ergebnis
module: e2
order: 6
title: Splash, Knock it off, Bugout – Ergebnis und Ausstieg
summary: Was nach dem Schuss gemeldet wird, welche Wörter nur im Training gelten, und wie ein Flight aus dem Gefecht wieder zusammenfindet.
minutes: 13
xp: 110
goals:
  - text: "Du meldest das Ergebnis eines Schusses, etwa mit „splash“ oder „trashed“."
    steps: [e2-ergebnis-match, e2-ergebnis-call-splash, e2-ergebnis-call-trashed, e2-ergebnis-splash-or-timeout, e2-ergebnis-call-status, e2-ergebnis-vanished]
  - text: "Du kennst die Wörter, die nur im Training gelten."
    steps: [e2-ergebnis-kill, e2-ergebnis-call-kio-two, e2-ergebnis-call-kio, e2-ergebnis-kio-terminate]
  - text: "Du holst den Flight mit „bugout“ aus dem Gefecht und wieder zusammen."
    steps: [e2-ergebnis-out-match, e2-ergebnis-call-bingo, e2-ergebnis-call-bingo-lead, e2-ergebnis-call-bugout, e2-ergebnis-call-visual]
sources:
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021), S. 17 (BINGO), S. 19 (BUGOUT), S. 30 (EXTEND), S. 40 (JOKER, KILL, KNOCK-IT-OFF), S. 54 (SEPARATE), S. 60 (SPLASH), S. 62 (STATUS), S. 66 (TERMINATE, TIMEOUT), S. 67 (TRASHED), S. 69 (VISUAL)"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "Wikipedia: Multiservice tactical brevity code (ATP 1-02.1, Stand 25.04.2025) – SPLASH(ED): beobachteter Treffer"
    url: https://en.wikipedia.org/wiki/Multiservice_tactical_brevity_code
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), Tabelle 1 (Funkprioritäten), Kap. V-19 (FADED, VANISHED, DEADMAN, S. 63–65)"
  - title: "Korea-BEM (Einsatzhandbuch F-16 der koreanischen Luftwaffe, 2005; liegt Falcon BMS bei), Abs. 4.7.5.4 (terminate/knock it off im Training), 4.7.7.8 (Egress)"
  - title: "AFMAN 11-2F-16 Volume 3 (2020), Abs. 3.33.1–3.33.2 (Joker, Bingo), 7.12.1 (Knock-It-Off bei einem Notfall)"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
---

## Hat sie getroffen?

Nach dem Schuss will jeder auf der Frequenz wissen: Ist die Gruppe noch da? Dafür gibt es drei Wörter – und sie sagen
verschieden viel:

| Ruf | Bedeutung | Was du dafür wissen musst |
|---|---|---|
| :term[SPLASH] | Treffer mit Wirkung | Du hast den Treffer **gesehen** (oder dein Sensor zeigt ihn eindeutig) |
| :term[TRASHED] | die eigene Rakete wurde ausmanövriert oder getäuscht | Du hast gesehen, dass sie vorbeiging |
| :term[TIMEOUT] | gültiger Schuss, Flug der Rakete zu Ende | Nur, dass ihre Zeit um ist – nicht, ob sie traf |

Am ehrlichsten ist das Wort, das genau sagt, was du weißt. Ein „splash“, das keiner war, ist gefährlich: Dann schießt niemand
mehr auf eine Gruppe, die noch lebt.

::call{id=e2-splash}

::call{id=e2-trashed}

Wie das Ergebnis im Funk klingt, legt die Brevity-Liste nicht fest. Mit Gruppenname ist es eindeutig; in vielen Sim-Staffeln
hört man auch „splash one“.

---

::drill{id=e2-ergebnis-match}

---

::drill{id=e2-ergebnis-call-splash}

---

::drill{id=e2-ergebnis-call-trashed}

---

::drill{id=e2-ergebnis-splash-or-timeout}

---

## Was der AWACS daraus macht

Der AWACS sieht keinen Treffer, er sieht nur, dass eine Gruppe nicht mehr auf dem Schirm ist. Passiert das außerhalb bekannter
Blindzonen und passt es zu einem Schuss, meldet er sie als **vanished** – auf eine Anfrage hin oder im nächsten Picture.
Anders als bei **faded** (Modul E1, Lektion 6) gilt die Gruppe damit als erledigt:

::call{id=e2-vanished}

---

::drill{id=e2-ergebnis-call-status}

---

::drill{id=e2-ergebnis-vanished}

---

## Nur im Training: kill, terminate, knock it off

Im Training wird nicht wirklich geschossen. Trotzdem soll sich die Übung wie ein Einsatz anfühlen – dafür gibt es eigene Wörter:

- :term[KILL] – der Schütze hält seinen Schuss für gültig: Bei Ende der Rakete hat er das Ziel in Sicht. Was der Getroffene
  dann tut, regeln die Trainingsregeln. Erklärt der Trainingsleiter (:term[RTO]) eine Gruppe für „dead“, meldet der AWACS sie als
  vanished; fragt jemand nach einem toten Flugzeug, antwortet der Trainingsleiter mit :term[DEADMAN].
- :term[TERMINATE] – dieses eine Gefecht ist zu Ende, die Übung läuft weiter.
- :term[KNOCK IT OFF] – **alles** stoppt sofort: Manöver, Angriffe, die ganze Übung.

Knock it off ist die Sicherheitsleine. Wer es ruft und wie bestätigt wird, steht nicht in der Brevity-Liste, sondern in den
Trainingsregeln. Verbreitet ist: **Jeder, der eine Gefahr sieht, darf es rufen** – Kollisionsgefahr, Sichtverlust in der Nähe,
ein Notfall –, oft doppelt. Und **jeder bestätigt** mit Rufzeichen und „knock it off“, damit der Rufer weiß, dass es alle
gehört haben. Das Korea-BEM nennt ein Beispiel: Reagiert der Partner nicht auf „defensive“, ist ein terminate oder knock it off
fällig.

::call{id=e2-kio}

---

::drill{id=e2-ergebnis-kill}

---

::drill{id=e2-ergebnis-call-kio-two}

---

::drill{id=e2-ergebnis-call-kio}

---

::drill{id=e2-ergebnis-kio-terminate}

---

::hangar{id=red-flag}

---

## Raus aus dem Gefecht

Drei Wörter, drei Absichten – alle mit Richtung oder Kurs:

| Wort | Absicht |
|---|---|
| :term[EXTEND] | kurz weg, Energie und Abstand gewinnen – dann wieder rein |
| :term[SEPARATE] | das Gefecht verlassen, Rückkehr offen |
| :term[BUGOUT] | das Gefecht verlassen, **ohne** Rückkehr |

Wann es so weit ist, sagt oft der Treibstoff. :term[JOKER] ist der gebriefte Stand, ab dem das Lösen beginnen soll – um das
Gefecht zu beenden und den Rest der Mission noch zu schaffen. Bei :term[BINGO] reicht es nur noch für den Heimweg (Modul 4,
Lektion 9). Im Gefecht meldest du beides **sofort und ungefragt**:

::call{id=e2-bingo-bugout}

---

::drill{id=e2-ergebnis-out-match}

---

::drill{id=e2-ergebnis-call-bingo}

---

::drill{id=e2-ergebnis-call-bingo-lead series}

---

## Wieder ein Flight

Nach dem Gefecht ist der Flight oft auseinander: Einer hat angegriffen, der andere unterstützt. Den Ausstieg ruft, **wer
gerade unterstützt** – er hat den Überblick (Korea-BEM). Gleich danach sagt er dem anderen, wo er ihn findet. Mit dessen
„visual“ gilt wieder der Grundvertrag: Two weicht dem Lead aus, der Lead führt.

::call{id=e2-egress}

Danach geht es weiter wie nach jedem Einsatz: **what state** für den Überblick über Treibstoff und Waffen, beim Verlassen des
Einsatzgebiets **fence out** und der **Battle Damage Check** (Modul E1, Lektion 1), dann der Weg nach Hause.

---

::drill{id=e2-ergebnis-call-bugout series}

---

::drill{id=e2-ergebnis-call-visual}

---

## Merke

:::example
**Ergebnis:** splash (Treffer gesehen) – trashed (Rakete ausgetrickst) – timeout (Rakete fertig, Treffer offen); der AWACS
meldet eine gestrichene Gruppe als vanished. **Nur im Training:** kill, terminate (dieses Gefecht), knock it off (alles) – jeder
bestätigt mit Rufzeichen. **Raus:** extend (kurz), separate (offen), bugout (endgültig) – mit Kurs. Den Ausstieg ruft, wer
unterstützt, mit dem Sichtpunkt für den anderen; „visual“ macht euch wieder zu einem Flight.
:::

:::layer{layer=community}
In Sim-Staffeln regelt das Briefing oder eine SOP, wie Abschüsse zählen – manche Server werten sie selbst aus, andere arbeiten
mit „kill“-Rufen wie im echten Training. Knock it off gilt dort genauso: wer es hört, hört auf und bestätigt.
:::

:::sim{sim=srs}
Der KI-Controller **SkyEye** meldet eine Gruppe, die 30 Sekunden vom Schirm verschwunden ist, als „faded“ – das ist ausdrücklich
**keine** Abschussbestätigung. „vanished“, „splash“ oder „kill“ wertet er nicht aus.
:::
