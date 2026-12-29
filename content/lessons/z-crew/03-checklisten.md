---
id: z-crew-checklisten
module: z-crew
order: 3
title: Checklisten am Boden
summary: Challenge and Response auf dem Intercom, Haube und Schleudersitze absprechen, „ready to start“, die Bodencrew mit zwei Sitzen – und erst rollen, wenn hinten fertig ausgerichtet ist.
minutes: 11
xp: 100
layer: community
goals:
  - text: "Du arbeitest Checklisten als Challenge and Response ab, auch nach einer Unterbrechung."
    steps: [z-crew-checklisten-response, z-crew-checklisten-call-canopy, z-crew-checklisten-interrupt]
  - text: "Du sprichst Haube und Schleudersitze ab."
    steps: [z-crew-checklisten-build-canopy, z-crew-checklisten-f14-eject, z-crew-checklisten-f4-eject-light]
  - text: "Du rollst erst, wenn hinten alles ausgerichtet ist."
    steps: [z-crew-checklisten-f4-chief, z-crew-checklisten-call-taxi, z-crew-checklisten-order]
sources:
  - title: "Heatblur F-14 Manual (liegt DCS bei), S. 46 und 472–473 (Ausstiegsfolge PILOT/MCO), S. 533–534 (Jester: Startcheckliste und Vorlesen), S. 543–549 (Pre-Start und Engine Start für Pilot und RIO)"
  - title: "Heatblur F-14 Manual: Intercom (ICS) – Bodencrew an der Buchse im Bugradschacht"
    url: https://f14.manuals.heatblur.se/f14ab/systems/nav_com/com/intercom.html
  - title: "Heatblur F-4E Manual (liegt DCS bei), S. 251 (EJECT-Licht), S. 638 (Command Selector), S. 808–809 (Ausrichtung mit Jester), S. 817 (Crew Chief am Intercom), S. 845 (Before Takeoff)"
  - title: "AFMAN 11-2F-16 Volume 3 (2020), Tabelle A2.6 – Briefingpunkte der Crew: Ausstieg mit und ohne Intercom, Stellung des Ausstiegswahlschalters, Ausfall des Intercoms"
    url: https://static.e-publishing.af.mil/production/1/af_a3/publication/afman11-2f-16v3/afman11-2f-16v3.pdf
  - title: "Wikipedia: Checklist (Arten: Lesen und Tun, Kontrolle danach; NASA-Berichte von Degani und Wiener)"
    url: https://en.wikipedia.org/wiki/Checklist
---

## Einer liest, einer schaut hin

Eine Checkliste im Zweisitzer ist ein Gespräch. Einer liest den Prüfpunkt vor – die **Challenge**. Der andere schaut auf
den Schalter, die Anzeige, die Haube und sagt, was er **sieht** – die **Response**. Erst dann kommt der nächste Punkt.
Am Ende steht „complete“, und jeder weiß: Es ist nichts mehr offen. Das Verfahren heißt :term[Challenge and Response].

Wer liest, ist Absprache. Oft liest hinten, denn vorn sind die Hände an den Schaltern. Die F-14-KI Jester kann dem
Piloten seine Startcheckliste genau so vorlesen (Heatblur F-14 Manual, S. 533–534). Die Checklisten der F-4E markieren die
Punkte für beide Sitze eigens: „(P-WSO)“ für beide, „WSO confirm“, wenn hinten bestätigt, „WSO then Pilot“ für die
Reihenfolge (Heatblur F-4E Manual, S. 845).

::call{id=z-crew-checklist}

:::layer{layer=community}
Die Prüfpunkte stammen aus den Checklisten von F-14 und F-4E, die Antworten sind ein Vorschlag. Echte Crews benutzen die
Wörter ihrer Checkliste – im Zweifel steht die Antwort rechts neben dem Prüfpunkt (etwa „Canopies – CLOSE & CHECK“).
:::

---

::drill{id=z-crew-checklisten-response}

---

::drill{id=z-crew-checklisten-call-canopy}

---

## Unterbrochen? Beim offenen Punkt weiter

Mitten in der Checkliste ruft Ground. Was in Lektion 2 für jedes Bordgespräch gilt, gilt auch hier: **Funk geht vor.**
Die Checkliste wartet, bis der Readback durch ist.

Danach kommt die gefährliche Stelle: „Wo waren wir?“ Aus dem Gedächtnis weiterzumachen heißt, im Zweifel einen Punkt zu
überspringen. Besser: Wer liest, liest den **letzten Punkt ohne Antwort noch einmal** – und macht von dort weiter. Das ist
Praxis, keine Vorschrift, aber genau die Lücke, in der Checklisten scheitern.

---

::drill{id=z-crew-checklisten-interrupt}

---

## Haube, Sitze, ready to start

Vor dem Anlassen gibt es Dinge, die nur zu zweit gehen. In der F-14 laut Heatblur-Checkliste (S. 543–546):

1. **Intercom prüfen** – beide hören sich in beide Richtungen.
2. **Schleudersitze scharf** – jeder seinen, und jeder schaut auch beim anderen nach.
3. **Haube schließen** – die eine Haube schließt vorn, aber erst, wenn hinten bereit ist.
4. **„Ready to start“** – hinten meldet, dass alles erledigt ist, vorn sagt es ebenfalls. Beim Anlassen schaut hinten mit
   auf die Zeichen der Bodencrew.

