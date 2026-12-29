## What's new

{{CHANGES}}

## Install

1. Download `Fence-In-Comms-Training_{{VERSION}}_x64-setup.exe` below (Windows 10/11, 64-bit). Get it only from
   https://github.com/carelesstuna/fence-in-comms-training/releases – the installer is not code-signed, so a copy
   passed around elsewhere cannot be told apart from the real one.
2. Optional: compare its checksum with `SHA256SUMS.txt` (PowerShell: `Get-FileHash <file>`). The installer
   was built by GitHub Actions from this tag; you can verify that with
   `gh attestation verify <file> --repo carelesstuna/fence-in-comms-training --signer-workflow carelesstuna/fence-in-comms-training/.github/workflows/release.yml --source-ref refs/tags/v{{VERSION}}`.
3. Run it. It installs for your user only and needs no admin rights. Windows SmartScreen may warn you because
   the installer is not code-signed: *More info → Run anyway*. To update later, install the new version over this
   one; your progress stays. In the app, Einstellungen → Lizenzen → *Nach Updates suchen* opens this page.

The app is currently in German; radio calls are in English. Mostly written by AI, guided and tested by a
human – see the README. For flight-simulation training only, not for real-world aviation. Feedback and
corrections are welcome via Issues; security issues please privately, see SECURITY.md.
