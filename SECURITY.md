# Security policy

_Deutsch weiter unten._

## Reporting a vulnerability

Please do **not** open a public issue for a security problem. Use GitHub's private reporting instead:
**Security → Report a vulnerability** in this repository
(https://github.com/carelesstuna/fence-in-comms-training/security/advisories/new).

Helpful to include: the app version (Einstellungen → Lizenzen), what you did, what happened and – if possible – a
file or steps that reproduce it. Please remove your Windows user name from paths and error messages.

This is a hobby project maintained by one person. You will get an answer as soon as possible, usually within a
week. Fixes ship as a new release; the release notes say what was fixed once an update is available.

## Supported versions

Only the latest release gets fixes. Please update before reporting (Einstellungen → Lizenzen →
_Nach Updates suchen_).

## What is in scope

- The Windows app (Tauri shell, speech recognition with whisper.cpp, downloads of models and voices)
- Importing a progress file or other data the app reads
- The installer and the release workflow (`.github/workflows/`)
- The browser version of the app

Out of scope: malware that already runs under your Windows account, and problems in the flight simulators or
third-party tools themselves.

## Verifying a download

Download the installer only from https://github.com/carelesstuna/fence-in-comms-training/releases. It is not
code-signed. You can check where it came from:

```
gh attestation verify <file> --repo carelesstuna/fence-in-comms-training --signer-workflow carelesstuna/fence-in-comms-training/.github/workflows/release.yml --source-ref refs/tags/v<version>
```

## Deutsch

Sicherheitslücken bitte **nicht** als öffentliches Issue melden, sondern privat über **Security → Report a
vulnerability** in diesem Repository. Bitte die App-Version (Einstellungen → Lizenzen) und die Schritte zum
Nachstellen angeben und den Windows-Benutzernamen aus Pfaden und Fehlermeldungen entfernen. Behoben wird nur die
jeweils neueste Version. Den Installer nur von der Release-Seite auf GitHub laden; wie man seine Herkunft prüft,
steht oben.
