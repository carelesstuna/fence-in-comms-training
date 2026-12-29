/**
 * Taktik-Inhalte (AWACS/GCI, CAS, Träger, Warbirds): Profilfilter für sim-spezifische Übungen, Korea-Epoche,
 * Fox-Call und Alpha Check, Restmunition beim Check-out, Pigeons und spätere Position, Quittung des JTAC und Höhen am
 * Platz in den Missionen.
 */
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { contentResult } from '../content'
import type { Scenario, VarSpec } from './content/schema'
import { createRng } from './random/rng'
import { resolveVars, type SelfCallsign } from './random/vars'
import {
  buildCasArea,
  loadValue,
  perAttack,
  pickLoad,
  remainingLoad,
  type CasArea,
} from './random/cas'
import { matchesProfile, resolveDrill, resolveScenario } from './drills/resolve'
import type { ResolvedScenario, ResolvedScenarioStep, ResolvedSegment } from './drills/types'
import { scoreCall } from './scoring/score'
import { repliesTo } from './drills/gegenstelle'
import { cardinal } from './phraseology/spoken'
import { rawContent } from './content/test-files'

const index = contentResult.index!
const SELF: SelfCallsign = { name: 'Colt', flight: 2, position: 1, size: 2 }
const env = (seed: string) => ({ rng: createRng(seed), content: index, self: SELF })
const scenario = (id: string) => index.scenarios.get(id)!
const resolve = (id: string, seed = id): ResolvedScenario =>
  resolveScenario(scenario(id), env(seed))
const raw = rawContent

const join = (segs: readonly ResolvedSegment[]) => segs.map((s) => s.text).join(', ')
const replyText = (st: ResolvedScenarioStep) => st.reply.map((t) => join(t.segments)).join(' | ')
/** Der Schritt, dessen eigener Funkspruch einen Teil mit diesem Text enthält. */
function stepWith(
  sc: ResolvedScenario,
  pred: (s: ResolvedSegment) => boolean,
): ResolvedScenarioStep {
  const st = sc.steps.find((x) => x.you?.transmission.segments.some(pred))
  if (!st) throw new Error(`${sc.id}: kein eigener Funkspruch mit dem gesuchten Teil`)
  return st
}
/** Richtig, volle Punkte, nichts Zusätzliches. */
function expectClean(input: string, segs: readonly ResolvedSegment[]) {
  const r = scoreCall(input, segs)
  expect(
    r.correct && r.score > 0.999 && r.extras.length === 0,
    `„${input}“ → ${r.score.toFixed(2)} ${r.issues.join(' | ')}`,
  ).toBe(true)
}

// ---------------------------------------------------------------------------
// Profilfilter: sim-spezifische Warbird-Inhalte
// ---------------------------------------------------------------------------

describe('Warbirds: DCS-Inhalte nur im DCS-Profil', () => {
  it('die Übung zum ATC-Menü „I’m lost“ erscheint nicht bei IL-2 mit P-51D, wohl aber bei DCS', () => {
    const d = index.drills.get('w-l1-azimuth')!
    expect(matchesProfile(d, { sims: ['il2'], aircraft: ['p51'] })).toBe(false)
    expect(matchesProfile(d, { sims: ['dcs'], aircraft: ['p51'] })).toBe(true)
    expect(matchesProfile(d, { sims: ['dcs'], aircraft: ['f16'] })).toBe(false)
  })

  it('Lektion w-l1 erklärt Funkmenü (F5) und SRS nur im DCS-Kasten', () => {
    const md = raw['/content/lessons/z-warbirds/01-warbird-funk.md']
    const outside = md.replace(/^:::sim\{[^}]*\}[\s\S]*?^:::$/gm, '')
    expect(outside).not.toMatch(/F5/)
    expect(outside).not.toMatch(/\bSRS\b/)
    // Der DCS-Kasten selbst ist noch da
    expect(md).toMatch(/:::sim\{sim=dcs\}[\s\S]*F5 – ATC[\s\S]*?:::/)
  })

  it('der IL-2-Hinweis zur Leitstelle setzt nicht nur SRS voraus', () => {
    const il2 = scenario('w-s1-scramble-gci').kneeboard!.where!.il2!
    expect(il2).toMatch(/IL-2 Korea/)
    expect(il2).toMatch(/Befehlsfenster/)
  })
})

