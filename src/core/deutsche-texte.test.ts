/**
 * Deutsche Texte ohne englische Mischformen: In Lage, Auftrag, Erklärung, Hinweis, Anmerkungen und den übrigen
 * deutschen Feldern stehen Himmelsrichtungen deutsch („aus Richtung Norden“, „10 NM nördlich von …“) und Zahlen in
 * deutscher Schreibweise (15.000 ft, 260,0 MHz). Englisch bleibt, was simuliertes Material ist: Funksprüche, Kneeboards,
 * Karten und Comm Cards – und Funk, der in einem deutschen Text zitiert wird.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { resolveDrill, resolveExchange, resolveScenario } from './drills/resolve'
import type {
  ResolvedDrill,
  ResolvedExchange,
  ResolvedScenario,
  ResolvedTransmission,
} from './drills/types'
import { createRng } from './random/rng'
import { englishRanges, fillTemplate, germanNumbers, quotedRanges, value } from './random/template'
import { formatNumber, randomSelf, resolveVars } from './random/vars'
import { pickContent as pick } from './content/test-files'

const index = contentResult.index!

/** Würfe je Szenario, Übung und Funkspruch. */
const SEEDS = 12

// ---------------------------------------------------------------------------
// Prüfer
// ---------------------------------------------------------------------------

/**
 * Englische Himmelsrichtung als ganzes, kleingeschriebenes Wort. „West“ und „Ost“ groß geschrieben sind deutsch
 * („Delta West“, „8° West“), „Westen“ ohnehin.
 */
const DIR_RE =
  /(?<![\p{L}-])(?:north|south|east|west|northeast|northwest|southeast|southwest)(?![\p{L}-])/gu
/**
 * Englische Tausender: 1,500 – 15,000 – 16,900 ft. Drei Stellen vor dem Komma sind im Deutschen meist eine Frequenz
 * mit drei Nachkommastellen (251,250 MHz) – als Tausender zählen sie nur vor einer Einheit wie ft oder lbs; vor MHz
 * ist auch „87,975“ eine Frequenz.
 */
const THOUSANDS_RE =
  /(?<!\d|\d[.,])(?:\d{1,2}(?:,\d{3})+(?!\s*[kM]Hz)|\d{3}(?:,\d{3}){2,}|\d{3},\d{3}(?=\s*(?:ft|Fuß|feet|lbs|NM)(?!\p{L})))(?![.,]?\d)/gu
/**
 * Englischer Dezimalpunkt: 260.0, 29.92, 0.85. Drei Nachkommastellen sind im Deutschen ein Tausenderpunkt (16.000 ft,
 * 1.215 MHz), außer bei einer Frequenz im VHF- oder UHF-Band (260.000 UHF). Mehrteilige Nummern (4.38.2, Daten wie
 * 06.12.) zählen nicht.
 */
const DECIMAL_RE =
  /(?<!\d|\d[.,]|-)(?:\d+\.(?:\d{1,2}|\d{4,})|\d{2,3}\.\d{3}(?=\s*(?:MHz|UHF|VHF)))(?![.,]?\d)/g

/**
 * Ausnahmen – Stellen, die in einem deutschen Text englisch bleiben dürfen:
 * - Zitate in Anführungszeichen („…“, “…”, "…") und Code (`…`): Dort steht der Funkspruch, wie man ihn spricht.
 * - Tabellenzeilen in Übungen und Szenarien: Sie sind Unterlagen (Comm Card, Frag, Tanker Card, Funkblock der
 *   Platzkarte). Tabellen in Lektionen und Wissensseiten sind dagegen deutsch und werden geprüft.
 * - Fundstellen und Versionen: Abschnittsnummern in Quellenangaben sind keine Dezimalzahlen („JO 7110.65“,
 *   „AFMAN 11-2F-16 V3, Abs. 3.2 und 3.4“, „Korea-BEM 6.6“, „CAP 413, 8.33“, „(6.9)“, „BMS 4.38“, „Version 4.36“, „Training Manual 4.38“).
 * - Gewürfelte Werte aus `oneOf` stehen so da, wie sie im Inhalt geschrieben sind – wer sie in deutschem Text zeigt,
 *   schreibt sie deutsch (geprüft wird das Ergebnis, also auch sie).
 */
