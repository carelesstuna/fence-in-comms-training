/**
 * Dosierung der Lektionen: wenige neue Ideen je Lektion, Lesen und Üben im Wechsel.
 * - Höchstens zwei Seiten ohne Übung am Stück (Lesetext oder Hangar-Karte) – so, wie die Lektion mit den
 *   Standard-Einstellungen läuft: alle Übungen (ohne Profilfilter) und der Kurz-Check vor „Merke“, wenn es einen gibt.
 * - Zu dichte Lektionen sind geteilt: Der zweite Teil steht im selben Modul direkt danach, beide bleiben kurz, und der
 *   Stoff steht nur einmal da.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { planRecap } from './progress/practice'
import { createRng } from './random/rng'

const index = contentResult.index!

/** Seiten in Spielreihenfolge: `L` liest (Text, Hangar-Karte), `Ü` übt (Übung, Szenario, Kurz-Check). */
function seitenfolge(lessonId: string): string {
  const lesson = index.lessons.get(lessonId)!
  const recap = planRecap(index, lesson, lesson.steps, createRng(`dosierung/${lessonId}`))
  return lesson.steps
    .map(
      (s, i) =>
        (recap && i === recap.before ? 'Ü' : '') +
        (s.kind === 'read' || s.kind === 'hangar' ? 'L' : 'Ü'),
    )
    .join('')
}

const laengsterLeseblock = (folge: string) =>
  Math.max(0, ...(folge.match(/L+/g) ?? []).map((l) => l.length))

/** Spielbare Lektionen (Module mit Status „available“). */
const lektionen = [...index.modules.values()]
  .filter((m) => m.status === 'available')
  .flatMap((m) => m.lessons)

describe('Lesen und Üben im Wechsel', () => {
  it('kennt die spielbaren Lektionen', () => {
    expect(lektionen.length).toBeGreaterThan(90)
  })

  it('höchstens zwei Seiten ohne Übung am Stück', () => {
    const zuLang = lektionen
      .map((id) => ({ id, folge: seitenfolge(id) }))
      .filter(({ folge }) => laengsterLeseblock(folge) > 2)
      .map(({ id, folge }) => `${id}: ${folge}`)
    expect(zuLang).toEqual([])
  })

  it('die Hilfsfunktion zählt Hangar-Karten mit und den Kurz-Check als Übung', () => {
    expect(laengsterLeseblock('LLÜLLLÜ')).toBe(3)
    expect(laengsterLeseblock('ÜÜ')).toBe(0)
    // SRS in der Praxis: vier Lese-Seiten am Anfang waren zu viel, jetzt folgt nach zwei Seiten die erste Übung
    expect(seitenfolge('m2-l5').startsWith('LLÜ')).toBe(true)
  })
})

/** Geteilte Lektionen: erster Teil (behält die ID) → zweiter Teil. */
const TEILUNGEN: [string, string][] = [
  ['m1-l2', 'g1-rollen'],
  ['g1-einflug', 'g1-verkehr'],
  ['m1-l6', 'g2-radio-check'],
  ['m2-l1', 'g4-cockpit-funk'],
  ['g3-funkausfall', 'g3-lichtzeichen'],
]

/** Übungen, die nur für bestimmte Muster gelten, sieht nur, wer das Muster im Profil hat – sie zählen nicht mit. */
function seitenFuerEinMuster(lessonId: string): number {
  return index.lessons
    .get(lessonId)!
    .steps.filter((s) => s.kind !== 'drill' || !index.drills.get(s.drillId)?.aircraft?.length)
    .length
}

const uebungen = (lessonId: string) =>
  index.lessons.get(lessonId)!.steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))

describe('Geteilte Lektionen', () => {
  it.each(TEILUNGEN)(
    '%s → %s: der zweite Teil folgt im selben Modul direkt danach',
    (teil1, teil2) => {
      const a = index.lessons.get(teil1)!
      const b = index.lessons.get(teil2)
      expect(b, teil2).toBeDefined()
      expect(b!.module).toBe(a.module)
      const reihe = index.modules.get(a.module)!.lessons
      expect(reihe.indexOf(teil2)).toBe(reihe.indexOf(teil1) + 1)
    },
  )

  it.each(TEILUNGEN.flat())(
    '%s: höchstens 14 Seiten, 2 bis 3 Lernziele, höchstens 10 Minuten',
    (id) => {
      const lesson = index.lessons.get(id)!
      expect(seitenFuerEinMuster(id)).toBeLessThanOrEqual(14)
      expect(lesson.goals?.length ?? 0).toBeGreaterThanOrEqual(2)
      expect(lesson.goals?.length ?? 0).toBeLessThanOrEqual(3)
      expect(lesson.minutes).toBeLessThanOrEqual(10)
    },
  )

  it.each(TEILUNGEN)('%s und %s üben nichts doppelt', (teil1, teil2) => {
    const zweiter = new Set(uebungen(teil2))
    expect(uebungen(teil1).filter((d) => zweiter.has(d))).toEqual([])
  })

  it('der Stoff steht im passenden Teil', () => {
    // Haltelinie und Rollen ohne Tower stehen in „Rollen zur Piste“, nicht mehr beim Alphabet
    expect(uebungen('g1-rollen')).toContain('m1-l2-hold-short')
    expect(uebungen('m1-l2')).not.toContain('m1-l2-hold-short')
    // Standardwörter mit anderem Verkehr: eigene Lektion nach dem Einflug
    expect(uebungen('g1-verkehr')).toContain('g1-einflug-input-say-again')
    expect(uebungen('g1-einflug')).not.toContain('g1-einflug-input-say-again')
    // Radio Check und Lesbarkeit: eigene Lektion nach dem Readback
    expect(uebungen('g2-radio-check')).toContain('m1-l6-radio-check-answer')
    expect(uebungen('m1-l6')).not.toContain('m1-l6-radio-check-answer')
    // Geräte je Muster, Sprechtaste und Intercom: nach Bändern und Modulation
    expect(uebungen('g4-cockpit-funk')).toEqual(
      expect.arrayContaining(['m2-l1-f16', 'm2-l5-ptt', 'm2-l5-intercom']),
    )
    expect(uebungen('m2-l1')).not.toContain('m2-l1-f16')
    // Lichtzeichen: eigene Lektion nach dem Funkausfall
    expect(uebungen('g3-lichtzeichen')).toContain('g3-funkausfall-final-red')
    expect(uebungen('g3-funkausfall')).not.toContain('g3-funkausfall-final-red')
  })

  it('eine Hangar-Karte steht in keiner der Teil-Lektionen doppelt', () => {
    const karten = TEILUNGEN.flat().flatMap((id) =>
      index.lessons.get(id)!.steps.flatMap((s) => (s.kind === 'hangar' ? [s.cardId] : [])),
    )
    expect(karten.filter((k, i) => karten.indexOf(k) !== i)).toEqual([])
  })
})
