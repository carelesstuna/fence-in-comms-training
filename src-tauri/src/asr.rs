//! Spracherkennung mit whisper.cpp, im App-Prozess (`whisper_dll`): Das Modell lädt einmal und bleibt geladen.
//! Bewusst kein `whisper-server` – der lauscht ohne Zugangsschutz an einem Port.
//!
//! - Programm: `whisper\` im Programmordner mit `whisper.dll`, den ggml-DLLs und `whisper-cli.exe`. Die App lädt
//!   `whisper.dll` selbst. `whisper-cli` (ein Aufruf pro Funkspruch) bleibt der Rückfall: wenn die DLL nicht lädt, die
//!   App beim letzten Mal während der Erkennung abgestürzt ist, whisper.cpp nicht mehr antwortet oder die Aufnahme ein
//!   unerwartetes Format hat.
//! - Liegt `ggml-vulkan.dll` dabei, kann die Grafikkarte rechnen. Ob sie es tut, meldet whisper.cpp selbst – ohne
//!   Vulkan-Gerät rechnet es still auf der CPU. Scheitert die Grafikkarte, rechnet die CPU.
//! - Modelle liegen getrennt von der App unter `%LOCALAPPDATA%\<Kennung>\modelle` (überstehen Updates
//!   und Deinstallation). Die App lädt sie auf Klick von der Originalquelle nach oder man legt sie
//!   selbst dorthin. Ein Modell erkennt sie an Dateiname, genauer Größe und SHA-256; geprüft wird
//!   einmal je Dateistand, das Ergebnis steht in `geprueft.json` im Modell-Ordner.
//! - Die Aufnahme kommt als WAV aus der App und geht als Abtastwerte an whisper.cpp (im Rückfall über stdin an
//!   whisper-cli) – auf der Platte entsteht keine Datei.

mod whisper_dll;

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::{HashMap, HashSet};
use std::ffi::OsString;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant, UNIX_EPOCH};
use tauri::ipc::{Channel, InvokeBody, Request};
use tauri::Manager;

pub(crate) struct ModelFile {
    pub(crate) id: &'static str,
    pub(crate) file: &'static str,
    pub(crate) size: u64,
    pub(crate) sha256: &'static str,
    /// Originalquelle auf einem festen Stand (Commit), zum Nachladen auf Klick.
    pub(crate) url: &'static str,
    /// Stille vorher mit Silero-VAD herausschneiden – large-v3-turbo erfindet sonst Sätze in der Stille.
    pub(crate) vad: bool,
}

/// Modelle, die die App kennt (dieselben Dateien wie in `scripts/fetch-asr.ts`). Andere lädt sie nicht.
/// Quelle: die ggml-Umwandlungen des whisper.cpp-Autors auf Hugging Face.
const MODELS: &[ModelFile] = &[
    ModelFile {
        id: "small.en",
        file: "ggml-small.en-q5_1.bin",
        size: 190_098_681,
        sha256: "bfdff4894dcb76bbf647d56263ea2a96645423f1669176f4844a1bf8e478ad30",
        url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-small.en-q5_1.bin",
        vad: false,
    },
    ModelFile {
        id: "base.en",
        file: "ggml-base.en-q5_1.bin",
        size: 59_721_011,
        sha256: "4baf70dd0d7c4247ba2b81fafd9c01005ac77c2f9ef064e00dcf195d0e2fdd2f",
        url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-base.en-q5_1.bin",
        vad: false,
    },
    ModelFile {
        id: "large-v3-turbo",
        file: "ggml-large-v3-turbo-q5_0.bin",
        size: 574_041_195,
        sha256: "394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2",
        url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-large-v3-turbo-q5_0.bin",
        vad: true,
    },
];
static VAD: ModelFile = ModelFile {
    id: "silero-vad",
    file: "ggml-silero-v6.2.0.bin",
    size: 885_098,
    sha256: "2aa269b785eeb53a82983a20501ddf7c1d9c48e33ab63a41391ac6c9f7fb6987",
    url: "https://huggingface.co/ggml-org/whisper-vad/resolve/9ffd54a1e1ee413ddf265af9913beaf518d1639b/ggml-silero-v6.2.0.bin",
    vad: false,
};

const BIN: &str = "whisper-cli.exe";
const GPU_DLL: &str = "ggml-vulkan.dll";
/// 60 s Sprechzeit sind knapp 2 MB; mehr ist kein Funkspruch.
const MAX_WAV_BYTES: usize = 4 * 1024 * 1024;
const MAX_PROMPT_CHARS: usize = 2000;
/// Der allererste Lauf auf der Grafikkarte übersetzt die Shader (rund 12 s), danach 1–3 s.
const TIMEOUT: Duration = Duration::from_secs(90);
/// Die Aufnahme: 16 kHz mono, 16 Bit.
const WAV_BYTES_PER_SEC: f64 = 16_000.0 * 2.0;
/// Geprüfte Prüfsummen der Modelle (im eigenen Modell-Ordner).
const CHECKS_FILE: &str = "geprueft.json";
/// So hießen die Aufnahmen in `%TEMP%`, solange sie als Datei an whisper-cli gingen.
const OLD_RECORDING_PREFIX: &str = "fence-in-comms-training-";
/// Steht, solange whisper.cpp im App-Prozess lädt oder rechnet (`whisper_dll::CrashGuard`); im eigenen Datenordner.
const CRASH_FILE: &str = "erkennung-laeuft.txt";
#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Clone)]
pub struct Asr {
    bin: Option<PathBuf>,
    /// Hier sucht die App nach Modellen; der erste ist der eigene Ordner (übersteht App-Updates).
    model_dirs: Vec<PathBuf>,
    checks: Arc<Checks>,
    /// Hat whisper.cpp beim letzten Lauf auf der Grafikkarte ein Vulkan-Gerät gefunden? `None`: noch kein Lauf.
    gpu_device: Arc<Mutex<Option<bool>>>,
    /// Modelle, die schon einmal auf der Grafikkarte gerechnet haben (ihre Shader sind übersetzt).
    warm: Arc<Mutex<HashSet<&'static str>>>,
    /// Jede Erhöhung bricht die laufende Erkennung ab (`cancel_transcribe`).
    cancel: Arc<AtomicU64>,
    /// whisper.cpp im App-Prozess, geladen beim ersten Funkspruch; `None`: Es rechnet `whisper-cli`.
    engine: Arc<OnceLock<Option<Arc<whisper_dll::Engine>>>>,
    guard: Arc<whisper_dll::CrashGuard>,
}

impl Asr {
    pub fn new(app: &tauri::AppHandle) -> Self {
        let local = app.path().app_local_data_dir().unwrap_or_else(|_| PathBuf::from("."));
        let mut model_dirs = vec![local.join("modelle")];
        let mut bins = Vec::new();
        if let Ok(res) = app.path().resource_dir() {
            bins.push(res.join("whisper").join(BIN));
        }
        // Beim Entwickeln: whisper.cpp und Modelle aus `.asr` (siehe docs/spracherkennung.md)
        #[cfg(debug_assertions)]
        if let Some(asr) = dev_asr_dir() {
            model_dirs.push(asr.join("ggml"));
            bins.extend(dev_bins(&asr));
        }
        model_dirs.dedup();
        // Liegen gebliebene Aufnahmen älterer Versionen (Absturz während der Erkennung) wegräumen
        std::thread::spawn(|| remove_stale_recordings(&std::env::temp_dir()));
        Self {
            bin: bins.into_iter().find(|b| b.is_file()),
            checks: Arc::new(Checks::load(model_dirs[0].join(CHECKS_FILE))),
            model_dirs,
            gpu_device: Arc::default(),
            warm: Arc::default(),
            cancel: Arc::default(),
            engine: Arc::default(),
            guard: Arc::new(whisper_dll::CrashGuard::new(local.join(CRASH_FILE))),
        }
    }

    /// whisper.cpp im App-Prozess – beim ersten Aufruf geladen (DLL, Rechenwerke, Vulkan). `None`, wenn das nicht geht
    /// oder die App beim letzten Mal dabei abgestürzt ist; dann rechnet `whisper-cli`.
    fn engine(&self, bin: &Path) -> Option<Arc<whisper_dll::Engine>> {
        self.engine
            .get_or_init(|| {
                if self.guard.tripped() {
                    eprintln!("Fence In Comms Training: Beim letzten Mal ist die Erkennung abgestürzt – es rechnet whisper-cli.");
                    return None;
                }
                let dir = bin.parent()?;
                whisper_dll::Engine::load(dir, self.guard.clone())
                    .map_err(|e| eprintln!("Fence In Comms Training: whisper.dll nicht geladen, es rechnet whisper-cli: {e}"))
                    .ok()
                    .map(Arc::new)
            })
            .clone()
    }

    /// Die App endet geordnet: Modell freigeben und die Absturz-Markierung entfernen.
    pub fn shutdown(&self) {
        if let Some(Some(engine)) = self.engine.get() {
            engine.shutdown();
        }
        self.guard.release();
    }

    /// Datei mit passendem Namen, passender Größe und passender Prüfsumme. Kann beim ersten Mal dauern
    /// (SHA-256 über die ganze Datei) – nie auf dem Hauptthread aufrufen.
    fn find(&self, m: &ModelFile) -> Option<PathBuf> {
        self.candidates(m).find(|p| self.checks.verified(p, m))
    }

    /// Dateien mit passendem Namen und passender Größe (noch ohne Prüfsumme).
    fn candidates<'a>(&'a self, m: &'a ModelFile) -> impl Iterator<Item = PathBuf> + 'a {
        self.model_dirs.iter().map(|d| d.join(m.file)).filter(|p| stamp(p).is_some_and(|(size, _)| size == m.size))
    }

    /// Modell und – falls es eins braucht – das VAD-Modell; `None`, wenn etwas fehlt.
    fn model_paths(&self, id: &str) -> Option<(PathBuf, Option<PathBuf>)> {
        let m = MODELS.iter().find(|m| m.id == id)?;
        let model = self.find(m)?;
        if !m.vad {
            return Some((model, None));
        }
        Some((model, Some(self.find(&VAD)?)))
    }

    fn gpu_available(&self) -> bool {
        self.bin.as_ref().and_then(|b| b.parent()).is_some_and(|d| d.join(GPU_DLL).is_file())
    }

    fn gpu_device(&self) -> Option<bool> {
        self.gpu_device.lock().ok().and_then(|g| *g)
    }

