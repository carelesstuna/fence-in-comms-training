/**
 * Fortschritt: Abzeichen, Lektionen und XP, Zum Nacharbeiten (Verweis auf die Liste), Einstufung und Abkürzungen,
 * Fortschritt sichern oder übertragen und zurücksetzen. Die Einstellungen (Flugprofil, Hören, Sprechen) stehen auf einer
 * eigenen Seite.
 */
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import { t } from '../../core/i18n'
import { mirrorLocation } from '../../platform/desktop'
import { useApp } from '../../state/store'
import { openMistakes, openScenarioMistakes } from '../../core/progress/mistakes'
import { rich } from '../../ui/rich'
import { content } from '../../ui/run'
import { AchievementList } from '../../components/Achievements'
import { FastTrackSection } from '../path/FastTrackSection'
import { ProgressTransfer } from './ProgressTransfer'
import { MISTAKES_PATH } from '../mistakes/links'

export function ProgressPage() {
  const resetAll = useApp((s) => s.resetAll)
  const progress = useApp((s) => s.progress)
  // Nur was die Liste filtert – Änderungen an Hören oder Sprechen rendern die Seite nicht neu
  const profile = useApp(
    useShallow((s) => ({ sims: s.profile.sims, aircraft: s.profile.aircraft })),
  )
  const mistakes = openMistakes(content, progress, profile).length
  // Schritte aus Checkride-Lektionen stehen auf derselben Liste
  const steps = openScenarioMistakes(content, progress, profile).length
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const [mirror, setMirror] = useState<string | null>(null)
  useEffect(() => {
    void mirrorLocation().then(setMirror)
  }, [])
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">{t('settings.progress.title')}</h1>
      <section className="rounded-xl border border-line bg-panel p-5">
        <h2 className="mb-1 font-semibold">{t('settings.progress.statusHeading')}</h2>
        <p className="text-sm text-muted">
          {t('settings.progress.summary', Object.keys(progress.lessons).length, progress.xp)}{' '}
          {mirror
            ? rich(t('settings.progress.mirror'), {
                path: () => <span className="font-mono text-xs break-all">{mirror}</span>,
              })
            : t('settings.progress.browserOnly')}
        </p>
      </section>
      <section id="nacharbeiten" className="rounded-xl border border-line bg-panel p-5">
        <h2 className="mb-1 font-semibold">{t('settings.progress.mistakesHeading')}</h2>
        <p className="text-sm text-muted">
          {mistakes + steps > 0
            ? t('settings.progress.mistakesOpen', mistakes, steps)
            : t('settings.progress.mistakesNone')}
        </p>
        {mistakes + steps > 0 && (
          <Link
            to={MISTAKES_PATH}
            className="mt-3 inline-block rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim"
          >
            {t('settings.progress.mistakesLink')}
          </Link>
        )}
      </section>
      <section id="abzeichen" className="rounded-xl border border-line bg-panel p-5">
        <AchievementList />
      </section>
      <FastTrackSection />
      <ProgressTransfer />
      <section className="rounded-xl border border-red-400/20 bg-panel p-5">
        <h2 className="mb-1 font-semibold">{t('settings.progress.resetHeading')}</h2>
        <p className="text-sm text-muted">{t('settings.progress.resetText')}</p>
        {!confirm ? (
          <button
            onClick={() => setConfirm(true)}
            className="mt-3 rounded-lg border border-red-400/40 px-3 py-1.5 text-sm text-red-300 hover:bg-red-500/10"
          >
            {t('settings.progress.resetButton')}
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm">{t('settings.progress.resetConfirm')}</span>
            <button
              onClick={() => {
                resetAll()
                navigate('/start')
              }}
              className="rounded-lg bg-red-500/80 px-3 py-1.5 text-sm font-semibold text-white"
            >
              {t('settings.progress.resetYes')}
            </button>
            <button
              onClick={() => setConfirm(false)}
              className="rounded-lg border border-line px-3 py-1.5 text-sm"
            >
              {t('common.cancel')}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
