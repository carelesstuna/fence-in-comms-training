/**
 * Zielplatz auf derselben Karte (`sameMap` + `distinctFrom`): Der Startplatz kommt nur von einer Karte, die noch einen
 * zweiten passenden Platz hat – sonst wäre das Ziel der Platz, auf dem man steht („cleared to Andersen“ in Andersen).
 * Erst gelten die Sims im Profil; hat dort keine Karte ein Paar, eine Karte einer anderen Sim. Gibt es gar keins (Start
 * per `where` festgelegt), bleibt das Ziel auf der Karte und ist derselbe Platz.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import type { Airfield, Sim, VarSpec } from './content/schema'
import { createRng } from './random/rng'
import { mapPartners, resolveVars } from './random/vars'
import { MINI_AIRFIELDS, miniIndex } from './test-fixtures/mini-content'

const self = { name: 'Colt', flight: 3, position: 1 }

/** Platz ohne Rollwege; `n` hält die Frequenzen auseinander. */
const field = (id: string, map: string, n: number) => ({
  id,
  name: id[0].toUpperCase() + id.slice(1),
  map,
  elevationFt: 100,
  runways: ['18/36'],
  atc: { uhf: 260 + n },
  taxiwaysOpen: 'Keine Platzkarte im Testinhalt.',
  verified: 'unverified',
})

const MAPS = [
  { id: 'testland', name: 'Testland', era: 'modern', sims: ['dcs'], phraseology: 'faa' },
  { id: 'insel', name: 'Insel', era: 'modern', sims: ['dcs'], phraseology: 'faa' },
  { id: 'fels', name: 'Fels', era: 'modern', sims: ['bms'], phraseology: 'faa' },
  { id: 'dreiland', name: 'Dreiland', era: 'modern', sims: ['dcs'], phraseology: 'faa' },
]

/**
 * Testland: Lakeside (mit Rollwegen) und Westport, Insel: nur Solo, Fels (BMS): nur Felsen. Mit `drei` dazu Dreiland
 * mit drei Plätzen.
 */
function content(drei = false) {
  const extra: Record<string, unknown> = {
    'content/pools/maps.yaml': drei ? MAPS : MAPS.filter((m) => m.id !== 'dreiland'),
    'content/airfields/insel/solo.yaml': field('solo', 'insel', 1),
    'content/airfields/fels/felsen.yaml': field('felsen', 'fels', 2),
  }
  if (drei)
    for (const [i, id] of ['dora', 'dirk', 'dana'].entries())
      extra[`content/airfields/dreiland/${id}.yaml`] = field(id, 'dreiland', 3 + i)
  return miniIndex(extra)
}

const DEST: Record<string, VarSpec> = {
  af: { pool: 'airfields' },
  dest: { pool: 'airfields', sameMap: 'af', distinctFrom: ['af'] },
}

function rolls(
  specs: Record<string, VarSpec>,
  opts: { drei?: boolean; sims?: Sim[]; n?: number } = {},
) {
  const index = content(opts.drei)
  return Array.from({ length: opts.n ?? 150 }, (_, i) => {
    const v = resolveVars(specs, {
      rng: createRng(`ziel-${i}`),
      content: index,
      self,
      sims: opts.sims,
    })
    return Object.fromEntries(
      Object.entries(v).flatMap(([k, x]) =>
        x.data && 'map' in (x.data as object) ? [[k, x.data as Airfield]] : [],
      ),
    )
  })
}

