//! whisper.cpp im App-Prozess: `whisper.dll` – dieselbe Datei, die neben `whisper-cli.exe` liegt und die dieses nutzt –
//! wird einmal geladen, das Modell bleibt zwischen den Funksprüchen geladen. Kein Server, kein Port.
//!
//! - Die Bindungen unten bilden `whisper.h` von whisper.cpp in genau der Version [`WHISPER_VERSION`] nach. Meldet die
//!   DLL eine andere Version oder passen ihre Standardwerte nicht zum erwarteten Aufbau, bleibt es bei `whisper-cli`.
//! - Rechenwerke (`ggml-cpu-*.dll`, `ggml-vulkan.dll`) lädt ggml nur aus dem Ordner der DLL, nicht aus dem Programmordner
//!   oder dem aktuellen Ordner. Vorher fliegen `GGML_*` und `VK_*` aus der Umgebung des Prozesses: ggml lädt aus
//!   `GGML_BACKEND_PATH` eine beliebige DLL als Rechenwerk, der Vulkan-Loader aus `VK_*` weitere Layer und Treiber.
//! - Ein Kontext, Zugriff über einen Mutex. Jeder Lauf rechnet in einem eigenen Thread, der Aufrufer wartet mit
//!   Abbrechen und Zeitlimit darauf. whisper.cpp fragt den Abbruch zwischen den Rechenschritten ab.
//! - Stürzt whisper.cpp ab, reißt es die App mit. Eine Markierung ([`CrashGuard`]) hält fest, dass ein Lauf begonnen
//!   hat; findet die App sie beim nächsten Start (gleiche App-Version), rechnet wieder `whisper-cli`.

use super::{gpu_in_use, Cancel, Output, CANCELLED, TOO_LONG};
use std::ffi::{c_char, c_int, c_void, CStr, CString, OsStr};
use std::path::{Path, PathBuf};
use std::ptr::NonNull;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, RecvTimeoutError};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};

/// Für diese Version von whisper.cpp sind die Bindungen geschrieben (`whisper.h`, Stand des Tags). Dieselbe Version
/// baut die CI (`WHISPER_VERSION` in `.github/workflows/release.yml`, ein Test hält beide gleich). Wer sie anhebt,
/// gleicht vorher `ContextParams` und `FullParams` mit dem neuen `whisper.h` ab.
pub(crate) const WHISPER_VERSION: &str = "1.9.5";

/// So lange darf whisper.cpp nach dem Zeitlimit noch brauchen, bis es den Abbruch bemerkt (er greift erst nach dem
/// laufenden Rechenschritt; der Encoder von large-v3-turbo braucht auf der CPU einige Sekunden).
const GRACE: Duration = Duration::from_secs(15);
/// So oft schaut der Aufrufer nach Ergebnis, Abbrechen und Zeitlimit.
const POLL: Duration = Duration::from_millis(10);

// ---------------------------------------------------------------------------
// Bindungen an whisper.h (Version WHISPER_VERSION, Windows x64: bool 1 Byte, enum und int 4 Byte)
// ---------------------------------------------------------------------------

/// `enum whisper_sampling_strategy`: WHISPER_SAMPLING_BEAM_SEARCH.
const BEAM_SEARCH: c_int = 1;
/// `enum ggml_backend_dev_type`: GGML_BACKEND_DEVICE_TYPE_CPU.
const DEVICE_CPU: c_int = 0;

/// `struct whisper_aheads`
#[repr(C)]
#[derive(Clone, Copy)]
struct Aheads {
    n_heads: usize,
    heads: *const c_void,
}

/// `struct whisper_context_params`
#[repr(C)]
#[derive(Clone, Copy)]
struct ContextParams {
    use_gpu: bool,
    flash_attn: bool,
    gpu_device: c_int,
    dtw_token_timestamps: bool,
    dtw_aheads_preset: c_int,
    dtw_n_top: c_int,
    dtw_aheads: Aheads,
    dtw_mem_size: usize,
}

#[repr(C)]
#[derive(Clone, Copy)]
struct Greedy {
    best_of: c_int,
}

#[repr(C)]
#[derive(Clone, Copy)]
struct BeamSearch {
    beam_size: c_int,
    patience: f32,
}

/// `struct whisper_vad_params`
#[repr(C)]
#[derive(Clone, Copy)]
struct VadParams {
    threshold: f32,
    min_speech_duration_ms: c_int,
    min_silence_duration_ms: c_int,
    max_speech_duration_s: f32,
    speech_pad_ms: c_int,
    samples_overlap: f32,
}

/// `ggml_abort_callback`: `true` bricht ab.
type AbortCallback = extern "C" fn(*mut c_void) -> bool;
/// `ggml_log_callback`
type LogCallback = extern "C" fn(c_int, *const c_char, *mut c_void);

