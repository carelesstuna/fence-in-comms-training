---
id: e4-luftraum
module: e4
order: 1
title: Wem gehört der Himmel?
summary: Ein unbekanntes Flugzeug vor der Küste. Wo die Grenze liegt, wer den Alarm auslöst, wer dich führt – und wie du nach dem Fremden fragst.
minutes: 11
xp: 100
goals:
  - text: "Du weißt, wo das Staatsgebiet endet und was dahinter gilt."
    steps: [e4-luftraum-rest, e4-luftraum-outside]
  - text: "Du fragst die Leitstelle, wo der Fremde ist und wer er ist."
    steps: [e4-luftraum-call-bogey-dope, e4-luftraum-call-declare]
  - text: "Du weißt, wer befiehlt, wer führt und was „bogey“ bedeutet."
    steps: [e4-luftraum-who, e4-luftraum-words]
sources:
  - title: "NWP 1-14M Commander's Handbook on the Law of Naval Operations (März 2022), Abs. 2.7.1–2.7.2.3 (Luftraum, 12 NM, Due Regard, ADIZ)"
    url: https://usnwc.libguides.com/ld.php?content_id=66281931
  - title: "Chicagoer Abkommen, Art. 3 (Staatsflugzeuge, Erlaubnis, Due Regard)"
    url: https://treaties.un.org/doc/Publication/UNTS/Volume%2015/volume-15-II-102-English.pdf
  - title: "Bundeswehr: Sicherheit im Luftraum über der Ostsee – Fragen und Antworten"
    url: https://www.bundeswehr.de/de/organisation/luftwaffe/aktuelles/sicherheit-im-luftraum-ostsee-faq-6103758
  - title: "NATO: Air Defence (CAOC Uedem, Torrejón, Bodø)"
    url: https://www.nato.int/en/what-we-do/deterrence-and-defence/nato-air-defence
  - title: "Bundeswehr: Air Policing – Sicherheit im Luftraum (Alarmrotte, COMLOSS)"
    url: https://www.bundeswehr.de/de/organisation/luftwaffe/air-policing-sicherheit-luftraum
  - title: "AIP Korea ENR 5.2 – KADIZ"
    url: https://aim.koca.go.kr/eaipPub/Package/2025-03-06/html/eAIP/KR-ENR-5.2-en-GB.html
  - title: "ATP 1-02.1 Multi-Service Brevity Codes (Mai 2020, Change 1 April 2021) – BOGEY, BANDIT, HOSTILE, RIDER, STRANGER"
    url: https://www.alssa.mil/MTTPs/Brevity/
  - title: "ATP 3-52.4 „Air Control Communication“ (2. Sept. 2021), S. 50–52 (Declare, Bogey Dope)"
---

## Ein Punkt vor der Küste

Du fliegst Patrouille über dem eigenen Land. Dann meldet sich die Leitstelle:

::call{id=e4-coast-bogey}

Niemand hat dieses Flugzeug angemeldet, und niemand weiß, wer darin sitzt. Bevor du irgendetwas tust, zählt eine Frage:
**Wo ist es?**

| Wo | Wem gehört der Luftraum? | Was darf der Staat? |
|---|---|---|
| bis **12 NM** vor der Küste | dem Staat | eine Erlaubnis verlangen, einen Kurs vorschreiben, eine Landung anordnen |
| weiter draußen | niemandem – **internationaler Luftraum** | hinfliegen, nachsehen, ansprechen, begleiten |

Schiffe dürfen durch die 12 NM friedlich hindurchfahren. Für fremde Flugzeuge gilt das nicht: Sie brauchen dort immer eine
Erlaubnis (NWP 1-14M, 2.7.1).

:::tip
„Miles off the coast“ zählt von der Küste, BRAA zählt **von dir aus**. Ist die Meldung schon alt, holst du dir mit „bogey
dope“ eine frische (Modul E1, Lektion 5).
:::

---

::drill{id=e4-luftraum-rest}

---

::drill{id=e4-luftraum-call-bogey-dope}

---

## Zwei ganz verschiedene Fremde

Auf dem Radar sehen beide gleich aus: ein Punkt ohne Namen. Dahinter stecken meist zwei sehr verschiedene Fälle.

| | Ziviles Flugzeug ohne Funk | Fremdes Militärflugzeug |
|---|---|---|
| Warum? | falsche Frequenz, Zahlendreher, Defekt | Aufklärung, Überflug, Übung |
| Wo? | meist im eigenen Luftraum | meist im internationalen Luftraum |
| Was willst du? | den Funk wieder in Gang bringen, eine Entführung ausschließen | wissen, wer es ist, und dranbleiben |
| Musst du mit ihm reden? | ja, auf Guard (Lektion 4) | oft genügt es, dass er dich sieht |

