---
id: track-c-l7
module: e3
order: 7
title: "AH-64 und F-16: 5-Line und SEAD-Calls"
summary: Der 5-Line als kurzes Briefing für Kampfhubschrauber – und was Magnum, Singer und Co. auf einer CAS-Station bedeuten.
minutes: 9
xp: 80
layer: community
goals:
  - text: "Du weißt, wann ein 5-Line statt eines 9-Line kommt, und schreibst ihn mit."
    steps: [track-c-l7-when, track-c-l7-decoder]
  - text: "Du verstehst SEAD-Calls wie „magnum“ und „singer“ und warnst deinen Flight."
    steps: [track-c-l7-match, track-c-l7-magnum, track-c-l7-singer]
sources:
  - title: "1st RRF Training Directory: JTAC Communications (5-Line)"
    url: https://1st-rapid-response-force-training-directory.readthedocs.io/aviation/jtac_communications.html
  - title: "Wikipedia: Multiservice tactical brevity code (Zusammenfassung der ATP 1-02.1, April 2025): MAGNUM, SLAPSHOT, MUD, DIRT, SINGER, DEFENDING"
    url: https://en.wikipedia.org/wiki/Multiservice_tactical_brevity_code
---

## Der 5-Line

Kampfhubschrauber wie der AH-64D greifen tief und nah bei den eigenen Leuten an. Für sie gibt es ein kürzeres Briefing,
den **5-Line**. Er beginnt bei den Freunden und beschreibt das Ziel von dort aus.

::call{id=track-c-fiveline}

:::aircraft{aircraft=ah64}
Im AH-64D sind die beiden FM-Geräte für die Bodentruppen da. Den JTAC hörst du dort, nicht auf UHF.
:::

---

::hangar{id=fuenf-zeilen-fuer-hubschrauber}

---

::drill{id=track-c-l7-when}

---

::drill{id=track-c-l7-decoder}

---

## Was du auf der Station noch hörst

Über einer CAS-Station fliegen oft F-16-Flights, die die Flugabwehr niederhalten. Ihre Calls hörst du auf dem
Package-Netz:

::call{id=track-c-magnum}

| Wort | heißt |
|---|---|
| :term[MAGNUM] | eine eigene Anti-Radar-Rakete (HARM) ist unterwegs |
| :term[SLAPSHOT] | Aufforderung: sofort eine HARM auf diese Bedrohung |
| :term[DIRT] / :term[MUD] | dein Radarwarngerät zeigt ein Bodenradar (Suche bzw. Track) |
| :term[SINGER] | dein Radarwarngerät zeigt einen SAM-Start |
| :term[DEFENDING] | du manövrierst gegen die Bedrohung |

Bekommst du selbst einen Start angezeigt, muss dein Flight es sofort wissen:

::call{id=track-c-singer}

---

::drill{id=track-c-l7-match}

---

::drill{id=track-c-l7-magnum}

---

::drill{id=track-c-l7-singer}

---

## Merke

:::example
5-Line: **Observer – Freunde – Ziel von den Freunden aus – Zielbeschreibung – Restriktionen**. Magnum = eigene HARM
unterwegs, Singer = SAM-Start auf dem RWR, Defending = du weichst aus.
:::
