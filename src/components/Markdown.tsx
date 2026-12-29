/**
 * Markdown mit den Inhalts-Bausteinen (::call, :::sim, :::tip …) und Platzhaltern ({callsign} …).
 */
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkDirective from 'remark-directive'
import { visit } from 'unist-util-visit'
import type { Root, Text } from 'mdast'
import { fillTemplate } from '../core/random/template'
import { builtinVars } from '../core/random/vars'
import { useRun } from '../ui/run'
import { CallAnatomy } from './CallAnatomy'
import { ChartBlock } from './ChartBlock'
import { PatternBlock } from './PatternBlock'
import { isPatternPos } from '../core/charts/pattern'
import { SampleDocBlock } from './SampleDoc'
import { SAMPLE_DOCS, type SampleDocKind } from '../core/docs/kinds'
import { BullseyeSketch } from './BullseyeSketch'
import { SKETCHES, type SketchKind } from '../core/content/schema'
import { directiveProps, directiveSpec } from '../core/content/directives'
import { Callout, LayerNote, SimNote, AircraftNote, EraNote } from './Notes'
import { GlossaryTerm } from './GlossaryTerm'
import { UncertainMark } from './Uncertain'

interface DirectiveNode {
  type: string
  name: string
  attributes?: Record<string, string | null | undefined>
  children: { type: string; value?: string }[]
  data?: { hName?: string; hProperties?: Record<string, unknown> }
}

function remarkRadio() {
  return (tree: Root) => {
    visit(tree, (node) => {
      const n = node as unknown as DirectiveNode
      if (
        n.type !== 'containerDirective' &&
        n.type !== 'leafDirective' &&
        n.type !== 'textDirective'
      )
        return
      const data = (n.data ??= {})
      const attrs = n.attributes ?? {}
      if (n.type === 'textDirective') {
        // :term[tally] → Glossar-Begriff zum Antippen
        if (n.name === 'term') {
          data.hName = 'glossary-term'
          data.hProperties = { term: n.children.map((c) => c.value ?? '').join('') }
          return
        }
        // Sonst kein Text-Baustein vorgesehen → als normalen Text zurückgeben (z. B. "14:30")
        data.hName = 'span'
        n.children.unshift({ type: 'text', value: `:${n.name}` })
        return
      }
      // Element und Eigenschaften aus der Liste der Bausteine (core/content/directives.ts), die auch der Validator nutzt;
      // Schalter ohne Wert (::chart{kind=approach annotate}) kommen dort als "true" an
      const props = directiveProps(n.name, attrs)
      data.hName = props ? directiveSpec(n.name)!.element : 'div'
      if (props) data.hProperties = props
    })
  }
}

/**
 * ⚠ im Text heißt „nicht eindeutig belegt“ (`Uncertain.tsx`): Jedes Zeichen wird zu einem eigenen Element
 * (`uncertain-mark`) mit der Erklärung beim Darüberfahren. Läuft nach `remarkRadio`, damit Begriffe (`:term[…]`) ihren
 * Text unverändert bekommen.
 */
function remarkUncertain() {
  return (tree: Root) => {
    visit(tree, 'text', (node: Text, index, parent) => {
      if (!parent || index === undefined || !node.value.includes('⚠')) return
      const parts = node.value.split('⚠')
      const mark = {
        type: 'uncertainMark',
        data: { hName: 'uncertain-mark' },
        children: [{ type: 'text', value: '⚠' }],
      }
      const out = parts.flatMap((t, i) => [
        ...(i > 0 ? [mark] : []),
        ...(t ? [{ type: 'text', value: t }] : []),
      ])
      parent.children.splice(index, 1, ...(out as unknown as typeof parent.children))
      // Die neuen Knoten überspringen – sonst fände der Besuch das ⚠ im Zeichen selbst wieder
      return index + out.length
    })
  }
}

type P = { children?: ReactNode; [k: string]: unknown }

