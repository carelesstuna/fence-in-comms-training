/**
 * Funkgeräte in den Inhalten: Frequenz und Gerät beim Übergeben, Begriffe der Lektion zu den Funkgeräten (m2-l1)
 * und die Verweise zwischen Lektionen.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { createRng } from './random/rng'
import { randomSelf } from './random/vars'
import { resolveDrill } from './drills/resolve'
import { buildGlossary, lookupTerm } from './glossary/glossary'
import { matchesAny } from './phraseology/normalize'

const index = contentResult.index!

/** Alle Lesetexte einer Lektion, Seiten durch eine Trennlinie getrennt. */
const lessonText = (id: string) =>
  index.lessons
    .get(id)!
    .steps.flatMap((s) => (s.kind === 'read' ? [s.markdown] : []))
    .join('\n---\n')

/** Wie ein Text auf eine Lektion verweist: „Modul N, Lektion M“ nach ihrer Position im Lehrplan. */
const where = (lessonId: string) => {
  const m = index.modules.get(index.lessons.get(lessonId)!.module)!
  return `Modul ${m.code}, Lektion ${m.lessons.indexOf(lessonId) + 1}`
}

describe('Frequenz und Gerät beim Übergeben (fox mike, uniform, victor)', () => {
  // Pro Gerät: Übung, Frequenzmuster, richtige und falsche Antworten im Gerätefeld
  const faelle = [
    {
      id: 'm2-l1-input-fm',
      freq: /^\d{2}\.\d{1,2}$/,
      richtig: ['VHF-FM', 'vhf fm', 'FM', 'fox mike'],
      falsch: ['UHF', 'uniform', 'VHF-AM', 'victor', 'AM', ''],
    },
    {
      id: 'm2-l1-input-uniform',
      freq: /^\d{3}\.\d{1,2}$/,
      richtig: ['UHF', 'uhf', 'UHF-AM', 'uniform'],
      falsch: ['VHF', 'VHF-AM', 'victor', 'FM', 'fox mike', 'AM', ''],
    },
    {
      id: 'm2-l1-input-victor',
      freq: /^\d{3}\.\d{1,2}$/,
      richtig: ['VHF', 'VHF-AM', 'vhf am', 'victor'],
      falsch: ['UHF', 'uniform', 'VHF-FM', 'FM', 'fox mike', 'AM', ''],
    },
  ]

  it.each(faelle)(
    '$id fragt Gerät und Frequenz in zwei Feldern ab',
    ({ id, freq, richtig, falsch }) => {
      const drill = index.drills.get(id)!
      for (let i = 0; i < 20; i++) {
        const rng = createRng(`${id}/${i}`)
        const d = resolveDrill(drill, { rng, content: index, self: randomSelf(rng, index) })
        expect(d.kind).toBe('form')
        if (d.kind !== 'form') return
        expect(d.prompt).not.toMatch(/als Zahl/)
        expect(d.fields.map((f) => f.label)).toEqual(['Funkgerät / Band', 'Frequenz (MHz)'])
        const [band, frequenz] = d.fields
        expect(frequenz.accept[0]).toMatch(freq)
        // richtig: Gerät in den üblichen Schreibweisen, Frequenz als Zahl oder gesprochen
        for (const g of richtig) expect(matchesAny(g, band.accept), g).toBe(true)
        for (const f of frequenz.accept) expect(matchesAny(f, frequenz.accept)).toBe(true)
        // falsch: die anderen Geräte und eine fremde Frequenz
        for (const g of falsch) expect(matchesAny(g, band.accept), g).toBe(false)
        expect(matchesAny('999.9', frequenz.accept)).toBe(false)
      }
    },
  )

  it('die Lektion stellt alle drei Übungen', () => {
    const ids = index.lessons
      .get('m2-l1')!
      .steps.flatMap((s) => (s.kind === 'drill' ? [s.drillId] : []))
    for (const { id } of faelle) expect(ids, id).toContain(id)
  })
})

