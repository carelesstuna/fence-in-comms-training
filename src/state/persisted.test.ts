import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { contentResult } from '../content'
import {
  applyLessonResult,
  EMPTY_PROGRESS,
  lessonState,
  moduleState,
  recordModulesDone,
  type ProgressState,
} from '../core/progress/progress'
import { applyReviews } from '../core/progress/review'
import { RENAMED_DRILLS } from '../core/released-ids'
import { APP_VERSION } from '../core/version'
import {
  BACKUP_KEY,
  changedPaths,
  cleanCallsignName,
  createSafeStorage,
  MAX_XP,
  migratePersisted,
  MIRROR_FORMAT,
  mirroredStore,
  mirrorSnapshot,
  newerStoredState,
  overwriteNewerState,
  readBackup,
  restoreFromMirror,
  setStorageBackend,
  restorePersisted,
  sanitizePersisted,
  STORE_KEY,
  STORE_VERSION,
  type KeyValueStore,
  type PersistedState,
} from './persisted'
import { DEFAULT_PROFILE, STORE_DEFAULTS, useApp } from './store'

/** localStorage-Ersatz für Tests. */
function fakeStore(
  initial: Record<string, string> = {},
): KeyValueStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

const card = {
  due: '2026-11-25T08:00:00.000Z',
  stability: 3.2,
  difficulty: 5.1,
  elapsed_days: 0,
  scheduled_days: 4,
  learning_steps: 0,
  reps: 1,
  lapses: 0,
  state: 2,
  last_review: '2026-11-21T08:00:00.000Z',
}

// Gespeicherte Stände, wie die jeweilige Version sie geschrieben hat
const v1 = {
  onboarded: true,
  profile: {
    sims: ['dcs', 'srs'],
    aircraft: ['f16'],
    randomCallsign: false,
    callsignName: 'Uzi',
    flightNum: 3,
  },
  progress: {
    xp: 120,
    lessons: { 'm1-l1': { completedAt: '2026-10-01T10:00:00.000Z', bestScore: 0.9, attempts: 2 } },
    placements: { m2: { at: '2026-10-02T10:00:00.000Z', score: 0.8, passed: true } },
    hangarSeen: ['comms-ladder'],
  },
}
const v2 = {
  ...v1,
  progress: {
    ...v1.progress,
    checkrides: {
      wingman: {
        at: '2026-10-03T10:00:00.000Z',
        score: 0.9,
        bestScore: 0.9,
        attempts: 1,
        passed: true,
        passedAt: '2026-10-03T10:00:00.000Z',
      },
    },
  },
}
const v3 = {
  ...v2,
  progress: {
    ...v2.progress,
    reviews: { 'd-radio-check': card },
    daily: { last: '2026-11-20', streak: 3, best: 5 },
  },
}
const v4 = {
  ...v3,
  progress: {
    ...v3.progress,
    daily: { ...v3.progress.daily, days: 9 },
    stats: { correctCalls: 40, cleanCalls: 30, silences: 4, tunes: 7, perfectScenarios: 2 },
    achievements: { 'first-call': { at: '2026-10-01T10:00:00.000Z' } },
  },
}

const load = (state: unknown, version: number) =>
  sanitizePersisted(migratePersisted(state, version, STORE_DEFAULTS), STORE_DEFAULTS)

describe('Migration v1 → v4', () => {
  it.each([
    [1, v1],
    [2, v2],
    [3, v3],
    [4, v4],
  ])('v%i: übernimmt alle Daten und ergänzt fehlende Felder', (version, stored) => {
    const { state, repaired } = load(stored, version)
    expect(repaired).toEqual([])
    expect(state).toMatchObject(stored)
    // Alle Felder der aktuellen Version sind da
    expect(Object.keys(state.progress).sort()).toEqual(Object.keys(EMPTY_PROGRESS).sort())
    expect(Object.keys(state.profile).sort()).toEqual(Object.keys(DEFAULT_PROFILE).sort())
  })

  it('füllt Felder aus späteren Versionen mit Standardwerten', () => {
    const { state } = load(v1, 1)
    expect(state.progress.checkrides).toEqual({})
    expect(state.progress.reviews).toEqual({})
    expect(state.progress.daily).toEqual(EMPTY_PROGRESS.daily)
    expect(state.progress.stats).toEqual(EMPTY_PROGRESS.stats)
    expect(state.progress.achievements).toEqual({})
    expect(load(v3, 3).state.progress.daily).toEqual({
      last: '2026-11-20',
      streak: 3,
      best: 5,
      days: 0,
    })
  })

  it('ist rein und lässt neuere Versionen und Nicht-Objekte unverändert', () => {
    const copy = structuredClone(v1)
    migratePersisted(copy, 1, STORE_DEFAULTS)
    expect(copy).toEqual(v1)
    expect(migratePersisted(v4, STORE_VERSION + 3, STORE_DEFAULTS)).toBe(v4)
    expect(migratePersisted(null, 1, STORE_DEFAULTS)).toBeNull()
    expect(migratePersisted('kaputt', 1, STORE_DEFAULTS)).toBe('kaputt')
  })

  it('überschreibt vorhandene Felder nicht', () => {
    const migrated = migratePersisted(v4, 1, STORE_DEFAULTS) as typeof v4
    expect(migrated.progress.checkrides).toEqual(v4.progress.checkrides)
    expect(migrated.progress.stats).toEqual(v4.progress.stats)
  })
})

