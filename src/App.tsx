import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import { contentResult } from './content'
import { rootFontSize } from './core/display'
import { t } from './core/i18n'
import { pageTitle, type TitleNames } from './core/page-title'
import { useApp } from './state/store'
import { watchOtherWindows } from './state/sync'
import { requestPersistentStorage } from './state/transfer'
import { content, makeRun, RunContext } from './ui/run'
import { rich } from './ui/rich'
import { ErrorBoundary } from './components/ErrorBoundary'
import { SpeechProvider } from './platform/SpeechProvider'
import { AudioProvider } from './platform/AudioProvider'
import { Layout } from './components/Layout'
import { PathPage } from './features/path/PathPage'
import { Onboarding } from './features/onboarding/Onboarding'
import { LessonPlayer } from './features/lesson/LessonPlayer'
import { PlacementTest } from './features/placement/PlacementTest'
import { HangarPage } from './features/hangar/HangarPage'
import { TopicPage, TopicsIndexPage } from './features/wissen/TopicPage'
import { ProgressPage } from './features/profile/ProgressPage'
import { SettingsPage } from './features/profile/SettingsPage'
import { DrillPreview } from './features/preview/DrillPreview'
import { ScenarioPage } from './features/preview/ScenarioPage'
import { CheckridePage } from './features/checkride/CheckridePage'
import { DailyDrillPage, MistakeDrillPage } from './features/daily/DailyDrill'
import { MistakesPage } from './features/mistakes/MistakesPage'
import { GlossaryPage } from './features/glossary/GlossaryPage'
import { DemoPage } from './features/demo/DemoPage'

function ContentErrors() {
  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="text-xl font-semibold text-red-300">{t('app.contentErrors.title')}</h1>
      <p className="mt-1 text-muted">
        {rich(t('app.contentErrors.hint'), { code: (s) => <code>{s}</code> })}
      </p>
      <ul className="mt-4 space-y-2 font-mono text-sm">
        {contentResult.errors.map((e, i) => (
          <li key={i} className="rounded bg-red-500/10 px-3 py-2">
            <div className="text-red-200">{e.file}</div>
            <div className="text-text">{e.message}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Home() {
  const onboarded = useApp((s) => s.onboarded)
  return onboarded ? <PathPage /> : <Navigate to="/start" replace />
}

/** Neue Seite beginnt oben – nicht mittendrin, wo die letzte aufgehört hat. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return null
}

/** Namen für Seitentitel aus den Inhalten (nur aufgerufen, wenn die Inhalte fehlerfrei geladen sind). */
const TITLE_NAMES: TitleNames = {
  lesson: (id) => content.lessons.get(id)?.title,
  module: (id) => content.modules.get(id)?.title,
  topic: (id) => content.topics.get(id)?.title,
  rank: (id) => content.curriculum.ranks.find((r) => r.id === id)?.name,
}

/** Seitentitel je Route, z. B. „Glossar – Fence In Comms Training“. */
function PageTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = pageTitle(pathname, TITLE_NAMES)
  }, [pathname])
  return null
}

/**
 * Darstellung aus dem Profil auf das ganze Dokument anwenden: Schriftgröße der Wurzel (alles in rem wächst mit) und
 * „Animationen aus“ (`data-motion` auf `html`, siehe index.css). Vor dem ersten Bild, damit nichts springt.
 */
function DisplaySettings() {
  const fontScale = useApp((s) => s.profile.fontScale)
  const reduceMotion = useApp((s) => s.profile.reduceMotion)
  useLayoutEffect(() => {
    document.documentElement.style.fontSize = rootFontSize(fontScale)
  }, [fontScale])
  useLayoutEffect(() => {
    if (reduceMotion) document.documentElement.dataset.motion = 'reduced'
    else delete document.documentElement.dataset.motion
  }, [reduceMotion])
  return null
}

/** Fehler auf einer Seite: Kopfzeile und Navigation bleiben, beim Seitenwechsel wird neu versucht. */
function PageBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  return (
    <ErrorBoundary resetKey={pathname} onHome={() => navigate('/')}>
      {children}
    </ErrorBoundary>
  )
}

/** Nur im Entwicklungsmodus: ein Fehler beim Würfeln (in useMemo), um die Fehlerseite zu prüfen. */
function CrashTest() {
  useMemo(() => {
    throw new Error('Testfehler beim Würfeln (nur im Entwicklungsmodus)')
  }, [])
  return null
}

/** Lizenzen (selten besucht, daher erst bei Bedarf geladen). */
const LicensesPage = lazy(() => import('./features/licenses/LicensesPage'))
/** Nur im Entwicklungsmodus: Aufnahmen für die Messreihe der Spracherkennung. */
const RecordingPage = import.meta.env.DEV
  ? lazy(() => import('./features/dev/RecordingPage'))
  : null