    fn status(&self) -> AsrStatus {
        AsrStatus {
            available: self.bin.is_some(),
            gpu: self.gpu_available(),
            gpu_device: self.gpu_device(),
            model_dir: shown(&self.model_dirs[0]),
            models: MODELS
                .iter()
                .map(|m| {
                    let missing: Vec<&'static ModelFile> = files_of(m).filter(|f| self.find(f).is_none()).collect();
                    ModelStatus {
                        id: m.id,
                        file: m.file,
                        size: m.size,
                        path: self.model_paths(m.id).map(|(p, _)| shown(&p)),
                        download: missing.iter().map(|f| f.size).sum(),
                        invalid: missing.iter().filter(|f| self.candidates(f).next().is_some()).map(|f| f.file).collect(),
                        missing: missing.iter().map(|f| f.file).collect(),
                    }
                })
                .collect(),
        }
    }

    fn transcribe(&self, options: Options, wav: &[u8]) -> Result<Transcript, String> {
        // Zuerst merken, damit ein Abbrechen schon während der Vorbereitung greift
        let cancel = Cancel { counter: self.cancel.clone(), start: self.cancel.load(Ordering::SeqCst) };
        let bin = self.bin.clone().ok_or("Die Spracherkennung ist in dieser Version nicht enthalten.")?;
        let missing = || format!("Modell „{}“ fehlt.", options.model);
        let id = MODELS.iter().find(|m| m.id == options.model).map(|m| m.id).ok_or_else(missing)?;
        let (model, vad) = self.model_paths(id).ok_or_else(missing)?;
        // Ohne Vulkan-Gerät gleich auf der CPU: Der Versuch kostet nur Zeit
        let gpu = options.gpu && self.gpu_available() && self.gpu_device() != Some(false);
        let warm = self.warm.lock().is_ok_and(|w| w.contains(id));
        let opts = RunOptions { prompt: options.prompt, vad, gpu, gpu_timeout: gpu_timeout(warm, wav.len()), cancel };
        let t = match (whisper_dll::pcm_from_wav(wav), self.engine(&bin)) {
            (Some(pcm), Some(engine)) => run_in_process(&engine, &bin, &model, wav, pcm, &opts)?,
            _ => run(&bin, &model, wav, &opts)?,
        };
        // Nach einem Rückfall bleibt offen, ob es ein Gerät gibt (Treiber, Speicher …)
        if gpu && !t.fallback {
            if let Ok(mut g) = self.gpu_device.lock() {
                *g = Some(t.gpu);
            }
            if t.gpu {
                if let Ok(mut w) = self.warm.lock() {
                    w.insert(id);
                }
            }
        }
        Ok(t)
    }
}

/// Größe und Änderungszeit (ns seit 1970) einer Datei; `None`, wenn es keine Datei ist.
fn stamp(path: &Path) -> Option<(u64, u64)> {
    let md = path.metadata().ok().filter(|m| m.is_file())?;
    let modified = u64::try_from(md.modified().ok()?.duration_since(UNIX_EPOCH).ok()?.as_nanos()).ok()?;
    Some((md.len(), modified))
}

fn file_sha256(path: &Path) -> std::io::Result<String> {
    let mut file = std::fs::File::open(path)?;
    let mut hasher = Sha256::new();
    let mut buf = vec![0u8; 1024 * 1024];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            return Ok(to_hex(&hasher.finalize()));
        }
        hasher.update(&buf[..n]);
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
struct Check {
    size: u64,
    modified: u64,
    sha256: String,
}

/// Prüfsummen der Modelldateien, je Pfad mit Größe und Änderungszeit gemerkt. Von Hand abgelegte oder später
/// veränderte Dateien gehen so nie ungeprüft an den Parser von whisper.cpp; geprüft wird trotzdem nur einmal.
struct Checks {
    file: PathBuf,
    known: Mutex<HashMap<String, Check>>,
}

impl Checks {
    fn load(file: PathBuf) -> Self {
        let known = std::fs::read(&file).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
        Self { file, known: Mutex::new(known) }
    }

    /// Stimmt die Prüfsumme? Rechnet nur, wenn sich Größe oder Änderungszeit seit der letzten Prüfung geändert haben.
    fn verified(&self, path: &Path, m: &ModelFile) -> bool {
        let Some((size, modified)) = stamp(path) else { return false };
        if size != m.size {
            return false;
        }
        let key = path.display().to_string();
        // Während der Rechnung gesperrt: Zwei Anfragen rechnen dieselbe Datei nicht doppelt
        let Ok(mut known) = self.known.lock() else { return false };
        if let Some(c) = known.get(&key).filter(|c| c.size == size && c.modified == modified) {
            return c.sha256 == m.sha256;
        }
        let Ok(sha256) = file_sha256(path) else { return false };
        let ok = sha256 == m.sha256;
        known.insert(key, Check { size, modified, sha256 });
        self.save(&known);
        ok
    }

    /// Eben geladen und beim Laden geprüft: nicht noch einmal rechnen.
    fn record(&self, path: &Path, sha256: &str) {
        let Some((size, modified)) = stamp(path) else { return };
        if let Ok(mut known) = self.known.lock() {
            known.insert(path.display().to_string(), Check { size, modified, sha256: sha256.into() });
            self.save(&known);
        }
    }

    /// Nur ein Zwischenspeicher: Scheitert das Schreiben, wird beim nächsten Start eben neu gerechnet.
    fn save(&self, known: &HashMap<String, Check>) {
        let Ok(json) = serde_json::to_vec_pretty(known) else { return };
        if let Some(dir) = self.file.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let tmp = self.file.with_extension("json.tmp");
        if std::fs::write(&tmp, json).is_ok() {
            let _ = std::fs::rename(&tmp, &self.file);
        }
    }
}

/// Aufnahmen älterer Versionen löschen, die ein Absturz oder Abschuss während der Erkennung in `dir` (`%TEMP%`)
/// hinterlassen hat (`panic = "abort"`: Dann räumt kein Destruktor mehr auf). Gibt die Anzahl zurück.
fn remove_stale_recordings(dir: &Path) -> usize {
    let Ok(entries) = std::fs::read_dir(dir) else { return 0 };
    entries
        .flatten()
        .filter(|e| {
            let name = e.file_name().to_string_lossy().into_owned();
            name.starts_with(OLD_RECORDING_PREFIX) && name.ends_with(".wav") && e.file_type().is_ok_and(|t| t.is_file())
        })
        .filter(|e| std::fs::remove_file(e.path()).is_ok())
        .count()
}

#[cfg(debug_assertions)]
pub(crate) fn dev_asr_dir() -> Option<PathBuf> {
    if let Some(dir) = std::env::var_os("RT_ASR_DIR") {
        return Some(PathBuf::from(dir));
    }
    // Im Worktree liegt `.asr` im Haupt-Checkout weiter oben
    Path::new(env!("CARGO_MANIFEST_DIR")).ancestors().map(|p| p.join(".asr")).find(|p| p.is_dir())
}

/// whisper-cli in `.asr` (`npm run fetch-asr` bzw. selbst gebaut): erst die Vulkan-Version, dann das CPU-Release.
#[cfg(any(debug_assertions, test))]
fn dev_bins(asr: &Path) -> [PathBuf; 2] {
    let v = format!("v{}", whisper_dll::WHISPER_VERSION);
    let dir = asr.join("whisper.cpp");
    [dir.join(format!("{v}-vulkan")).join(BIN), dir.join(v).join("Release").join(BIN)]
}