describe('Kaputte oder manipulierte Daten', () => {
  it.each([undefined, null, 42, 'text', [], [1, 2]])('%j ergibt die Standardwerte', (input) => {
    expect(sanitizePersisted(input, STORE_DEFAULTS).state).toEqual(STORE_DEFAULTS)
  })

  it('ersetzt falsche Typen und verwirft ungültige Einträge', () => {
    const broken = {
      onboarded: 'ja',
      profile: {
        sims: ['dcs', 'xplane', 7],
        aircraft: 'f16',
        randomCallsign: 1,
        callsignName: null,
        flightNum: 42,
      },
      progress: {
        ...v4.progress,
        xp: 'viel',
        hangarSeen: 'comms-ladder',
        lessons: {
          ok: v4.progress.lessons['m1-l1'],
          kaputt: true,
          halb: { completedAt: 5, bestScore: 'x', attempts: -1 },
        },
        reviews: {
          gut: card,
          datum: { ...card, due: 'gestern' },
          leer: {},
          letzte: { ...card, last_review: 'nie' },
        },
        daily: { last: 'heute', streak: -2, best: 5, days: 'neun' },
        stats: { ...v4.progress.stats, tunes: 'sieben' },
        achievements: [],
      },
    }
    const { state, repaired } = sanitizePersisted(broken, STORE_DEFAULTS)
    expect(state.onboarded).toBe(false)
    expect(state.profile).toEqual({ ...DEFAULT_PROFILE, sims: ['dcs'] })
    expect(state.progress.xp).toBe(0)
    expect(state.progress.hangarSeen).toEqual([])
    expect(Object.keys(state.progress.lessons)).toEqual(['ok', 'halb'])
    expect(state.progress.lessons.halb).toEqual({ completedAt: '', bestScore: 0, attempts: 1 })
    expect(Object.keys(state.progress.reviews)).toEqual(['gut'])
    expect(state.progress.daily).toEqual({ streak: 0, best: 5, days: 0 })
    expect(state.progress.stats.tunes).toBe(0)
    expect(state.progress.achievements).toEqual({})
    expect(repaired).toEqual(
      expect.arrayContaining([
        'onboarded',
        'profile.sims',
        'profile.flightNum',
        'progress.xp',
        'progress.lessons.kaputt',
        'progress.reviews.datum',
      ]),
    )
  })

  it('verliert den früheren Sim „msfs“ im Profil still und behält die übrigen Sims', () => {
    const stored = { ...v4, profile: { ...v4.profile, sims: ['dcs', 'msfs'] } }
    const store = fakeStore()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    let restored: PersistedState | undefined
    expect(() => {
      restored = restorePersisted(stored, STORE_DEFAULTS, store)
    }).not.toThrow()
    expect(restored?.profile.sims).toEqual(['dcs'])
    // alles andere im Profil und im Fortschritt bleibt, wie es war
    expect(restored?.profile).toMatchObject({ ...v4.profile, sims: ['dcs'] })
    expect(restored?.progress).toMatchObject(v4.progress)
    // still: keine Sicherung und keine Warnung, es sind ja keine beschädigten Daten
    expect(readBackup(store)).toBeNull()
    expect(warn).not.toHaveBeenCalled()
    expect(sanitizePersisted(stored, STORE_DEFAULTS).repaired).toEqual([])
    warn.mockRestore()
  })

  it('„msfs“ als einziger Sim ergibt eine leere Liste; ein wirklich ungültiger Sim wird weiter gemeldet', () => {
    const only = { ...v4, profile: { ...v4.profile, sims: ['msfs'] } }
    const a = sanitizePersisted(only, STORE_DEFAULTS)
    expect(a.state.profile.sims).toEqual([])
    expect(a.repaired).toEqual([])
    const mixed = { ...v4, profile: { ...v4.profile, sims: ['dcs', 'msfs', 'xplane'] } }
    const b = sanitizePersisted(mixed, STORE_DEFAULTS)
    expect(b.state.profile.sims).toEqual(['dcs'])
    expect(b.repaired).toEqual(['profile.sims'])
  })

  it('behält unbekannte Felder in Profil und Fortschritt, nicht aber auf oberster Ebene', () => {
    const stored = {
      ...v4,
      setProfile: 5,
      profile: { ...v4.profile, theme: 'dunkel' },
      progress: { ...v4.progress, notizen: { a: 1 } },
    }
    const { state, repaired } = sanitizePersisted(stored, STORE_DEFAULTS)
    expect(repaired).toEqual([])
    expect(state.profile).toMatchObject({ theme: 'dunkel' })
    expect(state.progress).toMatchObject({ notizen: { a: 1 } })
    expect(state).not.toHaveProperty('setProfile')
  })

  it('übernimmt neue Felder aus den Standardwerten ohne eigenes Schema', () => {
    // Wie im Branch „Weg für Erfahrene“: compact im Profil, unlocked im Fortschritt;
    // dazu eine Sammlung, wie sie später dazukommen könnte
    const defaults = {
      ...STORE_DEFAULTS,
      profile: { ...DEFAULT_PROFILE, compact: false },
      progress: {
        ...EMPTY_PROGRESS,
        unlocked: [] as string[],
        notes: {} as Record<string, unknown>,
      },
    } as PersistedState
    // Ältere Stände ohne die Felder (v1 und v4) bekommen die Standardwerte
    for (const [stored, version] of [
      [v1, 1],
      [v4, 4],
    ] as const) {
      const r = sanitizePersisted(migratePersisted(stored, version, defaults), defaults)
      expect(r.repaired).toEqual([])
      expect(r.state.profile).toMatchObject({ compact: false })
      expect(r.state.progress).toMatchObject({ notes: {} })
      // unlocked füllt die Migration v6: die angefangenen Module (v1 hat die Einstufung ins alte Modul 2)
      expect(r.state.progress.unlocked).toEqual(['g1', 'g2', 'g4', 'e1'])
    }
    // Ohne Fortschritt in alten Modulen: der Standardwert
    const fresh = { ...v4, progress: { ...v4.progress, lessons: {}, placements: {} } }
    expect(
      sanitizePersisted(migratePersisted(fresh, 4, defaults), defaults).state.progress,
    ).toMatchObject({ unlocked: [], notes: {} })
    const stored = {
      ...v4,
      profile: { ...v4.profile, compact: true },
      progress: { ...v4.progress, unlocked: ['m3'], notes: { m3: { at: 'x' } } },
    }
    expect(sanitizePersisted(stored, defaults).state).toMatchObject(stored)
    const wrong = {
      ...v4,
      profile: { ...v4.profile, compact: 'ja' },
      progress: { ...v4.progress, unlocked: 'm3', notes: 'a' },
    }
    const fixed = sanitizePersisted(wrong, defaults)
    expect(fixed.state.profile).toMatchObject({ compact: false })
    expect(fixed.state.progress).toMatchObject({ unlocked: [], notes: {} })
    expect(fixed.repaired).toEqual(['profile.compact', 'progress.unlocked', 'progress.notes'])
  })

  it('nimmt die neuen Felder von Einstufungen an und prüft sie', () => {
    const at = '2026-11-21T10:00:00.000Z'
    const placements = {
      neu: { at, score: 0.9, passed: true, bestScore: 0.9, attempts: 2, passedAt: at },
      alt: { at, score: 0.8, passed: true },
      kaputt: { at, score: 0.5, passed: false, bestScore: 'gut', attempts: -1, passedAt: 3 },
    }
    const { state, repaired } = sanitizePersisted(
      { ...v4, progress: { ...v4.progress, placements } },
      STORE_DEFAULTS,
    )
    expect(state.progress.placements.neu).toEqual(placements.neu)
    expect(state.progress.placements.alt).toEqual(placements.alt)
    expect(state.progress.placements.kaputt).toMatchObject({ at, score: 0.5, passed: false })
    const kaputt: Record<string, unknown> = { ...state.progress.placements.kaputt }
    expect([kaputt.bestScore, kaputt.attempts, kaputt.passedAt]).toEqual([
      undefined,
      undefined,
      undefined,
    ])
    expect(repaired).toEqual([
      'progress.placements.kaputt.bestScore',
      'progress.placements.kaputt.attempts',
      'progress.placements.kaputt.passedAt',
    ])
  })

  it('Spracheinstellungen: ergänzt fehlende, ersetzt ungültige Werte', () => {
    const older = sanitizePersisted(v4, STORE_DEFAULTS)
    expect(older.state.profile.speech).toEqual(DEFAULT_PROFILE.speech)
    const { state, repaired } = sanitizePersisted(
      {
        ...v4,
        profile: {
          ...v4.profile,
          speech: {
            input: 'speak',
            pttKey: 'KeyT',
            pttMode: 'fliegen',
            micId: 'abc',
            micFilters: 'ja',
            gpu: true,
          },
        },
      },
      STORE_DEFAULTS,
    )
    expect(state.profile.speech).toMatchObject({
      input: 'speak',
      pttKey: 'KeyT',
      pttMode: 'hold',
      micId: 'abc',
      micFilters: false,
      gpu: true,
      squelch: true,
    })
    expect(repaired).toEqual(['profile.speech.pttMode', 'profile.speech.micFilters'])
  })

  it('Aufwärmen und Kurz-Check: ältere Profile haben beides an, ungültige Werte werden ersetzt', () => {
    expect(DEFAULT_PROFILE.practicePages).toBe(true)
    const older = sanitizePersisted(v4, STORE_DEFAULTS)
    expect(older.state.profile.practicePages).toBe(true)
    expect(older.repaired).toEqual([])
    const off = sanitizePersisted(
      { ...v4, profile: { ...v4.profile, practicePages: false } },
      STORE_DEFAULTS,
    )
    expect(off.state.profile.practicePages).toBe(false)
    const wrong = sanitizePersisted(
      { ...v4, profile: { ...v4.profile, practicePages: 'aus' } },
      STORE_DEFAULTS,
    )
    expect(wrong.state.profile.practicePages).toBe(true)
    expect(wrong.repaired).toEqual(['profile.practicePages'])
  })

  it('Phraseologie: ältere Profile bekommen „Immer US“, ungültige Werte werden ersetzt', () => {
    expect(DEFAULT_PROFILE.phraseology).toBe('us')
    for (const [version, stored] of [
      [1, v1],
      [4, v4],
    ] as const) {
      const { state, repaired } = load(stored, version)
      expect(state.profile.phraseology).toBe('us')
      expect(repaired).toEqual([])
    }
    const map = sanitizePersisted(
      { ...v4, profile: { ...v4.profile, phraseology: 'map' } },
      STORE_DEFAULTS,
    )
    expect(map.state.profile.phraseology).toBe('map')
    expect(map.repaired).toEqual([])
    const bad = sanitizePersisted(
      { ...v4, profile: { ...v4.profile, phraseology: 'icao' } },
      STORE_DEFAULTS,
    )
    expect(bad.state.profile.phraseology).toBe('us')
    expect(bad.repaired).toEqual(['profile.phraseology'])
  })

  it('Schwierigkeit der Funkübungen: „Text immer gleich zeigen“ wird zu „Einfach“, sonst gilt der Standard', () => {
    expect(DEFAULT_PROFILE.audio.difficulty).toBe('medium')
    // Hörprofil von 0.5.0: ohne Schwierigkeit, mit „Text immer gleich zeigen“
    const audio = (a: Record<string, unknown>) => ({
      ...v4,
      profile: {
        ...v4.profile,
        audio: { enabled: true, volume: 0.8, tempo: 1, noise: 'realistic', autoplay: true, ...a },
      },
    })
    const always = sanitizePersisted(audio({ alwaysText: true }), STORE_DEFAULTS)
    expect(always.state.profile.audio.difficulty).toBe('easy')
    expect(always.repaired).toEqual([])
    expect(
      sanitizePersisted(audio({ alwaysText: false }), STORE_DEFAULTS).state.profile.audio
        .difficulty,
    ).toBe('medium')
    // Einmal gewählt, gilt die Wahl – auch wenn das alte Feld noch dasteht
    expect(
      sanitizePersisted(audio({ alwaysText: true, difficulty: 'hard' }), STORE_DEFAULTS).state
        .profile.audio.difficulty,
    ).toBe('hard')
    const bad = sanitizePersisted(audio({ difficulty: 'extrem' }), STORE_DEFAULTS)
    expect(bad.state.profile.audio.difficulty).toBe('medium')
    expect(bad.repaired).toEqual(['profile.audio.difficulty'])
  })

  it('lässt __proto__-Schlüssel nicht durch', () => {
    const stored = JSON.parse(
      '{"progress":{"lessons":{"__proto__":{"completedAt":"","bestScore":1,"attempts":1}}}}',
    )
    const { state } = sanitizePersisted(stored, STORE_DEFAULTS)
    expect(Object.getPrototypeOf(state.progress.lessons)).toBe(Object.prototype)
    expect(Object.keys(state.progress.lessons)).toEqual([])
  })
})

