/**
 * Zuordnen (`match`): Startreihenfolge (nie ganz richtig, höchstens eine Zeile richtig), Tauschen, Bewertung und
 * Bedienung (Klick, Ziehen, Tastatur) – ohne Oberfläche.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import {
  gradeMatch,
  initialOrder,
  matchKey,
  matchStep,
  MAX_START_RIGHT,
  startUi,
  swap,
  type MatchAction,
  type MatchUi,
} from './drills/match'
import { resolveDrill } from './drills/resolve'
import { createRng } from './random/rng'
import { randomSelf } from './random/vars'

const index = contentResult.index!

const run = (ui: MatchUi, ...actions: MatchAction[]) => actions.reduce(matchStep, ui)

/** Zeilen, deren Karte schon neben ihrem Partner liegt (Paare in Reihenfolge der linken Spalte). */
const inPlace = (order: readonly number[]) => order.filter((r, row) => r === row).length

describe('Zuordnen: Startreihenfolge', () => {
  it('ist eine Permutation, nie ganz richtig, höchstens eine Karte am richtigen Platz', () => {
    expect(MAX_START_RIGHT).toBe(1)
    for (let n = 2; n <= 6; n++) {
      for (let i = 0; i < 200; i++) {
        const order = initialOrder(n, createRng(`d${n}/${i}`))
        expect([...order].sort((a, b) => a - b)).toEqual([...Array(n).keys()])
        expect(inPlace(order), order.join(',')).toBeLessThanOrEqual(1)
      }
    }
  })

  it('zwei Paare: immer vertauscht; unter zwei Paaren bleibt es, wie es ist', () => {
    for (let i = 0; i < 20; i++) expect(initialOrder(2, createRng(`z${i}`))).toEqual([1, 0])
    expect(initialOrder(1, createRng('x'))).toEqual([0])
    expect(initialOrder(0, createRng('x'))).toEqual([])
  })

  it('gleicher Zufallsgenerator, gleiche Reihenfolge; ein erlaubter erster Wurf bleibt wie beim schlichten Mischen', () => {
    expect(initialOrder(5, createRng('gleich'))).toEqual(initialOrder(5, createRng('gleich')))
    let kept = 0
    let redrawn = 0
    for (let i = 0; i < 100; i++) {
      const plain = createRng(`s${i}`).shuffle([0, 1, 2, 3, 4])
      if (inPlace(plain) > 1) {
        redrawn++
        continue
      }
      kept++
      expect(initialOrder(5, createRng(`s${i}`))).toEqual(plain)
    }
    expect(kept).toBeGreaterThan(50)
    expect(redrawn).toBeGreaterThan(0)
  })

  it('kommt bei allen erlaubten Reihenfolgen vor, ungefähr gleich oft', () => {
    // Drei Paare: alles außer der Lösung (2 ohne und 3 mit einer richtigen Zeile); vier Paare: 9 + 8 = 17 von 24
    for (const [n, allowed] of [
      [3, 5],
      [4, 17],
    ]) {
      const count = new Map<string, number>()
      const draws = allowed * 200
      for (let i = 0; i < draws; i++) {
        const key = initialOrder(n, createRng(`v${n}/${i}`)).join('')
        count.set(key, (count.get(key) ?? 0) + 1)
      }
      expect(count.size, `n=${n}`).toBe(allowed)
      expect(count.has([...Array(n).keys()].join(''))).toBe(false)
      // Erwartet je 200; mit festen Seeds stabil, die Grenzen lassen viel Spiel
      for (const [key, c] of count) expect(c, `n=${n} ${key}`).toBeGreaterThan(140)
      for (const [key, c] of count) expect(c, `n=${n} ${key}`).toBeLessThan(260)
    }
  })

  it('aufgelöste Zuordnen-Übungen: nie ganz richtig, höchstens eine Zeile stimmt von Anfang an', () => {
    const drills = [...index.drills.values()].filter((d) => d.type === 'match')
    expect(drills.length).toBeGreaterThan(40)
    let oneRight = 0
    for (const drill of drills) {
      for (let i = 0; i < 10; i++) {
        const rng = createRng(`${drill.id}/${i}`)
        const d = resolveDrill(drill, { rng, content: index, self: randomSelf(rng, index) })
        if (d.kind !== 'match') throw new Error('falscher Typ')
        const start = d.left.map((_, row) => row)
        expect([...d.solution].sort((a, b) => a - b)).toEqual(start)
        const g = gradeMatch(start, d.solution, d.right)
        expect(g.right, `${drill.id}: ${d.right.join(' | ')}`).toBeLessThanOrEqual(1)
        expect(g.correct).toBe(false)
        if (g.right === 1) oneRight++
      }
    }
    // Eine schon richtige Zeile kommt vor – sonst wäre es wieder ein reines Derangement
    expect(oneRight).toBeGreaterThan(0)
  })
})

describe('Zuordnen: Tauschen und Bewertung', () => {
  it('tauscht zwei Zeilen, ohne die Liste zu verändern', () => {
    const order = [0, 1, 2, 3]
    expect(swap(order, 0, 3)).toEqual([3, 1, 2, 0])
    expect(order).toEqual([0, 1, 2, 3])
    expect(swap(order, 2, 2)).toEqual(order)
    expect(swap(order, -1, 2)).toEqual(order)
    expect(swap(order, 1, 9)).toEqual(order)
  })

  it('zählt richtige Zeilen; richtig ist die Übung nur ganz', () => {
    const solution = [2, 0, 1, 3]
    expect(gradeMatch([2, 0, 1, 3], solution)).toEqual({
      rows: [true, true, true, true],
      right: 4,
      total: 4,
      correct: true,
    })
    expect(gradeMatch([2, 1, 0, 3], solution)).toEqual({
      rows: [true, false, false, true],
      right: 2,
      total: 4,
      correct: false,
    })
    expect(gradeMatch([0, 1, 2, 3], solution).right).toBe(1)
  })

  it('gleich lautende Karten zählen als gleich', () => {
    const texts = ['A', 'B', 'A']
    expect(gradeMatch([2, 1, 0], [0, 1, 2], texts).correct).toBe(true)
    expect(gradeMatch([2, 1, 0], [0, 1, 2]).correct).toBe(false)
  })
})

