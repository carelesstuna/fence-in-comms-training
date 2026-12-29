/**
 * Lernziele einer Lektion: am Anfang als Liste, im Debriefing abgehakt (Bewertung in core/lessons/goals.ts).
 */
import type { LessonGoal } from '../core/content/schema'
import type { GoalResult, GoalStatus } from '../core/lessons/goals'
import { t, type MessageKey } from '../core/i18n'

/** Zeichen, Farbe und Wort je Stand im Debriefing. */
const GOAL_STATUS = {
  reached: { mark: '✓', className: 'text-emerald-300', labelKey: 'drills.goals.reached' },
  practice: { mark: '↻', className: 'text-amber-hud', labelKey: 'drills.goals.practice' },
  open: { mark: '–', className: 'text-muted', labelKey: 'drills.goals.open' },
} as const satisfies Record<GoalStatus, { mark: string; className: string; labelKey: MessageKey }>

/** Am Lektionsanfang: was du nach dieser Lektion kannst. */
export function LessonGoalsIntro({ goals }: { goals: readonly LessonGoal[] }) {
  if (!goals.length) return null
  return (
    <section
      aria-label={t('drills.goals.heading')}
      className="mb-5 rounded-xl border border-line bg-panel px-5 py-4"
    >
      <h2 className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
        {t('drills.goals.introHeading')}
      </h2>
      <ul className="mt-2 space-y-1">
        {goals.map((g, k) => (
          <li key={k} className="flex gap-2">
            <span aria-hidden className="text-phosphor">
              ◎
            </span>
            <span>{g.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Im Debriefing: jedes Ziel mit „erreicht“, „noch üben“ oder „diesmal nicht dabei“. */
export function LessonGoalsDebrief({ results }: { results: readonly GoalResult[] }) {
  if (!results.length) return null
  const open = results.some((r) => r.status === 'practice')
  return (
    <div className="rounded-xl border border-line bg-panel p-5">
      <h2 className="font-semibold">{t('drills.goals.heading')}</h2>
      <ul className="mt-3 space-y-2">
        {results.map((r, k) => {
          const s = GOAL_STATUS[r.status]
          return (
            <li key={k} className="flex gap-2">
              <span aria-hidden className={`w-4 shrink-0 text-center font-semibold ${s.className}`}>
                {s.mark}
              </span>
              <span>
                {r.text} <span className={`text-sm ${s.className}`}>– {t(s.labelKey)}</span>
              </span>
            </li>
          )
        })}
      </ul>
      {open && <p className="mt-3 text-sm text-muted">{t('drills.goals.practiceNote')}</p>}
    </div>
  )
}
