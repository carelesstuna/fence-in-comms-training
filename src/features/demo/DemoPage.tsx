/**
 * Demo-Modus (#/demo, #/demo/<Beispiel>): je ein Beispiel jeder Art von Lernmaterial und Übung zum Durchklicken, um die
 * App vorzuführen. Nichts wird aufgezeichnet (siehe no-record.ts): Übungen geben die gewohnte Rückmeldung, zählen aber
 * nirgends. Blättern wie in Lektionen – Enter oder → weiter, ← zurück (ui/step-keys.ts); jede Übung lässt sich mit
 * „Überspringen“ auslassen. Das Beispiel steht in der Adresse: Neuladen oder die Zurück-Taste nach einem Abstecher
 * (Glossar, Themenseite) führen wieder dorthin.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { newSeed } from '../../core/random/rng'
import { resolveDrill, resolveScenario } from '../../core/drills/resolve'
import { seriesDone, type SeriesSpec } from '../../core/drills/series'
import { useApp } from '../../state/store'
import { content, makeRun, RunContext, type Run } from '../../ui/run'
import { focusStepStart, useFocusWhenReady } from '../../ui/step-keys'
import { Markdown } from '../../components/Markdown'
import { DrillView } from '../../components/Drills'
import { HangarCardView } from '../../components/HangarCard'
import { ScenarioPlayer } from '../../components/ScenarioPlayer'
import { KeyHint } from '../../components/KeyHint'
import { SeriesView } from '../lesson/Rounds'
import { useNoRecording } from './no-record'
import { DEMO_STEPS, demoIndex, lessonPage, PART_LABEL, type DemoStep } from './steps'

const SMALL_BUTTON = 'rounded-md border border-line px-2.5 py-1 text-sm text-muted hover:text-text'
/** Beispiele zwischen Start- und Schlussseite. */
const EXAMPLES = DEMO_STEPS.length - 2

export function DemoPage() {
  const { step: stepId } = useParams()
  const navigate = useNavigate()
  // Erst zeigen, wenn die Aufzeichnung angehalten ist
  const ready = useNoRecording()
  const profile = useApp((s) => s.profile)
  const [seed, setSeed] = useState(newSeed)
  // Profil bewusst nur beim Würfeln lesen (wie im Lektionsspieler)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useMemo(() => makeRun(profile, seed), [seed])
  const index = demoIndex(stepId)
  const step = DEMO_STEPS[index]
  // Blättern ersetzt den Eintrag: Die Zurück-Taste des Browsers führt aus der Demo hinaus, nicht durch jedes Beispiel
  const go = (i: number) =>
    navigate(i <= 0 ? '/demo' : `/demo/${DEMO_STEPS[Math.min(i, DEMO_STEPS.length - 1)].id}`, {
      replace: true,
    })
  const exit = () => navigate('/')
  if (!ready) return null
  return (
    <RunContext.Provider value={run}>
      <DemoHeader
        step={step}
        index={index}
        onReroll={() => setSeed(newSeed())}
        onOverview={() => go(0)}
        onExit={exit}
      />
      {/* Neu aufbauen bei jedem Beispiel und jedem Würfeln: Übungen beginnen frisch, auch nach „Zurück“ */}
      <DemoStepView
        key={`${seed}|${step.id}`}
        step={step}
        index={index}
        run={run}
        seed={seed}
        onBack={() => go(index - 1)}
        onNext={() => go(index + 1)}
        onJump={go}
        onExit={exit}
        onRestart={() => {
          setSeed(newSeed())
          go(1)
        }}
      />
    </RunContext.Provider>
  )
}