/// `struct whisper_full_params`, Feld für Feld. Rückrufe, die die App nicht nutzt, stehen als Zeiger da.
#[repr(C)]
#[derive(Clone, Copy)]
struct FullParams {
    strategy: c_int,
    n_threads: c_int,
    n_max_text_ctx: c_int,
    offset_ms: c_int,
    duration_ms: c_int,
    translate: bool,
    no_context: bool,
    no_timestamps: bool,
    single_segment: bool,
    print_special: bool,
    print_progress: bool,
    print_realtime: bool,
    print_timestamps: bool,
    token_timestamps: bool,
    thold_pt: f32,
    thold_ptsum: f32,
    max_len: c_int,
    split_on_word: bool,
    max_tokens: c_int,
    debug_mode: bool,
    audio_ctx: c_int,
    tdrz_enable: bool,
    suppress_regex: *const c_char,
    initial_prompt: *const c_char,
    carry_initial_prompt: bool,
    prompt_tokens: *const c_int,
    prompt_n_tokens: c_int,
    language: *const c_char,
    detect_language: bool,
    suppress_blank: bool,
    suppress_nst: bool,
    temperature: f32,
    max_initial_ts: f32,
    length_penalty: f32,
    temperature_inc: f32,
    entropy_thold: f32,
    logprob_thold: f32,
    no_speech_thold: f32,
    greedy: Greedy,
    beam_search: BeamSearch,
    new_segment_callback: *const c_void,
    new_segment_callback_user_data: *mut c_void,
    progress_callback: *const c_void,
    progress_callback_user_data: *mut c_void,
    encoder_begin_callback: *const c_void,
    encoder_begin_callback_user_data: *mut c_void,
    abort_callback: Option<AbortCallback>,
    abort_callback_user_data: *mut c_void,
    logits_filter_callback: *const c_void,
    logits_filter_callback_user_data: *mut c_void,
    grammar_rules: *const c_void,
    n_grammar_rules: usize,
    i_start_rule: usize,
    grammar_penalty: f32,
    vad: bool,
    vad_model_path: *const c_char,
    vad_params: VadParams,
}

// Größen wie in whisper.h unter Windows x64 (von Hand nachgerechnet): Schützt vor versehentlich verschobenen Feldern.
#[cfg(target_pointer_width = "64")]
const _: () = assert!(std::mem::size_of::<ContextParams>() == 48 && std::mem::size_of::<FullParams>() == 304);

type Ctx = *mut c_void;

/// Die Funktionen aus whisper.dll und ggml.dll. `C-unwind`: Wirft der C++-Code doch einmal eine Ausnahme, endet der
/// Prozess geordnet statt mit undefiniertem Verhalten (die Markierung bleibt dann stehen).
pub(crate) struct Api {
    version: unsafe extern "C-unwind" fn() -> *const c_char,
    log_set: unsafe extern "C-unwind" fn(Option<LogCallback>, *mut c_void),
    context_default_params_by_ref: unsafe extern "C-unwind" fn() -> *mut ContextParams,
    free_context_params: unsafe extern "C-unwind" fn(*mut ContextParams),
    full_default_params_by_ref: unsafe extern "C-unwind" fn(c_int) -> *mut FullParams,
    free_params: unsafe extern "C-unwind" fn(*mut FullParams),
    init_from_file: unsafe extern "C-unwind" fn(*const c_char, ContextParams) -> Ctx,
    free: unsafe extern "C-unwind" fn(Ctx),
    full: unsafe extern "C-unwind" fn(Ctx, FullParams, *const f32, c_int) -> c_int,
    n_segments: unsafe extern "C-unwind" fn(Ctx) -> c_int,
    segment_text: unsafe extern "C-unwind" fn(Ctx, c_int) -> *const c_char,
    load_backends: unsafe extern "C-unwind" fn(*const c_char),
    device_by_type: unsafe extern "C-unwind" fn(c_int) -> *mut c_void,
    // Die DLLs bleiben bis zum Ende des Prozesses geladen (ggml hält Rechenwerke und Vulkan-Gerät).
    _whisper: libloading::Library,
    _ggml: libloading::Library,
}

/// Einmal je Prozess geladen (eine DLL gibt es nur einmal im Prozess); spätere Aufrufe bekommen das erste Ergebnis.
static LIBRARY: OnceLock<Result<Api, String>> = OnceLock::new();

/// whisper.dll aus `dir` – beim ersten Aufruf geladen und geprüft.
pub(crate) fn library(dir: &Path) -> Result<&'static Api, String> {
    // SAFETY: `load` prüft Version und Aufbau der Parameter, bevor irgendetwas davon benutzt wird
    LIBRARY.get_or_init(|| unsafe { load(dir) }).as_ref().map_err(Clone::clone)
}

/// Eine DLL laden: Ihre Abhängigkeiten (ggml.dll, ggml-base.dll) kommen nur aus ihrem eigenen Ordner und System32,
/// nie aus dem aktuellen Ordner oder dem PATH.
unsafe fn open(path: &Path) -> Result<libloading::Library, String> {
    #[cfg(windows)]
    let lib = {
        use libloading::os::windows::{Library, LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR, LOAD_LIBRARY_SEARCH_SYSTEM32};
        Library::load_with_flags(path, LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR | LOAD_LIBRARY_SEARCH_SYSTEM32).map(Into::into)
    };
    #[cfg(not(windows))]
    let lib = libloading::Library::new(path);
    lib.map_err(|e| format!("{} lädt nicht: {e}", file_name(path)))
}

fn file_name(path: &Path) -> String {
    path.file_name().unwrap_or(path.as_os_str()).to_string_lossy().into_owned()
}

/// Umgebungsvariablen, mit denen sich fremde DLLs in den Prozess holen ließen: `GGML_BACKEND_PATH` (ggml lädt daraus
/// ein Rechenwerk) und die übrigen `GGML_*` (Geräteauswahl), dazu `VK_*` des Vulkan-Loaders (Layer, Treiber).
fn risky_env(key: &OsStr) -> bool {
    key.to_str().is_some_and(|k| {
        let k = k.to_ascii_uppercase();
        k.starts_with("GGML_") || k.starts_with("VK_")
    })
}