::call{id=z-crew-canopy}

::call{id=z-crew-ready-start}

:::aircraft{aircraft=f14}
**Wer nimmt wen mit?** Hinten in der F-14 sitzt ein Hebel, der die Ausstiegsfolge festlegt. **PILOT:** Zieht vorn, steigen
beide aus; zieht hinten, steigt nur hinten aus. **MCO:** Wer auch zieht, beide steigen aus. Vorn zeigt eine Anzeige die
Stellung. Allein vorn auszusteigen und hinten sitzen zu lassen, geht nicht. In DCS hat der Hebel derzeit keine Funktion
(Heatblur F-14 Manual, S. 46, 472–473).
:::

:::aircraft{aircraft=f4}
**F-4E:** Jeder Sitz hat seine eigene Haube – laut Before-Takeoff-Checkliste schließt **erst hinten, dann vorn**. Hinten
stellt der WSO den **Command Selector** „as briefed“: Ob ein Ausstieg von hinten beide mitnimmt oder nur hinten. Wer vorn
zieht, nimmt immer beide mit (S. 638). Fällt das Intercom aus, warnt vorn mit einem eigenen **EJECT-Licht** im hinteren
Cockpit – das kann nur der Pilot (S. 251).
:::

Wie das Kommando zum Aussteigen klingt, legt das Briefing fest. Die USAF zählt bei der zweisitzigen F-16 genau diese
Punkte zum Crew-Briefing: den Ausstieg mit und **ohne Intercom**, die Stellung des Ausstiegswahlschalters und was bei
Ausfall des Intercoms gilt (AFMAN 11-2F-16 V3, Tabelle A2.6). Ein dreifaches „eject“ ist verbreitet, eine öffentliche
Vorschrift für den Wortlaut haben wir nicht gefunden ⚠.

---

::drill{id=z-crew-checklisten-build-canopy}

---

::drill{id=z-crew-checklisten-f14-eject}

---

::drill{id=z-crew-checklisten-f4-eject-light}

---

## Die Bodencrew und zwei Sitze

Den Crew Chief kennst du aus Modul 2, Lektion 6. Im Zweisitzer hören ihn **beide** – und beide könnten antworten.
Deshalb spricht einer mit ihm, meist vorn. Hinten hört mit und schaut auf die Zeichen draußen. Wie die Technik das
erzwingt, steht in den Kästen.

:::aircraft{aircraft=f14}
Die Bodencrew steckt an einer Buchse im Bugradschacht ein. Damit sie euch hört, muss **vorn HOT MIC** gewählt sein. In
DCS sprichst du über das Bodencrew-Menü, während du die Intercom-Taste drückst (Heatblur F-14 Manual, S. 307).
:::

:::aircraft{aircraft=f4}
Das Kabel des Crew Chiefs hängt **parallel zum Mikrofon des WSO**. Sprechen beide zugleich, blockieren sie sich gegenseitig.
Und damit es überhaupt geht, muss **hinten HOT MIC** stehen (Heatblur F-4E Manual, S. 817). Hinten heißt das: kurz
sprechen, Pausen lassen, den Chief ausreden lassen.
:::

---

::drill{id=z-crew-checklisten-f4-chief}

---

## Erst ausgerichtet, dann rollen

Nach dem Anlassen richtet hinten die Trägheitsnavigation aus (:term[INS]). Das dauert, und solange es läuft, darf sich das
Flugzeug **nicht bewegen** – sonst wird die Navigation ungenau. Die Jester-KI der F-4E fragt deshalb vorher, ob sie
anfangen darf, und kann zur Not abbrechen, mit schlechterer Navigation als Folge (Heatblur F-4E Manual, S. 808–809).
Darum fragt vorn **vor** der Rollanfrage bei Ground nach hinten:

::call{id=z-crew-ready-taxi}

---

::drill{id=z-crew-checklisten-call-taxi}

---

::drill{id=z-crew-checklisten-order}

---

::hangar{id=checkliste-model-299}

---

## Merke

:::example
**Challenge and Response:** Einer liest den Punkt, der andere schaut hin und sagt den Zustand – nicht aus dem Gedächtnis.
Am Ende „complete“. **Unterbrochen** wird nur für den Funk; danach den letzten offenen Punkt noch einmal lesen. **Vor dem
Anlassen:** Intercom, Sitze (auch beim anderen), Haube ansagen und „clear“ abwarten, „ready to start“. **Ausstieg** und
Ausfall des Intercoms gehören ins Briefing. **Mit dem Crew Chief** spricht einer. **Gerollt** wird erst, wenn hinten
ausgerichtet ist.
:::

:::sim{sim=dcs}
**Mit der KI hinten:** In der F-14 beginnt Jester den Kaltstart mit einem Comms Check, den du über sein Menü beantwortest.
Mit „assisted startup“ liest er dir deine Checkliste vor und zeigt die Schalter (Heatblur F-14 Manual, S. 533–534). In der
F-4E erreichst du den Crew Chief über das Jester-Menü; Jester fragt nach dem Anlassen, wie er das INS ausrichten soll.
:::

:::sim{sim=srs}
**Zu zweit über SRS:** Lest die Checkliste wirklich laut auf dem Intercom – auch wenn jeder sie im Kneeboard hat. Wer
hinten sitzt, sieht vorn nicht auf die Schalter; die Antwort ist der einzige Beweis, dass hingeschaut wurde.
:::
