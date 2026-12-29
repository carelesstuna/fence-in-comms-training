/**
 * Funk-Drill des Tages (#/daily): fällige Übungen wiederholen, dazu ein paar neue aus gespielten
 * Lektionen. Falsche Antworten kommen am Ende noch einmal dran (zählen aber nur beim ersten Mal).
 * Mit ?frei: freies Training mit zufälligen bekannten Übungen – ohne Einfluss auf den Plan.
 * Fällige Übungen aus einer nie gespielten Lektion (z. B. aus der Einstufung) bieten die Erklärung vorweg an.
 *
 * Nacharbeiten (#/nacharbeiten/ueben): dieselbe Mechanik mit den Übungen von der Liste „Zum Nacharbeiten“ – alle offenen
 * oder die mit `?uebung=<ID>` genannten (auch mehrmals), jedes Mal neu gewürfelt. Es gilt dieselbe Regel wie im freien
 * Training: XP_PER_FREE je beim ersten Versuch richtiger Übung, die Wiederholungskarten (FSRS) bleiben unberührt – die
 * falsche Antwort hat ihre Karte schon auf „bald wieder“ gesetzt, eine Extra-Runde außer Plan soll sie nicht wegschieben.
 * Anders als das freie Training hält Nacharbeiten die Serie nie: Ein Lauf kann eine einzelne Übung sein und ersetzt
 * den Funk-Drill des Tages nicht.
 *
 * In allen Arten gilt: Eine beim ersten Versuch richtige Übung fällt von der Liste „Zum Nacharbeiten“ (`applyMistakes`).
 */
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { newSeed } from '../../core/random/rng'
import { matchesProfile, resolveDrill } from '../../core/drills/resolve'
import {
  applyReviews,
  currentStreak,
  dailyPlan,
  formatDue,
  fromUnplayedLesson,
  lessonOfDrill,
  markDailyDone,
  nextReviewDue,
  XP_PER_CORRECT,
  XP_PER_FREE,
} from '../../core/progress/review'
import { applyMistakes, openMistakes } from '../../core/progress/mistakes'
import { rankNoticeChanged } from '../../core/progress/progress'
import { t, type MessageKey } from '../../core/i18n'
import { useApp } from '../../state/store'
import { content, makeRun, RunContext } from '../../ui/run'
import { rich } from '../../ui/rich'
import { DrillView } from '../../components/Drills'
import { RefTag } from '../../components/RefTag'
import { RankBar } from '../../components/Layout'
import { ScoreRing, StepFooter, StepHeader } from '../../components/Stepper'
import { MISTAKES_PATH } from '../mistakes/links'
import { InlineMarkdown } from '../../components/Markdown'

const FREE_SIZE = 10

type Mode = 'daily' | 'free' | 'mistakes'

const TITLE = {
  daily: 'learn.daily.titleDaily',
  free: 'learn.daily.titleFree',
  mistakes: 'learn.daily.titleMistakes',
} as const satisfies Record<Mode, MessageKey>

interface Item {
  id: string
  /** neu (noch nie wiederholt), fällig, „nochmal“ (falsch beantwortet, am Ende wiederholt), frei oder zum Nacharbeiten */
  kind: 'new' | 'due' | 'again' | 'free' | 'mistake'
  /** Würfel-Schlüssel: „nochmal“ übernimmt ihn, damit genau dieselbe Aufgabe wiederkommt. */
  seed: string
}

export function DailyDrillPage() {
  const [params] = useSearchParams()
  const free = params.has('frei')
  return <DailyRun key={free ? 'free' : 'daily'} mode={free ? 'free' : 'daily'} />
}

/** Nacharbeiten: ohne `?uebung` alle offenen Einträge der Liste, sonst die genannten Übungen. */
export function MistakeDrillPage() {
  const [params] = useSearchParams()
  const only = params.getAll('uebung').filter(Boolean)
  return <DailyRun key={`mistakes|${only.join('|')}`} mode="mistakes" only={only} />
}