Der erste Fall heißt :term[COMLOSS]. In Deutschland ist er der häufigste Grund für einen Alarmstart, etwa ein- bis zweimal
im Monat. Gefährlich ist er fast nie, aber sicher weiß man es erst, wenn jemand nachgesehen hat.

Der zweite Fall ist meist **erlaubt**. Über der offenen See darf ein Militärflugzeug auch ohne Flugplan und
Transponder fliegen. Es muss dann nur selbst Abstand zum zivilen Verkehr halten, das nennt man :term[Due Regard].

---

::drill{id=e4-luftraum-outside}

---

## Wer schickt dich, wer führt dich?

Manche Länder legen vor ihre Grenze noch eine Zone, die :term[ADIZ]. Wer hineinfliegt, soll sich zu erkennen geben:
Flugplan, Funk, Transponder. **Hoheitsgebiet ist sie nicht**. Sie verschafft nur Zeit. Südkorea hat eine, Japan und die USA
auch.

Antwortet dort niemand, läuft in einem NATO-Land diese Kette:

1. Die **Flugsicherung** oder das Radar bemerkt: Der gehört nicht hierher, oder er antwortet nicht.
2. Das :term[CAOC] entscheidet, dass zwei Jäger starten. Es sitzt weit weg und spricht nicht mit dir.
3. Das :term[CRC], eine Radarleitstelle am Boden, führt dich hin. **Diese Stimme hörst du.** In der App heißt sie Leitstelle.
4. Die :term[Alarmrotte], also ihr zwei, sieht nach und meldet.

Hat jemand ein ziviles Flugzeug mit Gewalt übernommen (:term[RENEGADE]), führt nicht mehr die NATO, sondern der Staat selbst.
Ob und wann du Waffen einsetzen darfst, steht immer im Missionsbriefing.

---

::drill{id=e4-luftraum-who}

---

## Wer ist das? – declare

Weiß die Leitstelle inzwischen mehr? Das fragst du mit „declare“, wie in Modul E1, Lektion 7:

::call{id=e4-declare}

Die Antwort ist ein einziges Wort, und jedes sagt etwas anderes:

- :term[BOGEY]: unbekannt. Bei der Luftpolizei der Normalfall.
- :term[RIDER]: auch unbekannt, hält sich aber an die Regeln des Luftraums. Also keine Eile.
- :term[STRANGER]: Verkehr, der mit deinem Auftrag nichts zu tun hat. Pass auf, dass ihr euch nicht zu nahe kommt.
- :term[BANDIT]: als Gegner erkannt, aber **keine** Freigabe zum Schießen.
- :term[HOSTILE]: als Gegner erkannt, Waffen nach den Einsatzregeln frei.

:::warn
„Bogey“ heißt nicht „Gegner“. Der Unbekannte vor der Küste kann genauso gut ein Geschäftsreiseflugzeug mit falsch
eingestellter Frequenz sein.
:::

---

::drill{id=e4-luftraum-call-declare}

---

::drill{id=e4-luftraum-words}

---

::hangar{id=zwoelf-meilen}

---

## Merke

:::example
**Erst: Wo ist er?** Bis 12 NM vor der Küste gehört der Luftraum dem Staat, dahinter ist er international. Eine ADIZ ist kein
Hoheitsgebiet. **Dann: Wer ist er?** „bogey dope“ fragt, wo er steht, „declare“ fragt, wer er ist. „Bogey“ heißt nur
unbekannt. Das CAOC befiehlt, das CRC führt, ihr seht nach.
:::

:::sim{sim=dcs}
**Allein:** Der KI-AWACS (Menü **F7**) kennt BOGEY DOPE und DECLARE. Statt „bogey“ antwortet er mit **„unknown“**, das ist nur
in DCS so. Eine Grenze kennt er nicht: Wo der Luftraum anfängt, steht im Missionsbriefing. **Mit Menschen:** Ein Mitspieler
übernimmt die Leitstelle, sagt „bogey“ und nennt die Entfernung zur Grenze.
:::

:::sim{sim=bms}
**Allein:** „Declare“ im AWACS-Menü antwortet mit Friendly, Bogey, Bandit, Hostile oder Furball (Comms & Nav Book, S. 46–48).
In der Kampagne herrscht Krieg, dort ist fast alles feindlich. Wie sich Luftpolizei anfühlt, zeigt die Trainingsmission
**17B**. **Mit Menschen:** Der Spieler am Radar führt und nennt die Grenze.
:::

:::sim{sim=srs}
**Allein** hilft SkyEye auf DCS-Servern: Es versteht BOGEY DOPE und DECLARE, bei DECLARE musst du die Position mitsprechen.
**Mit Menschen** vereinbart ihr vor dem Flug, welche Linie die Grenze ist und wer die Leitstelle spielt.
:::
