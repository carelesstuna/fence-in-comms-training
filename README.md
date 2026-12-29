# Fence In Comms Training

*English · [Deutsch](README.de.md)*

**Military aviation radio training for flight-sim pilots** – for DCS World, Falcon BMS, IL-2 Sturmovik and
anyone who flies with SimpleRadio (SRS) on a multiplayer server.

*"Fence in"* is the call a flight makes right before it enters the operating area: switches set, ready. This app
is the step before that call – so that when you key the mic on a server full of real people, you sound like you
belong there.

> **Language:** The app is currently in **German** (explanations and menus). Radio calls stay in their original
> **English** phraseology. More languages are planned.

![Every radio call broken down into its parts](docs/screenshots/funkspruch-anatomie.png)

## What it does

- **Every call, dissected.** Each transmission is split into its parts – who is called, who is calling, what is
  wanted – and every part is explained. Tap a segment to see why it is there.
- **Theory and practice, alternating.** Short lessons with clear learning goals, drills, placement tests, module exams
  and checkrides for the next rank.
- **A short way in.** "Mein erster Serverabend" (my first evening on a server) recommends six lessons across the
  modules – about 45 minutes until you can take off with others.
- **Never the same mission twice.** Callsigns, airfields, runways, frequencies, numbers and 9-lines are rolled
  fresh every time.
- **Scenarios with a kneeboard.** You get the line-up card, dial in the frequencies yourself and work through
  check-in, readbacks and waiting for your turn.
- **The other side reacts.** Read back a wrong number and the tower answers "negative" with the right one. Without a
  correct "in" call the JTAC says "continue", not "cleared hot".
- **Real airfields.** 15 airfields from Georgia, Korea, Nevada, the Marianas and the Persian Gulf, with the taxiways
  that lead to the runway in use, airport charts, approach charts and an ATIS to copy.
- **Speak or type.** Optional speech recognition (whisper.cpp) and radio voices for the other stations
  (Kokoro-82M, with AM, FM and intercom sound) run entirely on your own PC. Three levels of difficulty decide whether
  you can read a call along, see it only while the voice speaks, or have to rely on your ears.
- **Sim-agnostic.** Official phraseology first, then community practice, then the details of each sim (DCS, BMS,
  IL-2, SRS) – filtered by the sims and aircraft in your profile.
- **Hangar, topics and glossary.** More than 100 background cards on history, technology and physics, 18 topic pages to
  look things up, more than 200 brevity codes, prowords and the phonetic alphabet.

<p>
  <img src="docs/screenshots/ausbildung.png" alt="Training path with modules and lessons" width="49%">
  <img src="docs/screenshots/szenario-briefing.png" alt="Scenario briefing with the kneeboard card of an alert pair" width="49%">
  <img src="docs/screenshots/abfangen.png" alt="Interactive sketch: intercepting an unidentified aircraft" width="49%">
  <img src="docs/screenshots/anflugkarte.png" alt="Approach chart with an explanation of the missed approach" width="49%">
</p>

### Curriculum

The curriculum follows the path of a flight school: first the traffic pattern, then cross-country, emergencies,
formation and IFR. After that come add-on qualifications for your aircraft, mission training and full missions. All
modules are available. Every rank from Wingman to Mission Commander has its own checkride; nothing is locked – the
path only recommends.

