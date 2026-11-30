/**
 * Querverweise in den Inhalten (S-22):
 * - „Modul N, Lektion M“ führt zu einer Lektion, die es gibt. Gezählt wird wie in der App nach der Position im
 *   Modul (`curriculum.yaml`), nicht nach der ID (`m4-l7` steht in Modul 4 an Position 8). Codes sind 1–5, Z1, E1, GM …
 * - Verweise auf geplante Module (status: planned, ohne Lektionen) stehen als „später geplant“, damit niemand dort
 *   nachliest: „im später geplanten Modul Z4 (Trägerbetrieb)“.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'

const index = contentResult.index!

const raw = import.meta.glob(
  ['/content/**/*.yaml', '/content/**/*.md', '!/content/README.md', '!/content/curriculum.yaml'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
) as Record<string, string>

const lessonCount = new Map([...index.modules.values()].map((m) => [m.code, m.lessons.length]))

/** Geplante Module, egal welche Gruppe: Code und Titel, so wie ein Text sie nennen kann („Modul Z4“, „Modul IFR“). */
const plannedModules = [...index.modules.values()].filter((m) => m.status === 'planned')

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
/** Muster für die Namen dieser Module; ohne Module keins (dann gibt es nichts zu kennzeichnen). */
function plannedNamePattern(modules: readonly { code: string; title: string }[]): RegExp | null {
  if (modules.length === 0) return null
  return new RegExp(
    `Moduls?\\s+(?:${modules
      .flatMap((m) => [m.code, m.title])
      .map((s) => escape(s).replace(/ /g, '\\s+'))
      .join('|')})(?![\\p{L}\\p{N}])`,
    'gu',
  )
}
const plannedName = plannedNamePattern(plannedModules)

/** „Modul N, Lektion M“, wo es Modul N nicht gibt oder es weniger als M Lektionen hat. */
function kaputteLektionsverweise(text: string): string[] {
  const treffer: string[] = []
  for (const m of text.matchAll(/Modul (\w+), Lektion (\d+)/g)) {
    const n = lessonCount.get(m[1])
    if (n === undefined) treffer.push(`${m[0]}: kein Modul ${m[1]}`)
    else if (Number(m[2]) < 1 || Number(m[2]) > n)
      treffer.push(`${m[0]}: Modul ${m[1]} hat ${n} Lektionen`)
  }
  return treffer
}

/** Namen geplanter Module ohne „später geplant“ unmittelbar davor. */
function ungekennzeichneteModule(text: string, pattern: RegExp | null = plannedName): string[] {
  const treffer: string[] = []
  if (!pattern) return treffer
  for (const m of text.matchAll(pattern)) {
    if (!/später geplante[nrms]?\s+$/.test(text.slice(0, m.index)))
      treffer.push(m[0].replace(/\s+/g, ' '))
  }
  return treffer
}

describe('Querverweise in den Inhalten', () => {
  it('kennt die Inhaltsdateien und die geplanten Module', () => {
    expect(Object.keys(raw).length).toBeGreaterThan(50)
    // Seit Modul GM fertig ist, ist kein Modul mehr geplant; kommt eins dazu, hat es noch keine Lektionen
    expect(plannedModules.every((m) => m.lessons.length === 0)).toBe(true)
  })

  it('„Modul N, Lektion M“ nennt eine Lektion, die es gibt', () => {
    const verstoesse: string[] = []
    for (const [pfad, text] of Object.entries(raw)) {
      for (const t of kaputteLektionsverweise(text)) verstoesse.push(`${pfad} – ${t}`)
    }
    expect(verstoesse).toEqual([])
  })

  it('Verweise auf geplante Module sind als „später geplant“ gekennzeichnet', () => {
    const verstoesse: string[] = []
    for (const [pfad, text] of Object.entries(raw)) {
      for (const t of ungekennzeichneteModule(text)) verstoesse.push(`${pfad} – ${t}`)
    }
    expect(verstoesse).toEqual([])
  })

  it('erkennt falsche Lektionsverweise – auch mit Codes wie E1, Z2 und GM', () => {
    expect(kaputteLektionsverweise('siehe Modul 2, Lektion 5.')).toEqual([])
    expect(kaputteLektionsverweise('siehe Modul E1, Lektion 3.')).toEqual([])
    const g4 = lessonCount.get('4')!
    expect(kaputteLektionsverweise(`siehe Modul 4, Lektion ${g4}.`)).toEqual([])
    expect(kaputteLektionsverweise(`siehe Modul 4, Lektion ${g4 + 1}.`)).toHaveLength(1)
    expect(kaputteLektionsverweise(`siehe Modul Z2, Lektion ${lessonCount.get('Z2')! + 1}.`)).toHaveLength(1)
    expect(kaputteLektionsverweise('siehe Modul GM, Lektion 1.')).toEqual([])
    expect(kaputteLektionsverweise(`siehe Modul GM, Lektion ${lessonCount.get('GM')! + 1}.`)).toHaveLength(1)
    expect(kaputteLektionsverweise('siehe Modul 9, Lektion 1.')).toHaveLength(1)
    expect(kaputteLektionsverweise('siehe Modul 1, Lektion 0.')).toHaveLength(1)
  })

  it('erkennt geplante Module ohne Kennzeichnung und lässt gekennzeichnete durch', () => {
    // Ein gedachtes geplantes Modul (so stand GM bis Etappe 6 im Lehrplan) – derzeit ist keins geplant
    const geplant = plannedNamePattern([{ code: 'GM', title: 'Gesamtmissionen' }])
    const pruefe = (text: string) => ungekennzeichneteModule(text, geplant)
    expect(pruefe('Mehr dazu in Modul GM.')).toEqual(['Modul GM'])
    expect(pruefe('Das kommt in Modul GM (Gesamtmissionen).')).toEqual(['Modul GM'])
    expect(pruefe('Stoff des Moduls Gesamtmissionen.')).toHaveLength(1)
    expect(pruefe('im später geplanten Modul Z4 (Trägerbetrieb)')).toEqual([])
    expect(pruefe('im später geplanten\n      Modul GM')).toEqual([])
    expect(pruefe('(später geplantes Modul 5)')).toEqual([])
    expect(pruefe('des später geplanten Moduls GM')).toEqual([])
    // Spielbare Module und andere Zahlen sind nicht gemeint
    expect(pruefe('Modul 4, Lektion 3 und Modul Z2, dazu Modul E1')).toEqual([])
    expect(pruefe('Modul 50 und Modul Z41')).toEqual([])
    // Ohne geplante Module gibt es nichts zu kennzeichnen
    expect(ungekennzeichneteModule('Mehr dazu in Modul GM.', null)).toEqual([])
  })
})