describe('Zielplatz auf derselben Karte', () => {
  it('der Startplatz kommt nie von einer Karte mit nur einem Platz; das Ziel ist ein anderer Platz derselben Karte', () => {
    for (const sims of [undefined, ['dcs'] as Sim[]]) {
      for (const r of rolls(DEST, { sims })) {
        expect(r.af.map).toBe('testland')
        expect(r.dest.map).toBe(r.af.map)
        expect(r.dest.id).not.toBe(r.af.id)
      }
    }
  })

  it('ohne Paar in den eigenen Sims: lieber eine Karte einer anderen Sim als ein Ziel, das der Startplatz ist', () => {
    // BMS hat hier nur „Felsen“ – ein Flug dorthin wäre kein Flug
    for (const r of rolls(DEST, { sims: ['bms'] })) {
      expect(r.af.map).toBe('testland')
      expect(r.dest.id).not.toBe(r.af.id)
    }
  })

  it('ein Platz ohne Ziel-Abhängigkeit bleibt bei den eigenen Sims, auch auf einer Karte mit nur einem Platz', () => {
    const maps = new Set(
      rolls({ af: { pool: 'airfields' } }, { sims: ['bms'], n: 20 }).map((r) => r.af.map),
    )
    expect([...maps]).toEqual(['fels'])
  })

  it('verlangt das Ziel `require`, kommt der Startplatz von dort, wo ein anderer Platz es erfüllt', () => {
    // Nur Lakeside hat Rollwege: Startplatz ist Westport, Ziel Lakeside
    const specs: Record<string, VarSpec> = {
      ...DEST,
      dest: { pool: 'airfields', sameMap: 'af', distinctFrom: ['af'], require: ['taxiways'] },
    }
    for (const r of rolls(specs)) {
      expect(r.af.id).toBe('westport')
      expect(r.dest.id).toBe('lakeside')
    }
  })

  it('das Ziel weicht dem Startplatz aus, auch wenn auf der Karte nur der Startplatz `require` erfüllt', () => {
    const specs: Record<string, VarSpec> = {
      af: { pool: 'airfields', where: { id: 'lakeside' } },
      dest: { pool: 'airfields', sameMap: 'af', distinctFrom: ['af'], require: ['taxiways'] },
    }
    for (const r of rolls(specs, { n: 30 })) expect(r.dest.id).toBe('westport')
  })

  it('Ziel und Ausweichplatz: Die Karte braucht drei Plätze – auch, wenn der Ausweichplatz sich auf das Ziel bezieht', () => {
    for (const sameMap of ['af', 'dest']) {
      const specs: Record<string, VarSpec> = {
        ...DEST,
        alt: { pool: 'airfields', sameMap, distinctFrom: ['af', 'dest'] },
      }
      for (const r of rolls(specs, { drei: true, n: 80 })) {
        expect(r.af.map).toBe('dreiland')
        expect(new Set([r.af.id, r.dest.id, r.alt.id]).size).toBe(3)
      }
    }
  })

  it('gibt es kein Paar (Startplatz festgelegt), bleibt das Ziel auf der Karte – ohne Absturz und ohne Endlosschleife', () => {
    const fixed: Record<string, VarSpec> = {
      ...DEST,
      af: { pool: 'airfields', where: { id: 'solo' } },
    }
    for (const r of rolls(fixed, { n: 20 })) {
      expect(r.af.id).toBe('solo')
      expect(r.dest.id).toBe('solo')
    }
    // Inhalt nur aus Karten mit einem Platz
    const index = content()
    const singles = {
      ...index,
      airfields: index.airfields.filter((a) => a.map === 'insel' || a.map === 'fels'),
    }
    for (let i = 0; i < 20; i++) {
      const v = resolveVars(DEST, {
        rng: createRng(`einzeln-${i}`),
        content: singles,
        self,
        sims: ['dcs'],
      })
      expect((v.dest.data as Airfield).id).toBe((v.af.data as Airfield).id)
    }
  })

  it('mapPartners findet die späteren Plätze auf derselben Karte, die sich unterscheiden müssen', () => {
    const specs: Record<string, VarSpec> = {
      af: { pool: 'airfields' },
      dest: { pool: 'airfields', sameMap: 'af', distinctFrom: ['af'] },
      alt: { pool: 'airfields', sameMap: 'dest', distinctFrom: ['af', 'dest'] },
      // gleiche Karte, aber darf derselbe sein
      home: { pool: 'airfields', sameMap: 'af' },
      // anderer Platz, aber keine Karte vorgegeben
      other: { pool: 'airfields', distinctFrom: ['af'] },
      cs: { pool: 'callsigns.fighter', distinctFrom: ['af'] },
    }
    expect(mapPartners(specs, 'af').map((p) => p.name)).toEqual(['dest', 'alt'])
    expect(mapPartners(specs, 'dest').map((p) => p.name)).toEqual(['alt'])
    expect(mapPartners(specs, 'home')).toEqual([])
    expect(mapPartners(specs, 'fehlt')).toEqual([])
  })

  it('der Testinhalt hat die erwarteten Plätze', () => {
    expect(MINI_AIRFIELDS.map((a) => a.id)).toEqual(['lakeside', 'westport'])
    expect(
      content(true)
        .airfields.map((a) => a.id)
        .sort(),
    ).toEqual(['dana', 'dirk', 'dora', 'felsen', 'lakeside', 'solo', 'westport'])
  })
})

describe('Inhalte: Zielplätze', () => {
  const index = contentResult.index!

  /** Alle Variablensätze mit einem Platz, der auf der Karte eines anderen liegen und sich von ihm unterscheiden muss. */
  function sets(): { where: string; vars: Record<string, VarSpec>; pairs: [string, string][] }[] {
    const out: ReturnType<typeof sets> = []
    const add = (where: string, vars: Record<string, VarSpec> | undefined) => {
      const pairs = Object.keys(vars ?? {}).flatMap((name) =>
        mapPartners(vars!, name).map((p): [string, string] => [name, p.name]),
      )
      if (pairs.length) out.push({ where, vars: vars!, pairs })
    }
    for (const x of index.exchanges.values()) add(`Funkspruch ${x.id}`, x.vars)
    for (const sc of index.scenarios.values()) add(`Szenario ${sc.id}`, sc.vars)
    for (const d of index.drills.values()) {
      if (!('vars' in d) || !d.vars) continue
      const call =
        'call' in d && typeof d.call === 'string' ? index.exchanges.get(d.call) : undefined
      add(`Übung ${d.id}`, { ...call?.vars, ...d.vars })
    }
    return out
  }

  it('Start- und Zielplatz sind nie derselbe – mit jedem Sim-Profil', () => {
    const all = sets()
    expect(all.some((s) => s.where === 'Funkspruch m3-ifr-clearance')).toBe(true)
    const failed: string[] = []
    for (const s of all) {
      for (const sims of [[], ['dcs'], ['bms'], ['il2']] as Sim[][]) {
        for (let i = 0; i < 12; i++) {
          const v = resolveVars(s.vars, {
            rng: createRng(`ziel-${s.where}-${sims.join('+')}-${i}`),
            content: index,
            self,
            sims,
          })
          for (const [a, b] of s.pairs) {
            if (v[a].text === v[b].text)
              failed.push(
                `${s.where} (${sims.join('+') || 'ohne Profil'}, Seed ${i}): ${b} = ${a} = ${v[a].text}`,
              )
          }
        }
      }
    }
    expect(failed).toEqual([])
  }, 30_000)
})
