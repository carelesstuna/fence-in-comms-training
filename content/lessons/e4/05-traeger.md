---
id: e4-traeger
module: e4
order: 5
title: "Vom Träger: fragen, bitten, warnen"
summary: Ein Schiff in internationalen Gewässern hat keinen eigenen Luftraum. Was es auf Guard sagt, was du neben dem Fremden der E-2 meldest – und wie du nach dem Begleiten wieder an Bord kommst.
minutes: 12
xp: 110
goals:
  - text: "Du kannst als Schiff ein unbekanntes Flugzeug so rufen, dass es weiß, wer gemeint ist."
    steps: [e4-traeger-build-query, e4-traeger-match-parts]
  - text: "Du begleitest über See, meldest der E-2 jede Änderung und schweigst auf Guard."
    steps: [e4-traeger-silent-guard, e4-traeger-may-do, e4-traeger-call-turn]
  - text: "Du meldest dich auf dem Rückweg bei Red Crown."
    steps: [e4-traeger-call-red-crown]
sources:
  - title: "NWP 1-14M The Commander's Handbook on the Law of Naval Operations (2022), 2.7.1–2.7.2, 4.4.1 und 4.4.7"
    url: https://usnwc.libguides.com/ld.php?content_id=66281931
  - title: "US-Verteidigungsministerium: Untersuchungsbericht zu Iran Air 655 (1988), Funksprüche, Findings III.A und Empfehlung A.6"
    url: https://archive.org/details/FormalInvestigationintotheCircumstancesSurroundingtheDowningofIranAirFlight655on3July1988
  - title: "Abkommen USA–UdSSR über Vorfälle auf und über See (INCSEA, 1972), Artikel IV"
    url: https://avalon.law.yale.edu/20th_century/sov008.asp
  - title: "AOPA: Archer intercepted by US Navy Super Hornets near Iran (26. März 2026)"
    url: https://aopa.org/news-and-media/all-news/2026/march/26/archer-intercepted-by-us-navy-super-hornets-near-iran
  - title: "IFALPA Safety Bulletin 23SAB03: Funkrufe von Kriegsschiffen im Pazifik (2023)"
    url: https://www.ifalpa.org/media/3905/23sab03-communication-interference-by-military-warships-in-the-pacific-region.pdf
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – FLAVOR, ID, MOTHER, SCRAMBLE, SHADOW, SWEET, SOUR"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), Kap. I (Führungsstellen der Navy, E-2)"
  - title: "CNATRA-Unterlagen zum Trägerbetrieb (Red Crown, Strike, Marshal)"
  - title: "DVIDS: Admiral calls USS Nimitz incident benign (Februar 2008)"
    url: https://www.dvidshub.net/news/16300/admiral-calls-uss-nimitz-incident-benign
  - title: "Stars and Stripes: Russian aircraft approach USS Ronald Reagan (Oktober 2015)"
    url: https://www.stripes.com/news/pacific/russian-aircraft-approach-uss-ronald-reagan-prompting-us-fighter-jet-scramble-1.375709
---

## Ein Schiff hat keinen eigenen Himmel

Ein Träger fährt weit draußen, die nächste Küste liegt 300 Kilometer entfernt. Auf dem Radar taucht ein Flugzeug auf, kein
Flugplan, keine Antwort auf das IFF. An Land wäre jetzt klar, wer die Regeln macht: der Staat, dem der Luftraum gehört. Hier
draußen gehört er niemandem.

| | An Land, im eigenen Luftraum | Auf See, in internationalen Gewässern |
|---|---|---|
| Wer darf hier fliegen? | nur, wer eine Erlaubnis hat | alle, auch dicht am Schiff |
| Was hört der Fremde? | Anweisungen: Kurs, Höhe, landen | Fragen, Bitten, Warnungen |
| Was macht der Jäger? | führt ihn hinaus oder zur Landung | fliegt daneben und passt auf |

Dafür gilt für alle :term[Due Regard]: frei fliegen, aber mit Rücksicht auf andere. Auch wenn das Schiff vorher bekanntgegeben
hat, dass man Abstand halten soll, bleibt das eine Bitte. Hineinfliegen allein ist kein Grund zu schießen (NWP 1-14M, 2.7.2 und
4.4.7). Wehren darf sich ein Schiff immer – aber nur gegen einen Angriff oder wenn einer unmittelbar bevorsteht. Im
bewaffneten Konflikt gilt anderes Recht.

So klingt es, wenn ein Schiff der Trägergruppe auf Guard fragt. Tippe die Teile an:

::call{id=e4-ship-query}

---

::drill{id=e4-traeger-build-query}

---

## Wenn keine Antwort kommt

Das Flugzeug fliegt weiter auf das Schiff zu. Niemand antwortet. Jetzt wird der Ruf schärfer – er nennt die Gefahr und einen
neuen Kurs:

::call{id=e4-ship-warning}

Den ersten Ruf nennen wir hier **Anfrage**, diesen **Warnung**. Das ist unsere Einteilung, kein amtliches Stufenschema: Der
Bericht, aus dem der Aufbau stammt, trennt beides nicht.

**Schweigen heißt nicht „feindlich“.** Vielleicht hört der Pilot Guard nicht mit. Vielleicht merkt er nicht, dass er gemeint
ist. Verkehrspiloten im Pazifik rät ihr Verband sogar, solche Rufe der Flugsicherung zu melden, statt dem Schiff zu antworten
(IFALPA, 2023). Deshalb schickt der Träger Jäger: Sie sehen nach, was da fliegt.

