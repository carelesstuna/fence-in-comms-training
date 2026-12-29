/**
 * Gegenstellen auf einen fehlerhaften Funkspruch, Texte in Szenarien und Checkride sowie das Debriefing.
 */
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { contentResult } from '../content'
import type { CallResult } from '../ui/scoring'
import { createRng } from './random/rng'
import { ownCallPrompt, reactPrompt, resolveDrill, resolveScenario } from './drills/resolve'
import type { Drill, ScenarioStep } from './content/schema'
import type { ResolvedScenario, ResolvedSegment, ResolvedTransmission } from './drills/types'
import { scoreCall, type CallScore } from './scoring/score'
import { confirms, missedParts, repliesTo } from './drills/gegenstelle'
import {
  criticalMisses,
  criticalOverview,
  criticalParts,
  evaluateCheckride,
} from './scoring/checkride'
import { formFeedback } from './drills/form'
import { scenarioLog, type LogState } from '../ui/scenarioLog'
import { andList, checkrideRules, debriefClosing, modelText, ownText } from '../ui/debriefing'
import { roleInfo } from '../ui/roles'
import { pickContent as pick } from './content/test-files'

const REACT_PROMPT = reactPrompt()
const OWN_CALL_PROMPT = ownCallPrompt()

const index = contentResult.index!

const resolve = (id: string, seed = 'gegenstelle') =>
  resolveScenario(index.scenarios.get(id)!, {
    rng: createRng(seed),
    content: index,
    self: { name: 'Colt', flight: 3, position: 1, size: 4 },
  })

const seg = (
  text: string,
  role: ResolvedSegment['role'],
  extra: Partial<ResolvedSegment> = {},
): ResolvedSegment => ({
  text,
  role,
  ...extra,
})
const tx = (
  speaker: string,
  segments: ResolvedSegment[],
  extra: Partial<ResolvedTransmission> = {},
): ResolvedTransmission => ({
  speaker,
  you: false,
  channel: 'radio',
  segments,
  ...extra,
})
const mine = (segments: ResolvedSegment[]) => tx('Du', segments, { you: true })
const texts = (t: ResolvedTransmission) => t.segments.map((s) => s.text)
const said = (text: string, own: ResolvedTransmission) => ({
  silent: false,
  detail: scoreCall(text, own.segments),
})
const SILENT = { silent: true }

/** Der Musterfunkspruch ohne die Teile, für die `drop` gilt. */
const without = (t: ResolvedTransmission, drop: (s: ResolvedSegment) => boolean) =>
  t.segments
    .filter((s) => !drop(s))
    .map((s) => s.text)
    .join(', ')

// ---------------------------------------------------------------------------

