# Desktop-App (Tauri 2)

Tauri als dünne Hülle um die Web-App, dazu die Spracherkennung mit whisper.cpp (`whisper.dll` im App-Prozess,
`whisper-cli` als Rückfallebene). Die Browser-Version bleibt unverändert lauffähig (`npm run dev`, `npm run build`);
dort erkennt transformers.js.

## Bauen

Einmalig: rustup (MSVC) und die MSVC-Build-Tools mit Windows-SDK; mehr braucht die Rust-Hülle nicht (auch aws-lc-rs,
die TLS-Bibliothek für Downloads, baut unter Windows ohne CMake und NASM). WebView2 ist unter Windows 10/11
vorhanden. Die Rust-Version steht fest in `src-tauri/rust-toolchain.toml`; rustup lädt sie beim ersten `cargo`-Aufruf
in `src-tauri` selbst (lokal und in der CI derselbe Compiler).

```
npm run desktop:dev     # Fenster mit Hot Reload (Vite auf Port 5185)
npm run desktop:build   # Release: NSIS-Installer + SHA256SUMS.txt
```

- Ergebnis unter `src-tauri/target/release/bundle/`:
  - `nsis/Fence In Comms Training_<Version>_x64-setup.exe`: Installer pro Benutzer, ohne Admin (rund 13 MB)
  - `SHA256SUMS.txt`
