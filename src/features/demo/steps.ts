/**
 * Ablauf des Demo-Modus: je ein Beispiel jeder Art von Lernmaterial und Übung, mit kurzer Erklärung. Die Beispiele
 * kommen aus den vorhandenen Inhalten (Übungen, Lektionsseiten, Hangar, Themenseiten); welche Übungsarten abgedeckt sein
 * müssen und dass alle Verweise stimmen, prüft steps.test.ts.
 */
import type { ContentIndex } from '../../core/content/index'
import type { SeriesSpec } from '../../core/drills/series'

export type DemoBody =
  /** Startseite mit Übersicht aller Beispiele. */
  | { kind: 'intro' }
  /** Lernmaterial als Markdown mit Inhalts-Bausteinen (::call, ::pattern, ::chart …). */
  | { kind: 'markdown'; markdown: string }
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
  title: string
  /** Was die Art ist und wofür sie im Kurs dient (Markdown; `:term[…]` öffnet das Glossar). */
  about: string
  body: DemoBody
}

export const PART_LABEL: Record<DemoPart, string> = {
  start: 'Start',
  material: 'Lernmaterial',
  exercise: 'Übung',
  end: 'Ende',
}

export const DEMO_STEPS: readonly DemoStep[] = [
  {
    id: 'start',
    part: 'start',
    title: 'Demo-Modus',
    about:
      'Ein Rundgang durch alle Arten von Lernmaterial und Übungen – je ein Beispiel aus dem Kurs. Übungen dürfen ' +
      'beantwortet werden und geben die gewohnte Rückmeldung, aber **nichts wird gespeichert**: kein Fortschritt, keine ' +
      'XP, keine Wiederholungen, nichts zum Nacharbeiten.',
    body: { kind: 'intro' },
  },

  // ------------------------------------------------------------------------------------------------ Lernmaterial
  {
    id: 'lesetext',
    part: 'material',
    title: 'Lesetext',
    about:
      'Jede Lektion erklärt zuerst auf kurzen Leseseiten, worum es geht – mit Funksprüchen zum Anhören, Hinweiskästen ' +
      'und Begriffen zum Antippen. Das hier ist die erste Seite des Kurses.',
    body: { kind: 'lesson-page', lesson: 'm1-l1', heading: 'Funk ist eine Telefonkonferenz' },
  },
  {
    id: 'funkspruch',
    part: 'material',
    title: 'Funkspruch-Anatomie',
    about:
      'Musterfunksprüche stehen farbig in ihre Teile zerlegt da: wer gerufen wird, wer ruft, was er will. Ein Teil zum ' +
      'Antippen erklärt sich selbst, ▶ spielt den Funkspruch mit Funkklang ab. So wird der Aufbau klar, bevor man selbst funkt.',
    body: { kind: 'markdown', markdown: '::call{id=m1-taxi-request}' },
  },
  {
    id: 'glossar',
    part: 'material',
    title: 'Glossar-Begriffe',
    about:
      'Fachwörter im Text sind zum Antippen: Ein kleines Fenster zeigt die Bedeutung, mit Link ins Glossar und – wo es ' +
      'eine gibt – zur ausführlichen Themenseite.',
    body: {
      kind: 'markdown',
      markdown:
        'Vor dem Anlassen hört man die :term[ATIS], am Rollhalt gilt :term[hold short], und in der Luft meldet der ' +
        ':term[AWACS] Gruppen als :term[BRAA] – Peilung, Entfernung, Höhe und Aspekt.',
    },
  },
  {
    id: 'hinweise',
    part: 'material',
    title: 'Hinweiskästen',
    about:
      'Kästen heben hervor, was man sich merken sollte, typische Fehler, Praxis aus Verbänden und Sim-Staffeln sowie ' +
      'Details für eine bestimmte Sim oder Epoche. Was nicht zum eigenen Flugprofil passt, bleibt eingeklappt. Hier die ' +
      'Merke-Seite einer Lektion.',
    body: { kind: 'lesson-page', lesson: 'm3-l1', heading: 'Merke' },
  },
  {
    id: 'platzrunde',
    part: 'material',
    title: 'Platzrunden-Schema',
    about:
      'Die Platzrunde als Schema – mit gewürfeltem Platz, Piste und Wind. Eine Stelle zum Antippen zeigt, was dort passiert ' +
      'und was man funkt.',
    body: { kind: 'markdown', markdown: '::pattern{variant=rect side=left annotate}' },
  },
  {
    id: 'karten',
    part: 'material',
    title: 'Platz- und Anflugkarte',
    about:
      'Vereinfachte Karten wie in Briefing und Kneeboard: Frequenzen, Pisten, Anflughöhen. Die Beschriftung erklärt, wo ' +
      'was steht – in Übungen wird später darauf getippt.',
    body: {
      kind: 'markdown',
      markdown: '::chart{kind=airport annotate}\n\n::chart{kind=approach annotate}',
    },
  },
  {
    id: 'skizze',
    part: 'material',
    title: 'Lageskizze',
    about:
      'Skizzen für Begriffe, die man sehen muss, um sie zu verstehen – hier das Bullseye, der gemeinsame Bezugspunkt für ' +
      'Positionsangaben im Luftkampf.',
    body: { kind: 'markdown', markdown: '::sketch{kind=bullseye}' },
  },
  {
    id: 'muster',
    part: 'material',
    title: 'Musterdokument',
    about:
      'Missionsunterlagen zum Nachschlagen, etwa Comm Card, Frag oder SPINS. Frequenzen und Kanäle sucht man dort selbst ' +
      'heraus – wie vor einem Flug in der Sim.',
    body: { kind: 'markdown', markdown: '::muster{doc=commcard}' },
  },
  {
    id: 'hangar',
    part: 'material',
    title: 'Hangar-Karte',
    about:
      'Geschichte und Hintergründe rund um den Funk, als Abwechslung zwischen den Übungen einer Lektion. Gesehene Karten ' +
      'sammeln sich im Hangar.',
    body: { kind: 'hangar', card: 'erster-sprechfunk' },
  },
  {
    id: 'thema',
    part: 'material',
    title: 'Themenseite',
    about:
      'Ausführliche Erklärung eines Grundbegriffs zum Nachlesen – erreichbar aus Lektionen, aus dem Glossar und unter ' +
      '„Wissen“.',
    body: { kind: 'topic', topic: 'nato-alphabet' },
  },

  // ------------------------------------------------------------------------------------------------ Übungen
  {
    id: 'auswahl',
    part: 'exercise',
    title: 'Auswahl',
    about:
      'Eine oder – wie hier – mehrere richtige Antworten ankreuzen. Die Antworten stehen bei jedem Durchlauf in anderer ' +
      'Reihenfolge.',
    body: { kind: 'drill', drill: 'beispiel-mehrfachauswahl' },
  },
  {
    id: 'hoerprobe',
    part: 'exercise',
    title: 'Hörprobe',
    about:
      'Über der Frage steht ein Funkspruch zum Anhören, mit Funkklang und Störungen. Erst hören, dann antworten – den Text ' +
      'gibt es auf Wunsch dazu.',
    body: { kind: 'drill', drill: 'm1-l6-listen-readability' },
  },
  {
    id: 'zuordnen',
    part: 'exercise',
    title: 'Zuordnen',
    about: 'Paare bilden, etwa Standardwort und Bedeutung. Gut für Vokabeln des Funks.',
    body: { kind: 'drill', drill: 'm1-l5-match-core' },
  },
  {
    id: 'reihenfolge',
    part: 'exercise',
    title: 'Reihenfolge',
    about:
      'Schritte oder Funksprüche in die richtige Ordnung bringen – hier die Stellen am Platz bis zum Abflug.',
    body: { kind: 'drill', drill: 'beispiel-reihenfolge' },
  },
  {
    id: 'anatomie',
    part: 'exercise',
    title: 'Funkspruch zerlegen',
    about:
      'Im Funkspruch auf den gesuchten Teil tippen. Übt, beim Hören sofort zu erkennen, wer was von wem will.',
    body: { kind: 'drill', drill: 'm1-l1-anatomy-intent' },
  },
  {
    id: 'baukasten',
    part: 'exercise',
    title: 'Baukasten',
    about:
      'Den eigenen Funkspruch aus Bausteinen zusammensetzen – zwischen Bausteinen, die nicht hineingehören. Der Schritt ' +
      'vor dem freien Funken.',
    body: { kind: 'drill', drill: 'm1-l1-build-startup' },
  },
  {
    id: 'lueckentext',
    part: 'exercise',
    title: 'Lückentext',
    about:
      'Einzelne Teile eines Funkspruchs fehlen und werden eingetippt – der Rest steht als Gerüst da.',
    body: { kind: 'drill', drill: 'beispiel-lueckentext' },
  },
  {
    id: 'freitext',
    part: 'exercise',
    title: 'Freitext',
    about:
      'Eine kurze Antwort tippen oder sprechen, etwa eine Frequenz im Funkformat. Die Bewertung lässt gängige Schreibweisen gelten.',
    body: { kind: 'drill', drill: 'm1-l3-input-frequency' },
  },
  {
    id: 'gewuerfelt',
    part: 'exercise',
    title: 'Gewürfelte Aufgabe',
    about:
      'Aufgaben aus einem Generator – Buchstabieralphabet, Zahlen, Laser-Codes, Koordinaten. Jedes Mal mit neuen Werten, ' +
      'zum Drillen.',
    body: { kind: 'drill', drill: 'm1-l2-spell' },
  },
  {
    id: 'serie',
    part: 'exercise',
    title: 'Serie',
    about:
      'Dieselbe Übung mehrmals hintereinander, jede Runde neu gewürfelt. Geschafft ist sie mit drei richtigen Antworten ' +
      'in Folge, nach höchstens fünf Runden ist Schluss.',
    body: { kind: 'series', drill: 'm1-l2-letter-to-word', spec: { goal: 3, max: 5 } },
  },
  {
    id: 'funken',
    part: 'exercise',
    title: 'Selbst funken',
    about:
      'Den eigenen Funkspruch frei formulieren – getippt oder gesprochen, mit Sprechtaste und Spracherkennung. Bewertet ' +
      'wird Teil für Teil gegen die Musterlösung.',
    body: { kind: 'drill', drill: 'm1-l2-call-traffic-taxi' },
  },
  {
    id: 'schweigen',
    part: 'exercise',
    title: 'Schweigen erkennen',
    about:
      'Manchmal ist nichts zu sagen die richtige Antwort, etwa nach „push“. Die Übung prüft, ob man das erkennt, statt ' +
      'die Frequenz zu belegen.',
    body: { kind: 'drill', drill: 'beispiel-push-schweigen' },
  },
  {
    id: 'merken',
    part: 'exercise',
    title: 'Merken und zurücklesen',
    about:
      'Eine Anweisung hören, sich merken und zurücklesen. Acht Stufen: vom Mitlesen bis zum reinen Hören, mit wenigen ' +
      'oder vielen Angaben.',
    body: { kind: 'drill', drill: 'm1-l6-memory-readback' },
  },
  {
    id: 'formular',
    part: 'exercise',
    title: 'Mitschreiben',
    about:
      'Aus einer Durchsage, einer Karte oder einem Dokument mehrere Werte herausschreiben – hier Kennung, Piste und ' +
      'Luftdruck aus der ATIS.',
    body: { kind: 'drill', drill: 'beispiel-atis-decoder' },
  },
  {
    id: 'karte-tippen',
    part: 'exercise',
    title: 'Auf der Karte tippen',
    about:
      'Auf der Platz- oder Anflugkarte die gesuchte Stelle antippen, etwa die Frequenz für die Landefreigabe.',
    body: { kind: 'drill', drill: 'beispiel-karte-landefrequenz' },
  },
  {
    id: 'platzrunde-tippen',
    part: 'exercise',
    title: 'Platzrunde tippen',
    about:
      'Im Platzrunden-Schema ohne Beschriftung die gesuchte Stelle antippen. Danach erklärt ein Kärtchen die Stelle samt ' +
      'Funkspruch.',
    body: { kind: 'drill', drill: 'g1-runde-tap-downwind' },
  },
  {
    id: 'platzrunde-hoeren',
    part: 'exercise',
    title: 'Hören und tippen',
    about:
      'Ein anderer Pilot sagt sich an – wo ist er? Aus Funksprüchen ein Bild vom Verkehr am Platz bekommen, auch ohne Tower.',
    body: { kind: 'drill', drill: 'm3-l7-tap-hear' },
  },
  {
    id: 'lagebild',
    part: 'exercise',
    title: 'Lagebild',
    about:
      'Positionsangaben auf der Bullseye-Karte setzen oder Peilung und Entfernung ablesen – so wie der AWACS sie meldet.',
    body: { kind: 'drill', drill: 'beispiel-lagebild-setzen' },
  },
  {
    id: 'nineline',
    part: 'exercise',
    title: '9-Line mitschreiben',
    about:
      'Der Auftrag des JTAC für die Luftnahunterstützung kommt Übertragung für Übertragung. Man schreibt Zeile für Zeile ' +
      'mit; bewertet wird jede Zeile mit passenden Toleranzen.',
    body: { kind: 'drill', drill: 'track-c-l2-decoder' },
  },
  {
    id: 'szenario',
    part: 'exercise',
    title: 'Szenario',
    about:
      'Ein ganzer Flugabschnitt am Stück: Funkgerät einstellen, zuhören, selbst funken – mit Kneeboard, Platzskizze und ' +
      'Funk-Log. Hier ein Abflug vom Anlassen bis zum Wechsel zu Departure.',
    body: { kind: 'scenario', scenario: 'beispiel-abflug' },
  },

  // ------------------------------------------------------------------------------------------------ Ende
  {
    id: 'ende',
    part: 'end',
    title: 'Ende der Demo',
    about:
      'Das waren alle Arten von Lernmaterial und Übungen. Rund um die Lektionen gibt es außerdem:',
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