---

::drill{id=e4-traeger-match-parts}

---

::hangar{id=iran-air-655}

---

::drill{id=e4-traeger-silent-guard}

---

## Vom Deck zum Fremden

Der Alarmstart vom Deck läuft wie an Land (Modul E4, Lektion 2), mit zwei Unterschieden:

- **Am Katapult schweigst du.** Dass du bereit bist, zeigst du mit der Hand (Modul Z4, Lektion 1).
- **Es führt die E-2** – oder ein Lotse auf einem der Schiffe. Bei der Navy heißt er :term[AIC]. Vector, BRAA, „declare“,
  „tally“: Die Wörter kennst du alle schon.

Dann bist du neben dem Fremden. Du meldest wie in Lektion 3, was du siehst, und bekommst den Auftrag:

::call{id=e4-sea-id}

:term[SHADOW] heißt begleiten, nicht drängen. Mit Abstand, gut sichtbar, keine Kurve vor seiner Nase. Die USA und die
Sowjetunion haben das schon 1972 vereinbart: keine Scheinangriffe, kein Kunstflug über Schiffen, besondere Vorsicht bei
Schiffen, auf denen gerade geflogen wird (INCSEA, Artikel IV). Das schützt beide Seiten.

---

::drill{id=e4-traeger-may-do}

---

## Dranbleiben – und abgelöst werden

Solange du neben ihm fliegst, bist du das Auge der E-2. Alles, was sich ändert, meldest du ungefragt: neuer Kurs, neue Höhe,
eine Klappe geht auf. Am häufigsten dreht er einfach:

::call{id=e4-sea-turn}

Begleiten kann dauern. Bevor dein Treibstoff knapp wird, kommt die nächste Rotte. Du gehst erst, wenn sie **beide** sieht – ihn
und dich:

::call{id=e4-sea-handover}

---

::drill{id=e4-traeger-call-turn}

---

## Zurück: Erst beweisen, dass du du bist

Auf dem Heimweg fliegst du auf das Schiff zu, genau wie vorhin der Fremde. Deshalb prüft dich zuerst :term[Red Crown], die
Luftverteidigung der Gruppe, meist auf einem Kreuzer oder Zerstörer:

::call{id=e4-red-crown}

„:term[SWEET]“ – dein IFF antwortet richtig. Bei „:term[SOUR]“ prüfst du den Transponder und fliegst nicht einfach weiter.
Danach kommt Strike:

::call{id=e4-strike}

Ab Marshal geht es weiter wie in Modul Z4, Lektion 2. Du fliegst kein Trägerflugzeug? Dann endet dein Weg an einem Platz an
Land. Anfragen, melden und begleiten gehen genauso.

---

::drill{id=e4-traeger-call-red-crown}

---

## Zwei echte Fälle

**9. Februar 2008, Pazifik.** Eine russische Tu-95 überfliegt die USS Nimitz in etwa 2.000 Fuß. Vier F/A-18 begleiten sie, bis
sie abfliegt. Gefechtsalarm gibt es nicht. Der Chef der US-Marine stuft den Vorfall als harmlos ein: Einen Schutzluftraum um
Schiffe gebe es in internationalen Gewässern nicht (DVIDS).

**27. Oktober 2015, östlich von Korea.** Zwei russische Tu-142 kommen der USS Ronald Reagan bis auf etwa eine Meile nahe, in 500
Fuß. Vier F/A-18 starten. Ein Funkversuch bleibt ohne Antwort. Die Flugzeuge fliegen ab, nichts passiert (Stars and Stripes).

Beide Male in internationalen Gewässern: Die einen durften dort fliegen, die anderen durften danebenfliegen.

## Merke

:::example
**Auf See gibt es nichts zu befehlen.** Das Schiff fragt, bittet, warnt – und nennt zuerst **Kurs, Fahrt und Höhe** des
Flugzeugs, dann sich selbst, **von ihm aus gesehen**. Du auf Guard: still, der Ruf gilt dem Fremden. An die E-2: **ID**, dann auf
**„shadow“** nur „wilco“, danach jede Änderung ungefragt. Heim geht es über **Red Crown** (sweet), **Strike** und **Marshal**, mit der
Side Number.
:::

:::sim{sim=dcs}
**Allein:** Am nächsten kommt die Mission „Bear Intercept“ der F-14: Alarmstart vom Träger, Tu-142 finden, begleiten. Guard-Rufe,
Red Crown und Strike kennt das Funkmenü nicht – sprich sie laut mit. **Mit Menschen:** Einer spielt Schiff und Red Crown, einer
die E-2, einer fliegt den Fremden.
:::

:::sim{sim=bms}
**Allein:** Einen Alarmstart vom Träger oder Red Crown beschreiben die Handbücher nicht. Für das Begleiten nimm die
Trainingsmission 17B „IFF – Intercept“ über Land. **Mit Menschen:** Das Schiff spricht im IVC auf dem Kanal GUARD, die E-2 auf dem
Tactical-Netz.
:::

:::sim{sim=srs}
Alle brauchen Guard im zweiten Empfänger, sonst ruft das Schiff ins Leere. Prüft das vor dem Start. Rollenkarten für zwei bis
fünf Leute stehen unter [Abfangen üben](/wissen/abfangen-ueben).
:::
