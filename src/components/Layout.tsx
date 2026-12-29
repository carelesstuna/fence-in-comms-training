import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { t } from '../core/i18n'
import { useApp } from '../state/store'
import { newerStoredState } from '../state/persisted'
import { rankFor, rankNotice } from '../core/progress/progress'
import { currentStreak } from '../core/progress/review'
import { AchievementToasts } from './Achievements'
import { content } from '../ui/run'
import { rich } from '../ui/rich'
import { useStepKeys } from '../ui/step-keys'

/** Rangname im Satz. */
const rank = (s: string) => <span className="text-text">{s}</span>

/**
 * Dienstgrad und XP. `notice`: den Hinweis zum Checkride des nächsten Rangs zeigen – in Debriefings nur, wenn er durch
 * den Durchgang neu ist oder sich geändert hat (`rankNoticeChanged`), auf dem Ausbildungsweg immer.
 */
export function RankBar({
  compact = false,
  notice: showNotice = true,
}: {
  compact?: boolean
  notice?: boolean
}) {
  const p = useApp((s) => s.progress)
  const xp = p.xp
  const { current, next, progress, checkrideDue } = rankFor(content, p)
  // „Jetzt fehlt nur noch der Checkride“ nur, wenn er wirklich offen ist – sonst sagen, was fehlt
  const notice = showNotice ? rankNotice(content, p) : null
  if (compact) {
    const streak = currentStreak(p.daily, new Date())
    return (
      <div className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-xs whitespace-nowrap">
        {streak > 0 && (
          <span className="text-amber-hud" title={t('app.rank.streak', streak)}>
            🔥 {streak}
          </span>
        )}
        <span className="font-semibold text-amber-hud">{current.name}</span>
        <span className="font-mono text-muted">{t('app.rank.xp', xp)}</span>
      </div>
    )
  }
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
            {t('app.rank.heading')}
          </div>
          <div className="text-xl font-semibold text-amber-hud">{current.name}</div>
        </div>
        <div className="text-right font-mono text-sm text-muted">
          <div>
            {t('app.rank.xp', xp)}
            {next && !checkrideDue && <span> / {next.xp}</span>}
          </div>
          {content.achievements.length > 0 && (
            <Link
              to="/fortschritt#abzeichen"
              className="text-xs hover:text-amber-hud"
              title={t('app.rank.achievementsTitle')}
            >
              🏅{' '}
              {
                Object.keys(p.achievements ?? {}).filter((id) =>
                  content.achievements.some((a) => a.id === id),
                ).length
              }
              /{content.achievements.length}
            </Link>
          )}
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full bg-amber-hud transition-all"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
      <p className="mt-2 text-sm text-muted">
        {current.description}
        {next && !checkrideDue && (
          <> {rich(t('app.rank.next', next.name, !!next.checkride), { rank })}</>
        )}
        {notice?.kind === 'ready' && (
          <>
            {' '}
            {rich(t('app.rank.ready', notice.rank.name), {
              rank,
              link: (s) => (
                <Link
                  to={`/checkride/${notice.rank.id}`}
                  className="text-amber-hud underline-offset-2 hover:underline"
                >
                  {s}
                </Link>
              ),
            })}
          </>
        )}
        {notice?.kind === 'missing' && (
          <> {rich(t('app.rank.missing', notice.rank.name, notice.missing), { rank })}</>
        )}
      </p>
    </div>
  )
}

/**
 * Inhaltsbreite: wächst stufenlos mit dem Fenster – 80 % der Fensterbreite, mindestens 56rem (896 px), höchstens
 * 96rem (1536 px). Stufen an festen Fensterbreiten griffen bei Windows-Skalierung (150–200 % auf großen Bildschirmen)
 * kaum, weil die Breite in CSS-Pixeln gemessen wird. Die volle Breite großer Bildschirme bleibt bewusst ungenutzt.
 * Kopfzeile und Inhalt teilen sich denselben Wert, damit beide bündig bleiben. Fließtext begrenzt index.css (.md)
 * zusätzlich auf eine gut lesbare Zeilenlänge.
 */
const CONTENT_WIDTH = 'max-w-[clamp(56rem,80vw,96rem)]'

export function Layout({ children }: { children: ReactNode }) {
  // Enter / → = Weiter, ← = Zurück auf allen Seiten mit Schritten
  useStepKeys()
  const nav = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-2.5 py-1.5 text-sm transition ${isActive ? 'bg-phosphor/10 text-phosphor' : 'text-muted hover:text-text'}`
  // Schmale Fenster (oder starker Zoom): Kopfzeile und Navigation brechen um statt quer zu scrollen; der Dienstgrad
  // fällt unter 30rem weg (er steht auch auf dem Ausbildungsweg und unter Fortschritt).
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-ink/85 backdrop-blur">
        <div
          className={`mx-auto flex ${CONTENT_WIDTH} flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5`}
        >
          <Link to="/" className="flex items-center gap-2" aria-label={t('app.nav.homeLabel')}>
            <img src="/icon.svg" alt="" className="h-7 w-7" />
            <span className="hidden font-mono text-sm font-semibold tracking-[0.14em] whitespace-nowrap text-phosphor md:inline">
              {'FENCE IN COMMS TRAINING'}
            </span>
          </Link>
          <nav
            className="flex min-w-0 flex-1 flex-wrap gap-1 sm:ml-2"
            aria-label={t('app.nav.label')}
          >
            <NavLink to="/" end className={nav}>
              {t('app.nav.training')}
            </NavLink>
            <NavLink to="/hangar" className={nav}>
              {t('app.nav.hangar')}
            </NavLink>
            <NavLink to="/glossary" className={nav}>
              {t('app.nav.glossary')}
            </NavLink>
            <NavLink to="/fortschritt" className={nav}>
              {t('app.nav.progress')}
            </NavLink>
            <NavLink to="/einstellungen" className={nav} title={t('app.nav.settings')}>
              <span aria-hidden="true">⚙</span>
              <span className="sr-only sm:not-sr-only sm:ml-1">{t('app.nav.settings')}</span>
            </NavLink>
          </nav>
          <div className="ml-auto hidden min-[30rem]:block">
            <RankBar compact />
          </div>
        </div>
      </header>
      <NewerStateNote />
      <main className={`mx-auto ${CONTENT_WIDTH} px-4 py-6`}>{children}</main>
      <AchievementToasts />
    </div>
  )
}

/**
 * Hinweis auf jeder Seite, solange ein Stand aus einer neueren Version nur gelesen wird: Sonst gingen Fortschritte
 * unbemerkt verloren. Entscheiden lässt es sich unter Fortschritt → Fortschritt sichern.
 */
function NewerStateNote() {
  // Ändert sich nur beim Einlesen, Zurücksetzen oder „weiterspeichern“; dabei rendert die App ohnehin neu
  useApp((s) => s.progress)
  const newer = newerStoredState()
  if (!newer) return null
  return (
    <div className={`mx-auto ${CONTENT_WIDTH} px-4 pt-4`}>
      <p
        role="status"
        className="rounded-lg border border-amber-hud/40 bg-amber-hud/5 px-3 py-2 text-sm"
      >
        {rich(t('app.newerState.note', newer.appVersion), {
          link: (s) => (
            <Link to="/fortschritt" className="text-phosphor underline">
              {s}
            </Link>
          ),
        })}
      </p>
    </div>
  )
}