/// SAFETY: Lädt fremden Code; nur über `library` aufrufen (einmal je Prozess).
unsafe fn load(dir: &Path) -> Result<Api, String> {
    let whisper_dll = dir.join("whisper.dll");
    if !whisper_dll.is_file() {
        return Err("whisper.dll fehlt.".into());
    }
    let dir_utf8 = CString::new(dir.to_str().ok_or("Ordner mit Sonderzeichen")?).map_err(|e| e.to_string())?;
    // Vor dem Laden: Die C-Laufzeit der DLLs liest die Umgebung erst bei Bedarf, ggml und der Vulkan-Loader beim Laden
    for (key, _) in std::env::vars_os().filter(|(k, _)| risky_env(k)) {
        std::env::remove_var(key);
    }
    let whisper = open(&whisper_dll)?;
    let ggml = open(&dir.join("ggml.dll"))?;
    macro_rules! sym {
        ($lib:expr, $name:literal) => {
            *$lib.get(concat!($name, "\0").as_bytes()).map_err(|e| format!("{} fehlt in der DLL: {e}", $name))?
        };
    }
    let api = Api {
        version: sym!(whisper, "whisper_version"),
        log_set: sym!(whisper, "whisper_log_set"),
        context_default_params_by_ref: sym!(whisper, "whisper_context_default_params_by_ref"),
        free_context_params: sym!(whisper, "whisper_free_context_params"),
        full_default_params_by_ref: sym!(whisper, "whisper_full_default_params_by_ref"),
        free_params: sym!(whisper, "whisper_free_params"),
        init_from_file: sym!(whisper, "whisper_init_from_file_with_params"),
        free: sym!(whisper, "whisper_free"),
        full: sym!(whisper, "whisper_full"),
        n_segments: sym!(whisper, "whisper_full_n_segments"),
        segment_text: sym!(whisper, "whisper_full_get_segment_text"),
        load_backends: sym!(ggml, "ggml_backend_load_all_from_path"),
        device_by_type: sym!(ggml, "ggml_backend_dev_by_type"),
        _whisper: whisper,
        _ggml: ggml,
    };
    let version = CStr::from_ptr((api.version)()).to_string_lossy().into_owned();
    if !version_fits(&version) {
        return Err(format!("whisper.dll hat Version {version}, die App erwartet {WHISPER_VERSION}."));
    }
    check_layout(&api.context_defaults(), &api.full_defaults())?;
    // Ab jetzt gehen alle Ausgaben von whisper.cpp und ggml an `on_log` statt nach stderr
    (api.log_set)(Some(on_log), std::ptr::null_mut());
    let ((), log) = capture(|| (api.load_backends)(dir_utf8.as_ptr()));
    if (api.device_by_type)(DEVICE_CPU).is_null() {
        return Err(format!("Kein CPU-Rechenwerk geladen. {}", last_line(&log)).trim_end().to_string());
    }
    Ok(api)
}

/// Passt die Version der DLL zu den Bindungen? Ohne `-DWHISPER_BUILD_IS_DEV=OFF` hängt whisper.cpp „-dev“ an (auch
/// der Build der CI vom Tag); am Aufbau ändert das nichts.
fn version_fits(version: &str) -> bool {
    version.strip_suffix("-dev").unwrap_or(version) == WHISPER_VERSION
}

impl Api {
    fn context_defaults(&self) -> ContextParams {
        // SAFETY: whisper.cpp legt die Standardwerte auf dem Heap an, gelesen wird nur bis zur geprüften Größe
        unsafe {
            let p = (self.context_default_params_by_ref)();
            let params = *p;
            (self.free_context_params)(p);
            params
        }
    }

    /// Standardwerte für die Strahlsuche (wie whisper-cli: 5 Strahlen).
    fn full_defaults(&self) -> FullParams {
        // SAFETY: wie oben
        unsafe {
            let p = (self.full_default_params_by_ref)(BEAM_SEARCH);
            let params = *p;
            (self.free_params)(p);
            params
        }
    }
}

/// Stimmen die Standardwerte an ihren Stellen? Ein verschobenes Feld fällt hier auf, bevor whisper.cpp damit rechnet.
fn check_layout(c: &ContextParams, f: &FullParams) -> Result<(), String> {
    let context_ok = c.use_gpu && c.flash_attn && c.gpu_device == 0 && !c.dtw_token_timestamps && c.dtw_aheads_preset == 0 && c.dtw_n_top == -1 && c.dtw_aheads.n_heads == 0 && c.dtw_aheads.heads.is_null() && c.dtw_mem_size == 128 * 1024 * 1024;
    let v = &f.vad_params;
    let full_ok = f.strategy == BEAM_SEARCH
        && f.n_max_text_ctx == 16384
        && (f.offset_ms, f.duration_ms) == (0, 0)
        && (f.translate, f.no_context, f.no_timestamps, f.print_progress, f.print_timestamps) == (false, true, false, true, true)
        && (f.thold_pt, f.thold_ptsum) == (0.01, 0.01)
        && (f.max_len, f.max_tokens, f.audio_ctx) == (0, 0, 0)
        && f.suppress_regex.is_null()
        && f.initial_prompt.is_null()
        && f.prompt_tokens.is_null()
        && f.prompt_n_tokens == 0
        && !f.language.is_null()
        // SAFETY: eben geprüft, zeigt auf ein Zeichenkettenliteral in der DLL
        && unsafe { CStr::from_ptr(f.language) }.to_bytes() == b"en"
        && (f.detect_language, f.suppress_blank, f.suppress_nst) == (false, true, false)
        && (f.temperature, f.max_initial_ts, f.length_penalty) == (0.0, 1.0, -1.0)
        && (f.temperature_inc, f.entropy_thold, f.logprob_thold, f.no_speech_thold) == (0.2, 2.4, -1.0, 0.6)
        && f.greedy.best_of == -1
        && (f.beam_search.beam_size, f.beam_search.patience) == (5, -1.0)
        && f.abort_callback.is_none()
        && f.abort_callback_user_data.is_null()
        && f.logits_filter_callback.is_null()
        && f.grammar_rules.is_null()
        && (f.n_grammar_rules, f.i_start_rule, f.grammar_penalty) == (0, 0, 100.0)
        && !f.vad
        && f.vad_model_path.is_null()
        && (v.threshold, v.min_speech_duration_ms, v.min_silence_duration_ms, v.max_speech_duration_s, v.speech_pad_ms, v.samples_overlap) == (0.5, 250, 100, f32::MAX, 30, 0.1);
    if context_ok && full_ok {
        Ok(())
    } else {
        Err("whisper.dll passt nicht zu den Bindungen der App (Aufbau der Parameter).".into())
    }
}

