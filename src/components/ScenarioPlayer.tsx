/**
 * Szenario-Walkthrough: Schritt für Schritt durch einen Funkablauf.
 * Briefing mit Kneeboard, Stufenleiste, Funkgerät selbst einstellen, Funk-Log (mit Anatomie),
 * Platzskizze und Bewertung pro Schritt.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CheckrideRule } from '../core/content/schema'
import type {
  BuildDrill,
  ChoiceDrill,
  FormDrill,
  FormField,
  ResolvedScenario,
  ResolvedScenarioStep,
} from '../core/drills/types'
import { checkTune, type TuneResult } from '../core/scoring/tune'
import { matchAny } from '../core/phraseology/normalize'
import {
  copyStep,
  criticalOverview,
  evaluateCheckride,
  SAY_AGAIN_PENALTY,
  withoutLogHint,
  type CheckrideResult,
  type StepOutcome,
} from '../core/scoring/checkride'
import { t } from '../core/i18n'
import { rich } from '../ui/rich'
import { InlineMarkdown } from './Markdown'
import { DrillView } from './Drills'
import { CallFeedback, CallInput } from './CallInput'
import type { CallResult } from '../ui/scoring'
import { RadioLegend, SegmentDetail, TransmissionLine } from './CallAnatomy'
import { ExchangeAudio, PlayAllButton, PrefetchAudio } from './audio/ExchangeAudio'
import { AirfieldSketch } from './AirfieldSketch'
import { PatternSketch } from './PatternSketch'
import { isPatternPos } from '../core/charts/pattern'
import { Kneeboard, WhereHint } from './Kneeboard'
import { ScoreRing } from './Stepper'
import { scenarioScore } from '../ui/scoring'
import { hintContextForScenario, typedDigitsFor } from '../ui/speech'
import { useApp } from '../state/store'
import { asksAnswer, scenarioLog, visibleLog } from '../ui/scenarioLog'
import { scrollBehavior } from '../ui/motion'
import { checkrideRules, debriefClosing, modelText, ownText } from '../ui/debriefing'
import { roleInfo } from '../ui/roles'
import { NineLineForm, NineLineResultList } from './NineLine'
import { RefTag } from './RefTag'
import { KeyHint } from './KeyHint'
import { focusStepStart, useFocusWhenReady } from '../ui/step-keys'

/** „Weiter“ im Szenario: bekommt den Fokus, sobald der Schritt beantwortet ist – dann führt Enter direkt weiter. */
function StepNextButton({
  ready,
  children,
  ...rest
}: { ready: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const ref = useRef<HTMLButtonElement>(null)
  useFocusWhenReady(ref, ready)
  return (
    <button ref={ref} data-step-next disabled={!ready} {...rest}>
      {children}
    </button>
  )
}
import { FrameBar, SituationTask } from './RadioFrame'
import type { NineLineResult } from '../core/scoring/nineline'

interface Radio {
  name: string
  freq: string
}

/** Frequenz oder Kanal in Sätzen aus dem Katalog. */
const mono = (s: string) => <span className="font-mono">{s}</span>

// ---------------------------------------------------------------------------
// Funkgerät einstellen
// ---------------------------------------------------------------------------

function TunePanel({
  step,
  scenario,
  blind,
  onDone,
}: {
  step: ResolvedScenarioStep
  scenario: ResolvedScenario
  /** Checkride: keine Fundort-Hinweise, keine Wertung – nur, was am Funkgerät passiert. */
  blind: boolean
  onDone: (r: TuneResult) => void
}) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<TuneResult | null>(null)
  const tune = step.tune!
  const submit = () => {
    if (!text.trim() || result) return
    const r = checkTune(text, tune, scenario.stations)
    if (r.unreadable) {
      setResult(r)
      return
    }
    setResult(r)
    onDone(r)
  }
  const target = t('scenario.tune.target', tune.channel, tune.freq)
  return (
    <div>
      <div className="mb-2 font-mono text-xs tracking-[0.2em] text-amber-hud uppercase">
        {t('scenario.tune.heading')}
      </div>
      <p className="text-[0.95rem]">
        {rich(t('scenario.tune.instruction', tune.name), { b: (s) => <b>{s}</b> })}
      </p>
      {(!result || result.unreadable) && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="mt-3 flex flex-col gap-2 sm:flex-row"
        >
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-line bg-black/30 px-3 focus-within:border-phosphor">
            <span aria-hidden className="font-mono text-xs text-phosphor">
              ◉
            </span>
            <input
              autoFocus
              aria-label={t('scenario.tune.inputLabel')}
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setResult(null)
              }}
              placeholder={t('scenario.tune.placeholder')}
              spellCheck={false}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2 font-mono text-text outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!text.trim()}
            className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink disabled:opacity-40"
          >
            {t('scenario.tune.submit')}
          </button>
        </form>
      )}
      {result?.unreadable && (
        <p className="mt-2 text-sm text-amber-hud">{t('scenario.tune.unreadable')}</p>
      )}
      {result && !result.unreadable && blind && (
        <div
          role="status"
          className="mt-3 rounded-lg border border-line bg-black/20 px-4 py-2.5 text-sm"
        >
          {result.correct ? (
            <span>
              ◉ <span className="font-mono">{result.tuned}</span> – {tune.name}
            </span>
          ) : (
            <span>
              {result.reached
                ? t('scenario.tune.wrongStation', result.tuned, result.reached.name, tune.name)
                : t('scenario.tune.silent', result.tuned)}{' '}
              <span className="text-muted">{t('scenario.tune.blindRetune')}</span>
            </span>
          )}
        </div>
      )}
      {result && !result.unreadable && !blind && (
        <div
          role="status"
          className={`mt-3 rounded-lg border px-4 py-3 ${result.correct ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-red-400/40 bg-red-500/10'}`}
        >
          <div className={`font-semibold ${result.correct ? 'text-emerald-300' : 'text-red-300'}`}>
            {result.correct
              ? `✓ ${result.tuned} – ${tune.name}`
              : result.reached
                ? `✗ ${t('scenario.tune.wrongStation', result.tuned, result.reached.name, tune.name)}`
                : `✗ ${t('scenario.tune.silentNoAnswer', result.tuned)}`}
          </div>
          {!result.correct && (
            <p className="mt-1 text-sm">
              {rich(t('scenario.tune.correction', target, tune.name), { freq: mono })}
            </p>
          )}
          <WhereHint where={tune.where} />
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Szenario
// ---------------------------------------------------------------------------

export interface CheckrideMode {
  /** Wofür geprüft wird, z. B. "Wingman". */
  label: string
  rule: Pick<CheckrideRule, 'passScore' | 'noCritical'>
}

export function ScenarioPlayer({
  scenario,
  seed,
  checkride,
  onComplete,
  onCheckride,
  onRestart,
  refParts = [],
}: {
  scenario: ResolvedScenario
  seed: string
  /** Checkride: ohne Hilfen, alles wird getippt, bewertet erst im Debriefing. */
  checkride?: CheckrideMode
  /** Was vor der Szenario-ID in der Referenz für Feedback steht (z. B. Lektion und Schritt). */
  refParts?: string[]
  /** Im Lektionsplayer: wird mit dem Ergebnis (0–1) aufgerufen, wenn alles durch ist. */
  /** Ergebnis melden (Lektion): Gesamtwert und je Schritt Wert und Ergebnis – mit der eigenen Eingabe (`text`, `shown`). */
  onComplete?: (
    score: number,
    detail: { results: Record<number, number>; outcomes: Record<number, StepOutcome> },
  ) => void
  /** Checkride: Ergebnis samt Urteil, sobald abgeschlossen. */
  onCheckride?: (r: CheckrideResult) => void
  onRestart?: () => void
}) {
  const blind = !!checkride
  const [briefed, setBriefed] = useState(!scenario.kneeboard && !checkride)
  const [step, setStep] = useState(0)
  const [results, setResults] = useState<Record<number, number>>({})
  const [calls, setCalls] = useState<Record<number, CallResult>>({})
  const [tunes, setTunes] = useState<Record<number, number>>({})
  const [tuneResults, setTuneResults] = useState<Record<number, TuneResult>>({})
  const [decodes, setDecodes] = useState<Record<number, NineLineResult>>({})
  /** Was du in Baukasten, Auswahl und Formular eingegeben hast – fürs Debriefing. */
  const [answers, setAnswers] = useState<Record<number, string[]>>({})
  const [verdict, setVerdict] = useState<CheckrideResult | null>(null)
  const [radio, setRadio] = useState<Radio | null>(null)
  const [showKneeboard, setShowKneeboard] = useState(false)
  const [finished, setFinished] = useState(false)
  const [sel, setSel] = useState<[string, number] | null>(null)
  /** Checkride: Schritte, in denen du „say again“ gesagt hast (Funk-Log wieder offen, kleiner Abzug). */
  const [sayAgain, setSayAgain] = useState<Record<number, true>>({})
  // Nach jedem Schritt beginnt Tab wieder oben im Szenario (Enter/→ = Weiter, siehe ui/step-keys.ts)
  const stepTop = useRef<HTMLDivElement>(null)
  useEffect(() => focusStepStart(stepTop.current), [step, briefed])
  const st = scenario.steps[step]
  // Position in der Skizze: die des Schritts, sonst die zuletzt genannte
  const sketchPos = st?.pos ?? [...scenario.steps.slice(0, step)].reverse().find((s) => s.pos)?.pos
  // Skizze: die zuletzt (bis zu diesem Schritt) genannte, sonst die des Szenarios – z. B. die Platzrunde am Zielplatz
  const sketch =
    [...scenario.steps.slice(0, step + 1)].reverse().find((s) => s.sketch)?.sketch ??
    scenario.sketch
  const hintContext = useMemo(() => hintContextForScenario(scenario), [scenario])
  const typedDigits = typedDigitsFor({ scenarioId: scenario.id })
  const tuned = !st?.tune || tunes[step] !== undefined
  const interactive = !!st && asksAnswer(st)
  const answered = tuned && (!interactive || results[step] !== undefined)

  // Im Log steht, was du wirklich gesagt hast – die Musterlösung gekennzeichnet daneben (im Checkride gar nicht)
  const log = useMemo(
    () => scenarioLog(scenario, { step, tuned, answered, blind, calls, results }),
    [scenario, step, answered, tuned, blind, calls, results],
  )
  // Checkride: Beim Mitschreiben und beim Readback ist das Log zugeklappt – bis zur Antwort oder bis „say again“
  const copy = blind ? copyStep(scenario, step) : null
  const logClosed = !!copy && !answered && !sayAgain[step]
  const { shown: shownLog, hidden: hiddenLog } = visibleLog(log, step, logClosed)
  const copySteps = useMemo(
    () => (checkride ? scenario.steps.filter((_, i) => copyStep(scenario, i)).length : 0),
    [scenario, checkride],
  )
  // Ton: das Log als ein Funkspruch (gleiche Stimmen im ganzen Szenario); was gleich kommt, wird vorab gerechnet
  const logTransmissions = useMemo(() => log.map((e) => e.t), [log])
  // Schwierigkeit „Mittel“/„Schwer“: Text einer Gegenstelle frei, sobald du nach ihr geantwortet hast (`unlock`)
  const unlocked = useMemo(
    () =>
      new Set(
        log.flatMap((e, k) =>
          e.unlock !== undefined && (e.unlock < step || (e.unlock === step && answered)) ? [k] : [],
        ),
      ),
    [log, step, answered],
  )
  const upcoming = useMemo(
    () => [
      ...(tuned ? [] : (st?.hear ?? [])),
      ...(answered ? [] : (st?.reply ?? [])),
      ...(scenario.steps[step + 1]?.hear ?? []),
    ],
    [scenario, step, st, tuned, answered],
  )
  const castId = `szenario:${scenario.id}:${seed}`

  // Funk-Log immer zum neuesten Eintrag scrollen
  const logRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: scrollBehavior() })
  }, [shownLog.length])

  const stages = scenario.steps.reduce<string[]>(
    (acc, s) => (acc[acc.length - 1] === s.stage ? acc : [...acc, s.stage]),
    [],
  )
  const currentStage = stages.lastIndexOf(st?.stage ?? '')
  // Anzeige: feste Angabe des Schritts (z. B. Intercom) oder das, was du eingestellt hast
  const display =
    st?.freq ??
    (radio
      ? `${radio.name} · ${radio.freq}`
      : scenario.kneeboard
        ? t('scenario.player.notTuned')
        : '—')
  const selected = sel ? (log.find((e) => e.key === sel[0])?.t.segments[sel[1]] ?? null) : null
  const record = (score: number) => setResults((r) => ({ ...r, [step]: score }))
  const recordValues = (values: string[]) => setAnswers((m) => ({ ...m, [step]: values }))
  const recordCall = (c: CallResult) => {
    setCalls((m) => ({ ...m, [step]: c }))
    record(c.score)
  }
  const score = scenarioScore(scenario, results, tunes)

  if (!briefed && (scenario.kneeboard || checkride)) {
    return (
      <div className="space-y-4 rounded-xl border border-line bg-panel p-5">
        <div>
          <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
            {checkride
              ? t('scenario.briefing.checkrideKicker', checkride.label, seed)
              : t('scenario.briefing.kicker', seed)}
          </div>
          <h2 className="mt-1 text-xl font-semibold text-white">{scenario.title}</h2>
          <p className="mt-1 text-muted">{scenario.summary}</p>
        </div>
        {checkride && (
          <div className="rounded-lg border border-amber-hud/40 bg-amber-hud/5 px-4 py-3 text-[0.95rem]">
            <div className="mb-1 font-semibold text-amber-hud">
              {t('scenario.briefing.checkrideHeading')}
            </div>
            <ul className="list-disc space-y-0.5 pl-5">
              <li>{t('scenario.briefing.ruleNoHelp')}</li>
              <li>{t('scenario.briefing.ruleDebrief')}</li>
              {checkrideRules(
                criticalOverview(scenario),
                checkride.rule,
                (r) => roleInfo(r).label,
              ).map((line) => (
                <li key={line}>{line}</li>
              ))}
              {copySteps > 0 && (
                <li>{t('scenario.briefing.ruleSayAgain', Math.round(SAY_AGAIN_PENALTY * 100))}</li>
              )}
              {scenario.kneeboard && <li>{t('scenario.briefing.ruleKneeboard')}</li>}
            </ul>
          </div>
        )}
        {scenario.kneeboard && (
          <>
            <p className="text-[0.95rem]">{t('scenario.briefing.kneeboardIntro')}</p>
            <div className="max-w-md">
              <Kneeboard kb={scenario.kneeboard} />
            </div>
            {!checkride && (
              <WhereHint
                where={scenario.kneeboard.where}
                title={t('scenario.briefing.whereTitle')}
              />
            )}
          </>
        )}
        <PrefetchAudio transmissions={scenario.steps[0]?.hear ?? []} cast={castId} />
        <div className="flex items-center gap-2">
          <button
            data-step-next
            onClick={() => setBriefed(true)}
            className="rounded-lg bg-phosphor px-5 py-2 font-semibold text-ink"
          >
            {t(checkride ? 'scenario.briefing.startCheckride' : 'scenario.briefing.start')}
          </button>
          <KeyHint />
        </div>
        <RefTag parts={[...refParts, scenario.id, 'Briefing']} seed={seed} />
      </div>
    )
  }

  if (finished && checkride && verdict) {
    return (
      <CheckrideDebrief
        scenario={scenario}
        seed={seed}
        refParts={refParts}
        mode={checkride}
        verdict={verdict}
        calls={calls}
        answers={answers}
        tuneResults={tuneResults}
        decodes={decodes}
        results={results}
        sayAgain={sayAgain}
        onRestart={onRestart}
      />
    )
  }

  if (finished) {
    return (
      <ScenarioDebrief
        scenario={scenario}
        seed={seed}
        refParts={refParts}
        score={score}
        results={results}
        calls={calls}
        answers={answers}
        tuneResults={tuneResults}
        decodes={decodes}
        inLesson={!!onComplete}
        onRestart={onRestart}
      />
    )
  }

  const buildDrill: BuildDrill | null =
    st.you?.mode === 'build'
      ? {
          kind: 'build',
          id: `${scenario.id}-${step}`,
          prompt: t('scenario.player.buildPrompt'),
          exchange: {
            id: scenario.id,
            title: display,
            layer: 'core',
            transmissions: [st.you.transmission],
          },
          transmission: 0,
          tiles: st.you.tiles,
          solution: st.you.transmission.segments.map((s) => s.text),
          explain: st.explain,
        }
      : null
  const formDrill: FormDrill | null = st.form
    ? {
        kind: 'form',
        id: `${scenario.id}-${step}`,
        prompt: st.form.prompt,
        chart: st.form.chart,
        fields: st.form.fields,
        explain: blind ? undefined : st.explain,
      }
    : null
  const choiceDrill: ChoiceDrill | null =
    st.you?.mode === 'choice'
      ? {
          kind: 'choice',
          id: `${scenario.id}-${step}`,
          prompt: t('scenario.player.choicePrompt'),
          options: st.you.options,
          correct: [st.you.correct],
          multi: false,
          mono: true,
          explain: st.explain,
        }
      : null

  return (
    // data-step-busy: Solange das Szenario läuft, blättert ← nicht aus der Lektion zurück
    <div ref={stepTop} tabIndex={-1} data-step-busy className="space-y-4 outline-none">
      {/* Stufenleiste und Kneeboard-Knopf */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ol className="flex flex-wrap gap-1.5" aria-label={t('scenario.player.stagesLabel')}>
          {stages.map((name, i) => (
            <li
              key={name + i}
              aria-current={i === currentStage ? 'step' : undefined}
              className={`rounded-md border px-2 py-0.5 font-mono text-xs tracking-wide uppercase ${i < currentStage ? 'border-phosphor-dim text-phosphor/70' : i === currentStage ? 'border-phosphor bg-phosphor/10 text-phosphor' : 'border-line text-muted'}`}
            >
              {i + 1}. {name}
              {i < currentStage && (
                <span className="sr-only">{` ${t('scenario.player.stageDone')}`}</span>
              )}
            </li>
          ))}
        </ol>
        {scenario.kneeboard && (
          <button
            onClick={() => setShowKneeboard(!showKneeboard)}
            aria-pressed={showKneeboard}
            className={`rounded-md border px-2.5 py-1 text-sm ${showKneeboard ? 'border-amber-hud text-amber-hud' : 'border-line text-muted hover:text-text'}`}
          >
            {t('scenario.player.kneeboardToggle')}
          </button>
        )}
      </div>
      {showKneeboard && scenario.kneeboard && (
        <div className="max-w-md">
          <Kneeboard kb={scenario.kneeboard} />
        </div>
      )}

      {/* Rahmen: Rufzeichen, Ort und Funk – wie in den Funkspruch-Übungen immer an derselben Stelle */}
      <FrameBar
        self={
          scenario.selfLabel ??
          `${scenario.self.name} ${scenario.self.flight}-${scenario.self.position}`
        }
        place={st.place}
        freq={display}
        idle={!radio && !st.freq}
      />

      {/* Das Platzrunden-Schema hat mehr Beschriftung als die Platzskizze – etwas breiter, damit sie lesbar bleibt */}
      <div
        className={`grid gap-4 ${sketch?.kind === 'pattern' ? 'md:grid-cols-[minmax(0,1fr)_300px]' : 'md:grid-cols-[minmax(0,1fr)_260px]'}`}
      >
        <div className="min-w-0 space-y-3">
          <SituationTask
            situation={blind ? withoutLogHint(st.situation) : st.situation}
            task={st.task}
          />

          {/* Funk-Log */}
          <div className="scanlines overflow-hidden rounded-xl border border-line bg-panel">
            <ExchangeAudio
              transmissions={logTransmissions}
              cast={castId}
              listen
              answered={unlocked}
              autoplay
              upcoming={upcoming}
            >
              <div className="flex items-center justify-between gap-3 border-b border-line bg-panel-2 px-4 py-2">
                <span className="text-sm font-semibold">{t('scenario.player.logTitle')}</span>
                <PlayAllButton />
              </div>
              {/* Neue Übertragungen werden angesagt (role=log), auch wenn der Ton aus ist */}
              <div
                ref={logRef}
                role="log"
                aria-live="polite"
                aria-label={t('scenario.player.logTitle')}
                className="max-h-[360px] space-y-2.5 overflow-y-auto px-4 py-3"
              >
                {logClosed && (
                  <div className="rounded-lg border border-dashed border-amber-hud/50 bg-amber-hud/5 px-3 py-2 text-sm">
                    <p>
                      <span className="font-semibold text-amber-hud">
                        {t('scenario.player.logClosed')}
                      </span>{' '}
                      {t(
                        copy === 'decode'
                          ? 'scenario.player.logClosedDecode'
                          : 'scenario.player.logClosedReadback',
                      )}
                      {hiddenLog > 0 && (
                        <span className="text-muted">{` ${t('scenario.player.earlierCalls', hiddenLog)}`}</span>
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSayAgain((m) => ({ ...m, [step]: true }))}
                      className="mt-1.5 rounded-md border border-amber-hud/60 px-2.5 py-1 text-amber-hud hover:bg-amber-hud/10"
                    >
                      {rich(t('scenario.player.sayAgain', Math.round(SAY_AGAIN_PENALTY * 100)), {
                        phrase: (s) => <span lang="en">{s}</span>,
                      })}
                    </button>
                  </div>
                )}
                {log.length === 0 && (
                  <p className="text-sm text-muted">{t('scenario.player.logEmpty')}</p>
                )}
                {shownLog.map((e) => (
                  <div key={e.key}>
                    {blind || e.neutral ? (
                      <TransmissionLine t={e.t} neutral label={e.label} model={e.model} />
                    ) : (
                      <TransmissionLine
                        t={e.t}
                        label={e.label}
                        model={e.model}
                        selectedIndex={sel?.[0] === e.key ? sel[1] : null}
                        onSelect={(i) => setSel([e.key, i])}
                      />
                    )}
                    {/* Die Lage geht nach Drehbuch weiter – auch nach einer Korrektur */}
                    {e.corrected && (
                      <p className="mt-1 text-xs text-muted italic sm:pl-47">
                        {t('scenario.player.corrected')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <div className="px-4 pb-2 empty:hidden">
                <RadioLegend transmissions={shownLog.map((e) => e.t)} />
              </div>
            </ExchangeAudio>
            {selected && (
              <div className="border-t border-line bg-black/20 px-4 py-2.5">
                <SegmentDetail seg={selected} />
              </div>
            )}
          </div>

          {/* Eigener Zug */}
          <div
            className="space-y-4 rounded-xl border border-line bg-panel p-4"
            key={`${seed}-${step}`}
          >
            {st.tune && (
              <TunePanel
                step={st}
                scenario={scenario}
                blind={blind}
                onDone={(r) => {
                  useApp.getState().track({ kind: 'tune', correct: r.correct })
                  setTunes((t) => ({ ...t, [step]: r.correct ? 1 : 0 }))
                  setTuneResults((t) => ({ ...t, [step]: r }))
                  setRadio({ name: st.tune!.name, freq: st.tune!.freq })
                }}
              />
            )}
            {tuned && blind && (
              <>
                {st.you && (
                  <div>
                    <div className="mb-2 font-mono text-xs tracking-[0.2em] text-amber-hud uppercase">
                      {t('scenario.player.yourTurn')}
                    </div>
                    <CallInput
                      blind
                      expected={st.you.transmission}
                      expectSilence={false}
                      hintContext={hintContext}
                      typedDigits={typedDigits}
                      onDone={recordCall}
                    />
                  </div>
                )}
                {st.silence && (
                  <div>
                    <div className="mb-2 font-mono text-xs tracking-[0.2em] text-amber-hud uppercase">
                      {t('scenario.player.whatNow')}
                    </div>
                    <CallInput
                      blind
                      expectSilence
                      hintContext={hintContext}
                      typedDigits={typedDigits}
                      onDone={recordCall}
                    />
                  </div>
                )}
                {st.decode && (
                  <NineLineForm
                    fields={st.decode.fields}
                    ready
                    blind
                    onChecked={(r) => {
                      setDecodes((m) => ({ ...m, [step]: r }))
                      record(r.score)
                    }}
                  />
                )}
                {formDrill && (
                  <DrillView
                    key={step}
                    drill={formDrill}
                    blind
                    onAnswered={(c) => record(c ? 1 : 0)}
                    onValues={recordValues}
                  />
                )}
                {!interactive && !st.tune && (
                  <p className="text-sm text-muted">{t('scenario.player.listen')}</p>
                )}
              </>
            )}
            {tuned && !blind && (
              <>
                {st.you?.mode === 'type' && (
                  <div>
                    <div className="mb-2 font-mono text-xs tracking-[0.2em] text-amber-hud uppercase">
                      {t('scenario.player.yourTurn')}
                    </div>
                    <CallInput
                      expected={st.you.transmission}
                      expectSilence={false}
                      hint={st.you.hint}
                      explain={st.explain}
                      hintContext={hintContext}
                      typedDigits={typedDigits}
                      onDone={recordCall}
                    />
                  </div>
                )}
                {st.silence && (
                  <div>
                    <div className="mb-2 font-mono text-xs tracking-[0.2em] text-amber-hud uppercase">
                      {t('scenario.player.whatNow')}
                    </div>
                    <CallInput
                      expectSilence
                      explain={st.explain}
                      hintContext={hintContext}
                      typedDigits={typedDigits}
                      onDone={recordCall}
                    />
                  </div>
                )}
                {st.decode && (
                  <div>
                    <NineLineForm
                      fields={st.decode.fields}
                      ready
                      onChecked={(r) => {
                        setDecodes((m) => ({ ...m, [step]: r }))
                        record(r.score)
                      }}
                    />
                    {decodes[step] && st.explain && (
                      <div className="mt-2 text-[0.95rem]">
                        <InlineMarkdown text={st.explain} />
                      </div>
                    )}
                  </div>
                )}
                {buildDrill && (
                  <DrillView
                    drill={buildDrill}
                    onAnswered={(c) => record(c ? 1 : 0)}
                    onValues={recordValues}
                  />
                )}
                {choiceDrill && (
                  <DrillView
                    drill={choiceDrill}
                    onAnswered={(c) => record(c ? 1 : 0)}
                    onValues={recordValues}
                  />
                )}
                {formDrill && (
                  <DrillView
                    key={step}
                    drill={formDrill}
                    onAnswered={(c) => record(c ? 1 : 0)}
                    onValues={recordValues}
                  />
                )}
                {!interactive && (
                  <div>
                    {!st.tune && (
                      <p className="text-sm text-muted">{t('scenario.player.listenOnly')}</p>
                    )}
                    {st.explain && (
                      <div className="mt-2 text-[0.95rem]">
                        <InlineMarkdown text={st.explain} />
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
            <div className="flex items-center justify-end gap-2">
              {answered && <KeyHint />}
              <StepNextButton
                ready={answered}
                onClick={() => {
                  setSel(null)
                  if (step === scenario.steps.length - 1) {
                    // Je Schritt: Frequenz und Funkspruch – `call` ist das ganze Ergebnis, samt Getipptem bzw. Erkanntem
                    const outcomes: Record<number, StepOutcome> = {}
                    scenario.steps.forEach(
                      (_, i) =>
                        (outcomes[i] = {
                          tune: tuneResults[i]?.correct,
                          call: calls[i],
                          ...(sayAgain[i] ? { sayAgain: true } : {}),
                        }),
                    )
                    let final = score
                    if (checkride) {
                      const v = evaluateCheckride(scenario, score, outcomes, checkride.rule)
                      final = v.score
                      setVerdict(v)
                      onCheckride?.(v)
                    }
                    setFinished(true)
                    useApp.getState().track({ kind: 'scenario', score: final })
                    // In Lektionen: Ergebnis sofort melden – weiter geht es mit dem Knopf der Lektion
                    onComplete?.(score, { results, outcomes })
                  } else setStep(step + 1)
                }}
                className="rounded-lg bg-phosphor px-5 py-2 font-semibold text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-30"
              >
                {step === scenario.steps.length - 1
                  ? t('scenario.player.finish')
                  : `${t('common.next')} →`}
              </StepNextButton>
            </div>
          </div>
        </div>

        {sketch && (
          <aside className="space-y-2">
            {sketch.kind === 'pattern' ? (
              <PatternSketch
                key={sketch.airfield.id}
                airfield={sketch.airfield}
                runway={sketch.runway}
                wind={sketch.wind}
                variant={sketch.variant}
                side={sketch.side}
                atc={sketch.atc}
                pos={isPatternPos(sketchPos) ? sketchPos : undefined}
              />
            ) : (
              <AirfieldSketch key={sketch.airfield.id} sketch={sketch} pos={sketchPos} />
            )}
            {(sketch.runway || sketch.wind) && (
              <div className="rounded-lg border border-line bg-panel px-3 py-2 font-mono text-xs text-muted">
                <div className="text-text">{sketch.airfield.name}</div>
                {sketch.runway && (
                  <div>
                    {t('scenario.player.sketchRunway')}{' '}
                    <span className="text-phosphor">{sketch.runway}</span>
                  </div>
                )}
                {sketch.wind && <div>{t('scenario.player.sketchWind', sketch.wind.text)}</div>}
              </div>
            )}
          </aside>
        )}
      </div>
      <RefTag
        parts={[...refParts, scenario.id, `${step + 1}/${scenario.steps.length}`]}
        seed={seed}
        className=""
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Debriefing (Übungsszenario)
// ---------------------------------------------------------------------------

/** Vorbereitungsschritt im Debriefing: was du eingetragen hast, und wo es falsch war, der richtige Wert. */
function FormResult({
  fields,
  values,
  ok,
  answered,
}: {
  fields: FormField[]
  values?: string[]
  ok: boolean
  answered: boolean
}) {
  const right = (i: number) => (values ? matchAny(values[i] ?? '', fields[i].accept) !== null : ok)
  return (
    <div>
      <p className={ok ? 'text-emerald-300' : 'text-red-300'}>
        {t(
          ok
            ? 'scenario.form.allCorrect'
            : answered
              ? 'scenario.form.notAllCorrect'
              : 'scenario.form.notFilled',
        )}
      </p>
      {(!ok || values) && (
        <ul className="mt-1 grid gap-x-4 font-mono text-xs sm:grid-cols-2">
          {fields.map((f, i) => (
            <li key={f.label}>
              <span className="text-muted">{f.label}:</span>{' '}
              {values ? (
                <>
                  {values[i]?.trim() ? `„${values[i]}“` : '—'}{' '}
                  {right(i) ? (
                    <span className="text-emerald-300">✓</span>
                  ) : (
                    <span className="text-red-300">
                      {t('scenario.form.fieldCorrect', f.accept[0])}
                    </span>
                  )}
                </>
              ) : (
                f.accept[0]
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const mark = (v: number) =>
  v >= 0.999 ? ['✓', 'text-emerald-300'] : v > 0 ? ['◐', 'text-amber-hud'] : ['✗', 'text-red-300']

/** Deine Antwort in einem Funk-Schritt als Text: getippt bzw. erkannt, gebaut oder gewählt; geschwiegen: null. */
function yourCall(
  st: ResolvedScenarioStep,
  call: CallResult | undefined,
  answer: string[] | undefined,
): string | null | undefined {
  if (call) return ownText(call)
  if (answer?.length) return st.you?.mode === 'choice' ? answer[0] : answer.join(', ')
  return undefined
}

/**
 * Debriefing nach einem Übungsszenario: je Schritt, was gefragt war – Funkgerät und Funkspruch –, und bei
 * Fehlern zum Aufklappen, was du gesagt hast und warum es anders gehört.
 */
function ScenarioDebrief({
  scenario,
  seed,
  refParts,
  score,
  results,
  calls,
  answers,
  tuneResults,
  decodes,
  inLesson,
  onRestart,
}: {
  scenario: ResolvedScenario
  seed: string
  refParts: string[]
  score: number
  results: Record<number, number>
  calls: Record<number, CallResult>
  answers: Record<number, string[]>
  tuneResults: Record<number, TuneResult>
  decodes: Record<number, NineLineResult>
  inLesson: boolean
  onRestart?: () => void
}) {
  const steps = scenario.steps
    .map((st, i) => ({ st, i }))
    .filter(({ st }) => st.tune || st.you || st.silence || st.decode || st.form)
  const perfect = steps.filter(
    ({ st, i }) =>
      (!st.tune || tuneResults[i]?.correct) &&
      (!(st.you || st.silence || st.decode || st.form) || (results[i] ?? 0) >= 0.999),
  ).length
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-panel p-5">
        <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
          {t('scenario.debrief.kicker', seed)}
        </div>
        <h2 className="mt-1 text-xl font-semibold text-white">{scenario.title}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-6">
          <ScoreRing score={score} />
          <div className="space-y-1">
            <div className="text-lg">
              {t('scenario.debrief.perfectSteps', perfect, steps.length)}
            </div>
            <p className="text-sm text-muted">
              {debriefClosing({ checkride: false, perfect: perfect === steps.length })}
            </p>
          </div>
        </div>
        <RefTag parts={[...refParts, scenario.id, 'Debriefing']} seed={seed} />
        {inLesson && (
          <p className="mt-4 text-sm text-muted">{t('scenario.debrief.countsForLesson')}</p>
        )}
        {onRestart && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={onRestart}
              className="rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim"
            >
              {t('scenario.debrief.again')}
            </button>
          </div>
        )}
      </div>

      <ol className="space-y-2">
        {steps.map(({ st, i }) => {
          const tr = tuneResults[i]
          const call = calls[i]
          const value = results[i] ?? 0
          const [icon, cls] = mark(value)
          const talk = !!(st.you || st.silence)
          const mine = yourCall(st, call, answers[i])
          return (
            <li key={i} className="rounded-xl border border-line bg-panel px-4 py-3 text-sm">
              <div className="mb-1 font-mono text-xs tracking-[0.2em] text-muted uppercase">
                {i + 1}. {st.stage}
              </div>
              {st.task && (
                <p className="mb-1 text-muted">
                  <InlineMarkdown text={st.task} />
                </p>
              )}
              {st.tune && (
                <p className={tr?.correct ? 'text-emerald-300' : 'text-red-300'}>
                  {tr?.correct ? '✓' : '✗'} {t('scenario.debrief.radio', st.tune.name, tr?.tuned)}
                  {!tr?.correct && (
                    <span className="text-text">
                      {' '}
                      {rich(
                        t(
                          'scenario.debrief.radioCorrect',
                          t('scenario.tune.target', st.tune.channel, st.tune.freq),
                        ),
                        { freq: mono },
                      )}
                    </span>
                  )}
                </p>
              )}
              {talk && (
                <div className="space-y-0.5">
                  <p>
                    <span className={cls}>{icon}</span>{' '}
                    {st.silence ? (
                      <span className="text-muted">{t('scenario.debrief.silenceWasRight')}</span>
                    ) : value >= 0.999 ? (
                      <>
                        <span className="text-muted">{t('scenario.debrief.called')} </span>
                        <span lang="en" className="font-mono">
                          „{mine ?? modelText(st.you!.transmission)}“
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-muted">{t('scenario.debrief.model')} </span>
                        <span lang="en" className="font-mono">
                          „{modelText(st.you!.transmission)}“
                        </span>
                      </>
                    )}
                  </p>
                  {/* Deine eigene Antwort, so wie getippt bzw. erkannt – neben der Musterlösung */}
                  {value < 0.999 && mine !== undefined && (
                    <p className="pl-5">
                      <span className="text-muted">{t('scenario.debrief.you')} </span>
                      {mine === null ? (
                        <span className="text-muted">{t('scenario.debrief.wasSilent')}</span>
                      ) : (
                        <span lang="en" className="font-mono">
                          „{mine}“
                        </span>
                      )}
                    </p>
                  )}
                </div>
              )}
              {st.decode && (
                <p>
                  <span className={cls}>{icon}</span>{' '}
                  <span className="text-muted">
                    {t('scenario.debrief.decodeLabel')}{' '}
                    {decodes[i]
                      ? t(
                          'scenario.debrief.decodeLines',
                          decodes[i].checks.filter((c) => c.ok).length,
                          st.decode.fields.length,
                        )
                      : t('scenario.debrief.notDecoded')}
                  </span>
                </p>
              )}
              {st.form && (
                <FormResult
                  fields={st.form.fields}
                  values={answers[i]}
                  ok={value >= 0.999}
                  answered={results[i] !== undefined}
                />
              )}
              {st.decode && decodes[i] && value < 0.999 && (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-muted select-none hover:text-text">
                    {t('scenario.debrief.whatHappened')}
                  </summary>
                  <div className="mt-1.5">
                    <NineLineResultList fields={st.decode.fields} result={decodes[i]} />
                  </div>
                </details>
              )}
              {talk && value < 0.999 && (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-muted select-none hover:text-text">
                    {t('scenario.debrief.whatHappened')}
                  </summary>
                  <div className="mt-1.5">
                    {call ? (
                      <CallFeedback
                        result={call}
                        expected={st.you?.transmission}
                        expectSilence={st.silence}
                        explain={st.explain}
                      />
                    ) : st.explain ? (
                      <div className="text-[0.95rem]">
                        <InlineMarkdown text={st.explain} />
                      </div>
                    ) : (
                      <p className="text-muted">{t('scenario.debrief.buildMismatch')}</p>
                    )}
                  </div>
                </details>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Checkride-Debriefing
// ---------------------------------------------------------------------------

function CheckrideDebrief({
  scenario,
  seed,
  refParts,
  mode,
  verdict,
  calls,
  answers,
  tuneResults,
  decodes,
  results,
  sayAgain,
  onRestart,
}: {
  scenario: ResolvedScenario
  seed: string
  refParts: string[]
  mode: CheckrideMode
  verdict: CheckrideResult
  calls: Record<number, CallResult>
  answers: Record<number, string[]>
  tuneResults: Record<number, TuneResult>
  decodes: Record<number, NineLineResult>
  results: Record<number, number>
  sayAgain: Record<number, true>
  onRestart?: () => void
}) {
  const pct = (x: number) => `${Math.round(x * 100)} %`
  const tooLow = verdict.score < verdict.passScore - 1e-9
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-panel p-5">
        <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
          {t('scenario.checkrideDebrief.kicker', mode.label, seed)}
        </div>
        <h2 className="mt-1 text-xl font-semibold text-white">{scenario.title}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-6">
          <ScoreRing score={verdict.score} />
          <div>
            <div
              className={`text-2xl font-semibold ${verdict.passed ? 'text-emerald-300' : 'text-red-300'}`}
            >
              {t(
                verdict.passed
                  ? 'scenario.checkrideDebrief.passed'
                  : 'scenario.checkrideDebrief.failed',
              )}
            </div>
            <p className="mt-1 text-sm text-muted">
              {t(
                'scenario.checkrideDebrief.result',
                pct(verdict.score),
                pct(verdict.passScore),
                !!mode.rule.noCritical,
              )}
            </p>
            {verdict.sayAgain.length > 0 && (
              <p className="text-sm text-amber-hud">
                {rich(
                  t(
                    'scenario.checkrideDebrief.sayAgain',
                    verdict.sayAgain.length,
                    Math.round(verdict.deduction * 100),
                    Math.round(SAY_AGAIN_PENALTY * 100),
                  ),
                  { phrase: (s) => <span lang="en">{s}</span> },
                )}
              </p>
            )}
            {!verdict.passed && tooLow && (
              <p className="text-sm text-red-300">{t('scenario.checkrideDebrief.belowLimit')}</p>
            )}
            <p className="mt-1 text-sm">
              {debriefClosing({
                checkride: true,
                passed: verdict.passed,
                critical: verdict.critical.length,
              })}
            </p>
          </div>
        </div>
        <RefTag parts={[...refParts, scenario.id, 'Debriefing']} seed={seed} />
        {verdict.critical.length > 0 && (
          <div className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-3">
            <div className="font-semibold text-red-300">
              {rich(t('scenario.checkrideDebrief.criticalHeading', !mode.rule.noCritical), {
                note: (s) => <span className="font-normal text-muted">{s}</span>,
              })}
            </div>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
              {verdict.critical.map((c, k) => (
                <li key={k}>
                  <span className="text-muted">
                    {t('scenario.checkrideDebrief.stepLabel', c.step + 1, c.stage)}
                  </span>{' '}
                  {c.reason}
                </li>
              ))}
            </ul>
          </div>
        )}
        {onRestart && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={onRestart}
              className="rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim"
            >
              {t('scenario.checkrideDebrief.retry')}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-semibold">{t('scenario.checkrideDebrief.stepsHeading')}</h3>
        {scenario.steps.map((st, i) => {
          const tr = tuneResults[i]
          const call = calls[i]
          if (!st.tune && !st.you && !st.silence && !st.decode && !st.form) return null
          return (
            <section key={i} className="rounded-xl border border-line bg-panel p-4">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
                  {i + 1}. {st.stage}
                </span>
                {st.critical && (
                  <span className="rounded border border-amber-hud/50 px-1.5 text-xs text-amber-hud">
                    {t('scenario.checkrideDebrief.criticalStep')}
                  </span>
                )}
                {sayAgain[i] && (
                  <span className="rounded border border-amber-hud/50 px-1.5 text-xs text-amber-hud">
                    <span lang="en">{'say again'}</span> (−{Math.round(SAY_AGAIN_PENALTY * 100)} %)
                  </span>
                )}
              </div>
              {st.task && (
                <p className="mb-1 text-sm text-muted">
                  <InlineMarkdown text={st.task} />
                </p>
              )}
              {st.tune && (
                <p className={`text-sm ${tr?.correct ? 'text-emerald-300' : 'text-red-300'}`}>
                  {tr?.correct ? '✓' : '✗'} {t('scenario.debrief.radio', st.tune.name, tr?.tuned)}
                  {!tr?.correct && (
                    <span className="text-text">
                      {' '}
                      {rich(
                        t(
                          'scenario.debrief.radioCorrect',
                          t('scenario.tune.target', st.tune.channel, st.tune.freq),
                        ),
                        { freq: mono },
                      )}
                    </span>
                  )}
                </p>
              )}
              {st.tune && !tr?.correct && <WhereHint where={st.tune.where} />}
              {st.form && (
                <FormResult
                  fields={st.form.fields}
                  values={answers[i]}
                  ok={(results[i] ?? 0) >= 0.999}
                  answered={results[i] !== undefined}
                />
              )}
              {st.decode &&
                (decodes[i] ? (
                  <NineLineResultList fields={st.decode.fields} result={decodes[i]} />
                ) : (
                  <p className="text-sm text-red-300">
                    {t('scenario.checkrideDebrief.notDecoded')}
                  </p>
                ))}
              {(st.you || st.silence) &&
                (call ? (
                  <CallFeedback
                    result={call}
                    expected={st.you?.transmission}
                    expectSilence={st.silence}
                    explain={st.explain}
                    critical
                  />
                ) : (
                  <p className="text-sm text-red-300">{t('scenario.checkrideDebrief.noAnswer')}</p>
                ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}
