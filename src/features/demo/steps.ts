/**
 * Ablauf des Demo-Modus: je ein Beispiel jeder Art von Lernmaterial und Übung, mit kurzer Erklärung. Die Beispiele
 * kommen aus den vorhandenen Inhalten (Übungen, Lektionsseiten, Hangar, Themenseiten); welche Übungsarten abgedeckt sein
 * müssen und dass alle Verweise stimmen, prüft steps.test.ts. Titel und Erklärungen sind Oberflächentexte und stehen im
 * Katalog (Bereich `learn.demoStep`); hier stehen nur ihre Schlüssel.
 */
import type { ContentIndex } from '../../core/content/index'
import type { SeriesSpec } from '../../core/drills/series'
import type { MessageArgs, MessageKey } from '../../core/i18n'

/** Schlüssel eines festen Katalogtexts (ohne Werte). */
export type TextKey = { [K in MessageKey]: MessageArgs<K> extends [] ? K : never }[MessageKey]

export type DemoBody =
  /** Startseite mit Übersicht aller Beispiele. */
  | { kind: 'intro' }
  /** Lernmaterial als Markdown mit Inhalts-Bausteinen (::call, ::pattern, ::chart …), ohne Fließtext. */
  | { kind: 'markdown'; markdown: string }
  /** Lernmaterial als Fließtext aus dem Katalog (Markdown; `:term[…]` öffnet das Glossar). */
  | { kind: 'text'; textKey: TextKey }
  /** Eine Leseseite aus einer Lektion, gefunden über ihre Überschrift (`## …`). */
  | { kind: 'lesson-page'; lesson: string; heading: string }
  | { kind: 'hangar'; card: string }
  | { kind: 'topic'; topic: string }
  | { kind: 'drill'; drill: string }
  /** Serie wie `::drill{id=… series}`: dieselbe Übung, jede Runde neu gewürfelt. */
  | { kind: 'series'; drill: string; spec: SeriesSpec }
  | { kind: 'scenario'; scenario: string }
  /** Abschluss: was es außerhalb der Beispiele noch gibt. */
  | { kind: 'outro' }

export type DemoPart = 'start' | 'material' | 'exercise' | 'end'

export interface DemoStep {
  /** Steht in der Adresse (#/demo/<id>) und dient als Würfel-Label. */
  id: string
  part: DemoPart
  titleKey: TextKey
  /** Was die Art ist und wofür sie im Kurs dient (Markdown; `:term[…]` öffnet das Glossar). */
  aboutKey: TextKey
  body: DemoBody
}

export const PART_LABEL: Record<DemoPart, TextKey> = {
  start: 'learn.demoStep.partStart',
  material: 'learn.demoStep.partMaterial',
  exercise: 'learn.demoStep.partExercise',
  end: 'learn.demoStep.partEnd',
}

