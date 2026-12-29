import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { newSeed } from '../../core/random/rng'
import { matchesProfile, resolveDrill } from '../../core/drills/resolve'
import {
  drillSolution,
  hideRevealingContext,
  restatesSolution,
  withoutHint,
} from '../../core/drills/solution'
import type { ResolvedDrill } from '../../core/drills/types'
import {
  applyExamResult,
  applyPlacementResult,
  doneVia,
  drillLessonId,
  lessonPlayed,
  lessonState,
  moduleState,
  testXpCap,
} from '../../core/progress/progress'
import { hasExam, pickExam, placementDrills } from '../../core/progress/exam'
import { createRng } from '../../core/random/rng'
import { t } from '../../core/i18n'
import { applyExamMistakes, applyReviews } from '../../core/progress/review'
import { applyTestMistakes } from '../../core/progress/mistakes'
import { useApp } from '../../state/store'
import { content, makeRun, RunContext } from '../../ui/run'
import { rich } from '../../ui/rich'
import { DrillView } from '../../components/Drills'
import { RefTag } from '../../components/RefTag'
import { TaskLine } from '../../components/RadioFrame'
import { InlineMarkdown } from '../../components/Markdown'
import { SkipToModule } from '../path/SkipToModule'
import { moduleHeadingId } from '../path/skip'
import { ScoreRing, StepFooter, StepHeader } from '../../components/Stepper'
import { MISTAKES_PATH } from '../mistakes/links'

/**
 * Einstufungstest (`#/placement/:moduleId`, feste Fragen aus dem Lehrplan, vor dem Modul) und Modulprüfung
 * (`#/exam/:moduleId`, neue Fragen aus dem Prüfungspool, gewichtet nach Lektionen, nach dem Modul). Beide laufen gleich ab
 * und werten gleich aus; die Prüfung setzt bei Bestehen ebenfalls das Modul auf „erledigt“.
 *
 * Neu aufbauen, wenn sich die ID in der URL ändert (sonst bliebe der alte Zustand stehen).
 */
export function PlacementTest({ mode = 'placement' }: { mode?: 'placement' | 'exam' }) {
  const { moduleId = '' } = useParams()
  return <PlacementRun key={`${mode}-${moduleId}`} moduleId={moduleId} mode={mode} />
}

interface Outcome {
  score: number
  xp: number
  passed: boolean
  /** Stand vor diesem Versuch. */
  wasPassed: boolean
  /** Schon erledigt, aber auf anderem Weg (Lektionen, Einstufung oder Prüfung). */
  wasDoneVia: 'placement' | 'exam' | 'lessons' | null
  passedAt?: string
  /** XP-Deckel für Tests erreicht: so viele XP höchstens vor dem genannten Rang. */
  cap?: { xp: number; rank: string }
}

const DATE = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' })

/**
 * Text bei Neuerfolg, wenn ein Modul schon erledigt war: Es sagt, wie es erledigt wurde – nicht pauschal „per
 * Lektionen“.
 */
function passedAgainText(isExam: boolean, via: Outcome['wasDoneVia']): string {
  if (!via) return t('learn.placement.passed')
  return t('learn.placement.passedAlreadyDone', via, isExam)
}

