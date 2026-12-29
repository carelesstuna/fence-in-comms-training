/**
 * Funk-Log der Funkspruch-Übung: Die Korrektur der Gegenstelle ist abspielbar wie jede andere Zeile, und „Alle
 * abspielen“ spielt alles in der Reihenfolge des Logs.
 */
import { describe, expect, it } from 'vitest'
import { repliesTo } from '../core/drills/gegenstelle'
import type { ResolvedSegment, ResolvedTransmission } from '../core/drills/types'
import { scoreCall } from '../core/scoring/score'
import { callDrillLog } from './callLog'

const seg = (
  text: string,
  role: ResolvedSegment['role'],
  extra: Partial<ResolvedSegment> = {},
): ResolvedSegment => ({
  text,
  role,
  ...extra,
})
const tx = (speaker: string, segments: ResolvedSegment[], you = false): ResolvedTransmission => ({
  speaker,
  you,
  channel: 'radio',
  segments,
})

// Marshal weist zu, du liest zurück, Marshal bestätigt – danach kommt noch eine Anweisung
const assign = tx('Marshal', [
  seg('two one five', 'addressee'),
  seg("marshal mother's zero four five radial", 'instruction'),
  seg('angels eight', 'value'),
])
const readback = tx(
  'Du',
  [
    seg('two one five', 'callsign', { critical: true }),
    seg('marshal on the zero four five radial', 'instruction', { critical: true }),
    seg('angels eight', 'value', { critical: true }),
  ],
  true,
)
const correct = tx('Marshal', [
  seg('two one five', 'addressee'),
  seg('readback correct', 'proword'),
])
const next = tx('Marshal', [
  seg('two one five', 'addressee'),
  seg('switch approach', 'instruction'),
])
const all = [assign, readback, correct, next]
const OWN = 1

const answer = (text: string) => {
  const call = { silent: false, detail: scoreCall(text, readback.segments) }
  return repliesTo(readback, call, all.slice(OWN + 1), all.slice(0, OWN))
}

describe('Funk-Log der Funkspruch-Übung', () => {
  it('vor der Antwort: nur das Gehörte, abspielbar aus dem Funkspruch selbst', () => {
    const log = callDrillLog(all, 1, OWN, null, false)
    expect(log.lines.map((l) => l.t)).toEqual([assign])
    expect(log.transmissions).toBe(all)
    expect(log.order).toEqual([0])
  })

  it('die Korrektur der Gegenstelle gehört zu den abspielbaren Zeilen – hinter dem Funkspruch, dessen Nummern bleiben', () => {
    const replies = answer('two one five, marshal on the zero four five radial, angels six')
    const log = callDrillLog(all, 1, OWN, replies, true)
    const fix = log.lines.find((l) => l.corrected)!
    expect(fix).toBeDefined()
    expect(fix.t.segments.map((s) => s.text).join(' ')).toContain('negative')
    expect(log.transmissions.indexOf(fix.t)).toBe(all.length)
    all.forEach((t, i) => expect(log.transmissions[i]).toBe(t))
  })

  it('„Alle abspielen“ folgt dem Log: Gehörtes, die Korrektur an ihrer Stelle, dann die nächste Anweisung', () => {
    const replies = answer('two one five, marshal on the zero four five radial, angels six')
    const log = callDrillLog(all, 1, OWN, replies, true)
    expect(log.order).toEqual(log.lines.map((l) => l.index))
    expect(log.order.map((i) => log.transmissions[i])).toEqual(log.lines.map((l) => l.t))
    expect(log.lines.map((l) => (l.corrected ? 'Korrektur' : l.t))).toEqual([
      assign,
      'Korrektur',
      next,
    ])
    // Aufsteigend sortiert käme die Korrektur erst nach der nächsten Anweisung
    expect(log.order).toEqual([0, 4, 3])
  })

  it('richtiger Readback: keine Korrektur, die Bestätigung kommt aus dem Funkspruch', () => {
    const replies = answer('two one five, marshal on the zero four five radial, angels eight')
    const log = callDrillLog(all, 1, OWN, replies, true)
    expect(log.transmissions).toBe(all)
    expect(log.lines.map((l) => l.t)).toEqual([assign, correct, next])
    expect(log.order).toEqual([0, 2, 3])
  })

  it('Schweigen ist richtig: nach der Antwort der Rest des Funkspruchs in seiner Reihenfolge', () => {
    const silent = [assign, correct, next]
    const log = callDrillLog(silent, 1, null, null, true)
    expect(log.lines.map((l) => [l.t, l.heard])).toEqual([
      [assign, true],
      [correct, false],
      [next, false],
    ])
    expect(log.order).toEqual([0, 1, 2])
  })
})