export const DEMO_STEPS: readonly DemoStep[] = [
  {
    id: 'start',
    part: 'start',
    titleKey: 'learn.demoStep.startTitle',
    aboutKey: 'learn.demoStep.startAbout',
    body: { kind: 'intro' },
  },

  // ------------------------------------------------------------------------------------------------ Lernmaterial
  {
    id: 'lesetext',
    part: 'material',
    titleKey: 'learn.demoStep.lesetextTitle',
    aboutKey: 'learn.demoStep.lesetextAbout',
    body: { kind: 'lesson-page', lesson: 'm1-l1', heading: 'Funk ist eine Telefonkonferenz' },
  },
  {
    id: 'funkspruch',
    part: 'material',
    titleKey: 'learn.demoStep.funkspruchTitle',
    aboutKey: 'learn.demoStep.funkspruchAbout',
    body: { kind: 'markdown', markdown: '::call{id=m1-taxi-request}' },
  },
  {
    id: 'glossar',
    part: 'material',
    titleKey: 'learn.demoStep.glossarTitle',
    aboutKey: 'learn.demoStep.glossarAbout',
    body: { kind: 'text', textKey: 'learn.demoStep.glossarText' },
  },
  {
    id: 'hinweise',
    part: 'material',
    titleKey: 'learn.demoStep.hinweiseTitle',
    aboutKey: 'learn.demoStep.hinweiseAbout',
    body: { kind: 'lesson-page', lesson: 'm3-l1', heading: 'Merke' },
  },
  {
    id: 'platzrunde',
    part: 'material',
    titleKey: 'learn.demoStep.platzrundeTitle',
    aboutKey: 'learn.demoStep.platzrundeAbout',
    body: { kind: 'markdown', markdown: '::pattern{variant=rect side=left annotate}' },
  },
  {
    id: 'karten',
    part: 'material',
    titleKey: 'learn.demoStep.kartenTitle',
    aboutKey: 'learn.demoStep.kartenAbout',
    body: {
      kind: 'markdown',
      markdown: '::chart{kind=airport annotate}\n\n::chart{kind=approach annotate}',
    },
  },
  {
    id: 'skizze',
    part: 'material',
    titleKey: 'learn.demoStep.skizzeTitle',
    aboutKey: 'learn.demoStep.skizzeAbout',
    body: { kind: 'markdown', markdown: '::sketch{kind=bullseye}' },
  },
  {
    id: 'muster',
    part: 'material',
    titleKey: 'learn.demoStep.musterTitle',
    aboutKey: 'learn.demoStep.musterAbout',
    body: { kind: 'markdown', markdown: '::muster{doc=commcard}' },
  },
  {
    id: 'hangar',
    part: 'material',
    titleKey: 'learn.demoStep.hangarTitle',
    aboutKey: 'learn.demoStep.hangarAbout',
    body: { kind: 'hangar', card: 'erster-sprechfunk' },
  },
  {
    id: 'thema',
    part: 'material',
    titleKey: 'learn.demoStep.themaTitle',
    aboutKey: 'learn.demoStep.themaAbout',
    body: { kind: 'topic', topic: 'nato-alphabet' },
  },

  // ------------------------------------------------------------------------------------------------ Übungen
  {
    id: 'auswahl',
    part: 'exercise',
    titleKey: 'learn.demoStep.auswahlTitle',
    aboutKey: 'learn.demoStep.auswahlAbout',
    body: { kind: 'drill', drill: 'beispiel-mehrfachauswahl' },
  },
  {
    id: 'hoerprobe',
    part: 'exercise',
    titleKey: 'learn.demoStep.hoerprobeTitle',
    aboutKey: 'learn.demoStep.hoerprobeAbout',
    body: { kind: 'drill', drill: 'm1-l6-listen-readability' },
  },
  {
    id: 'zuordnen',
    part: 'exercise',
    titleKey: 'learn.demoStep.zuordnenTitle',
    aboutKey: 'learn.demoStep.zuordnenAbout',
    body: { kind: 'drill', drill: 'm1-l5-match-core' },
  },
  {
    id: 'reihenfolge',
    part: 'exercise',
    titleKey: 'learn.demoStep.reihenfolgeTitle',
    aboutKey: 'learn.demoStep.reihenfolgeAbout',
    body: { kind: 'drill', drill: 'beispiel-reihenfolge' },
  },
  {
    id: 'anatomie',
    part: 'exercise',
    titleKey: 'learn.demoStep.anatomieTitle',
    aboutKey: 'learn.demoStep.anatomieAbout',
    body: { kind: 'drill', drill: 'm1-l1-anatomy-intent' },
  },
  {
    id: 'baukasten',
    part: 'exercise',
    titleKey: 'learn.demoStep.baukastenTitle',
    aboutKey: 'learn.demoStep.baukastenAbout',
    body: { kind: 'drill', drill: 'm1-l1-build-startup' },
  },
  {
    id: 'lueckentext',
    part: 'exercise',
    titleKey: 'learn.demoStep.lueckentextTitle',
    aboutKey: 'learn.demoStep.lueckentextAbout',
    body: { kind: 'drill', drill: 'beispiel-lueckentext' },
  },
  {
    id: 'freitext',
    part: 'exercise',
    titleKey: 'learn.demoStep.freitextTitle',
    aboutKey: 'learn.demoStep.freitextAbout',
    body: { kind: 'drill', drill: 'm1-l3-input-frequency' },
  },
  {
    id: 'gewuerfelt',
    part: 'exercise',
    titleKey: 'learn.demoStep.gewuerfeltTitle',
    aboutKey: 'learn.demoStep.gewuerfeltAbout',
    body: { kind: 'drill', drill: 'm1-l2-spell' },
  },
  {
    id: 'serie',
    part: 'exercise',
    titleKey: 'learn.demoStep.serieTitle',
    aboutKey: 'learn.demoStep.serieAbout',
    body: { kind: 'series', drill: 'm1-l2-letter-to-word', spec: { goal: 3, max: 5 } },
  },
  {
    id: 'funken',
    part: 'exercise',
    titleKey: 'learn.demoStep.funkenTitle',
    aboutKey: 'learn.demoStep.funkenAbout',
    body: { kind: 'drill', drill: 'm1-l2-call-traffic-taxi' },
  },
  {
    id: 'schweigen',
    part: 'exercise',
    titleKey: 'learn.demoStep.schweigenTitle',
    aboutKey: 'learn.demoStep.schweigenAbout',
    body: { kind: 'drill', drill: 'beispiel-push-schweigen' },
  },
  {
    id: 'merken',
    part: 'exercise',
    titleKey: 'learn.demoStep.merkenTitle',
    aboutKey: 'learn.demoStep.merkenAbout',
    body: { kind: 'drill', drill: 'm1-l6-memory-readback' },
  },
  {
    id: 'formular',
    part: 'exercise',
    titleKey: 'learn.demoStep.formularTitle',
    aboutKey: 'learn.demoStep.formularAbout',
    body: { kind: 'drill', drill: 'beispiel-atis-decoder' },
  },
  {
    id: 'karte-tippen',
    part: 'exercise',
    titleKey: 'learn.demoStep.karteTippenTitle',
    aboutKey: 'learn.demoStep.karteTippenAbout',
    body: { kind: 'drill', drill: 'beispiel-karte-landefrequenz' },
  },
  {
    id: 'platzrunde-tippen',
    part: 'exercise',
    titleKey: 'learn.demoStep.platzrundeTippenTitle',
    aboutKey: 'learn.demoStep.platzrundeTippenAbout',
    body: { kind: 'drill', drill: 'g1-runde-tap-downwind' },
  },
  {
    id: 'platzrunde-hoeren',
    part: 'exercise',
    titleKey: 'learn.demoStep.platzrundeHoerenTitle',
    aboutKey: 'learn.demoStep.platzrundeHoerenAbout',
    body: { kind: 'drill', drill: 'm3-l7-tap-hear' },
  },
  {
    id: 'lagebild',
    part: 'exercise',
    titleKey: 'learn.demoStep.lagebildTitle',
    aboutKey: 'learn.demoStep.lagebildAbout',
    body: { kind: 'drill', drill: 'beispiel-lagebild-setzen' },
  },
  {
    id: 'nineline',
    part: 'exercise',
    titleKey: 'learn.demoStep.ninelineTitle',
    aboutKey: 'learn.demoStep.ninelineAbout',
    body: { kind: 'drill', drill: 'track-c-l2-decoder' },
  },
  {
    id: 'szenario',
    part: 'exercise',
    titleKey: 'learn.demoStep.szenarioTitle',
    aboutKey: 'learn.demoStep.szenarioAbout',
    body: { kind: 'scenario', scenario: 'beispiel-abflug' },
  },

  // ------------------------------------------------------------------------------------------------ Ende
  {
    id: 'ende',
    part: 'end',
    titleKey: 'learn.demoStep.endeTitle',
    aboutKey: 'learn.demoStep.endeAbout',
    body: { kind: 'outro' },
  },
]

/** Index eines Beispiels über seine ID; unbekannt oder leer = Startseite. */
export function demoIndex(id: string | undefined): number {
  const i = DEMO_STEPS.findIndex((s) => s.id === id)
  return i < 0 ? 0 : i
}

/** Leseseite einer Lektion mit dieser Überschrift (erste Zeile `## …`) – oder undefined. */
export function lessonPage(
  index: ContentIndex,
  lessonId: string,
  heading: string,
): string | undefined {
  for (const s of index.lessons.get(lessonId)?.steps ?? []) {
    if (s.kind === 'read' && s.markdown.trimStart().split('\n', 1)[0].trim() === `## ${heading}`)
      return s.markdown
  }
  return undefined
}
