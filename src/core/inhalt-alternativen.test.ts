/**
 * Gleichwertige Formulierungen in den Inhalten: Was im Funk genauso gilt, muss die Bewertung auch so nehmen – gemessen
 * mit `scoreCall` gegen die aufgelösten Funksprüche aus `content/`.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { createRng } from './random/rng'
import { resolveDrill, resolveExchange, resolveScenario } from './drills/resolve'
import type { ResolvedSegment } from './drills/types'
import type { VarSpec } from './content/schema'
import { spokenCallsign } from './phraseology/spoken'
import { matchTyped } from './phraseology/normalize'
import { scoreCall, type CallScore } from './scoring/score'
import type { SelfCallsign } from './random/vars'

const index = contentResult.index!
const COLT: SelfCallsign = { name: 'Colt', flight: 2, position: 1, size: 2 }
const env = (seed: string, self: SelfCallsign = COLT) => ({
  rng: createRng(seed),
  content: index,
  self,
})

/** Der Funkspruch, wie man ihn tippt; `swap` ersetzt einzelne Teile (Index → Text, null = weglassen). */
function say(segs: readonly ResolvedSegment[], swap: Record<number, string | null> = {}): string {
  return segs
    .flatMap((s, i) => (i in swap ? (swap[i] === null ? [] : [swap[i]!]) : [s.text]))
    .join(', ')
}
const at = (
  segs: readonly ResolvedSegment[],
  pred: (s: ResolvedSegment) => boolean,
  what: string,
): number => {
  const i = segs.findIndex(pred)
  if (i < 0) throw new Error(`Teil „${what}“ fehlt in: ${say(segs)}`)
  return i
}
const textIs = (t: string) => (s: ResolvedSegment) => s.text === t
const startsWith = (t: string) => (s: ResolvedSegment) => s.text.startsWith(t)

const describeScore = (input: string, r: CallScore) =>
  `„${input}“ → ${r.score.toFixed(2)} ${r.issues.join(' | ')}`
/** Richtig, volle Punkte, nichts Zusätzliches. */
function expectClean(input: string, segs: readonly ResolvedSegment[]) {
  const r = scoreCall(input, segs)
  expect(
    r.correct && !r.weak && r.score > 0.999 && r.extras.length === 0,
    describeScore(input, r),
  ).toBe(true)
}
/** Richtig, aber als „gilt – nicht ganz nach Vorschrift“. */
function expectWeak(input: string, segs: readonly ResolvedSegment[]) {
  const r = scoreCall(input, segs)
  expect(r.correct && r.weak, describeScore(input, r)).toBe(true)
}

/** Eigene Funksprüche eines Szenarios (alle Schritte mit `you`). */
const ownCalls = (id: string, seed = id, self = COLT) =>
  resolveScenario(index.scenarios.get(id)!, env(seed, self)).steps.flatMap((st) =>
    st.you ? [st.you.transmission.segments] : [],
  )
/** Der eigene Funkspruch eines Szenarios, der den Teil enthält. */
function ownCall(id: string, pred: (s: ResolvedSegment) => boolean, seed = id): ResolvedSegment[] {
  const segs = ownCalls(id, seed).find((x) => x.some(pred))
  if (!segs) throw new Error(`${id}: kein eigener Funkspruch mit dem gesuchten Teil`)
  return segs
}
/** Die erste eigene Übertragung eines Funkspruchs (calls/*.yaml). */
function ownTransmission(
  id: string,
  opts: { seed?: string; as?: string; extra?: Record<string, VarSpec>; nth?: number } = {},
): ResolvedSegment[] {
  const x = resolveExchange(index.exchanges.get(id)!, env(opts.seed ?? id), {
    as: opts.as,
    extra: opts.extra,
  })
  return x.transmissions.filter((t) => t.you && !t.skip)[opts.nth ?? 0].segments
}

// ---------------------------------------------------------------------------
// Der Lead auf externen Netzen: eigenes und Flight-Rufzeichen gelten beide
// ---------------------------------------------------------------------------

/** Würfe mit verschiedenen Namen und Flight-Nummern (auch 1: „Colt one one“ / „Colt one“). */
const SELVES: SelfCallsign[] = [
  { name: 'Colt', flight: 2, position: 1, size: 2 },
  { name: 'Uzi', flight: 1, position: 1, size: 4 },
  { name: 'Springfield', flight: 9, position: 1, size: 2 },
  { name: 'Dodge', flight: 5, position: 1, size: 4 },
]

