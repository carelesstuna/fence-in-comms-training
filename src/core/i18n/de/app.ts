import type { Area } from '../area'

/** Bis zu `max` Stellen, dahinter „und N weitere“. */
const listWithMore = (items: readonly string[], max: number) =>
  items.length > max
    ? `${items.slice(0, max).join(', ')} und ${items.length - max} weitere`
    : items.join(', ')

/** App-Rahmen: Navigation, Seitentitel, Fehleranzeige, Meldungen aus Speicher und Plattform. */
export const app = {
  // Navigation und Kopfzeile
  'app.nav.homeLabel': 'Fence In Comms Training – Ausbildungsweg',
  'app.nav.label': 'Hauptnavigation',
  'app.nav.training': 'Ausbildung',
  'app.nav.hangar': 'Hangar',
  'app.nav.glossary': 'Glossar',
  'app.nav.progress': 'Fortschritt',
  'app.nav.settings': 'Einstellungen',
  'app.loading': 'Lädt …',

  // Dienstgrad und XP (Kopfzeile und Ausbildungsweg)
  'app.rank.heading': 'Dienstgrad',
  'app.rank.xp': (xp: number) => `${xp} XP`,
  'app.rank.streak': (days: number) =>
    `Funk-Drill: ${days} ${days === 1 ? 'Tag' : 'Tage'} in Folge`,
  'app.rank.achievementsTitle': 'Abzeichen ansehen',
  /** `checkride`: Der nächste Rang verlangt einen Checkride. */
  'app.rank.next': (rank: string, checkride: boolean) =>
    `Nächster Rang: <rank>${rank}</rank>${checkride ? ' – mit Checkride' : ''}.`,
  'app.rank.ready': (rank: string) =>
    `Die XP für <rank>${rank}</rank> hast du – jetzt fehlt nur noch der <link>Checkride</link>.`,
  'app.rank.missing': (rank: string, missing: readonly string[]) =>
    `Die XP für <rank>${rank}</rank> hast du. Für den Checkride fehlt noch: ${missing.join(', ')}.`,
  /** `appVersion`: Version, die den Stand geschrieben hat (fehlt bei älteren Ständen). */
  'app.newerState.note': (appVersion?: string) =>
    `Dein gespeicherter Fortschritt stammt aus einer neueren Version der App${appVersion ? ` (${appVersion})` : ''}. Diese Version liest ihn nur und speichert nichts. <link>Unter Fortschritt entscheiden</link>`,

  // Inhalte mit Fehlern (statt der App)
  'app.contentErrors.title': 'Die Inhalte enthalten Fehler',
  'app.contentErrors.hint': 'Bitte <code>npm run validate</code> ausführen und die Fehler beheben:',

  // Fehlerseite
  'app.error.title': 'Diese Seite konnte nicht angezeigt werden',
  'app.error.text':
    'Beim Aufbau der Seite ist ein Fehler aufgetreten. Der gespeicherte Fortschritt bleibt erhalten; eine gerade laufende Lektion oder Übung muss neu begonnen werden. Meist hilft es, die Seite neu zu laden oder zur Startseite zurückzukehren.',
  'app.error.reload': 'Neu laden',
  'app.error.home': 'Zur Startseite',
  'app.error.saveProgress': 'Fortschritt sichern (Export)',
  'app.error.saved': 'Die Sicherungsdatei wurde heruntergeladen.',
  'app.error.saveFailed': 'Es gab nichts zu sichern oder der Download ist fehlgeschlagen.',
  'app.error.details': (version: string) => `Technische Details (Version ${version})`,
  'app.error.copied': '✓ Kopiert',
  'app.error.copy': 'Details kopieren',

  // Sicherung gespeicherter Daten (Grund, steht unter Fortschritt → Fortschritt sichern)
  'app.backup.newerOverwritten': (
    version: number,
    appVersion: string | undefined,
    storeVersion: number,
    currentApp: string,
  ) =>
    `Gespeicherter Stand von Version ${version}${appVersion ? ` (App ${appVersion})` : ''} vor dem Überschreiben durch Version ${storeVersion} (App ${currentApp})`,
  /** `paths`: Stellen der ersetzten Werte, höchstens `max` davon genannt. */
  'app.backup.invalidReplaced': (paths: readonly string[], max: number) =>
    `Ungültige gespeicherte Werte ersetzt: ${listWithMore(paths, max)}`,
  'app.backup.olderMigrated': (version: number, storeVersion: number) =>
    `Gespeicherter Stand von Version ${version} vor der Umstellung auf Version ${storeVersion}`,
  'app.backup.unknownFormat': 'Gespeicherte Daten hatten ein unbekanntes Format',
  'app.backup.invalidJson': 'Gespeicherte Daten waren kein gültiges JSON',

  // Sicherungsdatei einlesen
  'app.import.invalidJson': 'Die Datei ist keine gültige JSON-Datei.',
  'app.import.notABackup': 'Die Datei ist keine Sicherung von Fence In Comms Training.',
  'app.import.noProgress': 'In der Datei steht kein Fortschritt.',

  // Mikrofon
  'app.mic.denied': 'Der Zugriff aufs Mikrofon wurde verweigert. Bitte im Browser erlauben.',
  'app.mic.notFound': 'Kein Mikrofon gefunden. Ist eines angeschlossen und eingeschaltet?',
  'app.mic.busy': 'Das Mikrofon ist belegt oder lässt sich nicht öffnen.',
  'app.mic.other': (error: string) => `Mikrofon-Fehler: ${error}`,
  'app.mic.unsupportedWorklet':
    'Dieser Browser kann nicht aufnehmen (getUserMedia/AudioWorklet fehlt).',
  'app.mic.unsupported': 'Dieser Browser kann nicht aufnehmen (getUserMedia fehlt).',
  'app.mic.notRecording': 'Es läuft keine Aufnahme.',

  // Spracherkennung
  /** Rechnet auf der Grafikkarte (in der Anzeige des Erkenners neben dem Modell). */
  'app.speech.deviceGpu': 'Grafikkarte',
  'app.speech.notIncluded': 'Die Spracherkennung ist in dieser Version nicht enthalten.',
  'app.speech.modelMissing': (model: string) => `Das Modell „${model}“ fehlt noch.`,
  'app.speech.crashed': (error: string) => `Spracherkennung abgestürzt: ${error}`,
  'app.speech.modelMissingDev': (model: string, error: string) =>
    `Modell „${model}“ fehlt – im Projekt „npm run fetch-asr“ ausführen. (${error})`,
  'app.speech.modelFailed': (error: string) => `Modell lässt sich nicht laden: ${error}`,
  'app.speech.stopped': 'Spracherkennung beendet.',

  // Sprachausgabe und Downloads
  'app.tts.notLoaded': 'Die Sprachausgabe ist noch nicht geladen.',
  'app.tts.crashed': (error: string) => `Sprachausgabe abgestürzt: ${error}`,
  'app.tts.cancelled': 'Abgebrochen.',
  'app.tts.fileMissing': (file: string) => `${file} fehlt.`,
  'app.tts.noPersistentStorage': 'Dieser Browser kann keine Dateien dauerhaft speichern.',
  'app.download.serverStatus': (file: string, status: number) =>
    `${file}: Server antwortet mit ${status}.`,
  'app.download.tooLarge': (file: string) => `${file}: größer als erwartet – verworfen.`,
  'app.download.incomplete': (file: string, received: number, expected: number) =>
    `${file}: unvollständig (${received} von ${expected} Bytes).`,
  'app.download.checksum': (file: string) => `${file}: Prüfsumme stimmt nicht – verworfen.`,
  'app.download.retry': (attempt: number, max: number) =>
    `Verbindung abgerissen, Versuch ${attempt} von ${max} …`,
  /** Download der Spracherkennung: Rust setzt an derselben Stelle fort. */
  'app.download.resume': (attempt: number, max: number) =>
    `Verbindung abgerissen – geht an derselben Stelle weiter (${attempt}/${max}) …`,
} satisfies Area<'app'>
