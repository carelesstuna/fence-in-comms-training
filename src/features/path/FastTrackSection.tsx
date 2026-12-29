/**
 * Abschnitt „Weg für Erfahrene“ auf der Seite Fortschritt: Einstufungstests jederzeit und Freischaltungen. Der
 * Kompaktmodus steht in den Einstellungen (Anzeige), hier nur ein Verweis.
 */
import { Link } from 'react-router'
import {
  doneVia,
  isModuleSkipped,
  isModuleStarted,
  isOpenedBySkip,
  moduleState,
  openedBy,
  placeableModules,
  recommendedAfterLabel,
  relockModule,
  requiredLessons,
} from '../../core/progress/progress'
import { t } from '../../core/i18n'
import { useApp } from '../../state/store'
import { content } from '../../ui/run'
import { rich } from '../../ui/rich'

const DATE = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' })
const pct = (x: number) => Math.round(x * 100)

export function FastTrackSection() {
  const progress = useApp((s) => s.progress)
  const setProgress = useApp((s) => s.setProgress)
  // Module mit Einstufungstest und alle, die nur dank einer Freischaltung offen sind – selbst freigeschaltete zum
  // Zurücknehmen, von der Umstellung des Lehrplans geöffnete nur mit Hinweis
  const placeable = placeableModules(content)
  const modules = content.curriculum.modules.filter(
    (m) => placeable.includes(m) || isOpenedBySkip(content, progress, m.id),
  )

  return (
    <section id="weg-fuer-erfahrene" className="rounded-xl border border-line bg-panel p-5">
      <h2 className="mb-1 font-semibold">{t('learn.fastTrack.title')}</h2>
      <p className="mb-3 text-sm text-muted">{t('learn.fastTrack.intro')}</p>
      <ul className="divide-y divide-line/60">
        {modules.map((m) => {
          const state = moduleState(content, progress, m.id)
          const r = progress.placements?.[m.id]
          const opened = openedBy(content, progress, m.id)
          let status: string
          if (r?.passed)
            status = t(
              'learn.fastTrack.passed',
              r.passedAt ? DATE.format(new Date(r.passedAt)) : null,
              pct(r.bestScore ?? r.score),
            )
          else if (r) status = t('learn.fastTrack.notPassed', pct(r.score), r.attempts ?? 0)
          else if (state === 'done')
            status =
              doneVia(content, m, progress) === 'exam'
                ? t('learn.fastTrack.doneByExam')
                : m.building
                  ? t('learn.fastTrack.doneBuilding', t('drills.path.buildingDone'))
                  : t('learn.fastTrack.doneByLessons')
          else
            status = m.placement ? t('learn.fastTrack.noTestYet') : t('learn.fastTrack.noPlacement')
          // Begonnen, aber nicht erledigt: wie viele Pflichtlektionen gespielt sind – nie „übersprungen“
          const required = requiredLessons(content, m)
          const started =
            state === 'available' && isModuleStarted(m, progress)
              ? t(
                  'learn.fastTrack.started',
                  required.filter((id) => progress.lessons[id]).length,
                  required.length,
                )
              : ''
          const extra =
            state === 'locked'
              ? recommendedAfterLabel(content, m.id)
              : isModuleSkipped(content, progress, m.id)
                ? t('learn.fastTrack.skipped')
                : opened === 'skip'
                  ? t('learn.fastTrack.unlocked')
                  : opened === 'update'
                    ? t('drills.path.openedByUpdate')
                    : started
          return (
            <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">
                  {t('learn.fastTrack.moduleTitle', m.code, m.title)}
                </div>
                <div
                  className="text-xs text-muted"
                  title={opened === 'update' ? t('drills.path.openedByUpdateTitle') : undefined}
                >
                  {status}
                  {extra && ` · ${extra}`}
                </div>
              </div>
              {opened === 'skip' && (
                <button
                  onClick={() => setProgress(relockModule(progress, m.id))}
                  className="text-xs text-muted underline-offset-2 hover:text-text hover:underline"
                  title={t('learn.fastTrack.relockTitle')}
                >
                  {t('learn.fastTrack.relock')}
                </button>
              )}
              {m.placement && (
                <Link
                  to={`/placement/${m.id}`}
                  className="rounded-lg border border-line px-3 py-1 text-sm text-text hover:border-phosphor-dim"
                >
                  {r ? t('learn.fastTrack.repeatTest') : t('learn.fastTrack.startTest')}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-muted">{t('learn.fastTrack.skipNote')}</p>
      <p className="mt-2 text-xs text-muted">
        {rich(t('learn.fastTrack.compactNote'), {
          link: (text) => (
            <Link to="/einstellungen/anzeige" className="text-phosphor hover:underline">
              {text}
            </Link>
          ),
        })}
      </p>
    </section>
  )
}