// ---------------------------------------------------------------------------
// Ausgaben von whisper.cpp und ggml
// ---------------------------------------------------------------------------

/// Solange `Some`, sammelt `on_log` hier mit (beim Laden eines Modells: Hat die Grafikkarte übernommen?).
static LOG: Mutex<Option<String>> = Mutex::new(None);
const MAX_LOG: usize = 256 * 1024;

extern "C" fn on_log(_level: c_int, text: *const c_char, _user: *mut c_void) {
    if text.is_null() {
        return;
    }
    // SAFETY: ggml übergibt eine nullterminierte Zeichenkette, gültig für diesen Aufruf
    let text = unsafe { CStr::from_ptr(text) }.to_string_lossy();
    if let Ok(mut log) = LOG.lock() {
        if let Some(buf) = log.as_mut().filter(|b| b.len() < MAX_LOG) {
            buf.push_str(&text);
        }
    }
}

/// `f` ausführen und mitschreiben, was whisper.cpp und ggml dabei ausgeben. Nicht verschachteln.
fn capture<T>(f: impl FnOnce() -> T) -> (T, String) {
    if let Ok(mut log) = LOG.lock() {
        *log = Some(String::new());
    }
    let result = f();
    let log = LOG.lock().ok().and_then(|mut l| l.take()).unwrap_or_default();
    (result, log)
}

fn last_line(log: &str) -> &str {
    log.lines().rev().map(str::trim).find(|l| !l.is_empty()).unwrap_or("")
}

// ---------------------------------------------------------------------------
// Ein geladenes Modell und ein Lauf
// ---------------------------------------------------------------------------

/// Ein geladenes Modell. Gibt seinen Kontext beim Wegräumen frei.
struct Loaded {
    api: &'static Api,
    ctx: NonNull<c_void>,
    model: PathBuf,
    /// So angefordert …
    gpu: bool,
    /// … und so bekommen: Hat ggml ein Vulkan-Gerät übernommen?
    gpu_in_use: bool,
}

// SAFETY: whisper.h: Die Schnittstelle ist thread-sicher, solange ein Kontext nicht von mehreren Threads gleichzeitig
// benutzt wird. Der Kontext wandert nur unter dem Mutex des Engines von Thread zu Thread.
unsafe impl Send for Loaded {}

impl Loaded {
    fn new(api: &'static Api, model: &Path, gpu: bool) -> Result<Self, String> {
        let path = model.to_str().and_then(|p| CString::new(p).ok()).ok_or("Modellpfad mit Sonderzeichen")?;
        let mut params = api.context_defaults();
        // Wie whisper-cli: Grafikkarte 0 nach Wunsch, Flash-Attention an (Standard)
        params.use_gpu = gpu;
        // SAFETY: Pfad nullterminiert (UTF-8, whisper.cpp wandelt ihn unter Windows um), Parameter geprüft (`load`)
        let (ctx, log) = capture(|| unsafe { (api.init_from_file)(path.as_ptr(), params) });
        let ctx = NonNull::new(ctx).ok_or_else(|| format!("Modell lädt nicht: {}", last_line(&log)))?;
        Ok(Self { api, ctx, model: model.to_path_buf(), gpu, gpu_in_use: gpu && gpu_in_use(&log) })
    }

    /// Taugt dieser Kontext für die Anfrage? Ohne Vulkan-Gerät rechnet auch ein „Grafikkarte“-Kontext auf der CPU.
    fn fits(&self, model: &Path, gpu: bool) -> bool {
        self.model == model && (self.gpu == gpu || (!gpu && !self.gpu_in_use))
    }
}

impl Drop for Loaded {
    fn drop(&mut self) {
        // SAFETY: einmal angelegt, einmal freigegeben; niemand sonst hält den Kontext
        unsafe { (self.api.free)(self.ctx.as_ptr()) }
    }
}

/// Abbruch-Schalter eines Laufs: Abbrechen aus der Oberfläche oder Zeitlimit. whisper.cpp fragt ihn zwischen den
/// Rechenschritten ab (auch aus mehreren Threads).
struct Stop {
    cancel: Cancel,
    deadline: Instant,
    /// whisper.cpp wurde zum Abbruch aufgefordert.
    fired: AtomicBool,
}

impl Stop {
    fn requested(&self) -> bool {
        let stop = self.cancel.requested() || Instant::now() >= self.deadline;
        if stop {
            self.fired.store(true, Ordering::SeqCst);
        }
        stop
    }

    fn failure(&self) -> Failure {
        if self.cancel.requested() {
            Failure::Cancelled
        } else {
            Failure::Failed(TOO_LONG.into())
        }
    }
}