const components = {
  'radio-call': (p: P) => (
    <CallAnatomy exchangeId={String(p.id)} as={p.as ? String(p.as) : undefined} />
  ),
  'chart-block': (p: P) => (
    <ChartBlock
      kind={p.kind === 'approach' ? 'approach' : 'airport'}
      airfield={p.airfield ? String(p.airfield) : undefined}
      freqs={p.freqs === 'real' ? 'real' : 'sim'}
      annotate={p.annotate === 'true'}
    />
  ),
  'pattern-block': (p: P) => (
    <PatternBlock
      variant={p.variant === 'overhead' ? 'overhead' : 'rect'}
      side={p.side === 'right' ? 'right' : 'left'}
      atc={p.atc === 'tower' ? 'tower' : 'none'}
      pos={isPatternPos(p.pos) ? p.pos : undefined}
      airfield={p.airfield ? String(p.airfield) : undefined}
      annotate={p.annotate === 'true'}
    />
  ),
  'sample-doc': (p: P) =>
    (SAMPLE_DOCS as readonly string[]).includes(String(p.doc)) ? (
      <SampleDocBlock doc={String(p.doc) as SampleDocKind} />
    ) : null,
  'sketch-block': (p: P) =>
    SKETCHES.includes(p.kind as SketchKind) ? <BullseyeSketch kind={p.kind as SketchKind} /> : null,
  'sim-note': (p: P) => <SimNote sim={String(p.sim)}>{p.children}</SimNote>,
  'aircraft-note': (p: P) => (
    <AircraftNote aircraft={String(p.aircraft)}>{p.children}</AircraftNote>
  ),
  'era-note': (p: P) => <EraNote era={String(p.era)}>{p.children}</EraNote>,
  'layer-note': (p: P) => <LayerNote layer={String(p.layer)}>{p.children}</LayerNote>,
  'call-out': (p: P) => <Callout kind={String(p.kind)}>{p.children}</Callout>,
  'glossary-term': (p: P) => <GlossaryTerm term={String(p.term)}>{p.children}</GlossaryTerm>,
  'uncertain-mark': () => <UncertainMark />,
  // Breite Tabellen scrollen im schmalen Fenster seitlich, statt aus der Karte zu ragen
  table: (p: P) => (
    <div className="overflow-x-auto">
      <table>{p.children}</table>
    </div>
  ),
  a: (p: P) => {
    const href = String(p.href ?? '')
    // Verweise innerhalb der App ([Text](/wissen/<id>), [Text](/lesson/<id>)) öffnen im selben Fenster über den Router
    if (/^\/(?!\/)/.test(href)) return <Link to={href}>{p.children}</Link>
    return (
      <a href={href} target="_blank" rel="noreferrer">
        {p.children}
      </a>
    )
  },
} as unknown as Components

export function Markdown({ text, className = '' }: { text: string; className?: string }) {
  const run = useRun()
  // Das Rufzeichen kommt aus dem Profil – Markdown-Zeichen darin bleiben Text (kein Link, kein Bild)
  const filled = useMemo(
    () => fillTemplate(text, builtinVars({ ...run.self, name: escapeMarkdown(run.self.name) })),
    [text, run.self],
  )
  return (
    <div className={`md ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkDirective, remarkRadio, remarkUncertain]}
        components={components}
      >
        {filled}
      </ReactMarkdown>
    </div>
  )
}

const inlineComponents = { 'uncertain-mark': () => <UncertainMark /> } as unknown as Components

/** Kurzer Inline-Markdown-Text (Prompts, Erklärungen) ohne Bausteine. */
export function InlineMarkdown({ text }: { text: string }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkUncertain]} components={inlineComponents}>
        {text}
      </ReactMarkdown>
    </div>
  )
}

/** Markdown-Steuerzeichen maskieren, damit eingesetzte Werte als Text erscheinen. */
function escapeMarkdown(s: string): string {
  return s.replace(/[\\`*_{}[\]()#+\-.!<>|~:]/g, '\\$&')
}