describe('Gegenstelle: Korrektur statt Bestätigung', () => {
  const marshalCall = tx('Marshal', [
    seg('two one five', 'addressee'),
    seg("marshal mother's zero four five radial", 'instruction'),
    seg('angels eight', 'value'),
  ])
  const readback = mine([
    seg('two one five', 'callsign', { critical: true }),
    seg('marshal on the zero four five radial', 'instruction', { critical: true }),
    seg('angels eight', 'value', { critical: true }),
  ])
  const correct = tx('Marshal', [
    seg('two one five', 'addressee'),
    seg('readback correct', 'proword'),
  ])

  it('falscher Readback: „negative“ und der richtige Teil in den Worten der Gegenstelle', () => {
    const call = said('two one five, marshal on the zero four five radial, angels six', readback)
    const out = repliesTo(readback, call, [correct], [marshalCall])
    expect(out).toHaveLength(1)
    expect(texts(out[0])).toEqual(['two one five', 'negative', 'angels eight'])
    expect(out[0].note).toBeTruthy()
  })

  it('„readback correct“ ohne vorherige Vorgabe: „negative“ mit dem Teil aus dem Readback', () => {
    const call = said('two one five, angels eight', readback)
    const out = repliesTo(readback, call, [correct], [])
    expect(texts(out[0])).toEqual([
      'two one five',
      'negative',
      'marshal on the zero four five radial',
    ])
  })

  it('der JTAC auf FM korrigiert mit „correction“ (wie in der CAS-Lektion)', () => {
    const own = mine([
      seg('Sandy three one', 'callsign'),
      seg('one eight niner zero feet', 'value', { critical: true }),
    ])
    const jtac = tx(
      'Mantis',
      [seg('Sandy three one', 'addressee'), seg('readback correct', 'proword')],
      { radio: 'fm' },
    )
    const out = repliesTo(own, said('Sandy three one, one eight zero zero feet', own), [jtac], [])
    expect(texts(out[0])).toEqual(['Sandy three one', 'correction', 'one eight niner zero feet'])
  })

  it('ohne sauberen IN-Call kein „cleared hot“, sondern „continue“', () => {
    const own = mine([
      seg('Sandy three one', 'callsign'),
      seg('IN from the north', 'intent', { critical: true }),
    ])
    const hot = tx('Mantis', [seg('Sandy three one', 'addressee'), seg('cleared hot', 'brevity')], {
      radio: 'fm',
    })
    const out = repliesTo(own, said('Sandy three one', own), [hot], [])
    expect(texts(out[0])).toEqual(['Sandy three one', 'continue'])
  })

  it('falsche Needles-Meldung: „disregard needles“ statt „concur“', () => {
    const own = mine([
      seg('two one five', 'callsign'),
      seg('needles', 'info'),
      seg('down and left', 'value', { critical: true }),
    ])
    const approach = tx('Approach', [seg('two one five', 'addressee'), seg('concur', 'proword')])
    const out = repliesTo(own, said('two one five, needles, up and right', own), [approach], [])
    expect(texts(out[0])).toEqual(['two one five', 'disregard needles'])
  })

  it('kennt die Gegenstelle den Wert nicht, fragt sie nach – das Rufzeichen bleibt', () => {
    const own = mine([
      seg('Wolf', 'addressee', { critical: true }),
      seg('check left four zero', 'instruction', { critical: true }),
    ])
    const two = tx('Wolf 1-2', [seg('Two', 'callsign')])
    const out = repliesTo(own, said('Wolf', own), [two], [])
    expect(texts(out[0])).toEqual(['Two', 'say again'])
  })

  it('richtiger Funkspruch: dieselben Antworten, unverändert', () => {
    const replies = [correct]
    const call = said('two one five, marshal on the zero four five radial, angels eight', readback)
    expect(repliesTo(readback, call, replies, [marshalCall])).toBe(replies)
  })

  it('auf Schweigen keine Bestätigung – neue Informationen bleiben', () => {
    const taxi = tx('Ground', [
      seg('Viper one one', 'addressee'),
      seg('taxi to parking via Bravo', 'instruction'),
    ])
    const out = repliesTo(readback, SILENT, [correct, taxi], [marshalCall])
    expect(out).toEqual([taxi])
  })

  it('nur die erste Bestätigung wird zur Korrektur, die übrigen Flugzeuge schweigen', () => {
    const replies = [
      correct,
      tx('Viper 1-2', [seg('Two', 'callsign')]),
      tx('Viper 1-3', [seg('Three', 'callsign')]),
    ]
    const out = repliesTo(readback, said('two one five, angels eight', readback), replies, [
      marshalCall,
    ])
    expect(out).toHaveLength(1)
    expect(texts(out[0])).toContain('negative')
  })

  it('ab dem nächsten eigenen Funkspruch bleibt alles, wie es ist', () => {
    const two = tx('Viper 1-2', [seg('Two', 'callsign')])
    const next = mine([seg('Viper', 'addressee')])
    const roger = tx('Ground', [seg('roger', 'proword')])
    const own = mine([
      seg('Viper', 'addressee', { critical: true }),
      seg('fence in', 'instruction', { critical: true }),
    ])
    const out = repliesTo(own, said('Viper', own), [two, next, roger], [])
    expect(texts(out[0])).toEqual(['Two', 'say again'])
    expect(out.slice(1)).toEqual([next, roger])
  })

  it('Antworten mit neuen Informationen bestätigen nichts', () => {
    const own = mine([
      seg('Ground', 'addressee'),
      seg('Viper one one', 'callsign'),
      seg('request taxi', 'request', { critical: true }),
    ])
    expect(
      confirms(
        tx('Ground', [
          seg('Viper one one', 'addressee'),
          seg('taxi to runway two seven via Alpha', 'instruction'),
        ]),
        own.segments,
      ),
    ).toBe(false)
    expect(
      confirms(
        tx('Ground', [seg('Viper one one', 'addressee'), seg('roger', 'proword')]),
        own.segments,
      ),
    ).toBe(true)
  })

  it('ein richtiger Wert in Ziffern ist auf der Frequenz kein Fehler', () => {
    const own = mine([seg('Viper', 'addressee'), seg('angels eight', 'value', { critical: true })])
    const detail = {
      slots: [
        { index: 0, status: 'ok' },
        { index: 1, status: 'wrong', form: true },
      ],
    } as unknown as CallScore
    expect(missedParts(own.segments, { silent: false, detail })).toEqual([])
  })
})