const SOURCE_RE = [
  /\((?=[^()]*(?:\b(?:JO|AIM|AFMAN|AFI|TO|AC|Doc|CFR|ATP|JP|CAP|CNATRA|NAVAIR|NATOPS|Tabelle|Kapitel|Book|Manual|Supplement)\b|\b(?:Abs|Abschn|Kap)\.|BEM|Dash-1))[^()]*\)/g,
  /\(\d+(?:\.\d+)+\)/g,
  /\bJO 7110\.65\b/g,
  /\b(?:Abs\.|Abschn\.|Kap\.|Tabelle|Kapitel|Korea-BEM,?|BMS|Version|Manual|Book)\s*[A-Z]?\d+(?:\.\d+)+(?:\s*(?:und|bis|,|–)\s*\d+(?:\.\d+)+)*/g,
]

/** Text ohne die Ausnahmen: Zitate, Code, Fundstellen und – mit `englishRanges` – Tabellenzeilen. */
function germanPart(
  text: string,
  ranges: (t: string) => [number, number][] = englishRanges,
): string {
  let out = text
  for (const [a, b] of ranges(text))
    out = out.slice(0, Math.max(0, a)) + ' '.repeat(b - Math.max(0, a)) + out.slice(b)
  for (const re of SOURCE_RE) out = out.replace(re, (m) => ' '.repeat(m.length))
  return out
}

/** Englische Mischformen im deutschen Teil eines Textes, jede mit etwas Umgebung. */
function mixedForms(text: string, ranges?: (t: string) => [number, number][]): string[] {
  const t = germanPart(text, ranges)
  return [DIR_RE, THOUSANDS_RE, DECIMAL_RE].flatMap((re) =>
    [...t.matchAll(re)].map(
      (m) =>
        `„${m[0]}“ in: ${text.slice(Math.max(0, m.index - 50), m.index + 40).replace(/\s+/g, ' ')}`,
    ),
  )
}

/**
 * Antworten zum Ankreuzen, Paare und Einträge zum Ordnen mischen Deutsch und Funk („low state 5.6“, „track north“).
 * Geprüft wird ein solcher Eintrag nur, wenn er deutsch ist.
 */
const GERMAN_HINT =
  /[äöüÄÖÜß]|(?<!\p{L})(?:und|oder|der|die|das|den|dem|des|ein|eine|einen|mit|ohne|auf|im|zum|zur|von|vom|bis|nach|ist|sind|du|dich|dir|dein|deine|rund|Richtung|Meter|Meilen|Fuß|Frequenz|Kanal|Höhe)(?!\p{L})/u

// ---------------------------------------------------------------------------
// Deutsche Felder der aufgelösten Inhalte
// ---------------------------------------------------------------------------

type Field = [where: string, text: string, mixed?: boolean]

function transmissionTexts(t: ResolvedTransmission): string[] {
  return [t.note ?? '', ...t.segments.flatMap((s) => [s.note ?? '', s.weakNote ?? ''])]
}

function exchangeTexts(x: ResolvedExchange | undefined): string[] {
  if (!x) return []
  return [x.title, x.context ?? '', x.place ?? '', ...x.transmissions.flatMap(transmissionTexts)]
}

function drillFields(d: ResolvedDrill): Field[] {
  const out: Field[] = []
  const add = (where: string, texts: (string | undefined)[], mixed = false) => {
    for (const t of texts) if (t) out.push([where, t, mixed])
  }
  add('prompt', [d.prompt])
  add('explain', [d.explain])
  if ('situation' in d) add('situation', [d.situation])
  if ('place' in d) add('place', [d.place])
  if ('hint' in d) add('hint', [d.hint])
  if ('context' in d) add('context', [d.context])
  if ('hear' in d && d.hear) add('Hörprobe', [d.hear.noAudio, ...exchangeTexts(d.hear.exchange)])
  if ('exchange' in d) add('Funkspruch', exchangeTexts(d.exchange as ResolvedExchange | undefined))
  if (d.kind === 'memory') {
    for (const set of [d.few, d.many])
      add('Merk-Übung', [
        set.situation,
        ...exchangeTexts(set.exchange),
        ...exchangeTexts(set.answerExchange),
      ])
  }
  if (d.kind === 'form')
    add(
      'Feld',
      d.fields.map((f) => f.label),
    )
  if (d.kind === 'choice' && !d.mono) add('Antwort', d.options, true)
  if (d.kind === 'match') add('Paar', [...d.left, ...d.right], true)
  if (d.kind === 'sequence')
    add(
      'Eintrag',
      d.items.filter((i) => !i.t).map((i) => i.label),
      true,
    )
  return out
}