describe('Zuordnen: Bedienung', () => {
  const ui = startUi([1, 2, 0, 3])

  it('Klick auf zwei Karten tauscht sie', () => {
    const a = matchStep(ui, { type: 'activate', row: 0 })
    expect(a).toMatchObject({ picked: 0, cursor: 0, order: [1, 2, 0, 3] })
    const b = matchStep(a, { type: 'activate', row: 2 })
    expect(b).toEqual({ order: [0, 2, 1, 3], picked: null, cursor: 2, swapped: [0, 2] })
  })

  it('dieselbe Karte noch einmal legt sie zurück; Esc auch', () => {
    expect(run(ui, { type: 'activate', row: 1 }, { type: 'activate', row: 1 })).toMatchObject({
      picked: null,
      order: [1, 2, 0, 3],
    })
    expect(run(ui, { type: 'activate', row: 1 }, { type: 'cancel' })).toMatchObject({
      picked: null,
      order: [1, 2, 0, 3],
    })
    // Ohne aufgenommene Karte ändert Esc nichts
    expect(matchStep(ui, { type: 'cancel' })).toBe(ui)
  })

  it('Tastatur: aufnehmen, mit ↓ das Ziel wählen, tauschen', () => {
    const s = run(
      ui,
      { type: 'focus', row: 0 },
      { type: 'activate', row: 0 },
      { type: 'move', delta: 1 },
      { type: 'move', delta: 1 },
    )
    expect(s).toMatchObject({ picked: 0, cursor: 2 })
    expect(matchStep(s, { type: 'activate', row: s.cursor! })).toMatchObject({
      order: [0, 2, 1, 3],
      picked: null,
      swapped: [0, 2],
    })
  })

  it('↑/↓ bleiben am Rand stehen; Pos1/Ende springen; ohne Fokus beginnt ↓ oben, ↑ unten', () => {
    expect(run(ui, { type: 'focus', row: 0 }, { type: 'move', delta: -1 }).cursor).toBe(0)
    expect(run(ui, { type: 'focus', row: 3 }, { type: 'move', delta: 1 }).cursor).toBe(3)
    expect(run(ui, { type: 'move', delta: 1 }).cursor).toBe(0)
    expect(run(ui, { type: 'move', delta: -1 }).cursor).toBe(3)
    expect(run(ui, { type: 'focus', row: 1 }, { type: 'edge', to: 'last' }).cursor).toBe(3)
    expect(run(ui, { type: 'focus', row: 2 }, { type: 'edge', to: 'first' }).cursor).toBe(0)
  })

  it('Ziehen und Ablegen tauscht; auf sich selbst oder daneben nichts', () => {
    const picked = matchStep(ui, { type: 'activate', row: 3 })
    expect(matchStep(picked, { type: 'drop', from: 1, to: 3 })).toEqual({
      order: [1, 3, 0, 2],
      picked: null,
      cursor: 3,
      swapped: [1, 3],
    })
    expect(matchStep(picked, { type: 'drop', from: 1, to: 1 })).toMatchObject({
      order: [1, 2, 0, 3],
      picked: null,
      swapped: null,
    })
    expect(matchStep(ui, { type: 'drop', from: 1, to: 7 }).order).toEqual([1, 2, 0, 3])
  })

  it('„zuletzt getauscht“ gilt bis zur nächsten Aktion, ein Fokuswechsel löscht es nicht', () => {
    const s = run(ui, { type: 'activate', row: 0 }, { type: 'activate', row: 1 })
    expect(s.swapped).toEqual([0, 1])
    expect(matchStep(s, { type: 'focus', row: 1 }).swapped).toEqual([0, 1])
    expect(matchStep(s, { type: 'move', delta: 1 }).swapped).toBeNull()
  })

  it('Fokus verlässt die Spalte: Ziel weg, aufgenommene Karte bleibt', () => {
    expect(run(ui, { type: 'activate', row: 2 }, { type: 'focus', row: null })).toMatchObject({
      picked: 2,
      cursor: null,
    })
  })

  it('Tasten: Pfeile, Pos1/Ende; Esc nur mit aufgenommener Karte; nichts mit Strg/Alt', () => {
    expect(matchKey({ key: 'ArrowDown' }, false)).toEqual({ type: 'move', delta: 1 })
    expect(matchKey({ key: 'ArrowUp' }, true)).toEqual({ type: 'move', delta: -1 })
    expect(matchKey({ key: 'Home' }, false)).toEqual({ type: 'edge', to: 'first' })
    expect(matchKey({ key: 'End' }, false)).toEqual({ type: 'edge', to: 'last' })
    expect(matchKey({ key: 'Escape' }, true)).toEqual({ type: 'cancel' })
    expect(matchKey({ key: 'Escape' }, false)).toBeNull()
    expect(matchKey({ key: 'ArrowDown', ctrlKey: true }, true)).toBeNull()
    // Enter und Leertaste lösen die Karte als Knopf aus (Klick)
    expect(matchKey({ key: 'Enter' }, true)).toBeNull()
    expect(matchKey({ key: ' ' }, true)).toBeNull()
  })
})
