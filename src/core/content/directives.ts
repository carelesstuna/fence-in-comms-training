/**
 * Die Bausteine (Direktiven) in Lektionen, Hangar-Karten und Themenseiten – eine Liste für den Validator
 * (core/content/index.ts) und die Darstellung (components/Markdown.tsx). Die Tabelle in content/README.md nennt
 * dieselben Bausteine; ein Test hält beides gleich.
 *
 * Was ein Attribut bedeuten darf (Flugplatz, Sim, Epoche …), prüft der Validator mit den Inhalten; hier steht nur,
 * welche Bausteine es gibt, in welcher Form sie stehen und welche Attribute sie kennen.
 */

/**
 * - `leaf`: `::name{…}` im Text (Karte, Funkspruch, Skizze …)
 * - `container`: Kasten `:::name{…}` … `:::`
 * - `page`: `::name{…}` allein auf einer Lektionsseite (Übung, Hangar-Karte, Szenario)
 */
export type DirectiveForm = 'leaf' | 'container' | 'page'

export interface DirectiveSpec {
  form: DirectiveForm
  /** Erlaubte Attribute; jedes andere ist ein Fehler. */
  attrs: readonly string[]
  /** Schalter ohne Wert (`::chart{kind=airport annotate}`): gesetzt oder nicht. */
  flags?: readonly string[]
  /** Element für die Darstellung (die Komponente dazu ordnet components/Markdown.tsx zu); fehlt bei Seiten-Bausteinen. */
  element?: string
  /** Feste Eigenschaften des Elements (z. B. die Art eines Hinweiskastens). */
  props?: Readonly<Record<string, string>>
}

export const DIRECTIVES = {
  call: { form: 'leaf', attrs: ['id', 'as'], element: 'radio-call' },
  chart: {
    form: 'leaf',
    attrs: ['kind', 'airfield', 'freqs', 'annotate'],
    flags: ['annotate'],
    element: 'chart-block',
  },
  pattern: {
    form: 'leaf',
    attrs: ['variant', 'side', 'pos', 'annotate', 'airfield', 'atc'],
    flags: ['annotate'],
    element: 'pattern-block',
  },
  sketch: { form: 'leaf', attrs: ['kind'], element: 'sketch-block' },
  muster: { form: 'leaf', attrs: ['doc'], element: 'sample-doc' },
  sim: { form: 'container', attrs: ['sim'], element: 'sim-note' },
  aircraft: { form: 'container', attrs: ['aircraft'], element: 'aircraft-note' },
  era: { form: 'container', attrs: ['era'], element: 'era-note' },
  layer: { form: 'container', attrs: ['layer'], element: 'layer-note' },
  tip: { form: 'container', attrs: [], element: 'call-out', props: { kind: 'tip' } },
  warn: { form: 'container', attrs: [], element: 'call-out', props: { kind: 'warn' } },
  example: { form: 'container', attrs: [], element: 'call-out', props: { kind: 'example' } },
  drill: { form: 'page', attrs: ['id', 'repeat', 'series'] },
  hangar: { form: 'page', attrs: ['id'] },
  scenario: { form: 'page', attrs: ['id', 'pick'] },
} as const satisfies Record<string, DirectiveSpec>

export type DirectiveName = keyof typeof DIRECTIVES

export function directiveSpec(name: string): DirectiveSpec | undefined {
  return Object.hasOwn(DIRECTIVES, name) ? DIRECTIVES[name as DirectiveName] : undefined
}

/** So steht der Baustein im Text: `::call`, `:::sim`. */
export function directiveLabel(name: string): string {
  return directiveSpec(name)?.form === 'container' ? `:::${name}` : `::${name}`
}

/** Ein Schalter ist gesetzt, wenn er ohne Wert (oder mit `true`) dasteht. */
const flagOn = (value: string | null | undefined) =>
  value === '' || value === null || value === 'true'

/**
 * Probleme mit Form und Attributen eines Bausteins (ohne Präfix; der Aufrufer setzt `::name:` davor).
 * `container`: stand der Baustein mit drei Doppelpunkten da?
 */
export function directiveProblems(
  name: string,
  attributes: Record<string, string>,
  container: boolean,
): string[] {
  const spec = directiveSpec(name)
  if (!spec) return [`Unbekannte Direktive "${name}"`]
  const problems: string[] = []
  if (spec.form === 'container' && !container)
    problems.push(`ist ein Kasten: :::${name}{…}, Text, dann eine Zeile :::`)
  if (spec.form !== 'container' && container)
    problems.push(`steht mit zwei Doppelpunkten (::${name}{…}), nicht als Kasten`)
  for (const key of Object.keys(attributes)) {
    if (!spec.attrs.includes(key)) {
      problems.push(
        `unbekanntes Attribut "${key}" (erlaubt: ${spec.attrs.length ? spec.attrs.join(', ') : 'keine'})`,
      )
    }
  }
  for (const flag of spec.flags ?? []) {
    const value = attributes[flag]
    if (value !== undefined && !flagOn(value))
      problems.push(`${flag} steht ohne Wert (::${name}{… ${flag}})`)
  }
  return problems
}

/**
 * Eigenschaften des Elements in der Darstellung: nur die erlaubten Attribute, Schalter als "true" (sonst weggelassen),
 * dazu die festen Eigenschaften. Unbekannte Bausteine: null.
 */
export function directiveProps(
  name: string,
  attributes: Record<string, string | null | undefined>,
): Record<string, string | undefined> | null {
  const spec = directiveSpec(name)
  if (!spec?.element) return null
  const props: Record<string, string | undefined> = { ...spec.props }
  for (const key of spec.attrs) {
    const value = attributes[key]
    if (spec.flags?.includes(key))
      props[key] = value !== undefined && flagOn(value) ? 'true' : undefined
    else props[key] = value ?? undefined
  }
  return props
}