function scenarioFields(s: ResolvedScenario): Field[] {
  const out: Field[] = []
  const add = (where: string, texts: (string | undefined)[]) => {
    for (const t of texts) if (t) out.push([where, t])
  }
  add('Titel', [s.title, s.summary])
  add('Kneeboard-Fundort', Object.values(s.kneeboard?.where ?? {}))
  s.steps.forEach((st, i) => {
    const where = `Schritt ${i + 1}`
    add(where, [
      st.stage,
      st.situation,
      st.task,
      st.place,
      st.explain,
      st.you?.hint,
      st.form?.prompt,
      ...(st.form?.fields.map((f) => f.label) ?? []),
    ])
    add(`${where}, Fundort`, Object.values(st.tune?.where ?? {}))
    add(
      `${where}, Anmerkung`,
      [...st.hear, ...st.reply, ...(st.you ? [st.you.transmission] : [])].flatMap(
        transmissionTexts,
      ),
    )
  })
  return out
}

/** Platzhalter mit deutschem Feld, der nicht aufgelöst wurde („{dir.lich}“ an einer Variablen ohne dieses Feld). */
const OPEN_GERMAN_FIELD_RE = /\{[a-zA-Z][a-zA-Z0-9.]*\.(?:de|lich)\}/g

/** Alle Funde über alle Szenarien, Übungen und Funksprüche, je mit mehreren Würfen. */
function scanContent(): string[] {
  const found = new Set<string>()
  const check = (id: string, fields: Field[]) => {
    for (const [where, text, mixed] of fields) {
      // Feld .de/.lich an einer Variablen, die keine Himmelsrichtung ist, bliebe offen stehen
      for (const m of text.matchAll(OPEN_GERMAN_FIELD_RE))
        found.add(`${id}, ${where}: offen ${m[0]}`)
      if (mixed && !GERMAN_HINT.test(germanPart(text))) continue
      for (const p of mixedForms(text)) found.add(`${id}, ${where}: ${p}`)
    }
  }
  for (const sc of index.scenarios.values()) {
    for (let i = 0; i < SEEDS; i++) {
      const rng = createRng(`${sc.id}/${i}`)
      check(
        `Szenario ${sc.id}`,
        scenarioFields(resolveScenario(sc, { rng, content: index, self: randomSelf(rng, index) })),
      )
    }
  }
  for (const drill of index.drills.values()) {
    for (let i = 0; i < SEEDS; i++) {
      const rng = createRng(`${drill.id}/${i}`)
      check(
        `Übung ${drill.id}`,
        drillFields(resolveDrill(drill, { rng, content: index, self: randomSelf(rng, index) })),
      )
    }
  }
  for (const x of index.exchanges.values()) {
    for (let i = 0; i < SEEDS; i++) {
      const rng = createRng(`${x.id}/${i}`)
      check(
        `Funkspruch ${x.id}`,
        exchangeTexts(
          resolveExchange(x, { rng, content: index, self: randomSelf(rng, index) }),
        ).map((t) => ['Text', t]),
      )
    }
  }
  return [...found]
}

// ---------------------------------------------------------------------------
// Lektionen, Hangar und Wissensseiten (Markdown)
// ---------------------------------------------------------------------------

const markdown = pick((p) => /^\/content\/(lessons|hangar|topics)\/.*\.md$/.test(p))

/**
 * Deutscher Text einer Markdown-Seite, absatzweise (Zitate können über Zeilen gehen): aus dem Kopf nur Titel,
 * Zusammenfassung und Teaser (die Quellenliste nennt englische Titel), ohne Codeblöcke und ohne Direktiven-Zeilen (`::drill{…}`,
 * `::call{…}`, `:::sim{…}` – Funksprüche und Muster kommen aus ihren Dateien und werden dort geprüft).
 */
function markdownParagraphs(src: string): string[] {
  const head = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(src)
  const meta = head ? head[1].split(/\r?\n/).filter((l) => /^(title|summary|teaser):/.test(l)) : []
  const body = (head ? src.slice(head[0].length) : src).replace(/^```[\s\S]*?^```/gm, '')
  const lines = body.split(/\r?\n/).map((l) => (/^:{2,3}[a-z]*(\{.*\})?\s*$/.test(l) ? '' : l))
  return [...meta, ...lines.join('\n').split(/\n\s*\n/)]
}

/** Stellen in Lektionen, die englisch bleiben, obwohl sie nicht in Anführungszeichen stehen. */
const MARKDOWN_EXCEPTIONS: { file: string; text: string; why: string }[] = [
  {
    file: 'content/lessons/g2/05-atis.md',
    text: '| **30.02** | Altimeter |',
    why: 'Mitschrift auf dem Kneeboard: simuliertes Material, englisch wie die ATIS, die man mitschreibt',
  },
]