function DemoHeader({
  step,
  index,
  onReroll,
  onOverview,
  onExit,
}: {
  step: DemoStep
  index: number
  onReroll: () => void
  onOverview: () => void
  onExit: () => void
}) {
  // Nach jedem Blättern beginnt Tab beim ersten Feld des Beispiels (wie im Lektionsspieler)
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => focusStepStart(bar.current), [index])
  const example = step.part === 'material' || step.part === 'exercise'
  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] tracking-[0.2em] text-muted uppercase">
            Demo-Modus · {PART_LABEL[step.part]}
            {example && ` · ${index}/${EXAMPLES}`} ·{' '}
            <span className="text-amber-hud">nichts wird gespeichert</span>
          </div>
          <h1 className="text-xl font-semibold text-white">{step.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {example && (
            <button
              type="button"
              onClick={onReroll}
              className={SMALL_BUTTON}
              title="Dasselbe Beispiel mit anderen Werten"
            >
              ⟳ Neu würfeln
            </button>
          )}
          {index > 0 && (
            <button type="button" onClick={onOverview} className={SMALL_BUTTON}>
              Übersicht
            </button>
          )}
          <button type="button" onClick={onExit} className={SMALL_BUTTON}>
            Demo beenden
          </button>
        </div>
      </div>
      <div
        ref={bar}
        tabIndex={-1}
        className="mt-3 flex gap-1 outline-none"
        aria-label={`Seite ${index + 1} von ${DEMO_STEPS.length}`}
      >
        {DEMO_STEPS.map((s, i) => (
          <div
            key={s.id}
            className={`h-1.5 flex-1 rounded-full ${i < index ? 'bg-phosphor' : i === index ? 'bg-phosphor/60' : 'bg-white/10'}`}
          />
        ))}
      </div>
    </div>
  )
}

function DemoStepView({
  step,
  index,
  run,
  seed,
  onBack,
  onNext,
  onJump,
  onExit,
  onRestart,
}: {
  step: DemoStep
  index: number
  run: Run
  seed: string
  onBack: () => void
  onNext: () => void
  onJump: (i: number) => void
  onExit: () => void
  onRestart: () => void
}) {
  /** Übung beantwortet, Serie oder Szenario durchgespielt. */
  const [done, setDone] = useState(false)
  const finish = () => setDone(true)
  const { body } = step
  const interactive = body.kind === 'drill' || body.kind === 'series' || body.kind === 'scenario'
  const example = step.part === 'material' || step.part === 'exercise'
  let view: ReactNode = null
  switch (body.kind) {
    case 'intro':
      view = <Overview onJump={onJump} />
      break
    case 'markdown':
      view = <Markdown text={body.markdown} />
      break
    case 'lesson-page':
      view = <LessonPageView lessonId={body.lesson} heading={body.heading} />
      break
    case 'hangar': {
      const card = content.hangar.get(body.card)
      view = card ? (
        <HangarCardView card={card} />
      ) : (
        <Missing what={`Hangar-Karte „${body.card}“`} />
      )
      break
    }
    case 'topic':
      view = <TopicView id={body.topic} />
      break
    case 'drill':
      view = <DrillBody drillId={body.drill} label={step.id} run={run} onDone={finish} />
      break
    case 'series':
      view = (
        <SeriesBody
          drillId={body.drill}
          spec={body.spec}
          label={step.id}
          run={run}
          seed={seed}
          onDone={finish}
        />
      )
      break
    case 'scenario':
      view = (
        <ScenarioBody
          scenarioId={body.scenario}
          label={step.id}
          run={run}
          seed={seed}
          onDone={finish}
        />
      )
      break
    case 'outro':
      view = <Outro onRestart={onRestart} />
      break
  }
  const last = index === DEMO_STEPS.length - 1
  return (
    <>
      <About text={step.about} label={example ? 'Was ist das?' : undefined} />
      {view}
      <DemoFooter
        canBack={index > 0}
        ready={!interactive || done}
        label={
          last
            ? 'Demo beenden'
            : interactive && !done
              ? 'Überspringen →'
              : index === 0
                ? 'Los geht’s →'
                : 'Weiter →'
        }
        hint={
          interactive && !done ? 'Antworten oder überspringen – gezählt wird nichts' : undefined
        }
        onBack={onBack}
        onNext={last ? onExit : onNext}
      />
    </>
  )
}

/** Erklärung zum Beispiel – abgesetzt vom Lernmaterial selbst. */
function About({ text, label }: { text: string; label?: string }) {
  return (
    <div className="mb-5 rounded-lg border border-dashed border-amber-hud/40 bg-amber-hud/5 px-4 py-3">
      {label && (
        <div className="mb-1 font-mono text-[11px] tracking-[0.2em] text-amber-hud uppercase">
          {label}
        </div>
      )}
      <Markdown text={text} className="text-[0.95rem]" />
    </div>
  )
}

