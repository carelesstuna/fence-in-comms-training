/**
 * Auswahlfragen ohne Ratehilfe: Wer ohne Wissen immer die längste (oder die kürzeste) Option wählt, soll damit nicht
 * besser abschneiden als mit Raten. Bei vier Optionen ist die richtige Antwort zufällig in etwa einem Viertel der
 * Fragen die längste bzw. die kürzeste – über alle Fragen mit genau einer richtigen Antwort muss der Anteil nahe
 * daran liegen, in beide Richtungen. Dasselbe gilt für eine Option, die deutlich länger ist als alle anderen: Sie darf
 * weder meist richtig noch fast nie richtig sein, sonst wird sie selbst zum Hinweis.
 *
 * Gemessen wird am gewürfelten Text, wie ihn die App zeigt (Platzhalter verändern die Längen). Fragen mit mehreren
 * richtigen Antworten zählen hier nicht. Dazu: keine Sammeloption wie „alle der genannten“ oder „keine der genannten“.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { resolveDrill } from './drills/resolve'
import { createRng } from './random/rng'
import { randomSelf } from './random/vars'

const index = contentResult.index!

/** Würfe je Frage. */
const SEEDS = 5
/** Ab diesem Faktor gegenüber der nächstlängeren Option ist eine Option auffällig länger. */
const AUFFAELLIG = 1.15

interface Profil {
  /** Fragen mit genau einer richtigen Antwort. */
  fragen: number
  /** Fragen, in denen die richtige Antwort allein die längste Option ist (gemittelt über die Würfe). */
  laengste: number
  /** Fragen, in denen die richtige Antwort allein die kürzeste Option ist. */
  kuerzeste: number
  /** Fragen mit einer auffällig längeren Option. */
  auffaellig: number
  /** Davon: Die auffällig längere Option ist die richtige. */
  auffaelligRichtig: number
}

function laengenProfil(): Profil {
  const p: Profil = { fragen: 0, laengste: 0, kuerzeste: 0, auffaellig: 0, auffaelligRichtig: 0 }
  for (const d of index.drills.values()) {
    if (d.type !== 'choice' || Array.isArray(d.answer)) continue
    p.fragen++
    for (let i = 0; i < SEEDS; i++) {
      const rng = createRng(`auswahlfragen/${d.id}/${i}`)
      const r = resolveDrill(d, { rng, content: index, self: randomSelf(rng, index) })
      if (r.kind !== 'choice' || r.correct.length !== 1)
        throw new Error(`${d.id}: keine Einfachauswahl`)
      const richtig = r.correct[0]
      const laenge = r.options.map((o) => o.length)
      const andere = laenge.filter((_, j) => j !== richtig)
      if (andere.every((l) => l < laenge[richtig])) p.laengste += 1 / SEEDS
      if (andere.every((l) => l > laenge[richtig])) p.kuerzeste += 1 / SEEDS
      const absteigend = laenge.map((l, j) => ({ l, j })).sort((a, b) => b.l - a.l)
      if (absteigend[0].l >= AUFFAELLIG * absteigend[1].l) {
        p.auffaellig += 1 / SEEDS
        if (absteigend[0].j === richtig) p.auffaelligRichtig += 1 / SEEDS
      }
    }
  }
  return p
}

/** Sammeloptionen, die sich auf die anderen Optionen beziehen. */
const SAMMEL_RE =
  /(?:alle|keine|keins)\s+(?:der\s+)?(?:oben\s+)?(?:genannten|obigen|anderen\s+(?:antworten|optionen))|(?:all|none)\s+of\s+the\s+above|^(?:alles|nichts)\s+davon/iu

describe('Auswahlfragen', () => {
  const p = laengenProfil()
  const anteil = (n: number) => n / p.fragen

  it('es gibt genug Fragen für eine Aussage', () => {
    expect(p.fragen).toBeGreaterThan(200)
  })

  it('die richtige Antwort ist nicht auffällig oft die längste Option', () => {
    const a = anteil(p.laengste)
    expect(a, `Anteil längste: ${a.toFixed(3)}`).toBeLessThanOrEqual(0.33)
  })

  it('die richtige Antwort ist nicht auffällig selten die längste Option', () => {
    const a = anteil(p.laengste)
    expect(a, `Anteil längste: ${a.toFixed(3)}`).toBeGreaterThanOrEqual(0.12)
  })

  it('die richtige Antwort ist weder auffällig oft noch auffällig selten die kürzeste Option', () => {
    const a = anteil(p.kuerzeste)
    expect(a, `Anteil kürzeste: ${a.toFixed(3)}`).toBeLessThanOrEqual(0.33)
    expect(a, `Anteil kürzeste: ${a.toFixed(3)}`).toBeGreaterThanOrEqual(0.12)
  })

  it('eine auffällig längere Option ist weder meist noch fast nie die richtige', () => {
    const a = p.auffaelligRichtig / p.auffaellig
    expect(a, `richtig unter den auffällig längeren: ${a.toFixed(3)}`).toBeLessThanOrEqual(0.4)
    expect(a, `richtig unter den auffällig längeren: ${a.toFixed(3)}`).toBeGreaterThanOrEqual(0.1)
  })

  it('keine Sammeloption wie „alle der genannten“ oder „keine der genannten“', () => {
    const funde: string[] = []
    for (const d of index.drills.values()) {
      if (d.type !== 'choice') continue
      for (const o of d.options) if (SAMMEL_RE.test(o)) funde.push(`${d.id}: ${o}`)
    }
    expect(funde).toEqual([])
  })

  it('der Sammeloptionen-Prüfer erkennt die üblichen Formen', () => {
    for (const o of [
      'Alle der genannten',
      'Keine der oben genannten Antworten',
      'None of the above',
    ]) {
      expect(SAMMEL_RE.test(o), o).toBe(true)
    }
    for (const o of [
      'Keine – erst, wenn der AWACS sie ihm zuteilt.',
      'Alle drei – Tower nennt alle Ausgaben',
    ]) {
      expect(SAMMEL_RE.test(o), o).toBe(false)
    }
  })
})
