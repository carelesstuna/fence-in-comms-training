import { Link } from 'react-router'
import type { Module, ModuleGroup, RequiredFor } from '../../core/content/schema'
import {
  checkridesRequiring,
  checkrideStatus,
  doneVia,
  isModuleSkipped,
  isModuleStarted,
  learningPathStatus,
  lessonCheckrideOpen,
  lessonDuty,
  lessonState,
  moduleState,
  nextLesson,
  openedBy,
  profileLessons,
  rankFor,
  recommendedAfter,
  recommendedAfterLabel,
  showLearningPath,
  type ModuleState,
} from '../../core/progress/progress'
import { hasExam } from '../../core/progress/exam'
import { t, type MessageKey } from '../../core/i18n'
import { currentStreak, dailyPlan, doneToday, formatDue } from '../../core/progress/review'
import { openMistakes, openScenarioMistakes } from '../../core/progress/mistakes'
import { MISTAKES_PATH, practiceMistakesUrl } from '../mistakes/links'
import { useApp } from '../../state/store'
import { content } from '../../ui/run'
import { aircraftLabel } from '../../core/content/aircraft'
import { RankBar } from '../../components/Layout'
import { SkipToModule } from './SkipToModule'
import { moduleHeadingId } from './skip'

/** Etikett je Zustand; ein noch nicht offenes Modul heißt nicht „gesperrt“, sondern sagt, wonach es empfohlen ist. */
const STATE_BADGE = {
  planned: ['learn.path.statePlanned', 'text-muted border-line'],
  available: ['learn.path.stateAvailable', 'text-phosphor border-phosphor/50'],
  done: ['learn.path.stateDone', 'text-amber-hud border-amber-hud/50'],
} as const satisfies Record<Exclude<ModuleState, 'locked'>, readonly [MessageKey, string]>

/** Empfohlener Pfad für den Anfang (`paths` im Lehrplan), oben auf dem Ausbildungsweg. */
const FIRST_PATH = 'erster-serverabend'

/** Ungefähre Dauer einer Lektion, sichtbar neben dem Titel. */
const minutesText = (minutes: number | undefined) =>
  minutes ? t('learn.path.minutes', minutes) : ''

const TAG = 'rounded border px-1.5 py-0.5 text-xs'

/** Für wen eine Lektion mit `requiredFor` Pflicht ist – für die Hinweise an optionalen Lektionen. */
const REQUIRED_FOR_LABEL = { jets: 'learn.path.requiredForJets' } as const satisfies Record<
  RequiredFor,
  MessageKey
>

/** Die vier Abschnitte des Ausbildungswegs. */
const SECTIONS = [
  { group: 'core', titleKey: 'learn.path.coreTitle', introKey: 'learn.path.coreIntro' },
  { group: 'extra', titleKey: 'learn.path.extraTitle', introKey: 'learn.path.extraIntro' },
  { group: 'ops', titleKey: 'learn.path.opsTitle', introKey: 'learn.path.opsIntro' },
  { group: 'final', titleKey: 'learn.path.finalTitle', introKey: 'learn.path.finalIntro' },
] as const satisfies readonly { group: ModuleGroup; titleKey: MessageKey; introKey: MessageKey }[]

/**
 * Hinweis an einem Modul, das noch nicht offen ist: wonach es empfohlen ist und wie es sich trotzdem gleich öffnen lässt
 * – ohne Warnton, gesperrt ist nichts endgültig.
 */
function recommendedText(m: Module): string {
  const req = recommendedAfter(content, m.id)
  return t(
    'learn.path.recommendedHint',
    req.map((x) => x.code),
    m.code,
    !!m.placement,
  )
}

/**
 * Wann ein übersprungenes Modul als erledigt zählt – nur mit den Wegen, die es hat (Einstufung und Modulprüfung stehen
 * nicht an jedem Modul). Lektionen nur für bestimmte Flugzeuge (`requiredFor`) zählen dafür nie mit.
 */
