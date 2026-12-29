# Funk-Audio: Gegenstellen hörbar

Tower, AWACS, JTAC, Wingman und Crew Chief sprechen ihre Funksprüche – mit Funkklang und je eigener Stimme. Die
Sprachausgabe ist ein **optionaler Download** wie die Whisper-Modelle; ohne sie bleibt alles Text, und alles bleibt
ohne Ton lösbar.

## Kurzfassung

- **Sprache:** Kokoro-82M v1.0 (Apache-2.0) als ONNX **fp32**, live auf der **CPU** (onnxruntime-web, WASM mit
  Threads) im Web Worker – im Browser und in der Desktop-App (WebView2) mit demselben Code. Kein neues npm-Paket:
  onnxruntime-web kommt schon mit transformers.js.
- **Aussprache ohne espeak-ng (GPL):** ein Teil-Lexikon im Paket (rund 20 KB) aus den misaki-Lexika (Apache-2.0),
  mit denen Kokoro trainiert wurde, dazu Wortformen, zusammengesetzte Namen und Einträge von Hand
  (`src/core/audio/lexicon-extra.ts`). Ein Test prüft, dass jedes Wort der Inhalte eine Aussprache hat – auch in der
  CI (siehe „Teil-Lexikon“).
- **Download:** 330 MB auf Klick (Einstellungen → Hören, oder beim ersten ▶): Modell 326 MB, acht Stimmen à 0,5 MB. Fester
  Commit bei Hugging Face, Größe und SHA-256 geprüft. Der Installer bleibt klein.
- **Funkkette** mit Web Audio: AM (UHF/VHF), FM (JTAC), trockenes Intercom, Rauschen, Squelch, Funklöcher und zwei
  Sender gleichzeitig mit Pfeifton („blocked“).

## Modell und Rechenzeit

- **fp32 auf der CPU.** Die kleineren Varianten taugen nicht: fp16 liefert NaN (auf WebGPU immer, auf der CPU je nach
  Text und Tempo), q8 rechnet auf der CPU rund dreimal langsamer (quantisierte Faltungen ohne schnellen Kern). Auf der
  Grafikkarte (WebGPU) wäre Kokoro schneller, gibt aber verfälschten Ton (einzelne Spitzen, Stimme leise und rau). Die
  App rechnet deshalb immer auf der CPU; `TtsEngine` kann WebGPU noch, die Oberfläche bietet es nicht an.
- **Rechenzeit ≈ 0,55–0,8 × Sprechdauer.** Damit niemand wartet:
  - Die Sprachausgabe lädt 2,5 s nach dem Start im Hintergrund (Laden und Aufwärmen rund 4–8 s).
  - Szenario: Der erste Schritt wird schon im Briefing gerechnet, danach jeweils der nächste, während man tippt.
  - Hörübungen rechnen beim Öffnen, die Anatomie beim Zeigen auf ▶. Fertiges bleibt im Speicher (rund 8 Minuten).

## Bedienung

- **Onboarding → Hören & Sprechen:** beim ersten Start an/aus, Laden mit Fortschritt, zwei Hörproben (AM,
  Intercom) und die Schwierigkeit der Funkübungen. Ein laufender Download geht weiter, wenn man weiterklickt.
- **Einstellungen → Hören:** an/aus, Lautstärke, Tempo (0,8–1,3), Empfang (gut/mittel/schwach), „Funksprüche im Szenario
  sofort abspielen“, Schwierigkeit der Funkübungen, Hörproben (AM, FM, Intercom, blocked, eigener Funkspruch), Laden
  mit Fortschritt und Abbrechen; im Browser „Aus dem Browser entfernen“.
- **Funkspruch-Anatomie:** ▶ je Zeile, „▶ Abspielen“ für den ganzen Funkspruch. Gespielt wird nur, was sichtbar ist –
  so verrät ▶ nie eine Lösung (z. B. den eigenen Funkspruch einer Übung vor der Antwort).