function scanMarkdown(): string[] {
  const found: string[] = []
  for (const [file, src] of Object.entries(markdown)) {
    let text = src
    for (const e of MARKDOWN_EXCEPTIONS)
      if (`/${e.file}` === file) text = text.replace(e.text, ' '.repeat(e.text.length))
    for (const para of markdownParagraphs(text))
      for (const p of mixedForms(para, quotedRanges)) found.push(`${file.slice(1)}: ${p}`)
  }
  return found
}

/** Glossar: Bedeutung und Anmerkung sind deutsch, das Beispiel ist Funk. */
function scanGlossary(): string[] {
  const found: string[] = []
  for (const t of [...index.prowords, ...index.brevity, ...index.basics]) {
    for (const text of [t.meaning, t.note ?? ''])
      for (const p of mixedForms(text, quotedRanges)) found.push(`Glossar ${t.word}: ${p}`)
  }
  return found
}

describe('Deutsche Texte: Inhalt', () => {
  it('Szenarien, Übungen und Funksprüche: keine englischen Richtungswörter und Zahlen im deutschen Text', () => {
    expect(scanContent()).toEqual([])
  }, 120_000)

  it('Lektionen, Hangar und Wissensseiten: keine englischen Richtungswörter und Zahlen im deutschen Text', () => {
    expect(scanMarkdown()).toEqual([])
  })

  it('Glossar: keine englischen Richtungswörter und Zahlen in Bedeutung und Anmerkung', () => {
    expect(scanGlossary()).toEqual([])
  })

  it('jede Ausnahme in Lektionen steht noch im Text', () => {
    for (const e of MARKDOWN_EXCEPTIONS) expect(markdown[`/${e.file}`], e.file).toContain(e.text)
  })
})

describe('Deutsche Texte: Schreibweise der Platzhalter', () => {
  it('germanNumbers: Tausenderpunkt und Dezimalkomma, auch vor Satzzeichen', () => {
    expect(germanNumbers('15,000 ft')).toBe('15.000 ft')
    expect(germanNumbers('auf 260.0, dann 1,234.5.')).toBe('auf 260,0, dann 1.234,5.')
    expect(germanNumbers('Guard 243.0.')).toBe('Guard 243,0.')
  })

  it('germanNumbers: mehrteilige Nummern und Wörter bleiben', () => {
    expect(germanNumbers('BMS 4.38.2, Viper 1-1, 2100')).toBe('BMS 4.38.2, Viper 1-1, 2100')
  })

  it('fillTemplate deutsch: Zahl deutsch, im Zitat und in Tabellenzeilen englisch, gesprochen unverändert', () => {
    const vars = { f: value('260.0', 'two six zero point zero') }
    expect(fillTemplate('Stell {f} ein und sag „{f}“ – {f|spoken}.', vars, 'de')).toBe(
      'Stell 260,0 ein und sag „260.0“ – two six zero point zero.',
    )
    expect(fillTemplate('Tower:\n| UHF | {f} |', vars, 'de')).toBe('Tower:\n| UHF | 260.0 |')
    expect(fillTemplate('Stell {f} ein.', vars)).toBe('Stell 260.0 ein.')
  })

  it('fillTemplate deutsch: ein Wert mit eigener deutscher Schreibweise behält sie', () => {
    const feet = formatNumber('thousands', 16.9).fields!.feet
    expect(fillTemplate('auf {h} Fuß', { h: feet }, 'de')).toBe('auf 16.900 Fuß')
  })

  it('Himmelsrichtung: Felder de und lich, auch für die Gegenrichtung', () => {
    const v = formatNumber('cardinal', 45)
    expect(v.text).toBe('northeast')
    const vars = { d: v }
    expect(
      fillTemplate(
        'aus Richtung {d.de}, 10 NM {d.lich}, zurück nach {d.opposite.de} ({d.opposite.lich})',
        vars,
        'de',
      ),
    ).toBe('aus Richtung Nordosten, 10 NM nordöstlich, zurück nach Südwesten (südwestlich)')
    expect(fillTemplate('„track {d}“', vars, 'de')).toBe('„track northeast“')
  })

  it('oneOf: der Text bleibt in deutschem Text so, wie er im Inhalt steht', () => {
    const rng = createRng('oneOf')
    const vars = resolveVars(
      { h: { oneOf: ['2.500 ft'] } },
      { rng, content: index, self: randomSelf(rng, index) },
    )
    expect(fillTemplate('Platzrunde auf {h}', vars, 'de')).toBe('Platzrunde auf 2.500 ft')
  })
})