function Missing({ what }: { what: string }) {
  return <p className="text-sm text-red-300">{what} fehlt in den Inhalten.</p>
}

/** Startseite: alle Beispiele zum direkten Anspringen. */
function Overview({ onJump }: { onJump: (i: number) => void }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {(['material', 'exercise'] as const).map((part) => (
          <section key={part} className="rounded-xl border border-line bg-panel p-4">
            <h2 className="mb-2 font-semibold">
              {part === 'material' ? 'Lernmaterial' : 'Übungen'}
            </h2>
            <ol className="space-y-1 text-sm">
              {DEMO_STEPS.map((s, i) =>
                s.part === part ? (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => onJump(i)}
                      className="text-left hover:text-phosphor"
                    >
                      <span className="inline-block w-6 font-mono text-muted">{i}</span>
                      {s.title}
                    </button>
                  </li>
                ) : null,
              )}
            </ol>
          </section>
        ))}
      </div>
      <p className="text-sm text-muted">
        Blättern mit „Weiter“ bzw. Enter oder →, zurück mit ←. Übungen lassen sich mit
        „Überspringen“ auslassen. Platz, Wetter, Rufzeichen und Frequenzen sind gewürfelt – „Neu
        würfeln“ zeigt dasselbe Beispiel mit anderen Werten.
      </p>
    </div>
  )
}

function LessonPageView({ lessonId, heading }: { lessonId: string; heading: string }) {
  const lesson = content.lessons.get(lessonId)
  const page = lessonPage(content, lessonId, heading)
  if (!lesson || !page) return <Missing what={`Seite „${heading}“ der Lektion ${lessonId}`} />
  const module = content.modules.get(lesson.module)
  return (
    <div>
      <div className="mb-3 font-mono text-[11px] tracking-[0.2em] text-muted uppercase">
        Aus Modul {module?.code ?? '?'} · {lesson.title}
      </div>
      <Markdown text={page} />
    </div>
  )
}

/** Themenseite im Rahmen wie unter „Wissen“ (ohne Zurück-Knopf und Glossar-Liste). */
function TopicView({ id }: { id: string }) {
  const topic = content.topics.get(id)
  if (!topic) return <Missing what={`Themenseite „${id}“`} />
  return (
    <article className="overflow-hidden rounded-xl border border-line bg-panel">
      <div className="border-b border-line bg-panel-2 px-5 py-2.5 font-mono text-[11px] tracking-[0.2em] text-muted uppercase">
        Wissen
      </div>
      <div className="px-5 py-4">
        <h2 className="text-xl font-semibold text-white">{topic.title}</h2>
        <p className="mt-1 text-muted italic">{topic.summary}</p>
        <Markdown text={topic.markdown} className="mt-4" />
      </div>
    </article>
  )
}

function DrillBody({
  drillId,
  label,
  run,
  onDone,
}: {
  drillId: string
  label: string
  run: Run
  onDone: () => void
}) {
  const drill = useMemo(() => {
    const d = content.drills.get(drillId)
    return d ? resolveDrill(d, run.envFor(label)) : null
  }, [drillId, label, run])
  if (!drill) return <Missing what={`Übung „${drillId}“`} />
  return (
    <div className="rounded-xl border border-line bg-panel p-5">
      <DrillView drill={drill} onAnswered={onDone} />
    </div>
  )
}

function SeriesBody({
  drillId,
  spec,
  label,
  run,
  seed,
  onDone,
}: {
  drillId: string
  spec: SeriesSpec
  label: string
  run: Run
  seed: string
  onDone: () => void
}) {
  // Alle Runden vorab gewürfelt, damit eine Übung beim Neuzeichnen nicht neu startet (wie im Lektionsspieler)
  const rounds = useMemo(() => {
    const d = content.drills.get(drillId)
    return d
      ? Array.from({ length: spec.max }, (_, r) => resolveDrill(d, run.envFor(`${label}/${r}`)))
      : []
  }, [drillId, spec.max, label, run])
  const [answers, setAnswers] = useState<boolean[]>([])
  const done = seriesDone(spec, answers)
  if (!rounds.length) return <Missing what={`Übung „${drillId}“`} />
  return (
    <SeriesView
      spec={spec}
      answers={answers}
      done={done}
      drillAt={(r) => rounds[r] ?? null}
      onAnswer={(correct) => {
        if (done) return
        const list = [...answers, correct]
        setAnswers(list)
        if (seriesDone(spec, list)) onDone()
      }}
      refParts={(r) => ['Demo', drillId, `Runde ${r + 1}`]}
      seed={seed}
    />
  )
}

