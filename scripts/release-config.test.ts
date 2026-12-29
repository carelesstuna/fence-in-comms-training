/**
 * Release und CI: Versionen an allen Stellen gleich, feste Werkzeugstände, Workflows ohne offene Flanken
 * (Caches auf Tags, Token auf der Platte, ungepinnte Actions), Release erst nach den Checks.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { WHISPER_VERSION, whisperVersionIn } from './fetch-asr'
import {
  cargoLockVersion,
  cargoPackageVersion,
  compareVersions,
  readAppVersions,
  tauriVersion,
  toolchainChannel,
  versionMismatches,
} from './release-config'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

interface Step {
  name?: string
  uses?: string
  run?: string
  if?: string
  with?: Record<string, unknown>
  'continue-on-error'?: boolean
}
interface Job {
  'runs-on'?: string
  needs?: string | string[]
  uses?: string
  if?: string
  steps?: Step[]
}
interface Workflow {
  on: Record<string, unknown>
  env?: Record<string, string>
  jobs: Record<string, Job>
}

const workflow = (name: string) => parse(read(`.github/workflows/${name}`)) as Workflow
const checks = workflow('checks.yml')
const release = workflow('release.yml')
const allSteps = (w: Workflow) => Object.values(w.jobs).flatMap((j) => j.steps ?? [])
const runs = (w: Workflow) =>
  allSteps(w)
    .map((s) => s.run ?? '')
    .join('\n')

describe('App-Version', () => {
  it('liest die Version aus Cargo.toml, Cargo.lock und tauri.conf.json', () => {
    const toml = '[package]\nname = "app"\nversion = "1.2.3"\n\n[dependencies]\nversion = "9.9.9"\n'
    expect(cargoPackageVersion(toml)).toBe('1.2.3')
    expect(cargoPackageVersion('[dependencies]\nversion = "1.0.0"\n')).toBeUndefined()
    const lock =
      '[[package]]\nname = "dep"\nversion = "0.1.0"\n\n[[package]]\nname = "app"\nversion = "1.2.3"\n'
    expect(cargoLockVersion(lock, 'app')).toBe('1.2.3')
    expect(cargoLockVersion(lock, 'fehlt')).toBeUndefined()
    expect(tauriVersion({ version: '../package.json' }, '1.2.3')).toBe('1.2.3')
    expect(tauriVersion({ version: '1.2.0' }, '1.2.3')).toBe('1.2.0')
  })

  it('meldet jede Stelle, die nicht passt – auch gegen den Tag', () => {
    const v = {
      'package.json': '1.2.3',
      'tauri.conf.json': '1.2.3',
      'Cargo.toml': '1.2.2',
      'Cargo.lock': '1.2.3',
    }
    expect(versionMismatches(v)).toEqual(['Cargo.toml: 1.2.2 statt 1.2.3'])
    expect(versionMismatches({ ...v, 'Cargo.toml': '1.2.3' }, 'v1.2.3')).toEqual([])
    expect(versionMismatches({ ...v, 'Cargo.toml': '1.2.3' }, 'v1.3.0')).toHaveLength(4)
  })

  it('steht in package.json, tauri.conf.json, Cargo.toml und Cargo.lock gleich', () => {
    expect(versionMismatches(readAppVersions())).toEqual([])
  })

  it('wird beim Tag in allen drei Dateien geprüft (release.yml)', () => {
    const tagCheck = release.jobs.build.steps!.find((s) =>
      s.name?.startsWith('Check that the tag'),
    )!
    for (const f of ['package.json', 'tauri.conf.json', 'Cargo.toml'])
      expect(tagCheck.run).toContain(f)
  })
})

describe('Werkzeugstände', () => {
  it('Rust ist auf eine Version festgelegt, die zu rust-version passt', () => {
    const channel = toolchainChannel(read('src-tauri/rust-toolchain.toml'))
    expect(channel).toMatch(/^\d+\.\d+\.\d+$/)
    const msrv = read('src-tauri/Cargo.toml').match(/^rust-version\s*=\s*"([^"]+)"/m)![1]
    expect(compareVersions(channel!, msrv)).toBeGreaterThanOrEqual(0)
    expect(compareVersions('1.100.0', '1.90')).toBeGreaterThan(0)
    expect(compareVersions('1.9.0', '1.90')).toBeLessThan(0)
  })

  it('Runner und Node haben feste Versionen', () => {
    const nodes = new Set<string>()
    for (const w of [checks, release]) {
      for (const job of Object.values(w.jobs))
        if (job['runs-on']) expect(job['runs-on']).not.toMatch(/latest/)
      for (const s of allSteps(w)) {
        if (s.uses?.startsWith('actions/setup-node')) nodes.add(String(s.with?.['node-version']))
      }
    }
    expect([...nodes]).toHaveLength(1)
    expect([...nodes][0]).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('Cargo baut im Release nur mit dem eingecheckten Lockfile', () => {
    const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> }
    expect(pkg.scripts['desktop:build']).toMatch(/tauri build .*-- --locked/)
  })

  it('whisper.cpp-Version steht nur in release.yml, die Skripte lesen sie von dort', () => {
    const raw = read('.github/workflows/release.yml')
    const version = release.env!.WHISPER_VERSION
    expect(version).toMatch(/^v\d+\.\d+\.\d+$/)
    expect(raw.split(version).length - 1).toBe(1)
    expect(WHISPER_VERSION).toBe(version)
    expect(whisperVersionIn('env:\n  WHISPER_VERSION: v2.0.1\n  WHISPER_COMMIT: abc\n')).toBe(
      'v2.0.1',
    )
    expect(() => whisperVersionIn('env:\n  OTHER: v1.0.0\n')).toThrow()
    // Keine eigene Versionsnummer mehr in den Skripten
    for (const f of ['scripts/stage-asr.ts', 'scripts/fetch-asr.ts']) {
      expect(read(f)).not.toContain(version)
      expect(read(f)).toContain('WHISPER_VERSION')
    }
  })
})

describe('Workflows', () => {
  it('Actions sind per Commit gepinnt', () => {
    for (const w of [checks, release])
      for (const s of allSteps(w))
        if (s.uses) expect(s.uses).toMatch(/^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/)
  })

  it('kein Checkout lässt das Token auf der Platte liegen', () => {
    const checkouts = [checks, release]
      .flatMap(allSteps)
      .filter((s) => s.uses?.startsWith('actions/checkout'))
    expect(checkouts.length).toBeGreaterThanOrEqual(5)
    for (const s of checkouts) expect(s.with?.['persist-credentials']).toBe(false)
  })

  it('Release-Builds auf Tags nutzen keinen Cache', () => {
    const steps = release.jobs.build.steps!
    const caches = steps.filter((s) => s.uses?.startsWith('actions/cache'))
    expect(caches.length).toBeGreaterThan(0)
    for (const s of caches) {
      expect(s.if?.replace(/\s/g, '')).toContain("!startsWith(github.ref,'refs/tags/')")
      expect(s.with?.['restore-keys']).toBeUndefined()
      expect(String(s.with?.path)).not.toContain('target')
    }
    for (const s of steps)
      if (s.uses?.startsWith('actions/setup-node')) expect(s.with?.cache).toBeUndefined()
  })

  it('der Release-Entwurf entsteht erst nach allen Checks', () => {
    expect(Object.keys(checks.on)).toContain('workflow_call')
    expect(release.jobs.checks.uses).toBe('./.github/workflows/checks.yml')
    expect(release.jobs.release.needs).toEqual(expect.arrayContaining(['checks', 'build']))
  })

  it('die Checks testen auch Rust, den Browser-Build und die Abhängigkeiten', () => {
    const all = runs(checks)
    expect(all).toContain('cargo test --locked')
    expect(all).toContain('cargo clippy --locked')
    expect(all).toContain('npm run test:coverage')
    expect(all).toContain('npm run test:e2e')
    // Audits melden nur, sie halten den Lauf nicht an
    const audits = allSteps(checks).filter((s) => /\b(npm|cargo) audit\b/.test(s.run ?? ''))
    expect(audits).toHaveLength(2)
    for (const s of audits) expect(s['continue-on-error']).toBe(true)
  })
})
