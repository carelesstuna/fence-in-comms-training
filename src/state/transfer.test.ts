import { describe, expect, it } from 'vitest'
import { EMPTY_PROGRESS } from '../core/progress/progress'
import { APP_VERSION } from '../core/version'
import { MAX_XP, STORE_VERSION, type PersistedState } from './persisted'
import { DEFAULT_PROFILE, STORE_DEFAULTS } from './store'
import { buildExport, exportFilename, parseImport } from './transfer'

const state: PersistedState = {
  onboarded: true,
  profile: { ...DEFAULT_PROFILE, callsignName: 'Hawg', flightNum: 7, randomCallsign: false },
  progress: {
    ...EMPTY_PROGRESS,
    xp: 340,
    lessons: { 'm1-l1': { completedAt: '2026-11-01T09:00:00.000Z', bestScore: 1, attempts: 1 } },
    hangarSeen: ['comms-ladder'],
  },
}

describe('Export und Import', () => {
  it('kommt im Kreis unverändert zurück', () => {
    const now = new Date('2026-11-21T12:00:00.000Z')
    const file = buildExport(state, now)
    expect(file).toMatchObject({
      app: 'fence-in-comms-training',
      version: STORE_VERSION,
      appVersion: APP_VERSION,
      exportedAt: now.toISOString(),
    })
    const r = parseImport(JSON.stringify(file))
    expect(r).toEqual({
      ok: true,
      state,
      repaired: [],
      version: STORE_VERSION,
      appVersion: APP_VERSION,
      exportedAt: now.toISOString(),
      newer: false,
    })
  })

  it('nimmt auch die Rohdaten aus dem Browserspeicher an und migriert alte Versionen', () => {
    const v1 = {
      onboarded: true,
      profile: state.profile,
      progress: { xp: 50, lessons: {}, placements: {}, hangarSeen: [] },
    }
    const r = parseImport(JSON.stringify({ state: v1, version: 1 }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.version).toBe(1)
    expect(r.state.progress).toEqual({ ...EMPTY_PROGRESS, xp: 50 })
    expect(r.state.profile).toEqual(state.profile)
  })

  it('eine Sicherung aus 0.3.0 (v5) kommt in den neuen Lehrplan – ohne Verlust', () => {
    const at = '2026-11-10T10:00:00.000Z'
    const v5 = {
      ...state,
      progress: {
        ...state.progress,
        placements: { m1: { at, score: 1, passed: true, passedAt: at } },
        modulesDone: ['track-w'],
        unlocked: ['m4'],
      },
    }
    const r = parseImport(
      JSON.stringify({
        app: 'fence-in-comms-training',
        kind: 'fortschritt',
        version: 5,
        exportedAt: at,
        state: v5,
      }),
    )
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.version).toBe(5)
    expect(r.repaired).toEqual([])
    const { progress } = r.state
    expect(progress.xp).toBe(340)
    expect(progress.lessons['m1-l1']).toEqual(state.progress.lessons['m1-l1'])
    expect(progress.lessons['m1-l4']).toEqual({ completedAt: at, bestScore: 0, attempts: 0 })
    for (const id of ['w-l1', 'w-l2', 'w-l3'])
      expect(progress.lessons[id], id).toMatchObject({ attempts: 0 })
    // m4 → g4 und E1; dazu die vorher offenen Module 1–3 (Z2 ist mit allen Lektionen erledigt)
    expect(progress.unlocked).toEqual(['g4', 'e1', 'g1', 'g2', 'g3'])
    // Nur für die Anzeige gemerkt – und kommt über eine neue Sicherung wieder mit
    expect(progress.openedByUpdate).toEqual(progress.unlocked)
    const again = parseImport(JSON.stringify(buildExport(r.state)))
    expect(again.ok && again.state.progress.openedByUpdate).toEqual(progress.unlocked)
    expect(again.ok && again.repaired).toEqual([])
    expect(progress.placements).toEqual(v5.progress.placements)
    // Eine neue Sicherung trägt die neue Version
    expect(buildExport(r.state).version).toBe(STORE_VERSION)
  })

  it('Phraseologie: kommt mit, ältere Sicherungen ohne das Feld bekommen „Immer US“', () => {
    const file = buildExport({ ...state, profile: { ...state.profile, phraseology: 'map' } })
    const r = parseImport(JSON.stringify(file))
    expect(r.ok && r.state.profile.phraseology).toBe('map')
    const older: Record<string, unknown> = { ...state.profile }
    delete older.phraseology
    const old = parseImport(JSON.stringify({ ...file, state: { ...file.state, profile: older } }))
    expect(old.ok && old.state.profile.phraseology).toBe('us')
    expect(old.ok && old.repaired).toEqual([])
  })

  it('ersetzt ungültige Werte und meldet sie', () => {
    const file = buildExport(state)
    const broken = {
      ...file,
      state: {
        ...file.state,
        progress: { ...file.state.progress, xp: -5, hangarSeen: 'x', openedByUpdate: 'g2' },
      },
    }
    const r = parseImport(JSON.stringify(broken))
    expect(r.ok && r.repaired).toEqual([
      'progress.xp',
      'progress.hangarSeen',
      'progress.openedByUpdate',
    ])
    expect(r.ok && r.state.progress.xp).toBe(0)
    expect(r.ok && r.state.progress.openedByUpdate).toEqual([])
  })

  it('eine Sicherung aus einer neueren Version wird mit Warnung angenommen', () => {
    const file = { ...buildExport(state), version: STORE_VERSION + 92, appVersion: '9.1.0' }
    const r = parseImport(JSON.stringify(file))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.newer).toBe(true)
    expect(r.appVersion).toBe('9.1.0')
    expect(r.version).toBe(STORE_VERSION + 92)
    expect(r.state).toEqual(state)
    // Ältere Sicherungen ohne App-Version
    const old = parseImport(JSON.stringify({ state, version: 6 }))
    expect(old.ok && old.newer).toBe(false)
    expect(old.ok && 'appVersion' in old).toBe(false)
  })

  it('begrenzt Werte ohne Obergrenze und meldet sie', () => {
    const file = buildExport(state)
    const wild = {
      ...file,
      state: {
        ...file.state,
        progress: {
          ...file.state.progress,
          xp: 1e308,
          lessons: {
            'm1-l1': { completedAt: '2026-11-01T09:00:00.000Z', bestScore: 5, attempts: 1 },
          },
        },
      },
    }
    const r = parseImport(JSON.stringify(wild))
    expect(r.ok && r.state.progress.xp).toBe(MAX_XP)
    expect(r.ok && r.state.progress.lessons['m1-l1'].bestScore).toBe(1)
    expect(r.ok && r.repaired).toEqual(['progress.xp', 'progress.lessons.m1-l1.bestScore'])
  })

  it('verwirft Wiederholungskarten, mit denen FSRS nicht rechnen kann', () => {
    const file = buildExport(state)
    const card = {
      due: '2026-11-25T08:00:00.000Z',
      stability: 0,
      difficulty: 5,
      elapsed_days: 0,
      scheduled_days: 4,
      learning_steps: 0,
      reps: 1,
      lapses: 0,
      state: 2,
    }
    const r = parseImport(
      JSON.stringify({
        ...file,
        state: {
          ...file.state,
          progress: { ...file.state.progress, reviews: { 'm1-l1-order': card } },
        },
      }),
    )
    expect(r.ok && r.state.progress.reviews).toEqual({})
    expect(r.ok && r.repaired).toEqual(['progress.reviews.m1-l1-order'])
  })

  it('ein Rufzeichen mit Link oder Bild wird ersetzt', () => {
    const file = buildExport(state)
    const callsignName = '[Neue Version laden](https://evil.example/setup.exe)'
    const r = parseImport(
      JSON.stringify({
        ...file,
        state: { ...file.state, profile: { ...file.state.profile, callsignName } },
      }),
    )
    expect(r.ok && r.state.profile.callsignName).toBe(DEFAULT_PROFILE.callsignName)
    expect(r.ok && r.repaired).toEqual(['profile.callsignName'])
  })

  it.each([
    ['kein JSON', 'das ist keine Sicherung', /kein.* gültige JSON/],
    [
      'fremde App',
      JSON.stringify({ app: 'andere-app', state: {} }),
      /keine Sicherung von Fence In Comms Training/,
    ],
    ['Liste', '[1,2]', /keine Sicherung von Fence In Comms Training/],
    ['ohne Fortschritt', JSON.stringify({ foo: 1 }), /kein Fortschritt/],
    ['leerer Zustand', JSON.stringify({ state: { x: 1 } }), /kein Fortschritt/],
  ])('lehnt ab: %s', (_, text, error) => {
    const r = parseImport(text, STORE_DEFAULTS)
    expect(r.ok).toBe(false)
    expect(!r.ok && r.error).toMatch(error)
  })

  it('benennt die Datei nach dem lokalen Datum', () => {
    expect(exportFilename(new Date(2026, 0, 5, 23, 30))).toBe(
      'fence-in-comms-training-fortschritt-2026-01-05.json',
    )
  })
})
