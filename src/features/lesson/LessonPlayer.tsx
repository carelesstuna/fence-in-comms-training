import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { newSeed } from '../../core/random/rng'
import { matchesProfile, resolveDrill, resolveScenario } from '../../core/drills/resolve'
import type { ResolvedDrill, ResolvedScenario } from '../../core/drills/types'
import { ScenarioPlayer } from '../../components/ScenarioPlayer'
import { compactSteps, type PlayStep } from '../../core/content/compact'
import type { LessonStep } from '../../core/content/index'
import { seriesDone, seriesFirst, seriesScore } from '../../core/drills/series'
import { applyLessonResult, lessonAfter, lessonPlayed, lessonState } from '../../core/progress/progress'
import { pickWarmup, planRecap, withPracticePages } from '../../core/progress/practice'
import { applyReviews } from '../../core/progress/review'
import { applyMistakes, explanationStep, skipsLessonSteps, targetStep, type ExplainTarget } from '../../core/progress/mistakes'
import { useApp } from '../../state/store'
import { content, makeRun, RunContext, runProfile } from '../../ui/run'
import { Markdown, InlineMarkdown } from '../../components/Markdown'
import { DrillView } from '../../components/Drills'
import { HangarCardView } from '../../components/HangarCard'
import { RankBar } from '../../components/Layout'
import { RefTag } from '../../components/RefTag'
import { TaskLine } from '../../components/RadioFrame'
import { ScoreRing, StepFooter, StepHeader } from './Stepper'
import { PracticePage, SeriesView } from './Rounds'
import { fitsProfile, readSavedRun, runProfileFields, type SavedRun } from './savedRun'
import { explainUrl, exitPath, MISTAKES_PATH, practiceMistakesUrl } from '../mistakes/links'

/** Kleiner Knopf im Debriefing (Erklärung ansehen, Üben). */
const ACTION = 'rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim'