/// Pfad für die Anzeige: ohne das Präfix `\\?\`, mit dem Tauri den Programmordner meldet.
fn shown(p: &Path) -> String {
    let s = p.display().to_string();
    match s.strip_prefix(r"\\?\") {
        Some(rest) if !rest.starts_with("UNC\\") => rest.to_string(),
        _ => s,
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelStatus {
    id: &'static str,
    file: &'static str,
    size: u64,
    /// Wo das Modell gefunden wurde; `None`, wenn es (oder sein VAD-Modell) fehlt.
    path: Option<String>,
    /// Fehlende Dateien (Modell, VAD-Modell), die in den Modell-Ordner gehören.
    missing: Vec<&'static str>,
    /// Davon liegen mit passendem Namen und passender Größe, aber falscher Prüfsumme da (ungenutzt; „Laden“ ersetzt sie).
    invalid: Vec<&'static str>,
    /// So viele Bytes lädt „Laden“ (die fehlenden Dateien).
    download: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AsrStatus {
    /// whisper.cpp ist dabei (whisper-cli, daneben whisper.dll).
    available: bool,
    /// Die Vulkan-Version ist dabei (kann auf der Grafikkarte rechnen).
    gpu: bool,
    /// Hat whisper.cpp beim letzten Lauf auf der Grafikkarte ein Vulkan-Gerät gefunden? `None`: noch kein Lauf.
    gpu_device: Option<bool>,
    /// Hierhin gehören weitere Modelle.
    model_dir: String,
    models: Vec<ModelStatus>,
}

/// Was ist da? Für die Einstellungen und vor dem ersten Funkspruch. Beim ersten Mal rechnet es die Prüfsummen
/// vorhandener Modelle (einige Sekunden), deshalb nicht auf dem Hauptthread.
#[tauri::command]
pub async fn asr_status(asr: tauri::State<'_, Asr>) -> Result<AsrStatus, String> {
    let asr = asr.inner().clone();
    tauri::async_runtime::spawn_blocking(move || asr.status()).await.map_err(|e| format!("Prüfung abgebrochen: {e}"))
}

/// Den eigenen Modell-Ordner im Explorer öffnen (legt ihn bei Bedarf an).
#[tauri::command]
pub fn open_model_dir(asr: tauri::State<Asr>) -> Result<(), String> {
    let dir = &asr.model_dirs[0];
    std::fs::create_dir_all(dir).map_err(|e| masked(&format!("Ordner nicht angelegt: {e}")))?;
    Command::new("explorer.exe").arg(dir).spawn().map(|_| ()).map_err(|e| masked(&format!("Explorer startet nicht: {e}")))
}

/// Benutzerordner in Fehlermeldungen als `%LOCALAPPDATA%` usw. statt mit dem Windows-Benutzernamen (Meldungen landen
/// in Screenshots und Fehlerberichten).
fn masked(msg: &str) -> String {
    let dirs = ["LOCALAPPDATA", "APPDATA", "TEMP", "USERPROFILE"].into_iter().filter_map(|k| std::env::var(k).ok().map(|v| (k, v)));
    masked_with(msg, dirs)
}

/// Jeden Ordner aus `dirs` (Name, Pfad; in dieser Reihenfolge) durch `%Name%` ersetzen, Groß-/Kleinschreibung egal.
fn masked_with<'a>(msg: &str, dirs: impl IntoIterator<Item = (&'a str, String)>) -> String {
    let mut out = msg.to_string();
    for (name, dir) in dirs {
        let dir = dir.trim_end_matches('\\');
        // Kein Laufwerk allein („C:“), nichts Leeres
        if dir.len() < 4 {
            continue;
        }
        // ASCII-Kleinschreibung ändert keine Längen: Fundstellen gelten auch im Original
        let needle = dir.to_ascii_lowercase();
        let mut result = String::with_capacity(out.len());
        let mut rest = out.as_str();
        while let Some(i) = rest.to_ascii_lowercase().find(&needle) {
            result.push_str(&rest[..i]);
            result.push('%');
            result.push_str(name);
            result.push('%');
            rest = &rest[i + needle.len()..];
        }
        result.push_str(rest);
        out = result;
    }
    out
}

/// Dateien eines Modells: das Modell selbst und – falls nötig – das VAD-Modell.
fn files_of(m: &'static ModelFile) -> impl Iterator<Item = &'static ModelFile> {
    std::iter::once(m).chain(m.vad.then_some(&VAD))
}

// ---------------------------------------------------------------------------
// Nachladen auf Klick: nur die festen Dateien von oben, von der Originalquelle, mit Prüfsumme.
// Die App geht nur ins Internet, wenn man auf „Laden“ klickt.
// ---------------------------------------------------------------------------

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum DownloadEvent {
    /// Fortschritt der Datei, die gerade lädt.
    Progress { file: &'static str, done: u64, total: u64 },
    /// Verbindung abgerissen, es geht gleich an derselben Stelle weiter.
    Retry { file: &'static str, attempt: u32, max: u32 },
    /// Datei vollständig, Prüfsumme stimmt, liegt im Modell-Ordner.
    Verified { file: &'static str },
}

/// Läuft gerade ein Download, liegt hier sein Abbruch-Schalter (es lädt immer nur einer).
#[derive(Default)]
pub struct Downloads(Mutex<Option<Arc<AtomicBool>>>);

/// Gibt den Platz für den nächsten Download frei – auch bei Fehlern.
pub(crate) struct Slot<'a>(&'a Downloads);

impl<'a> Slot<'a> {
    /// Den einen Download-Platz belegen (es lädt immer nur einer, Spracherkennung wie Sprachausgabe).
    pub(crate) fn claim(downloads: &'a Downloads, cancel: Arc<AtomicBool>) -> Result<Self, String> {
        let mut active = downloads.0.lock().map_err(|_| "Download-Zustand gestört.")?;
        if active.is_some() {
            return Err("Es läuft schon ein Download.".into());
        }
        *active = Some(cancel);
        Ok(Slot(downloads))
    }
}

impl Drop for Slot<'_> {
    fn drop(&mut self) {
        if let Ok(mut active) = self.0 .0.lock() {
            *active = None;
        }
    }
}

/// Ein Modell (samt VAD-Modell, falls nötig) in den eigenen Modell-Ordner laden.
#[tauri::command]
pub async fn download_model(
    asr: tauri::State<'_, Asr>,
    downloads: tauri::State<'_, Downloads>,
    id: String,
    on_event: Channel<DownloadEvent>,
) -> Result<(), String> {
    let model = MODELS.iter().find(|m| m.id == id).ok_or("Unbekanntes Modell.")?;
    let asr = asr.inner().clone();
    let cancel = Arc::new(AtomicBool::new(false));
    let _slot = Slot::claim(&downloads, cancel.clone())?;
    tauri::async_runtime::spawn_blocking(move || {
        let dir = asr.model_dirs[0].clone();
        // Auch Dateien mit falscher Prüfsumme gelten als fehlend: Der Download ersetzt sie
        let todo: Vec<&'static ModelFile> = files_of(model).filter(|f| asr.find(f).is_none()).collect();
        todo.into_iter().try_for_each(|f| {
            fetch(f, &dir, &cancel, &on_event)?;
            asr.checks.record(&dir.join(f.file), f.sha256);
            Ok(())
        })
    })
    .await
    .map_err(|e| format!("Download abgebrochen: {e}"))?
    .map_err(|e: String| masked(&e))
}

/// Laufenden Download abbrechen (die halbe Datei wird gelöscht).
#[tauri::command]
pub fn cancel_download(downloads: tauri::State<Downloads>) {
    if let Ok(active) = downloads.0.lock() {
        if let Some(cancel) = active.as_ref() {
            cancel.store(true, Ordering::Relaxed);
        }
    }
}

fn to_hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

/// So oft setzt ein Download nach einem Verbindungsabbruch fort (der CDN von Hugging Face trennt
/// langsame Verbindungen gelegentlich).
const RETRIES: u32 = 5;

/// Warum ein Teilstück endete.
enum Stop {
    Cancelled,
    /// Nicht zu retten (Datei zu groß, Platte voll …).
    Fatal(String),
    /// Verbindung weg oder hängt: an derselben Stelle fortsetzen.
    Lost(String),
}

/// Laufender Download einer Datei: Ziel, Prüfsumme und Stand bleiben über Fortsetzungen erhalten.
struct Transfer<'a> {
    f: &'static ModelFile,
    out: std::io::BufWriter<std::fs::File>,
    hasher: Sha256,
    done: u64,
    events: &'a Channel<DownloadEvent>,
    shown_at: Instant,
}

impl Transfer<'_> {
    fn progress(&mut self, force: bool) {
        if force || self.shown_at.elapsed() >= Duration::from_millis(150) {
            let _ = self.events.send(DownloadEvent::Progress { file: self.f.file, done: self.done, total: self.f.size });
            self.shown_at = Instant::now();
        }
    }

    /// Von vorn (der Server liefert keine Teilstücke).
    fn restart(&mut self) -> Result<(), Stop> {
        use std::io::Seek;
        let fail = |e: std::io::Error| Stop::Fatal(format!("Schreiben fehlgeschlagen: {e}"));
        self.out.flush().map_err(fail)?;
        self.out.get_mut().set_len(0).map_err(fail)?;
        self.out.get_mut().seek(std::io::SeekFrom::Start(0)).map_err(fail)?;
        self.hasher = Sha256::new();
        self.done = 0;
        Ok(())
    }

    /// Antwort bis zum Ende lesen; fertig nur, wenn genau die erwartete Größe da ist.
    fn receive(&mut self, reader: &mut impl Read, cancel: &AtomicBool) -> Result<(), Stop> {
        let mut buf = vec![0u8; 256 * 1024];
        loop {
            if cancel.load(Ordering::Relaxed) {
                return Err(Stop::Cancelled);
            }
            let n = reader.read(&mut buf).map_err(|e| Stop::Lost(e.to_string()))?;
            if n == 0 {
                return if self.done == self.f.size { Ok(()) } else { Err(Stop::Lost("Verbindung vorzeitig beendet".into())) };
            }
            self.done += n as u64;
            if self.done > self.f.size {
                return Err(Stop::Fatal("Datei größer als erwartet – verworfen.".into()));
            }
            self.hasher.update(&buf[..n]);
            self.out.write_all(&buf[..n]).map_err(|e| Stop::Fatal(format!("Schreiben fehlgeschlagen: {e}")))?;
            self.progress(false);
        }
    }

    /// Ein Versuch: ab `done` anfragen (Range), Antwort lesen.
    fn attempt(&mut self, agent: &ureq::Agent, cancel: &AtomicBool) -> Result<(), Stop> {
        let mut request = agent.get(self.f.url);
        if self.done > 0 {
            request = request.header("Range", format!("bytes={}-", self.done));
        }
        let response = request.call().map_err(|e| match e {
            // Adresse oder Weiterleitung ohne HTTPS: Ein neuer Versuch ändert daran nichts
            ureq::Error::RequireHttpsOnly(url) => Stop::Fatal(format!("Quelle nicht über HTTPS: {url}")),
            e => Stop::Lost(format!("Quelle nicht erreichbar: {e}")),
        })?;
        if self.done > 0 {
            let resumed = response.status().as_u16() == 206
                && response.headers().get("content-range").and_then(|v| v.to_str().ok()).is_some_and(|v| v.starts_with(&format!("bytes {}-", self.done)));
            if !resumed {
                // Ganze Datei statt des Rests: von vorn mitlesen
                if response.status().as_u16() != 200 {
                    return Err(Stop::Lost(format!("unerwartete Antwort {}", response.status())));
                }
                self.restart()?;
            }
        }
        let mut reader = response.into_body().into_reader();
        self.receive(&mut reader, cancel)
    }
}

/// Eine Datei laden: erst als `.part`, Größe und SHA-256 prüfen, dann umbenennen. Reißt die Verbindung
/// ab, geht es an derselben Stelle weiter (bis zu `RETRIES`-mal); die Prüfsumme läuft durch.
pub(crate) fn fetch(f: &'static ModelFile, dir: &Path, cancel: &AtomicBool, events: &Channel<DownloadEvent>) -> Result<(), String> {
    fetch_with(&agent(true), f, dir, cancel, events)
}

/// Verbindung für die Downloads. `https_only`: nur HTTPS, auch bei Weiterleitungen (die Adressen von Hugging Face
/// leiten auf deren CDN weiter). Ohne nur in den Tests mit einem lokalen Server.
fn agent(https_only: bool) -> ureq::Agent {
    ureq::Agent::config_builder()
        .https_only(https_only)
        .timeout_connect(Some(Duration::from_secs(20)))
        .timeout_recv_response(Some(Duration::from_secs(30)))
        // Hängt die Verbindung, merkt man es hieran; die Gesamtdauer ist offen (große Dateien)
        .timeout_per_read(Some(Duration::from_secs(30)))
        .user_agent("fence-in-comms-training")
        .build()
        .into()
}

fn fetch_with(agent: &ureq::Agent, f: &'static ModelFile, dir: &Path, cancel: &AtomicBool, events: &Channel<DownloadEvent>) -> Result<(), String> {
    std::fs::create_dir_all(dir).map_err(|e| format!("Modell-Ordner nicht angelegt: {e}"))?;
    let part = dir.join(format!("{}.part", f.file));
    let file = std::fs::File::create(&part).map_err(|e| format!("Datei nicht angelegt: {e}"))?;
    let mut t = Transfer { f, out: std::io::BufWriter::new(file), hasher: Sha256::new(), done: 0, events, shown_at: Instant::now() };
    let result = (|| -> Result<(), String> {
        let mut retries = 0;
        loop {
            match t.attempt(agent, cancel) {
                Ok(()) => break,
                Err(Stop::Cancelled) => return Err("Abgebrochen.".into()),
                Err(Stop::Fatal(e)) => return Err(e),
                Err(Stop::Lost(e)) => {
                    retries += 1;
                    if retries > RETRIES {
                        return Err(format!("Download unterbrochen: {e}"));
                    }
                    let _ = events.send(DownloadEvent::Retry { file: f.file, attempt: retries, max: RETRIES });
                    // kurz warten (mit Abbruch), dann fortsetzen
                    let until = Instant::now() + Duration::from_secs(2 * u64::from(retries));
                    while Instant::now() < until {
                        if cancel.load(Ordering::Relaxed) {
                            return Err("Abgebrochen.".into());
                        }
                        std::thread::sleep(Duration::from_millis(100));
                    }
                }
            }
        }
        t.out.flush().map_err(|e| format!("Schreiben fehlgeschlagen: {e}"))?;
        t.progress(true);
        if to_hex(&t.hasher.clone().finalize()) != f.sha256 {
            return Err("Prüfsumme passt nicht – Datei verworfen.".into());
        }
        Ok(())
    })();
    drop(t);
    if let Err(e) = result {
        let _ = std::fs::remove_file(&part);
        return Err(e);
    }
    std::fs::rename(&part, dir.join(f.file)).map_err(|e| format!("Datei nicht abgelegt: {e}"))?;
    let _ = events.send(DownloadEvent::Verified { file: f.file });
    Ok(())
}

#[derive(Deserialize)]
struct Options {
    model: String,
    #[serde(default)]
    prompt: String,
    #[serde(default)]
    gpu: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Transcript {
    text: String,
    /// Dauer samt Laden des Modells, falls es erst geladen werden musste (whisper-cli: samt Programmstart).
    ms: u64,
    /// Hat die Grafikkarte gerechnet?
    gpu: bool,
    /// Die Grafikkarte ist gescheitert, die CPU hat übernommen.
    fallback: bool,
    /// whisper.cpp im App-Prozess (sonst whisper-cli).
    in_process: bool,
}

/// Eine Aufnahme erkennen. Rohdaten: 4 Byte Länge (little endian), JSON mit Modell, Prompt und
/// Grafikkarte, danach die WAV-Datei (16 kHz mono).
#[tauri::command]
pub async fn transcribe(asr: tauri::State<'_, Asr>, request: Request<'_>) -> Result<Transcript, String> {
    let InvokeBody::Raw(body) = request.body() else {
        return Err("Aufnahme fehlt.".into());
    };
    let (options, wav) = split_body(body)?;
    let wav = wav.to_vec();
    let asr = asr.inner().clone();
    tauri::async_runtime::spawn_blocking(move || asr.transcribe(options, &wav))
        .await
        .map_err(|e| format!("Erkennung abgebrochen: {e}"))?
        .map_err(|e| masked(&e))
}

/// Die laufende Erkennung abbrechen (meldet sofort zurück; whisper.cpp hört nach dem laufenden Rechenschritt auf,
/// whisper-cli wird beendet). Es folgt kein zweiter Versuch auf der CPU.
#[tauri::command]
pub fn cancel_transcribe(asr: tauri::State<Asr>) {
    asr.cancel.fetch_add(1, Ordering::SeqCst);
}

fn split_body(body: &[u8]) -> Result<(Options, &[u8]), String> {
    let len: [u8; 4] = body.get(..4).and_then(|b| b.try_into().ok()).ok_or("Aufnahme fehlt.")?;
    let end = 4 + u32::from_le_bytes(len) as usize;
    let json = body.get(4..end).ok_or("Aufnahme unvollständig.")?;
    let wav = &body[end..];
    let options: Options = serde_json::from_slice(json).map_err(|e| format!("Ungültige Anfrage: {e}"))?;
    if wav.len() < 44 || &wav[0..4] != b"RIFF" || &wav[8..12] != b"WAVE" {
        return Err("Keine WAV-Aufnahme.".into());
    }
    if wav.len() > MAX_WAV_BYTES {
        return Err("Aufnahme zu lang.".into());
    }
    if options.prompt.chars().count() > MAX_PROMPT_CHARS || options.prompt.contains('\0') {
        return Err("Ungültiger Prompt.".into());
    }
    Ok((options, wav))
}

/// Abbruch-Schalter einer Erkennung: abgebrochen, sobald der Zähler nicht mehr auf dem Stand vom Start steht.
#[derive(Clone)]
struct Cancel {
    counter: Arc<AtomicU64>,
    start: u64,
}

impl Cancel {
    fn requested(&self) -> bool {
        self.counter.load(Ordering::SeqCst) != self.start
    }
}

struct RunOptions {
    prompt: String,
    vad: Option<PathBuf>,
    gpu: bool,
    /// Zeitlimit eines Laufs auf der Grafikkarte (`gpu_timeout`); auf der CPU gilt `TIMEOUT`.
    gpu_timeout: Duration,
    cancel: Cancel,
}

/// Zeitlimit auf der Grafikkarte. Der erste Lauf eines Modells übersetzt die Shader (rund 12 s), danach braucht ein
/// Funkspruch 1–3 s. Hängt die Grafikkarte dann, übernimmt nach 15 s plus doppelter Aufnahmedauer die CPU – statt nach
/// 90 s. `wav_bytes`: Länge der WAV-Datei.
fn gpu_timeout(warm: bool, wav_bytes: usize) -> Duration {
    if !warm {
        return TIMEOUT;
    }
    let secs = wav_bytes.saturating_sub(44) as f64 / WAV_BYTES_PER_SEC;
    (Duration::from_secs(15) + Duration::from_secs_f64(2.0 * secs)).min(TIMEOUT)
}

const CANCELLED: &str = "Erkennung abgebrochen.";
const TOO_LONG: &str = "Erkennung dauert zu lange – abgebrochen.";

/// Erst die Grafikkarte (falls gewünscht), scheitert sie, die CPU – außer es wurde abgebrochen. `attempt(gpu)` ist ein
/// Versuch auf dem jeweiligen Rechengerät.
fn with_fallback(gpu: bool, cancel: &Cancel, mut attempt: impl FnMut(bool) -> Result<Output, String>) -> Result<Transcript, String> {
    let start = Instant::now();
    let (out, fallback) = if gpu {
        match attempt(true) {
            Ok(out) => (out, false),
            Err(e) if cancel.requested() => return Err(e),
            // Grafikkarte gescheitert (Treiber, Speicher, Zeitlimit …): dann eben die CPU
            Err(e) => (attempt(false).map_err(|cpu| format!("{cpu} (Grafikkarte: {e})"))?, true),
        }
    } else {
        (attempt(false)?, false)
    };
    Ok(Transcript { text: out.text, ms: start.elapsed().as_millis() as u64, gpu: out.gpu, fallback, in_process: out.in_process })
}

/// Mit whisper-cli: ein Prozess je Versuch.
fn run(bin: &Path, model: &Path, wav: &[u8], opts: &RunOptions) -> Result<Transcript, String> {
    with_fallback(opts.gpu, &opts.cancel, |gpu| whisper(bin, model, wav, opts, gpu))
}

/// Mit whisper.cpp im App-Prozess. Antwortet es nicht mehr, übernimmt whisper-cli auf der CPU (ein eigener Prozess
/// lässt sich beenden, ein hängender Thread nicht).
fn run_in_process(engine: &whisper_dll::Engine, bin: &Path, model: &Path, wav: &[u8], pcm: Vec<f32>, opts: &RunOptions) -> Result<Transcript, String> {
    let job = Arc::new(whisper_dll::Job { model: model.to_path_buf(), vad: opts.vad.clone(), prompt: opts.prompt.clone(), pcm: pcm.into(), threads: threads() });
    with_fallback(opts.gpu, &opts.cancel, |gpu| {
        let timeout = if gpu { opts.gpu_timeout } else { TIMEOUT };
        match engine.run(&job, gpu, &opts.cancel, timeout) {
            Ok(out) => Ok(out),
            Err(whisper_dll::Failure::Stuck) if !gpu => whisper(bin, model, wav, opts, false),
            Err(e) => Err(e.message()),
        }
    })
}

/// Threads für die CPU: alle Kerne bis auf einen, höchstens 8 (mehr bringt bei whisper.cpp kaum etwas).
fn threads() -> usize {
    std::thread::available_parallelism().map(|n| n.get().saturating_sub(1)).unwrap_or(4).clamp(1, 8)
}

/// Diese Umgebungsvariablen bekommt whisper-cli – die Grundausstattung von Windows. Alles andere bleibt draußen, vor
/// allem `GGML_BACKEND_PATH` (ggml lädt daraus eine beliebige DLL als Rechenwerk) und die `VK_*`-Variablen des
/// Vulkan-Loaders (zusätzliche Layer und Treiber, ebenfalls DLLs).
const CHILD_ENV: &[&str] = &[
    "SystemRoot",
    "SystemDrive",
    "windir",
    "ComSpec",
    "PATH",
    "PATHEXT",
    "TEMP",
    "TMP",
    "USERPROFILE",
    "USERNAME",
    "USERDOMAIN",
    "HOMEDRIVE",
    "HOMEPATH",
    "APPDATA",
    "LOCALAPPDATA",
    "ProgramData",
    "ALLUSERSPROFILE",
    "ProgramFiles",
    "ProgramFiles(x86)",
    "ProgramW6432",
    "CommonProgramFiles",
    "CommonProgramFiles(x86)",
    "CommonProgramW6432",
    "COMPUTERNAME",
    "OS",
    "NUMBER_OF_PROCESSORS",
    "PROCESSOR_ARCHITECTURE",
    "PROCESSOR_IDENTIFIER",
    "PROCESSOR_LEVEL",
    "PROCESSOR_REVISION",
];

/// Die Umgebung für whisper-cli: nur die Variablen aus `CHILD_ENV` (Groß-/Kleinschreibung egal wie unter Windows).
fn child_env(vars: impl IntoIterator<Item = (OsString, OsString)>) -> Vec<(OsString, OsString)> {
    vars.into_iter().filter(|(k, _)| k.to_str().is_some_and(|k| CHILD_ENV.iter().any(|w| w.eq_ignore_ascii_case(k)))).collect()
}

fn command(bin: &Path, model: &Path, opts: &RunOptions, gpu: bool) -> Command {
    let mut cmd = Command::new(bin);
    // whisper-cli bekommt seine Argumente in der ANSI-Codepage, whisper.cpp liest Modellpfade aber als UTF-8 und bricht
    // bei Umlauten ab (0xC0000409) – etwa bei einem Benutzerordner „Jürgen“. Dann startet es im Modell-Ordner und
    // bekommt nur den Dateinamen (immer ASCII).
    let model_dir = model.parent().filter(|_| !is_ascii(model) || opts.vad.as_deref().is_some_and(|v| !is_ascii(v)));
    let arg = |p: &Path| match p.file_name() {
        Some(name) if model_dir.is_some() && p.parent() == model_dir => PathBuf::from(name),
        _ => p.to_path_buf(),
    };
    // Die Aufnahme kommt über stdin („-f -“). „-of“ nur, damit whisper-cli den Text auf stdout schreibt; eine Datei
    // legt es erst mit einem der Schalter „-otxt“, „-osrt“ … an.
    cmd.arg("-m").arg(arg(model)).args(["-f", "-", "-of", "stdin", "-l", "en", "-nt", "-t"]).arg(threads().to_string());
    if !opts.prompt.is_empty() {
        cmd.arg("--prompt").arg(&opts.prompt);
    }
    if let Some(vad) = &opts.vad {
        cmd.arg("--vad").arg("-vm").arg(arg(vad));
    }
    // Auf der Grafikkarte ohne „-np“: Nur dann meldet whisper-cli, ob es ein Vulkan-Gerät gefunden hat (`gpu_in_use`)
    if !gpu {
        cmd.args(["-np", "-ng"]);
    }
    // ggml sucht seine Rechenwerke (ggml-vulkan.dll, ggml-cpu-*.dll) neben dem Programm und im aktuellen Ordner. Der
    // Programmordner (oder der Modell-Ordner der App) als aktueller Ordner: So lädt es keine fremde DLL aus dem Ordner,
    // aus dem die App gestartet wurde.
    if let Some(dir) = model_dir.or(bin.parent()) {
        cmd.current_dir(dir);
    }
    cmd.env_clear().envs(child_env(std::env::vars_os()));
    cmd.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    cmd
}

fn is_ascii(path: &Path) -> bool {
    path.to_str().is_some_and(str::is_ascii)
}

/// Hat whisper.cpp auf der Grafikkarte gerechnet? Findet der Vulkan-Teil kein Gerät, meldet es „no GPU found“ und
/// rechnet still auf der CPU – mit Erfolg als Ergebnis. Dieselben Zeilen schreibt whisper-cli nach stderr und
/// whisper.dll an den Log-Rückruf der App.
fn gpu_in_use(stderr: &str) -> bool {
    let lines = || stderr.lines().filter_map(|l| l.trim().strip_prefix("whisper_backend_init_gpu: "));
    lines().any(|l| l.starts_with("using ")) && !lines().any(|l| l.starts_with("no GPU found") || l.starts_with("failed"))
}

struct Output {
    text: String,
    /// Hat die Grafikkarte gerechnet?
    gpu: bool,
    /// whisper.cpp im App-Prozess (sonst whisper-cli).
    in_process: bool,
}

fn whisper(bin: &Path, model: &Path, wav: &[u8], opts: &RunOptions, gpu: bool) -> Result<Output, String> {
    if opts.cancel.requested() {
        return Err(CANCELLED.into());
    }
    let mut child = command(bin, model, opts, gpu).spawn().map_err(|e| format!("whisper-cli startet nicht: {e}"))?;
    let stdout = drain(child.stdout.take());
    let stderr = drain(child.stderr.take());
    // Aufnahme schreiben und stdin schließen (whisper-cli liest bis zum Ende). Im eigenen Thread, damit Zeitlimit und
    // Abbrechen auch greifen, wenn whisper-cli nicht liest.
    let stdin = child.stdin.take();
    let data = wav.to_vec();
    let writer = std::thread::spawn(move || {
        if let Some(mut pipe) = stdin {
            let _ = pipe.write_all(&data);
        }
    });
    let deadline = Instant::now() + if gpu { opts.gpu_timeout } else { TIMEOUT };
    let stop = |child: &mut std::process::Child, msg: &str| {
        let _ = child.kill();
        let _ = child.wait();
        Err(msg.to_string())
    };
    let status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) if opts.cancel.requested() => return stop(&mut child, CANCELLED),
            Ok(None) if Instant::now() < deadline => std::thread::sleep(Duration::from_millis(10)),
            Ok(None) => return stop(&mut child, TOO_LONG),
            Err(e) => return Err(format!("whisper-cli: {e}")),
        }
    };
    let _ = writer.join();
    let out = stdout.join().unwrap_or_default();
    let err = stderr.join().unwrap_or_default();
    if !status.success() {
        let last = err.lines().rev().find(|l| !l.trim().is_empty()).unwrap_or("").trim();
        return Err(format!("whisper-cli beendet ({status}): {last}"));
    }
    Ok(Output { text: out.split_whitespace().collect::<Vec<_>>().join(" "), gpu: gpu && gpu_in_use(&err), in_process: false })
}

