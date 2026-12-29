# Spracherkennung: Einrichten und Bedienung

Die App erkennt gesprochene Funksprüche auf dem eigenen Rechner, ohne Cloud.

- **Desktop-App:** whisper.cpp small.en mit Prompt, auf der Grafikkarte (Vulkan) oder der CPU; Einzelheiten in
  [`desktop-app.md`](desktop-app.md#spracherkennung).
- **Browser:** transformers.js im Worker (ohne Prompt, deutlich ungenauer).
- Die Gegenrichtung, das **Hören** (Sprachausgabe mit Funkklang), steht in [`audio.md`](audio.md).

## Einrichten

```
npm run fetch-asr            # whisper.cpp und Modelle nach .asr/ (rund 650 MB, mit SHA-256-Prüfung)
npm run fetch-asr -- --list  # was geladen wird, mit Größen und Lizenzen
```

- `.asr/` liegt im Haupt-Checkout und steht in `.gitignore`. Worktrees nutzen denselben Ordner;
  ein anderer Ort geht mit `RT_ASR_DIR`.
- Der Dev-Server liefert die transformers.js-Modelle unter `/models/` aus. Die App lädt zur Laufzeit
  nichts aus dem Internet, auch die WASM-Dateien von onnxruntime kommen aus dem eigenen Paket.
- Der Dev-Server setzt COOP/COEP. Erst damit rechnet onnxruntime-web mit mehreren Threads.

## Sprechen in der App

- An jeder Stelle, an der man einen Funkspruch eingibt (Funkspruch- und Freitext-Übungen, Modulprüfung,
  Szenarien, Checkride), lässt sich zwischen „Tippen“ und „Sprechen“ umschalten. Die Wahl gilt dann
  überall. Tippen bleibt auch im Sprechmodus möglich.
- **Freitext** („Sprich die Frequenz …“, „Buchstabiere …“): Das Transkript wird mit den festen Antworten
  verglichen, nach denselben Regeln wie ein gesprochener Funkspruch (`matchSpoken`: Verhörer bei Zahlen,
  getrennt/zusammen geschriebene Wörter, Verzögerungslaute). Die Erkennung bekommt das Modul der Lektion
  als Hinweis, nie die Lösung.
- **Zahlen getippt und gesprochen:** Whisper schreibt Zahlen immer als Ziffern, auch „three hundred fifty
  point five“ wird „350.5“. Gesprochen zählt deshalb die Ziffern-Form; ob jede
  Ziffer einzeln kam, lässt sich nicht prüfen. Getippt dagegen zählen Ziffern nur, wo die Antwort selbst
  Ziffern hat – steht sie in Worten, muss man die Funk-Form tippen. Das gilt für Freitext (`matchTyped`),
  Lückentexte und Funksprüche (`scoreCall(…, { numbersInWords: true })`: „Enfield 1-1“ ist fast richtig,
  halbe Punkte für den Teil). Ausnahme: Module mit `typedDigits` (Spur C – Grids, Höhen, Laser-Codes) und
  Freitext-Aufgaben, deren Antwort selbst Ziffern hat (rechnen, einstellen). Unter jedem Eingabefeld steht,
  was getippt gilt (`TypedNumbersNote`). Ziffern ausgeschrieben
  zu erzwingen wäre möglich, hat aber die Erkennung verschlechtert (siehe „Bekannte Grenzen“).
- **Sprechtaste:** Leertaste halten oder den PTT-Knopf mit der Maus halten. Umschaltmodus und andere
  Taste stehen im Profil unter „Sprechen“. Steht der Cursor im Textfeld, tippt die Leertaste.
- **Ablauf:** sendet → erkennt → Transkript. Ist das Transkript laut Bewertung richtig, wird sofort
  gewertet. Sonst fragt die App: „Werten“ oder „Nicht richtig erkannt? Nochmal“. Ein Verwurf zählt und
  steht in der Rückmeldung bzw. im Debriefing.
- Die Rückmeldung zeigt das Erkannte Wort für Wort. Grün heißt passend, gelb an anderer Stelle,
  rot falsch, durchgestrichen zusätzlich. Der Tooltip nennt das zugehörige Segment.
- Im Profil: Mikrofon, Browser-Filter (meist besser aus), Modell, Grafikkarte (WebGPU, experimentell),
  Squelch-Klick und ein Mikrofontest mit Pegel und Transkript.

## Bekannte Grenzen

- **Zahlen-Aussprache lässt sich beim Sprechen nicht prüfen.** Whisper schreibt Zahlen immer als Ziffern:
  „three five zero decimal five“, „three hundred fifty point five“ und „three fifty decimal five“ werden alle
  „350.5“ (auch mit large-v3-turbo). Die Bewertung sieht nur den Wert, ob Ziffer für Ziffer
  gesprochen wurde, weiß sie nicht – beides zählt als richtig. Die App sagt das beim Einrichten (Onboarding,
  Profil) und unter jedem gesprochenen Funkspruch, dessen Zahlen sie anzeigt.
- **Warum nicht Whisper Wörter schreiben lassen?** Mit unterdrückten Ziffern (`--suppress-regex`, Ziffernreihe im
  Prompt) schreibt Whisper, was gesagt wurde, und falsche Formen fielen auf. Ganze Funksprüche erkennt es so aber
  schlechter; deshalb bleibt es aus.
- **Trennzeichen sind Whispers Sache:** „five one“ kommt als „5.1“, „5-1“, „51“, „5,1“ oder „5/1“. Die Bewertung
  deutet diese Schreibweisen als „five one“, wenn so die erwartete Zahl herauskommt (`prepareSpoken`).
- **Anzeige:** Erkannte Zahlen zeigt die App in Worten, im Wortlaut der Musterlösung, wenn der Wert stimmt, sonst
  Ziffer für Ziffer (`src/core/speech/display.ts`). Gewertet wird das Transkript selbst. Im Checkride-Flug bleibt
  das Transkript roh, damit die Schreibweise nicht verrät, ob eine Zahl stimmt; die Auswertung danach zeigt Worte.
- **Getippt** gilt das nicht: Dort zählen Zahlen nur in Worten (außer Spur C und Rechen-/Einstell-Aufgaben).
- **Echte Verhörer** bleiben falsch, wenn sie weder als Zahl noch nach Klang eines Namens oder Funkworts passen
  („request data“ für „request startup“). Dann hilft „Nicht richtig erkannt? Nochmal“. Ein größeres Modell
  (large-v3-turbo) erkennt etwas besser.

## Bewertung beim Sprechen

Gesprochene Funksprüche bewertet dieselbe Logik wie getippte (`scoreCall(…, { source: 'spoken' })`). Nur beim
Sprechen kommen Zugeständnisse an die Schreibweise der Erkennung dazu:

- **Kommas** setzt Whisper nach Sprechpausen („Runway, three, one, right“). Sie trennen nichts.
- **Zahlen in Whisper-Schreibweise** (`spokenNumbers` in `transcript.ts`): „06R“, „Raven61“, „4.7.1“,
  „Chevy II“, „3000 for 6000“.
- **Verhörer bei Zahlen** (`prepareSpoken` in `score.ts`): „Rage for one“, „Raven forward“, „Ghost 901“
  und „9R1“ (niner), „nine a thousand“, „for 0.8“, „411“ für „Ford one one“, „Enfield 1.1“, „Enfield 1,1“ und
  „1/1“ für „Enfield one one“. Jede Umschreibung gilt nur, wenn dabei die erwartete Zahl herauskommt – ein falsch
  gesprochener Wert wird so nie richtig.
- **Namen** (Rufzeichen, Stationen) und Buchstabierwörter dürfen ab 4 Buchstaben einen Fehler haben
  („cold“ für Colt, „gulf“ für Golf). Unter den Rufzeichen-Namen der Inhalte liegen keine zwei so nah
  beieinander. Brevity und Standardwörter haben keinen Tippfehler frei; für sie gilt nur der Klangvergleich unten.
- **Namen nach Klang** (`NameSounds` in `sound.ts`): Rufzeichen, Stationen und Platznamen gelten auch, wenn die
  Erkennung sie nur so schreibt, wie sie klingen – ein grober Klangschlüssel (g/k, d/t, b/p, z/s, v/f gleich,
  „ch“ = „j“, jede Vokalgruppe ein Vokal), höchstens ein Unterschied, kurze Wörter auch buchstabiert gelesen.
  Beispiele: „UZ“, „UC“, „Ozy“, „Boozy“ für Uzi; „Ozen“, „ozone“ für Osan; „So San“ für Seosan; „Guangzhou“ für
  Gwangju; „degu“ für Daegu; „spring fuel“ für Springfield; „copolytic“ für Kobuleti. In Silben zerlegte Namen
  („Ba-tu-mi“, „Gun San“) werden zusammengezogen. Sicherungen: Liegt ein
  anderer bekannter Name gleich nah oder näher, gilt der erwartete nicht – ein richtig erkannter fremder Name
  („Seosan“ statt Osan) bleibt falsch. Häufige Wörter und Funkwörter („is“, „okay“, „roger“) zählen nie als Name und
  werden nie mit einem bekannten Namen zusammengezogen („this is Hawg“ ist kein Uzi); steckt ein Füllwort in einem
  zusammengezogenen Namen („So San“), muss er genau so klingen. Kurze Namen unter vier Lauten (Uzi) nur mit genauem
  Klang, ein bis zwei Buchstaben nur buchstabiert gelesen. An einer anderen als der erwarteten Stelle zählt nur die
  Schreibung. Gegenproben in `speech.test.ts` (alle Namen gegeneinander, auch mit „this is“, „the“, „so“, „okay“
  davor).
- **Funkwörter nach Klang** (`TermSounds` in `sound.ts`, Menge aus `terms.ts`): Brevity und Standardwörter gelten
  auch, wenn die Erkennung sie nur so schreibt, wie sie klingen („booby dop“ für „bogey dope“). Verglichen wird der
  ganze Ausdruck mit einem feineren Klangschlüssel. Kein anderer Ausdruck aus Glossar, Namen, Buchstabieralphabet oder
  Funkspruch darf gleich nah oder näher liegen, und ein richtig erkanntes anderes Wort zählt nie nach Klang („crank
  right“ bleibt falsch für „crank left“). Verneinungen und Zahlen zählen nie nach Klang. Gegenproben in
  `brevity-klang.test.ts`.
- **„the“, „a“, „of“** dürfen fehlen.

## Dateien

| Ort | Inhalt |
|---|---|
| `src/core/speech/` | PCM/WAV, Hinweise (`hints.ts`), Transkript, Hörfehler, Ablauf (`flow.ts`), Varianten der Messreihe |
| `src/core/scoring/score.ts` | `scoreCall(…, { source: 'spoken' })`, `heard` ordnet Wörter den Segmenten zu; `matchSpoken` für Freitext |
| `src/core/scoring/sound.ts`, `terms.ts` | Klangvergleich für Namen und Funkwörter |
| `src/platform/` | Aufnahme (AudioWorklet), Sprechtaste, `Recognizer`, transformers.js im Worker, whisper.cpp über Tauri (`whisper-recognizer.ts`), Provider |
| `src-tauri/src/asr.rs` | `whisper.dll` im App-Prozess (Rückfall `whisper-cli`), Modelle finden, Status, Modell-Ordner |
| `scripts/stage-asr.ts` | whisper.cpp, small.en und Lizenzangaben fürs Desktop-Paket |
| `src/components/speech/` | Sprech-Bereich (`SpeakPanel`) und Umschalter Tippen/Sprechen für `CallInput` und Freitext, PTT-Knopf, Pegelanzeige |
| `src/features/dev/RecordingPage.tsx` | Aufnahme-Seite der Messreihe (nur im Dev-Modus, `#/dev/aufnahme`; speichert WAV und JSON außerhalb des Repos) |
| `scripts/fetch-asr.ts` | Downloads mit Prüfsummen |
| `scripts/vite-dev-plugins.ts` | Speichern der Aufnahmen, `/models/` (nur Dev-Server) |

**Umlaute im Pfad:** `whisper-cli` bekommt Argumente in der ANSI-Codepage, whisper.cpp liest Modellpfade aber als UTF-8
und bricht bei einem Benutzerordner „Jürgen“ mit `0xC0000409` ab. Die App startet es dann im Modell-Ordner und übergibt nur den
Dateinamen. `whisper.dll` bekommt den Pfad direkt als UTF-8 und ist nicht betroffen.

## Grafikkarte (Vulkan)

whisper.cpp bietet für Windows keine fertige Vulkan-Version an (nur CPU, BLAS und CUDA für NVIDIA).
Die Vulkan-Version ist deshalb selbst gebaut und läuft auf AMD-, NVIDIA- und Intel-Karten. Ohne
passende Karte fällt sie von selbst auf die CPU zurück (`GGML_BACKEND_DL`, wie im offiziellen Release).

- small.en erkennt auf der Grafikkarte rund fünfmal schneller als auf der CPU, bei gleicher Genauigkeit.
- Beim allerersten Start übersetzt der Treiber die Shader einmal (rund 12 s); die App erledigt das beim Einschalten
  des Sprechmodus (siehe [`desktop-app.md`](desktop-app.md#spracherkennung), „Aufwärmen“).
- Die Grafikkarte rechnet minimal anders als die CPU und schreibt manchmal Unterstriche statt Leerzeichen
  („senaki_colte_departure“). Für die Bewertung ist das egal, `_` trennt Wörter wie ein Leerzeichen.

### Selbst bauen

Werkzeuge liegen in `.asr\tools` (nicht in Git), nichts davon ist systemweit installiert:

- CMake 4.4.5, portables Zip von github.com/Kitware/CMake (SHA-256 aus dem Release geprüft)
- Vulkan SDK 1.4.363.1 von sdk.lunarg.com (SHA-256 und Signatur geprüft), installiert mit
  `--root <Ordner> --accept-licenses --default-answer --confirm-command install copy_only=1` –
  ohne Admin, ohne Umgebungsvariablen. Gebraucht werden nur Header, `vulkan-1.lib` und `glslc`.
- Quelle: whisper.cpp Tag v1.9.5 (Commit `d1be6fde`, derselbe wie das CPU-Release b5454)

Fallstricke:

- **Kein Leerzeichen im Pfad** (etwa im Ordnernamen des Repos) und **nicht im Temp-Ordner**: Sonst scheitern zufällig
  einzelne Shader bzw. der Shader-Generator findet keinen Compiler. Gebaut wird deshalb in einem kurzen
  Ordner ohne Leerzeichen (unten `C:\wb`) mit Verknüpfungen (Junctions) auf SDK und CMake. Auf GitHub baut
  `.github/workflows/release.yml` genauso.
- Die Build Tools 18 sind beim Visual-Studio-Installer nicht registriert; CMake braucht die Version:
  `-DCMAKE_GENERATOR_INSTANCE="C:/Program Files (x86)/Microsoft Visual Studio/18/BuildTools,version=18.12.12412.261"`

```
set VULKAN_SDK=C:\wb\vksdk
cmake -S src -B build -G "Visual Studio 18 2026" -A x64 -DCMAKE_GENERATOR_INSTANCE=... ^
  -DBUILD_SHARED_LIBS=ON -DWHISPER_SDL2=OFF -DWHISPER_BUILD_TESTS=OFF -DGGML_NATIVE=OFF ^
  -DGGML_BACKEND_DL=ON -DGGML_CPU_ALL_VARIANTS=ON -DGGML_VULKAN=ON
cmake --build build --config Release -j 8
```

Ergebnis nach `.asr\whisper.cpp\v1.9.5-vulkan\` kopieren (`whisper-cli.exe`, `whisper.dll`, `ggml*.dll`;
`ggml-vulkan.dll` hat 45 MB).
large-v3-turbo lädt `npm run fetch-asr -- ggml-large-v3-turbo` (nur auf Wunsch, nicht bei „alles“).