// ---------------------------------------------------------------------------
// Korea 1950–53: UN-Leitstelle, Brevity mit Epochenhinweis, tally-ho
// ---------------------------------------------------------------------------

describe('Leitstelle über Korea', () => {
  it('w-l3 nennt auch die Leitstelle der UN-Seite (Cho-do) und trennt alte und heutige Wörter', () => {
    const md = raw['/content/lessons/z-warbirds/03-leitstelle.md']
    expect(md).toMatch(/Cho-do/)
    expect(md).toMatch(/F-86/)
    expect(md).not.toMatch(/Die meisten stammen sogar aus der Zeit der Bodenleitstellen/)
    expect(md).toMatch(/BOGEY DOPE und BRAA dagegen stehen im heutigen Katalog/)
  })

  it('„tally-ho“ gilt nirgends als falsche Antwort', () => {
    const tally = resolve('w-s1-scramble-gci').steps.find((st) => st.you?.mode === 'choice')!
    const wrong = tally.you!.options.filter((_, i) => i !== tally.you!.correct)
    expect(wrong.some((o) => /tally-ho/i.test(o))).toBe(false)
    expect(tally.explain).toMatch(/tally-ho/)
    const drills = parse(raw['/content/drills/w.yaml']) as { id: string; options?: string[] }[]
    expect(drills.find((d) => d.id === 'w-l3-tally')!.options).not.toContain('tally-ho')
  })

  it('w-s1 weist BRAA und BOGEY DOPE als heutigen Katalog aus', () => {
    const st = resolve('w-s1-scramble-gci').steps.find((x) => /BRAA/.test(x.explain ?? ''))!
    expect(st.explain).toMatch(/heutigen\s+Brevity-Katalog/)
  })
})

// ---------------------------------------------------------------------------
// Fox-Call: Two im selben Format, hostile in der Musterlösung
// ---------------------------------------------------------------------------

describe('Fox-Call (ATP 3-52.4, S. 51)', () => {
  for (const id of ['e2-s1-zwei-gegen-picture', 'gm-s1-dca']) {
    it(`${id}: „hostile“ gehört zur Musterlösung, Two funkt mit Bullseye, Höhe und hostile`, () => {
      const sc = resolve(id)
      const st = stepWith(sc, (s) => s.text === 'fox three')
      const segs = st.you!.transmission.segments
      expect(segs.find((s) => s.text === 'hostile')).toMatchObject({ optional: true })
      // Mit und ohne hostile voll richtig
      expectClean(join(segs), segs)
      expectClean(join(segs.filter((s) => s.text !== 'hostile')), segs)
      // Two im selben Format: Gruppe mit Bullseye, Höhe, hostile
      const two = replyText(st)
      expect(two).toMatch(/fox three, trail group bullseye \S/)
      expect(two).toMatch(/hostile$/)
    })
  }

  it('der Fox-Call im Funkspruch nimmt „hostile“ an', () => {
    const call = index.exchanges.get('e2-fox-call')!
    const own = call.transmissions.find((t) => t.you)!
    expect(own.segments.find((s) => s.text === 'hostile')).toMatchObject({ optional: true })
  })
})

// ---------------------------------------------------------------------------
// Alpha Check beim Check-in (ATP 3-52.4, S. 8)
// ---------------------------------------------------------------------------