function skippedText(m: Module): string {
  const special = [
    ...new Set(m.lessons.flatMap((id) => content.lessons.get(id)?.requiredFor ?? [])),
  ]
  return t(
    'learn.path.skippedHint',
    special.map((r) => t(REQUIRED_FOR_LABEL[r])),
    !!m.placement,
    hasExam(content, m.id),
  )
}

/** Hinweis, wenn ein Modul zu den Flugzeugen im Profil passt – damit man es findet. */
function aircraftTag(m: Module, profileAircraft: readonly string[]): string | null {
  if (m.group === 'core' || !profileAircraft.some((a) => m.aircraft.includes(a))) return null
  return t('learn.path.fitsAircraft')
}

/** Knopf zum Einstufungstest – Beschriftung je nach bisherigen Versuchen. */
function PlacementButton({ m, state }: { m: Module; state: ModuleState }) {
  const record = useApp((s) => s.progress.placements?.[m.id])
  if (!m.placement) return null
  if (state === 'done') {
    // Wer per Lektionen fertig ist, braucht keine Einstufung mehr – nachgeholt werden kann sie unter Fortschritt
    if (!record) return null
    return (
      <Link
        to={`/placement/${m.id}`}
        className="self-center px-1 text-sm text-muted underline-offset-2 hover:text-text hover:underline"
      >
        {t('learn.path.placementRepeat')}
      </Link>
    )
  }
  const last = record && !record.passed ? Math.round(record.score * 100) : null
  return (
    <Link
      to={`/placement/${m.id}`}
      className={`rounded-lg border px-3 py-1.5 text-sm ${state === 'locked' ? 'border-phosphor/50 text-phosphor hover:bg-phosphor/10' : 'border-line text-muted hover:text-text'}`}
    >
      {record ? t('learn.path.placementAgain', last) : t('learn.path.placementStart')}
    </Link>
  )
}

/** Knopf zur Modulprüfung: neue Fragen zu allen Lektionen, die Prüfung setzt das Modul auf „erledigt“. */
function ExamButton({
  m,
  state,
  lessonsDone,
}: {
  m: Module
  state: ModuleState
  lessonsDone: boolean
}) {
  const record = useApp((s) => s.progress.exams?.[m.id])
  if (!hasExam(content, m.id) || (state !== 'available' && state !== 'done')) return null
  if (record?.passed) {
    return (
      <Link
        to={`/exam/${m.id}`}
        className="self-center px-1 text-sm text-muted underline-offset-2 hover:text-text hover:underline"
      >
        {t('learn.path.examRepeat')}
      </Link>
    )
  }
  const last = record ? Math.round(record.score * 100) : null
  return (
    <Link
      to={`/exam/${m.id}`}
      title={t('learn.path.examTitle')}
      className={`rounded-lg border px-3 py-1.5 text-sm ${lessonsDone ? 'border-phosphor/50 text-phosphor hover:bg-phosphor/10' : 'border-line text-muted hover:text-text'}`}
    >
      {record ? t('learn.path.examAgain', last) : t('learn.path.examStart')}
    </Link>
  )
}