describe('Datei-Spiegel (Desktop-App)', () => {
  const state = JSON.stringify({ state: { onboarded: true }, version: STORE_VERSION })

  it('spiegelt Stand und Sicherung unverändert als Text', () => {
    const s = fakeStore({ [STORE_KEY]: state, [BACKUP_KEY]: 'alt', anderes: 'x' })
    const file = JSON.parse(mirrorSnapshot(s, new Date('2026-11-21T12:00:00Z')))
    expect(file).toEqual({
      format: MIRROR_FORMAT,
      version: 1,
      savedAt: '2026-11-21T12:00:00.000Z',
      data: { [STORE_KEY]: state, [BACKUP_KEY]: 'alt' },
    })
  })

  it('holt den Stand zurück, wenn der Browser-Speicher leer ist', () => {
    const file = mirrorSnapshot(fakeStore({ [STORE_KEY]: state, [BACKUP_KEY]: 'alt' }))
    const empty = fakeStore()
    expect(restoreFromMirror(empty, file)).toBe(true)
    expect(empty.data.get(STORE_KEY)).toBe(state)
    expect(empty.data.get(BACKUP_KEY)).toBe('alt')
  })

  it('überschreibt nie einen vorhandenen Stand und ignoriert kaputte Dateien', () => {
    const file = mirrorSnapshot(fakeStore({ [STORE_KEY]: state }))
    const filled = fakeStore({ [STORE_KEY]: 'neuer' })
    expect(restoreFromMirror(filled, file)).toBe(false)
    expect(filled.data.get(STORE_KEY)).toBe('neuer')
    for (const bad of [
      null,
      '',
      '{kaputt',
      '{"format":"anders","data":{}}',
      `{"format":"${MIRROR_FORMAT}","data":{"${STORE_KEY}":3}}`,
    ]) {
      const s = fakeStore()
      expect(restoreFromMirror(s, bad)).toBe(false)
      expect(s.data.size).toBe(0)
    }
  })

  it('meldet nur Änderungen an gespiegelten Schlüsseln', () => {
    const base = fakeStore()
    let changes = 0
    const s = mirroredStore(base, () => changes++)
    s.setItem(STORE_KEY, state)
    s.setItem('etwas-anderes', '1')
    s.removeItem(BACKUP_KEY)
    expect(changes).toBe(2)
    expect(s.getItem(STORE_KEY)).toBe(state)
  })

  it('der Store schreibt über den eingesetzten Speicher', () => {
    const base = fakeStore()
    let changes = 0
    setStorageBackend(mirroredStore(base, () => changes++))
    try {
      createSafeStorage().setItem(STORE_KEY, { state: STORE_DEFAULTS, version: STORE_VERSION })
      expect(base.data.has(STORE_KEY)).toBe(true)
      expect(changes).toBe(1)
    } finally {
      setStorageBackend(null)
    }
  })
})

describe('changedPaths', () => {
  it('meldet ersetzte und entfernte Werte, aber keine ergänzten', () => {
    expect(changedPaths({ a: 1 }, { a: 1, b: 2 })).toEqual([])
    expect(changedPaths({ a: 1, b: { c: 'x' } }, { a: 2, b: {} })).toEqual(['a', 'b.c'])
    expect(changedPaths({ l: [1, 2] }, { l: [1] })).toEqual(['l'])
    expect(changedPaths(5, {})).toEqual(['(alles)'])
  })
})

describe('Speicher und Sicherung', () => {
  it('sichert ungültiges JSON und startet frisch', () => {
    const store = fakeStore({ [STORE_KEY]: '{"state": {kaputt' })
    expect(createSafeStorage(() => store).getItem(STORE_KEY)).toBeNull()
    const backup = readBackup(store)
    expect(backup?.raw).toBe('{"state": {kaputt')
    expect(backup?.reason).toMatch(/kein gültiges JSON/)
  })

  it('sichert ein unbekanntes Format', () => {
    const store = fakeStore({ [STORE_KEY]: '[1,2,3]' })
    expect(createSafeStorage(() => store).getItem(STORE_KEY)).toBeNull()
    expect(readBackup(store)?.raw).toBe('[1,2,3]')
  })

  it('liest gültige Daten der aktuellen Version ohne Sicherung', () => {
    const store = fakeStore({ [STORE_KEY]: JSON.stringify({ state: v4, version: STORE_VERSION }) })
    expect(createSafeStorage(() => store).getItem(STORE_KEY)).toEqual({
      state: v4,
      version: STORE_VERSION,
    })
    expect(store.data.has(BACKUP_KEY)).toBe(false)
  })

  it('sichert einen Stand einer anderen Version vor der Migration – einmal', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const raw = JSON.stringify({ state: v4, version: 4 })
      const store = fakeStore({ [STORE_KEY]: raw })
      const storage = createSafeStorage(() => store)
      expect(storage.getItem(STORE_KEY)).toEqual({ state: v4, version: 4 })
      const first = readBackup(store)
      expect(first?.raw).toBe(raw)
      expect(first?.reason).toBe(
        `Gespeicherter Stand von Version 4 vor der Umstellung auf Version ${STORE_VERSION}`,
      )
      // Noch einmal gelesen: dieselbe Sicherung, keine zweite Meldung
      storage.getItem(STORE_KEY)
      expect(readBackup(store)).toEqual(first)
      expect(warn).toHaveBeenCalledTimes(1)
      // Ein Stand aus einer neueren Version wird nicht gesichert: Er bleibt, wie er ist (nur lesen)
      const newer = JSON.stringify({ state: v4, version: STORE_VERSION + 1 })
      store.data.set(STORE_KEY, newer)
      storage.getItem(STORE_KEY)
      expect(readBackup(store)).toEqual(first)
      expect(newerStoredState()).toEqual({ version: STORE_VERSION + 1 })
      storage.getItem(STORE_KEY)
      store.data.set(STORE_KEY, raw)
      storage.getItem(STORE_KEY)
      expect(newerStoredState()).toBeNull()
    } finally {
      warn.mockRestore()
    }
  })

  it('übersteht einen vollen oder gesperrten Speicher', () => {
    const full: KeyValueStore = {
      getItem: () => {
        throw new Error('gesperrt')
      },
      setItem: () => {
        throw new DOMException('voll', 'QuotaExceededError')
      },
      removeItem: () => {},
    }
    const storage = createSafeStorage(() => full)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(storage.getItem(STORE_KEY)).toBeNull()
    expect(() => storage.setItem(STORE_KEY, { state: STORE_DEFAULTS, version: 4 })).not.toThrow()
    warn.mockRestore()
  })

  it('sichert vor einer Reparatur, aber nicht bei sauberen Daten und nicht doppelt', () => {
    const store = fakeStore()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    restorePersisted(v4, STORE_DEFAULTS, store)
    expect(readBackup(store)).toBeNull()
    const broken = { ...v4, progress: { ...v4.progress, hangarSeen: 'x' } }
    restorePersisted(broken, STORE_DEFAULTS, store)
    const first = readBackup(store)
    expect(JSON.parse(first!.raw)).toEqual({ state: broken, version: STORE_VERSION })
    expect(first!.reason).toMatch(/progress\.hangarSeen/)
    restorePersisted(broken, STORE_DEFAULTS, store)
    expect(readBackup(store)).toEqual(first)
    warn.mockRestore()
  })
})