- **Schwierigkeit der Funkübungen** (`core/audio/reveal.ts`, `audio.difficulty`): gilt in allen Übungen mit
  abspielbarem Funk (Hörprobe und zitierte Funksprüche in Auswahl/Freitext, Baukasten und Lückentext mit dem Funk
  davor, Funkspruch, Mitschreiben, Lagebild, 9-Line samt Readback) und im Szenario – nicht auf Leseseiten, in der
  Anatomie- und Reihenfolge-Übung (dort ist der Text die Aufgabe), in der Merk-Übung (eigene Stufen) und nie für eigene
  Funksprüche oder Musterlösungen. Ohne Sprachausgabe steht der Text immer da.
  - **Einfach:** Text steht sofort da.
  - **Mittel** (Standard): Platzhalter mit „▶ Anhören“; beim Abspielen erscheint der Text Wort für Wort im Takt der
    Stimme (Zeitmarken aus `renderVoice`: Teile der Wiedergabe mit ihrer echten Länge, innerhalb eines Teils nach
    Zeichen verteilt), drei Sekunden nach dem Ende ist er wieder weg. Nach der Antwort bleibt er stehen.
  - **Schwer:** nur hören, Text erst nach der Antwort. Zitierte Funksprüche im Aufgabentext sind auf Mittel und Schwer
    ebenfalls verdeckt (`maskQuotedCalls`).
  - Meldet die Sprachausgabe einen Fehler, steht der Text überall da. „Text immer gleich zeigen“ (bis 0.5.0) wird
    beim Laden zu „Einfach“.
- **Szenario:** Neue Funksprüche spielen von selbst nacheinander. Auf Mittel und Schwer ist der Text einer Gegenstelle
  mit der ersten eigenen Antwort danach frei – die ATIS also erst mit dem Funkspruch an Ground, die Antwort auf deinen
  Funkspruch mit dem nächsten (`unlock` im Funk-Log).
- **Vorab rechnen:** Sobald eine Seite Funksprüche mit ▶ zeigt, rechnet die Sprachausgabe sie im Hintergrund – von
  oben nach unten, Gegenstellen vor den eigenen Funksprüchen; im Szenario dazu der nächste Schritt. Ein Klick auf ▶
  geht vor. Verlässt man die Seite, wird verworfen, was noch nicht angefangen hat (`TtsEngine.dropLater(owner)`).
- **9-Line-Decoder (Spur C):** „▶ Weiter hören“ spielt den nächsten Teil, dann erscheint sein Text; mit Ton beginnt
  auch der erste Teil verdeckt. Zwei Tempi: „Tempo: langsam“ (0,8 × Profil) zum Mitschreiben, „normal“ wie im Einsatz.
- **Tastatur:** Alle Knöpfe sind normale Buttons (Tab, Enter/Leertaste). Während der Wiedergabe wird ▶ zu ■ (Stopp).

## Klang

| Klang | Wann | Kette |
|---|---|---|
| AM | UHF/VHF (Tower, AWACS, Wingman) | Hoch-/Tiefpass 320–2800 Hz, Präsenz 1,7 kHz, sanftes Clipping, Kompressor, Rauschen solange der Träger steht, kurzer Squelch-Stoß auf/zu |
| FM | `radio: fm` (JTAC) | 300–3200 Hz, härter begrenzt, bei gutem Signal fast rauschfrei, dafür der laute, helle Squelch Tail beim Loslassen |
| Intercom | `channel: intercom`, Crew Chief, `radio: intercom` | 120–7000 Hz, leichte Kompression, kein Rauschen, kein Squelch |

- **Klangwahl** `soundFor(t)` (`src/core/audio/radio.ts`): erst das Gerät (`radio`, Spur C), dann die Leitung
  (`channel`), zuletzt der Sprecher (JTAC → FM, Crew Chief → Intercom), sonst AM.
