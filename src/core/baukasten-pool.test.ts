/**
 * Baukasten mit einem Pool an Störbausteinen: Mit `pick` zieht jeder Durchlauf eine Auswahl,
 * gewürfelt mit dem Seed. Störbausteine, die einem Teil der Lösung oder einer seiner Varianten (`alt`) gleichen,
 * kommen nie in den Baukasten – sonst gäbe es zwei richtige Bausteine.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import type { Drill, Scenario } from './content/schema'
import { resolveDrill, resolveScenario, tileMatches, type BuildSegment } from './drills/resolve'
import type { BuildDrill } from './drills/types'
import { createRng } from './random/rng'
import { randomSelf } from './random/vars'

const index = contentResult.index!
const env = (seed: string) => {
  const rng = createRng(seed)
  return { rng, content: index, self: randomSelf(rng, index) }
}

type BuildDef = Extract<Drill, { type: 'build' }>

/** Baukasten zum Anlassen (m1-startup-request: „request startup“ mit Variante „request start up“). */
const startup = (distractors: string[], pick?: number): BuildDef => ({
  ...(index.drills.get('m1-l1-build-startup') as BuildDef),
  id: 'zz-pool',
  distractors,
  pick,
})

const extras = (tiles: readonly { text: string }[], segments: readonly BuildSegment[]) =>
  tiles.map((t) => t.text).filter((t) => !segments.some((s) => tileMatches(t, s)))

const drawn = (d: BuildDef, seed: string) => {
  const r = resolveDrill(d, env(seed)) as BuildDrill
  const segments = r.exchange.transmissions[r.transmission].segments
  return { r, segments, distractors: extras(r.tiles, segments) }
}

const POOL = ['over', 'please', 'roger', 'wilco', 'say again', 'affirm', 'negative']

describe('Baukasten: Störbausteine aus dem Pool', () => {
  it('ohne pick erscheinen alle Störbausteine – wie bisher', () => {
    const { r, segments, distractors } = drawn(startup(POOL), 'p1')
    expect(distractors.sort()).toEqual([...POOL].sort())
    expect(r.tiles).toHaveLength(segments.length + POOL.length)
  })

  it('mit pick genau so viele, alle aus dem Pool, ohne Doppelte; die Lösung ist vollständig dabei', () => {
    for (let i = 0; i < 20; i++) {
      const { r, segments, distractors } = drawn(startup(POOL, 3), `p2-${i}`)
      expect(distractors).toHaveLength(3)
      expect(new Set(distractors).size).toBe(3)
      for (const d of distractors) expect(POOL).toContain(d)
      for (const s of segments) expect(r.tiles.some((t) => t.text === s.text)).toBe(true)
      expect(r.tiles).toHaveLength(segments.length + 3)
    }
  })

  it('gleicher Seed – gleiche Auswahl; über viele Seeds wechselt sie', () => {
    const a = drawn(startup(POOL, 3), 'gleich')
    const b = drawn(startup(POOL, 3), 'gleich')
    expect(b.r.tiles).toEqual(a.r.tiles)
    const sets = new Set<string>()
    for (let i = 0; i < 30; i++)
      sets.add(drawn(startup(POOL, 3), `wechsel-${i}`).distractors.sort().join('|'))
    expect(sets.size).toBeGreaterThan(5)
    // Jeder Störbaustein kommt irgendwann vor
    const seen = new Set([...sets].flatMap((s) => s.split('|')))
    expect([...seen].sort()).toEqual([...POOL].sort())
  })

  it('Teile der Lösung, ihre Varianten und Doppelte fallen aus dem Pool, bevor gezogen wird', () => {
    const pool = [
      'request start up',
      '{airfield.name} Ground',
      'request startup',
      'roger',
      'Roger',
      'over',
    ]
    for (let i = 0; i < 10; i++) {
      const { distractors, r } = drawn(startup(pool, 2), `p4-${i}`)
      expect(distractors.sort()).toEqual(['over', 'roger'])
      // Die Variante „request start up“ wäre ein zweiter richtiger Baustein
      expect(r.tiles.map((t) => t.text)).not.toContain('request start up')
    }
  })

  it('Szenario-Schritte ziehen genauso', () => {
    const sc = index.scenarios.get('beispiel-abflug')!
    const k = sc.steps.findIndex((st) => st.you?.mode === 'build')
    expect(k).toBeGreaterThanOrEqual(0)
    const withPick = (pick: number | undefined): Scenario => ({
      ...sc,
      steps: sc.steps.map((st, i) =>
        i === k ? { ...st, you: { ...st.you!, distractors: POOL, pick } } : st,
      ),
    })
    const sets = new Set<string>()
    for (let i = 0; i < 15; i++) {
      const you = resolveScenario(withPick(2), env(`sz-${i}`)).steps[k].you!
      const d = extras(you.tiles, you.transmission.segments)
      expect(d).toHaveLength(2)
      for (const x of d) expect(POOL).toContain(x)
      sets.add(d.sort().join('|'))
    }
    expect(sets.size).toBeGreaterThan(3)
    const all = resolveScenario(withPick(undefined), env('sz-alle')).steps[k].you!
    expect(extras(all.tiles, all.transmission.segments).sort()).toEqual([...POOL].sort())
  })
})