describe('Store lädt gespeicherte Stände', () => {
  let store: ReturnType<typeof fakeStore>
  beforeEach(() => {
    store = fakeStore()
    vi.stubGlobal('localStorage', store)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    useApp.getState().resetAll()
  })

  const rehydrate = async (raw: string) => {
    store.data.set(STORE_KEY, raw)
    await useApp.persist.rehydrate()
    return useApp.getState()
  }

  it('startet bei ungültigem JSON frisch und behält eine Sicherung', async () => {
    const s = await rehydrate('{kaputt')
    expect(s.onboarded).toBe(false)
    expect(s.progress).toEqual(EMPTY_PROGRESS)
    expect(readBackup(store)?.raw).toBe('{kaputt')
    // Der nächste Speichervorgang schreibt wieder gültige Daten
    s.setProfile({ flightNum: 2 })
    expect(JSON.parse(store.data.get(STORE_KEY)!).state.profile.flightNum).toBe(2)
  })

  it.each([
    [1, v1],
    [3, v3],
  ])(
    'migriert einen Stand von v%i und speichert ihn als aktuelle Version – das Original bleibt gesichert',
    async (version, stored) => {
      const raw = JSON.stringify({ state: stored, version })
      const s = await rehydrate(raw)
      expect(s.onboarded).toBe(true)
      // Neue Felder kommen aus den Standardwerten dazu, alles Gespeicherte bleibt
      expect(s.profile).toEqual({ ...DEFAULT_PROFILE, ...stored.profile })
      expect(s.progress).toMatchObject(stored.progress)
      expect(Object.keys(s.progress).sort()).toEqual(Object.keys(EMPTY_PROGRESS).sort())
      expect(s.progress.stats).toEqual(EMPTY_PROGRESS.stats)
      expect(JSON.parse(store.data.get(STORE_KEY)!).version).toBe(STORE_VERSION)
      expect(readBackup(store)?.raw).toBe(raw)
    },
  )

  it('migriert und repariert einen alten Stand: Die Sicherung bleibt das Original von vor der Migration', async () => {
    const broken = { ...v4, progress: { ...v4.progress, hangarSeen: 7 } }
    const raw = JSON.stringify({ state: broken, version: 4 })
    const s = await rehydrate(raw)
    expect(s.progress.hangarSeen).toEqual([])
    expect(JSON.parse(store.data.get(STORE_KEY)!).version).toBe(STORE_VERSION)
    expect(readBackup(store)?.raw).toBe(raw)
  })

  it('repariert kaputte Daten derselben Version und sichert das Original', async () => {
    const broken = {
      ...v4,
      progress: { ...v4.progress, hangarSeen: 7, reviews: { a: { ...card, due: 'bald' } } },
    }
    const s = await rehydrate(JSON.stringify({ state: broken, version: STORE_VERSION }))
    expect(s.progress.hangarSeen).toEqual([])
    expect(s.progress.reviews).toEqual({})
    expect(s.progress.lessons).toEqual(v4.progress.lessons)
    expect(JSON.parse(readBackup(store)!.raw).state).toEqual(broken)
  })

  it('lässt gespeicherte Daten keine Aktionen überschreiben', async () => {
    const s = await rehydrate(
      JSON.stringify({ state: { ...v4, setProfile: 5, resetAll: null }, version: 4 }),
    )
    expect(typeof s.setProfile).toBe('function')
    expect(typeof s.resetAll).toBe('function')
  })

  it('übernimmt einen Import samt Profil', () => {
    useApp.getState().importState({
      onboarded: true,
      profile: v4.profile as PersistedState['profile'],
      progress: load(v4, 4).state.progress,
    })
    const s = useApp.getState()
    expect(s.onboarded).toBe(true)
    expect(s.profile.callsignName).toBe('Uzi')
    expect(s.progress.xp).toBe(120)
    const saved = JSON.parse(store.data.get(STORE_KEY)!).state.progress
    expect(saved.lessons).toMatchObject(v4.progress.lessons)
    // Die Einstufung ins alte Modul 2 (v1) bringt seit v6 dessen Lektionen mit – ohne XP
    expect(saved.lessons['m2-l10']).toMatchObject({ attempts: 0 })
  })
})