function ModuleCard({ m }: { m: Module }) {
  const progress = useApp((s) => s.progress)
  const profileAircraft = useApp((s) => s.profile.aircraft)
  const fitsAircraft = aircraftTag(m, profileAircraft)
  const state = moduleState(content, progress, m.id)
  // Im Aufbau und über die Lektionen erledigt: nur bis neue Lektionen dazukommen; noch nicht offen: wonach empfohlen
  const [badge, badgeCls] =
    state === 'locked'
      ? [recommendedAfterLabel(content, m.id), 'text-muted border-line']
      : state === 'done' && m.building && doneVia(content, m, progress) === 'lessons'
        ? [t('drills.path.buildingDone'), STATE_BADGE.done[1]]
        : [t(STATE_BADGE[state][0]), STATE_BADGE[state][1]]
  // Fortschritt zählt die Lektionen, die für dieses Profil Pflicht sind (mit Jet z. B. auch den Overhead), ohne Vertiefung
  const counted = profileLessons(content, m, profileAircraft)
  const doneCount = counted.filter((id) => progress.lessons[id]).length
  const placed = progress.placements?.[m.id]?.passed
  const examined = progress.exams?.[m.id]?.passed
  const skipped = isModuleSkipped(content, progress, m.id)
  // Begonnen, aber nicht erledigt: zeigt, wie viel gespielt ist – nie „übersprungen“
  const started = state === 'available' && isModuleStarted(m, progress)
  // Nur dank einer Freischaltung offen: selbst mit „Direkt zu …“ oder von der Umstellung auf den neuen Lehrplan
  const opened = skipped ? null : openedBy(content, progress, m.id)
  const next = nextLesson(content, progress, m.id, profileAircraft)
  const active = state === 'available' || state === 'done'
  // Für welchen noch offenen Checkride dieses Modul erledigt sein muss – passend zur Checkride-Karte – bzw. welche
  // seiner Lektionen der Checkride verlangt (die zählen auch nach Einstufung oder Prüfung erst, wenn sie gespielt sind)
  const rides =
    state === 'planned'
      ? []
      : checkridesRequiring(content, m.id).filter((r) => !progress.checkrides?.[r.id]?.passed)
  const checkrides =
    state === 'done' ? [] : rides.filter((r) => r.checkride?.requires.includes(m.id))
  const rideLessons = rides.flatMap((r) =>
    (r.checkride?.requires ?? [])
      .filter((id) => m.lessons.includes(id) && !progress.lessons[id])
      .map((id) => ({ rank: r, lessonId: id })),
  )
  return (
    <section className={`rounded-xl border bg-panel ${active ? 'border-line' : 'border-line/60'}`}>
      <div className="flex items-start gap-4 p-4">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border font-mono text-lg font-semibold ${state === 'done' ? 'border-amber-hud/60 text-amber-hud' : active ? 'border-phosphor/60 text-phosphor' : 'border-line text-muted'}`}
        >
          {m.code}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {/* Ziel des Fokus nach „Direkt zu Modul …“ (SkipToModule) */}
            <h3
              id={moduleHeadingId(m.id)}
              tabIndex={-1}
              className={`text-lg font-semibold outline-none ${active ? 'text-white' : 'text-white/70'}`}
            >
              {m.title}
            </h3>
            <span className={`${TAG} ${badgeCls}`}>{badge}</span>
            {m.building && state !== 'planned' && (
              <span
                className={`${TAG} border-line text-muted`}
                title={t('drills.path.buildingTitle')}
              >
                {t('learn.path.building')}
              </span>
            )}
            {placed && (
              <span className={`${TAG} border-amber-hud/40 text-amber-hud`}>
                {t('learn.path.placed')}
              </span>
            )}
            {examined && (
              <span className={`${TAG} border-amber-hud/40 text-amber-hud`}>
                {t('learn.path.examined')}
              </span>
            )}
            {skipped && (
              <span className={`${TAG} border-line text-muted`} title={skippedText(m)}>
                {t('learn.path.skipped')}
              </span>
            )}
            {started && counted.length > 0 && (
              <span className={`${TAG} border-line text-muted`}>
                {t('learn.path.playedCount', doneCount, counted.length)}
              </span>
            )}
            {opened === 'skip' && (
              <span className={`${TAG} border-line text-muted`}>{t('learn.path.unlocked')}</span>
            )}
            {opened === 'update' && (
              <span
                className={`${TAG} border-line text-muted`}
                title={t('drills.path.openedByUpdateTitle')}
              >
                {t('drills.path.openedByUpdate')}
              </span>
            )}
            {fitsAircraft && (
              <span className={`${TAG} border-violet-400/40 text-violet-200`}>{fitsAircraft}</span>
            )}
          </div>
          <p className="text-sm text-muted">{m.subtitle}</p>
          {state === 'locked' && <p className="mt-1 text-sm text-muted">{recommendedText(m)}</p>}
          {checkrides.length > 0 && (
            <p className="mt-1 text-sm text-amber-hud/90">
              {t(
                'learn.path.checkrideModuleRequirement',
                checkrides.map((r) => r.name),
              )}
            </p>
          )}
          {rideLessons.length > 0 && (
            <p className="mt-1 text-sm text-amber-hud/90">
              {t(
                'learn.path.checkrideLessonRequirement',
                [...new Set(rideLessons.map((x) => x.rank.name))],
                rideLessons.map((x) => content.lessons.get(x.lessonId)?.title ?? x.lessonId),
              )}
            </p>
          )}
          {m.lessons.length > 0 && active && (
            <>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full bg-phosphor"
                  style={{ width: `${counted.length ? (doneCount / counted.length) * 100 : 0}%` }}
                />
              </div>
              <ol className="mt-3 space-y-1">
                {m.lessons.map((id, i) => {
                  const l = content.lessons.get(id)
                  const ls = lessonState(content, progress, id)
                  const recommended = state !== 'done' && id === next
                  // Checkride gespielt, aber nach der Checkride-Regel nicht bestanden: offen, ohne ✓ – sperrt nichts
                  const rideOpen = lessonCheckrideOpen(progress, id)
                  const icon = ls === 'done' ? '✓' : rideOpen ? '↻' : recommended ? '▸' : '○'
                  const duty = lessonDuty(content, id, profileAircraft)
                  const dutyFor = l?.requiredFor ? t(REQUIRED_FOR_LABEL[l.requiredFor]) : ''
                  // Lektionen zur Vertiefung (`deepDive` im Lehrplan) heißen „Vertiefung“ statt „Pflicht für dein Flugzeug“;
                  // was sonst für sie gilt, entscheidet der Kern (`isDeepDive`, `lessonDuty` in core/progress/progress.ts)
                  const dutyTag =
                    duty === 'deepDive' ? (
                      <span
                        className={`${TAG} border-line font-normal text-muted`}
                        title={t('learn.path.deepDiveTitle')}
                      >
                        {t('learn.path.deepDiveLabel')}
                      </span>
                    ) : duty === 'aircraft' ? (
                      <span
                        className={`${TAG} border-violet-400/40 font-normal text-violet-200`}
                        title={t('learn.path.dutyAircraftTitle', dutyFor)}
                      >
                        {t('learn.path.dutyAircraft')}
                      </span>
                    ) : duty === 'optional' ? (
                      <span
                        className={`${TAG} border-line font-normal text-muted`}
                        title={t('learn.path.dutyOptionalTitle', dutyFor)}
                      >
                        {t('learn.path.dutyOptional')}
                      </span>
                    ) : null
                  return (
                    <li key={id}>
                      {ls === 'locked' ? (
                        <span className="flex items-center gap-2 py-1 text-sm text-muted">
                          <span className="w-4 text-center font-mono">·</span>
                          {i + 1}. {l?.title}
                          <span className="text-xs">{minutesText(l?.minutes)}</span>
                          {dutyTag}
                        </span>
                      ) : (
                        <Link
                          to={`/lesson/${id}`}
                          aria-current={recommended ? 'step' : undefined}
                          className={`group flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md py-1 text-sm hover:text-phosphor ${recommended ? 'font-semibold text-phosphor' : ''}`}
                        >
                          <span
                            aria-hidden
                            className={`w-4 text-center font-mono ${ls === 'done' ? 'text-amber-hud' : recommended ? 'text-phosphor' : 'text-muted'}`}
                          >
                            {icon}
                          </span>
                          {ls === 'done' && (
                            <span className="sr-only">{t('learn.path.doneSr')}</span>
                          )}
                          <span>
                            {i + 1}. {l?.title}
                          </span>
                          <span className="text-xs font-normal text-muted">
                            {minutesText(l?.minutes)}
                          </span>
                          {recommended && (
                            <span className={`${TAG} border-phosphor/50 font-normal text-phosphor`}>
                              {t('learn.path.recommended')}
                            </span>
                          )}
                          {rideOpen && (
                            <span
                              className={`${TAG} border-amber-hud/40 font-normal text-amber-hud/90`}
                              title={t('learn.path.rideOpenTitle')}
                            >
                              {t('learn.path.rideOpen')}
                            </span>
                          )}
                          {dutyTag}
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ol>
              {state === 'available' && doneCount < counted.length && m.lessons.length > 1 && (
                <p className="mt-1 text-xs text-muted">{t('learn.path.freeChoice')}</p>
              )}
            </>
          )}
          {state !== 'planned' && (
            <div className="mt-3 flex flex-wrap gap-2">
              {active && next && (
                <Link
                  to={`/lesson/${next}`}
                  className={
                    state === 'done'
                      ? 'rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim'
                      : 'rounded-lg bg-phosphor px-3 py-1.5 text-sm font-semibold text-ink'
                  }
                >
                  {state === 'done'
                    ? t('learn.path.refreshLesson', content.lessons.get(next)?.title ?? '')
                    : doneCount === 0
                      ? t('learn.path.startLesson', content.lessons.get(next)?.title ?? '')
                      : t('learn.path.continueLesson', content.lessons.get(next)?.title ?? '')}
                </Link>
              )}
              <PlacementButton m={m} state={state} />
              <ExamButton
                m={m}
                state={state}
                lessonsDone={counted.length > 0 && doneCount === counted.length}
              />
              <SkipToModule moduleId={m.id} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/**
 * Empfohlener Pfad für den Anfang („Mein erster Serverabend“, `paths` im Lehrplan): wenige Lektionen quer durch die
 * Module. Eine Empfehlung – gesperrt wird nichts, jede Lektion lässt sich direkt öffnen. Die Karte verschwindet, wenn
 * der Pfad nicht mehr passt (`showLearningPath`).
 */
function LearningPathCard({ pathId }: { pathId: string }) {
  const progress = useApp((s) => s.progress)
  const status = learningPathStatus(content, progress, pathId)
  if (!status || !showLearningPath(content, progress, pathId)) return null
  const { path, lessons, done, next, minutes } = status
  const nextTitle = next ? content.lessons.get(next)?.title : undefined
  return (
    <section
      aria-labelledby={`pfad-${path.id}`}
      className="rounded-xl border border-phosphor/40 bg-panel p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs tracking-[0.2em] text-phosphor uppercase">
          {t('learn.path.learningPathEyebrow')}
        </span>
        <h2 id={`pfad-${path.id}`} className="font-semibold text-white">
          {path.title}
        </h2>
        <span className={`${TAG} border-line text-muted`}>
          {t('learn.path.learningPathStatus', done.length, lessons.length, minutesText(minutes))}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">{path.summary}</p>
      <ol className="mt-3 space-y-1">
        {lessons.map((id, i) => {
          const l = content.lessons.get(id)
          const m = content.modules.get(l?.module ?? '')
          const isDone = done.includes(id)
          const isNext = id === next
          return (
            <li key={id}>
              <Link
                to={`/lesson/${id}`}
                aria-current={isNext ? 'step' : undefined}
                className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md py-1 text-sm hover:text-phosphor ${isNext ? 'font-semibold text-phosphor' : ''}`}
              >
                <span
                  aria-hidden
                  className={`w-4 text-center font-mono ${isDone ? 'text-amber-hud' : isNext ? 'text-phosphor' : 'text-muted'}`}
                >
                  {isDone ? '✓' : isNext ? '▸' : '○'}
                </span>
                {isDone && <span className="sr-only">{t('learn.path.doneSr')}</span>}
                <span>
                  {i + 1}. {l?.title}
                </span>
                <span className="text-xs font-normal text-muted">
                  {t(
                    'learn.path.learningPathLessonMeta',
                    minutesText(l?.minutes),
                    m ? m.code : null,
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-xs text-muted">{t('learn.path.learningPathNote')}</p>
      {next && (
        <div className="mt-3">
          <Link
            to={`/lesson/${next}`}
            className="inline-block rounded-lg bg-phosphor px-3 py-1.5 text-sm font-semibold text-ink"
          >
            {done.length
              ? t('learn.path.continueWith', nextTitle ?? '')
              : t('learn.path.startWith', nextTitle ?? '')}
          </Link>
        </div>
      )}
    </section>
  )
}

/** Funk-Drill des Tages – sobald es Übungen aus erledigten Lektionen gibt. */
function DailyCard() {
  const progress = useApp((s) => s.progress)
  const profile = useApp((s) => s.profile)
  const now = new Date()
  const plan = dailyPlan(content, progress, profile, now)
  if (plan.learned.length === 0) return null
  const streak = currentStreak(progress.daily, now)
  const done = doneToday(progress.daily, now)
  const open = plan.queue.length
  return (
    <section
      className={`rounded-xl border p-4 ${open && !done ? 'border-phosphor/50 bg-phosphor/5' : 'border-line bg-panel'}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs tracking-[0.2em] text-phosphor uppercase">
          {t('learn.path.dailyEyebrow')}
        </span>
        <h2 className="font-semibold text-white">{t('learn.path.dailyTitle')}</h2>
        {streak > 0 && (
          <span className="text-sm text-amber-hud">{t('learn.result.streak', streak)}</span>
        )}
        {done && (
          <span className="rounded border border-amber-hud/50 px-1.5 py-0.5 text-xs text-amber-hud">
            {t('learn.path.dailyDone')}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">
        {open > 0
          ? t('learn.path.dailyOpen', plan.due, plan.fresh, Math.max(2, Math.round(open / 2)))
          : t('learn.path.dailyNothingDue', plan.nextDue ? formatDue(plan.nextDue, now) : null)}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {open > 0 && (
          <Link
            to="/daily"
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${done ? 'border border-line text-text' : 'bg-phosphor text-ink'}`}
          >
            {done ? t('learn.path.dailyContinue', open) : t('learn.path.dailyStart')}
          </Link>
        )}
        <Link
          to="/daily?frei"
          className="rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim"
        >
          {t('learn.path.freeTraining')}
        </Link>
      </div>
    </section>
  )
}