/// Ausgabe in einem eigenen Thread lesen, damit eine volle Pipe den Prozess nie blockiert.
fn drain<R: Read + Send + 'static>(pipe: Option<R>) -> std::thread::JoinHandle<String> {
    std::thread::spawn(move || {
        let mut bytes = Vec::new();
        if let Some(mut p) = pipe {
            let _ = p.read_to_end(&mut bytes);
        }
        String::from_utf8_lossy(&bytes).into_owned()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn body(json: &str, wav: &[u8]) -> Vec<u8> {
        let mut b = (json.len() as u32).to_le_bytes().to_vec();
        b.extend_from_slice(json.as_bytes());
        b.extend_from_slice(wav);
        b
    }

    fn wav(len: usize) -> Vec<u8> {
        let mut w = vec![0u8; len];
        w[0..4].copy_from_slice(b"RIFF");
        w[8..12].copy_from_slice(b"WAVE");
        w
    }

    #[test]
    fn anfrage_wird_zerlegt() {
        let b = body(r#"{"model":"small.en","prompt":"Darkstar.","gpu":true}"#, &wav(100));
        let (o, w) = split_body(&b).unwrap();
        assert_eq!((o.model.as_str(), o.prompt.as_str(), o.gpu, w.len()), ("small.en", "Darkstar.", true, 100));
    }

    #[test]
    fn pruefsumme_als_hex() {
        assert_eq!(to_hex(&Sha256::digest(b"abc")), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    }

    #[test]
    fn nachladen_nur_von_festen_adressen() {
        for f in MODELS.iter().chain(std::iter::once(&VAD)) {
            assert_eq!(f.sha256.len(), 64, "{}", f.id);
            assert!(f.sha256.chars().all(|c| c.is_ascii_hexdigit() && !c.is_ascii_uppercase()), "{}", f.id);
            // Hugging Face, fester Commit (40 Hex-Zeichen), Dateiname am Ende
            let rest = f.url.strip_prefix("https://huggingface.co/").expect("Quelle");
            let parts: Vec<&str> = rest.split('/').collect();
            assert_eq!(parts.len(), 5, "{}", f.url);
            assert_eq!(parts[2], "resolve");
            assert!(parts[3].len() == 40 && parts[3].chars().all(|c| c.is_ascii_hexdigit()), "{}", f.url);
            assert_eq!(parts[4], f.file);
        }
        // large-v3-turbo bringt das VAD-Modell mit
        let turbo = MODELS.iter().find(|m| m.id == "large-v3-turbo").unwrap();
        assert_eq!(files_of(turbo).map(|f| f.file).collect::<Vec<_>>(), [turbo.file, VAD.file]);
    }

    /// Lokaler Server für zwei Anfragen: Die erste kündigt die ganze Datei an, schickt aber nur die
    /// Hälfte und trennt. Die zweite beantwortet er mit dem Rest (206) – oder, ohne Range-Unterstützung,
    /// noch einmal mit der ganzen Datei (200).
    fn flaky_server(data: Vec<u8>, honor_range: bool) -> (String, std::thread::JoinHandle<Vec<String>>) {
        use std::net::TcpListener;
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/modell.bin", listener.local_addr().unwrap());
        let handle = std::thread::spawn(move || {
            let read_request = |s: &mut std::net::TcpStream| {
                let mut req = Vec::new();
                let mut byte = [0u8; 1];
                while !req.ends_with(b"\r\n\r\n") && s.read(&mut byte).unwrap() == 1 {
                    req.push(byte[0]);
                }
                String::from_utf8(req).unwrap()
            };
            let mut requests = Vec::new();
            let (mut s, _) = listener.accept().unwrap();
            requests.push(read_request(&mut s));
            write!(s, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", data.len()).unwrap();
            s.write_all(&data[..data.len() / 2]).unwrap();
            drop(s);
            let (mut s, _) = listener.accept().unwrap();
            let req = read_request(&mut s);
            let from: usize = req
                .lines()
                .find_map(|l| l.to_ascii_lowercase().strip_prefix("range: bytes=").map(|r| r.trim_end_matches('-').parse().unwrap()))
                .unwrap_or(0);
            requests.push(req);
            if honor_range {
                let rest = &data[from..];
                write!(s, "HTTP/1.1 206 Partial Content\r\nContent-Range: bytes {from}-{}/{}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", data.len() - 1, data.len(), rest.len()).unwrap();
                s.write_all(rest).unwrap();
            } else {
                write!(s, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", data.len()).unwrap();
                s.write_all(&data).unwrap();
            }
            requests
        });
        (url, handle)
    }

    fn resume_case(honor_range: bool) {
        let data: Vec<u8> = (0..300_000u32).map(|i| (i * 7 % 251) as u8).collect();
        let (url, server) = flaky_server(data.clone(), honor_range);
        let leak = |s: String| -> &'static str { Box::leak(s.into_boxed_str()) };
        let f: &'static ModelFile = Box::leak(Box::new(ModelFile {
            id: "test",
            file: "test-modell.bin",
            size: data.len() as u64,
            sha256: leak(to_hex(&Sha256::digest(&data))),
            url: leak(url),
            vad: false,
        }));
        let dir = std::env::temp_dir().join(format!("fence-in-comms-training-asr-test-{}-{honor_range}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let events = Channel::new(|_| Ok(()));
        // Der lokale Testserver spricht nur http
        fetch_with(&agent(false), f, &dir, &AtomicBool::new(false), &events).unwrap();
        assert_eq!(std::fs::read(dir.join(f.file)).unwrap(), data);
        assert!(!dir.join("test-modell.bin.part").exists());
        let requests = server.join().unwrap();
        assert!(!requests[0].to_ascii_lowercase().contains("range:"));
        assert!(requests[1].to_ascii_lowercase().contains(&format!("range: bytes={}-", data.len() / 2)));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn abgerissener_download_geht_an_derselben_stelle_weiter() {
        resume_case(true);
    }

    #[test]
    fn ohne_teilstuecke_liest_er_sauber_von_vorn() {
        resume_case(false);
    }

    #[test]
    fn nachladen_nur_ueber_https() {
        use std::net::TcpListener;
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        listener.set_nonblocking(true).unwrap();
        let url: &'static str = Box::leak(format!("http://{}/modell.bin", listener.local_addr().unwrap()).into_boxed_str());
        let f: &'static ModelFile = Box::leak(Box::new(ModelFile { id: "test", file: "test-modell.bin", size: 10, sha256: "", url, vad: false }));
        let dir = test_dir("https");
        let started = Instant::now();
        let err = fetch(f, &dir, &AtomicBool::new(false), &Channel::new(|_| Ok(()))).unwrap_err();
        assert!(err.contains("HTTPS"), "{err}");
        // Abgelehnt, bevor eine Verbindung entsteht – und ohne neue Versuche
        assert!(started.elapsed() < Duration::from_secs(2), "{:?}", started.elapsed());
        assert!(listener.accept().is_err(), "Verbindung über http aufgebaut");
        assert!(!dir.join("test-modell.bin.part").exists());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn fehlermeldungen_ohne_benutzernamen() {
        let dirs = || {
            [
                ("LOCALAPPDATA", r"C:\Profile\Max Muster\AppData\Local".to_string()),
                ("APPDATA", r"C:\Profile\Max Muster\AppData\Roaming".to_string()),
                ("USERPROFILE", r"C:\Profile\Max Muster".to_string()),
            ]
        };
        let msg = r"whisper-cli beendet (exit code: 1): failed to open 'c:\profile\max muster\AppData\Local\io.github.carelesstuna.fence-in-comms-training\modelle\ggml-small.en-q5_1.bin'";
        assert_eq!(
            masked_with(msg, dirs()),
            r"whisper-cli beendet (exit code: 1): failed to open '%LOCALAPPDATA%\io.github.carelesstuna.fence-in-comms-training\modelle\ggml-small.en-q5_1.bin'"
        );
        assert_eq!(masked_with(r"C:\Profile\Max Muster\Desktop\x.wav und C:\Profile\Max Muster\AppData\Roaming\y", dirs()), r"%USERPROFILE%\Desktop\x.wav und %APPDATA%\y");
        assert_eq!(masked_with("Modell „small.en“ fehlt.", dirs()), "Modell „small.en“ fehlt.");
        // Leere oder zu kurze Werte ersetzen nichts
        assert_eq!(masked_with(r"C:\x", [("USERPROFILE", r"C:\".to_string()), ("TEMP", String::new())]), r"C:\x");
        // Nicht-ASCII im Namen
        assert_eq!(masked_with(r"C:\Profile\Jürgen\AppData\Local\a", [("LOCALAPPDATA", r"C:\Profile\Jürgen\AppData\Local".to_string())]), r"%LOCALAPPDATA%\a");
    }

    fn out(text: &str, gpu: bool) -> Output {
        Output { text: text.into(), gpu, in_process: true }
    }

    #[test]
    fn grafikkarte_gescheitert_dann_rechnet_die_cpu() {
        let c = Cancel { counter: Arc::default(), start: 0 };
        let mut tried = Vec::new();
        let t = with_fallback(true, &c, |gpu| {
            tried.push(gpu);
            if gpu {
                Err("Vulkan weg".to_string())
            } else {
                Ok(out("tower", false))
            }
        })
        .unwrap();
        assert_eq!(tried, [true, false]);
        assert!(t.fallback && !t.gpu && t.in_process);
        assert_eq!(t.text, "tower");
        // Beide gescheitert: beide Meldungen
        let e = with_fallback(true, &c, |gpu| Err::<Output, _>(if gpu { "GPU kaputt".to_string() } else { "CPU kaputt".to_string() })).unwrap_err();
        assert_eq!(e, "CPU kaputt (Grafikkarte: GPU kaputt)");
        // Grafikkarte nicht gewünscht: nur die CPU
        let mut tried = Vec::new();
        let t = with_fallback(false, &c, |gpu| {
            tried.push(gpu);
            Ok(out("x", false))
        })
        .unwrap();
        assert_eq!(tried, [false]);
        assert!(!t.fallback);
    }

    #[test]
    fn abgebrochen_folgt_kein_zweiter_versuch() {
        let c = Cancel { counter: Arc::default(), start: 0 };
        let mut tried = Vec::new();
        let e = with_fallback(true, &c, |gpu| {
            tried.push(gpu);
            c.counter.fetch_add(1, Ordering::SeqCst);
            Err(CANCELLED.to_string())
        })
        .unwrap_err();
        assert_eq!(e, CANCELLED);
        assert_eq!(tried, [true]);
    }

    #[test]
    fn pfade_ohne_praefix_anzeigen() {
        assert_eq!(shown(Path::new(r"\\?\C:\Programme\Fence In Comms Training\modelle")), r"C:\Programme\Fence In Comms Training\modelle");
        assert_eq!(shown(Path::new(r"C:\daten\modelle")), r"C:\daten\modelle");
        assert_eq!(shown(Path::new(r"\\?\UNC\server\freigabe")), r"\\?\UNC\server\freigabe");
    }

    fn test_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("fic-asr-test-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn opts(gpu: bool) -> RunOptions {
        RunOptions { prompt: "Darkstar, Viper.".into(), vad: None, gpu, gpu_timeout: TIMEOUT, cancel: Cancel { counter: Arc::default(), start: 0 } }
    }

    fn args(cmd: &Command) -> Vec<String> {
        cmd.get_args().map(|a| a.to_string_lossy().into_owned()).collect()
    }

    #[test]
    fn die_aufnahme_geht_ueber_stdin_nicht_als_datei() {
        let cmd = command(Path::new(r"C:\app\whisper\whisper-cli.exe"), Path::new(r"C:\modelle\ggml-small.en-q5_1.bin"), &opts(false), false);
        let a = args(&cmd);
        let f = a.iter().position(|x| x == "-f").expect("-f");
        assert_eq!(a[f + 1], "-");
        // ohne „-of“ schriebe whisper-cli bei „-f -“ nichts auf stdout
        assert!(a.iter().any(|x| x == "-of"));
        assert!(!a.iter().any(|x| x.ends_with(".wav")), "{a:?}");
        assert!(!a.iter().any(|x| x.starts_with("-o") && x != "-of"), "keine Ausgabedatei: {a:?}");
        assert_eq!(cmd.get_current_dir(), Some(Path::new(r"C:\app\whisper")));
    }

    #[test]
    fn bei_umlauten_im_modellpfad_nur_der_dateiname_im_modell_ordner() {
        let dir = Path::new(r"C:\Profile\Jürgen\modelle");
        let o = RunOptions { vad: Some(dir.join("ggml-silero-v6.2.0.bin")), ..opts(false) };
        let cmd = command(Path::new(r"C:\Profile\Jürgen\whisper\whisper-cli.exe"), &dir.join("ggml-small.en-q5_1.bin"), &o, false);
        let a = args(&cmd);
        let after = |flag: &str| a[a.iter().position(|x| x == flag).expect(flag) + 1].clone();
        assert_eq!(after("-m"), "ggml-small.en-q5_1.bin");
        assert_eq!(after("-vm"), "ggml-silero-v6.2.0.bin");
        assert!(a.iter().all(|x| x.is_ascii()), "{a:?}");
        assert_eq!(cmd.get_current_dir(), Some(dir));
    }

    #[test]
    fn auf_der_grafikkarte_ohne_np_damit_das_geraet_erkennbar_ist() {
        let model = Path::new("m.bin");
        let gpu = args(&command(Path::new("whisper-cli.exe"), model, &opts(true), true));
        assert!(!gpu.iter().any(|x| x == "-np" || x == "-ng"), "{gpu:?}");
        let cpu = args(&command(Path::new("whisper-cli.exe"), model, &opts(false), false));
        assert!(cpu.iter().any(|x| x == "-np") && cpu.iter().any(|x| x == "-ng"), "{cpu:?}");
    }

    #[test]
    fn whisper_cli_bekommt_nur_die_noetigen_umgebungsvariablen() {
        let os = |k: &str, v: &str| (OsString::from(k), OsString::from(v));
        let env = child_env([
            os("SYSTEMROOT", r"C:\Windows"),
            os("Path", r"C:\Windows\system32"),
            os("TEMP", r"C:\Temp"),
            os("GGML_BACKEND_PATH", r"C:\Temp\Downloads\boese.dll"),
            os("GGML_VK_VISIBLE_DEVICES", "7"),
            os("VK_INSTANCE_LAYERS", "VK_LAYER_boese"),
            os("VK_ADD_LAYER_PATH", r"C:\Temp\layer"),
            os("VK_ICD_FILENAMES", r"C:\Temp\icd.json"),
            os("RT_ASR_DIR", r"C:\Daten\.asr"),
            os("HF_TOKEN", "hf_geheim"),
        ]);
        let keys: Vec<String> = env.iter().map(|(k, _)| k.to_string_lossy().into_owned()).collect();
        assert_eq!(keys, ["SYSTEMROOT", "Path", "TEMP"]);
    }

    #[test]
    fn vulkan_geraet_wird_aus_der_ausgabe_erkannt() {
        // Ausschnitte echter Ausgaben von whisper-cli 1.9.5 (Vulkan-Build)
        let with_device = "ggml_vulkan: Found 1 Vulkan devices:\nwhisper_model_load:      Vulkan0 total size =   189.49 MB\nwhisper_backend_init_gpu: device 0: Vulkan0 (type: 1)\nwhisper_backend_init_gpu: found GPU device 0: Vulkan0 (type: 1, cnt: 0)\nwhisper_backend_init_gpu: using Vulkan0 backend\n";
        let no_device = "ggml_vulkan: Invalid device index 7 in GGML_VK_VISIBLE_DEVICES.\nwhisper_init_with_params_no_state: use gpu    = 1\nwhisper_model_load:          CPU total size =   189.49 MB\nwhisper_backend_init_gpu: device 0: CPU (type: 0)\nwhisper_backend_init_gpu: no GPU found\n";
        let failed = "whisper_backend_init_gpu: using Vulkan0 backend\nwhisper_backend_init_gpu: failed to initialize Vulkan0 backend\n";
        assert!(gpu_in_use(with_device));
        assert!(!gpu_in_use(no_device));
        assert!(!gpu_in_use(failed));
        assert!(!gpu_in_use(""));
    }

    #[test]
    fn zeitlimit_nach_dem_aufwaermen_an_die_aufnahme_gekoppelt() {
        // Erster Lauf eines Modells: Shader übersetzen, volles Zeitlimit
        assert_eq!(gpu_timeout(false, 44 + 32_000 * 5), TIMEOUT);
        // Danach 15 s plus doppelte Aufnahmedauer: 5 s Aufnahme → 25 s
        assert_eq!(gpu_timeout(true, 44 + 32_000 * 5), Duration::from_secs(25));
        assert_eq!(gpu_timeout(true, 44), Duration::from_secs(15));
        // nie mehr als das volle Zeitlimit
        assert_eq!(gpu_timeout(true, MAX_WAV_BYTES), TIMEOUT);
    }

    #[test]
    fn liegen_gebliebene_aufnahmen_werden_geloescht() {
        let dir = test_dir("temp");
        for f in ["fence-in-comms-training-1234-0.wav", "fence-in-comms-training-1234-17.wav"] {
            std::fs::write(dir.join(f), b"RIFF").unwrap();
        }
        for f in ["fremde-aufnahme.wav", "fence-in-comms-training-notiz.txt"] {
            std::fs::write(dir.join(f), b"x").unwrap();
        }
        std::fs::create_dir(dir.join("fence-in-comms-training-ordner.wav")).unwrap();
        assert_eq!(remove_stale_recordings(&dir), 2);
        let mut left: Vec<String> = std::fs::read_dir(&dir).unwrap().flatten().map(|e| e.file_name().to_string_lossy().into_owned()).collect();
        left.sort();
        assert_eq!(left, ["fence-in-comms-training-notiz.txt", "fence-in-comms-training-ordner.wav", "fremde-aufnahme.wav"]);
        let _ = std::fs::remove_dir_all(&dir);
    }

    fn model_file(content: &[u8]) -> &'static ModelFile {
        let leak = |s: String| -> &'static str { Box::leak(s.into_boxed_str()) };
        Box::leak(Box::new(ModelFile { id: "test", file: "test-modell.bin", size: content.len() as u64, sha256: leak(to_hex(&Sha256::digest(content))), url: "", vad: false }))
    }

    #[test]
    fn modelle_gelten_nur_mit_passender_pruefsumme() {
        let dir = test_dir("checks");
        let good = b"echtes Modell .....".to_vec();
        let m = model_file(&good);
        let path = dir.join(m.file);
        std::fs::write(&path, &good).unwrap();
        let checks = Checks::load(dir.join(CHECKS_FILE));
        assert!(checks.verified(&path, m));
        // gemerkt, mit Größe und Änderungszeit
        let saved: HashMap<String, Check> = serde_json::from_slice(&std::fs::read(dir.join(CHECKS_FILE)).unwrap()).unwrap();
        assert_eq!(saved[&path.display().to_string()].sha256, m.sha256);

        // Gleich groß, anderer Inhalt (z. B. umbenannt und aufgefüllt): nicht mehr gültig
        let mut bad = good.clone();
        bad[0] ^= 0xff;
        std::fs::write(&path, &bad).unwrap();
        let later = std::time::SystemTime::now() + Duration::from_secs(5);
        std::fs::File::options().write(true).open(&path).unwrap().set_modified(later).unwrap();
        assert!(!checks.verified(&path, m));
        // auch nach einem Neustart (aus der Datei gelesen)
        assert!(!Checks::load(dir.join(CHECKS_FILE)).verified(&path, m));
        // falsche Größe: gar nicht erst gerechnet
        std::fs::write(&path, b"zu kurz").unwrap();
        assert!(!checks.verified(&path, m));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn gemerkte_pruefung_spart_das_rechnen() {
        let dir = test_dir("record");
        let content = b"frisch geladen".to_vec();
        let m = model_file(&content);
        let path = dir.join(m.file);
        std::fs::write(&path, &content).unwrap();
        let checks = Checks::load(dir.join(CHECKS_FILE));
        // Nach dem Download gemerkt: Ein absichtlich falsch eingetragener Wert zeigt, dass nicht neu gerechnet wird
        checks.record(&path, "0000");
        assert!(!checks.verified(&path, m));
        checks.record(&path, m.sha256);
        assert!(checks.verified(&path, m));
        let _ = std::fs::remove_dir_all(&dir);
    }

    /// Mit dem echten whisper-cli aus `.asr` (nur beim Entwickeln vorhanden, sonst übersprungen): Aufnahme über
    /// stdin, keine Datei in `%TEMP%`, Abbrechen beendet den Prozess.
    #[test]
    fn echte_erkennung_ueber_stdin() {
        let Some(asr) = dev_asr_dir() else { return };
        let bin = dev_bins(&asr).into_iter().find(|b| b.is_file());
        let model = asr.join("ggml").join("ggml-base.en-q5_1.bin");
        let wav = asr.join("klangproben").join("00-tower-trocken-cpu.wav");
        let (Some(bin), true, true) = (bin, model.is_file(), wav.is_file()) else {
            eprintln!("whisper-cli, base.en oder Klangprobe fehlt – übersprungen");
            return;
        };
        let wav = std::fs::read(wav).unwrap();
        let before = std::fs::read_dir(std::env::temp_dir()).unwrap().count();
        let t = run(&bin, &model, &wav, &opts(false)).unwrap();
        assert!(t.text.to_lowercase().contains("tower"), "{}", t.text);
        assert!(!t.gpu && !t.fallback);
        let leftovers = std::fs::read_dir(std::env::temp_dir())
            .unwrap()
            .flatten()
            .filter(|e| e.file_name().to_string_lossy().starts_with(OLD_RECORDING_PREFIX) && e.file_name().to_string_lossy().ends_with(".wav"))
            .count();
        assert_eq!(leftovers, 0, "Aufnahme in %TEMP% (vorher {before} Einträge)");
        // Abbrechen während der Erkennung: whisper-cli wird beendet, kein zweiter Versuch auf der CPU
        let o = opts(true);
        let counter = o.cancel.counter.clone();
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(150));
            counter.fetch_add(1, Ordering::SeqCst);
        });
        let started = Instant::now();
        assert_eq!(run(&bin, &model, &wav, &o).err().as_deref(), Some(CANCELLED));
        assert!(started.elapsed() < Duration::from_secs(1), "{:?}", started.elapsed());
        // vorher abgebrochen: startet gar nicht erst
        assert_eq!(run(&bin, &model, &wav, &o).err().as_deref(), Some(CANCELLED));
    }

    /// Eine Klangprobe aus `.asr` so, wie die App Aufnahmen schickt: WAV, 16 kHz mono, 16 Bit (die Proben haben
    /// 24 kHz; linear umgerechnet, beide Wege bekommen dieselben Daten).
    fn app_wav(path: &Path) -> Option<Vec<u8>> {
        let w = std::fs::read(path).ok()?;
        let rate = f64::from(u32::from_le_bytes(w.get(24..28)?.try_into().ok()?));
        let at = w.windows(4).position(|c| c == b"data")? + 8;
        let src: Vec<f64> = w[at..].as_chunks::<2>().0.iter().map(|s| f64::from(i16::from_le_bytes(*s)) / 32768.0).collect();
        let n = (src.len() as f64 * 16_000.0 / rate) as usize;
        let pcm: Vec<u8> = (0..n)
            .flat_map(|i| {
                let x = i as f64 * rate / 16_000.0;
                let (j, f) = (x as usize, x.fract());
                let a = src[j];
                let b = src.get(j + 1).copied().unwrap_or(a);
                (((a * (1.0 - f) + b * f) * 32767.0).round() as i16).to_le_bytes()
            })
            .collect();
        let mut out = wav(44);
        out[12..16].copy_from_slice(b"fmt ");
        out[16..20].copy_from_slice(&16u32.to_le_bytes());
        out[20..22].copy_from_slice(&1u16.to_le_bytes());
        out[22..24].copy_from_slice(&1u16.to_le_bytes());
        out[24..28].copy_from_slice(&16_000u32.to_le_bytes());
        out[28..32].copy_from_slice(&32_000u32.to_le_bytes());
        out[32..34].copy_from_slice(&2u16.to_le_bytes());
        out[34..36].copy_from_slice(&16u16.to_le_bytes());
        out[36..40].copy_from_slice(b"data");
        out[40..44].copy_from_slice(&(pcm.len() as u32).to_le_bytes());
        out[4..8].copy_from_slice(&(36 + pcm.len() as u32).to_le_bytes());
        out.extend_from_slice(&pcm);
        Some(out)
    }

    /// whisper-cli mit DLL daneben, Modell und Aufnahme aus `.asr` – nur beim Entwickeln vorhanden.
    fn dev_setup(model: &str, sample: &str) -> Option<(PathBuf, PathBuf, Vec<u8>)> {
        let asr = dev_asr_dir()?;
        let bin = dev_bins(&asr).into_iter().find(|b| b.is_file() && b.with_file_name("whisper.dll").is_file());
        let model = asr.join("ggml").join(model);
        let wav = app_wav(&asr.join("klangproben").join(sample));
        match (bin, model.is_file(), wav) {
            (Some(bin), true, Some(wav)) => Some((bin, model, wav)),
            _ => {
                eprintln!("whisper.dll, Modell oder Klangprobe fehlt – übersprungen");
                None
            }
        }
    }

    fn cancel_never() -> Cancel {
        Cancel { counter: Arc::default(), start: 0 }
    }

    fn job(model: &Path, prompt: &str, wav: &[u8]) -> Arc<whisper_dll::Job> {
        let pcm = whisper_dll::pcm_from_wav(wav).expect("WAV wie aus der App");
        Arc::new(whisper_dll::Job { model: model.to_path_buf(), vad: None, prompt: prompt.into(), pcm: pcm.into(), threads: threads() })
    }

    /// Mit whisper.dll aus `.asr` (nur beim Entwickeln vorhanden, sonst übersprungen): gleiches Ergebnis wie
    /// whisper-cli, das Modell bleibt geladen, Abbrechen und Zeitlimit greifen, danach rechnet es weiter.
    /// Ein einziger Test, weil die DLL einmal je Prozess lädt und die Log-Ausgabe prozessweit ist.
    #[test]
    fn echte_erkennung_im_app_prozess() {
        let Some((bin, base, wav)) = dev_setup("ggml-base.en-q5_1.bin", "00-tower-trocken-cpu.wav") else { return };
        let dir = test_dir("dll");
        let guard = Arc::new(whisper_dll::CrashGuard::new(dir.join(CRASH_FILE)));
        let engine = whisper_dll::Engine::load(bin.parent().unwrap(), guard.clone()).expect("whisper.dll lädt");
        assert!(!dir.join(CRASH_FILE).exists(), "Markierung nach dem Laden weg");
        let prompt = "Kutaisi Tower, Viper 11, runway 25.";
        let j = job(&base, prompt, &wav);

        // CPU: erster Lauf lädt das Modell, der zweite nicht
        let started = Instant::now();
        let first = engine.run(&j, false, &cancel_never(), TIMEOUT).unwrap();
        let with_load = started.elapsed();
        assert!(first.text.to_lowercase().contains("tower"), "{}", first.text);
        assert!(first.in_process && !first.gpu);
        let started = Instant::now();
        let second = engine.run(&j, false, &cancel_never(), TIMEOUT).unwrap();
        let loaded = started.elapsed();
        assert_eq!(second.text, first.text);
        eprintln!("im App-Prozess, CPU, base.en: {with_load:?} mit Laden, {loaded:?} geladen");
        assert!(!dir.join(CRASH_FILE).exists(), "Markierung nach dem Lauf weg");

        // Dieselben Parameter wie whisper-cli: derselbe Text
        let opts = |gpu| RunOptions { prompt: prompt.into(), vad: None, gpu, gpu_timeout: TIMEOUT, cancel: cancel_never() };
        let cli = run(&bin, &base, &wav, &opts(false)).unwrap();
        assert!(!cli.in_process);
        assert_eq!(cli.text, first.text);

        // Grafikkarte (falls die Vulkan-Version da ist): ehrlich gemeldet, gleich wie bei whisper-cli
        if bin.with_file_name(GPU_DLL).is_file() {
            let gpu = engine.run(&j, true, &cancel_never(), TIMEOUT).unwrap();
            let cli_gpu = run(&bin, &base, &wav, &opts(true)).unwrap();
            eprintln!("Grafikkarte: im App-Prozess {} („{}“), whisper-cli {}", gpu.gpu, gpu.text, cli_gpu.gpu);
            assert!(gpu.text.to_lowercase().contains("tower"), "{}", gpu.text);
            assert_eq!(gpu.gpu, cli_gpu.gpu);
            // Zurück zur CPU: neuer Kontext, wieder das CPU-Ergebnis
            assert_eq!(engine.run(&j, false, &cancel_never(), TIMEOUT).unwrap().text, first.text);
        }

        // Zeitlimit mitten in whisper_full: whisper.cpp hört nach dem laufenden Rechenschritt auf
        let atis = app_wav(&dev_asr_dir().unwrap().join("klangproben").join("07-atis-am-cpu.wav")).unwrap();
        let long = job(&base, "", &atis);
        let started = Instant::now();
        assert_eq!(engine.run(&long, false, &cancel_never(), Duration::from_millis(150)).err(), Some(whisper_dll::Failure::Failed(TOO_LONG.into())));
        assert!(started.elapsed() < Duration::from_secs(5), "{:?}", started.elapsed());

        // Abbrechen: meldet sofort zurück, whisper.cpp hört von selbst auf
        let c = cancel_never();
        let counter = c.counter.clone();
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(100));
            counter.fetch_add(1, Ordering::SeqCst);
        });
        let started = Instant::now();
        assert_eq!(engine.run(&long, false, &c, TIMEOUT).err(), Some(whisper_dll::Failure::Cancelled));
        assert!(started.elapsed() < Duration::from_millis(500), "{:?}", started.elapsed());
        // vorher abgebrochen: rechnet gar nicht erst
        assert_eq!(engine.run(&j, false, &c, TIMEOUT).err(), Some(whisper_dll::Failure::Cancelled));

        // Danach geht es normal weiter (wartet auf den abgebrochenen Lauf)
        assert_eq!(engine.run(&j, false, &cancel_never(), TIMEOUT).unwrap().text, first.text);

        // Benutzerordner mit Umlaut: Beide Wege lesen das Modell und das VAD-Modell von dort
        let umlaut = dir.join("Jürgen Müller");
        std::fs::create_dir_all(&umlaut).unwrap();
        let copy = |from: &Path| {
            let to = umlaut.join(from.file_name().unwrap());
            std::fs::copy(from, &to).unwrap();
            to
        };
        let model = copy(&base);
        let vad = Some(base.with_file_name(VAD.file)).filter(|p| p.is_file()).map(|p| copy(&p));
        let there = Arc::new(whisper_dll::Job { model: model.clone(), vad: vad.clone(), prompt: prompt.into(), pcm: j.pcm.clone(), threads: threads() });
        let dll = engine.run(&there, false, &cancel_never(), TIMEOUT).unwrap();
        assert!(dll.text.to_lowercase().contains("tower"), "{}", dll.text);
        let cli = run(&bin, &model, &wav, &RunOptions { vad, ..opts(false) }).unwrap();
        assert!(cli.text.to_lowercase().contains("tower"), "{}", cli.text);

        // Modellwechsel lädt neu
        let small = dev_asr_dir().unwrap().join("ggml").join("ggml-small.en-q5_1.bin");
        if small.is_file() {
            let s = engine.run(&job(&small, prompt, &wav), false, &cancel_never(), TIMEOUT).unwrap();
            assert!(s.text.to_lowercase().contains("tower"), "{}", s.text);
        }
        engine.shutdown();
        let _ = std::fs::remove_dir_all(&dir);
    }

    /// Zeit pro Erkennung: whisper-cli (ein Prozess je Funkspruch) gegen whisper.cpp im App-Prozess, je fünf Läufe
    /// nach einem Aufwärmlauf, mit derselben Aufnahme und demselben Prompt. Nur von Hand:
    /// `cargo test --release messung -- --ignored --nocapture`
    #[test]
    #[ignore]
    fn messung_zeit_pro_erkennung() {
        let prompt = "Darkstar, Viper 11, checking in as fragged, mission number 2161, flight of two F-16s, angels two zero, \
                      bullseye 045 for 25, picture clean, Kutaisi Tower, Batumi Approach, runway 25, wilco, unable, say again.";
        let Some((bin, _, wav)) = dev_setup("ggml-base.en-q5_1.bin", "02-awacs-am-cpu.wav") else { return };
        let dir = test_dir("messung");
        let engine = whisper_dll::Engine::load(bin.parent().unwrap(), Arc::new(whisper_dll::CrashGuard::new(dir.join(CRASH_FILE)))).unwrap();
        let ms = |d: Duration| d.as_secs_f64() * 1000.0;
        let stats = |mut v: Vec<f64>| {
            v.sort_by(f64::total_cmp);
            format!("Median {:>6.0} ms (min {:>5.0}, max {:>5.0})", v[v.len() / 2], v[0], v[v.len() - 1])
        };
        for model in ["ggml-small.en-q5_1.bin", "ggml-base.en-q5_1.bin"] {
            let model = dev_asr_dir().unwrap().join("ggml").join(model);
            if !model.is_file() {
                continue;
            }
            let j = job(&model, prompt, &wav);
            for gpu in [true, false] {
                let opts = RunOptions { prompt: prompt.into(), vad: None, gpu, gpu_timeout: TIMEOUT, cancel: cancel_never() };
                let timed = |f: &dyn Fn() -> String| {
                    let started = Instant::now();
                    let text = f();
                    (ms(started.elapsed()), text)
                };
                let cli_run = || run(&bin, &model, &wav, &opts).unwrap().text;
                let dll_run = || engine.run(&j, gpu, &cancel_never(), TIMEOUT).unwrap().text;
                let (cli_first, cli_text) = timed(&cli_run);
                let cli: Vec<f64> = (0..5).map(|_| timed(&cli_run).0).collect();
                let (dll_first, dll_text) = timed(&dll_run);
                let dll: Vec<f64> = (0..5).map(|_| timed(&dll_run).0).collect();
                let name = model.file_name().unwrap().to_string_lossy();
                let device = if gpu { "GPU" } else { "CPU" };
                eprintln!("{name} {device} whisper-cli:   erster {cli_first:>6.0} ms, danach {}", stats(cli));
                eprintln!("{name} {device} im Prozess:    erster {dll_first:>6.0} ms, danach {}", stats(dll));
                eprintln!("    gleicher Text: {} – „{dll_text}“", cli_text == dll_text);
            }
        }
        engine.shutdown();
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn kaputte_anfragen_werden_abgelehnt() {
        assert!(split_body(&[1, 0]).is_err());
        assert!(split_body(&body(r#"{"model":"small.en"}"#, b"keine wav-datei, sondern text ...............")).is_err());
        assert!(split_body(&body("{kein json", &wav(100))).is_err());
        assert!(split_body(&body(r#"{"model":"small.en"}"#, &wav(MAX_WAV_BYTES + 1))).is_err());
        let long = format!(r#"{{"model":"small.en","prompt":"{}"}}"#, "x".repeat(MAX_PROMPT_CHARS + 1));
        assert!(split_body(&body(&long, &wav(100))).is_err());
        // Länge zeigt über das Ende hinaus
        let mut b = body(r#"{"model":"small.en"}"#, &wav(100));
        b[0..4].copy_from_slice(&u32::MAX.to_le_bytes());
        assert!(split_body(&b).is_err());
    }
}
