/**
 * Zum Nacharbeiten (#/nacharbeiten): Übungen, die falsch waren, bis sie einmal richtig beantwortet sind – je mit
 * „Erklärung ansehen“ (Lektion bei der Erklärung vor der Übung) und „Üben“ (nur diese Übung, neu gewürfelt), dazu
 * „Alle üben“ und unauffällig „Entfernen“ (von Hand von der Liste nehmen). Was auf die Liste kommt und wann es
 * herunterfällt, regelt `core/progress/mistakes.ts`.
 */
import { useMemo } from 'react'
import { Link } from 'react-router'
import { resolveDrill } from '../../core/drills/resolve'
import { lessonState } from '../../core/progress/progress'
import { openMistakes, removeMistake, type OpenMistake } from '../../core/progress/mistakes'
import { useApp } from '../../state/store'
import { content, useRun } from '../../ui/run'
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

function MistakeItem({ m }: { m: OpenMistake }) {
  const run = useRun()
  const progress = useApp((s) => s.progress)
  const setProgress = useApp((s) => s.setProgress)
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
        {lesson ? `${module ? `Modul ${module.code} · ` : ''}${lesson.title}` : 'Ohne Lektion'}
        {date && ` · falsch am ${date}`}
      </div>
      {drill ? <TaskLine drill={drill} /> : <span className="text-muted">Übung „{m.drillId}“</span>}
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
            {inLesson ? 'Erklärung ansehen' : 'Zur Lektion'}
          </Link>
        )}
        {lesson && !open && (
          <span className="text-sm text-muted">
            Erklärt in der Lektion (öffnet sich mit dem Modul).
          </span>
        )}
        <Link to={practiceMistakesUrl([m.drillId])} className={ACTION}>
          Üben
        </Link>
        <RefTag
          parts={['Nacharbeiten', m.lessonId, m.drillId]}
          seed={run.seed}
          className="ml-auto"
        />
        {/* Ohne Rückfrage: Ein neuer Fehler bringt die Übung wieder auf die Liste */}
        <button
          type="button"
          onClick={() => setProgress(removeMistake(useApp.getState().progress, m.drillId))}
          title="Von der Liste nehmen"
          aria-label="Von der Liste nehmen"
          className="rounded px-1.5 py-0.5 text-xs text-muted/70 hover:text-text"
        >
          Entfernen
        </button>
      </div>
    </li>
  )
}

export function MistakesPage() {
  const progress = useApp((s) => s.progress)
  const run = useRun()
  const items = openMistakes(content, progress, run.profile)
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">Zum Nacharbeiten</h1>
      <section className="rounded-xl border border-line bg-panel p-5">
        <p className="text-sm text-muted">
          Übungen, die in einer Lektion falsch waren (oder in einer bestandenen Einstufung bzw.
          Modulprüfung). Sie bleiben hier, bis du sie einmal richtig hast – egal wo: in einer
          Lektion, im Funk-Drill, im freien Training oder hier. Geübt wird jedes Mal neu gewürfelt;
          dein Wiederholungsplan und deine Serie bleiben, wie sie sind.
        </p>
        {items.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link
              to={practiceMistakesUrl()}
              className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink"
            >
              Alle üben ({items.length})
            </Link>
          </div>
        ) : (
          <p className="mt-3 text-sm">
            Gerade ist nichts offen.{' '}
            <Link to="/" className="text-phosphor underline-offset-2 hover:underline">
              Zum Ausbildungsweg
            </Link>
          </p>
        )}
      </section>
      {items.length > 0 && (
        <section className="rounded-xl border border-line bg-panel p-5">
          <h2 className="mb-3 font-semibold">Offen ({items.length})</h2>
          <ul className="space-y-3">
            {items.map((m) => (
              <MistakeItem key={m.drillId} m={m} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
