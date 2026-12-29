/**
 * Tests für Checkrides: Rangfolge, Zulassung, Auswertung und Validator.
 */
import { describe, expect, it } from 'vitest'
import type { ResolvedScenario, ResolvedScenarioStep, ResolvedSegment } from './drills/types'
import {
  applyCheckrideResult,
  checkrideStatus,
  EMPTY_PROGRESS,
  rankFor,
  type ProgressState,
} from './progress/progress'
import {
  copyStep,
  criticalMisses,
  evaluateCheckride,
  SAY_AGAIN_PENALTY,
  withoutLogHint,
  type StepOutcome,
} from './scoring/checkride'
import { scoreCall } from './scoring/score'
import { buildMiniContent, miniCurriculum } from './test-fixtures/mini-content'

/**
 * Kleinen Testinhalt (test-fixtures/mini-content.ts) mit geändertem Lehrplan bauen. Ränge dort: cadet (0 XP) →
 * wingman (100 XP) → lead (400 XP); Modul `basis` hat den Code 1.
 */
function withCurriculum(edit: (cur: ReturnType<typeof miniCurriculum>) => void) {
  const cur = miniCurriculum()
  edit(cur)
  return buildMiniContent({ 'content/curriculum.yaml': cur })
}

const CHECKRIDE = { scenario: 'platz-s1', requires: ['basis'], passScore: 0.8 }

describe('Ränge mit Checkride', () => {
  const { index, errors } = withCurriculum((cur) => {
    cur.ranks[1].checkride = CHECKRIDE
    // Der nächste Rang verlangt einen eigenen Checkride
    cur.ranks[2].checkride = { scenario: 'platz-s1', requires: ['platz'] }
  })
  const idx = index!

  it('Inhalte mit Checkride sind gültig', () => {
    expect(errors).toEqual([])
    expect(idx.curriculum.ranks[1].checkride?.noCritical).toBe(true)
  })

  it('ohne bestandenen Checkride bleibt man Kadett – auch mit viel XP', () => {
    const p: ProgressState = { ...EMPTY_PROGRESS, xp: 5000 }
    const r = rankFor(idx, p)
    expect(r.current.id).toBe('cadet')
    expect(r.next?.id).toBe('wingman')
    expect(r.checkrideDue).toBe(true)
  })

  it('Zulassung: XP und Voraussetzungen, danach bestanden', () => {
    let p: ProgressState = { ...EMPTY_PROGRESS, xp: 50 }
    let s = checkrideStatus(idx, p, 'wingman')!
    expect(s.state).toBe('locked')
    expect(s.missing.join(' ')).toContain('XP')
    expect(s.missing.join(' ')).toContain('Modul 1')

    const lessons: ProgressState['lessons'] = {}
    for (const id of idx.modules.get('basis')!.lessons)
      lessons[id] = { completedAt: '', bestScore: 1, attempts: 1 }
    p = { ...p, xp: 1500, lessons }
    s = checkrideStatus(idx, p, 'wingman')!
    expect(s).toEqual({ state: 'available', missing: [] })

    p = applyCheckrideResult(p, 'wingman', 0.6, false)
    expect(rankFor(idx, p).current.id).toBe('cadet')
    expect(p.checkrides.wingman).toMatchObject({ attempts: 1, passed: false, bestScore: 0.6 })

    p = applyCheckrideResult(p, 'wingman', 0.9, true)
    // Wingman per Checkride; Flight Lead (400 XP) verlangt seinen eigenen Checkride
    expect(rankFor(idx, p).current.id).toBe('wingman')
    expect(rankFor(idx, p).next?.id).toBe('lead')
    expect(checkrideStatus(idx, p, 'wingman')!.state).toBe('passed')

    // Ein späterer schlechter Versuch nimmt den Rang nicht weg
    p = applyCheckrideResult(p, 'wingman', 0.2, false)
    expect(p.checkrides.wingman).toMatchObject({
      attempts: 3,
      passed: true,
      bestScore: 0.9,
      score: 0.2,
    })
    expect(rankFor(idx, p).current.id).toBe('wingman')
  })

  it('alter Fortschritt ohne checkrides-Feld bricht nichts', () => {
    const old = { xp: 50, lessons: {}, placements: {}, hangarSeen: [] } as unknown as ProgressState
    expect(rankFor(idx, old).current.id).toBe('cadet')
    expect(checkrideStatus(idx, old, 'wingman')!.state).toBe('locked')
  })

  it('Validator prüft Szenario, Voraussetzungen, ersten Rang und XP-Reihenfolge', () => {
    const msgs = withCurriculum((cur) => {
      cur.ranks[0].checkride = CHECKRIDE
      cur.ranks[1].checkride = {
        scenario: 'gibt-es-nicht',
        requires: ['basis', 'kantine', 'extra', 'extra-l1'],
      }
      cur.ranks[2].xp = 10
    }).errors.map((e) => e.message)
    const all = msgs.join('\n')
    expect(all).toContain('Der erste Rang kann keinen Checkride haben')
    expect(all).toContain('Checkride-Szenario "gibt-es-nicht" existiert nicht')
    expect(all).toContain('Voraussetzung "kantine" ist weder Modul noch Lektion')
    // Zusatzqualifikationen sind keine Voraussetzung für Checkrides – weder als Modul noch mit einer ihrer Lektionen
    expect(all).toContain('Voraussetzung "extra" gehört zur Zusatzqualifikation "extra"')
    expect(all).toContain('Voraussetzung "extra-l1" gehört zur Zusatzqualifikation "extra"')
    expect(all).toContain('XP (10) kleiner als beim Rang davor')
  })
})