/** Die eigentliche App – erst gebaut, wenn die Inhalte fehlerfrei geladen sind. */
function Trainer() {
  // Nur was den Durchlauf bestimmt: Ändert sich anderes (z. B. jeder Schritt am Lautstärkeregler), rendert der Baum
  // nicht neu und das gewürfelte Rufzeichen bleibt. Hören und Sprechen liest niemand aus dem Standard-Durchlauf.
  const runFields = useApp(
    useShallow((s) => ({
      sims: s.profile.sims,
      aircraft: s.profile.aircraft,
      randomCallsign: s.profile.randomCallsign,
      callsignName: s.profile.callsignName,
      flightNum: s.profile.flightNum,
      phraseology: s.profile.phraseology,
      compact: s.profile.compact,
    })),
  )
  const onboarded = useApp((s) => s.onboarded)
  // Standard-Durchlauf für Seiten außerhalb von Lektionen (z. B. Hangar)
  const browseRun = useMemo(
    () => makeRun({ ...useApp.getState().profile, ...runFields }),
    [runFields],
  )
  // Abzeichen für Fortschritt nachtragen, der schon vor ihnen da war
  useEffect(() => {
    useApp.getState().refreshAchievements()
  }, [])
  // Zweites Fenster oder Tab (z. B. über „Mehr dazu“): dessen Änderungen übernehmen, statt sie später zu überschreiben
  useEffect(() => watchOtherWindows(), [])
  // Sobald es Fortschritt gibt: den Browser bitten, ihn nicht von selbst zu löschen
  useEffect(() => {
    if (onboarded) void requestPersistentStorage()
  }, [onboarded])
  return (
    <HashRouter>
      <ScrollToTop />
      <PageTitle />
      <RunContext.Provider value={browseRun}>
        <Layout>
          <PageBoundary>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/start" element={<Onboarding />} />
              <Route path="/lesson/:id" element={<LessonPlayer />} />
              <Route path="/placement/:moduleId" element={<PlacementTest />} />
              <Route path="/exam/:moduleId" element={<PlacementTest mode="exam" />} />
              <Route path="/hangar" element={<HangarPage />} />
              <Route path="/wissen" element={<TopicsIndexPage />} />
              <Route path="/wissen/:id" element={<TopicPage />} />
              <Route path="/fortschritt" element={<ProgressPage />} />
              <Route path="/einstellungen" element={<SettingsPage />} />
              <Route path="/einstellungen/:tab" element={<SettingsPage />} />
              {/* Früher eine Seite für alles – alte Links landen in den Einstellungen */}
              <Route path="/profile" element={<Navigate to="/einstellungen" replace />} />
              <Route path="/drill/:id" element={<DrillPreview />} />
              <Route path="/scenario/:id" element={<ScenarioPage />} />
              <Route path="/checkride/:rankId" element={<CheckridePage />} />
              <Route path="/daily" element={<DailyDrillPage />} />
              <Route path="/nacharbeiten" element={<MistakesPage />} />
              <Route path="/nacharbeiten/ueben" element={<MistakeDrillPage />} />
              <Route path="/glossary" element={<GlossaryPage />} />
              {/* Demo-Modus (aus den Einstellungen): alle Arten von Lernmaterial und Übungen, ohne Aufzeichnung */}
              <Route path="/demo/:step?" element={<DemoPage />} />
              <Route
                path="/lizenzen"
                element={
                  <Suspense fallback={<p className="p-6 text-muted">{t('app.loading')}</p>}>
                    <LicensesPage />
                  </Suspense>
                }
              />
              {import.meta.env.DEV && <Route path="/dev/fehler" element={<CrashTest />} />}
              {RecordingPage && (
                <Route
                  path="/dev/aufnahme"
                  element={
                    <Suspense fallback={<p className="p-6 text-muted">{t('app.loading')}</p>}>
                      <RecordingPage />
                    </Suspense>
                  }
                />
              )}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PageBoundary>
        </Layout>
      </RunContext.Provider>
    </HashRouter>
  )
}

export default function App() {
  // Erst die Inhalte prüfen, dann den Run bauen – sonst stürzt makeRun über fehlende Inhalte ab
  const contentOk = contentResult.errors.length === 0 && !!contentResult.index
  // Fängt Fehler außerhalb der Seiten ab (z. B. in der Kopfzeile)
  return (
    <>
      <DisplaySettings />
      <ErrorBoundary fullPage>
        {contentOk ? (
          <SpeechProvider>
            <AudioProvider>
              <Trainer />
            </AudioProvider>
          </SpeechProvider>
        ) : (
          <ContentErrors />
        )}
      </ErrorBoundary>
    </>
  )
}