/** Beide Formen des eigenen Rufzeichens aus dem Sprecher („Hawg 2-1“) – der Name kann aus einem Pool kommen. */
function leadForms(speaker: string): [string, string] | null {
  const m = /^(.+) (\d)-1$/.exec(speaker)
  return m ? [spokenCallsign(m[1], Number(m[2]), 1), spokenCallsign(m[1], Number(m[2]))] : null
}

/** Jedes eigene Rufzeichen-Segment muss beide Formen voll annehmen. */
function bothFormsFailures(
  where: string,
  speaker: string,
  segs: readonly ResolvedSegment[],
): string[] {
  const forms = leadForms(speaker)
  if (!forms) return []
  const failed: string[] = []
  segs.forEach((s, i) => {
    if (s.role !== 'callsign' || !forms.includes(s.text)) return
    for (const form of forms) {
      const input = say(segs, { [i]: form })
      const r = scoreCall(input, segs)
      if (!r.correct || r.weak || r.score < 0.999)
        failed.push(`${where}: ${describeScore(input, r)}`)
    }
  })
  return failed
}

/**
 * Stellen, an denen der Inhalt beide Formen anbietet, die Bewertung die andere Form aber noch nicht voll nimmt. Hier
 * fehlt nichts im Inhalt – die Lücke liegt in der Bewertung; ist sie behoben, kommt der Eintrag weg.
 */
const SCORER_GAPS: Record<string, string> = {}

describe('Lead: eigenes Rufzeichen und Flight-Rufzeichen gelten beide', () => {
  const leadScenarios = [...index.scenarios.values()].filter((sc) => sc.as === 'lead')

  it('es gibt Szenarien als Lead', () => {
    expect(leadScenarios.length).toBeGreaterThanOrEqual(10)
  })

  it.each(leadScenarios.map((sc) => [sc.id]))(
    '%s: jedes eigene Rufzeichen in beiden Formen',
    (id) => {
      const failed: string[] = []
      let checked = 0
      SELVES.forEach((self, k) => {
        const sc = resolveScenario(index.scenarios.get(id)!, env(`lead-${id}-${k}`, self))
        sc.steps.forEach((st, i) => {
          if (!st.you) return
          const t = st.you.transmission
          const forms = leadForms(t.speaker)
          if (forms)
            checked += t.segments.filter(
              (s) => s.role === 'callsign' && forms.includes(s.text),
            ).length
          if (`${id}@${i + 1}` in SCORER_GAPS) return
          failed.push(...bothFormsFailures(`Schritt ${i + 1} (${st.stage})`, t.speaker, t.segments))
        })
      })
      expect(failed.slice(0, 8), `${failed.length} Fälle`).toEqual([])
      // Am Träger spricht der Lead meist mit der Side Number, ein Schritt mit Rufzeichen kommt aber in jedem Szenario vor
      expect(checked).toBeGreaterThan(0)
    },
  )
})

