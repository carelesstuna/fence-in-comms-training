import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { newSeed } from '../../core/random/rng'
import { t } from '../../core/i18n'
import { matchesProfile, resolveDrill, resolveScenario } from '../../core/drills/resolve'
import type { ResolvedDrill, ResolvedScenario } from '../../core/drills/types'
import { ScenarioPlayer } from '../../components/ScenarioPlayer'
import { compactSteps, type PlayStep } from '../../core/content/compact'
import type { LessonStep } from '../../core/content/index'
import { seriesDone, seriesFirst } from '../../core/drills/series'
import { drillSolution } from '../../core/drills/solution'
import {
  applyLessonResult,
  lessonAfter,
  lessonState,
  rankNoticeChanged,
} from '../../core/progress/progress'
import { recapFor, warmupFor, withPracticePages } from '../../core/progress/practice'
import { applyReviews } from '../../core/progress/review'
import {
  applyMistakes,
  applyScenarioMistakes,
  explanationStep,
  skipsLessonSteps,
  targetStep,
  type ExplainTarget,
  type ScenarioFault,
} from '../../core/progress/mistakes'
import { useApp } from '../../state/store'
import { content, makeRun, RunContext, runProfile } from '../../ui/run'
import { rich } from '../../ui/rich'
import { Markdown, InlineMarkdown } from '../../components/Markdown'
import { HangarCardView } from '../../components/HangarCard'
import { SourceList } from '../../components/SourceList'
import { RankBar } from '../../components/Layout'
import { RefTag } from '../../components/RefTag'
import { TaskLine } from '../../components/RadioFrame'
import { LessonGoalsDebrief, LessonGoalsIntro } from '../../components/LessonGoals'
import { evaluateGoals, goalsIntroStep } from '../../core/lessons/goals'
import { ScoreRing, StepFooter, StepHeader } from '../../components/Stepper'
import { InputDrillView, PracticePage, SeriesView } from './Rounds'
import { fitsProfile, inputKey, readSavedRun, runProfileFields, type SavedRun } from './savedRun'
import {
  checkrideFaults,
  checkrideRuleFor,
  drillCount,
  inputText,
  lessonCheckridePassed,
  lessonMistakeUpdate,
  pointsNote,
  readScenarioDetail,
  scenarioCountText,
  seriesResult,
  summarizeScenario,
  type ScenarioSummary,
} from './debrief'
import { explainUrl, exitPath, MISTAKES_PATH, practiceMistakesUrl } from '../mistakes/links'

/** Kleiner Knopf im Debriefing (Erklärung ansehen, Üben). */
const ACTION =
  'rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim'

/** Anteil 0–1 als ganze Prozentzahl. */
const pct = (x: number) => Math.round(x * 100)

/** Fehlerhafte Schritte eines Szenarios: Abschnitt, Grund, eigene Eingabe und Musterlösung. */
function FaultList({ faults }: { faults: readonly ScenarioFault[] }) {
  return (
    <ol className="mt-2 space-y-2">
      {faults.map((f, k) => (
        <li key={k} className="border-l-2 border-line pl-3 text-sm">
          <div>
            <span className="text-muted">
              {t(
                'learn.answer.faultStage',
                f.step !== undefined ? f.step + 1 : null,
                f.stage,
                !!f.reason,
              )}
            </span>
            {f.reason}
          </div>
          {f.answer !== undefined ? (
            <YourAnswer answer={f.answer} solution={f.solution} />
          ) : (
            f.solution && (
              <div className="mt-0.5">
                <span className="text-muted">{t('learn.answer.shouldBe')}</span>
                <span lang="en" className="font-mono">
                  {t('learn.answer.quoted', f.solution)}
                </span>
              </div>
            )
          )}
        </li>
      ))}
    </ol>
  )
}

/** Eigene Eingabe und Musterlösung desselben Durchgangs („“ = geschwiegen). */
function YourAnswer({ answer, solution }: { answer: string; solution?: string }) {
  return (
    <div className="mt-1 space-y-0.5 text-sm">
      <div>
        <span className="text-muted">{t('learn.answer.yourInput')}</span>
        {answer ? (
          <span lang="en" className="font-mono">
            {t('learn.answer.quoted', answer)}
          </span>
        ) : (
          <span className="text-muted">{t('learn.answer.silent')}</span>
        )}
      </div>
      {solution && (
        <div>
          <span className="text-muted">{t('learn.answer.shouldBe')}</span>
          <span lang="en" className="font-mono">
            {t('learn.answer.quoted', solution)}
          </span>
        </div>
      )}
    </div>
  )
}

/**
 * Eingeklappte Leseseiten im Kompaktmodus (aufgeklappt beim Einstieg bei der Erklärung zu einem Fehler). `summary`
 * beschriftet sie samt Seitenzahl.
 */
