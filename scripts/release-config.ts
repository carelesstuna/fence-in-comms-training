/**
 * Versionsstand fürs Release: Die App-Version steht in `package.json`, `src-tauri/tauri.conf.json` (oder dort
 * als Verweis `"../package.json"`), `src-tauri/Cargo.toml` und `src-tauri/Cargo.lock`. Alle müssen gleich sein,
 * beim Release auch gleich dem Tag (dieselbe Prüfung macht `release.yml` vor dem Bauen).
 *
 *   npm run check-version            alle Stellen gleich?
 *   npm run check-version -- v0.6.0  und passend zum Tag?
 */
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface AppVersions {
  'package.json': string
  'tauri.conf.json': string
  'Cargo.toml': string
  'Cargo.lock': string
}

/** `version` im Abschnitt `[package]` einer Cargo.toml. */
export function cargoPackageVersion(toml: string): string | undefined {
  const section = toml.match(/^\[package\]\s*$([\s\S]*?)(?=^\[|(?![\s\S]))/m)?.[1] ?? ''
  return section.match(/^version\s*=\s*"([^"]+)"/m)?.[1]
}

/** Version eines Pakets in Cargo.lock. */
export function cargoLockVersion(lock: string, name: string): string | undefined {
  for (const block of lock.split(/^\[\[package\]\]\s*$/m)) {
    if (block.match(/^name\s*=\s*"([^"]+)"/m)?.[1] === name)
      return block.match(/^version\s*=\s*"([^"]+)"/m)?.[1]
  }
  return undefined
}

/** Version aus tauri.conf.json; ein Verweis auf package.json (Tauri 2) gilt als deren Version. */
export function tauriVersion(
  conf: { version?: string },
  packageVersion: string,
): string | undefined {
  return conf.version?.endsWith('package.json') ? packageVersion : conf.version
}

/** Was nicht passt, als lesbare Zeilen; leer, wenn alles gleich ist (und zum Tag passt). */
export function versionMismatches(versions: AppVersions, tag?: string): string[] {
  const want = tag ? tag.replace(/^v/, '') : versions['package.json']
  return Object.entries(versions)
    .filter(([, v]) => v !== want)
    .map(([file, v]) => `${file}: ${v || '(fehlt)'} statt ${want}${tag ? ` (Tag ${tag})` : ''}`)
}

/** Feste Rust-Version aus rust-toolchain.toml (`channel = "1.100.0"`). */
export function toolchainChannel(toml: string): string | undefined {
  return toml.match(/^channel\s*=\s*"([^"]+)"/m)?.[1]
}

/** Versionen wie „1.90“ oder „1.100.0“ vergleichen: < 0, 0 oder > 0. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d) return d
  }
  return 0
}

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

/** Die App-Version an allen vier Stellen im Repo. */
export function readAppVersions(): AppVersions {
  const npm = (JSON.parse(read('package.json')) as { version: string }).version
  const tauri = JSON.parse(read('src-tauri/tauri.conf.json')) as { version?: string }
  const cargoToml = read('src-tauri/Cargo.toml')
  const name = cargoToml.match(/^name\s*=\s*"([^"]+)"/m)?.[1] ?? ''
  return {
    'package.json': npm,
    'tauri.conf.json': tauriVersion(tauri, npm) ?? '',
    'Cargo.toml': cargoPackageVersion(cargoToml) ?? '',
    'Cargo.lock': cargoLockVersion(read('src-tauri/Cargo.lock'), name) ?? '',
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const tag = process.argv[2]
  const versions = readAppVersions()
  const bad = versionMismatches(versions, tag)
  if (bad.length) {
    console.error(`✗ Version passt nicht:\n  ${bad.join('\n  ')}`)
    process.exit(1)
  }
  console.log(
    `✓ Version ${versions['package.json']} an allen Stellen${tag ? `, passend zu ${tag}` : ''}.`,
  )
}