/** Eingeklappte Leseseiten im Kompaktmodus (aufgeklappt beim Einstieg bei der Erklärung zu einem Fehler). */
function Folded({ pages, label, open }: { pages?: string[]; label: string; open?: boolean }) {
  if (!pages?.length) return null
  return (
    <details open={open || undefined} className="my-3 rounded-lg border border-line bg-panel px-4 py-2">
      <summary className="cursor-pointer text-sm text-muted select-none hover:text-text">
        {label} ({pages.length} {pages.length === 1 ? 'Seite' : 'Seiten'})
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
    () => (drill ? { kind: 'drill', id: drill } : scenario ? { kind: 'scenario', id: scenario } : null),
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

function LessonRun({ id, target, from }: { id: string; target: ExplainTarget | null; from: string | null }) {
  const lesson = content.lessons.get(id)
  const navigate = useNavigate()
  const location = useLocation()
  const profile = useApp((s) => s.profile)
  const progress = useApp((s) => s.progress)
  const setProgress = useApp((s) => s.setProgress)
  const markHangarSeen = useApp((s) => s.markHangarSeen)

  // Beim Zurückkommen (Zurück-Taste) stellt der History-Eintrag den Stand wieder her – nur mit demselben Kompaktmodus
  // und denselben Sims und Flugzeugen wie zum Start; sonst passt die Schrittliste nicht mehr, und die Lektion beginnt neu
  const [saved] = useState(() => {
    const s = readSavedRun(location.state)
    return s && fitsProfile(s, runProfile(profile)) ? s : null
  })
  const [seed, setSeed] = useState(() => saved?.seed ?? newSeed())
  /** Ergebnis pro Schritt: 0–1 (Übung richtig = 1, Szenario = Anteil). */
  const [results, setResults] = useState<Record<number, number>>(() => saved?.results ?? {})
  /** Antworten je Durchgang auf Seiten mit mehreren Übungen: Serie, Aufwärmen, Kurz-Check. */
  const [rounds, setRounds] = useState<Record<number, boolean[]>>(() => saved?.rounds ?? {})
  // Schon abgeschlossen (zurück ins Debriefing): das gespeicherte Ergebnis zeigen, ohne neu zu werten
  const [outcome, setOutcome] = useState<{ score: number; xp: number } | null>(() => saved?.outcome ?? null)

  // Profil bewusst nur beim Start eines Durchlaufs lesen
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useMemo(() => makeRun(profile, seed), [seed])
  const compact = !!run.profile.compact
  // Übungen, die nicht zu Sims/Flugzeugen im Profil passen, werden übersprungen
  // Szenario-Seiten mit Auswahl (::scenario{pick=…}): je Durchlauf eines gewürfelt, bevorzugt eines, das zum Profil passt
  const lessonSteps = useMemo<LessonStep[]>(
    () =>
      lesson?.steps
        .map((s, i): LessonStep => {
          if (s.kind !== 'scenario' || !s.pick?.length) return s
          const fits = s.pick.filter((id) => matchesProfile(content.scenarios.get(id) ?? {}, run.profile))
          return { kind: 'scenario', scenarioId: run.envFor(`pick${i}`).rng.pick(fits.length ? fits : s.pick) }
        })
        .filter((s) => {
          if (s.kind === 'drill') return matchesProfile(content.drills.get(s.drillId) ?? {}, run.profile)
          if (s.kind === 'scenario') return matchesProfile(content.scenarios.get(s.scenarioId) ?? {}, run.profile)
          return true
        }) ?? [],
    [lesson, run],
  )
  // Aufwärmen: Auswahl zum Start des Durchlaufs (gespielte Lektionen von da an); beim Fortsetzen die gespeicherte
  const warmup = useMemo(() => {
    if (!lesson) return []
    if (saved?.seed === seed && saved.warmup) return saved.warmup
    const played = useApp.getState().progress
    return pickWarmup(content, lesson, run.profile, (lid) => lessonPlayed(played, lid), run.envFor('warmup').rng)
  }, [lesson, run, saved, seed])
  const recap = useMemo(() => (lesson ? planRecap(content, lesson, lessonSteps, run.envFor('recap').rng) : null), [lesson, lessonSteps, run])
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
        if (s.kind === 'drill' && s.series) return Array.from({ length: s.series.max }, (_, r) => (r === 0 ? drills[i] : resolve(s.drillId, r)))
        return []
      }),
    [steps, drills, run],
  )
  const roundDrill = (i: number, round: number) => roundDrills[i]?.[round] ?? null

  // „Erklärung ansehen“: Einstieg bei der Erklärung vor der Übung – gesucht in den Schritten, wie sie jetzt gespielt
  // werden, damit der Sprung auch nach Änderungen an der Lektion passt
  const targetAt = useMemo(() => (target ? targetStep(steps, target) : null), [steps, target])
  const [start] = useState(() =>
    Math.min(saved ? (saved.start ?? 0) : target ? (explanationStep(steps, target) ?? 0) : 0, Math.max(0, steps.length - 1)),
  )
  /** Eingestiegen bei der Erklärung zu einem Fehler (nicht auf der ersten Seite). */
  const jumped = start > 0
  /**
   * Dabei Seiten der Lektion übersprungen: Der Durchgang zählt nicht als Lektionsdurchgang (keine XP, nicht erledigt).
   * Fehlt nur die Aufwärmseite davor, zählt er voll.
   */
  const partial = skipsLessonSteps(steps, start)
  const [step, setStep] = useState(() => Math.min(saved?.step ?? start, Math.max(0, steps.length - 1)))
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
      ...(start ? { start } : {}),
      ...runProfileFields(run.profile),
      ...(outcome ? { outcome } : {}),
    }
    navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: { lessonRun } })
    // location wird bewusst nicht beobachtet: Der Eintrag soll nur bei Änderungen des Stands neu geschrieben werden
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, step, results, rounds, warmup, start, outcome, run])
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])
  useEffect(() => {
    if (current?.kind === 'hangar') markHangarSeen(current.cardId)
  }, [current, markHangarSeen])

  if (!lesson) {
    return (
      <p>
        Lektion nicht gefunden. <Link to="/">Zurück</Link>
      </p>
    )
  }
  const module = content.modules.get(lesson.module)
  const total = steps.length
  const drillSteps = steps.map((s, i) => (s.kind === 'drill' || s.kind === 'scenario' ? i : -1)).filter((i) => i >= 0)
  // Gewertet werden die gespielten Übungen und Szenarien – nach einem Einstieg mitten in der Lektion erst die ab dort
  const counted = drillSteps.filter((i) => i >= start)

  const finish = () => {
    const now = new Date()
    const score = counted.length ? counted.reduce((sum, i) => sum + (results[i] ?? 0), 0) / counted.length : 1
    // Ein Teil der Lektion („Erklärung ansehen“) ist kein Lektionsdurchgang: keine XP, die Lektion wird nicht erledigt
    const { progress: next, xpGained } = partial ? { progress, xpGained: 0 } : applyLessonResult(content, progress, lesson.id, score, now)
    // Jede beantwortete Übung zählt als Wiederholung für den Funk-Drill des Tages – bei einer Serie nur der erste
    // Durchgang. Aufwärmen und Kurz-Check zählen hier mit, obwohl sie nicht in die Wertung der Lektion eingehen.
    const answers = steps.flatMap((s, i) => {
      if (s.kind === 'practice') return (rounds[i] ?? []).map((correct, k) => ({ drillId: s.drillIds[k], correct }))
      if (s.kind !== 'drill' || results[i] === undefined) return []
      const correct = s.series ? seriesFirst(rounds[i] ?? []) : results[i] >= 0.999
      return correct === undefined ? [] : [{ drillId: s.drillId, correct }]
    })
    // Zum Nacharbeiten: die falschen Übungen des Debriefings (ohne Szenarien, Aufwärmen und Kurz-Check) kommen auf die
    // Liste, richtig beantwortete fallen herunter – eine Serie zählt mit ihrem Ergebnis, falsch gewinnt
    const wrong = counted.flatMap((i) => {
      const s = steps[i]
      return s.kind === 'drill' && (results[i] ?? 0) < 0.999 ? [{ drillId: s.drillId, lesson: lesson.id }] : []
    })
    const correct = answers.filter((a) => a.correct).map((a) => a.drillId)
    setProgress(applyMistakes(applyReviews(next, answers, now), { correct, wrong }, now))
    setOutcome({ score, xp: xpGained })
    window.scrollTo({ top: 0 })
  }

  /**
   * „Erklärung ansehen“ im Debriefing: dieselbe Lektion neu gewürfelt, Einstieg bei der Erklärung vor der Übung. Neu
   * aufgebaut wird über eine neue Adresse (siehe LessonPlayer); sie ersetzt den Eintrag, damit „Zurück“ nicht in die
   * beendete Lektion führt.
   */
  const explain = (t: ExplainTarget) => navigate(explainUrl(lesson.id, t, newSeed(), 'debriefing'), { replace: true })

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
    setOutcome(null)
  }

  if (outcome) {
    // Empfohlen: die nächste noch offene Lektion – nach dem letzten Modul-Schritt die des nächsten Moduls
    const after = lessonAfter(content, progress, lesson.id, profile.aircraft)
    const nextId = after && lessonState(content, progress, after) !== 'locked' ? after : null
    const nextLesson = nextId ? content.lessons.get(nextId) : undefined
    const mistakes = counted
      .filter((i) => (results[i] ?? 0) < 0.999)
      .map((i) => {
        const s = steps[i]
        // Serie: die erste falsch beantwortete Runde
        const series = s?.kind === 'drill' && s.series ? (rounds[i] ?? []) : undefined
        const wrong = series ? series.findIndex((c) => !c) : -1
        const d = s?.kind === 'drill' && wrong > 0 ? roundDrill(i, wrong) : drills[i]
        return {
          i,
          series,
          wrong,
          d: d ?? { prompt: `Szenario „${scenarios[i]?.title}“: ${Math.round((results[i] ?? 0) * 100)} %`, explain: 'Spiel es nochmal – jeder Durchlauf wird neu gewürfelt.' },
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
    // Aufwärmen und Kurz-Check: nur zur Info, ohne Wertung
    const practice = steps.flatMap((s, i) =>
      s.kind === 'practice' && rounds[i]?.length
        ? [`${s.mode === 'warmup' ? 'Aufwärmen' : 'Kurz-Check'}: ${rounds[i].filter(Boolean).length} von ${rounds[i].length} richtig`]
        : [],
    )
    return (
      <RunContext.Provider value={run}>
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-panel p-5">
            <div className="font-mono text-[11px] tracking-[0.2em] text-muted uppercase">Debriefing · Mission #{seed}</div>
            <h1 className="mt-1 text-2xl font-semibold text-white">{lesson.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-6">
              <ScoreRing score={outcome.score} />
              <div className="space-y-1">
                <div className="text-lg">
                  {counted.filter((i) => (results[i] ?? 0) >= 0.999).length} von {counted.length} Übungen richtig
                </div>
                {partial && (
                  <div className="max-w-md text-sm text-muted">
                    Ab Seite {start + 1} gespielt (Einstieg bei der Erklärung) – das zählt nicht als Lektionsdurchgang und bringt keine XP.
                    Deine Antworten zählen für deine Wiederholungen und die Liste zum Nacharbeiten.
                  </div>
                )}
                {practice.length > 0 && (
                  <div className="text-sm text-muted">{practice.join(' · ')} – ohne Wertung, zählt für deine Wiederholungen</div>
                )}
                {!partial && <div className="font-mono text-amber-hud">+{outcome.xp} XP</div>}
                <div className="text-sm text-muted">
                  Dein Rufzeichen in diesem Durchlauf: <span className="font-mono text-text">{run.self.name} {run.self.flight}-{run.self.position}</span>
                </div>
              </div>
            </div>
          </div>
          <RankBar />
          {mistakes.length > 0 && (
            <div className="rounded-xl border border-line bg-panel p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Das solltest du dir nochmal ansehen</h2>
                {mistakeDrills.length > 0 && (
                  <Link to={practiceMistakesUrl(mistakeDrills)} className="rounded-lg border border-phosphor/50 px-3 py-1.5 text-sm text-phosphor hover:bg-phosphor/10">
                    Fehler jetzt üben ({mistakeDrills.length})
                  </Link>
                )}
              </div>
              {mistakeDrills.length > 0 && (
                <p className="mb-3 text-sm text-muted">
                  Neu gewürfelt üben oder die Erklärung in der Lektion nachlesen. Die Übungen stehen auch unter{' '}
                  <Link to={MISTAKES_PATH} className="text-phosphor underline-offset-2 hover:underline">
                    Zum Nacharbeiten
                  </Link>
                  , bis du sie einmal richtig hast.
                </p>
              )}
              <ul className="space-y-3">
                {mistakes.map(({ i, d, series, wrong }) => {
                  const s = steps[i]
                  return (
                    <li key={i} className="rounded-lg bg-black/20 px-3 py-2">
                      {series && (
                        <div className="text-xs text-muted">
                          Serie: {series.filter(Boolean).length} von {series.length} Runden richtig
                          {wrong >= 0 && ` – Runde ${wrong + 1} war falsch`}
                        </div>
                      )}
                      <TaskLine drill={d} />
                      {d.explain && (
                        <div className="mt-1 text-sm text-muted">
                          <InlineMarkdown text={d.explain} />
                        </div>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {(s?.kind === 'drill' || s?.kind === 'scenario') && (
                          <button
                            type="button"
                            onClick={() => explain(s.kind === 'drill' ? { kind: 'drill', id: s.drillId } : { kind: 'scenario', id: s.scenarioId })}
                            className={ACTION}
                          >
                            Erklärung ansehen
                          </button>
                        )}
                        {s?.kind === 'drill' && (
                          <Link to={practiceMistakesUrl([s.drillId])} className={ACTION}>
                            Üben
                          </Link>
                        )}
                        <RefTag
                          parts={[
                            lesson.id,
                            `${i + 1}/${steps.length}`,
                            s?.kind === 'drill' && s.drillId,
                            s?.kind === 'scenario' && s.scenarioId,
                            wrong >= 0 && `Runde ${wrong + 1}`,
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
            {nextLesson && (
              <button onClick={() => navigate(`/lesson/${nextLesson.id}`)} className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink">
                Weiter: {nextLesson.module !== lesson.module ? `Modul ${content.modules.get(nextLesson.module)?.code} · ` : ''}
                {nextLesson.title} →
              </button>
            )}
            <button onClick={restart} className="rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim">
              {partial ? '⟳ Ganze Lektion (neu gewürfelt)' : '⟳ Nochmal (neu gewürfelt)'}
            </button>
            <Link to="/" className="rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim">
              Zum Ausbildungsweg
            </Link>
          </div>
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

  /** Antwort eines Durchgangs (Serie, Aufwärmen, Kurz-Check). Eine beendete Serie zählt als Ergebnis des Schritts. */
  const answerRound = (correct: boolean) => {
    const before = rounds[step] ?? []
    if (current?.kind === 'practice' ? before.length >= current.drillIds.length : !series || seriesDone(series, before)) return
    const list = [...before, correct]
    setRounds((r) => ({ ...r, [step]: list }))
    if (series && seriesDone(series, list)) setResults((r) => ({ ...r, [step]: seriesScore(list) }))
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
        sub={`Modul ${module?.code ?? '?'} · ${module?.title ?? ''} · Mission #${seed}${compact ? ' · kompakt' : ''}`}
        step={step}
        total={total}
        onExit={() => navigate(exitPath(from))}
      />
      {/* Eingestiegen bei der Erklärung zu einem Fehler: Hinweis bis zur Übung selbst (im Kompaktmodus steht die
          Erklärung aufgeklappt über der Übung) */}
      {jumped && targetAt !== null && (step < targetAt || step === start) && (
        <div className="mb-4 rounded-lg border border-amber-hud/40 bg-amber-hud/5 px-4 py-2.5 text-sm">
          <span className="text-amber-hud">Erklärung zu deinem Fehler{step === targetAt ? ' – darunter die Übung' : ''}.</span>{' '}
          <span className="text-muted">
            Danach geht es mit {step === targetAt ? '' : 'der Übung und '}dem Rest der Lektion weiter
            {partial ? ' – das zählt nicht als Lektionsdurchgang.' : '.'}
          </span>
          {target?.kind === 'drill' && (
            <>
              {' '}
              <Link to={practiceMistakesUrl([target.id])} className="text-phosphor underline-offset-2 hover:underline">
                Nur die Übung üben →
              </Link>
            </>
          )}
        </div>
      )}
      <div key={`${seed}-${step}`}>
        <Folded pages={current?.theory} label="Theorie dazu aufklappen" open={jumped && step === start} />
        {current?.kind === 'read' && <Markdown text={current.markdown} />}
        {current?.kind === 'hangar' && content.hangar.get(current.cardId) && <HangarCardView card={content.hangar.get(current.cardId)!} />}
        {current?.kind === 'drill' && drills[step] && !series && (
          <div className="rounded-xl border border-line bg-panel p-5">
            <DrillView drill={drills[step]!} onAnswered={(c) => setResults((r) => ({ ...r, [step]: c ? 1 : 0 }))} />
          </div>
        )}
        {current?.kind === 'drill' && drills[step] && series && (
          <SeriesView
            spec={series}
            answers={rounds[step] ?? []}
            done={results[step] !== undefined}
            drillAt={(r) => roundDrill(step, r)}
            onAnswer={answerRound}
            refParts={(r) => [...stepRef, current.drillId, `Runde ${r + 1}`]}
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
            refParts={(k) => [...stepRef, current.mode === 'warmup' ? 'Aufwärmen' : 'Kurz-Check', current.drillIds[k]]}
            seed={seed}
          />
        )}
        {current?.kind === 'scenario' && scenarios[step] && (
          <ScenarioPlayer
            scenario={scenarios[step]!}
            seed={seed}
            refParts={stepRef}
            onComplete={(sc) => setResults((r) => ({ ...r, [step]: sc }))}
          />
        )}
        <Folded pages={current?.after} label="Zum Abschluss nachlesen" />
        {/* Szenarien, Serien und eingeschobene Seiten zeigen die Referenz selbst – samt Schritt bzw. Runde */}
        {current?.kind !== 'scenario' && current?.kind !== 'practice' && !series && (
          <RefTag parts={[...stepRef, current?.kind === 'drill' && current.drillId, current?.kind === 'hangar' && current.cardId]} seed={seed} />
        )}
      </div>
      <StepFooter
        canBack={step > 0 && !prevIsDrill}
        canNext={answered}
        last={step === total - 1}
        onBack={() => setStep(step - 1)}
        onNext={next}
        hint={!answered ? (current?.kind === 'practice' ? 'Erst die Übungen lösen' : series ? 'Erst die Serie beenden' : 'Erst die Übung lösen') : undefined}
      />
    </RunContext.Provider>
  )
}