function ScenarioBody({
  scenarioId,
  label,
  run,
  seed,
  onDone,
}: {
  scenarioId: string
  label: string
  run: Run
  seed: string
  onDone: () => void
}) {
  const scenario = useMemo(() => {
    const sc = content.scenarios.get(scenarioId)
    return sc ? resolveScenario(sc, run.envFor(label)) : null
  }, [scenarioId, label, run])
  if (!scenario) return <Missing what={`Szenario „${scenarioId}“`} />
  return <ScenarioPlayer scenario={scenario} seed={seed} refParts={['Demo']} onComplete={onDone} />
}

/** Schlussseite: was es rund um die Lektionen noch gibt. */
function Outro({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-panel p-5">
        <Markdown
          text={[
            '- **Ausbildungsweg:** Module in der Reihenfolge einer Flugschule, darin die Lektionen. Jede Lektion endet mit ' +
              'einem Debriefing samt XP; Aufwärmen und Kurz-Check wiederholen unterwegs Übungen aus früheren Lektionen.',
            '- **Einstufung und Modulprüfung:** Wer die Grundlagen schon kennt, überspringt Module per Test – freiwillig, ' +
              'jedes Modul lässt sich auch direkt öffnen.',
            '- **Checkride:** ein Prüfungsszenario ohne Hilfen für den nächsten Dienstgrad.',
            '- **Funk-Drill des Tages:** fällige Wiederholungen nach dem Lernkarten-Prinzip, dazu eine Serie über die Tage.',
            '- **Zum Nacharbeiten:** falsch beantwortete Übungen, bis sie einmal sitzen.',
            '- **Hangar, Wissen und Glossar:** zum Stöbern und Nachschlagen.',
          ].join('\n')}
        />
      </div>
      <button
        type="button"
        onClick={onRestart}
        className="rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim"
      >
        ⟳ Demo von vorn (neu gewürfelt)
      </button>
    </div>
  )
}

/**
 * Fuß wie im Lektionsspieler, aber „Weiter“ ist immer frei: Vor der Antwort heißt er „Überspringen“. Enter und → lösen
 * ihn erst aus, wenn das Beispiel erledigt ist – wie in Lektionen. Sonst übersprängen sie z. B. ein ganzes Szenario,
 * sobald dessen eigenes „Weiter“ gerade gesperrt ist (die Tasten nehmen den ersten freien Knopf, siehe ui/step-keys.ts).
 */
function DemoFooter({
  canBack,
  ready,
  label,
  hint,
  onBack,
  onNext,
}: {
  canBack: boolean
  /** Beispiel erledigt (oder nichts zu tun): „Weiter“ hervorgehoben und – beim Wechsel – mit dem Fokus. */
  ready: boolean
  label: string
  hint?: string
  onBack: () => void
  onNext: () => void
}) {
  const next = useRef<HTMLButtonElement>(null)
  useFocusWhenReady(next, ready)
  return (
    <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
      <button
        type="button"
        data-step-back
        onClick={onBack}
        disabled={!canBack}
        className="rounded-lg px-3 py-2 text-sm text-muted hover:text-text disabled:invisible"
      >
        ← Zurück
      </button>
      <span className="text-sm text-muted">{hint}</span>
      <span className="flex items-center gap-2">
        {ready && <KeyHint />}
        <button
          ref={next}
          type="button"
          data-step-next={ready || undefined}
          onClick={onNext}
          className={
            ready
              ? 'rounded-lg bg-phosphor px-5 py-2 font-semibold text-ink transition hover:brightness-110'
              : 'rounded-lg border border-line px-5 py-2 text-muted transition hover:border-phosphor-dim hover:text-text'
          }
        >
          {label}
        </button>
      </span>
    </div>
  )
}