describe('Migration v5 → v6 (Lehrplan nach Flugschul-Logik)', () => {
  const index = contentResult.index!
  /** Lektionen der alten Module 1 und 2 (0.3.0). */
  const OLD = {
    m1: ['m1-l1', 'm1-l2', 'm1-l3', 'm1-l4', 'm1-l7', 'm1-l5', 'm1-l6'],
    m2: ['m2-l1', 'm2-l2', 'm2-l3', 'm2-l4', 'm2-l5', 'm2-l6', 'm2-l7', 'm2-l8', 'm2-l10', 'm2-l9'],
  }
  const at = '2026-11-10T10:00:00.000Z'
  const played = { completedAt: '2026-11-01T10:00:00.000Z', bestScore: 0.9, attempts: 2 }
  const passed = { at, score: 0.9, bestScore: 0.9, attempts: 1, passed: true, passedAt: at }
  const v5 = {
    ...v4,
    progress: {
      ...v4.progress,
      xp: 2300,
      // Altes Modul 1 per Einstufung, Modul 4 per Prüfung, Modul 3 über alle Lektionen (modulesDone),
      // Modul 5 nur angefangen, Modul 2 durchgefallen
      lessons: { 'm1-l1': played, 'm3-l1': played, 'm3-l7': played, 'm5-l1': played },
      placements: {
        m1: { at, score: 0.9, passed: true, passedAt: at },
        m2: { at, score: 0.4, passed: false },
      },
      exams: { m4: passed },
      modulesDone: ['m3'],
      unlocked: ['m2', 'm3', 'm5', 'track-w', 'track-c'],
      memory: { 'm1-l2-memory': 4 },
      achievements: { 'erste-lektion': { at }, grundausbildung: { at } },
    },
  }
  const migrate = (state: unknown) => load(state, 5)

  it('ergänzt die Lektionen erledigter alter Module – ohne XP, gespielte bleiben, wie sie sind', () => {
    const { state, repaired } = migrate(v5)
    expect(repaired).toEqual([])
    const lessons = state.progress.lessons
    for (const id of ['m1-l1', 'm1-l2', 'm1-l3', 'm1-l4', 'm1-l5', 'm1-l6', 'm1-l7'])
      expect(lessons[id], id).toBeDefined()
    for (const id of ['m3-l2', 'm3-l3', 'm3-l4', 'm3-l5', 'm3-l6'])
      expect(lessons[id], id).toBeDefined()
    for (const id of ['m4-l1', 'm4-l2', 'm4-l3', 'm4-l4', 'm4-l5', 'm4-l6', 'm4-l7'])
      expect(lessons[id], id).toBeDefined()
    // Ergänzt: nie gespielt, Datum der Einstufung bzw. Prüfung, sonst der letzten Lektion
    expect(lessons['m1-l2']).toEqual({ completedAt: at, bestScore: 0, attempts: 0 })
    expect(lessons['m4-l3']).toEqual({ completedAt: at, bestScore: 0, attempts: 0 })
    expect(lessons['m3-l2']).toEqual({ completedAt: played.completedAt, bestScore: 0, attempts: 0 })
    // Gespielte Lektionen bleiben unverändert
    expect(lessons['m1-l1']).toEqual(played)
    expect(lessons['m3-l1']).toEqual(played)
    // Nicht erledigte alte Module (2 durchgefallen, 5 nur angefangen) bringen nichts mit
    expect(lessons['m2-l1']).toBeUndefined()
    expect(lessons['m5-l2']).toBeUndefined()
    expect(Object.keys(lessons)).toHaveLength(4 + 6 + 5 + 7)
  })

  it('XP, Checkrides, Abzeichen, Karten, Merk-Übungen und alte Einträge bleiben', () => {
    const { progress } = migrate(v5).state
    expect(progress.xp).toBe(2300)
    expect(progress.checkrides).toEqual(v4.progress.checkrides)
    expect(progress.achievements).toEqual(v5.progress.achievements)
    expect(progress.reviews).toEqual(v4.progress.reviews)
    expect(progress.memory).toEqual(v5.progress.memory)
    expect(progress.stats).toEqual(v4.progress.stats)
    // Verlauf der alten Module bleibt stehen – als neue Module zählen sie nicht
    expect(progress.placements).toEqual(v5.progress.placements)
    expect(progress.exams).toEqual(v5.progress.exams)
    expect(progress.modulesDone).toEqual(['m3'])
  })

  it('übersetzt Freischaltungen in die neuen Module und lässt offen, was vorher offen war', () => {
    // m5 öffnet die Grundausbildung bis Modul 4 und E1; dazu g1 und g3, deren Lektionen vorher spielbar waren (Modul 1–5
    // waren alle offen). Die Spuren waren zu (Modul 2 und 5 nicht erledigt), ihre Freischaltung wandert trotzdem mit.
    const { progress } = migrate(v5).state
    expect(progress.unlocked).toEqual(['g2', 'g4', 'e1', 'z-warbirds', 'e3', 'g1', 'g3'])
    expect(progress.openedByUpdate).toEqual(progress.unlocked)
    const all = {
      ...v5,
      progress: {
        ...v5.progress,
        unlocked: ['m1', 'm2', 'm3', 'm4', 'm5', 'track-c', 'track-w', 'g1'],
      },
    }
    const p = migrate(all).state.progress
    expect(p.unlocked).toEqual(['g1', 'g2', 'g4', 'e1', 'e3', 'z-warbirds', 'g3'])
    // Was schon so im Stand stand (g1), hat nicht die Migration geöffnet
    expect(p.openedByUpdate).toEqual(['g2', 'g4', 'e1', 'e3', 'z-warbirds', 'g3'])
    // Ohne das Feld: nur die vorher offenen, nicht erledigten Module
    const without: Record<string, unknown> = { ...v5.progress }
    delete without.unlocked
    expect(migrate({ ...v5, progress: without }).state.progress.unlocked).toEqual([
      'g1',
      'g2',
      'g3',
      'g4',
      'e1',
    ])
    // Ganz ohne Fortschritt im alten Lehrplan bleibt es leer – wer nie angefangen hat, beginnt vorn
    const nothing = migrate({
      ...v5,
      progress: { ...without, lessons: {}, placements: {}, exams: {}, modulesDone: [] },
    }).state.progress
    expect(nothing.unlocked).toEqual([])
    expect(nothing.openedByUpdate).toEqual([])
  })

  /** Lektionen der alten Module, wie 0.3.0 sie hatte. */
  const OLD_ALL = {
    ...OLD,
    m3: ['m3-l1', 'm3-l2', 'm3-l3', 'm3-l4', 'm3-l5', 'm3-l6', 'm3-l7'],
    m4: ['m4-l1', 'm4-l2', 'm4-l3', 'm4-l4', 'm4-l5', 'm4-l7', 'm4-l6'],
    m5: ['m5-l1', 'm5-l2', 'm5-l3', 'm5-l4', 'm5-l5', 'm5-l6'],
    'track-c': [
      'track-c-l1',
      'track-c-l2',
      'track-c-l3',
      'track-c-l4',
      'track-c-l5',
      'track-c-l6',
      'track-c-l7',
      'track-c-l8',
    ],
    'track-w': ['w-l1', 'w-l2', 'w-l3'],
  }
  const oldLessons = (...modules: (keyof typeof OLD_ALL)[]) => modules.flatMap((m) => OLD_ALL[m])
  /** Lektionen aus der Liste, die nach der Migration gesperrt sind. */
  const lockedOf = (p: ProgressState, ids: string[]) =>
    ids.filter((id) => lessonState(index, recordModulesDone(index, p), id) === 'locked')

  it('nur die Einstufung ins alte Modul 3: Modul 1–4 waren offen – ihre Lektionen bleiben es', () => {
    const stored = {
      ...v5,
      progress: {
        ...EMPTY_PROGRESS,
        placements: { m3: { at, score: 0.9, passed: true, passedAt: at } },
      },
    }
    const { progress } = migrate(stored).state
    // Alles aus den alten Modulen 1–4 bleibt spielbar – auch Rufzeichen (G4) und fence in/out (E1)
    expect(lockedOf(progress, oldLessons('m1', 'm2', 'm3', 'm4'))).toEqual([])
    expect(progress.unlocked).toEqual(['g1', 'g2', 'g3', 'g4', 'e1'])
    expect(progress.openedByUpdate).toEqual(progress.unlocked)
    for (const id of ['g1', 'g2', 'g3', 'g4', 'e1'])
      expect(moduleState(index, progress, id), id).toBe('available')
    // Was vorher zu war (Modul 5 erst nach Modul 4, die Spuren nach dem Kern), bleibt zu – soweit es nicht in E1 liegt
    expect(lockedOf(progress, [...OLD_ALL['track-c'], ...OLD_ALL['track-w']])).toEqual([
      ...OLD_ALL['track-c'],
      ...OLD_ALL['track-w'],
    ])
    expect(moduleState(index, progress, 'e3')).toBe('locked')
    expect(moduleState(index, progress, 'z-warbirds')).toBe('locked')
    // Die Einstufung bringt die Lektionen des alten Moduls 3 mit
    expect(progress.lessons['m3-l1']).toEqual({ completedAt: at, bestScore: 0, attempts: 0 })
  })

  it.each([
    ['m3', ['m1', 'm2', 'm3'], ['g2', 'g1', 'g3', 'g4', 'e1']],
    ['m4', ['m1', 'm2', 'm3', 'm4'], ['g4', 'e1', 'g1', 'g2', 'g3']],
  ] as const)(
    'alte Freischaltung „Direkt zu Modul %s“: die Lektionen der Module davor bleiben spielbar',
    (id, open, unlocked) => {
      const stored = { ...v5, progress: { ...EMPTY_PROGRESS, unlocked: [id] } }
      const { progress } = migrate(stored).state
      expect(lockedOf(progress, oldLessons(...open))).toEqual([])
      expect(progress.unlocked).toEqual(unlocked)
      // Wie früher ist damit nichts erledigt
      expect(progress.lessons).toEqual({})
    },
  )

  it('m4 wird zu g4 und E1 – fence in/out (m4-l3) für den Wingman-Checkride bleibt erreichbar', () => {
    const { progress } = migrate({ ...v5, progress: { ...EMPTY_PROGRESS, unlocked: ['m4'] } }).state
    expect(progress.unlocked.slice(0, 2)).toEqual(['g4', 'e1'])
    expect(lessonState(index, progress, 'm4-l3')).toBe('available')
  })

  it('kaputte Lektionen ersetzt die Migration nicht – die Prüfung danach repariert und sichert sie', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      // Keine Sammlung: bleibt für die Prüfung, die sie mit Sicherung ersetzt
      const notRecord = { ...v5, progress: { ...v5.progress, lessons: 'kaputt' } }
      const migrated = migratePersisted(notRecord, 5, STORE_DEFAULTS) as {
        progress: Record<string, unknown>
      }
      expect(migrated.progress.lessons).toBe('kaputt')
      const store = fakeStore()
      const restored = restorePersisted(migrated, STORE_DEFAULTS, store)
      expect(restored.progress.lessons).toEqual({})
      expect(readBackup(store)?.reason).toMatch(/progress\.lessons/)
      expect(JSON.parse(readBackup(store)!.raw).state.progress.lessons).toBe('kaputt')
      // Ein kaputter Eintrag in einem erledigten alten Modul bleibt kaputt (wird nicht still ergänzt) …
      const brokenEntry = {
        ...v5,
        progress: { ...v5.progress, lessons: { ...v5.progress.lessons, 'm1-l2': true } },
      }
      const m = migratePersisted(brokenEntry, 5, STORE_DEFAULTS) as {
        progress: { lessons: Record<string, unknown> }
      }
      expect(m.progress.lessons['m1-l2']).toBe(true)
      // … die übrigen Lektionen des Moduls ergänzt sie wie immer
      expect(m.progress.lessons['m1-l3']).toMatchObject({ attempts: 0 })
      const store2 = fakeStore()
      restorePersisted(m, STORE_DEFAULTS, store2)
      expect(readBackup(store2)?.reason).toMatch(/progress\.lessons\.m1-l2/)
    } finally {
      warn.mockRestore()
    }
  })

  it('ergänzte Lektionen bringen beim ersten echten Spielen die vollen XP', () => {
    const { progress } = migrate(v5).state
    expect(progress.lessons['m1-l2']).toMatchObject({ attempts: 0 })
    const lesson = index.lessons.get('m1-l2')!
    const first = applyLessonResult(index, progress, 'm1-l2', 1)
    expect(first.xpGained).toBe(lesson.xp)
    // Seit wann erledigt, bleibt
    expect(first.progress.lessons['m1-l2']).toEqual({ completedAt: at, bestScore: 1, attempts: 1 })
    // Danach zählt es als Wiederholung
    expect(applyLessonResult(index, first.progress, 'm1-l2', 1).xpGained).toBe(
      Math.round(lesson.xp * 0.2),
    )
  })

  it('altes Modul 1 und 2 fertig, m3-l7 nicht: Modul 2 bleibt offen, obwohl Modul 1 jetzt die Platzrunde enthält', () => {
    const lessons = Object.fromEntries([...OLD.m1, ...OLD.m2].map((id) => [id, played]))
    const stored = {
      ...v5,
      progress: { ...EMPTY_PROGRESS, xp: 800, lessons, modulesDone: ['m1', 'm2'] },
    }
    const { progress } = migrate(stored).state
    expect(progress.xp).toBe(800)
    const p = recordModulesDone(index, progress)
    // Modul 1 fehlt die Platzrunde ohne Tower …
    expect(moduleState(index, p, 'g1')).toBe('available')
    expect(lessonState(index, p, 'm3-l7')).toBe('available')
    // … Modul 2 (darin u. a. Roger und Wilco, Readback, Karten) ist trotzdem offen
    expect(progress.unlocked).toContain('g2')
    expect(moduleState(index, p, 'g2')).toBe('available')
    // Modul 3 hat neue Lektionen (Notruf, verirrt, Funkausfall, Notlandung, Anderen helfen): offen, Guard (m2-l3) bleibt erledigt
    expect(moduleState(index, p, 'g3')).toBe('available')
    expect(lessonState(index, p, 'm2-l3')).toBe('done')
    // Rufzeichen (m1-l4) und Funkgeräte (m2-l1) liegen jetzt in Modul 4, Bullseye (m2-l10) in E1: auch die bleiben offen –
    // ebenso Warbirds (Spur W ging nach Modul 2 auf)
    expect(progress.unlocked).toEqual(['g1', 'g2', 'g4', 'z-warbirds', 'e1'])
    expect(moduleState(index, p, 'g4')).toBe('available')
    expect(moduleState(index, p, 'e1')).toBe('available')
    expect(moduleState(index, p, 'z-warbirds')).toBe('available')
    expect(lockedOf(progress, oldLessons('m1', 'm2', 'm3', 'track-w'))).toEqual([])
  })

  it('früher „Direkt zu Modul 5“: Modul 1–4 und E1 bleiben offen', () => {
    const stored = { ...v5, progress: { ...EMPTY_PROGRESS, unlocked: ['m5'] } }
    const { progress } = migrate(stored).state
    expect(progress.unlocked).toEqual(['g4', 'e1', 'g1', 'g2', 'g3'])
    expect(lockedOf(progress, oldLessons('m1', 'm2', 'm3', 'm4', 'm5'))).toEqual([])
    for (const id of ['g1', 'g2', 'g3', 'g4', 'e1'])
      expect(moduleState(index, progress, id), id).toBe('available')
    // Was danach empfohlen ist, bleibt zu – nichts ist erledigt
    expect(moduleState(index, progress, 'e3')).toBe('locked')
    expect(moduleState(index, progress, 'z-warbirds')).toBe('locked')
  })

  it('ist rein und lässt v6-Stände bis auf die Felder späterer Versionen in Ruhe', () => {
    const copy = structuredClone(v5)
    migratePersisted(copy, 5, STORE_DEFAULTS)
    expect(copy).toEqual(v5)
    // Ab v6 kommt nur noch die Liste „Zum Nacharbeiten“ (v7) dazu
    expect(migratePersisted(v5, 6, STORE_DEFAULTS)).toEqual({
      ...v5,
      progress: { ...v5.progress, mistakes: {} },
    })
    expect(migratePersisted(v5, STORE_VERSION, STORE_DEFAULTS)).toBe(v5)
  })

  it('läuft auch für ältere Stände (v1: Einstufung ins alte Modul 2)', () => {
    const { progress } = load(v1, 1).state
    expect(progress.lessons['m2-l1']).toEqual({
      completedAt: v1.progress.placements.m2.at,
      bestScore: 0,
      attempts: 0,
    })
    expect(progress.lessons['m2-l10']).toBeDefined()
    expect(progress.lessons['m1-l1']).toEqual(v1.progress.lessons['m1-l1'])
  })

  it('der Store lädt einen v5-Stand und speichert ihn als aktuelle Version', async () => {
    const store = fakeStore({ [STORE_KEY]: JSON.stringify({ state: v5, version: 5 }) })
    vi.stubGlobal('localStorage', store)
    try {
      await useApp.persist.rehydrate()
      const s = useApp.getState()
      expect(s.progress.xp).toBe(2300)
      expect(s.progress.lessons['m4-l6']).toMatchObject({ attempts: 0 })
      expect(s.progress.unlocked).toEqual(['g2', 'g4', 'e1', 'z-warbirds', 'e3', 'g1', 'g3'])
      expect(s.progress.openedByUpdate).toEqual(s.progress.unlocked)
      s.setProfile({ flightNum: 2 })
      expect(JSON.parse(store.data.get(STORE_KEY)!).version).toBe(STORE_VERSION)
      expect(STORE_VERSION).toBe(7)
    } finally {
      vi.unstubAllGlobals()
      useApp.getState().resetAll()
    }
  })
})