describe('Einstufung E1: der Lead beim AWACS mit beiden Rufzeichenformen', () => {
  const placement = index.modules
    .get('e1')!
    .placement!.drills.filter((id) => index.drills.get(id)?.type === 'call')

  it('die Einstufung hat Funkspruch-Aufgaben', () => {
    expect(placement).toEqual(
      expect.arrayContaining(['m4-l3-call-feet', 'm5-l1-call-checkin', 'm5-l5-call-declare']),
    )
  })

  it.each(placement.map((id) => [id]))('%s', (id) => {
    const failed: string[] = []
    let checked = 0
    SELVES.forEach((self, k) => {
      const d = resolveDrill(index.drills.get(id)!, env(`e1-${id}-${k}`, self))
      if (d.kind !== 'call' || d.transmission === null)
        throw new Error(`${id}: Funkspruch-Aufgabe erwartet`)
      const t = d.exchange.transmissions[d.transmission]
      const forms = leadForms(t.speaker)!
      checked += t.segments.filter((s) => s.role === 'callsign' && forms.includes(s.text)).length
      failed.push(...bothFormsFailures(id, t.speaker, t.segments))
    })
    expect(checked).toBe(SELVES.length)
    expect(failed, `${failed.length} Fälle`).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// Einzelne gleichwertige Formulierungen
// ---------------------------------------------------------------------------

describe('Lost Wingman: das eigene Rufzeichen vorn', () => {
  const segs = ownCall('g5-s1-ifr-verband', textIs('wings level'))
  // Fluglage, Kurs, Höhe, Geschwindigkeit – ohne den freien Absender am Ende
  const values = segs
    .slice(at(segs, textIs('wings level'), 'wings level'))
    .filter((s) => s.role !== 'callsign')
    .map((s) => s.text)

  it('„Colt two one, wings level …“ ist richtig – statt „Two“ und nach „Two“', () => {
    expectClean(['Colt two one', ...values].join(', '), segs)
    expectClean(['Colt two', ...values].join(', '), segs)
    expectClean(['Two', 'Colt two one', ...values].join(', '), segs)
    expectClean(['Two', ...values].join(', '), segs)
    expectClean(['Two', ...values, 'Colt two one'].join(', '), segs)
  })

  it('ganz ohne Rufzeichen bleibt es falsch', () => {
    expect(scoreCall(values.join(', '), segs).correct).toBe(false)
  })

  it('auch im Funkspruch der Lektion (als Lead)', () => {
    const x = resolveExchange(index.exchanges.get('m4-lost-wingman')!, env('lw'), { as: 'lead' })
    const lead = x.transmissions[1].segments
    const vals = lead
      .slice(at(lead, (s) => s.role === 'info' && s.critical === true, 'Fluglage'))
      .filter((s) => s.role !== 'callsign')
      .map((s) => s.text)
    expectClean(['Colt two one', ...vals].join(', '), lead)
    expectClean(['Two', 'Colt two one', ...vals].join(', '), lead)
  })
})

describe('Platznamen: die kurze Form gilt überall', () => {
  const senaki = { af: { pool: 'airfields', where: { id: 'senaki-kolkhi' } } as VarSpec }

  it('Selbstansage „Senaki Traffic … Senaki“ ist richtig', () => {
    const segs = ownTransmission('m3-traffic-taxi', { extra: senaki })
    expect(segs[0].text).toBe('Senaki-Kolkhi Traffic')
    expectClean(say(segs).replace(/Senaki-Kolkhi/g, 'Senaki'), segs)
    expectClean(say(segs), segs)
  })

  it('„Senaki Approach“ ist richtig, ohne „zusätzlich: senaki“', () => {
    const segs = ownTransmission('m1-radio-check-readability', { extra: { airfield: senaki.af } })
    const input = say(segs).replace(/Senaki-Kolkhi/g, 'Senaki')
    expect(input).toMatch(/^Senaki Approach/)
    expectClean(input, segs)
  })

  it('in der Platzrunde ohne Tower: jede Ansage mit dem kurzen Namen', () => {
    for (let i = 0; i < 30; i++) {
      const calls = ownCalls('g1-s1-platzrunde', `runde-${i}`)
      if (!calls[0][0].text.startsWith('Senaki-Kolkhi')) continue
      for (const segs of calls) expectClean(say(segs).replace(/Senaki-Kolkhi/g, 'Senaki'), segs)
      return
    }
    throw new Error('Senaki-Kolkhi nicht gewürfelt')
  })
})

describe('„full stop“ im Queranflug', () => {
  it('Platzrunde, Runde 2: im Queranflug gilt es, im Gegenanflug gehört es dazu', () => {
    const calls = ownCalls('g1-s1-platzrunde')
    const base = calls.filter((s) => s.some((x) => x.text === 'left base'))
    expect(base).toHaveLength(2)
    const [round1, round2] = base
    // Runde 2 endet mit der Landung
    const k = at(round2, textIs('full stop'), 'full stop')
    expect(round2[k].optional).toBe(true)
    expectClean(say(round2), round2)
    expectClean(say(round2, { [k]: null }), round2)
    // Runde 1: touch-and-go
    expectClean(say(round1), round1)
    expectClean(say(round1, { [at(round1, textIs('touch-and-go'), 'touch-and-go')]: null }), round1)
    const downwind = calls.find(
      (s) => s.some((x) => x.text === 'left downwind') && s.some((x) => x.text === 'full stop'),
    )!
    expect(downwind.find((x) => x.text === 'full stop')!.optional).toBeUndefined()
  })
})

describe('CAS: gleichwertige Antworten an den JTAC', () => {
  const CAS = ['track-c-s1-auf-station', 'track-c-s2-hawg-auf-station', 'gm-s2-cas']

  it.each(CAS.map((id) => [id]))('%s: „ready for nine-line“, „switching …“, „at <IP>“', (id) => {
    // Antwort auf „advise when ready for nine-line“
    const nl = ownCalls(id).find((s) =>
      s.some((x) => x.text === 'ready to copy' && x.alt?.includes('ready for nine-line')),
    )!
    expect(nl, 'Antwort auf den 9-Line').toBeDefined()
    const r = at(nl, textIs('ready to copy'), 'ready to copy')
    for (const v of [
      'ready for nine-line',
      'ready for 9-line',
      'ready for the nine-line',
      'ready to copy nine-line',
    ])
      expectClean(say(nl, { [r]: v }), nl)
    // Übergabe vom AWACS: „contact <JTAC>, fox mike“
    const fox = ownCall(id, textIs('fox mike'))
    const jtac = fox[0]
      .alt!.find((a) => a.endsWith(' fox mike') && !a.startsWith('contact'))!
      .replace(' fox mike', '')
    for (const v of [
      `switching ${jtac}`,
      `switching to ${jtac}`,
      `switching to ${jtac} fox mike`,
      'switching fox mike',
    ])
      expectClean(say(fox, { 0: v }), fox)
    // Check-in am IP
    const ci = ownCall(id, textIs('abort code in the clear'))
    const k = at(ci, startsWith('IP '), 'IP')
    const ip = ci[k].text.slice(3)
    for (const v of [`at ${ip}`, `at IP ${ip}`]) expectClean(say(ci, { [k]: v }), ci)
  })

  it.each(['track-c-s2-hawg-auf-station', 'gm-s2-cas'].map((id) => [id]))(
    '%s: „ready for situation update“',
    (id) => {
      const sit = ownCalls(id).find((s) =>
        s.some((x) => x.alt?.includes('ready for situation update')),
      )!
      expect(sit).toBeDefined()
      expectClean(
        say(sit, {
          [at(sit, textIs('ready to copy'), 'ready to copy')]: 'ready for situation update',
        }),
        sit,
      )
    },
  )

  it('Lektion E3: Game Plan und Remarks', () => {
    const gp = ownTransmission('track-c-gameplan')
    expectClean(
      say(gp, { [at(gp, textIs('ready to copy'), 'ready to copy')]: 'ready for nine-line' }),
      gp,
    )
    const rm = ownTransmission('track-c-nineline')
    expectClean(
      say(rm, { [at(rm, textIs('ready to copy remarks'), 'remarks')]: 'ready for remarks' }),
      rm,
    )
    const ci = ownTransmission('track-c-checkin')
    const k = at(ci, startsWith('IP '), 'IP')
    expectClean(say(ci, { [k]: `at ${ci[k].text.slice(3)}` }), ci)
  })
})

describe('Marshal: DCS-Reihenfolge und DCS-Wortlaut', () => {
  /** Die Anmeldung in der Reihenfolge des Supercarrier Guide: holding hands vorn, die Anzahl nach angels. */
  function dcsOrder(segs: readonly ResolvedSegment[], position = (t: string) => t): string {
    const t = (pred: (s: ResolvedSegment) => boolean, what: string) =>
      segs[at(segs, pred, what)].text
    return [
      'Marshal',
      segs[1].text,
      t(startsWith('holding hands'), 'holding hands'),
      position(t((s) => s.role === 'position', 'Position')),
      t(startsWith('angels'), 'angels'),
      t(textIs('flight of two'), 'flight of two'),
      t(startsWith('low state'), 'low state'),
    ].join(', ')
  }
  const moms = (p: string) => p.replace("mother's", "marking mom's")

  it.each(['gm-s3-traeger', 'z-traeger-s1-case1'].map((id) => [id]))(
    '%s: holding hands vorn ist gleichwertig',
    (id) => {
      for (let i = 0; i < 6; i++) {
        const segs = ownCall(id, startsWith('holding hands'), `${id}-${i}`)
        expectClean(dcsOrder(segs), segs)
        expectClean(dcsOrder(segs, moms), segs)
      }
    },
  )

  it('Funkspruch der Lektion: holding hands vorn ist gleichwertig', () => {
    for (let i = 0; i < 6; i++) {
      const segs = ownTransmission('z-traeger-marshal-checkin', { seed: `mc-${i}` })
      expectClean(dcsOrder(segs), segs)
    }
  })

  it("„mom's … for …“ ohne „marking“ gilt in der Anmeldung und in der Positions-Übung", () => {
    const segs = ownTransmission('z-traeger-marshal-checkin')
    const k = at(segs, (s) => s.role === 'position', 'Position')
    expectClean(say(segs, { [k]: segs[k].text.replace("mother's", "mom's") }), segs)
    for (const id of [
      'gm-s3-traeger',
      'z-traeger-s1-case1',
      'z-traeger-s2-case3-hornet',
      'z-traeger-s3-case3-tomcat',
    ]) {
      const c = ownCall(id, startsWith("mother's"))
      const p = at(c, startsWith("mother's"), "mother's")
      expectClean(say(c, { [p]: c[p].text.replace("mother's", "mom's") }), c)
    }
    const d = resolveDrill(index.drills.get('z-traeger-marshal-position')!, env('pos'))
    if (d.kind !== 'input') throw new Error('Eingabe-Übung erwartet')
    const mother = d.accept[0]
    expect(mother).toMatch(/^mother's /)
    expect(matchTyped(mother.replace("mother's", "mom's"), d.accept)).not.toBeNull()
    expect(matchTyped(mother.replace("mother's", 'moms'), d.accept)).not.toBeNull()
  })

  it('„push time …“ gilt für die Anflugzeit – Intercom und Readback', () => {
    const ics = ownTransmission('z-traeger-f14-marshal-ics')
    const k = at(ics, startsWith('approach time'), 'approach time')
    expectClean(say(ics, { [k]: ics[k].text.replace('approach time', 'push time') }), ics)
    const rb = ownTransmission('z-traeger-marshal-case3')
    const e = at(rb, startsWith('expected approach time'), 'expected approach time')
    expectClean(say(rb, { [e]: rb[e].text.replace('expected approach time', 'push time') }), rb)
  })
})

describe('Weitere gleichwertige und schwache Formen', () => {
  it('„runway … vacated“ gilt, aber als ICAO-Form mit Hinweis', () => {
    const segs = ownCall('g1-s1-platzrunde', startsWith('clear of runway'))
    const k = at(segs, startsWith('clear of runway'), 'clear of runway')
    expectWeak(
      say(segs, { [k]: segs[k].text.replace(/^clear of (runway .*)$/, '$1 vacated') }),
      segs,
    )
  })

  it('„BRAA“ statt „bogey dope“ zu einer genannten Gruppe', () => {
    const segs = ownTransmission('m5-bogey-dope-group')
    expectClean(say(segs, { [at(segs, textIs('bogey dope'), 'bogey dope')]: 'BRAA' }), segs)
  })

  it('Tanker-Push: Flight-Rufzeichen statt Name, blanke Kanalnummer', () => {
    const segs = ownCall('z-tanker-s1-boom', textIs('push'))
    const k = at(segs, (s) => s.role === 'info', 'Ziel')
    const channel = segs[k].alt!.find((a) =>
      /^(zero|one|two|three|four|five|six|seven|eight|niner)( (zero|one|two|three|four|five|six|seven|eight|niner))*$/.test(
        a,
      ),
    )
    expect(channel, 'Kanal als Zahl').toBeDefined()
    expectClean(say(segs, { 0: 'Colt two', [k]: channel! }), segs)
  })

  it('„two ship“ statt „flight of two“ und „taxi“ statt „request taxi“', () => {
    const segs = ownCall('gm-s1-dca', textIs('request taxi'))
    const input = say(segs, { [at(segs, textIs('flight of two'), 'flight of two')]: 'two ship' })
    expectClean(input, segs)
    expectClean(say(segs, { [at(segs, textIs('request taxi'), 'request taxi')]: 'taxi' }), segs)
  })

  it('„request overhead“ ohne Bahn gilt mit Hinweis', () => {
    const segs = ownCall('gm-s1-dca', startsWith('overhead runway'))
    expectWeak(
      say(segs, { [at(segs, startsWith('overhead runway'), 'overhead')]: 'request overhead' }),
      segs,
    )
  })

  it('„notching <Himmelsrichtung>“ gilt mit Hinweis', () => {
    const segs = ownCall('e2-s1-zwei-gegen-picture', startsWith('notch '))
    const k = at(segs, startsWith('notch '), 'notch')
    const dir = segs[k].weak!.find((w) => /^notching [a-z]+$/.test(w))!
    expectWeak(say(segs, { [k]: dir }), segs)
  })
})