extern "C" fn should_abort(data: *mut c_void) -> bool {
    // SAFETY: `data` ist der `Stop` des laufenden `whisper_full`; der Thread hält ihn bis nach dem Aufruf
    unsafe { &*(data as *const Stop) }.requested()
}

/// Was die App einem Lauf mitgibt (für Grafikkarte und CPU dieselben Daten).
pub(crate) struct Job {
    pub(crate) model: PathBuf,
    pub(crate) vad: Option<PathBuf>,
    pub(crate) prompt: String,
    /// 16 kHz mono, -1 bis 1.
    pub(crate) pcm: Arc<[f32]>,
    pub(crate) threads: usize,
}

#[derive(Debug, PartialEq)]
pub(crate) enum Failure {
    Cancelled,
    Failed(String),
    /// whisper.cpp kam nach dem Zeitlimit nicht zurück; für den Rest der Sitzung rechnet `whisper-cli`.
    Stuck,
}

impl Failure {
    pub(crate) fn message(&self) -> String {
        match self {
            Failure::Cancelled => CANCELLED.into(),
            Failure::Failed(e) => e.clone(),
            Failure::Stuck => "whisper.cpp antwortet nicht.".into(),
        }
    }
}

/// whisper.cpp im App-Prozess mit einem Kontext (das zuletzt benutzte Modell bleibt geladen).
pub(crate) struct Engine {
    api: &'static Api,
    slot: Arc<Mutex<Option<Loaded>>>,
    guard: Arc<CrashGuard>,
    stuck: AtomicBool,
}

impl Engine {
    /// whisper.dll aus `dir` laden (einmal je Prozess). Auch das kann abstürzen (Vulkan-Treiber): unter der Markierung.
    pub(crate) fn load(dir: &Path, guard: Arc<CrashGuard>) -> Result<Self, String> {
        let api = {
            let _armed = guard.arm();
            library(dir)?
        };
        Ok(Self { api, slot: Arc::default(), guard, stuck: AtomicBool::new(false) })
    }

    /// Ein Versuch auf der Grafikkarte oder der CPU. Lädt das Modell, wenn ein anderes (oder für das andere
    /// Rechengerät) geladen ist. Abbrechen meldet sofort zurück; whisper.cpp hört nach dem laufenden Rechenschritt auf.
    pub(crate) fn run(&self, job: &Arc<Job>, gpu: bool, cancel: &Cancel, timeout: Duration) -> Result<Output, Failure> {
        if self.stuck.load(Ordering::SeqCst) {
            return Err(Failure::Stuck);
        }
        let stop = Arc::new(Stop { cancel: cancel.clone(), deadline: Instant::now() + timeout, fired: AtomicBool::new(false) });
        let give_up = stop.deadline + GRACE;
        let (api, slot, guard, job) = (self.api, self.slot.clone(), self.guard.clone(), job.clone());
        let result = supervise(move || work(api, &slot, &guard, &job, gpu, &stop), cancel, give_up);
        if matches!(result, Err(Failure::Stuck)) {
            self.stuck.store(true, Ordering::SeqCst);
        }
        result
    }

    /// Die App endet: Kontext freigeben, wenn gerade nichts rechnet (wie whisper-cli vor seinem Ende).
    pub(crate) fn shutdown(&self) {
        if let Ok(mut slot) = self.slot.try_lock() {
            *slot = None;
        }
    }
}

/// Ein Lauf im eigenen Thread (unter dem Mutex des Kontexts).
fn work(api: &'static Api, slot: &Mutex<Option<Loaded>>, guard: &Arc<CrashGuard>, job: &Job, gpu: bool, stop: &Arc<Stop>) -> Result<Output, Failure> {
    let mut slot = slot.lock().map_err(|_| Failure::Failed("Zustand der Erkennung gestört.".into()))?;
    // Während des Wartens auf den vorigen Lauf abgebrochen?
    if stop.requested() {
        return Err(stop.failure());
    }
    let _armed = guard.arm();
    if !slot.as_ref().is_some_and(|l| l.fits(&job.model, gpu)) {
        // Erst freigeben, dann laden: Zwei Modelle zugleich bräuchten doppelt Speicher
        *slot = None;
        *slot = Some(Loaded::new(api, &job.model, gpu).map_err(Failure::Failed)?);
    }
    let loaded = slot.as_ref().ok_or_else(|| Failure::Failed("Modell nicht geladen.".into()))?;
    if stop.requested() {
        return Err(stop.failure());
    }
    let language = c"en";
    let prompt = CString::new(job.prompt.as_str()).map_err(|_| Failure::Failed("Ungültiger Prompt.".into()))?;
    let vad = match &job.vad {
        Some(p) => Some(p.to_str().and_then(|p| CString::new(p).ok()).ok_or_else(|| Failure::Failed("VAD-Pfad mit Sonderzeichen".into()))?),
        None => None,
    };
    let params = full_params(api.full_defaults(), job.threads, language, &prompt, vad.as_deref(), stop);
    let samples = c_int::try_from(job.pcm.len()).map_err(|_| Failure::Failed("Aufnahme zu lang.".into()))?;
    // SAFETY: Kontext gehört diesem Thread (Mutex); Zeichenketten, Abtastwerte und `stop` leben bis nach dem Aufruf
    let (code, log) = capture(|| unsafe { (api.full)(loaded.ctx.as_ptr(), params, job.pcm.as_ptr(), samples) });
    if code != 0 {
        if stop.fired.load(Ordering::SeqCst) {
            return Err(stop.failure());
        }
        // Unklarer Zustand: beim nächsten Mal frisch laden
        *slot = None;
        return Err(Failure::Failed(format!("whisper.cpp meldet Fehler {code}. {}", last_line(&log)).trim_end().to_string()));
    }
    // SAFETY: Kontext gehört diesem Thread; die Texte gelten bis zum nächsten Lauf und werden sofort kopiert
    let text: Vec<String> = unsafe {
        (0..(api.n_segments)(loaded.ctx.as_ptr()))
            .map(|i| (api.segment_text)(loaded.ctx.as_ptr(), i))
            .filter(|t| !t.is_null())
            .map(|t| CStr::from_ptr(t).to_string_lossy().into_owned())
            .collect()
    };
    Ok(Output { text: text.join(" ").split_whitespace().collect::<Vec<_>>().join(" "), gpu: loaded.gpu_in_use, in_process: true })
}