- **Ausgeliefert wird nur der Installer.** Er installiert nach `%LOCALAPPDATA%\Fence In Comms Training` (exe,
  `LICENSES.txt`, `whisper\`, `uninstall.exe`), mit Eintrag unter HKCU und Verknüpfungen im Startmenü und auf dem
  Desktop. Deinstallieren entfernt Programm, Verknüpfungen und Eintrag; Fortschritt (Spiegel-Datei), WebView2-Profil
  und Modell-Ordner bleiben liegen, wenn man „App-Daten löschen“ nicht anhakt.
- Beim ersten Bauen lädt Cargo die Rust-Crates von crates.io, und der Tauri-Bundler lädt einmalig die
  NSIS-Werkzeuge nach `%LOCALAPPDATA%\tauri`.
- `desktop:build` baut mit `--locked`: Cargo nimmt genau die Stände aus `Cargo.lock` und bricht ab, statt die Datei
  still zu aktualisieren. Nach einer Änderung an `Cargo.toml` (auch der Version) einmal `cargo check` in `src-tauri`
  laufen lassen und `Cargo.lock` mit committen.
- **Spracherkennung fürs Paket:** `desktop:build` ruft zuerst `scripts/stage-asr.ts` auf. Das legt
  `whisper.dll`, `whisper-cli` und die ggml-DLLs sowie die Lizenzangaben nach `src-tauri/asr-bundle/` (nicht in Git).
  Die whisper.cpp-Version steht nur in `WHISPER_VERSION` in `.github/workflows/release.yml`; `fetch-asr`, `stage-asr`
  und ein Test lesen sie von dort, die Rust-Bindungen prüfen sie per Test.
  Voraussetzung: am besten die selbst gebaute Vulkan-Version in `.asr` (siehe
  [`spracherkennung.md`](spracherkennung.md)); ohne sie kommt das CPU-Release ins Paket
  (`npm run fetch-asr`), das die Visual-C++-Laufzeit braucht.
- **Kein Modell im Installer:** Der Installer bleibt klein (auch jedes Update), die App lädt das Modell
  beim ersten Sprechen auf Klick nach. Ohne Internet legt man die Modelldatei selbst in den
  Modell-Ordner.
- `tauri.release.json` ergänzt beim Release-Build die Ressourcen `LICENSES.txt` und `whisper\`. Sie
  entstehen erst beim Build, deshalb stehen sie nicht in `tauri.conf.json`, sonst scheitert
  `desktop:dev`. Beim Entwickeln (`desktop:dev`) findet die App whisper.cpp und die Modelle direkt in
  `.asr`.

## Release über GitHub Actions

- `.github/workflows/checks.yml`: bei jedem Push auf `main`, jedem Pull Request und vor jedem Release:
  - Ubuntu: Typprüfung, Lint, Inhaltsprüfung, Unit-Tests mit Abdeckungsbericht (Artefakt „coverage“, ohne Schwelle;
    lokal `npm run test:coverage`), Smoke-Tests im Browser (Playwright gegen `vite build` + `vite preview`, Ordner
    `e2e/`; lokal `npm run test:e2e`) und `npm audit`.
  - Windows: `cargo test --locked` und `cargo clippy --locked --all-targets -- -D warnings` für die Rust-Hülle.
  - `cargo audit` (Ubuntu) über `Cargo.lock`.
  - Die beiden Audits melden nur (Schritt gelb), sie halten den Lauf nicht an.
- `.github/workflows/release.yml` (Windows):
  - Jeder Push auf `main` baut den Installer zur Probe; er liegt 30 Tage als Artefakt am Workflow-Lauf.
  - Ein Versions-Tag `v<Version>` (muss zu `version` in `package.json`, `tauri.conf.json` und `Cargo.toml` passen)
    startet die Checks (`checks.yml`) und baut parallel, benennt den Installer ohne Leerzeichen
    (`Fence-In-Comms-Training_<Version>_x64-setup.exe`), schreibt `SHA256SUMS.txt`, hängt eine Herkunftsbescheinigung
    an (`gh attestation verify`) und legt – erst wenn alle Checks grün sind – einen **Release-Entwurf** an.
    Veröffentlicht wird von Hand auf GitHub; Text aus `.github/release-notes.md`, „What's new“ aus dem Abschnitt der
    Version in `CHANGELOG.md` (fehlt er, steht dort ein Platzhalter).
  - whisper.cpp (Version in `WHISPER_VERSION` oben im Workflow) baut der Workflow selbst mit Vulkan (Vulkan SDK per
    Prüfsumme geprüft, statische C-Laufzeit, ohne OpenMP); ein Schritt bricht ab, wenn die Dateien doch die
    Visual-C++-Laufzeit brauchen.
  - **Auf Tags ohne Cache:** whisper.cpp und alle Crates entstehen in diesem Lauf, nichts kommt aus dem Actions-Cache
    (den auch andere Läufe beschreiben können). So stammt jede Datei im bescheinigten Installer aus diesem Lauf; das
    kostet einige Minuten. Probe-Builds auf `main` nutzen den Cache für whisper.cpp und die Crate-Downloads (nicht
    `target`, kein Rückfall auf ältere Einträge).
  - Feste Stände: Runner-Images (`windows-2025`, `ubuntu-24.04`), Node (exakte Version), Rust aus
    `rust-toolchain.toml`, Actions per Commit. Kein Checkout lässt das Token auf der Platte (`persist-credentials:
    false`). `scripts/release-config.test.ts` prüft das alles.
- **Einstellungen im öffentlichen Repo (macht der Maintainer auf GitHub):** ein Tag-Ruleset für `v*`, damit nur der
  Maintainer Release-Tags setzt; „Private vulnerability reporting“ für `SECURITY.md`; Dependabot-Alerts.
- Ablauf für eine neue Version:
  1. **Changelog:** `git log v<letzte Version>..HEAD` zeigt alle Änderungen seit dem letzten Release.
     Daraus einen Abschnitt `## <Version> – <Datum>` oben in `CHANGELOG.md` schreiben – was sich für Nutzer ändert,
     englisch, darunter `### Deutsch`; Tests, Plan und Umbauten ohne Wirkung weglassen. Die Commits sind die
     Quelle, eine eigene Liste wird nebenher nicht gepflegt.
  2. `version` in `package.json`, `tauri.conf.json` und `src-tauri/Cargo.toml` erhöhen, in `src-tauri` einmal
     `cargo check` (aktualisiert `Cargo.lock`), `npm run check-version` (alle vier Stellen gleich?), dann
     `npx tsx scripts/released-ids.ts`: trägt die IDs
     dieser Version (Module, Lektionen, Übungen, Abzeichen …) in den Schnappschuss `src/core/released-ids.json` ein.
     Fehlt eine schon veröffentlichte ID, meldet es sie – umbenannte Übungen in `RENAMED_DRILLS`
     (`src/state/persisted.ts`), ersatzlos gestrichene IDs unter `retired` im Schnappschuss eintragen. Alles zusammen
     committen.
  3. Pushen, dann `git tag v<Version>` und `git push origin v<Version>` – der Workflow baut daraus den
     Release-Entwurf.

## Festlegungen, die sich nicht mehr ändern dürfen

- **App-Kennung `io.github.carelesstuna.fence-in-comms-training`.** Sie bestimmt den Datenordner von WebView2 (localStorage)
  und den Ordner der Spiegel-Datei. Seit der ersten Veröffentlichung lässt sie sich nicht mehr ändern.
- **`useHttpsScheme: false`.** Die App läuft unter `http://tauri.localhost`, das gilt als sicherer
  Kontext (Mikrofon erlaubt). Wer das umschaltet, verliert den localStorage.

## Fortschritt

- localStorage im WebView2 bleibt der Arbeitsspeicher.
- Jede Änderung geht gebündelt (400 ms) zusätzlich in eine Datei:
  - `%APPDATA%\io.github.carelesstuna.fence-in-comms-training\fortschritt.json`
  - Die vorige Fassung bleibt als `fortschritt.vorher.json` liegen.
- Ist localStorage beim Start leer, kommt der Stand aus der Datei zurück. Geprüft wird er danach wie
  jeder gespeicherte Stand.
- Code: `src/state/persisted.ts` (Abschnitt Datei-Spiegel, getestet), `src/platform/desktop.ts`,
  `src-tauri/src/lib.rs`. `@tauri-apps/api` wird nur in der Desktop-App geladen.

## Spracherkennung

- **whisper.cpp im App-Prozess** (`src-tauri/src/asr.rs`, `src-tauri/src/asr/whisper_dll.rs`), kein
  `whisper-server` (offener Port ohne Zugangsschutz). Die App schickt die Aufnahme als WAV (16 kHz mono) samt Prompt;
  Rust lädt einmal `whisper.dll` aus `whisper\` (über die C-Schnittstelle, `libloading`), hält das Modell geladen und
  übergibt die Abtastwerte direkt – keine Datei, kein zweiter Prozess. Neu geladen wird nur bei anderem Modell oder
  geänderter Einstellung „Grafikkarte nutzen“. Die Erkennung läuft wie bei `whisper-cli` (Beam-Suche 5, Temperatur-Stufen,
  Prompt, Englisch), ein Lauf zur Zeit.
  - DLLs sucht Windows nur in `whisper\` und System32; die Rechenteile von ggml (CPU, Vulkan) lädt die App nur aus
    `whisper\`. Vorher entfernt sie `GGML_*`- und `VK_*`-Variablen aus der eigenen Umgebung, damit keine fremde
    Einstellung einen anderen Ordner oder ein anderes Gerät unterschiebt.
  - Version (`whisper_version`) und Aufbau der Parameter-Strukturen werden beim Laden geprüft; passt etwas nicht, bleibt
    die DLL ungenutzt.
  - Auf der Grafikkarte ist das rund viermal schneller als ein eigener `whisper-cli`-Prozess je Funkspruch, bei
    gleichem Text. Der erste Lauf nach dem Laden des Modells dauert knapp eine Sekunde länger.
- **Rückfallebene `whisper-cli`:** Lädt die DLL nicht oder ist die Aufnahme kein WAV mit 16 kHz, mono, 16 bit, startet
  Rust wie früher `whisper-cli` ohne Konsolenfenster und gibt ihm die Aufnahme über stdin. Hängt ein Lauf in der DLL
  über das Zeitlimit hinaus (plus 15 s Gnadenfrist), gilt sie für den Rest der Sitzung als gescheitert, und es rechnet
  `whisper-cli` auf der CPU.
- **Absturz-Merker:** Während die DLL lädt oder rechnet, liegt `erkennung-laeuft.txt` (Inhalt: App-Version) im Ordner
  `%LOCALAPPDATA%\io.github.carelesstuna.fence-in-comms-training`. Stürzt die App dabei ab, findet sie die Datei beim
  nächsten Start und nimmt bis zum nächsten Update `whisper-cli` (eigener Prozess, ein Absturz reißt die App nicht mit).
  Wer es erneut mit der DLL versuchen will, löscht die Datei.
- **Programmordner:** `whisper\` (`whisper.dll`, `whisper-cli.exe` und die ggml-DLLs nebeneinander).
- **Modell-Ordner**, getrennt von der App, übersteht Updates und Deinstallation:
  `%LOCALAPPDATA%\io.github.carelesstuna.fence-in-comms-training\modelle`. Die App kennt nur feste Dateien (Name und genaue
  Größe): small.en, base.en, large-v3-turbo (braucht dazu `ggml-silero-v6.2.0.bin`).
- **Nachladen auf Klick:** Fehlt das Modell, bieten Einstellungen → Sprechen und das Sprechfeld „Laden
  (190 MB von huggingface.co)“ an, mit Fortschritt und Abbrechen. Quelle sind die ggml-Modelle des
  whisper.cpp-Autors auf Hugging Face, auf einem festen Stand (Commit). Rust lädt in eine `.part`-Datei,
  prüft Größe und SHA-256 und benennt erst dann um; sonst wird die Datei verworfen. Reißt die
  Verbindung ab oder hängt sie 30 s, setzt die App an derselben Stelle fort (HTTP-Range, bis zu fünfmal;
  ohne Range-Unterstützung des Servers von vorn). Die App geht nur dann ins Internet. Von Hand in den
  Ordner legen geht weiterhin – auch dann zählt eine Datei nur mit passender SHA-256-Prüfsumme (einmal je
  Dateistand gerechnet und in `modelle/geprueft.json` gemerkt); eine falsche Datei ersetzt der Download. Nach
  „Abbrechen“ oder dem Schließen der App beginnt ein Download von vorn.
- **Grafikkarte:** Die mitgelieferte Vulkan-Version rechnet auf der Grafikkarte; scheitert sie, rechnet
  von selbst die CPU. Ausschalten: Einstellungen → Sprechen → „Grafikkarte nutzen“.
- **Aufwärmen:** Beim Einschalten des Sprechmodus erkennt die App eine halbe Sekunde Stille. Das prüft,
  dass alles läuft, lädt das Modell in den Speicher und erledigt das einmalige Übersetzen der Shader (beim
  allerersten Mal rund 12 s).
- **Laufzeit:** whisper.cpp ist statisch gegen die C-Laufzeit gelinkt und ohne OpenMP gebaut; die
  Visual-C++-Laufzeit ist nicht nötig. `vulkan-1.dll` kommt mit dem Grafiktreiber; fehlt sie, rechnet
  die CPU.
- **Mikrofon:** Die App erteilt die Freigabe für die eigene Seite selbst (`on_permission_request`),
  WebView2 fragt also nicht. Geöffnet wird das Mikrofon weiterhin nur, wenn man sprechen will.
  - **Mikrofonliste:** Vor der ersten Freigabe gibt WebView2 (wie Chromium) weder Namen noch Geräte-IDs heraus
    (`enumerateDevices()` liefert nur einen namenlosen Eintrag). Fehlen die Namen, schaltet die Auswahl das Mikrofon
    beim Öffnen einmal kurz an und wieder aus (`useMicList`); scheitert das, gibt es „Erneut versuchen“. Die Liste
    lädt außerdem neu, sobald das Mikrofon offen ist und wenn Geräte an- oder abgesteckt werden. Die Freigabe bleibt
    im WebView2-Profil.

## Sicherheit

- Strenge CSP: nur eigene Quellen, dazu `wasm-unsafe-eval` und `blob:` für die Spracherkennung im
  Browser-Modus, IPC über `ipc:`/`http://ipc.localhost`.
- COOP/COEP über `app.security.headers`, damit onnxruntime mehrere Threads nutzen kann.
- Links mit `target="_blank"` erreichen den Handler für neue Fenster nicht von selbst, `window.open` aus einer
  Nutzergeste dagegen schon. Darum fängt `setupBlankLinks`
  (`src/platform/desktop.ts`, nur in der Desktop-App) normale Klicks auf `http`/`https`-Links ab und ruft `window.open` auf.
- Ein Plugin: `tauri-plugin-opener`, nur für externe Links (`target="_blank"` mit `http`/`https`, etwa Quellenangaben). Sie
  öffnen im Systembrowser, aufgerufen vom Handler für neue Fenster in `lib.rs`. Die Seite selbst bekommt keine Rechte vom
  Plugin (`capabilities/default.json` enthält nur `core:default`); andere Adressen (`file:`, `javascript:` …) bleiben abgelehnt.
  Dazu elf eigene Befehle: Spiegel lesen, Spiegel schreiben, Speicherort anzeigen,
  Status der Spracherkennung, Erkennen, Modell-Ordner öffnen, Modell laden, Laden abbrechen,
  dazu für die Sprachausgabe (`tts.rs`): fehlende Dateien, Dateien laden, eine Datei lesen.
- `download_tts` und `read_tts_file` kennen nur die feste Dateiliste der Sprachausgabe (Kokoro-Modell und Stimmen;
  Adresse, Größe, SHA-256 im Programm; das Aussprache-Lexikon liegt im App-Paket). Gelesen wird nur aus dem
  eigenen Ordner `modelle\sprachausgabe` (beim Entwickeln auch `.asr\tts`), keine Pfade von der Seite. Der Download
  teilt sich den Platz mit dem der Spracherkennung, es lädt immer nur einer. Siehe [`audio.md`](audio.md).
- `download_model` nimmt nur eine Modell-Kennung aus der festen Liste; Adresse, Größe und SHA-256 stehen
  im Programm (`asr.rs`). HTTPS mit rustls (Kryptografie: aws-lc-rs) und den Mozilla-Wurzelzertifikaten (`ureq`,
  `webpki-roots`). Es lädt immer nur ein Download, eine hängende Verbindung bricht nach 30 s ohne Daten ab.
- `transcribe` nimmt nur WAV-Daten (höchstens 4 MB), einen Prompt (höchstens 2000 Zeichen) und eine
  Modell-Kennung aus einer festen Liste – keine Pfade. Jede Erkennung hat ein Zeitlimit (90 s; auf der warmen
  Grafikkarte 15 s plus doppelte Aufnahmelänge), in der DLL über den Abbruch-Rückruf von whisper.cpp, bei
  `whisper-cli` (ohne Shell gestartet) durch Beenden des Prozesses.
- Mikrofon-Freigabe nur für `tauri.localhost` (beim Entwickeln `localhost`).
- Quellen in den Lizenztabellen sind reiner Text. „Nach Updates suchen“ auf der Seite „Lizenzen“ ist ein Link mit
  `target="_blank"` auf die Release-Seite (https://github.com/carelesstuna/fence-in-comms-training/releases/latest, aus
  `src/features/licenses/release-info.ts`); er öffnet den Systembrowser, die App
  selbst prüft nichts im Hintergrund. Daneben steht der Hinweis, die App nur von GitHub zu laden (der Installer ist nicht
  signiert).
- **Datenschutz, genau genommen:** Die Modell-Adressen auf huggingface.co leiten auf CDN-Server von Hugging Face weiter;
  `ureq` folgt Weiterleitungen, aber nur über HTTPS (`https_only`, jede Station; die SHA-256-Prüfung sichert den
  Inhalt). Fehlt WebView2, lädt der Installer
  (Tauri-Standard `downloadBootstrapper`) den Bootstrapper von Microsoft und startet ihn; WebView2 selbst folgt den
  Diagnosedaten-Einstellungen von Windows. Pfade in der Oberfläche (Modell-Ordner, Spiegel-Datei) können den
  Windows-Benutzernamen enthalten. Fehlermeldungen der Spracherkennung (Erkennen, Modell laden, Ordner öffnen) zeigen
  Pfade im Benutzerordner nur als `%LOCALAPPDATA%\…`, `%APPDATA%\…`, `%TEMP%\…` bzw. `%USERPROFILE%\…`.

## Abhängigkeiten und Audits

- **Install-Skripte von Abhängigkeiten laufen nicht:** npm 11 blockiert sie, `allowScripts` in `package.json` hält die
  Entscheidung fest (`esbuild`, `onnxruntime-node`, `protobufjs`: aus). `onnxruntime-node` kommt mit transformers.js,
  die App braucht es nicht; sein Skript würde CUDA-Bibliotheken ohne Prüfsumme laden. Die Workflows setzen zusätzlich
  `ONNXRUNTIME_NODE_INSTALL=skip` (für ältere npm-Versionen). Neue Pakete mit Install-Skript meldet `npm install`;
  entscheiden mit `npm install-scripts approve|deny <Paket>`.
- `onnxruntime-web` steht ausdrücklich in `package.json` (die Worker importieren es direkt), auf dem Stand, den
  transformers.js verlangt (ein Nightly). Sobald transformers.js eine stabile Version zulässt, dorthin wechseln.
- In der CI melden `npm audit` und `cargo audit` neue Meldungen, ohne den Lauf anzuhalten. `cargo audit` läuft ohne
  Ausnahmen; übrig sind nur Hinweise auf nicht mehr gepflegte Crates ohne neuere Version (`chrono`, `zvariant`,
  `zvariant_derive`, `zbus_names`), alle aus dem Linux-Build von Tauri, nicht im Windows-Build.

## Lizenzen

- `scripts/license-plugin.ts` erzeugt beim Build `licenses.json` (für die Seite „Lizenzen“) und
  `LICENSES.txt`. Darin stehen genau die npm-Pakete, die im Bundle landen. Beim Bauen über Tauri kommen
  die Rust-Crates dazu (`cargo metadata`, nur normale Abhängigkeiten) und die Spracherkennung aus
  `asr-bundle/licenses.json`: whisper.cpp, die Whisper-Gewichte (OpenAI, MIT) und die Vulkan-Header.
- Pakete ohne eigene Lizenzdatei (onnxruntime-web, webview2-com samt fest gelinktem WebView2-Loader,
  alloc-stdlib, selectors) bekommen ihre Texte aus `third-party-licenses/` (Zuordnung: `EXTRA_TEXTS`).
  Bleibt ein Paket ohne Text, bricht der Build ab.
- Eigene Lizenz: `LICENSE` (Code, MIT), `LICENSE-CONTENT.md` (Inhalte, CC BY-SA 4.0) und `LEGAL.md`
  (Hinweise zu Marken, Simulation, Haftung, Datenschutz). Die Lizenzseite des Installers zeigt
  `dist/INSTALLER-LIZENZ.txt`, die das Plugin beim Tauri-Build aus `LEGAL.md` und `LICENSE` erzeugt.
