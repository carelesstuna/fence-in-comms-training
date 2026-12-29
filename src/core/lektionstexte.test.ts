/**
 * Lektionstexte, Reihenfolge und kleine Inhaltsregeln:
 * - QNH heißt nicht „Luftdruck des Platzes“ (im deutschen Sprechfunk ist das der QFE) – in keinem Inhalt.
 * - Erklärungen und Notizen der Funksprüche (`context`, `note`) werden als reiner Text gezeigt – ohne Markdown.
 * - Der Checkride steht am Ende jedes Moduls; „Weiter“ führt danach zur ersten offenen Lektion.
 * - Begriffe stehen vor der Übung, die sie braucht („niner“, point/decimal).
 * - Platzhalter verraten auch als Zahl keine gewürfelte Lösung.
 * - Die Notruf-Serie mischt Notlage und Dringlichkeit.
 * - Quellenangaben in Klammern stehen am Satzende, nicht mitten im Satz.
 */
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { contentResult } from '../content'
import type { LessonStep } from './content/index'
import type { CallDrill } from './drills/types'
import { resolveDrill } from './drills/resolve'
import { createRng } from './random/rng'
import { randomSelf } from './random/vars'
import { EMPTY_PROGRESS, lessonAfter, type ProgressState } from './progress/progress'
import { rawContent } from './content/test-files'

const index = contentResult.index!

const raw = rawContent

/** Lektionen dieses Pakets nach ID: G1, G3, G4, die Luftpolizei (E4), die Zusatzmodule Crew, Tanker und Träger sowie die früheren M1-Lektionen. */
const LESSON_IDS = /^(e4|g1|g3|g4|m1|z-crew|z-tanker|z-traeger)-/
const DRILL_FILES = [
  'e4-alarm',
  'e4-guard',
  'e4-traeger',
  'g1',
  'g1-pattern',
  'g3-funkausfall',
  'g3-notlandung',
  'g3-notruf',
  'm1',
  'm3-ohne-atc',
  'z-crew',
  'z-tanker',
  'z-traeger',
]

const lessonFiles = [...index.lessons.values()]
  .filter((l) => LESSON_IDS.test(l.id))
  .map((l) => [`/${l.file}`, raw[`/${l.file}`]] as const)
/** Text einer Lektionsdatei ohne Frontmatter. */
const body = (text: string) => text.split(/^---$/m).slice(2).join('---')

const readPages = (lessonId: string) =>
  index.lessons
    .get(lessonId)!
    .steps.flatMap((s: LessonStep, i) => (s.kind === 'read' ? [{ i, markdown: s.markdown }] : []))
const drillAt = (lessonId: string, drillId: string) =>
  index.lessons.get(lessonId)!.steps.findIndex((s) => s.kind === 'drill' && s.drillId === drillId)

describe('QNH statt „Luftdruck des Platzes“', () => {
  it('kein Inhalt nennt den QNH „Luftdruck des Platzes“', () => {
    const treffer = Object.entries(raw)
      .filter(([, t]) => /Luftdruck (des|vom) Platz/.test(t))
      .map(([p]) => p)
    expect(treffer).toEqual([])
  })

  it('der Einflug erklärt den QNH und grenzt ihn vom QFE ab', () => {
    const text = readPages('g1-einflug')
      .map((p) => p.markdown)
      .join('\n')
    expect(text).toMatch(/:term\[QNH\]/)
    expect(text).toMatch(/:term\[QFE\], dem Luftdruck in\s+Platzhöhe/)
  })
})