function Folded({
  pages,
  summary,
  open,
}: {
  pages?: string[]
  summary: (pages: number) => string
  open?: boolean
}) {
  if (!pages?.length) return null
  return (
    <details
      open={open || undefined}
      className="my-3 rounded-lg border border-line bg-panel px-4 py-2"
    >
      <summary className="cursor-pointer text-sm text-muted select-none hover:text-text">
        {summary(pages.length)}
      </summary>
      <div className="mt-3 space-y-6 border-t border-line/60 pt-3">
        {pages.map((md, i) => (
          <Markdown key={i} text={md} />
        ))}
      </div>
    </details>
  )
}

/**
 * Neu aufbauen, wenn sich die ID in der URL ändert (sonst bliebe der alte Zustand stehen) – ebenso beim Sprung zur
 * Erklärung einer Übung oder eines Szenarios („Erklärung ansehen“: `?uebung=<Übungs-ID>` bzw. `?szenario=<ID>`) und mit
 * neuem `?lauf=…` (dieselbe Adresse noch einmal frisch, z. B. aus dem Debriefing). Neu aufgebaut wird nur über die
 * Adresse: Der Router aktualisiert sie in einer Transition – ein eigener Zähler käme davor und baute mit der alten auf.
 * `?von=…` nennt die Herkunft für „Abbrechen“ (`exitPath`).
 */
export function LessonPlayer() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const drill = params.get('uebung')
  const scenario = params.get('szenario')
  const target = useMemo<ExplainTarget | null>(
    () =>
      drill ? { kind: 'drill', id: drill } : scenario ? { kind: 'scenario', id: scenario } : null,
    [drill, scenario],
  )
  return (
    <LessonRun
      key={`${id}|${drill ?? ''}|${scenario ?? ''}|${params.get('lauf') ?? ''}`}
      id={id}
      target={target}
      from={params.get('von')}
    />
  )
}