// ---------------------------------------------------------------------------

/** Was vor dem eigenen Funkspruch in Schritt `i` auf der Frequenz war. */
const earlierThan = (sc: ResolvedScenario, i: number) => [
  ...sc.steps.slice(0, i).flatMap((st) => [...st.hear, ...st.reply]),
  ...sc.steps[i].hear,
]

const typed = (text: string): CallResult => ({
  correct: false,
  score: 0.5,
  silent: false,
  text,
  detail: undefined,
})
const logState = (s: Partial<LogState>): LogState => ({
  step: 0,
  tuned: true,
  answered: true,
  blind: false,
  calls: {},
  results: {},
  ...s,
})

describe('Gegenstelle in den Szenarien', () => {
  const findStep = (sc: ResolvedScenario, pred: (i: number) => boolean) => {
    const i = sc.steps.findIndex((_, k) => pred(k))
    expect(i, sc.id).toBeGreaterThanOrEqual(0)
    return i
  }
  const replyHas = (sc: ResolvedScenario, i: number, text: string) =>
    sc.steps[i].reply.some((t) => texts(t).includes(text))

  it('Marshal (Träger, Case III): falsche Höhe → „negative, angels …“ im Funk-Log', () => {
    const sc = resolve('z-traeger-s2-case3-hornet')
    const i = findStep(
      sc,
      (k) =>
        !!sc.steps[k].you?.transmission.segments.some((s) => /^angels /.test(s.text)) &&
        replyHas(sc, k, 'readback correct'),
    )
    const own = sc.steps[i].you!.transmission
    const angels = own.segments.find((s) => /^angels /.test(s.text))!
    const text = without(own, (s) => s === angels)
    const call = { ...typed(text), detail: scoreCall(text, own.segments) }
    const log = scenarioLog(sc, logState({ step: i + 1, calls: { [i]: call } }))
    const first = log.find((e) => e.key === `${i}r0`)!
    expect(first.corrected).toBe(true)
    expect(texts(first.t)).toContain('negative')
    expect(texts(first.t)).toContain(angels.text)
    expect(texts(first.t)).not.toContain('readback correct')
  })

  it('richtig zurückgelesen: keine Korrektur im Funk-Log', () => {
    const sc = resolve('z-traeger-s2-case3-hornet')
    const i = sc.steps.findIndex((st) =>
      st.reply.some((t) => texts(t).includes('readback correct')),
    )
    const own = sc.steps[i].you!.transmission
    const text = own.segments.map((s) => s.text).join(', ')
    const call = { ...typed(text), correct: true, score: 1, detail: scoreCall(text, own.segments) }
    const log = scenarioLog(sc, logState({ step: i + 1, calls: { [i]: call } }))
    expect(log.some((e) => e.corrected)).toBe(false)
  })

  it('CAS: IN-Call ohne Richtung → „continue“ statt „cleared hot“', () => {
    const sc = resolve('gm-s2-cas')
    const i = findStep(sc, (k) => replyHas(sc, k, 'cleared hot') && !!sc.steps[k].you)
    const own = sc.steps[i].you!.transmission
    const text = without(own, (s) => !!s.critical && /^IN\b/i.test(s.text))
    const out = repliesTo(own, said(text, own), sc.steps[i].reply, earlierThan(sc, i))
    const all = out.flatMap(texts)
    expect(all).toContain('continue')
    expect(all).not.toContain('cleared hot')
  })

  it('CAS-Readback: der JTAC korrigiert eine falsche Höhe mit „correction“', () => {
    const sc = resolve('gm-s2-cas')
    const i = findStep(
      sc,
      (k) =>
        replyHas(sc, k, 'readback correct') &&
        !!sc.steps[k].you?.transmission.segments.some((s) => /feet$/.test(s.text) && s.critical),
    )
    const own = sc.steps[i].you!.transmission
    const feet = own.segments.find((s) => /feet$/.test(s.text) && s.critical)!
    const out = repliesTo(
      own,
      said(
        without(own, (s) => s === feet),
        own,
      ),
      sc.steps[i].reply,
      earlierThan(sc, i),
    )
    expect(texts(out[0])).toContain('correction')
    expect(texts(out[0])).toContain(feet.text)
  })

  it('Needles: falsche Ablage → „disregard needles“', () => {
    const sc = resolve('z-traeger-s2-case3-hornet')
    const i = findStep(sc, (k) => replyHas(sc, k, 'concur'))
    const own = sc.steps[i].you!.transmission
    const out = repliesTo(
      own,
      said(
        without(own, (s) => !!s.critical && s.role !== 'callsign' && s.role !== 'addressee'),
        own,
      ),
      sc.steps[i].reply,
      earlierThan(sc, i),
    )
    expect(out.flatMap(texts)).toContain('disregard needles')
    expect(out.flatMap(texts)).not.toContain('concur')
  })
})