function DailyRun({ mode, only = [] }: { mode: Mode; only?: readonly string[] }) {
  const free = mode === 'free'
  const navigate = useNavigate()
  const setProgress = useApp((s) => s.setProgress)

  const [seed] = useState(newSeed)
  // Profil, Fortschritt und Plan nur beim Start lesen, nicht abonnieren: Jede Antwort ändert den Fortschritt erst am
  // Ende, eine Profiländerung mittendrin würfelt nicht neu. Zum Speichern liest `finish` den aktuellen Stand.
  const [progress] = useState(() => useApp.getState().progress)
  const run = useMemo(() => makeRun(useApp.getState().profile, seed), [seed])
  const [plan] = useState(() => dailyPlan(content, progress, run.profile, new Date()))
  // Freies Training hält die Serie nur an Tagen, an denen nichts fällig war; Nacharbeiten nie
  const streakCounts = mode === 'daily' || (free && plan.queue.length === 0)
  const [queue, setQueue] = useState<Item[]>(() => {
    if (mode === 'mistakes') {
      // Genannte Übungen (z. B. aus dem Debriefing) auch, wenn sie nicht auf der Liste stehen – solange es sie gibt
      const ids = only.length
        ? [...new Set(only)].filter((id) => {
            const d = content.drills.get(id)
            return !!d && matchesProfile(d, run.profile)
          })
        : openMistakes(content, progress, run.profile).map((m) => m.drillId)
      return run
        .envFor('mistakes')
        .rng.shuffle(ids)
        .map((id, i) => ({ id, kind: 'mistake' as const, seed: `${id}/${i}` }))
    }
    return free
      ? run
          .envFor('free')
          .rng.sample(plan.learned, FREE_SIZE)
          .map((id, i) => ({ id, kind: 'free' as const, seed: `${id}/${i}` }))
      : plan.queue.map((id, i) => ({
          id,
          kind: progress.reviews?.[id] ? ('due' as const) : ('new' as const),
          seed: `${id}/${i}`,
        }))
  })
  const drills = useMemo(
    () =>
      queue.map((q) => {
        const d = content.drills.get(q.id)
        return d ? resolveDrill(d, run.envFor(q.seed)) : null
      }),
    [queue, run],
  )
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<number, boolean>>({})
  const [outcome, setOutcome] = useState<{
    correct: number
    total: number
    xp: number
    streak: number
    best: number
    nextDue?: string
    /** Nacharbeiten: danach noch offene Einträge der Liste. */
    left?: number
    /** Der Rang-Hinweis ist durch diesen Durchgang neu oder anders – nur dann steht er im Debriefing. */
    rankNews: boolean
  } | null>(null)

  if (queue.length === 0 && mode === 'mistakes') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-panel p-5">
          <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
            {t('learn.daily.titleMistakes')}
          </div>
          <h1 className="mt-1 text-xl font-semibold text-white">
            {t('learn.daily.nothingToRework')}
          </h1>
          <p className="mt-2 text-muted">
            {only.length ? t('learn.daily.drillGone') : t('learn.daily.allReworked')}
          </p>
        </div>
        <Link to="/" className="inline-block text-phosphor hover:underline">
          {t('learn.nav.backToTraining')}
        </Link>
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-panel p-5">
          <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
            {t('learn.daily.titleDaily')}
          </div>
          {plan.learned.length === 0 ? (
            <>
              <h1 className="mt-1 text-xl font-semibold text-white">
                {t('learn.daily.nothingYet')}
              </h1>
              <p className="mt-2 text-muted">{t('learn.daily.nothingYetText')}</p>
            </>
          ) : (
            <>
              <h1 className="mt-1 text-xl font-semibold text-white">
                {t('learn.daily.nothingDue')}
              </h1>
              <p className="mt-2 text-muted">
                {t(
                  'learn.daily.nothingDueText',
                  plan.nextDue ? formatDue(plan.nextDue) : null,
                  FREE_SIZE,
                )}
              </p>
              <Link
                to="/daily?frei"
                className="mt-3 inline-block rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink"
              >
                {t('learn.daily.titleFree')}
              </Link>
            </>
          )}
        </div>
        <Link to="/" className="inline-block text-phosphor hover:underline">
          {t('learn.nav.backToTraining')}
        </Link>
      </div>
    )
  }

  if (outcome) {
    const score = outcome.total ? outcome.correct / outcome.total : 1
    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-line bg-panel p-5">
          <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
            {t('learn.daily.doneEyebrow', t(TITLE[mode]))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <ScoreRing score={score} />
            <div className="space-y-1">
              <div className="text-lg">
                {t('learn.daily.firstTryRight', outcome.correct, outcome.total)}
              </div>
              {outcome.xp > 0 && (
                <div className="font-mono text-amber-hud">{t('learn.result.xp', outcome.xp)}</div>
              )}
              {mode !== 'mistakes' && (
                <div className="text-amber-hud">
                  {outcome.streak > 1 && outcome.streak >= outcome.best
                    ? rich(t('learn.result.streakRecord', outcome.streak), {
                        muted: (text) => <span className="text-sm text-muted">{text}</span>,
                      })
                    : t('learn.result.streak', outcome.streak)}
                </div>
              )}
              {mode === 'mistakes' && (
                <p className="text-sm text-muted">
                  {t('learn.daily.mistakesNote', outcome.left ?? 0)}
                </p>
              )}
              {mode === 'daily' && (
                <p className="text-sm text-muted">
                  {t('learn.daily.dailyNote', outcome.nextDue ? formatDue(outcome.nextDue) : null)}
                </p>
              )}
              {free && (
                <p className="text-sm text-muted">{t('learn.daily.freeNote', streakCounts)}</p>
              )}
            </div>
          </div>
        </div>
        <RankBar notice={outcome.rankNews} />
        <div className="flex flex-wrap gap-2">
          {mode === 'mistakes' && !!outcome.left && (
            <Link
              to={MISTAKES_PATH}
              className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink"
            >
              {t('learn.daily.toMistakes', outcome.left ?? 0)}
            </Link>
          )}
          <Link
            to="/"
            className={
              mode === 'mistakes' && outcome.left
                ? 'rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim'
                : 'rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink'
            }
          >
            {t('learn.nav.toPath')}
          </Link>
          {mode === 'daily' && (
            <Link
              to="/daily?frei"
              className="rounded-lg border border-line px-4 py-2 hover:border-phosphor-dim"
            >
              {t('learn.daily.titleFree')}
            </Link>
          )}
        </div>
      </div>
    )
  }

  const item = queue[step]
  const drill = drills[step]
  const firstCount = queue.filter((q) => q.kind !== 'again').length
  const answered = answers[step] !== undefined
  const lesson = lessonOfDrill(content, item.id)
  // Modul per Einstufung oder Prüfung erledigt: Die Lektion dazu hat man vielleicht nie gesehen. Neue Karten kommen nur
  // aus gespielten Lektionen (`seenDrills`); hier landet, was schon eine Karte hat – etwa aus der Einstufung
  const unplayed = lesson && fromUnplayedLesson(content, progress, item.id)

  const onAnswered = (correct: boolean) => {
    setAnswers((a) => ({ ...a, [step]: correct }))
    // Falsch beantwortet: am Ende noch einmal (nur einmal, und nur beim ersten Versuch)
    if (!correct && item.kind !== 'again')
      setQueue((q) => [...q, { id: item.id, kind: 'again', seed: item.seed }])
  }

  const finish = () => {
    const now = new Date()
    const first = queue.map((q, i) => ({ q, i })).filter(({ q }) => q.kind !== 'again')
    const correct = first.filter(({ i }) => answers[i]).length
    // XP und Wiederholungskarten: Nur der Funk-Drill des Tages plant und gibt die vollen XP; freies Training und
    // Nacharbeiten geben XP_PER_FREE und lassen die Karten in Ruhe (siehe Kopf der Datei)
    const xp = correct * (mode === 'daily' ? XP_PER_CORRECT : XP_PER_FREE)
    const p = useApp.getState().progress
    const reviewed =
      mode === 'daily'
        ? applyReviews(
            p,
            first.map(({ q, i }) => ({ drillId: q.id, correct: !!answers[i] })),
            now,
          )
        : p
    const daily = streakCounts ? markDailyDone(p.daily, now) : p.daily
    // Beim ersten Versuch richtig: von der Liste „Zum Nacharbeiten“ – in jeder Art des Drills
    const cleared = applyMistakes(
      reviewed,
      { correct: first.filter(({ i }) => answers[i]).map(({ q }) => q.id) },
      now,
    )
    const next = { ...cleared, xp: cleared.xp + xp, daily }
    setProgress(next)
    // Nur Karten, die im Tagesplan vorkommen können – nicht die entfernter Übungen oder solcher, die nicht zum Profil passen
    const nextDue = nextReviewDue(content, next, run.profile, now)
    const left = mode === 'mistakes' ? openMistakes(content, next, run.profile).length : undefined
    setOutcome({
      correct,
      total: first.length,
      xp,
      streak: currentStreak(daily, now),
      best: daily.best,
      nextDue,
      left,
      rankNews: rankNoticeChanged(content, p, next),
    })
    window.scrollTo({ top: 0 })
  }

  const tag = t(
    (
      {
        new: 'learn.daily.tagNew',
        due: 'learn.daily.tagDue',
        again: 'learn.daily.tagAgain',
        free: 'learn.daily.tagFree',
        mistake: 'learn.daily.tagMistake',
      } as const
    )[item.kind],
  )
  const again = queue.length - firstCount
  return (
    <RunContext.Provider value={run}>
      <StepHeader
        title={t(TITLE[mode])}
        sub={
          mode === 'mistakes'
            ? t('learn.daily.headerMistakes', firstCount, again)
            : t('learn.daily.header', firstCount, again, currentStreak(progress.daily, new Date()))
        }
        step={step}
        total={queue.length}
        onExit={() => navigate(mode === 'mistakes' ? MISTAKES_PATH : '/')}
      />
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span
          className={`rounded border px-1.5 py-0.5 ${item.kind === 'again' ? 'border-amber-hud/50 text-amber-hud' : 'border-line'}`}
        >
          {tag}
        </span>
        {lesson && <span>{t('learn.daily.fromLesson', lesson)}</span>}
        {unplayed && (
          <span className="rounded border border-amber-hud/40 px-1.5 py-0.5 text-amber-hud/90">
            {t('learn.daily.lessonUnplayed')}
          </span>
        )}
      </div>
      {/* Aus einer Lektion, die man nie gespielt hat (Modul per Einstufung oder Prüfung erledigt): die Erklärung vorweg */}
      {unplayed && !answered && drill?.explain && (
        <details
          key={`erklaerung-${step}`}
          className="mb-2 rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm"
        >
          <summary className="cursor-pointer text-muted hover:text-text">
            {t('learn.daily.explainFirst')}
          </summary>
          <div className="mt-1.5">
            <InlineMarkdown text={drill.explain} />
          </div>
        </details>
      )}
      <div key={`${seed}-${step}`} className="rounded-xl border border-line bg-panel p-5">
        {drill ? (
          <DrillView drill={drill} onAnswered={onAnswered} />
        ) : (
          <p className="text-muted">{t('learn.daily.drillMissing', item.id)}</p>
        )}
      </div>
      <RefTag
        parts={[
          mode === 'daily' ? t('learn.daily.ref') : t(TITLE[mode]),
          `${step + 1}/${queue.length}`,
          item.id,
        ]}
        seed={seed}
      />
      <StepFooter
        canBack={false}
        canNext={answered || !drill}
        last={step === queue.length - 1}
        onBack={() => undefined}
        onNext={() => {
          if (step === queue.length - 1) finish()
          else {
            setStep(step + 1)
            window.scrollTo({ top: 0 })
          }
        }}
        hint={!answered && drill ? t('learn.hint.solveDrill') : undefined}
      />
    </RunContext.Provider>
  )
}