function LessonRun({
  id,
  target,
  from,
}: {
  id: string
  target: ExplainTarget | null
  from: string | null
}) {
  const lesson = content.lessons.get(id)
  const navigate = useNavigate()
  const location = useLocation()
  const progress = useApp((s) => s.progress)
  const setProgress = useApp((s) => s.setProgress)
  const markHangarSeen = useApp((s) => s.markHangarSeen)

  // Beim Zurückkommen (Zurück-Taste) stellt der History-Eintrag den Stand wieder her – nur mit demselben Kompaktmodus
  // und denselben Sims und Flugzeugen wie zum Start; sonst passt die Schrittliste nicht mehr, und die Lektion beginnt neu.
  // Das Profil wird nur hier und beim Würfeln gelesen, nicht abonniert: Eine Änderung mittendrin würfelt nicht neu.
  const [saved] = useState(() => {
    const s = readSavedRun(location.state)
    return s && fitsProfile(s, runProfile(useApp.getState().profile)) ? s : null
  })
  const [seed, setSeed] = useState(() => saved?.seed ?? newSeed())
  /** Ergebnis pro Schritt: 0–1 (Übung richtig = 1, Szenario = Anteil). */
  const [results, setResults] = useState<Record<number, number>>(() => saved?.results ?? {})
  /** Antworten je Durchgang auf Seiten mit mehreren Übungen: Serie, Aufwärmen, Kurz-Check. */
  const [rounds, setRounds] = useState<Record<number, boolean[]>>(() => saved?.rounds ?? {})
  /** Eigene Eingaben je Schritt bzw. Durchgang (`inputKey`), wenn die Übung sie meldet. */
  const [inputs, setInputs] = useState<Record<string, string>>(() => saved?.inputs ?? {})
  /** Gespielte Szenarien je Schritt: Schritte ohne Fehler, fehlerhafte Schritte, Urteil nach der Checkride-Regel. */
  const [scenarioRuns, setScenarioRuns] = useState<Record<number, ScenarioSummary>>(
    () => saved?.scenarios ?? {},
  )
  // Schon abgeschlossen (zurück ins Debriefing): das gespeicherte Ergebnis zeigen, ohne neu zu werten
  const [outcome, setOutcome] = useState<NonNullable<SavedRun['outcome']> | null>(
    () => saved?.outcome ?? null,
  )

  // Profil bewusst nur beim Start eines Durchlaufs lesen
  const run = useMemo(() => makeRun(useApp.getState().profile, seed), [seed])
  const compact = !!run.profile.compact
  // Übungen, die nicht zu Sims/Flugzeugen im Profil passen, werden übersprungen
  // Szenario-Seiten mit Auswahl (::scenario{pick=…}): je Durchlauf eines gewürfelt, bevorzugt eines, das zum Profil passt
  const lessonSteps = useMemo<LessonStep[]>(
    () =>
      lesson?.steps
        .map((s, i): LessonStep => {
          if (s.kind !== 'scenario' || !s.pick?.length) return s
          const fits = s.pick.filter((id) =>
            matchesProfile(content.scenarios.get(id) ?? {}, run.profile),
          )
          return {
            kind: 'scenario',
            scenarioId: run.envFor(`pick${i}`).rng.pick(fits.length ? fits : s.pick),
          }
        })
        .filter((s) => {
          if (s.kind === 'drill')
            return matchesProfile(content.drills.get(s.drillId) ?? {}, run.profile)
          if (s.kind === 'scenario')
            return matchesProfile(content.scenarios.get(s.scenarioId) ?? {}, run.profile)
          return true
        }) ?? [],
    [lesson, run],
  )
  // Aufwärmen: Auswahl zum Start des Durchlaufs (gespielte Lektionen von da an); beim Fortsetzen die gespeicherte
  const warmup = useMemo(() => {
    if (!lesson) return []
    if (saved?.seed === seed && saved.warmup) return saved.warmup
    return warmupFor(
      content,
      lesson,
      run.profile,
      useApp.getState().progress,
      run.envFor('warmup').rng,
    )
  }, [lesson, run, saved, seed])
  const recap = useMemo(
    () =>
      lesson ? recapFor(content, lesson, lessonSteps, run.profile, run.envFor('recap').rng) : null,
    [lesson, lessonSteps, run],
  )
  // Eingeschobene Seiten (Aufwärmen, Kurz-Check) stehen fest, bevor gespielt wird – so passt die gespeicherte Seite
  const steps = useMemo<PlayStep[]>(() => {
    const all = withPracticePages(lessonSteps, warmup, recap)
    return compact ? compactSteps(all) : all
  }, [lessonSteps, warmup, recap, compact])
  const drills = useMemo<(ResolvedDrill | null)[]>(
    () =>
      steps.map((s, i) => {
        if (s.kind !== 'drill') return null
        const d = content.drills.get(s.drillId)
        return d ? resolveDrill(d, run.envFor(i)) : null
      }),
    [steps, run],
  )
  const scenarios = useMemo<(ResolvedScenario | null)[]>(
    () =>
      steps.map((s, i) => {
        if (s.kind !== 'scenario') return null
        const sc = content.scenarios.get(s.scenarioId)
        return sc ? resolveScenario(sc, run.envFor(i)) : null
      }),
    [steps, run],
  )
  /**
   * Übungen der Durchgänge, je Schritt neu gewürfelt: alle Runden einer Serie (Runde 0 ist die Übung des Schritts) bzw.
   * die Übungen einer eingeschobenen Seite. Vorab gewürfelt, damit eine Übung beim Neuzeichnen nicht neu startet.
   */
  const roundDrills = useMemo<(ResolvedDrill | null)[][]>(
    () =>
      steps.map((s, i) => {
        const resolve = (drillId: string, round: number) => {
          const d = content.drills.get(drillId)
          return d ? resolveDrill(d, run.envFor(`${i}/${round}`)) : null
        }
        if (s.kind === 'practice') return s.drillIds.map((id, k) => resolve(id, k))
        if (s.kind === 'drill' && s.series)
          return Array.from({ length: s.series.max }, (_, r) =>
            r === 0 ? drills[i] : resolve(s.drillId, r),
          )
        return []
      }),
    [steps, drills, run],
  )
  const roundDrill = (i: number, round: number) => roundDrills[i]?.[round] ?? null

  // „Erklärung ansehen“: Einstieg bei der Erklärung vor der Übung – gesucht in den Schritten, wie sie jetzt gespielt
  // werden, damit der Sprung auch nach Änderungen an der Lektion passt
  const targetAt = useMemo(() => (target ? targetStep(steps, target) : null), [steps, target])
  const [start] = useState(() =>
    Math.min(
      saved ? (saved.start ?? 0) : target ? (explanationStep(steps, target) ?? 0) : 0,
      Math.max(0, steps.length - 1),
    ),
  )
  /** Eingestiegen bei der Erklärung zu einem Fehler (nicht auf der ersten Seite). */
  const jumped = start > 0
  /**
   * Dabei Seiten der Lektion übersprungen: Der Durchgang zählt nicht als Lektionsdurchgang (keine XP, nicht erledigt).
   * Fehlt nur die Aufwärmseite davor, zählt er voll.
   */
  const partial = skipsLessonSteps(steps, start)
  const [step, setStep] = useState(() =>
    Math.min(saved?.step ?? start, Math.max(0, steps.length - 1)),
  )
  const current = steps[step]
  // Stand im History-Eintrag mitführen (ersetzt den Eintrag, legt keinen neuen an) – samt Profil zum Start und nach dem
  // Abschluss samt Ergebnis: Wer das Debriefing über einen Link verlässt und zurückkommt, sieht es wieder, ohne neue Wertung
  useEffect(() => {
    const lessonRun: SavedRun = {
      seed,
      step,
      results,
      rounds,
      warmup,
      inputs,
      scenarios: scenarioRuns,
      ...(start ? { start } : {}),
      ...runProfileFields(run.profile),
      ...(outcome ? { outcome } : {}),
    }
    navigate(
      { pathname: location.pathname, search: location.search },
      { replace: true, state: { lessonRun } },
    )
    // location wird bewusst nicht beobachtet: Der Eintrag soll nur bei Änderungen des Stands neu geschrieben werden
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, step, results, rounds, warmup, inputs, scenarioRuns, start, outcome, run])
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])
  useEffect(() => {
    if (current?.kind === 'hangar') markHangarSeen(current.cardId)
  }, [current, markHangarSeen])

  if (!lesson) {
    return <p>{rich(t('learn.lesson.notFound'), { link: (text) => <Link to="/">{text}</Link> })}</p>
  }
  const module = content.modules.get(lesson.module)
  const total = steps.length
  const drillSteps = steps
    .map((s, i) => (s.kind === 'drill' || s.kind === 'scenario' ? i : -1))
    .filter((i) => i >= 0)
  // Gewertet werden die gespielten Übungen und Szenarien – nach einem Einstieg mitten in der Lektion erst die ab dort
  const counted = drillSteps.filter((i) => i >= start)
  /**
   * Ein gespieltes Szenario zusammengefasst. Fehlt die Zusammenfassung (Stand aus einer älteren Version), entscheidet
   * bei einem Checkride allein die Grenze.
   */
  const scenarioRun = (i: number): ScenarioSummary | undefined => {
    const sc = scenarios[i]
    if (scenarioRuns[i]) return scenarioRuns[i]
    return sc && results[i] !== undefined
      ? summarizeScenario(sc, results[i], undefined, checkrideRuleFor(content, lesson, steps, i))
      : undefined
  }
  const playedScenarios = counted.flatMap((i) => {
    const s = steps[i]
    const r = s.kind === 'scenario' ? scenarioRun(i) : undefined
    return s.kind === 'scenario' && r ? [{ i, scenarioId: s.scenarioId, run: r }] : []
  })

  const finish = () => {
    const now = new Date()
    const score = counted.length
      ? counted.reduce((sum, i) => sum + (results[i] ?? 0), 0) / counted.length
      : 1
    // Checkride-Szenario in der Lektion: bestanden nach der Checkride-Regel? Nicht bestanden sperrt nichts – die
    // Lektion steht dann wieder offen (ohne ✓)
    const ride = lessonCheckridePassed(playedScenarios.map((x) => x.run))
    // Ein Teil der Lektion („Erklärung ansehen“) ist kein Lektionsdurchgang: keine XP, die Lektion wird nicht erledigt
    const { progress: next, xpGained } = partial
      ? { progress, xpGained: 0 }
      : applyLessonResult(content, progress, lesson.id, score, now, ride)
    // Jede beantwortete Übung zählt als Wiederholung für den Funk-Drill des Tages – bei einer Serie nur der erste
    // Durchgang. Aufwärmen und Kurz-Check zählen hier mit, obwohl sie nicht in die Wertung der Lektion eingehen.
    const answers = steps.flatMap((s, i) => {
      if (s.kind === 'practice')
        return (rounds[i] ?? []).map((correct, k) => ({ drillId: s.drillIds[k], correct }))
      if (s.kind !== 'drill' || results[i] === undefined) return []
      const correct = s.series ? seriesFirst(rounds[i] ?? []) : results[i] >= 0.999
      return correct === undefined ? [] : [{ drillId: s.drillId, correct }]
    })
    // Zum Nacharbeiten: falsche Übungen des Debriefings auf die Liste, richtige und geschaffte Serien herunter
    const mistakes = lessonMistakeUpdate({
      lessonId: lesson.id,
      steps,
      counted,
      results,
      rounds,
      inputs,
      answeredRight: answers.filter((a) => a.correct).map((a) => a.drillId),
      solutionAt: (i, round) => {
        const d = round > 0 ? roundDrill(i, round) : drills[i]
        return d ? drillSolution(d)?.join(' / ') : undefined
      },
    })
    let after = applyMistakes(applyReviews(next, answers, now), mistakes, now)
    // Checkride-Szenarien: Ihre fehlerhaften Schritte ersetzen die Einträge des letzten Flugs
    for (const { scenarioId, run: r } of playedScenarios) {
      if (r.checkride)
        after = applyScenarioMistakes(
          after,
          { lesson: lesson.id, scenario: scenarioId, faults: checkrideFaults(r) },
          now,
        )
    }
    setProgress(after)
    // Der Rang-Hinweis erscheint im Debriefing nur, wenn er durch diesen Durchgang neu ist oder sich geändert hat
    setOutcome({ score, xp: xpGained, rankNews: rankNoticeChanged(content, progress, after) })
    window.scrollTo({ top: 0 })
  }

  /**
   * „Erklärung ansehen“ im Debriefing: dieselbe Lektion neu gewürfelt, Einstieg bei der Erklärung vor der Übung. Neu
   * aufgebaut wird über eine neue Adresse (siehe LessonPlayer); sie ersetzt den Eintrag, damit „Zurück“ nicht in die
   * beendete Lektion führt.
   */
  const explain = (what: ExplainTarget) =>
    navigate(explainUrl(lesson.id, what, newSeed(), 'debriefing'), { replace: true })

  const restart = () => {
    // Nach einem Sprung zur Erklärung beginnt „Nochmal“ die ganze Lektion – unter der Adresse ohne Sprungziel
    if (target || partial) {
      navigate(`/lesson/${lesson.id}?lauf=${newSeed()}`, { replace: true })
      return
    }
    setSeed(newSeed())
    setStep(0)
    setResults({})
    setRounds({})
    setInputs({})
    setScenarioRuns({})
    setOutcome(null)
  }

  if (outcome) {
    // Empfohlen: die nächste noch offene Lektion – nach dem letzten Modul-Schritt die des nächsten Moduls, ohne Vertiefung
    const after = lessonAfter(content, progress, lesson.id, run.profile.aircraft)
    const nextId = after && lessonState(content, progress, after) !== 'locked' ? after : null
    const nextLesson = nextId ? content.lessons.get(nextId) : undefined
    const rides = playedScenarios.filter((x) => x.run.checkride)
    const rideFailed = rides.some((x) => !x.run.checkride!.passed)
    const mistakes = counted
      .filter((i) => (results[i] ?? 0) < 0.999 || scenarioRun(i)?.checkride?.passed === false)
      .map((i) => {
        const s = steps[i]
        // Serie: die erste falsch beantwortete Runde
        const series = s?.kind === 'drill' && s.series ? (rounds[i] ?? []) : undefined
        const wrong = series ? series.findIndex((c) => !c) : -1
        const d = s?.kind === 'drill' && wrong > 0 ? roundDrill(i, wrong) : drills[i]
        const sc = s?.kind === 'scenario' ? scenarioRun(i) : undefined
        const answer =
          s?.kind === 'drill'
            ? inputs[series && wrong >= 0 ? inputKey(i, wrong) : inputKey(i)]
            : undefined
        return {
          i,
          series,
          wrong,
          sc,
          answer,
          solution: answer !== undefined && d ? drillSolution(d)?.join(' / ') : undefined,
          d: d ?? {
            prompt: t(
              sc?.checkride ? 'learn.lesson.checkrideLine' : 'learn.lesson.scenarioLine',
              scenarios[i]?.title ?? '',
              sc ? scenarioCountText(sc) : t('learn.lesson.percent', pct(results[i] ?? 0)),
            ),
            explain: t('learn.lesson.replayHint'),
          },
        }
      })
    // Falsche Übungen (ohne Szenarien) – zum Üben und auf der Liste „Zum Nacharbeiten“
    const mistakeDrills = [
      ...new Set(
        mistakes.flatMap(({ i }) => {
          const s = steps[i]
          return s?.kind === 'drill' ? [s.drillId] : []
        }),
      ),
    ]
    const rideFaults = rides.some((x) => checkrideFaults(x.run).length > 0)
    // Aufwärmen und Kurz-Check: nur zur Info, ohne Wertung
    const practice = steps.flatMap((s, i) =>
      s.kind === 'practice' && rounds[i]?.length
        ? [
            t(
              s.mode === 'warmup' ? 'learn.lesson.warmupResult' : 'learn.lesson.recapResult',
              rounds[i].filter(Boolean).length,
              rounds[i].length,
            ),
          ]
        : [],
    )
    // Übungen vollständig richtig, Szenarien nach Schritten – die Prozentzahl sind Punkte (mit Teilpunkten)
    const drillsDone = drillCount(steps, counted, results)
    const note = pointsNote(steps, counted, results)
    // Lernziele abhaken – nach den Ergebnissen der zugeordneten Schritte, ohne Zuordnung nach dem Ergebnis der Lektion
    const goals = evaluateGoals({
      lesson,
      steps,
      counted,
      results,
      failedRide: (i) => scenarioRun(i)?.checkride?.passed === false,
    })
    const mistakesLink = (text: string) => (
      <Link to={MISTAKES_PATH} className="text-phosphor underline-offset-2 hover:underline">
        {text}
      </Link>
    )
    return (
      <RunContext.Provider value={run}>
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-panel p-5">
            <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
              {t('learn.lesson.debriefEyebrow', seed)}
            </div>
            <h1 className="mt-1 text-2xl font-semibold text-white">{lesson.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-6">
              <ScoreRing score={outcome.score} label={t('learn.lesson.scoreLabel')} />
              <div className="space-y-1">
                {drillsDone.total > 0 && (
                  <div className="text-lg">
                    {t('learn.lesson.drillsRight', drillsDone.right, drillsDone.total)}
                  </div>
                )}
                {playedScenarios.map(({ i, run: r }) => (
                  <div key={i} className="text-lg">
                    {playedScenarios.length > 1 || drillsDone.total > 0
                      ? t(
                          r.checkride ? 'learn.lesson.checkrideLine' : 'learn.lesson.scenarioLine',
                          r.title,
                          scenarioCountText(r),
                        )
                      : scenarioCountText(r)}
                  </div>
                ))}
                {note && <div className="max-w-md text-sm text-muted">{note}</div>}
                {partial && (
                  <div className="max-w-md text-sm text-muted">
                    {t('learn.lesson.partialNote', start + 1)}
                  </div>
                )}
                {practice.length > 0 && (
                  <div className="text-sm text-muted">
                    {t('learn.lesson.practiceNote', practice.join(' · '))}
                  </div>
                )}
                {!partial && (
                  <div className="font-mono text-amber-hud">{t('learn.result.xp', outcome.xp)}</div>
                )}
                <div className="text-sm text-muted">
                  {rich(
                    t(
                      'learn.lesson.callsign',
                      `${run.self.name} ${run.self.flight}-${run.self.position}`,
                    ),
                    {
                      callsign: (text) => <span className="font-mono text-text">{text}</span>,
                    },
                  )}
                </div>
              </div>
            </div>
            {/* Checkride-Szenario: Ergebnis nach der Checkride-Regel – wie beim Rang-Checkride */}
            {rides.map(({ i, run: r }) => {
              const v = r.checkride!
              return (
                <div
                  key={i}
                  className={`mt-4 rounded-lg border px-4 py-3 ${v.passed ? 'border-emerald-400/40 bg-emerald-500/5' : 'border-red-400/40 bg-red-500/10'}`}
                >
                  <div
                    className={`text-xl font-semibold ${v.passed ? 'text-emerald-300' : 'text-red-300'}`}
                  >
                    {v.passed ? t('learn.lesson.ridePassed') : t('learn.lesson.rideFailed')}
                    {rides.length > 1 && (
                      <span className="text-base font-normal text-muted"> · {r.title}</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {t(
                      'learn.lesson.rideResult',
                      pct(r.score),
                      pct(v.passScore),
                      v.noCritical,
                      !v.passed && r.score < v.passScore - 1e-9,
                    )}
                  </p>
                  {v.critical.length > 0 && (
                    <div className="mt-2 text-sm">
                      <div className="font-semibold text-red-300">
                        {v.noCritical
                          ? t('learn.lesson.criticalHeading')
                          : rich(t('learn.lesson.criticalHeadingNotCounted'), {
                              muted: (text) => (
                                <span className="font-normal text-muted">{text}</span>
                              ),
                            })}
                      </div>
                      <ul className="mt-0.5 list-disc space-y-0.5 pl-5">
                        {v.critical.map((c, k) => (
                          <li key={k}>
                            <span className="text-muted">
                              {t('learn.lesson.criticalStep', c.step + 1, c.stage)}
                            </span>{' '}
                            {c.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {!v.passed && <p className="mt-2 text-sm">{t('learn.lesson.rideFailedNote')}</p>}
                </div>
              )
            })}
          </div>
          <LessonGoalsDebrief results={goals} />
          <RankBar notice={outcome.rankNews ?? false} />
          {mistakes.length > 0 && (
            <div className="rounded-xl border border-line bg-panel p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{t('learn.lesson.reviewHeading')}</h2>
                {mistakeDrills.length > 0 && (
                  <Link
                    to={practiceMistakesUrl(mistakeDrills)}
                    className="rounded-lg border border-phosphor/50 px-3 py-1.5 text-sm text-phosphor hover:bg-phosphor/10"
                  >
                    {t('learn.lesson.practiceMistakes', mistakeDrills.length)}
                  </Link>
                )}
              </div>
              {mistakeDrills.length > 0 && (
                <p className="mb-3 text-sm text-muted">
                  {rich(t('learn.lesson.mistakesNote'), { link: mistakesLink })}
                </p>
              )}
              {rideFaults && (
                <p className="mb-3 text-sm text-muted">
                  {rich(t('learn.lesson.rideFaultsNote'), { link: mistakesLink })}
                </p>
              )}
              <ul className="space-y-3">
                {mistakes.map(({ i, d, series, wrong, sc, answer, solution }) => {
                  const s = steps[i]
                  return (
                    <li key={i} className="rounded-lg bg-black/20 px-3 py-2">
                      {series && (
                        <div className="text-xs text-muted">
                          {t(
                            'learn.lesson.seriesResult',
                            series.filter(Boolean).length,
                            series.length,
                            wrong >= 0 ? wrong + 1 : null,
                          )}
                        </div>
                      )}
                      <TaskLine drill={d} />
                      {answer !== undefined && <YourAnswer answer={answer} solution={solution} />}
                      {d.explain && (
                        <div className="mt-1 text-sm text-muted">
                          <InlineMarkdown text={d.explain} />
                        </div>
                      )}
                      {sc?.faults && sc.faults.length > 0 && <FaultList faults={sc.faults} />}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {(s?.kind === 'drill' || s?.kind === 'scenario') && (
                          <button
                            type="button"
                            onClick={() =>
                              explain(
                                s.kind === 'drill'
                                  ? { kind: 'drill', id: s.drillId }
                                  : { kind: 'scenario', id: s.scenarioId },
                              )
                            }
                            className={ACTION}
                          >
                            {t('learn.answer.explain')}
                          </button>
                        )}
                        {s?.kind === 'drill' && (
                          <Link to={practiceMistakesUrl([s.drillId])} className={ACTION}>
                            {t('learn.answer.practice')}
                          </Link>
                        )}
                        <RefTag
                          parts={[
                            lesson.id,
                            `${i + 1}/${steps.length}`,
                            s?.kind === 'drill' && s.drillId,
                            s?.kind === 'scenario' && s.scenarioId,
                            wrong >= 0 && t('learn.ref.round', wrong + 1),
                          ]}
                          seed={seed}
                          className="ml-auto"
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {/* Checkride nicht bestanden: „Nochmal“ ist die Empfehlung – weiter geht es trotzdem */}
            {rideFailed && (
              <button
                onClick={restart}
                className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink"
              >
                {partial ? t('learn.lesson.restartWhole') : t('learn.lesson.restartCheckride')}
              </button>
            )}
            {nextLesson && (
              <button
                onClick={() => navigate(`/lesson/${nextLesson.id}`)}
                className={
                  rideFailed
                    ? 'rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim'
                    : 'rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink'
                }
              >
                {t(
                  'learn.lesson.nextLesson',
                  nextLesson.title,
                  nextLesson.module !== lesson.module
                    ? (content.modules.get(nextLesson.module)?.code ?? '?')
                    : null,
                )}
              </button>
            )}
            {!rideFailed && (
              <button
                onClick={restart}
                className="rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim"
              >
                {partial ? t('learn.lesson.restartWhole') : t('learn.lesson.restart')}
              </button>
            )}
            <Link
              to="/"
              className="rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim"
            >
              {t('learn.nav.toPath')}
            </Link>
          </div>
          {/* Die Quellen der Lektion gesammelt – im Text stehen sie nur knapp am Satzende */}
          {lesson.sources.length > 0 && (
            <details className="rounded-xl border border-line bg-panel px-5 py-3 text-xs text-muted">
              <summary className="cursor-pointer font-semibold">
                {t('learn.lesson.sources')}
              </summary>
              <div className="mt-2">
                <SourceList sources={lesson.sources} />
              </div>
            </details>
          )}
        </div>
      </RunContext.Provider>
    )
  }

  const answered =
    current?.kind === 'practice'
      ? (rounds[step]?.length ?? 0) >= current.drillIds.length
      : (current?.kind !== 'drill' && current?.kind !== 'scenario') || results[step] !== undefined
  const stepRef = [lesson.id, `${step + 1}/${total}`]
  const prevKind = step > 0 ? steps[step - 1].kind : undefined
  const prevIsDrill = prevKind === 'drill' || prevKind === 'scenario' || prevKind === 'practice'
  const series = current?.kind === 'drill' ? current.series : undefined

  /** Eigene Eingabe merken, wenn die Übung sie meldet (Text wie getippt bzw. erkannt). */
  const keepInput = (key: string, answer: unknown) => {
    const text = inputText(answer)
    if (text !== undefined) setInputs((m) => ({ ...m, [key]: text }))
  }
  /**
   * Antwort eines Durchgangs (Serie, Aufwärmen, Kurz-Check). Eine beendete Serie zählt als Ergebnis des Schritts –
   * geschafft voll (`seriesResult`).
   */
  const answerRound = (correct: boolean) => {
    const before = rounds[step] ?? []
    if (
      current?.kind === 'practice'
        ? before.length >= current.drillIds.length
        : !series || seriesDone(series, before)
    )
      return
    const list = [...before, correct]
    setRounds((r) => ({ ...r, [step]: list }))
    if (series && seriesDone(series, list))
      setResults((r) => ({ ...r, [step]: seriesResult(series, list) }))
  }
  const next = () => {
    if (step === total - 1) finish()
    else {
      setStep(step + 1)
      window.scrollTo({ top: 0 })
    }
  }
  // Aus welcher Lektion des Moduls eine Übung zum Aufwärmen stammt
  const originOf = (drillId: string) =>
    module?.lessons
      .map((lid) => content.lessons.get(lid))
      .find((l) => l?.steps.some((s) => s.kind === 'drill' && s.drillId === drillId))?.title

  return (
    <RunContext.Provider value={run}>
      <StepHeader
        title={lesson.title}
        sub={t('learn.lesson.header', module?.code ?? '?', module?.title ?? '', seed, compact)}
        step={step}
        total={total}
        onExit={() => navigate(exitPath(from))}
      />
      {/* Eingestiegen bei der Erklärung zu einem Fehler: Hinweis bis zur Übung selbst (im Kompaktmodus steht die
          Erklärung aufgeklappt über der Übung) */}
      {jumped && targetAt !== null && (step < targetAt || step === start) && (
        <div className="mb-4 rounded-lg border border-amber-hud/40 bg-amber-hud/5 px-4 py-2.5 text-sm">
          <span className="text-amber-hud">{t('learn.lesson.jumpedTitle', step === targetAt)}</span>{' '}
          <span className="text-muted">
            {t('learn.lesson.jumpedText', step === targetAt, partial)}
          </span>
          {target?.kind === 'drill' && (
            <>
              {' '}
              <Link
                to={practiceMistakesUrl([target.id])}
                className="text-phosphor underline-offset-2 hover:underline"
              >
                {t('learn.lesson.practiceOnly')}
              </Link>
            </>
          )}
        </div>
      )}
      <div key={`${seed}-${step}`}>
        {/* Lernziele auf der ersten Seite der Lektion (nach dem Aufwärmen) – nicht beim Einstieg mitten in der Lektion */}
        {!jumped && step === goalsIntroStep(steps) && lesson.goals && (
          <LessonGoalsIntro goals={lesson.goals} />
        )}
        <Folded
          pages={current?.theory}
          summary={(n) => t('learn.lesson.foldedTheory', n)}
          open={jumped && step === start}
        />
        {current?.kind === 'read' && <Markdown text={current.markdown} />}
        {current?.kind === 'hangar' && content.hangar.get(current.cardId) && (
          <HangarCardView card={content.hangar.get(current.cardId)!} />
        )}
        {current?.kind === 'drill' && drills[step] && !series && (
          <div className="rounded-xl border border-line bg-panel p-5">
            <InputDrillView
              drill={drills[step]!}
              onAnswered={(c: boolean, answer?: unknown) => {
                if (results[step] === undefined) keepInput(inputKey(step), answer)
                setResults((r) => ({ ...r, [step]: c ? 1 : 0 }))
              }}
              onValues={(values) => {
                if (results[step] === undefined) keepInput(inputKey(step), values)
              }}
            />
          </div>
        )}
        {current?.kind === 'drill' && drills[step] && series && (
          <SeriesView
            spec={series}
            answers={rounds[step] ?? []}
            done={results[step] !== undefined}
            drillAt={(r) => roundDrill(step, r)}
            onAnswer={answerRound}
            onInput={(r, text) => keepInput(inputKey(step, r), text)}
            refParts={(r) => [...stepRef, current.drillId, t('learn.ref.round', r + 1)]}
            seed={seed}
          />
        )}
        {current?.kind === 'practice' && (
          <PracticePage
            mode={current.mode}
            drillIds={current.drillIds}
            answers={rounds[step] ?? []}
            drillAt={(k) => roundDrill(step, k)}
            onAnswer={answerRound}
            onSkip={current.mode === 'warmup' ? next : undefined}
            originOf={current.mode === 'warmup' ? originOf : undefined}
            refParts={(k) => [
              ...stepRef,
              t(current.mode === 'warmup' ? 'learn.rounds.warmupLabel' : 'learn.rounds.recapLabel'),
              current.drillIds[k],
            ]}
            seed={seed}
          />
        )}
        {current?.kind === 'scenario' && scenarios[step] && (
          <ScenarioPlayer
            scenario={scenarios[step]!}
            seed={seed}
            refParts={stepRef}
            onComplete={(sc: number, detail?: unknown) => {
              setResults((r) => ({ ...r, [step]: sc }))
              // Mit den Angaben je Schritt: Schritte zählen und Checkride-Szenarien nach der Checkride-Regel werten
              const summary = summarizeScenario(
                scenarios[step]!,
                sc,
                readScenarioDetail(detail),
                checkrideRuleFor(content, lesson, steps, step),
              )
              setScenarioRuns((m) => ({ ...m, [step]: summary }))
            }}
          />
        )}
        <Folded pages={current?.after} summary={(n) => t('learn.lesson.foldedAfter', n)} />
        {/* Szenarien, Serien und eingeschobene Seiten zeigen die Referenz selbst – samt Schritt bzw. Runde */}
        {current?.kind !== 'scenario' && current?.kind !== 'practice' && !series && (
          <RefTag
            parts={[
              ...stepRef,
              current?.kind === 'drill' && current.drillId,
              current?.kind === 'hangar' && current.cardId,
            ]}
            seed={seed}
          />
        )}
      </div>
      <StepFooter
        canBack={step > 0 && !prevIsDrill}
        canNext={answered}
        last={step === total - 1}
        onBack={() => setStep(step - 1)}
        onNext={next}
        hint={
          !answered
            ? t(
                current?.kind === 'practice'
                  ? 'learn.hint.solveDrills'
                  : series
                    ? 'learn.hint.finishSeries'
                    : 'learn.hint.solveDrill',
              )
            : undefined
        }
      />
    </RunContext.Provider>
  )
}
