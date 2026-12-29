/**
 * Zum Nacharbeiten (#/nacharbeiten): Übungen, die falsch waren, bis sie einmal richtig beantwortet sind – je mit
 * „Erklärung ansehen“ (Lektion bei der Erklärung vor der Übung) und „Üben“ (nur diese Übung, neu gewürfelt), dazu
 * „Alle üben“ und unauffällig „Entfernen“ (von Hand von der Liste nehmen). Die Aufgabe ist zum Anzeigen neu gewürfelt;
 * darunter steht, was du beim letzten Mal eingegeben hast, mit der Musterlösung von damals. Fehlerhafte Schritte aus
 * Checkrides stehen in einem eigenen Abschnitt – ohne „Üben“, mit Erklärung und dem Weg zurück in die Lektion. Was auf
 * die Liste kommt und wann es herunterfällt, regelt `core/progress/mistakes.ts`.
 */
import { useMemo } from 'react'
import { Link } from 'react-router'
import { resolveDrill } from '../../core/drills/resolve'
import { t } from '../../core/i18n'
import { lessonState } from '../../core/progress/progress'
import {
  openMistakes,
  openScenarioMistakes,
  removeMistake,
  type OpenMistake,
  type OpenScenarioMistake,
} from '../../core/progress/mistakes'
import { useApp } from '../../state/store'
import { content, useRun } from '../../ui/run'
import { rich } from '../../ui/rich'
import { TaskLine } from '../../components/RadioFrame'
import { RefTag } from '../../components/RefTag'
import { explainUrl, practiceMistakesUrl } from './links'

const ACTION =
  'rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim'

function dateOf(iso: string): string | null {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' })
}