- **Empfang** steuert Rauschen und Verzerrung.
- **Geräusche im Inhalt:** Ein Segment in eckigen Klammern wird nicht gesprochen.
  - `[Rauschen]` wird zum Funkloch an dieser Stelle (M1 „say again“).
  - Ein Pfeifton-Segment („[Pfeifton und Wortfetzen]“, M2 „blocked“) ergibt zwei Stimmen gleichzeitig mit
    Überlagerungston. Die erste ist der eigene Anruf, der danach wiederholt wird. „blocked“ gibt es nur mit AM-Klang;
    den Capture-Effekt von FM bildet die Funkkette nicht nach.
- Gerechnet wird vorab im `OfflineAudioContext` (rund 40 ms pro Funkspruch). Abspielen, Stoppen und WAV-Proben
  nutzen denselben Puffer.

## Stimmen

Acht Kokoro-Stimmen: US Heart, Bella (w), Michael, Fenrir, Puck (m); GB Emma (w), George, Fable (m). Innerhalb eines
Durchlaufs hat jede Station eine feste, eigene Stimme (`VoiceCast`); die Reihenfolge ist pro Durchlauf gewürfelt.
Britische Stimmen sprechen mit dem GB-Lexikon.

## Sprechform

- Jedes Segment trägt `spoken`: der Text mit allen Platzhaltern in gesprochener Form („Viper one one“ statt
  „Viper 1-1“).
- `speakable()` bringt Geschriebenes in Sprechform:
  - Muster und Waffen: „F-15E“ → „F fifteen E“, „C-130“ → „C one thirty“, „GBU-12“, „Mk-82“
  - „FL250“, „Osan AB“
  - übrige Ziffern einzeln
- Abkürzungen ohne Eintrag werden buchstabiert. Erlaubt ist das nur für echte Funk-Abkürzungen (Liste in
  `coverage.test.ts`).
- Andere Wörter ohne Eintrag (etwa ein selbst gewähltes Rufzeichen) spricht `graphemePhonemes` nach der Schreibung –
  einfache Regeln, besser als Buchstabieren. In den Inhalten kommt das nicht vor, der Test lässt es nicht zu.

## Teil-Lexikon

Von den rund 380.000 Einträgen der misaki-Lexika (12,6 MB) brauchen die Inhalte rund 800.
`npm run lexicon` (`scripts/build-lexicon.ts`) sammelt alle Funksprüche der Inhalte – Wechsel, Szenarien und Übungen
in 40 Würfeldurchläufen, dazu zitierte Funksprüche in Aufgaben und alle Rufzeichen der Pools – und schreibt genau die
Einträge, aus denen deren Aussprache entsteht, nach `src/core/audio/lexicon-subset.tsv` (rund 20 KB, eingecheckt,
Apache-2.0 mit Herkunft im Kopf). Die vollen Lexika lädt das Skript bei Bedarf nach `.asr/tts` (fester Commit,
SHA-256 geprüft).

- `coverage.test.ts` läuft überall, auch in der CI: Jedes gesprochene Wort muss im Teil-Lexikon oder in
  `lexicon-extra.ts` stehen. Schlägt er nach neuen Inhalten an, `npm run lexicon` laufen lassen (oder einen Eintrag von
  Hand ergänzen, wenn das Wort auch in misaki fehlt).
- Liegen die vollen Lexika lokal, prüft ein zweiter Test, dass das Teil-Lexikon genau zu den Inhalten passt.
- Zur Laufzeit liefert `src/core/audio/lexicon-builtin.ts` das Teil-Lexikon (`builtinLookup`); der Worker nutzt nur
  dieses. Die vollen Lexika lädt die App nicht – weder im Browser noch in der Desktop-App.
- Lizenz: Das Teil-Lexikon steht als Daten im Paket; den Apache-2.0-Text (`third-party-licenses/misaki-LICENSE.txt`)
  nimmt `scripts/license-plugin.ts` (`BUNDLED_DATA`) in `LICENSES.txt` auf. Fehlt er, bricht der Build ab.