describe('Alpha Check in E2 und GM', () => {
  for (const id of ['e2-s1-zwei-gegen-picture', 'gm-s1-dca', 'gm-s3-traeger']) {
    it(`${id}: Alpha Check darf angefragt werden, und der AWACS antwortet darauf`, () => {
      const sc = resolve(id)
      const st = stepWith(sc, (s) => s.text === 'checking in as fragged')
      const segs = st.you!.transmission.segments
      const alpha = segs.find((s) => s.text === 'request alpha check bullseye')
      expect(alpha).toMatchObject({ optional: true })
      expectClean(join(segs), segs)
      expectClean(join(segs.filter((s) => s !== alpha)), segs)
      expect(replyText(st)).toMatch(/contact, alpha check bullseye \S+/)
    })
  }

  it('der Funkspruch an der Nahtstelle zum AWACS hat den Alpha Check samt Antwort', () => {
    const call = index.exchanges.get('gm-naht-awacs')!
    const checkIn = call.transmissions.find(
      (t) => t.you && t.segments.some((s) => s.text === 'checking in as fragged'),
    )!
    expect(checkIn.segments.find((s) => s.text === 'request alpha check bullseye')).toMatchObject({
      optional: true,
    })
    const answer = call.transmissions[call.transmissions.indexOf(checkIn) + 1]
    expect(answer.segments.some((s) => s.text.startsWith('alpha check bullseye'))).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Restmunition beim Check-out
// ---------------------------------------------------------------------------

describe('Bewaffnung und Restmunition', () => {
  const pools = index.cas
  const areas = (n: number, aircraft = 'a10'): CasArea[] =>
    Array.from({ length: n }, (_, i) => buildCasArea(createRng(`load/${i}`), { aircraft }, pools))

  it('die gewürfelte Waffe steckt immer in der Ladung des Flights', () => {
    for (const aircraft of ['a10', 'f16', 'ah64'])
      for (const a of areas(150, aircraft))
        expect(
          a.load.map((l) => l.weapon.id),
          `${aircraft}: ${a.weapon.id}`,
        ).toContain(a.weapon.id)
  })

  it('Stück je Angriff aus der Wirkung; Kanone und Raketen ohne Stückzahl', () => {
    const w = (id: string) => pools.weapons.find((x) => x.id === id)!
    expect(perAttack(w('gbu12'))).toBe(1)
    expect(perAttack(w('mk82'))).toBe(2)
    expect(perAttack(w('agm65'))).toBe(1)
    expect(perAttack(w('gau8'))).toBe(0)
    expect(perAttack(w('hydra'))).toBe(0)
  })

  it('Restmunition: abgezogen wird nur die benutzte Waffe, Aufgebrauchtes fällt weg', () => {
    const w = (id: string) => pools.weapons.find((x) => x.id === id)!
    const load = pickLoad(createRng('x'), w('mk82'), 'a10', pools)
    expect(loadValue(load)).toMatchObject({
      text: '4 Mk-82, 2 Maverick, 30 mm',
      spoken: 'four Mk-82, two Maverick, thirty millimeter',
    })
    expect(loadValue(remainingLoad(load, w('mk82'), 1)).text).toBe('2 Mk-82, 2 Maverick, 30 mm')
    expect(loadValue(remainingLoad(load, w('mk82'), 2)).text).toBe('2 Maverick, 30 mm')
    // Ein Gun-Pass verbraucht keinen Posten
    const gunLoad = pickLoad(createRng('y'), w('gau8'), 'a10', pools)
    expect(remainingLoad(gunLoad, w('gau8'), 2)).toEqual(gunLoad)
    // Muster ohne feste Ladung: Waffe plus Kanone
    expect(loadValue(pickLoad(createRng('z'), w('gbu12'), 'f16', pools)).text).toBe(
      '4 GBU-12, 20 mm',
    )
  })

  it('gleicher Seed, gleiche Lage wie vor der Ladung – die Ladung würfelt für sich', () => {
    const a = buildCasArea(createRng('K7Q2'), {}, pools)
    expect(a.load).toEqual(buildCasArea(createRng('K7Q2'), {}, pools).load)
    // Diese Werte lieferte der Seed schon, bevor es die Ladung gab
    expect({
      w: a.weapon.id,
      grid: a.target.grid,
      laser: a.laserCode,
      ip: a.ip.name,
      hdg: a.hdgMag,
    }).toEqual({
      w: 'agm65',
      grid: '49324012',
      laser: '1682',
      ip: 'Walnut',
      hdg: 6,
    })
  })

  const cases: [string, number][] = [
    ['track-c-s2-hawg-auf-station', 1],
    ['gm-s2-cas', 2],
  ]
  for (const [id, attacks] of cases) {
    it(`${id}: Check-out mit „remaining …“ passend zum Ablauf, kein WINCHESTER`, () => {
      for (let i = 0; i < 12; i++) {
        const sc = resolve(id, `${id}/${i}`)
        const area = sc.steps.find((st) => st.decode)!.decode!.area
        const load = loadValue(area.load)
        const left = loadValue(remainingLoad(area.load, area.weapon, attacks))
        // Kneeboard und Check-in nennen dieselbe Ladung
        expect(sc.kneeboard!.rows.find((r) => r.label === 'Ordnance (flight)')!.value).toBe(
          load.text,
        )
        const checkIn = stepWith(sc, (s) => s.text === load.spoken)
        expect(checkIn.stage).toBe('Check-in')
        // Check-out: Lage und Musterlösung mit der Restmunition
        const out = sc.steps.find((st) => st.stage === 'Check-out')!
        expect(out.situation).toContain(left.text)
        expect(out.situation).not.toMatch(/keine Munition mehr/)
        const segs = out.you!.transmission.segments
        expect(segs.some((s) => /winchester/i.test(s.text))).toBe(false)
        expect(segs.some((s) => s.text === `remaining ${left.spoken}`)).toBe(true)
        expectClean(join(segs), segs)
      }
    })
  }

  it('die Ladung gilt für ein 2-ship: Szenarien mit {cas.load} fliegen fest mit zwei Flugzeugen, auch im 4-ship-Profil', () => {
    const withLoad = Object.entries(raw).filter(
      ([path, text]) => path.startsWith('/content/scenarios/') && text.includes('{cas.load'),
    )
    expect(withLoad.map(([path]) => path).sort()).toEqual([
      '/content/scenarios/gm-s2-cas.yaml',
      '/content/scenarios/track-c-s2-hawg-auf-station.yaml',
    ])
    for (const [path, text] of withLoad)
      expect(text.replace(/^\s*#.*$/gm, ''), path).not.toContain('{flightSize')
    const four = (id: string, i: number) =>
      resolveScenario(scenario(id), { ...env(`${id}/vier/${i}`), self: { ...SELF, size: 4 } })
    for (let i = 0; i < 6; i++) {
      const hawg = four('track-c-s2-hawg-auf-station', i)
      expect(hawg.kneeboard!.rows.find((r) => r.label === 'Flight')!.value).toBe('2× A-10C')
      expect(hawg.steps.find((st) => st.stage === 'Übergabe')!.situation).toContain('2× A-10C')
      const checkIn = stepWith(hawg, (s) => s.text === 'abort code in the clear').you!.transmission
        .segments
      expect(checkIn.some((s) => s.text === 'two A-10C')).toBe(true)
      expect(
        checkIn.some((s) => /four A-10|\b4 A-10/.test([s.text, ...(s.alt ?? [])].join(' | '))),
      ).toBe(false)
      const gm = four('gm-s2-cas', i)
      expect(gm.kneeboard!.rows.find((r) => r.label === 'Callsign')!.value).toMatch(/, 2 × A-10C$/)
      expect(stepWith(gm, (s) => s.text === 'two A-10C').stage).toBe('Check-in')
    }
  })

  it('gm-s2: beim AWACS gilt WINCHESTER nicht mehr als passende Zusatzangabe', () => {
    const sc = resolve('gm-s2-cas')
    const st = stepWith(sc, (s) => s.text === 'RTB')
    expect(st.you!.transmission.segments.some((s) => s.text === 'winchester')).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Pigeons und spätere Position
// ---------------------------------------------------------------------------

describe('Pigeons und die Position danach', () => {
  it('gm-s3: Das TACAN-Radial ist der Gegenkurs zu den Pigeons', () => {
    for (let i = 0; i < 30; i++) {
      const v = resolveVars(scenario('gm-s3-traeger').vars, env(`rad${i}`))
      const back = (v.pb.num! + 180) % 360 || 360
      expect(v.rad.num, `pigeons ${v.pb.text} → radial ${v.rad.text}`).toBe(back)
    }
  })

  for (const id of ['gm-s1-dca', 'gm-s2-cas']) {
    it(`${id}: Die Richtung vom Platz ist die Gegenrichtung der Pigeons`, () => {
      for (let i = 0; i < 30; i++) {
        const v = resolveVars(scenario(id).vars, env(`dir${i}`))
        expect(v.dir.text, `pigeons ${v.pb.text}`).toBe(cardinal(v.pb.num! + 180))
      }
    })
  }
})

// ---------------------------------------------------------------------------
// JTAC quittiert „IP inbound“ mit „continue“ (DCS A-10C, S. 786)
// ---------------------------------------------------------------------------

describe('JTAC auf „IP inbound“', () => {
  for (const id of ['track-c-s2-hawg-auf-station', 'gm-s2-cas']) {
    it(`${id}: der JTAC antwortet mit „continue“`, () => {
      const st = stepWith(resolve(id), (s) => s.text === 'IP inbound')
      expect(st.reply.map((t) => t.segments.map((s) => s.text).at(-1))).toEqual(['continue'])
    })
  }

  it('der Funkspruch zum Angriff hat das „continue“ nach „IP inbound“, die Übungen zeigen weiter IN und OFF', () => {
    const call = index.exchanges.get('track-c-attack')!
    expect(call.transmissions[1].segments.at(-1)!.text).toBe('continue')
    const drills = parse(raw['/content/drills/c-angriff.yaml']) as {
      id: string
      transmission?: number
    }[]
    const tx = (id: string) => call.transmissions[drills.find((d) => d.id === id)!.transmission!]
    expect(tx('track-c-l6-in').segments[1].text).toMatch(/^IN from the/)
    expect(tx('track-c-l6-off').segments[1].text).toMatch(/^OFF /)
  })

  it('auf einen „IP inbound“ ohne den Pflichtteil folgt „say again“ statt „continue“', () => {
    const st = stepWith(resolve('track-c-s2-hawg-auf-station'), (s) => s.text === 'IP inbound')
    const own = st.you!.transmission
    const input = join(own.segments.filter((s) => s.text !== 'IP inbound'))
    const out = repliesTo(
      own,
      { silent: false, detail: scoreCall(input, own.segments) },
      st.reply,
      [],
    )
    const said = out.flatMap((t) => t.segments.map((s) => s.text))
    expect(said).toContain('say again')
    expect(said).not.toContain('continue')
    // Richtig gefunkt: die Antwort bleibt
    expect(
      repliesTo(
        own,
        { silent: false, detail: scoreCall(join(own.segments), own.segments) },
        st.reply,
        [],
      ),
    ).toBe(st.reply)
  })
})

// ---------------------------------------------------------------------------
// Höhen am Platz in den Missionen
// ---------------------------------------------------------------------------

describe('GM-Missionen: Höhe über der Übergangsfläche', () => {
  const atOsan = (id: string): Scenario => {
    const sc = scenario(id)
    return {
      ...sc,
      vars: { ...sc.vars, af: { pool: 'airfields', where: { id: 'osan' } } as VarSpec },
    }
  }
  const cases: [string, RegExp][] = [
    ['gm-s1-dca', /^climbing /],
    ['gm-s2-cas', /^flight level /],
  ]
  for (const [id, segStart] of cases) {
    it(`${id}: am KTO-Platz Flight Level im Funk, Fuß im Lagetext – nie „FL… ft“`, () => {
      let levels = 0
      for (let i = 0; i < 40; i++) {
        const sc = resolveScenario(atOsan(id), env(`${id}/fl${i}`))
        for (const st of sc.steps)
          expect(st.situation ?? '', `${id} #${i}`).not.toMatch(/FL\d+\**\s*ft/)
        const st = sc.steps.find((x) =>
          x.you?.transmission.segments.some(
            (s) => /flight level/.test(s.text) && segStart.test(s.text),
          ),
        )
        if (!st) continue
        levels++
        expect(st.situation).toMatch(/\*\*1[4-9]\.000 ft\*\*/)
      }
      expect(levels).toBeGreaterThan(0)
    })
  }
})

// ---------------------------------------------------------------------------
// Verweise auf die Overhead-Lektion und Platzhalter ohne gewürfelte Lösung
// ---------------------------------------------------------------------------

describe('Verweis auf den Overhead in Modul 1', () => {
  it('Missionslektion, Checkride und DCA-Mission nennen die aktuelle Lektionsnummer', () => {
    const n = index.modules.get('g1')!.lessons.indexOf('g1-overhead') + 1
    expect(n).toBeGreaterThan(0)
    expect(raw['/content/lessons/gm/01-mission.md']).toContain(`| Modul 1, Lektion ${n}; Modul 5`)
    expect(raw['/content/lessons/gm/02-checkride.md']).toContain(
      `zurück über den Overhead (Modul 1, Lektion ${n})`,
    )
    const st = resolve('gm-s1-dca').steps.find(
      (x) =>
        /den Overhead kennst du/.test(x.situation ?? '') ||
        /den Overhead kennst du/.test(x.explain ?? ''),
    )!
    expect(`${st.situation ?? ''} ${st.explain ?? ''}`).toContain(
      `den Overhead kennst du aus Modul 1, Lektion ${n}.`,
    )
  })
})

describe('Platzhalter mit Zahlen in Taktik-Übungen und Missionen', () => {
  const FILES = ['c', 'c-angriff', 'e2', 'gm', 'm4', 'm5', 'w', 'exam-m5']
  const ids = FILES.flatMap((f) =>
    (parse(raw[`/content/drills/${f}.yaml`]) as { id: string }[]).map((d) => d.id),
  )
  /** Eine Zahl im Platzhalter, die als ganzes Wort in einer richtigen Antwort steht. */
  const verraet = (f: { label: string; placeholder?: string; accept: readonly string[] }) =>
    (f.placeholder?.match(/\d+(?:[.,]\d+)?/g) ?? []).some((n) =>
      f.accept.some((a) => a.split(/\s+/).includes(n)),
    )

  it('Übungen verraten keine gewürfelte Lösung („z. B. 6“ bei Kanal 6)', () => {
    expect(ids).toContain('gm-mission-frag-form')
    expect(ids).toContain('m5-l3-x-read-braa')
    const verstoesse = new Set<string>()
    for (const id of ids) {
      const d = index.drills.get(id)!
      if (d.type !== 'input' && d.type !== 'form') continue
      for (let i = 0; i < 80; i++) {
        const r = resolveDrill(d, env(`platzhalter/${id}/${i}`))
        const felder =
          r.kind === 'input'
            ? [{ label: '', placeholder: r.placeholder, accept: r.accept }]
            : r.kind === 'form'
              ? r.fields
              : []
        for (const f of felder)
          if (verraet(f)) verstoesse.add(`${id}/${f.label}: „${f.placeholder}“`)
      }
    }
    expect([...verstoesse]).toEqual([])
  })

  it('die Formulare der Missionen auch nicht', () => {
    const verstoesse = new Set<string>()
    for (const id of ['gm-s1-dca', 'gm-s2-cas', 'gm-s3-traeger', 'gm-s4-tanker'])
      for (let i = 0; i < 80; i++)
        for (const st of resolve(id, `platzhalter/${id}/${i}`).steps)
          for (const f of st.form?.fields ?? [])
            if (verraet(f)) verstoesse.add(`${id}/${f.label}: „${f.placeholder}“`)
    expect([...verstoesse]).toEqual([])
  })

  it('Rechenaufgaben (ROLEX, check left/right) zeigen keine Beispielzahl', () => {
    for (const id of [
      'm4-l2-rolex-plus',
      'm4-l2-rolex-minus',
      'm4-l5-check-right',
      'm4-l5-check-left',
    ]) {
      const r = resolveDrill(index.drills.get(id)!, env(id))
      expect(r.kind === 'input' && r.placeholder, id).not.toMatch(/\d/)
    }
  })
})
