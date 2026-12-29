import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import {
  addRelease,
  collectIds,
  ID_KINDS,
  missingReleasedIds,
  RENAMED_DRILLS,
  type ReleasedIds,
} from './released-ids'

const snapshot = JSON.parse(
  readFileSync(new URL('./released-ids.json', import.meta.url), 'utf8'),
) as ReleasedIds
const current = collectIds(contentResult.index!)
const drillsNow = new Set(current.drills)

describe('Veröffentlichte IDs', () => {
  it('keine veröffentlichte ID verschwindet, außer sie ist umbenannt oder ausgemustert', () => {
    expect(missingReleasedIds(snapshot, current, RENAMED_DRILLS)).toEqual([])
  })

  it('Umbenennungen zeigen auf eine Übung, die es gibt, und alte IDs werden nicht wieder vergeben', () => {
    const released = new Set(snapshot.ids.drills)
    for (const [from, to] of Object.entries(RENAMED_DRILLS)) {
      expect(drillsNow.has(to), `${from} → ${to}: Ziel fehlt`).toBe(true)
      expect(drillsNow.has(from), `${from}: alte ID ist wieder vergeben`).toBe(false)
      // Ziel ist selbst keine alte ID: Ketten sind aufgelöst
      expect(Object.hasOwn(RENAMED_DRILLS, to), `${to}: Kette nicht aufgelöst`).toBe(false)
      // Unveröffentlichte IDs brauchen keine Umbenennung
      expect(released.has(from), `${from}: nie veröffentlicht`).toBe(true)
    }
  })

  it('ausgemusterte IDs gibt es wirklich nicht mehr, und jede hat einen Grund', () => {
    for (const kind of ID_KINDS) {
      const now = new Set(current[kind])
      for (const [id, reason] of Object.entries(snapshot.retired[kind] ?? {})) {
        expect(now.has(id), `${kind}: ${id} gibt es wieder – aus „retired“ streichen`).toBe(false)
        expect(snapshot.ids[kind], `${kind}: ${id} war nie veröffentlicht`).toContain(id)
        expect(reason.length).toBeGreaterThan(10)
      }
    }
  })

  it('der Schnappschuss ist vollständig, sortiert und ohne Doppel', () => {
    expect(Object.keys(snapshot.ids).sort()).toEqual([...ID_KINDS].sort())
    for (const kind of ID_KINDS) {
      const ids = snapshot.ids[kind]
      expect(ids, kind).toEqual([...new Set(ids)].sort())
      expect(ids.length, kind).toBeGreaterThan(0)
    }
    expect(snapshot.release).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('ein neues Release ergänzt nur: vorhandene IDs bleiben, neue kommen sortiert dazu', () => {
    const next = addRelease(
      snapshot,
      { ...current, drills: [...current.drills, 'zz-neu'] },
      '9.9.9',
    )
    expect(next.release).toBe('9.9.9')
    expect(next.retired).toEqual(snapshot.retired)
    for (const kind of ID_KINDS) {
      expect(next.ids[kind]).toEqual(expect.arrayContaining(snapshot.ids[kind]))
      expect(next.ids[kind]).toEqual([...new Set(next.ids[kind])].sort())
    }
    expect(next.ids.drills).toContain('zz-neu')
  })

  it('meldet eine verschwundene ID, die weder umbenannt noch ausgemustert ist', () => {
    const lessons = current.lessons.filter((id) => id !== 'm1-l1')
    expect(missingReleasedIds(snapshot, { ...current, lessons }, RENAMED_DRILLS)).toEqual([
      { kind: 'lessons', id: 'm1-l1' },
    ])
    // Ein unveröffentlichtes Ziel darf fehlen – eine veröffentlichte Übung nicht. Unveröffentlicht gemacht wird es hier
    // von Hand, damit der Fall nach jedem Release noch stimmt.
    const target = 'm1-l6-pflicht-taxi-hold-short'
    const unreleased = {
      ...snapshot,
      ids: { ...snapshot.ids, drills: snapshot.ids.drills.filter((id) => id !== target) },
    }
    const drills = current.drills.filter((id) => id !== target)
    const withoutOrder = current.drills.filter((id) => id !== 'm1-l1-order')
    expect(missingReleasedIds(unreleased, { ...current, drills }, RENAMED_DRILLS)).toEqual([])
    expect(missingReleasedIds(snapshot, { ...current, drills }, RENAMED_DRILLS)).toEqual([
      { kind: 'drills', id: target },
    ])
    expect(
      missingReleasedIds(snapshot, { ...current, drills: withoutOrder }, RENAMED_DRILLS),
    ).toEqual([{ kind: 'drills', id: 'm1-l1-order' }])
  })
})