/**
 * Zum Nacharbeiten: falsch beantwortete Übungen, bis sie einmal richtig sind, und fehlerhafte Schritte aus
 * Checkrides – nur, wenn etwas offen ist.
 */
function MistakesCard() {
  const progress = useApp((s) => s.progress)
  const profile = useApp((s) => s.profile)
  const open = openMistakes(content, progress, profile).length
  const steps = openScenarioMistakes(content, progress, profile).length
  if (open + steps === 0) return null
  return (
    <section className="rounded-xl border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs tracking-[0.2em] text-amber-hud uppercase">
          {t('learn.path.mistakesEyebrow')}
        </span>
        <h2 className="font-semibold text-white">{t('learn.path.mistakesTitle', open + steps)}</h2>
      </div>
      {open > 0 && (
        <p className="mt-1 text-sm text-muted">{t('learn.path.mistakesDrills', open)}</p>
      )}
      {steps > 0 && (
        <p className="mt-1 text-sm text-muted">{t('learn.path.mistakesSteps', steps)}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link
          to={MISTAKES_PATH}
          className="rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim"
        >
          {t('learn.path.mistakesList')}
        </Link>
        {open > 0 && (
          <Link
            to={practiceMistakesUrl()}
            className="rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim"
          >
            {t('learn.path.mistakesPracticeAll')}
          </Link>
        )}
      </div>
    </section>
  )
}

/** Der Checkride zum nächsten Rang – sobald es einen gibt. */
function CheckrideCard() {
  const progress = useApp((s) => s.progress)
  const { next } = rankFor(content, progress)
  if (!next?.checkride) return null
  const status = checkrideStatus(content, progress, next.id)
  if (!status || status.state === 'passed') return null
  const ready = status.state === 'available'
  const last = progress.checkrides?.[next.id]
  return (
    <section
      className={`rounded-xl border p-4 ${ready ? 'border-amber-hud/60 bg-amber-hud/5' : 'border-line bg-panel opacity-80'}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs tracking-[0.2em] text-amber-hud uppercase">
          {t('learn.path.checkrideEyebrow')}
        </span>
        <h2 className="font-semibold text-white">{t('learn.path.checkrideTitle', next.name)}</h2>
      </div>
      {/* Den ganzen Einsatz erst beschreiben, wenn er offen ist – vorher schreckt die Liste eher ab */}
      {ready && (
        <p className="mt-1 text-sm text-muted">
          {t(
            'learn.path.checkrideRules',
            content.scenarios.get(next.checkride.scenario)?.summary ?? '',
            Math.round(next.checkride.passScore * 100),
            !!next.checkride.noCritical,
          )}
        </p>
      )}
      {ready ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Link
            to={`/checkride/${next.id}`}
            className="rounded-lg bg-amber-hud px-3 py-1.5 text-sm font-semibold text-ink"
          >
            {last ? t('learn.path.checkrideRepeat') : t('learn.path.checkrideFly')}
          </Link>
          {last && (
            <span className="text-xs text-muted">
              {t('learn.path.checkrideAttempts', last.attempts, Math.round(last.bestScore * 100))}
            </span>
          )}
        </div>
      ) : (
        <p className="mt-2 text-sm">
          <span className="text-muted">{t('learn.path.checkrideMissing')}</span>
          {status.missing.join(' · ')}
        </p>
      )}
    </section>
  )
}

/** Kleine Kachel für ein Modul in Vorbereitung (außerhalb der Grundausbildung). */
function PlannedCard({ m }: { m: Module }) {
  const profileAircraft = useApp((s) => s.profile.aircraft)
  const fitsAircraft = aircraftTag(m, profileAircraft)
  return (
    <div className="rounded-xl border border-line/70 bg-panel p-4 opacity-80">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line font-mono font-semibold text-muted">
          {m.code}
        </span>
        <h3 className="font-semibold text-white">{m.title}</h3>
        {fitsAircraft && (
          <span className={`${TAG} border-violet-400/40 text-violet-200`}>{fitsAircraft}</span>
        )}
      </div>
      <p className="mt-2 text-sm text-muted">{m.subtitle}</p>
      {m.aircraft.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {m.aircraft.map((a) => (
            <span key={a} className="rounded bg-white/5 px-1.5 py-0.5 text-xs text-muted">
              {aircraftLabel(a, content.aircraftTypes)}
            </span>
          ))}
        </div>
      )}
      {/* plannedFor ist Projektplanung („Etappe 5“) und bleibt intern: Die Oberfläche nennt keine Termine */}
      <p className="mt-2 text-xs text-muted">{t('learn.path.planned')}</p>
    </div>
  )
}

export function PathPage() {
  const modules = content.curriculum.modules
  return (
    <div className="space-y-8">
      <h1 className="sr-only">{t('learn.path.title')}</h1>
      <div className="space-y-3">
        <RankBar />
        <LearningPathCard pathId={FIRST_PATH} />
        <DailyCard />
        <MistakesCard />
        <CheckrideCard />
      </div>
      {SECTIONS.map(({ group, titleKey, introKey }) => {
        const inGroup = modules.filter((m) => m.group === group)
        if (inGroup.length === 0) return null
        // Spielbare Module bekommen die volle Modulkarte, geplante außerhalb der Grundausbildung kleine Kacheln
        const cards = group === 'core' ? inGroup : inGroup.filter((m) => m.status === 'available')
        const tiles = group === 'core' ? [] : inGroup.filter((m) => m.status !== 'available')
        return (
          <div key={group}>
            <h2 className="mb-1 text-lg font-semibold">{t(titleKey)}</h2>
            <p className="mb-3 text-sm text-muted">{t(introKey)}</p>
            {cards.length > 0 && (
              <div className="mb-3 space-y-3">
                {cards.map((m) => (
                  <ModuleCard key={m.id} m={m} />
                ))}
              </div>
            )}
            {tiles.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {tiles.map((m) => (
                  <PlannedCard key={m.id} m={m} />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