| | Topics |
|---|---|
| **Basic training** | |
| Module 1 – Traffic pattern without a tower | Self-announcing, the CTAF, numbers, alphabet, taxiing, the pattern and its calls, joining, talking to other traffic, radio physics, overhead break |
| Module 2 – Cross-country with ATC | Charts, frequency plan, ATIS, crew chief, roger and wilco, readback, radio check, ground, tower, departure, flight following, arrival, radio horizon |
| Module 3 – Guard & emergencies | Guard, mayday and pan-pan, fuel emergencies, lost, radio failure and light signals, emergency landing, helping others |
| Module 4 – Formation | Callsigns in a flight, lead and wingman, two radios, comm card, push, the flight on the ground, formation calls, fuel, both blind and NORDO – checkride for **Wingman** |
| Module 5 – IFR | Clearance, departure, center, approach charts, holding and ILS, RAPCON and PAR, missed approach and lost comms, lost wingman – checkride for **Element Lead** |
| **Add-on qualifications** | |
| Module Z1 – Multi-crew | Who talks where, intercom discipline, checklists on the ground, callouts in flight (F-14, F-4E, F-15E) |
| Module Z2 – Warbirds & Cold War | Channels instead of presets, IL-2 without a radio, GCI instead of AWACS |
| Module Z3 – Air-to-air refueling | Tanker card and first call, rendezvous, boom, basket, breakaway, EMCON |
| Module Z4 – Carrier operations | Deck and catapult, marshal, case I, case III and II, ball call, LSO, bolter and bingo (F/A-18, F-14) |
| **Mission training** | |
| Module E1 – AWACS, bullseye & brevity | Fence in/out, check-in, bullseye, BRAA and bogey dope, picture, declare, CAP station, a mission as a flight |
| Module E2 – Air combat as a flight | Commit, targeting in a 2-ship, fox and timeline, spiked and defensive, engaged and supporting, splash and bugout – checkride for **Flight Lead** |
| Module E3 – CAS with a JTAC | JTAC check-in, 9-line, talk-on, in/off, cleared hot |
| Module E4 – Air policing and interception | Airspace and rules, scramble, identifying and reporting, calling an unknown aircraft on Guard, from the carrier, being intercepted yourself |
| **Full missions** | |
| Module GM – Full missions | The frag as a timetable, hand-offs between stations, whole missions from preparation to landing (DCA, CAS, from the carrier, with a tanker) – checkride for **Mission Commander** |

## Installation (Windows)