## Einrichten (Entwicklung)

```
npm run fetch-asr -- tts   # Kokoro und Stimmen nach .asr/tts (330 MB, mit Prüfsummen)
```

Die vollen misaki-Lexika braucht nur `npm run lexicon`; das Skript lädt sie selbst nach `.asr/tts`.

Liegen die Dateien in `.asr/tts`, liefert der Dev-Server sie unter `/tts/` aus, und die App lädt nichts. Die
Desktop-App findet sie beim Entwickeln ebenfalls dort.

## Ablage

- **Desktop-App:** `%LOCALAPPDATA%\io.github.carelesstuna.fence-in-comms-training\modelle\sprachausgabe`. Rust lädt mit demselben Code
  wie die Whisper-Modelle (Prüfsumme, Fortsetzen nach Abbruch, ein Download zur Zeit) und reicht die Dateien über
  `read_tts_file` an die Seite. Erlaubt sind nur Namen aus der festen Liste, keine Pfade.
- **Browser:** Cache Storage `fence-in-comms-training-tts`.
- **Reste älterer Versionen:** Die früher mitgeladenen Lexika (`misaki-*.json`) entfernt die Desktop-App beim Start
  aus dem eigenen Ordner (`.asr/tts` bleibt unberührt), der Browser beim nächsten Prüfen aus dem Cache Storage.
- **Gerechnete Stimmen** liegen nur im Arbeitsspeicher, nie auf der Platte: höchstens rund 8 Minuten Sprache (etwa
  46 MB, `CACHE_SAMPLES` in `tts-engine.ts`); darüber fliegt das am längsten nicht Gebrauchte raus. Nach dem Beenden
  der App ist alles weg. Auf der Platte liegen nur die geladenen Modelldateien.

## Dateien

| Ort | Inhalt |
|---|---|
| `src/core/audio/radio.ts` | Klangwahl, Klangwerte je Klang und Empfang, Zeitplan, Kennlinie, Überlagerungston |
| `src/core/audio/speech-text.ts` | Sprechtext, Funklöcher, „blocked“ |
| `src/core/audio/g2p.ts`, `lexicon.ts`, `lexicon-extra.ts` | Aussprache, Kokoro-Vokabular |
| `src/core/audio/lexicon-subset.tsv`, `lexicon-builtin.ts`, `spoken-words.ts` | Teil-Lexikon, gesprochene Wörter der Inhalte (`npm run lexicon`) |
| `src/core/audio/voices.ts` | Stimmen je Station und Durchlauf |
| `src/platform/tts-config.ts` | Dateien, Quellen, Prüfsummen, Stimmen (gleiche Liste in `src-tauri/src/tts.rs`) |
| `src/platform/tts-worker.ts`, `tts-engine.ts` | Kokoro im Worker; Warteschlange mit Vorrang, Zwischenspeicher |
| `src/platform/tts-files.ts` | Ablage und Download (Desktop, Browser, Dev-Server) |
| `src/platform/radio-fx.ts`, `radio-voice.ts`, `radio-player.ts` | Funkkette, Übertragung rechnen, Ausgabe |
| `src/platform/AudioProvider.tsx`, `audio-context.ts` | Context: laden, abspielen, vorab rechnen |
| `src/components/audio/` | `ExchangeAudio`, ▶, Schwierigkeit der Funkübungen, „Abspielen“, Download-Hinweis, Hooks für eigene Ansichten |
| `src/features/profile/AudioSettings.tsx` | Einstellungen → Hören |
| `src-tauri/src/tts.rs` | Download und Lesen in der Desktop-App |

**Für eigene Ansichten:**
- `useExchangePlay()` spielt über den umgebenden `RadioPanel`.
- `usePlayTransmission(transmissions, cast)` spielt ohne Panel.
- Beide lösen sich auf, wenn die Wiedergabe zu Ende ist. Ohne Ton lösen sie sich sofort auf.