describe('Erklärungen und Notizen der Funksprüche', () => {
  const MARKDOWN = /\*\*|__|`|\[[^\]]*\]\(|:term\[/
  type Call = {
    id: string
    context?: string
    transmissions?: { note?: string; segments?: { note?: string }[] }[]
  }

  /** Reine Texte eines Funkspruchs: `context`, `note` an Übertragungen und Segmenten. */
  const texte = (x: Call) => [
    x.context ?? '',
    ...(x.transmissions ?? []).flatMap((t) => [
      t.note ?? '',
      ...(t.segments ?? []).map((s) => s.note ?? ''),
    ]),
  ]

  it('enthalten kein Markdown – sie werden als reiner Text gezeigt', () => {
    const treffer = Object.entries(raw)
      .filter(([p]) => p.startsWith('/content/calls/'))
      .flatMap(([p, t]) =>
        (parse(t) as Call[])
          .filter((x) => texte(x).some((n) => MARKDOWN.test(n)))
          .map((x) => `${p}: ${x.id}`),
      )
    expect(treffer).toEqual([])
  })

  it('erkennt Markdown in einer Notiz', () => {
    expect(
      texte({ id: 'x', transmissions: [{ segments: [{ note: '**Line 1:** IP' }] }] }).some((n) =>
        MARKDOWN.test(n),
      ),
    ).toBe(true)
    expect(texte({ id: 'x', context: 'Siehe :term[QNH].' }).some((n) => MARKDOWN.test(n))).toBe(
      true,
    )
    expect(
      texte({ id: 'x', context: 'Wortlaut ⚠, Lesbarkeit 3.' }).some((n) => MARKDOWN.test(n)),
    ).toBe(false)
  })
})

describe('Reihenfolge im Modul', () => {
  const isCheckride = (id: string) => /^Checkride\b/.test(index.lessons.get(id)?.title ?? '')

  it('der Checkride steht in jedem Modul am Ende', () => {
    const falsch = index.curriculum.modules.flatMap((m) => {
      const at = m.lessons.findIndex(isCheckride)
      return at >= 0 && at !== m.lessons.length - 1
        ? [`${m.id}: ${m.lessons.slice(at + 1).join(', ')} nach dem Checkride`]
        : []
    })
    expect(falsch).toEqual([])
  })

  it('der Overhead kommt in Modul 1 vor dem Checkride', () => {
    const g1 = index.modules.get('g1')!.lessons
    expect(g1.indexOf('g1-overhead')).toBeLessThan(g1.indexOf('g1-checkride'))
  })

  it('„Weiter“ nach dem Checkride führt zur ersten offenen Lektion, nicht zu neuem Stoff', () => {
    // Lektion 1 bis 5 und der Checkride gespielt, mit Jet im Profil
    const played = { completedAt: '', bestScore: 1, attempts: 1 }
    const g1 = index.modules.get('g1')!.lessons
    const p: ProgressState = {
      ...EMPTY_PROGRESS,
      lessons: Object.fromEntries([...g1.slice(0, 5), 'g1-checkride'].map((id) => [id, played])),
    }
    expect(lessonAfter(index, p, 'g1-checkride', ['f16'])).toBe(g1[5])
  })

  it('„niner“ wird in der ersten Lektion erklärt, wo es zum ersten Mal vorkommt', () => {
    const [first] = readPages('m1-l1')
    expect(first.markdown).toMatch(/„niner“/)
    expect(first.markdown).toMatch(/::call\{id=m3-traffic-taxi\}/)
  })

  it('point und decimal stehen vor der ersten Frequenz-Übung', () => {
    const explained = readPages('m1-l3').find((p) => /„decimal“/.test(p.markdown))
    expect(explained).toBeDefined()
    expect(explained!.i).toBeLessThan(drillAt('m1-l3', 'm1-l3-input-frequency'))
  })
})

describe('Platzhalter mit Zahlen', () => {
  // Dazu alle Prüfungsfragen und die Beispiele für die Formate
  const ids = Object.entries(raw)
    .filter(
      ([p]) =>
        DRILL_FILES.some((f) => p === `/content/drills/${f}.yaml`) ||
        /^\/content\/drills\/(exam-[^/]+|beispiele-format)\.yaml$/.test(p),
    )
    .flatMap(([, t]) => (parse(t) as { id: string }[]).map((d) => d.id))

  it('kennt die Übungen der Dateien', () => {
    for (const id of [
      'z-traeger-marshal-dme',
      'm1-l2-x-reciprocal',
      'z-traeger-marshal-x-dme',
      'gm-mission-x-frag',
      'm4-l2-x-rolex-times',
      'beispiel-anflugkarte-lesen',
    ]) {
      expect(ids).toContain(id)
    }
    expect(ids.length).toBeGreaterThan(300)
  })

  it('verraten keine gewürfelte Lösung („z. B. 23“ bei angels 8)', () => {
    const verstoesse = new Set<string>()
    for (const id of ids) {
      const d = index.drills.get(id)!
      if (d.type !== 'input' && d.type !== 'form') continue
      for (let i = 0; i < 60; i++) {
        const rng = createRng(`zahlen-platzhalter/${id}/${i}`)
        const r = resolveDrill(d, { rng, content: index, self: randomSelf(rng, index) })
        const felder =
          r.kind === 'input'
            ? [{ label: '', placeholder: r.placeholder, accept: r.accept }]
            : r.kind === 'form'
              ? r.fields
              : []
        for (const f of felder) {
          for (const n of f.placeholder?.match(/\d+(?:[.,]\d+)?/g) ?? []) {
            if (f.accept.some((a) => a.split(/\s+/).includes(n)))
              verstoesse.add(`${id}/${f.label}: „${f.placeholder}“`)
          }
        }
      }
    }
    expect([...verstoesse]).toEqual([])
  })
})

describe('Notruf-Serie: Mayday oder Pan-Pan', () => {
  const MAYDAY = 'mayday, mayday, mayday'
  const PAN = 'pan pan, pan pan, pan pan'
  const NOTLAGE = ['engine failure', 'fire light', 'smoke in the cockpit', 'dual hydraulic failure']

  const rounds = Array.from({ length: 80 }, (_, i) => {
    const rng = createRng(`notruf-serie/${i}`)
    const r = resolveDrill(index.drills.get('g3-notruf-call-pan')!, {
      rng,
      content: index,
      self: randomSelf(rng, index),
    }) as CallDrill
    const segments = r.exchange.transmissions[r.transmission!].segments
    return {
      signal: segments[0].text,
      problem: segments.find((s) => s.role === 'info')!.text,
      situation: r.situation ?? '',
    }
  })

  it('würfelt Lagen beider Art', () => {
    const signals = new Set(rounds.map((r) => r.signal))
    expect(signals).toEqual(new Set([MAYDAY, PAN]))
  })

  it('das verlangte Signal passt zur Lage, und die Lage verrät das Signal nicht', () => {
    for (const r of rounds) {
      expect(r.signal, r.problem).toBe(NOTLAGE.includes(r.problem) ? MAYDAY : PAN)
      expect(r.situation).toContain(r.problem)
      expect(r.situation.toLowerCase()).not.toMatch(/mayday|pan pan/)
    }
  })
})

describe('Quellenangaben im Fließtext', () => {
  const QUELLE =
    /\b(FAA|AIM|AC 90-66C|AFMAN|ICAO|Annex|Doc \d|JO \d|NAVEDTRA|CNATRA|NATOPS|ATP \d|JP \d|Korea-BEM|AFI|Pilot\/Controller|CAP \d|CFR|AFTTP|NAVAIR|OPNAV|TO 1F|Manual|Handbuch|Supercarrier)/

  /** Klammern mit einer Quellenangabe, nach denen der Satz weitergeht – je Absatz, Tabellen und Bausteine ausgenommen. */
  function mittenImSatz(text: string): string[] {
    const treffer: string[] = []
    for (const absatz of text.split(/\n\s*\n/)) {
      const t = absatz
        .split('\n')
        .filter((l) => !/^\s*(\||::|#)/.test(l))
        .join(' ')
        .replace(/\s+/g, ' ')
      for (const m of t.matchAll(/\(([^()]*)\)/g)) {
        // Bloße Herkunft wie „die US-Form (FAA)“ ist keine Quellenangabe
        if (!QUELLE.test(m[1]) || /^(FAA|ICAO)$/.test(m[1].trim())) continue
        const danach = t.slice(m.index + m[0].length)
        if (!/^\s*($|[.:;!?)–]|\*\*)/.test(danach)) treffer.push(`${m[0]} ${danach.slice(0, 30)}`)
      }
    }
    return treffer
  }

  it('stehen am Satzende, nicht mitten im Satz', () => {
    const verstoesse = lessonFiles.flatMap(([p, t]) =>
      mittenImSatz(body(t)).map((x) => `${p}: ${x}`),
    )
    expect(verstoesse).toEqual([])
  })

  it('erkennt eine Angabe mitten im Satz', () => {
    expect(
      mittenImSatz('Er kündigt ihn an (AC 90-66C, 9.12.5.3), und die Air Force verlangt mehr.'),
    ).toHaveLength(1)
    expect(
      mittenImSatz('Er kündigt ihn an (AC 90-66C, 9.12.5.3). Die Air Force verlangt mehr.'),
    ).toEqual([])
    expect(mittenImSatz('So klingt das bei der FAA (JO 7110.65, 3-10-12):')).toEqual([])
    expect(mittenImSatz('Die US-Form (FAA) gilt in Nevada.')).toEqual([])
  })
})