/// Parameter für `whisper_full` – dieselben, mit denen whisper-cli rechnet (`-l en -nt -t <threads> [--prompt …]
/// [--vad -vm …]`): Strahlsuche mit 5 Strahlen, best-of 5 und Temperatur-Rückfall wie in whisper-cli, sonst die
/// Standardwerte. Abweichend nur der Abbruch-Schalter.
fn full_params(defaults: FullParams, threads: usize, language: &CStr, prompt: &CStr, vad: Option<&CStr>, stop: &Arc<Stop>) -> FullParams {
    let mut p = defaults;
    p.n_threads = c_int::try_from(threads).unwrap_or(4);
    p.no_timestamps = true;
    p.print_progress = false;
    p.print_timestamps = false;
    p.greedy.best_of = 5;
    p.language = language.as_ptr();
    p.initial_prompt = prompt.as_ptr();
    p.vad = vad.is_some();
    p.vad_model_path = vad.map_or(std::ptr::null(), CStr::as_ptr);
    p.abort_callback = Some(should_abort);
    p.abort_callback_user_data = Arc::as_ptr(stop) as *mut c_void;
    p
}

/// `work` in einem eigenen Thread laufen lassen und mit Abbrechen und Zeitlimit darauf warten. Abbrechen meldet sofort
/// zurück. Kommt `work` bis `give_up` nicht zurück, gibt der Aufrufer auf; der Thread bleibt sich selbst überlassen.
fn supervise<T: Send + 'static>(work: impl FnOnce() -> Result<T, Failure> + Send + 'static, cancel: &Cancel, give_up: Instant) -> Result<T, Failure> {
    let (tx, rx) = mpsc::channel();
    std::thread::Builder::new()
        .name("whisper".into())
        .spawn(move || {
            let _ = tx.send(work());
        })
        .map_err(|e| Failure::Failed(format!("Erkennung startet nicht: {e}")))?;
    loop {
        match rx.recv_timeout(POLL) {
            Ok(result) => return result,
            Err(RecvTimeoutError::Disconnected) => return Err(Failure::Failed("Erkennung ohne Ergebnis beendet.".into())),
            Err(RecvTimeoutError::Timeout) if cancel.requested() => return Err(Failure::Cancelled),
            Err(RecvTimeoutError::Timeout) if Instant::now() >= give_up => return Err(Failure::Stuck),
            Err(RecvTimeoutError::Timeout) => {}
        }
    }
}

// ---------------------------------------------------------------------------
// Absturz-Markierung
// ---------------------------------------------------------------------------

/// Markierungsdatei, solange whisper.cpp im App-Prozess lädt oder rechnet. Endet die App geordnet, kommt sie weg;
/// bleibt sie stehen, ist die App dabei abgestürzt (oder wurde abgeschossen). Inhalt: die App-Version.
pub(crate) struct CrashGuard {
    file: PathBuf,
    version: &'static str,
    /// Die Markierung stand schon beim Start: Sie bleibt, auch wenn die App diesmal geordnet endet.
    held: AtomicBool,
}

/// Solange es lebt, steht die Markierung.
pub(crate) struct Armed<'a>(&'a CrashGuard);

impl Drop for Armed<'_> {
    fn drop(&mut self) {
        self.0.release();
    }
}

impl CrashGuard {
    pub(crate) fn new(file: PathBuf) -> Self {
        Self { file, version: env!("CARGO_PKG_VERSION"), held: AtomicBool::new(false) }
    }

    /// Ist diese App-Version beim letzten Mal während eines Laufs abgestürzt? Dann rechnet `whisper-cli` (eigener
    /// Prozess) – bis zum nächsten Update oder bis jemand die Datei löscht. Markierungen älterer Versionen verfallen.
    pub(crate) fn tripped(&self) -> bool {
        match std::fs::read_to_string(&self.file) {
            Ok(v) if v.trim() == self.version => {
                self.held.store(true, Ordering::SeqCst);
                true
            }
            Ok(_) => {
                let _ = std::fs::remove_file(&self.file);
                false
            }
            Err(_) => false,
        }
    }

    /// Markierung setzen. Scheitert das Schreiben, fehlt eben die Absturz-Erkennung.
    pub(crate) fn arm(&self) -> Armed<'_> {
        if let Some(dir) = self.file.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let _ = std::fs::write(&self.file, self.version);
        Armed(self)
    }

    /// Lauf vorbei oder App endet geordnet: Markierung weg – außer sie stand schon beim Start (Absturz davor).
    pub(crate) fn release(&self) {
        if !self.held.load(Ordering::SeqCst) {
            let _ = std::fs::remove_file(&self.file);
        }
    }
}

// ---------------------------------------------------------------------------
// Aufnahme
// ---------------------------------------------------------------------------