describe('Migration v6 → v7 (Zum Nacharbeiten)', () => {
  const at = '2026-11-20T10:00:00.000Z'
  const v6 = {
    ...v4,
    progress: {
      ...v4.progress,
      memory: { 'm1-l2-memory': 4 },
      modulesDone: ['g3'],
      unlocked: ['g2'],
      openedByUpdate: ['g2'],
    },
  }

  it('ergänzt eine leere Liste und lässt alles andere, wie es war', () => {
    const { state, repaired } = load(v6, 6)
    expect(repaired).toEqual([])
    expect(state.progress.mistakes).toEqual({})
    expect(state).toMatchObject(v6)
    expect(Object.keys(state.progress).sort()).toEqual(Object.keys(EMPTY_PROGRESS).sort())
  })

  it('ist rein und überschreibt eine vorhandene Liste nicht', () => {
    const copy = structuredClone(v6)
    migratePersisted(copy, 6, STORE_DEFAULTS)
    expect(copy).toEqual(v6)
    const withList = {
      ...v6,
      progress: { ...v6.progress, mistakes: { 'd-radio-check': { lesson: 'm1-l1', at } } },
    }
    expect(
      (migratePersisted(withList, 6, STORE_DEFAULTS) as typeof withList).progress.mistakes,
    ).toEqual(withList.progress.mistakes)
  })

  it('prüft die Einträge: kaputte Felder werden ersetzt, Nicht-Objekte verworfen', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const broken = {
        ...v6,
        progress: {
          ...v6.progress,
          mistakes: {
            ok: { lesson: 'm1-l1', at },
            'ohne-lektion': { at },
            'kaputtes-datum': { lesson: 3, at: 5 },
            weg: 'falsch',
          },
        },
      }
      const store = fakeStore()
      const s = restorePersisted(
        migratePersisted(broken, STORE_VERSION, STORE_DEFAULTS),
        STORE_DEFAULTS,
        store,
      )
      expect(s.progress.mistakes).toEqual({
        ok: { lesson: 'm1-l1', at },
        'ohne-lektion': { at },
        'kaputtes-datum': { at: '' },
      })
      expect(readBackup(store)?.reason).toMatch(/progress\.mistakes/)
      // Ist es gar keine Sammlung, bleibt eine leere Liste
      expect(
        restorePersisted(
          { ...v6, progress: { ...v6.progress, mistakes: [1] } },
          STORE_DEFAULTS,
          fakeStore(),
        ).progress.mistakes,
      ).toEqual({})
    } finally {
      warn.mockRestore()
    }
  })

  it('der Store lädt einen v6-Stand und speichert ihn als v7 – das Original bleibt gesichert', async () => {
    const raw = JSON.stringify({ state: v6, version: 6 })
    const store = fakeStore({ [STORE_KEY]: raw })
    vi.stubGlobal('localStorage', store)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      await useApp.persist.rehydrate()
      const s = useApp.getState()
      expect(s.progress.mistakes).toEqual({})
      expect(s.progress.unlocked).toEqual(['g2'])
      s.setProfile({ flightNum: 2 })
      const saved = JSON.parse(store.data.get(STORE_KEY)!)
      expect(saved.version).toBe(7)
      expect(saved.state.progress.mistakes).toEqual({})
      const backup = readBackup(store)
      expect(backup?.raw).toBe(raw)
      expect(backup?.reason).toMatch(/Version 6/)
    } finally {
      warn.mockRestore()
      vi.unstubAllGlobals()
      useApp.getState().resetAll()
    }
  })
})

