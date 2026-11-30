---
id: acls-und-needles
title: Bullseye, ACLS und die drei Modi
category: technik
era: modern
teaser: Zwei Systeme schicken dir Nadeln ins Cockpit, eines kann sogar selbst landen – und der Lotse fragt trotzdem, was du siehst.
sources:
  - title: "DCS Supercarrier Operations Guide – TACAN, ICLS, ACLS (Modes I, II, III), S. 24 (liegt DCS bei)"
  - title: "NAVEDTRA 14342A Air Traffic Controller – PALS Modes of Aircraft Control"
    url: https://navyaviation.tpub.com/14342A/Pals-Modes-Of-Aircraft-Control-397.html
  - title: "NAVEDTRA 14342A – Table 11-12 Approach Weather Minimums"
    url: https://navyaviation.tpub.com/14342A/Table-11-12-Approach-Weather-Minimums-391.html
  - title: "Heatblur F-14 Manual – ARA-63 Control Panel, Radar Beacon (APN-154), AFCS ACL"
    url: https://f14.manuals.heatblur.se/f14ab.html
  - title: "DCS F/A-18C Early Access Guide – Instrument Carrier Landing System (liegt DCS bei)"
---

Ein Träger hat für den Endanflug bei Nacht und Wetter zwei Systeme:

- **ICLS** – das Instrumentenlandesystem des Schiffs, im Funk **„bullseye“**. Es arbeitet wie ein ILS an Land: Sender am Heck
  und an der Insel, Nadeln für Kurs und Gleitpfad. Den Kanal stellst du selbst ein; er steht im Briefing.
- **ACLS** – das Automatic Carrier Landing System. Ein Radar am Schiff verfolgt dich, rechnet deine Abweichung aus und
  schickt sie per Datenlink ins Cockpit. Weil es die Bewegung des Schiffs ausgleicht, bleibt der Gleitpfad auch bei Seegang
  ruhig (DCS Supercarrier Guide).

ACLS kennt drei Arten, dich zu führen (DCS Supercarrier Guide; NAVEDTRA 14342A, PALS):

| Modus | Wer fliegt? |
|---|---|
| **Mode I** | Das Flugzeug selbst, gekoppelt an den Autopiloten – bis aufs Deck („coupled“). Mode IA: gekoppelt bis zur Mindesthöhe, dann von Hand. |
| **Mode II** | Du – von Hand nach den ACLS-Nadeln, wie bei einem ILS. |
| **Mode III** | Du – nach den Worten des Lotsen, ohne Nadeln (Carrier Controlled Approach, wie das PAR an Land). |

Deshalb das **„say needles“**: Hat das Radar dich erfasst, fragt Approach, was deine Nadeln zeigen. Stimmt es mit dem Radar
überein, kommt „concur“ – und in DCS „fly Mode 2“: Nadeln von Hand fliegen. Stimmt es nicht, heißt es „disregard needles“,
und du fliegst nach ICLS („downgrade fly bullseye“) oder nach Mode III (NAVEDTRA 14342A).

Wie tief man so kommt, hängt am Verfahren: Für Jets nennt das Lotsenhandbuch mit ICLS allein 300 ft und ¾ NM Sicht, mit den
ACLS-Modi IA, II und III 200 ft und ½ NM (NAVEDTRA 14342A, Tab. 11-12). Darunter hilft nur noch der Ball.

**In der F-14** stellt der Pilot den ICLS-Kanal am ARA-63-Pult vorn ein; der RIO schaltet die Radarbake APN-154 auf ACLS,
damit das Schiffsradar das Flugzeug sauber verfolgt. Gekoppelt landet die Tomcat über den Autopiloten im Modus ACL (Heatblur
F-14 Manual). **In der Hornet** wählst du ICLS am UFC; die Nadeln erscheinen im HUD (DCS F/A-18C Guide).