/** Was du beim letzten Mal eingegeben hast – mit der Musterlösung desselben Durchgangs. */
function LastAnswer({ answer, solution }: { answer: string; solution?: string }) {
  return (
    <div className="mt-1.5 space-y-0.5 rounded-md border border-line/60 px-2.5 py-1.5 text-sm">
      <div className="text-xs text-muted">{t('learn.mistakes.lastTime')}</div>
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

/** Entfernen ohne Rückfrage: Ein neuer Fehler bringt den Eintrag wieder auf die Liste. */
function RemoveButton({ id }: { id: string }) {
  const setProgress = useApp((s) => s.setProgress)
  return (
    <button
      type="button"
      onClick={() => setProgress(removeMistake(useApp.getState().progress, id))}
      title={t('learn.mistakes.removeTitle')}
      aria-label={t('learn.mistakes.removeTitle')}
      className="rounded px-1.5 py-0.5 text-xs text-muted/70 hover:text-text"
    >
      {t('learn.mistakes.remove')}
    </button>
  )
}

function MistakeItem({ m }: { m: OpenMistake }) {
  const run = useRun()
  const progress = useApp((s) => s.progress)
  // Neu gewürfelt, nur für die Anzeige der Aufgabe
  const drill = useMemo(() => {
    const d = content.drills.get(m.drillId)
    return d ? resolveDrill(d, run.envFor(`nacharbeiten/${m.drillId}`)) : null
  }, [m.drillId, run])
  const lesson = m.lessonId ? content.lessons.get(m.lessonId) : undefined
  const module = lesson ? content.modules.get(lesson.module) : undefined
  const open = !!lesson && lessonState(content, progress, lesson.id) !== 'locked'
  // Prüfungsfragen stehen in keiner Lektion: Dann gibt es nur die Lektion als Ganzes
  const inLesson = !!lesson?.steps.some((s) => s.kind === 'drill' && s.drillId === m.drillId)
  const date = dateOf(m.at)
  return (
    <li className="rounded-lg bg-black/20 px-3 py-2.5">
      <div className="text-xs text-muted">
        {lesson
          ? t('learn.mistakes.lessonLabel', lesson.title, module ? module.code : null)
          : t('learn.mistakes.noLesson')}
        {date && ` · ${t('learn.mistakes.wrongOn', date)}`}
      </div>
      {drill ? (
        <TaskLine drill={drill} />
      ) : (
        <span className="text-muted">{t('learn.mistakes.drillFallback', m.drillId)}</span>
      )}
      {m.answer !== undefined && <LastAnswer answer={m.answer} solution={m.solution} />}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {lesson && open && (
          <Link
            to={
              inLesson
                ? explainUrl(lesson.id, { kind: 'drill', id: m.drillId }, undefined, 'nacharbeiten')
                : `/lesson/${lesson.id}`
            }
            className={ACTION}
          >
            {inLesson ? t('learn.answer.explain') : t('learn.mistakes.toLesson')}
          </Link>
        )}
        {lesson && !open && (
          <span className="text-sm text-muted">{t('learn.mistakes.explainedLocked')}</span>
        )}
        <Link to={practiceMistakesUrl([m.drillId])} className={ACTION}>
          {t('learn.answer.practice')}
        </Link>
        <RefTag
          parts={[t('learn.mistakes.ref'), m.lessonId, m.drillId]}
          seed={run.seed}
          className="ml-auto"
        />
        <RemoveButton id={m.drillId} />
      </div>
    </li>
  )
}

/** Ein fehlerhafter Schritt aus einem Checkride: Abschnitt, Grund, deine Eingabe und die Musterlösung von damals. */
function ScenarioMistakeItem({ m }: { m: OpenScenarioMistake }) {
  const run = useRun()
  const progress = useApp((s) => s.progress)
  const lesson = content.lessons.get(m.lessonId)
  const module = lesson ? content.modules.get(lesson.module) : undefined
  const scenario = content.scenarios.get(m.scenarioId)
  const open = !!lesson && lessonState(content, progress, m.lessonId) !== 'locked'
  const date = dateOf(m.at)
  return (
    <li className="rounded-lg bg-black/20 px-3 py-2.5">
      <div className="text-xs text-muted">
        {lesson
          ? t('learn.mistakes.lessonLabel', lesson.title, module ? module.code : null)
          : m.lessonId}
        {date && ` · ${t('learn.mistakes.wrongOn', date)}`}
      </div>
      <div>
        <span className="text-muted">
          {t(
            'learn.answer.faultStage',
            m.step !== undefined ? m.step + 1 : null,
            m.stage || scenario?.title || '',
            !!m.reason,
          )}
        </span>
        {m.reason}
      </div>
      {m.answer !== undefined ? (
        <LastAnswer answer={m.answer} solution={m.solution} />
      ) : (
        m.solution && (
          <div className="mt-1 text-sm">
            <span className="text-muted">{t('learn.answer.shouldBe')}</span>
            <span lang="en" className="font-mono">
              {t('learn.answer.quoted', m.solution)}
            </span>
          </div>
        )
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {open && (
          <>
            <Link
              to={explainUrl(
                m.lessonId,
                { kind: 'scenario', id: m.scenarioId },
                undefined,
                'nacharbeiten',
              )}
              className={ACTION}
            >
              {t('learn.answer.explain')}
            </Link>
            <Link to={`/lesson/${m.lessonId}`} className={ACTION}>
              {t('learn.mistakes.retryCheckride')}
            </Link>
          </>
        )}
        <RefTag
          parts={[
            t('learn.mistakes.ref'),
            m.lessonId,
            m.scenarioId,
            m.step !== undefined && t('learn.mistakes.stepRef', m.step + 1),
          ]}
          seed={run.seed}
          className="ml-auto"
        />
        <RemoveButton id={m.key} />
      </div>
    </li>
  )
}

export function MistakesPage() {
  const progress = useApp((s) => s.progress)
  const run = useRun()
  const items = openMistakes(content, progress, run.profile)
  const steps = openScenarioMistakes(content, progress, run.profile)
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">{t('learn.mistakes.title')}</h1>
      <section className="rounded-xl border border-line bg-panel p-5">
        <p className="text-sm text-muted">{t('learn.mistakes.intro')}</p>
        {items.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link
              to={practiceMistakesUrl()}
              className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink"
            >
              {t('learn.mistakes.practiceAll', items.length)}
            </Link>
          </div>
        ) : steps.length > 0 ? null : (
          <p className="mt-3 text-sm">
            {rich(t('learn.mistakes.nothingOpen'), {
              link: (text) => (
                <Link to="/" className="text-phosphor underline-offset-2 hover:underline">
                  {text}
                </Link>
              ),
            })}
          </p>
        )}
      </section>
      {items.length > 0 && (
        <section className="rounded-xl border border-line bg-panel p-5">
          <h2 className="mb-3 font-semibold">{t('learn.mistakes.openHeading', items.length)}</h2>
          <ul className="space-y-3">
            {items.map((m) => (
              <MistakeItem key={m.drillId} m={m} />
            ))}
          </ul>
        </section>
      )}
      {steps.length > 0 && (
        <section className="rounded-xl border border-line bg-panel p-5">
          <h2 className="font-semibold">{t('learn.mistakes.fromCheckrides', steps.length)}</h2>
          <p className="mt-1 mb-3 text-sm text-muted">{t('learn.mistakes.fromCheckridesIntro')}</p>
          <ul className="space-y-3">
            {steps.map((m) => (
              <ScenarioMistakeItem key={m.key} m={m} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