// ---------------------------------------------------------------------------
// Auswertung
// ---------------------------------------------------------------------------

const seg = (
  text: string,
  role: ResolvedSegment['role'],
  extra: Partial<ResolvedSegment> = {},
): ResolvedSegment => ({ text, role, ...extra })
const tx = (segments: ResolvedSegment[]) => ({
  speaker: 'Viper 1-1',
  you: true,
  channel: 'radio' as const,
  segments,
})
const step = (s: Partial<ResolvedScenarioStep>): ResolvedScenarioStep => ({
  stage: 'X',
  hear: [],
  silence: false,
  reply: [],
  ...s,
})

const readback = [
  seg('Viper one one', 'callsign', { critical: true }),
  seg('hold short', 'instruction', { critical: true }),
  seg('runway one six', 'value'),
]
const scenario: ResolvedScenario = {
  id: 't',
  title: 'T',
  summary: 'S',
  self: { name: 'Viper', flight: 1, position: 1 },
  stations: [],
  steps: [
    step({ stage: 'Funkgerät', tune: { name: 'Tower', freq: '251.0' }, critical: true }),
    step({
      stage: 'Readback',
      you: { mode: 'build', transmission: tx(readback), tiles: [], options: [], correct: 0 },
    }),
    step({ stage: 'Push', silence: true, critical: true }),
  ],
}
const call = (text: string) => {
  const detail = scoreCall(text, readback)
  return { correct: detail.correct, score: detail.score, silent: false, detail }
}
const silent = { correct: true, score: 1, silent: true }
const rule = { passScore: 0.8, noCritical: true }