1. Download `Fence-In-Comms-Training_<version>_x64-setup.exe` only from GitHub:
   [Releases](https://github.com/carelesstuna/fence-in-comms-training/releases). The installer is not code-signed, so a
   repackaged copy from Discord, a forum or a mod site cannot be told apart from the real one.
2. Optional: compare the checksum with `SHA256SUMS.txt` (PowerShell: `Get-FileHash <file>`). Installers are
   built by GitHub Actions from the public source; this proves that a file was built by the release workflow from
   that version's tag:

   ```
   gh attestation verify <file> --repo carelesstuna/fence-in-comms-training --signer-workflow carelesstuna/fence-in-comms-training/.github/workflows/release.yml --source-ref refs/tags/v<version>
   ```
3. Run the installer. It installs for your user only and needs no admin rights. Because it is not code-signed,
   Windows SmartScreen may warn you: *More info → Run anyway*.
4. **Updates:** the app does not update itself or check in the background. In the app, Einstellungen → Lizenzen →
   *Nach Updates suchen* opens the releases page. Install a new version over the old one; your progress stays.

**Requirements:** Windows 10 or 11, 64-bit. WebView2 is installed automatically if it is missing. Optional
downloads inside the app, offered on first start and later under Einstellungen (settings): a speech recognition model (small.en,
about 190 MB; other sizes available) and the radio voices (about 330 MB). With a Vulkan-capable graphics
card, speech recognition usually takes less than a second per call; on the CPU it takes a few seconds.

**Privacy:** no account, no telemetry, no ads. The app only goes online when you click to download something:
speech models and voices from huggingface.co (the files come from Hugging Face's content delivery network); every
file is checked against a fixed SHA-256 checksum. If WebView2 is missing, the installer gets it from Microsoft;
WebView2 itself follows your Windows diagnostic data settings. Your progress stays on your PC; you can export and
import it. Paths and some error messages in the app contain your Windows user name – check before you paste a
screenshot or an error message into an issue.

## Built by AI – standing on the shoulders of thousands

Let's be honest up front: almost everything in this repository was written by an AI (Claude by Anthropic) – the
code, the 112 lessons, the 1,200-odd drills, the glossary, the hangar stories, the tests and, yes, this README too.
My own contribution: the need ("I want to stop sounding like a tourist on SRS"), a lot of guiding and steering
("no, a wingman would never say that"), testing – and pressing the push-to-talk key far more often than any real
pilot ever would. So think of me less as the author and more as a flight lead whose vocabulary is mostly
"push two", "fence in" and the occasional "say again?".

The AI, in turn, could only do this because thousands of very clever people put in millions of hours of hard work
long before anyone asked it to: pilots, air traffic controllers, JTACs and instructors who wrote down how radio
really works; the authors of FAA, ICAO and military publications; the developers of DCS World, Falcon BMS, IL-2
and their modules, who built radios and manuals in astonishing detail; the communities with their wikis, SOPs,
server briefings, comm cards and endless forum threads; the people behind SimpleRadio, whisper.cpp, Kokoro,
ONNX Runtime, Tauri, React and hundreds of other open-source projects – and everyone whose writing the model
learned from in the first place. If something in here is good, it is theirs. If something is wrong, it is ours:
please open an issue. The AI will apologise profusely (it is really good at that) and fix it.

## Status and feedback

Version 0.6 – early public release; what changed is in the [changelog](CHANGELOG.md). Bugs, wrong phraseology, ideas: please open an
[issue](https://github.com/carelesstuna/fence-in-comms-training/issues) and paste the small `Ref …` line shown
below the exercise (a click copies it). Corrections from real-world pilots, controllers, JTACs and veteran simmers are
especially welcome. How to contribute: [CONTRIBUTING.md](CONTRIBUTING.md).

### Known limitations

- **Spoken numbers: digit-by-digit can't be checked.** The speech recognition (Whisper) always writes numbers as
  digits – "three five zero decimal five" and "three hundred fifty point five" both become "350.5". The app can only
  check the value, so both count as correct. Say numbers digit by digit anyway, as on the radio. When typing,
  digits instead of words cost a few points (except in module E3 and for calculation answers), so there the form is
  checked.
- Whisper writes "five one" as "5.1", "5-1", "51" and more; the app reads these as "five one" when that gives the
  expected number, and shows recognised numbers in words.

## Development

```bash
npm install
npm run dev        # run the app in the browser
npm run validate   # check all content files
npm test           # unit tests
npm run test:e2e   # browser smoke tests (Playwright, once: npx playwright install chromium)
npm run test:coverage  # unit tests with a coverage report in coverage/
```

- Building the desktop app (Tauri): [docs/desktop-app.md](docs/desktop-app.md)
- Speech recognition: [docs/spracherkennung.md](docs/spracherkennung.md), radio voices: [docs/audio.md](docs/audio.md)
- Content format (lessons, calls, drills): [content/README.md](content/README.md)

The documentation is in German and covers building, setup and usage. Planning and research notes, measurements
and test logs are not part of the public repository.

## License

- Code: MIT, see [LICENSE](LICENSE)
- Learning content in `content/`: CC BY-SA 4.0, see [LICENSE-CONTENT.md](LICENSE-CONTENT.md) (including the
  attribution for material from Wikipedia)
- Security issues: please report them privately, see [SECURITY.md](SECURITY.md).
- Third-party components: under their own licenses. The full list with all license texts is generated at build
  time (`LICENSES.txt`, in the app under Einstellungen → Lizenzen). Texts for packages without their own license file
  are in [third-party-licenses/](third-party-licenses/).

Contributions to `content/` are licensed under CC BY-SA 4.0, contributions to the code under MIT.

## Legal

Independent, non-commercial hobby project – for flight-simulation training only, not an official source and
not intended for real-world aviation. Names of simulators, software, organisations and aircraft may be
trademarks of their respective owners and are used only to describe what the content refers to; there is no
affiliation with them. Details: [LEGAL.md](LEGAL.md).