// ---------------------------------------------------------------------------

const raw = pick(
  (p) =>
    /^\/content\/(scenarios|drills)\/[^/]+\.yaml$/.test(p) &&
    !p.startsWith('/content/drills/exam-'),
)

describe('Aufgabentexte: Schweigen nicht vorwegnehmen', () => {
  it('kein Schritt, in dem Schweigen richtig ist, verlangt eine Reaktion („Reagiere …“)', () => {
    const bad: string[] = []
    for (const sc of index.scenarios.values()) {
      sc.steps.forEach((st, i) => {
        if (st.silence && /^Reagiere\b/.test(st.task ?? ''))
          bad.push(`${sc.id} #${i + 1}: ${st.task}`)
      })
    }
    expect(bad).toEqual([])
  })

  it('Funkdisziplin-Übungen (außer Prüfungen) fragen neutral „Was tust du jetzt?“', () => {
    const bad: string[] = []
    for (const [file, text] of Object.entries(raw)) {
      if (!file.startsWith('/content/drills/')) continue
      for (const d of (parse(text) ?? []) as { id: string; expect?: string; prompt?: string }[]) {
        if (d.expect === 'silence' && (d.prompt ?? REACT_PROMPT) !== REACT_PROMPT)
          bad.push(`${d.id}: ${d.prompt}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('kein Auftrag in einem Szenario verlangt eine Reaktion – auch nicht mitten im Satz („… und reagiere“)', () => {
    const bad: string[] = []
    for (const sc of index.scenarios.values())
      sc.steps.forEach((st, i) => {
        if (/reagier/i.test(st.task ?? '')) bad.push(`${sc.id} #${i + 1}: ${st.task}`)
      })
    expect(bad).toEqual([])
  })

  it('keine Schweige-Stelle fragt nach einem Funkspruch („Was funkst du …“, „Antworte …“)', () => {
    const bad: string[] = []
    for (const sc of index.scenarios.values())
      sc.steps.forEach((st, i) => {
        if (st.silence && /funkst|antwort|sagst|hör (zu|mit)/i.test(st.task ?? ''))
          bad.push(`${sc.id} #${i + 1}: ${st.task}`)
      })
    expect(bad).toEqual([])
  })

  it('in jedem Szenario mit Schweige-Stelle fragen alle Schritte, die auf Gehörtes reagieren, gleich – ob Funk oder Schweigen richtig ist', () => {
    // Vor dem Auftrag darf nur das Einstellen des Funkgeräts stehen (Schritt mit `tune`): „Stell … ein. Was tust du jetzt?“
    const core = (st: ScenarioStep) =>
      st.tune ? (st.task ?? '').replace(/^Stell .+? ein\. /, '') : (st.task ?? '')
    const bad: string[] = []
    let calls = 0
    let silences = 0
    for (const sc of index.scenarios.values()) {
      const reacting = sc.steps
        .map((st, i) => ({ st, i }))
        .filter(({ st }) => st.hear.length > 0 && (st.silence || st.you))
      if (!reacting.some(({ st }) => st.silence)) continue
      for (const { st, i } of reacting) {
        if (st.silence) silences++
        else calls++
        if (core(st) !== REACT_PROMPT) bad.push(`${sc.id} #${i + 1}: ${st.task}`)
      }
    }
    expect(bad).toEqual([])
    // Beide Fälle kommen vor – sonst prüft der Test nichts
    expect(calls).toBeGreaterThan(20)
    expect(silences).toBeGreaterThan(20)
  })

  it('in jeder Lektion mit Schweige-Übung fragen die Funk-Übungen, die auf Gehörtes reagieren, wie die Schweige-Übung', () => {
    const env = {
      rng: createRng('auftrag'),
      content: index,
      self: { name: 'Colt', flight: 3, position: 1 },
    }
    const bad: string[] = []
    let checked = 0
    for (const lesson of index.lessons.values()) {
      const drills = lesson.steps
        .flatMap((step) => (step.kind === 'drill' ? [index.drills.get(step.drillId)] : []))
        .filter((d): d is Drill => d?.type === 'call' && !d.exam)
      if (!drills.some((d) => d.type === 'call' && d.expect === 'silence')) continue
      for (const drill of drills) {
        const d = resolveDrill(drill, env)
        if (d.kind !== 'call' || d.expect !== 'call') continue
        const heard = d.exchange.transmissions.filter((t) => !t.skip).slice(0, d.heard)
        if (!heard.some((t) => !t.you)) continue
        checked++
        if (d.prompt !== REACT_PROMPT) bad.push(`${lesson.id} / ${drill.id}: ${d.prompt}`)
      }
    }
    expect(bad).toEqual([])
    expect(checked).toBeGreaterThan(0)
  })

  it('die Platzrunde und der Kaltstart fragen an den Schweige-Stellen „Was tust du jetzt?“', () => {
    for (const id of ['g1-s1-platzrunde', 'm3-s1-kaltstart']) {
      const silent = resolve(id).steps.filter((st) => st.silence)
      expect(silent.length, id).toBeGreaterThan(0)
      for (const st of silent) expect(st.task, id).toBe('Was tust du jetzt?')
    }
  })

  it('Schweige-Übung ohne eigenen Auftrag: „Was tust du jetzt?“, nicht „Was funkst du …“', () => {
    const silent = [...index.drills.values()].find(
      (d) => d.type === 'call' && d.expect === 'silence',
    )!
    expect(silent).toBeDefined()
    const d = resolveDrill({ ...silent, prompt: undefined } as Drill, {
      rng: createRng('auftrag'),
      content: index,
      self: { name: 'Colt', flight: 3, position: 1 },
    })
    expect(d.prompt).toBe('Was tust du jetzt?')
  })

  it('Funk-Übung ohne eigenen Auftrag: neutral, wenn vorher etwas zu hören ist – „Du bist dran“ nur, wenn du zuerst funkst', () => {
    const env = {
      rng: createRng('auftrag'),
      content: index,
      self: { name: 'Colt', flight: 3, position: 1 },
    }
    const resolved = [...index.drills.values()]
      .filter((d) => d.type === 'call' && d.expect === 'call')
      .map((d) => resolveDrill({ ...d, prompt: undefined } as Drill, env))
      .filter((d) => d.kind === 'call')
    const hearsOthers = (d: (typeof resolved)[number]) =>
      d.kind === 'call' &&
      d.exchange.transmissions
        .filter((t) => !t.skip)
        .slice(0, d.heard)
        .some((t) => !t.you)
    const reacting = resolved.filter(hearsOthers)
    const first = resolved.filter((d) => !hearsOthers(d))
    expect(reacting.length).toBeGreaterThan(0)
    expect(first.length).toBeGreaterThan(0)
    for (const d of reacting) expect(d.prompt, d.id).toBe(REACT_PROMPT)
    for (const d of first) expect(d.prompt, d.id).toBe(OWN_CALL_PROMPT)
  })
})

describe('Crew-Szenario hinten: Kurs ab Wegpunkt', () => {
  const sc = resolve('z-crew-s2-hinten')
  const steps = sc.steps.filter((st) =>
    st.you?.transmission.segments.some((s) => s.text.startsWith('after waypoint')),
  )

  it('die Lage nennt eindeutig, ab welchem Wegpunkt der Kurs gilt', () => {
    expect(steps.length).toBe(2)
    expect(steps[0].situation).toMatch(
      /Ab Wegpunkt \*\*\d+\*\* geht es mit Kurs \*\*\d+\*\* weiter/,
    )
  })

  it('Pflicht ist der Kurs – „after waypoint“ ist kein KO', () => {
    for (const st of steps) {
      const segs = st.you!.transmission.segments
      const wp = segs.find((s) => s.text.startsWith('after waypoint'))!
      const steer = segs.find((s) => s.text.startsWith('steer'))!
      expect(wp.critical).toBeFalsy()
      expect(wp.free).toBe(true)
      expect(steer.critical).toBe(true)
      // Nur der Kurs: Punkte weg, aber kein kritischer Fehler
      const detail = scoreCall(steer.text, segs)
      expect(criticalMisses(segs, detail)).toEqual([])
      // Kurs vor dem Wegpunkt gilt auch
      expect(scoreCall(`${steer.text}, ${wp.text}`, segs).correct).toBe(true)
    }
  })

  it('die Bordgespräche nach dem Start stehen unter „Abflug“, nicht unter einer Funkstelle', () => {
    for (const st of steps) expect(st.stage).toBe('Abflug')
    for (const id of ['z-crew-s1-vorn', 'z-crew-s2-hinten']) {
      expect(
        resolve(id).steps.some((st) => st.stage === 'Departure'),
        id,
      ).toBe(false)
    }
  })
})

// ---------------------------------------------------------------------------

describe('Schlusstexte hängen vom Ergebnis ab', () => {
  it('kein Szenario behauptet am Ende, alles sei gelungen', () => {
    for (const sc of index.scenarios.values()) {
      const last = sc.steps[sc.steps.length - 1]
      expect(last.explain ?? '', sc.id).not.toMatch(/hast du jede|hast du jeden|Geschafft/)
    }
  })

  it('Debriefing: Schlusssatz je nach Ergebnis', () => {
    const passed = debriefClosing({ checkride: true, passed: true, critical: 0 })
    const failed = debriefClosing({ checkride: true, passed: false, critical: 2 })
    expect(passed).not.toBe(failed)
    expect(failed).toMatch(/Nicht bestanden/)
    expect(passed).toMatch(/Bestanden/)
    expect(debriefClosing({ checkride: false, perfect: true })).not.toBe(
      debriefClosing({ checkride: false, perfect: false }),
    )
  })
})

describe('Checkride: Pflichtteile sichtbar', () => {
  const checkrides = index.curriculum.ranks.flatMap((r) => (r.checkride ? [r.checkride] : []))

  it('das Briefing nimmt Art und Beispiel der Pflichtteile aus dem Szenario', () => {
    expect(checkrides.length).toBeGreaterThan(0)
    for (const cr of checkrides) {
      const sc = resolve(cr.scenario)
      const overview = criticalOverview(sc)
      const criticalTexts = sc.steps.flatMap(
        (st) => st.you?.transmission.segments.filter((s) => s.critical).map((s) => s.text) ?? [],
      )
      expect(overview.roles.length, cr.scenario).toBeGreaterThan(0)
      for (const e of overview.examples) expect(criticalTexts).toContain(e)
      const lines = checkrideRules(overview, cr, (r) => roleInfo(r).label).join(' ')
      if (cr.noCritical)
        expect(lines).toMatch(/Jeder fehlende oder falsche Pflichtteil ist ein kritischer Fehler/)
      expect(lines).toContain(andList(overview.roles.map((r) => roleInfo(r).label)))
      // Kein festes Beispiel: „hold short“ nur, wo es in der Mission Pflicht ist
      if (!criticalTexts.some((t) => t.includes('hold short')))
        expect(lines).not.toContain('hold short')
    }
  })

  it('je Funkspruch: welcher Pflichtteil gesagt, falsch oder gefehlt hat', () => {
    const segs = [
      seg('Wolf', 'addressee'),
      seg('runway two seven', 'value', { critical: true }),
      seg('hold short', 'instruction', { critical: true }),
      seg('Wolf one one', 'callsign', { critical: true }),
    ]
    const detail = scoreCall('Wolf, runway two five, Wolf one one', segs)
    const parts = criticalParts(segs, detail)
    expect(parts.map((p) => [p.text, p.status])).toEqual([
      ['runway two seven', 'wrong'],
      ['hold short', 'missing'],
      ['Wolf one one', 'ok'],
    ])
    expect(parts[0].heard).toBeTruthy()
    // Genau diese Teile zählt die Auswertung als kritisch
    expect(criticalMisses(segs, detail)).toEqual(['runway two seven', 'hold short'])
    // Ohne Antwort fehlen alle
    expect(criticalParts(segs).every((p) => p.status === 'missing')).toBe(true)
  })

  it('die KO-Regel bleibt: ein falscher Pflichtteil lässt durchfallen', () => {
    const own = mine([
      seg('Wolf', 'addressee'),
      seg('hold short', 'instruction', { critical: true }),
    ])
    const sc: ResolvedScenario = {
      id: 't',
      title: 'T',
      summary: '',
      self: { name: 'Wolf', flight: 1, position: 1 },
      stations: [],
      steps: [
        {
          stage: 'Rollen',
          hear: [],
          you: { mode: 'type', transmission: own, tiles: [], options: [], correct: 0 },
          silence: false,
          reply: [],
        },
      ],
    }
    const detail = scoreCall('Wolf', own.segments)
    const r = evaluateCheckride(
      sc,
      0.9,
      { 0: { call: { correct: false, score: 0.5, silent: false, detail } } },
      { passScore: 0.8, noCritical: true },
    )
    expect(r.passed).toBe(false)
    expect(r.critical[0].step).toBe(0)
  })
})

describe('Debriefing: Musterlösung und eigene Eingabe', () => {
  const t = mine([
    seg('Batumi Ground', 'addressee'),
    seg('Viper one one', 'callsign'),
    seg('flight of four', 'info', { optional: true }),
    seg('request startup', 'request'),
  ])

  it('die Musterlösung ist dieselbe wie im Schritt – mit den optionalen Teilen', () => {
    expect(modelText(t)).toBe('Batumi Ground, Viper one one, flight of four, request startup')
  })

  it('die eigene Eingabe steht so da, wie sie getippt bzw. erkannt wurde', () => {
    expect(ownText({ silent: false, text: 'Batumi Ground, Viper 1-1, request startup' })).toBe(
      'Batumi Ground, Viper 1-1, request startup',
    )
    expect(
      ownText({
        silent: false,
        text: 'viper 11 request startup',
        spoken: true,
        shown: 'viper one one request startup',
      }),
    ).toBe('viper one one request startup')
    expect(ownText({ silent: true, text: '' })).toBeNull()
  })
})

describe('Formular im Checkride', () => {
  const fields = [{ accept: ['two seven'] }, { accept: ['one two three point four'] }]

  it('zeigt nach dem Eintragen weder „Richtig“ noch Farben', () => {
    const fb = formFeedback(fields, ['two seven', 'falsch'], { checked: true, blind: true })
    expect(fb.summary).toBe('noted')
    expect(fb.fields).toEqual(['open', 'open'])
  })

  it('außerhalb des Checkrides gibt es die Rückmeldung je Feld', () => {
    const fb = formFeedback(fields, ['two seven', 'falsch'], { checked: true })
    expect(fb.summary).toBe('wrong')
    expect(fb.fields).toEqual(['ok', 'wrong'])
    expect(formFeedback(fields, ['', ''], { checked: false }).summary).toBeNull()
  })
})