// ---------------------------------------------------------------------------
// Inhalte
// ---------------------------------------------------------------------------

/** Alle Baukästen der Inhalte mit ihrem Pool (Übungen und Szenario-Schritte). */
function pools(): {
  where: string
  pool: string[]
  pick?: number
  resolve: (seed: string) => { tiles: { text: string }[]; segments: BuildSegment[] }
}[] {
  const out: ReturnType<typeof pools> = []
  for (const d of index.drills.values()) {
    if (d.type !== 'build') continue
    out.push({
      where: d.id,
      pool: d.distractors,
      pick: d.pick,
      resolve: (seed) => {
        const r = resolveDrill({ ...d, pick: undefined }, env(seed)) as BuildDrill
        return { tiles: r.tiles, segments: r.exchange.transmissions[r.transmission].segments }
      },
    })
  }
  for (const sc of index.scenarios.values()) {
    sc.steps.forEach((st, k) => {
      if (st.you?.mode !== 'build') return
      const whole: Scenario = {
        ...sc,
        steps: sc.steps.map((s, i) =>
          i === k ? { ...s, you: { ...s.you!, pick: undefined } } : s,
        ),
      }
      out.push({
        where: `${sc.id}#${k}`,
        pool: st.you.distractors,
        pick: st.you.pick,
        resolve: (seed) => {
          const you = resolveScenario(whole, env(seed)).steps[k].you!
          return { tiles: you.tiles, segments: you.transmission.segments }
        },
      })
    })
  }
  return out
}

/**
 * Würfe je Baukasten. Manche Fehler zeigen sich nur bei einzelnen Würfen (ein Zielplatz gleich dem Startplatz macht
 * einen Störbaustein zur Lösung) – deshalb viele Seeds; alle zusammen brauchen ein bis drei Sekunden.
 */
const SEEDS = 32

describe('Inhalte: Pools der Baukästen', () => {
  it('kein Störbaustein gleicht einem Teil der Lösung, einer Variante oder einem anderen Störbaustein', () => {
    const failed: string[] = []
    for (const p of pools()) {
      for (let i = 0; i < SEEDS; i++) {
        const { tiles, segments } = p.resolve(`pool-${p.where}-${i}`)
        const got = extras(tiles, segments).length
        if (got !== p.pool.length)
          failed.push(`${p.where} (Seed ${i}): ${got} von ${p.pool.length} Störbausteinen übrig`)
      }
    }
    expect(failed).toEqual([])
    // Unter Last (alle Testdateien parallel) wären die Standard-5 s knapp
  }, 30_000)

  it('jeder Baukasten zieht aus einem Pool, der größer ist als die Auswahl – sonst lernt man die Störbausteine auswendig', () => {
    const failed = pools()
      .filter((p) => p.pool.length > 0 && (p.pick === undefined || p.pick >= p.pool.length))
      .map((p) => `${p.where}: ${p.pool.length} Störbausteine, pick ${p.pick ?? '–'}`)
    expect(failed).toEqual([])
  })

  it('höchstens ein Füllwort („over“, „please“ …) je Pool', () => {
    const fillers = /^(over|please|please advise|please help|over and out)$/i
    const failed = pools()
      .filter((p) => p.pool.filter((d) => fillers.test(d.trim())).length > 1)
      .map((p) => p.where)
    expect(failed).toEqual([])
  })
})