describe('Checkride-Auswertung', () => {
  it('erkennt fehlende Pflichtteile', () => {
    expect(criticalMisses(readback, scoreCall('Viper one one, runway one six', readback))).toEqual([
      'hold short',
    ])
    expect(
      criticalMisses(readback, scoreCall('Viper one one, hold short, runway one six', readback)),
    ).toEqual([])
  })

  it('fehlerfrei bestanden', () => {
    const o: Record<number, StepOutcome> = {
      0: { tune: true },
      1: { call: call('Viper one one, hold short runway one six') },
      2: { call: silent },
    }
    const r = evaluateCheckride(scenario, 1, o, rule)
    expect(r.critical).toEqual([])
    expect(r.passed).toBe(true)
  })

  it('ein fehlender Pflichtteil lässt durchfallen – trotz gutem Ergebnis', () => {
    const o: Record<number, StepOutcome> = {
      0: { tune: true },
      1: { call: call('Viper one one, runway one six') },
      2: { call: silent },
    }
    const r = evaluateCheckride(scenario, 0.9, o, rule)
    expect(r.passed).toBe(false)
    expect(r.critical.map((c) => c.reason)).toEqual(['Pflichtteil fehlt oder falsch: „hold short“'])
    // ohne noCritical zählt nur das Ergebnis
    expect(evaluateCheckride(scenario, 0.9, o, { ...rule, noCritical: false }).passed).toBe(true)
  })

  it('kritische Schritte: falsche Frequenz und gebrochenes Schweigen', () => {
    const o: Record<number, StepOutcome> = {
      0: { tune: false },
      1: { call: call('Viper one one, hold short runway one six') },
      2: { call: { correct: false, score: 0, silent: false } },
    }
    const r = evaluateCheckride(scenario, 0.85, o, rule)
    expect(r.passed).toBe(false)
    expect(r.critical.map((c) => c.stage)).toEqual(['Funkgerät', 'Push'])
    expect(r.critical[1].reason).toContain('Schweigen')
  })

  it('richtiger Wert in Ziffern getippt: kleiner Abzug, nie kritisch – auch im kritischen Schritt', () => {
    const detail = scoreCall('Viper 11, hold short runway one six', readback, undefined, {
      source: 'typed',
      numbersInWords: true,
    })
    expect(detail.correct).toBe(false)
    expect(detail.formOnly).toBe(true)
    expect(criticalMisses(readback, detail)).toEqual([])
    const critical: ResolvedScenario = {
      ...scenario,
      steps: scenario.steps.map((s, i) => (i === 1 ? { ...s, critical: true } : s)),
    }
    const o: Record<number, StepOutcome> = {
      0: { tune: true },
      1: { call: { correct: false, score: detail.score, silent: false, detail } },
      2: { call: silent },
    }
    const r = evaluateCheckride(critical, 0.95, o, rule)
    expect(r.critical).toEqual([])
    expect(r.passed).toBe(true)
    // ein falscher Wert bleibt kritisch
    const wrong = scoreCall('Viper 12, hold short runway one six', readback, undefined, {
      source: 'typed',
      numbersInWords: true,
    })
    expect(criticalMisses(readback, wrong)).toEqual(['Viper one one'])
  })

  it('unter der Grenze nicht bestanden, auch ohne kritischen Fehler', () => {
    const o: Record<number, StepOutcome> = {
      0: { tune: true },
      1: { call: call('Viper one one, hold short runway one six') },
      2: { call: silent },
    }
    const r = evaluateCheckride(scenario, 0.7, o, rule)
    expect(r.critical).toEqual([])
    expect(r.passed).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Mitschrift und Readback: Funk-Log zu, „say again“ mit Abzug
// ---------------------------------------------------------------------------

describe('Checkride: Mitschrift und Readback', () => {
  const station = (speaker: string, segments: ResolvedSegment[]) => ({
    speaker,
    you: false,
    channel: 'radio' as const,
    segments,
  })
  const clearance = station('Osan Ground', [
    seg('Viper one one', 'addressee'),
    seg('cleared to Gunsan airport', 'instruction'),
    seg('maintain seven thousand', 'instruction'),
    seg('squawk four one one one', 'value'),
  ])
  const own = (segments: ResolvedSegment[]) => ({
    mode: 'type' as const,
    transmission: tx(segments),
    tiles: [],
    options: [],
    correct: 0,
  })
  const readbackOf = own([
    seg('cleared to Gunsan airport', 'instruction'),
    seg('maintain seven thousand', 'instruction'),
    seg('squawk four one one one', 'value'),
    seg('Viper one one', 'callsign'),
  ])
  const sc = (steps: ResolvedScenarioStep[]): ResolvedScenario => ({ ...scenario, steps })
  const request = step({
    stage: 'Freigabe',
    you: own([seg('Osan Ground', 'addressee'), seg('request clearance', 'request')]),
    reply: [clearance],
  })

  it('Readback der Freigabe aus dem Schritt davor: Log zu', () => {
    expect(copyStep(sc([request, step({ stage: 'Readback', you: readbackOf })]), 1)).toBe(
      'readback',
    )
  })

  it('Freigabe im selben Schritt: kein Zuklappen – das hört man gerade erst', () => {
    expect(
      copyStep(sc([step({ stage: 'Readback', hear: [clearance], you: readbackOf })]), 0),
    ).toBeNull()
  })

  it('„readback correct“ der Gegenstelle zeigt einen Readback an', () => {
    const short = own([seg('wilco', 'info'), seg('Viper one one', 'callsign')])
    const confirmed = step({
      stage: 'Readback',
      you: short,
      reply: [station('Osan Ground', [seg('readback correct', 'info')])],
    })
    expect(copyStep(sc([request, confirmed]), 1)).toBe('readback')
  })

  it('ein einzelner wiederholter Teil (z. B. die ATIS-Kennung) ist noch kein Readback', () => {
    const atis = step({
      stage: 'ATIS',
      hear: [station('Osan ATIS', [seg('Osan information Kilo', 'info')])],
    })
    const call = step({
      stage: 'Freigabe',
      you: own([
        seg('Osan Ground', 'addressee'),
        seg('information Kilo', 'info'),
        seg('request clearance', 'request'),
      ]),
    })
    expect(copyStep(sc([atis, call]), 1)).toBeNull()
  })

  it('nur seit der letzten eigenen Antwort: Älteres zählt nicht', () => {
    const between = step({ stage: 'Rollen', you: own([seg('request taxi', 'request')]) })
    expect(
      copyStep(sc([request, between, step({ stage: 'Readback', you: readbackOf })]), 2),
    ).toBeNull()
  })

  it('Mitschrift (9-Line) ist immer ein solcher Schritt, Schweigen und Funkgerät nie', () => {
    const decode = step({
      stage: 'Mitschrift',
      decode: { format: 'nineline', fields: [], area: 'cas' as never },
    })
    expect(copyStep(sc([decode]), 0)).toBe('decode')
    expect(copyStep(scenario, 0)).toBeNull()
    expect(copyStep(scenario, 2)).toBeNull()
  })

  it('„say again“ kostet je Schritt einen kleinen Abzug – und kann das Bestehen kosten', () => {
    const o: Record<number, StepOutcome> = {
      0: { tune: true },
      1: { call: call('Viper one one, hold short runway one six'), sayAgain: true },
      2: { call: silent },
    }
    const r = evaluateCheckride(scenario, 0.81, o, rule)
    expect(r.sayAgain).toEqual([1])
    expect(r.deduction).toBeCloseTo(SAY_AGAIN_PENALTY)
    expect(r.score).toBeCloseTo(0.81 - SAY_AGAIN_PENALTY)
    expect(r.passed).toBe(false)
    // ohne „say again“ bestanden
    const clean = evaluateCheckride(scenario, 0.81, { ...o, 1: { call: o[1].call } }, rule)
    expect(clean).toMatchObject({ passed: true, deduction: 0, sayAgain: [] })
    expect(clean.score).toBeCloseTo(0.81)
  })

  it('der Abzug drückt das Ergebnis nie unter null', () => {
    const o: Record<number, StepOutcome> = {
      0: { sayAgain: true },
      1: { sayAgain: true },
      2: { sayAgain: true },
    }
    expect(evaluateCheckride(scenario, 0.03, o, rule).score).toBe(0)
  })

  it('Lage im Checkride ohne Verweis aufs Funk-Log', () => {
    expect(withoutLogHint('9-Line und Remarks sind durch. Alles steht im Funk-Log.')).toBe(
      '9-Line und Remarks sind durch.',
    )
    expect(
      withoutLogHint(
        'Der 9-Line kommt. Mitschreiben kannst du gleich im Anschluss – das Funk-Log bleibt stehen.',
      ),
    ).toBe('Der 9-Line kommt.')
    expect(withoutLogHint('Alles steht im Funk-Log.')).toBeUndefined()
    expect(withoutLogHint('Ground hat dir eben die Freigabe gegeben.')).toBe(
      'Ground hat dir eben die Freigabe gegeben.',
    )
    expect(withoutLogHint(undefined)).toBeUndefined()
  })
})
