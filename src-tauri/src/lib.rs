//! Desktop-Hülle von Fence In Comms Training: ein Fenster mit der Web-App, dazu ein Datei-Spiegel des
//! Fortschritts und die Spracherkennung mit whisper.cpp im App-Prozess (`asr.rs`). localStorage im WebView2 bleibt
//! der Arbeitsspeicher; die Datei übersteht ein zurückgesetztes WebView2-Profil und eine
//! Neuinstallation.
//!
//! Ablage: `%APPDATA%\<Kennung>\fortschritt.json`.

mod asr;
mod tts;

use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use tauri::webview::{NewWindowResponse, PermissionKind, PermissionResponse};
use tauri::{Manager, Url, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;

const MIRROR_FILE: &str = "fortschritt.json";
const MIRROR_BACKUP: &str = "fortschritt.vorher.json";
/** Mehr ist kein Fortschritt mehr, sondern ein Fehler. */
const MAX_MIRROR_BYTES: usize = 20 * 1024 * 1024;

struct DataDir(PathBuf);

fn data_dir(app: &tauri::AppHandle) -> PathBuf {
    app.path().app_data_dir().unwrap_or_else(|_| PathBuf::from("daten"))
}

/// Die eigene Seite der App (nie eine fremde – die Fenster navigieren nicht weg, siehe `may_navigate`).
fn is_app_page(webview: &tauri::Webview) -> bool {
    webview.url().is_ok_and(|url| is_own_origin(&url, dev_origin(webview.app_handle()).as_ref()))
}

/// Erst in eine temporäre Datei schreiben, dann umbenennen: Ein Absturz hinterlässt nie eine halbe Datei.
fn write_atomic(dir: &Path, data: &str) -> std::io::Result<()> {
    fs::create_dir_all(dir)?;
    let target = dir.join(MIRROR_FILE);
    let tmp = dir.join(format!("{MIRROR_FILE}.tmp"));
    fs::write(&tmp, data)?;
    if target.is_file() {
        let _ = fs::copy(&target, dir.join(MIRROR_BACKUP));
    }
    fs::rename(&tmp, &target)
}

/// Gespiegelten Stand lesen; `None`, wenn es noch keinen gibt.
#[tauri::command]
fn read_progress(dir: tauri::State<DataDir>) -> Result<Option<String>, String> {
    match fs::read_to_string(dir.0.join(MIRROR_FILE)) {
        Ok(text) => Ok(Some(text)),
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(None),
        Err(e) => Err(format!("Fortschritt nicht lesbar: {e}")),
    }
}

/// Stand spiegeln (der Inhalt kommt fertig als JSON-Text aus der App).
#[tauri::command]
fn write_progress(dir: tauri::State<DataDir>, data: String) -> Result<(), String> {
    if data.len() > MAX_MIRROR_BYTES {
        return Err("Fortschritt zu groß".into());
    }
    write_atomic(&dir.0, &data).map_err(|e| format!("Fortschritt nicht gespeichert: {e}"))
}

/// Wo der Spiegel liegt (für die Anzeige im Profil).
#[tauri::command]
fn progress_location(dir: tauri::State<DataDir>) -> String {
    dir.0.join(MIRROR_FILE).display().to_string()
}

/// Die Herkunft der App: fertig genau `http://tauri.localhost` (ohne Port), beim Entwickeln zusätzlich der Vite-Server
/// aus `devUrl` (`dev`). Andere lokale Dienste (`localhost` mit anderem Port, `127.0.0.1`) gehören nicht dazu.
fn is_own_origin(url: &Url, dev: Option<&Url>) -> bool {
    let app = url.scheme() == "http" && url.host_str() == Some("tauri.localhost") && url.port().is_none();
    let dev_server = dev.is_some_and(|d| url.scheme() == d.scheme() && url.host_str() == d.host_str() && url.port_or_known_default() == d.port_or_known_default());
    app || dev_server
}

/// Nur Seiten der App selbst dürfen in einem neuen Fenster aufgehen. Fremde Adressen bleiben zu: Die App hat keine
/// Rechte, Webseiten anzuzeigen.
fn is_app_url(url: &Url, dev: Option<&Url>) -> bool {
    is_own_origin(url, dev)
}

/// Wohin ein Fenster der App navigieren darf: zur eigenen Seite, `about:blank` (neue Fenster beginnen dort) und zu
/// Blob-Adressen der eigenen Seite (Sicherung exportieren). Alles andere bleibt stehen – vor allem `file:`, denn eine
/// aufs Fenster gezogene Datei öffnet WebView2 sonst an Stelle der App.
fn may_navigate(url: &Url, dev: Option<&Url>) -> bool {
    match url.scheme() {
        "about" => url.path() == "blank",
        "blob" => Url::parse(url.path()).is_ok_and(|inner| is_own_origin(&inner, dev)),
        _ => is_own_origin(url, dev),
    }
}

/// Der Vite-Server beim Entwickeln (`devUrl` in `tauri.conf.json`); in der fertigen App keiner.
fn dev_origin(app: &tauri::AppHandle) -> Option<Url> {
    if cfg!(debug_assertions) {
        app.config().build.dev_url.clone()
    } else {
        None
    }
}

/// Ist das eine Webadresse (`http`/`https`), die der Systembrowser öffnen darf?
fn is_web_url(url: &Url) -> bool {
    matches!(url.scheme(), "http" | "https")
}

/// Externe Links (Quellenangaben in Lektionen und Hangar-Karten) gehen in den Systembrowser. Nur `http` und
/// `https`: `file:`, `javascript:` und eigene Protokolle bleiben abgelehnt. Die Seite selbst hat dafür keine
/// Rechte (`capabilities/default.json` gibt nichts vom Opener-Plugin frei), nur dieser Handler öffnet.
fn open_external(app: &tauri::AppHandle, url: &Url) {
    if !is_web_url(url) {
        return;
    }
    if let Err(e) = app.opener().open_url(url.as_str(), None::<&str>) {
        eprintln!("Fence In Comms Training: Link nicht geöffnet: {e}");
    }
}

/// Das Hauptfenster aus `tauri.conf.json` (dort `create: false`) – mit einem Handler für neue Fenster.
/// Ohne ihn lehnt die Webview jedes `target="_blank"` und `window.open` still ab. Links wie „Mehr dazu“
/// öffnen in der Desktop-App so in einem zweiten Fenster, und die Lektion im Hauptfenster bleibt stehen.
/// Externe Adressen öffnen im Systembrowser. Navigieren dürfen alle Fenster nur innerhalb der App (`may_navigate`).
fn create_main_window(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let config = app.config().app.windows.first().cloned().ok_or("tauri.conf.json enthält kein Fenster")?;
    let handle = app.handle().clone();
    let opened = Arc::new(AtomicUsize::new(0));
    let base = config.clone();
    let dev = dev_origin(app.handle());
    let (dev_main, dev_tabs) = (dev.clone(), dev.clone());
    WebviewWindowBuilder::from_config(app.handle(), &config)?
        .on_navigation(move |url| may_navigate(url, dev_main.as_ref()))
        .on_new_window(move |url, features| {
            if !is_app_url(&url, dev.as_ref()) {
                open_external(&handle, &url);
                return NewWindowResponse::Deny;
            }
            // Gleiche Gestalt wie das Hauptfenster; die Webview lädt die angeforderte Adresse selbst
            let mut tab = base.clone();
            tab.label = format!("tab-{}", opened.fetch_add(1, Ordering::Relaxed) + 1);
            tab.url = WebviewUrl::External("about:blank".parse().expect("about:blank ist eine gültige Adresse"));
            tab.center = false;
            let dev_tab = dev_tabs.clone();
            let window = WebviewWindowBuilder::from_config(&handle, &tab)
                .and_then(|b| b.on_navigation(move |url| may_navigate(url, dev_tab.as_ref())).window_features(features).build());
            match window {
                Ok(window) => NewWindowResponse::Create { window },
                Err(e) => {
                    eprintln!("Fence In Comms Training: neues Fenster nicht geöffnet: {e}");
                    NewWindowResponse::Deny
                }
            }
        })
        .build()?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            app.manage(DataDir(data_dir(app.handle())));
            app.manage(asr::Asr::new(app.handle()));
            app.manage(asr::Downloads::default());
            app.manage(tts::Tts::new(app.handle()));
            create_main_window(app)
        })
        // Mikrofon für die eigene Seite ohne Rückfrage von WebView2 – geöffnet wird es ohnehin nur, wenn
        // man sprechen will. Alles andere wie gewohnt.
        .on_permission_request(|webview, kind| match kind {
            PermissionKind::Microphone if is_app_page(&webview) => PermissionResponse::Allow,
            _ => PermissionResponse::Default,
        })
        .invoke_handler(tauri::generate_handler![
            read_progress,
            write_progress,
            progress_location,
            asr::asr_status,
            asr::transcribe,
            asr::cancel_transcribe,
            asr::open_model_dir,
            asr::download_model,
            asr::cancel_download,
            tts::tts_missing,
            tts::download_tts,
            tts::read_tts_file
        ])
        .build(tauri::generate_context!())
        .expect("Fence In Comms Training konnte nicht starten")
        .run(|app, event| {
            // Geordnetes Ende: Modell der Spracherkennung freigeben, Absturz-Markierung weg (siehe asr.rs)
            if let tauri::RunEvent::Exit = event {
                if let Some(asr) = app.try_state::<asr::Asr>() {
                    asr.shutdown();
                }
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn url(s: &str) -> Url {
        s.parse().expect("gültige Adresse")
    }

    #[test]
    fn app_adressen_sind_nur_die_eigene_herkunft() {
        let dev = url("http://localhost:5185");
        for ok in ["http://tauri.localhost/", "http://tauri.localhost/#/wissen/atc-stellen", "http://tauri.localhost/index.html?x=1"] {
            assert!(is_app_url(&url(ok), None), "{ok}");
            assert!(is_app_url(&url(ok), Some(&dev)), "{ok}");
        }
        // Der Vite-Server nur beim Entwickeln
        assert!(is_app_url(&url("http://localhost:5185/#/glossary"), Some(&dev)));
        assert!(!is_app_url(&url("http://localhost:5185/#/glossary"), None));
        for no in [
            "https://example.org/",
            "http://localhost.example.org/",
            "file:///C:/Windows/notepad.exe",
            "javascript:alert(1)",
            // andere lokale Dienste: anderer Port, andere Adresse, andere Unterdomäne
            "http://localhost:8080/",
            "http://localhost/",
            "http://127.0.0.1:5185/",
            "http://tauri.localhost:8080/",
            "http://evil.localhost/",
            "https://tauri.localhost/",
            "tauri://localhost/",
        ] {
            assert!(!is_app_url(&url(no), Some(&dev)), "{no}");
        }
    }

    #[test]
    fn fenster_navigieren_nur_innerhalb_der_app() {
        let dev = url("http://localhost:5185");
        for ok in ["http://tauri.localhost/", "http://tauri.localhost/#/einstellungen", "about:blank", "blob:http://tauri.localhost/0c6b3f0e-4c1a-4a51-9a52-3d2f6f0a7e11"] {
            assert!(may_navigate(&url(ok), None), "{ok}");
        }
        assert!(may_navigate(&url("http://localhost:5185/"), Some(&dev)));
        assert!(may_navigate(&url("blob:http://localhost:5185/0c6b3f0e"), Some(&dev)));
        for no in [
            // eine aufs Fenster gezogene Sicherungs- oder HTML-Datei
            "file:///C:/Daten/fence-in-comms-training-sicherung.json",
            "file:///C:/Daten/seite.html",
            "https://example.org/",
            "http://localhost:5185/",
            "http://localhost:3000/",
            "about:srcdoc",
            "blob:https://example.org/0c6b3f0e",
            "data:text/html,<p>x</p>",
            "javascript:alert(1)",
        ] {
            assert!(!may_navigate(&url(no), None), "{no}");
        }
    }

    #[test]
    fn nur_http_und_https_gehen_in_den_systembrowser() {
        for ok in ["https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html", "http://example.org/"] {
            assert!(is_web_url(&url(ok)), "{ok}");
        }
        for no in ["file:///C:/Windows/notepad.exe", "javascript:alert(1)", "mailto:a@example.org", "ms-settings:privacy", "tauri://localhost/", "ftp://example.org/"] {
            assert!(!is_web_url(&url(no)), "{no}");
        }
    }
}