/** Eine falsch beantwortete Frage: Aufgabe, richtige Antwort, Erklärung und die passende Lektion. */
function Mistake({
  id,
  drill,
  moduleId,
  refParts,
  seed,
}: {
  id: string
  drill: ResolvedDrill
  moduleId: string
  refParts: string[]
  seed: string
}) {
  const solution = drillSolution(drill)
  const lessonId = drillLessonId(content, id, moduleId)
  const lesson = lessonId ? content.lessons.get(lessonId) : undefined
  // Nur den Zustand der einen Lektion abonnieren – nicht den ganzen Fortschritt
  const open = useApp((s) => !!lessonId && lessonState(content, s.progress, lessonId) !== 'locked')
  return (
    <li className="rounded-lg bg-black/20 px-3 py-2.5">
      <TaskLine drill={drill} />
      {solution && solution.length > 0 && (
        <div className="mt-1.5 text-sm">
          <span className="text-emerald-300">{t('learn.placement.right')}</span>
          {solution.length === 1 ? (
            <span className="font-mono">{solution[0]}</span>
          ) : (
            <ul className="mt-0.5 ml-4 list-disc font-mono">
              {solution.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {drill.explain && !restatesSolution(drill.explain, solution) && (
        <div className="mt-1 text-sm text-muted">
          <InlineMarkdown text={drill.explain} />
        </div>
      )}
      {lesson && (
        <div className="mt-1.5 text-sm">
          {open ? (
            <Link
              to={`/lesson/${lesson.id}`}
              className="text-phosphor underline-offset-2 hover:underline"
            >
              {t('learn.placement.toLesson', lesson.title)}
            </Link>
          ) : (
            <span className="text-muted">{t('learn.placement.explainedLocked', lesson.title)}</span>
          )}
        </div>
      )}
      <RefTag parts={[...refParts, id]} seed={seed} className="mt-1" />
    </li>
  )
}

function PlacementRun({ moduleId, mode }: { moduleId: string; mode: 'placement' | 'exam' }) {
  const isExam = mode === 'exam'
  const [search] = useSearchParams()
  const queue = (search.get('next') ?? '').split(',').filter(Boolean)
  const navigate = useNavigate()
  const module = content.modules.get(moduleId)
  const setProgress = useApp((s) => s.setProgress)
  // Nur, ob das Modul noch auf später empfohlen steht (für „Direkt zu Modul …“) – nicht den ganzen Fortschritt
  const locked = useApp((s) => moduleState(content, s.progress, moduleId) === 'locked')

  const [seed, setSeed] = useState(newSeed)
  // Profil und Fortschritt nur beim Start eines Durchlaufs lesen (`getState`, kein Abo): Sonst rechnete jede Änderung
  // die Seite neu, und das Ergebnis würfelte die Prüfung neu
  const run = useMemo(() => makeRun(useApp.getState().profile, seed), [seed])
  const items = useMemo(() => {
    const played = useApp.getState().progress
    // Beide ohne Fragen aus Lektionen, die für das Profil nur optional sind (z. B. Crew Chief ohne Jet)
    const ids = isExam
      ? pickExam(content, moduleId, createRng(`${seed}/exam`), run.profile, (lid) =>
          lessonPlayed(played, lid),
        ).map((q) => q.id)
      : placementDrills(content, moduleId, run.profile)
    return ids.flatMap((id, i) => {
      const d = content.drills.get(id)
      // Titel und Kontext eines Funkspruchs dürfen die gesuchte Antwort nicht vorsagen; Hinweise wie
      // „Nummer – Treibstoff – tiger“ verraten den Aufbau, deshalb gibt es in Einstufung und Prüfung keine
      return d && matchesProfile(d, run.profile)
        ? [{ id, drill: withoutHint(hideRevealingContext(resolveDrill(d, run.envFor(i)))) }]
        : []
    })
  }, [run, isExam, moduleId, seed])
  const drills = items.map((x) => x.drill)
  const [step, setStep] = useState(0)
  const [results, setResults] = useState<Record<number, boolean>>({})
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  const passScoreOf = isExam ? module?.exam?.passScore : module?.placement?.passScore
  if (!module || passScoreOf === undefined || (isExam && !hasExam(content, moduleId))) {
    return (
      <p>
        {rich(t(isExam ? 'learn.placement.noExam' : 'learn.placement.noPlacement'), {
          link: (text) => <Link to="/">{text}</Link>,
        })}
      </p>
    )
  }

  /** Referenz für Fehlermeldungen: Art des Tests und Modul. */
  const refName = isExam
    ? t('learn.placement.examRef', module.id)
    : t('learn.placement.placementRef', module.id)

  const goOn = () => {
    if (!isExam && queue.length) navigate(`/placement/${queue[0]}?next=${queue.slice(1).join(',')}`)
    else navigate('/')
  }

  const retry = () => {
    setSeed(newSeed())
    setStep(0)
    setResults({})
    setOutcome(null)
    window.scrollTo({ top: 0 })
  }

  if (outcome) {
    const wrong = items.map((x, i) => ({ ...x, i })).filter(({ i }) => !results[i])
    const pass = Math.round(passScoreOf * 100)
    return (
      <RunContext.Provider value={run}>
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-panel p-5">
            <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
              {isExam
                ? t('learn.placement.examEyebrow', module.code)
                : t('learn.placement.placementEyebrow', module.code)}
            </div>
            {/* Ziel des Fokus nach „Direkt zu Modul …“ */}
            <h1
              id={moduleHeadingId(module.id)}
              tabIndex={-1}
              className="mt-1 text-2xl font-semibold text-white outline-none"
            >
              {module.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-6">
              <ScoreRing score={outcome.score} />
              <div className="max-w-md space-y-1">
                <div className="text-lg">
                  {t('learn.placement.questionsRight', drills.length - wrong.length, drills.length)}
                </div>
                {outcome.passed && outcome.wasPassed && (
                  <div className="text-emerald-300">{t('learn.placement.passedAgain')}</div>
                )}
                {outcome.passed && !outcome.wasPassed && (
                  <>
                    <div className="text-emerald-300">
                      {passedAgainText(isExam, outcome.wasDoneVia)}
                    </div>
                    {outcome.xp > 0 && (
                      <div className="font-mono text-amber-hud">
                        {t('learn.result.xp', outcome.xp)}
                      </div>
                    )}
                    {outcome.cap && (
                      <p className="text-sm text-muted">
                        {t(
                          'learn.placement.xpCap',
                          outcome.xp > 0,
                          outcome.cap.xp,
                          outcome.cap.rank,
                        )}
                      </p>
                    )}
                    <p className="text-sm text-muted">{t('learn.placement.lessonsStayOpen')}</p>
                  </>
                )}
                {!outcome.passed && outcome.wasPassed && (
                  <>
                    <div className="text-amber-hud">{t('learn.placement.failedThisTime')}</div>
                    <p className="text-sm text-muted">
                      {t(
                        'learn.placement.stillValid',
                        isExam,
                        outcome.passedAt ? DATE.format(new Date(outcome.passedAt)) : null,
                      )}
                    </p>
                  </>
                )}
                {!outcome.passed && !outcome.wasPassed && (
                  <>
                    <div className="text-amber-hud">{t('learn.placement.notYetPassed')}</div>
                    <p className="text-sm text-muted">
                      {t('learn.placement.howToPass', pass, isExam)}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {wrong.length > 0 && (
            <div className="rounded-xl border border-line bg-panel p-5">
              <h2 className="mb-3 font-semibold">
                {t('learn.placement.wrongHeading', wrong.length, drills.length)}
              </h2>
              {isExam && (
                <p className="mb-3 text-sm text-muted">{t('learn.placement.examReviewNote')}</p>
              )}
              {outcome.passed && (
                <p className="mb-3 text-sm text-muted">
                  {rich(t('learn.placement.mistakesNote'), {
                    link: (text) => (
                      <Link
                        to={MISTAKES_PATH}
                        className="text-phosphor underline-offset-2 hover:underline"
                      >
                        {text}
                      </Link>
                    ),
                  })}
                </p>
              )}
              <ul className="space-y-3">
                {wrong.map((x) => (
                  <Mistake
                    key={x.id}
                    id={x.id}
                    drill={x.drill}
                    moduleId={module.id}
                    refParts={[refName, `${x.i + 1}/${drills.length}`]}
                    seed={seed}
                  />
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-start gap-2">
            <button
              onClick={goOn}
              className={
                outcome.passed
                  ? 'rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink'
                  : 'rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim'
              }
            >
              {!isExam && queue.length
                ? t('learn.placement.nextPlacement')
                : t('learn.placement.toPath')}
            </button>
            <button
              onClick={retry}
              className={
                outcome.passed
                  ? 'rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim'
                  : 'rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink'
              }
            >
              {t('learn.placement.retry')}
            </button>
            {!isExam && !outcome.passed && locked && <SkipToModule moduleId={module.id} />}
          </div>
        </div>
      </RunContext.Provider>
    )
  }

  const answered = results[step] !== undefined
  const finish = () => {
    const correct = drills.filter((_, i) => results[i]).length
    const score = drills.length ? correct / drills.length : 0
    const progress = useApp.getState().progress
    const before = isExam ? progress.exams?.[module.id] : progress.placements?.[module.id]
    const r = isExam
      ? applyExamResult(content, progress, module.id, score)
      : applyPlacementResult(content, progress, module.id, score)
    const cap = r.capped ? testXpCap(content, progress) : null
    // Einstufungsantworten zählen als Wiederholung für den Funk-Drill des Tages; bei der Prüfung nur die falschen
    // (richtige Prüfungsfragen sollen unbekannt bleiben)
    const answers = items.map((x, i) => ({ drillId: x.id, correct: !!results[i] }))
    const now = new Date()
    const reviewed = isExam
      ? applyExamMistakes(r.progress, answers, now)
      : applyReviews(r.progress, answers, now)
    // Zum Nacharbeiten: Richtige Antworten tragen aus, falsche kommen nur bei bestandenem Test auf die Liste
    setProgress(applyTestMistakes(content, reviewed, module.id, answers, r.passed, now))
    setOutcome({
      score,
      xp: r.xpGained,
      passed: r.passed,
      wasPassed: !!before?.passed,
      wasDoneVia: before?.passed ? null : doneVia(content, module, progress),
      passedAt: (isExam ? r.progress.exams : r.progress.placements)[module.id]?.passedAt,
      ...(cap ? { cap: { xp: cap.xp, rank: cap.rank.name } } : {}),
    })
    window.scrollTo({ top: 0 })
  }

  return (
    <RunContext.Provider value={run}>
      <StepHeader
        title={
          isExam
            ? t('learn.placement.examHeader', module.title)
            : t('learn.placement.placementHeader', module.title)
        }
        sub={t('learn.placement.headerSub', module.code, drills.length)}
        step={step}
        total={drills.length}
        onExit={goOn}
      />
      <div key={`${seed}-${step}`} className="rounded-xl border border-line bg-panel p-5">
        {drills[step] && (
          <DrillView
            drill={drills[step]}
            onAnswered={(c) => setResults((r) => ({ ...r, [step]: c }))}
          />
        )}
      </div>
      {/* Die Übungs-ID kann die Antwort verraten – sie erscheint erst nach dem Antworten (Modul und Seed reichen zum Nachbauen) */}
      <RefTag
        parts={[refName, `${step + 1}/${drills.length}`, answered && items[step]?.id]}
        seed={seed}
      />
      <StepFooter
        canBack={false}
        canNext={answered}
        last={step === drills.length - 1}
        onBack={() => undefined}
        onNext={() => (step === drills.length - 1 ? finish() : setStep(step + 1))}
      />
    </RunContext.Provider>
  )
}