describe('Begriffe in der Lektion zu den Funkgeräten (m2-l1)', () => {
  const glossary = buildGlossary(index.brevity, index.prowords, index.basics)
  const text = lessonText('m2-l1')
  // Die Flugzeug-Kästen stehen seit der Teilung in der Folgelektion „Funkgeräte im Cockpit“
  const cockpit = lessonText('g4-cockpit-funk')

  it('Preset, Guard und JTAC stehen im Glossar, Preset als eigener Eintrag', () => {
    for (const w of ['Preset', 'Presets', 'Guard', 'JTAC', 'GRCV', 'SQCH', 'AUX'])
      expect(lookupTerm(glossary, w), w).toBeTruthy()
    expect(lookupTerm(glossary, 'Preset')).toMatchObject({ kind: 'basic', word: 'Preset' })
    expect(lookupTerm(glossary, 'Presets')?.word).toBe('Preset')
    expect(lookupTerm(glossary, 'channel')?.word).toBe('Kanal')
  })

  it('JTAC ist beim ersten Vorkommen verlinkt und erklärt', () => {
    const first = text.search(/JTAC/)
    expect(text.slice(first - 6, first)).toBe(':term[')
    expect(text.slice(first, first + 200)).toMatch(
      /Fliegerleitoffizier am Boden, der (?::term\[)?Luftnahunterstützung\]? führt/,
    )
  })

  it('der Absatz zu Presets und Guard steht vor den Flugzeug-Kästen', () => {
    const intro = cockpit.indexOf('**:term[Presets]** sind im Funkgerät gespeicherte Frequenzen')
    expect(intro).toBeGreaterThan(0)
    expect(cockpit.slice(intro, intro + 400)).toMatch(
      /:term\[Guard\]\*\* ist die Notfrequenz, 243,0 MHz auf UHF und 121,5 MHz/,
    )
    expect(intro).toBeLessThan(cockpit.indexOf(':::aircraft'))
  })

  it('in den Kästen sind Presets, Guard, GRCV, SQCH und AUX beim ersten Vorkommen antippbar', () => {
    const boxes = [...cockpit.matchAll(/:::(?:aircraft|era)\{[^}]*\}\n([\s\S]*?)\n:::/g)].map(
      (m) => m[1],
    )
    expect(boxes.length).toBeGreaterThan(10)
    let geprueft = 0
    for (const box of boxes) {
      for (const wort of ['Presets?', 'Guard', 'GRCV', 'SQCH', 'AUX']) {
        const first = box.search(new RegExp(`\\b${wort}\\b`))
        if (first < 0) continue
        geprueft++
        expect(box.slice(Math.max(0, first - 6), first), `${wort} in: ${box.slice(0, 30)}`).toBe(
          ':term[',
        )
      }
    }
    expect(geprueft).toBeGreaterThan(14)
    // BMS-Kasten: das zweite UHF-Gerät der Eagle heißt „AUX“
    expect(cockpit).toMatch(/COM 2 \(„:term\[AUX\]“\)/)
  })

  it('MAIN/BOTH, LOAD und AUX sind im Kasten selbst erklärt', () => {
    expect(cockpit).toMatch(
      /\*\*BOTH\*\* \(Hauptempfänger und Guard\) statt \*\*MAIN\*\* \(nur der Hauptempfänger\)/,
    )
    expect(cockpit).toMatch(/die Taste \*\*LOAD\*\* \(Speichern\)/)
    expect(cockpit).toMatch(/:term\[AUX\]-Empfänger\*\* \(Zusatzempfänger\)/)
  })
})

describe('Verweise zwischen Lektionen', () => {
  it('Funkhorizont: Hangar-Karte in der Lektion Funk und Physik (nicht doppelt in der SRS-Lektion)', () => {
    const text = lessonText('g4-cockpit-funk')
    expect(text).toContain(`Funkhorizont (Hangar-Karte in ${where('m1-l7')})`)
    expect(
      index.lessons
        .get('m1-l7')!
        .steps.some((s) => s.kind === 'hangar' && s.cardId === 'funkhorizont'),
    ).toBe(true)
    expect(
      index.lessons
        .get('m2-l5')!
        .steps.some((s) => s.kind === 'hangar' && s.cardId === 'funkhorizont'),
    ).toBe(false)
  })

  it('ATIS wird in der ATIS-Lektion erklärt (nicht in der nächsten Lektion von Modul 1)', () => {
    // Das erste Beispiel mit „information …“ (Anlassfreigabe) steht seit dem Lehrplan nach Flugschul-Logik in m1-l5
    expect(lessonText('m1-l1')).not.toMatch(/Mehr dazu in der nächsten Lektion/)
    // Zeilenumbrüche wie Leerzeichen lesen: der Verweis darf im Fließtext umbrechen
    const text = lessonText('m1-l5').replace(/\s+/g, ' ')
    expect(text).toMatch(/information …/)
    expect(text).not.toMatch(/Mehr dazu in der nächsten Lektion/)
    expect(text).toContain(where('m3-l1'))
    expect(index.lessons.get('m3-l1')!.title).toMatch(/ATIS/i)
  })
})