describe('Stand aus einer neueren Version', () => {
  let store: ReturnType<typeof fakeStore>
  beforeEach(() => {
    store = fakeStore()
    vi.stubGlobal('localStorage', store)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(async () => {
    // Wieder einen Stand der aktuellen Version laden, damit der nächste Test speichern darf
    store.data.set(STORE_KEY, JSON.stringify({ state: STORE_DEFAULTS, version: STORE_VERSION }))
    await useApp.persist.rehydrate()
    useApp.getState().resetAll()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const future = { ...v4, progress: { ...v4.progress, xp: 900, neuesFeld: { a: 1 } } }
  const raw = JSON.stringify({ state: future, version: STORE_VERSION + 92, appVersion: '9.1.0' })

  it('wird gelesen, aber weder überschrieben noch gesichert', async () => {
    store.data.set(STORE_KEY, raw)
    await useApp.persist.rehydrate()
    const s = useApp.getState()
    expect(s.progress.xp).toBe(900)
    expect(newerStoredState()).toEqual({ version: STORE_VERSION + 92, appVersion: '9.1.0' })
    // Üben geht, gespeichert wird nichts – auch nicht mit der älteren Versionsnummer
    s.setProfile({ flightNum: 2 })
    useApp.getState().track({ kind: 'call', correct: true, clean: true })
    expect(useApp.getState().profile.flightNum).toBe(2)
    expect(store.data.get(STORE_KEY)).toBe(raw)
    expect(store.data.has(BACKUP_KEY)).toBe(false)
  })

  it('auch Reparaturen schreiben keine Sicherung: Das Original bleibt ja stehen', async () => {
    const broken = JSON.stringify({
      state: { ...future, progress: { ...future.progress, hangarSeen: 7 } },
      version: STORE_VERSION + 1,
    })
    store.data.set(STORE_KEY, broken)
    await useApp.persist.rehydrate()
    expect(useApp.getState().progress.hangarSeen).toEqual([])
    expect(store.data.get(STORE_KEY)).toBe(broken)
    expect(store.data.has(BACKUP_KEY)).toBe(false)
  })

  it('überschreiben auf Wunsch: Das Original kommt in die Sicherung, danach wird wieder gespeichert', async () => {
    store.data.set(STORE_KEY, raw)
    await useApp.persist.rehydrate()
    overwriteNewerState(store)
    expect(newerStoredState()).toBeNull()
    const backup = readBackup(store)
    expect(backup?.raw).toBe(raw)
    expect(backup?.reason).toMatch(/Version 99 \(App 9\.1\.0\) vor dem Überschreiben/)
    useApp.getState().setProfile({ flightNum: 3 })
    const saved = JSON.parse(store.data.get(STORE_KEY)!)
    expect(saved.version).toBe(STORE_VERSION)
    expect(saved.appVersion).toBe(APP_VERSION)
    expect(saved.state.profile.flightNum).toBe(3)
  })
})

describe('App-Version im gespeicherten Stand', () => {
  it('wird bei jedem Speichern mitgeschrieben und stört beim Lesen nicht', () => {
    const store = fakeStore()
    const storage = createSafeStorage(() => store)
    storage.setItem(STORE_KEY, { state: v4 as unknown as PersistedState, version: STORE_VERSION })
    const saved = JSON.parse(store.data.get(STORE_KEY)!)
    expect(saved).toEqual({ state: v4, version: STORE_VERSION, appVersion: APP_VERSION })
    expect(storage.getItem(STORE_KEY)).toMatchObject({ state: v4, version: STORE_VERSION })
    expect(newerStoredState()).toBeNull()
  })
})

describe('Werte begrenzen', () => {
  it('Ergebnisse 0–1, XP und Zähler endlich, Lautstärke und Tempo im Bereich', () => {
    const at = '2026-11-01T10:00:00.000Z'
    const wild = {
      ...v4,
      profile: { ...v4.profile, audio: { ...DEFAULT_PROFILE.audio, volume: 9, tempo: -1 } },
      progress: {
        ...v4.progress,
        xp: 1e308,
        testXp: 1e308,
        lessons: {
          'm1-l1': { completedAt: at, bestScore: 5, attempts: 2 },
          'm1-l2': { completedAt: at, bestScore: -2, attempts: 1 },
        },
        placements: { g1: { at, score: 7, passed: true, bestScore: 3 } },
        exams: { g1: { at, score: 1.5, bestScore: 2, attempts: 1, passed: true } },
        checkrides: { wingman: { at, score: 4, bestScore: 4, attempts: 1e300, passed: true } },
        stats: { ...v4.progress.stats, correctCalls: 1e308, silences: -4 },
        daily: { last: '2026-11-20', streak: 1e12, best: 3, days: 4 },
      },
    }
    const { state, repaired } = sanitizePersisted(wild, STORE_DEFAULTS)
    const p = state.progress
    expect(p.xp).toBe(MAX_XP)
    expect(p.testXp).toBe(MAX_XP)
    expect(p.lessons['m1-l1'].bestScore).toBe(1)
    expect(p.lessons['m1-l2'].bestScore).toBe(0)
    expect(p.placements.g1).toMatchObject({ score: 1, bestScore: 1, passed: true })
    expect(p.exams.g1).toMatchObject({ score: 1, bestScore: 1 })
    expect(p.checkrides.wingman).toMatchObject({
      score: 1,
      bestScore: 1,
      attempts: 1,
      passed: true,
    })
    expect(p.stats.correctCalls).toBe(0)
    expect(p.stats.silences).toBe(0)
    expect(p.stats.cleanCalls).toBe(v4.progress.stats.cleanCalls)
    expect(p.daily.streak).toBe(0)
    expect(state.profile.audio.volume).toBe(1)
    expect(state.profile.audio.tempo).toBe(0.5)
    expect(repaired).toEqual(
      expect.arrayContaining([
        'progress.xp',
        'progress.testXp',
        'progress.lessons.m1-l1.bestScore',
        'progress.stats.correctCalls',
        'profile.audio.volume',
      ]),
    )
    // Werte im Bereich bleiben unverändert
    expect(sanitizePersisted(v4, STORE_DEFAULTS).repaired).toEqual([])
  })
})

describe('Wiederholungskarten außerhalb des Bereichs von FSRS', () => {
  it.each([
    ['stability 0', { stability: 0 }],
    ['stability negativ', { stability: -3 }],
    ['difficulty 0', { difficulty: 0 }],
    ['difficulty über 10', { difficulty: 11 }],
    ['scheduled_days negativ', { scheduled_days: -1 }],
  ])('%s: Karte wird verworfen und beim nächsten Üben neu angelegt', (_, patch) => {
    const input = {
      ...v4,
      progress: { ...v4.progress, reviews: { 'm1-l1-order': { ...card, ...patch }, ok: card } },
    }
    const { state, repaired } = sanitizePersisted(input, STORE_DEFAULTS)
    expect(state.progress.reviews).toEqual({ ok: card })
    expect(repaired).toEqual(['progress.reviews.m1-l1-order'])
    // Das Lektionsende kann damit rechnen
    expect(() =>
      applyReviews(
        state.progress,
        [{ drillId: 'm1-l1-order', correct: true }],
        new Date('2026-11-26T08:00:00Z'),
      ),
    ).not.toThrow()
  })

  it('eine neue Karte ohne Werte bleibt', () => {
    const fresh = { ...card, state: 0, stability: 0, difficulty: 0, reps: 0, scheduled_days: 0 }
    const input = { ...v4, progress: { ...v4.progress, reviews: { a: fresh } } }
    expect(sanitizePersisted(input, STORE_DEFAULTS)).toMatchObject({
      repaired: [],
      state: { progress: { reviews: { a: fresh } } },
    })
  })
})

describe('Rufzeichen aus gespeicherten Daten', () => {
  it.each([
    '[Neue Version laden](https://evil.example/setup.exe)',
    '![](https://evil.example/t.png)',
    'Viper 1',
    'Ü',
    'A'.repeat(15),
  ])('%j wird durch den Standard ersetzt', (callsignName) => {
    const { state, repaired } = sanitizePersisted(
      { ...v4, profile: { ...v4.profile, callsignName } },
      STORE_DEFAULTS,
    )
    expect(state.profile.callsignName).toBe(DEFAULT_PROFILE.callsignName)
    expect(repaired).toEqual(['profile.callsignName'])
  })

  it('Buchstaben bleiben, leer (beim Tippen) auch', () => {
    for (const callsignName of ['Uzi', 'Springfield', '']) {
      expect(
        sanitizePersisted({ ...v4, profile: { ...v4.profile, callsignName } }, STORE_DEFAULTS).state
          .profile.callsignName,
      ).toBe(callsignName)
    }
  })

  it('beim Setzen: nur Buchstaben, höchstens 14', () => {
    expect(cleanCallsignName('[Neu](https://x.y)')).toBe('Neuhttpsxy')
    expect(cleanCallsignName('Viper 1')).toBe('Viper')
    expect(cleanCallsignName('Abcdefghijklmnopq')).toBe('Abcdefghijklmn')
  })
})

describe('Umbenannte Übungen', () => {
  const at = '2026-11-28T10:00:00.000Z'

  it('Karten, „Zum Nacharbeiten“ und Merk-Übungen ziehen auf die neue ID um – still, ohne Reparatur', () => {
    const v7 = {
      ...v4,
      progress: {
        ...v4.progress,
        reviews: { 'm1-l6-x-call-taxi-readback': card, 'm1-l1-order': card },
        mistakes: {
          'm1-l6-x-call-taxi-readback': {
            lesson: 'm1-l6',
            at,
            answer: 'ground viper',
            solution: 'hold short',
          },
          'z-tanker-boom-x-ready': { at },
        },
        memory: { 'm2-l7-msa': 3 },
      },
    }
    const { state, repaired } = load(v7, 7)
    expect(repaired).toEqual([])
    expect(state.progress.reviews).toEqual({
      'm1-l6-pflicht-taxi-hold-short': card,
      'm1-l1-order': card,
    })
    expect(state.progress.mistakes).toEqual({
      'm1-l6-pflicht-taxi-hold-short': {
        lesson: 'm1-l6',
        at,
        answer: 'ground viper',
        solution: 'hold short',
      },
      'z-tanker-boom-pflicht-ready': { at },
    })
    expect(state.progress.memory).toEqual({ 'g5-anflugkarte-x-msa': 3 })
    // Ohne alte IDs bleibt alles, wie es war
    expect(load(state, STORE_VERSION).state).toEqual(state)
  })

  it('ein Eintrag unter der neuen ID gewinnt; bei zwei alten IDs mit demselben Ziel die Umbenennung vor dem Nachfolger', () => {
    const newer = { ...card, reps: 4 }
    const v7 = {
      ...v4,
      progress: {
        ...v4.progress,
        reviews: { 'm1-l4-x-call-taxi': card, 'm1-l4-pflicht-taxi': newer },
        mistakes: {
          'z-tanker-boom-x-breakaway': { at: '2026-11-01T10:00:00.000Z' },
          'z-tanker-emcon-x-breakaway': { at },
        },
      },
    }
    const { progress } = load(v7, 7).state
    expect(progress.reviews).toEqual({ 'm1-l4-pflicht-taxi': newer })
    expect(progress.mistakes).toEqual({ 'z-tanker-emcon-pflicht-breakaway': { at } })
    const order = Object.keys(RENAMED_DRILLS)
    expect(order.indexOf('z-tanker-emcon-x-breakaway')).toBeLessThan(
      order.indexOf('z-tanker-boom-x-breakaway'),
    )
  })
})

describe('Migration idempotent', () => {
  const at = '2026-11-10T10:00:00.000Z'
  const played = { completedAt: '2026-11-01T10:00:00.000Z', bestScore: 0.9, attempts: 2 }
  const v5 = {
    ...v4,
    progress: {
      ...v4.progress,
      lessons: { 'm1-l1': played, 'm3-l1': played, 'm3-l7': played, 'm2-l1': played },
      placements: {
        m1: { at, score: 0.9, passed: true, passedAt: at },
        m2: { at, score: 0.4, passed: false },
      },
      exams: { m4: { at, score: 0.9, bestScore: 0.9, attempts: 1, passed: true, passedAt: at } },
      memory: { 'm1-l2-memory': 4 },
      modulesDone: ['m3'],
      unlocked: ['m2', 'm5', 'track-w'],
    },
  }
  const v6 = {
    ...v4,
    progress: { ...v4.progress, modulesDone: ['g3'], unlocked: ['g2'], openedByUpdate: ['g2'] },
  }
  const empty5 = { ...v4, progress: { ...v4.progress, memory: {}, modulesDone: [] } }

  it.each([
    [1, v1],
    [2, v2],
    [3, v3],
    [4, v4],
    [5, v5],
    [5, empty5],
    [6, v6],
    [7, v6],
  ])('v%i: zweimal migrieren ergibt dasselbe wie einmal', (version, stored) => {
    const once = migratePersisted(stored, version, STORE_DEFAULTS)
    // Dieselbe Migration noch einmal über schon migrierte Daten (z. B. nach dem Einlesen einer neueren Sicherung)
    expect(migratePersisted(once, version, STORE_DEFAULTS)).toEqual(once)
    expect(migratePersisted(once, STORE_VERSION, STORE_DEFAULTS)).toEqual(once)
    // Auch mit Prüfung: geladen, gespeichert und noch einmal als alter Stand geladen
    const loaded = load(stored, version).state
    expect(load(loaded, version).state).toEqual(loaded)
    expect(load(loaded, STORE_VERSION)).toEqual({ state: loaded, repaired: [] })
  })
})