/// Die Aufnahme der App (WAV, PCM 16 Bit, mono, 16 kHz) als Abtastwerte für whisper.cpp, umgerechnet wie in
/// whisper-cli (geteilt durch 32768). `None` bei jedem anderen Format – dann liest whisper-cli die Datei.
pub(crate) fn pcm_from_wav(wav: &[u8]) -> Option<Vec<f32>> {
    if wav.get(0..4)? != b"RIFF" || wav.get(8..12)? != b"WAVE" {
        return None;
    }
    let u16_at = |b: &[u8], i: usize| b.get(i..i + 2).map(|x| u16::from_le_bytes([x[0], x[1]]));
    let u32_at = |b: &[u8], i: usize| b.get(i..i + 4).map(|x| u32::from_le_bytes([x[0], x[1], x[2], x[3]]));
    let mut fmt_ok = false;
    let mut pos = 12;
    while pos + 8 <= wav.len() {
        let id = &wav[pos..pos + 4];
        let len = usize::try_from(u32_at(wav, pos + 4)?).ok()?;
        let body = wav.get(pos + 8..(pos + 8).checked_add(len)?)?;
        match id {
            b"fmt " => {
                // Format 1 (PCM), 1 Kanal, 16000 Hz, 16 Bit
                fmt_ok = u16_at(body, 0)? == 1 && u16_at(body, 2)? == 1 && u32_at(body, 4)? == 16_000 && u16_at(body, 14)? == 16;
            }
            b"data" if fmt_ok => {
                return Some(body.as_chunks::<2>().0.iter().map(|s| f32::from(i16::from_le_bytes(*s)) / 32768.0).collect());
            }
            b"data" => return None,
            _ => {}
        }
        // Teilstücke ungerader Länge haben ein Füllbyte
        pos += 8 + len + (len & 1);
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::AtomicU64;

    fn cancel() -> Cancel {
        Cancel { counter: Arc::new(AtomicU64::new(0)), start: 0 }
    }

    fn wav16(rate: u32, channels: u16, bits: u16, samples: &[i16]) -> Vec<u8> {
        let data: Vec<u8> = samples.iter().flat_map(|s| s.to_le_bytes()).collect();
        let mut w = Vec::new();
        w.extend_from_slice(b"RIFF");
        w.extend_from_slice(&(36 + data.len() as u32).to_le_bytes());
        w.extend_from_slice(b"WAVEfmt ");
        w.extend_from_slice(&16u32.to_le_bytes());
        w.extend_from_slice(&1u16.to_le_bytes());
        w.extend_from_slice(&channels.to_le_bytes());
        w.extend_from_slice(&rate.to_le_bytes());
        w.extend_from_slice(&(rate * u32::from(channels) * u32::from(bits / 8)).to_le_bytes());
        w.extend_from_slice(&(channels * bits / 8).to_le_bytes());
        w.extend_from_slice(&bits.to_le_bytes());
        w.extend_from_slice(b"data");
        w.extend_from_slice(&(data.len() as u32).to_le_bytes());
        w.extend_from_slice(&data);
        w
    }

    #[test]
    fn aufnahme_der_app_wird_zu_abtastwerten() {
        let pcm = pcm_from_wav(&wav16(16_000, 1, 16, &[0, 16384, -32768, 32767])).unwrap();
        assert_eq!(pcm, [0.0, 0.5, -1.0, 32767.0 / 32768.0]);
        // Zusätzliche Teilstücke (z. B. LIST) vor den Daten werden übersprungen, auch mit Füllbyte
        let mut w = wav16(16_000, 1, 16, &[1000, -1000]);
        let list = [b"LIST".as_slice(), &3u32.to_le_bytes(), b"abc\0"].concat();
        w.splice(36..36, list);
        assert_eq!(pcm_from_wav(&w).unwrap().len(), 2);
    }

    #[test]
    fn andere_formate_gehen_an_whisper_cli() {
        assert!(pcm_from_wav(&wav16(24_000, 1, 16, &[0; 8])).is_none());
        assert!(pcm_from_wav(&wav16(16_000, 2, 16, &[0; 8])).is_none());
        assert!(pcm_from_wav(&wav16(16_000, 1, 8, &[0; 8])).is_none());
        let mut cut = wav16(16_000, 1, 16, &[0; 8]);
        cut.truncate(cut.len() - 3);
        assert!(pcm_from_wav(&cut).is_none(), "Daten kürzer als angekündigt");
        assert!(pcm_from_wav(b"RIFF....WAVE").is_none());
        assert!(pcm_from_wav(b"kein wav").is_none());
    }

    #[test]
    fn gefaehrliche_umgebungsvariablen_werden_erkannt() {
        for k in ["GGML_BACKEND_PATH", "ggml_vk_visible_devices", "VK_INSTANCE_LAYERS", "VK_ADD_LAYER_PATH", "VK_ICD_FILENAMES", "vk_loader_debug"] {
            assert!(risky_env(OsStr::new(k)), "{k}");
        }
        for k in ["PATH", "SystemRoot", "TEMP", "RT_ASR_DIR", "VULKAN_SDK", "LOCALAPPDATA"] {
            assert!(!risky_env(OsStr::new(k)), "{k}");
        }
    }

    #[test]
    fn whisper_version_wie_im_release_workflow() {
        let yml = std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("../.github/workflows/release.yml")).unwrap();
        let ci = yml.lines().find_map(|l| l.trim().strip_prefix("WHISPER_VERSION:")).map(str::trim);
        assert_eq!(ci, Some(format!("v{WHISPER_VERSION}").as_str()), "Bindungen in whisper_dll.rs mit dem neuen whisper.h abgleichen");
    }

    #[test]
    fn nur_die_version_der_bindungen() {
        assert!(version_fits(WHISPER_VERSION));
        assert!(version_fits(&format!("{WHISPER_VERSION}-dev")));
        for v in ["1.9.4", "1.9.50", "1.10.0-dev", "", "1.9.5-rc1"] {
            assert!(!version_fits(v), "{v}");
        }
    }

    #[test]
    fn ohne_dll_kein_laden() {
        let dir = std::env::temp_dir().join(format!("fic-whisper-dll-fehlt-{}", std::process::id()));
        // SAFETY: Der Ordner enthält keine DLL, es wird nichts geladen
        assert_eq!(unsafe { load(&dir) }.err().as_deref(), Some("whisper.dll fehlt."));
    }

    #[test]
    fn abbrechen_meldet_sofort_zurueck() {
        let c = cancel();
        let counter = c.counter.clone();
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(50));
            counter.fetch_add(1, Ordering::SeqCst);
        });
        let started = Instant::now();
        let r = supervise(|| -> Result<(), Failure> {
            std::thread::sleep(Duration::from_secs(3));
            Ok(())
        }, &c, Instant::now() + Duration::from_secs(60));
        assert_eq!(r, Err(Failure::Cancelled));
        assert!(started.elapsed() < Duration::from_millis(500), "{:?}", started.elapsed());
    }

    #[test]
    fn haengender_lauf_wird_aufgegeben() {
        let started = Instant::now();
        let r = supervise(|| -> Result<(), Failure> {
            std::thread::sleep(Duration::from_secs(3));
            Ok(())
        }, &cancel(), Instant::now() + Duration::from_millis(100));
        assert_eq!(r, Err(Failure::Stuck));
        assert!(started.elapsed() < Duration::from_secs(1), "{:?}", started.elapsed());
        // Ein fertiger Lauf liefert sein Ergebnis
        assert_eq!(supervise(|| Ok(7), &cancel(), Instant::now() + Duration::from_secs(5)), Ok(7));
    }

    #[test]
    fn zeitlimit_und_abbrechen_im_schalter() {
        let s = Stop { cancel: cancel(), deadline: Instant::now() + Duration::from_secs(60), fired: AtomicBool::new(false) };
        assert!(!should_abort(&s as *const Stop as *mut c_void));
        assert!(!s.fired.load(Ordering::SeqCst));
        let late = Stop { cancel: cancel(), deadline: Instant::now(), fired: AtomicBool::new(false) };
        assert!(should_abort(&late as *const Stop as *mut c_void));
        assert_eq!(late.failure(), Failure::Failed(TOO_LONG.into()));
        let c = cancel();
        c.counter.fetch_add(1, Ordering::SeqCst);
        let cancelled = Stop { cancel: c, deadline: Instant::now() + Duration::from_secs(60), fired: AtomicBool::new(false) };
        assert!(cancelled.requested() && cancelled.fired.load(Ordering::SeqCst));
        assert_eq!(cancelled.failure(), Failure::Cancelled);
    }

    #[test]
    fn absturz_markierung() {
        let dir = std::env::temp_dir().join(format!("fic-crash-guard-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let guard = CrashGuard::new(dir.join("erkennung-laeuft.txt"));
        assert!(!guard.tripped());
        {
            let _armed = guard.arm();
            assert!(guard.file.is_file());
            // So sähe es die nächste Sitzung nach einem Absturz mitten im Lauf
            assert!(CrashGuard::new(guard.file.clone()).tripped());
        }
        // Lauf vorbei: weg
        assert!(!guard.file.exists() && !guard.tripped());
        // Absturz einer älteren Version: verfällt
        std::fs::write(&guard.file, "0.0.1").unwrap();
        assert!(!guard.tripped());
        assert!(!guard.file.exists());
        // Nach einem Absturz dieser Version: Die nächste Sitzung erkennt ihn und lässt die Markierung stehen,
        // auch wenn sie selbst geordnet endet
        drop(guard.arm());
        std::fs::write(&guard.file, env!("CARGO_PKG_VERSION")).unwrap();
        let next = CrashGuard::new(guard.file.clone());
        assert!(next.tripped());
        next.release();
        assert!(next.file.is_file() && CrashGuard::new(guard.file.clone()).tripped());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn parameter_wie_whisper_cli() {
        // Standardwerte so, wie whisper.cpp sie für die Strahlsuche liefert (nachgebaut, ohne DLL)
        let mut d: FullParams = unsafe { std::mem::zeroed() };
        d.strategy = BEAM_SEARCH;
        d.greedy.best_of = -1;
        d.beam_search = BeamSearch { beam_size: 5, patience: -1.0 };
        d.print_progress = true;
        d.print_timestamps = true;
        let stop = Arc::new(Stop { cancel: cancel(), deadline: Instant::now(), fired: AtomicBool::new(false) });
        let p = full_params(d, 7, c"en", c"Darkstar, Viper.", Some(c"C:\\m\\vad.bin"), &stop);
        assert_eq!((p.strategy, p.beam_search.beam_size, p.greedy.best_of, p.n_threads), (BEAM_SEARCH, 5, 5, 7));
        assert!(p.no_timestamps && !p.print_progress && !p.print_timestamps);
        assert!(p.vad && !p.vad_model_path.is_null());
        assert_eq!(unsafe { CStr::from_ptr(p.initial_prompt) }, c"Darkstar, Viper.");
        assert_eq!(p.abort_callback_user_data as *const Stop, Arc::as_ptr(&stop));
        let no_vad = full_params(d, 7, c"en", c"", None, &stop);
        assert!(!no_vad.vad && no_vad.vad_model_path.is_null());
    }
}
