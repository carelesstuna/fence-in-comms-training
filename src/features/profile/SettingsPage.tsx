/**
 * Einstellungen in vier Reitern: Flugprofil (Sims, Flugzeuge, Rufzeichen, Phraseologie), Hören (Sprachausgabe,
 * Empfang), Sprechen (Mikrofon, Erkennung) und Anzeige (Schriftgröße, Animationen, Kompaktmodus, Aufwärmen und
 * Kurz-Check). Der Reiter steht in der Adresse: /einstellungen/hoeren – Links aus Inhalten prüft der Validator gegen
 * dieselben Reiter (`SETTINGS_TABS`). Unter allen Reitern: Demo-Modus (#/demo), Lizenzen und die Version der App.
 */
import { Link, useParams } from 'react-router'
import { t } from '../../core/i18n'
import { APP_VERSION } from '../../core/version'
import { CallsignFields, PhraseologyField, SimFields } from './ProfileFields'
import { SpeechSettings } from './SpeechSettings'
import { AudioSettings } from './AudioSettings'
import { DisplaySettings } from './DisplaySettings'

const TABS = [
  { id: 'flugprofil', labelKey: 'settings.tab.flightProfile' },
  { id: 'hoeren', labelKey: 'settings.tab.listen' },
  { id: 'sprechen', labelKey: 'settings.tab.speak' },
  { id: 'anzeige', labelKey: 'settings.tab.display' },
] as const
type Tab = (typeof TABS)[number]['id']

export function SettingsPage() {
  const { tab: raw } = useParams()
  const tab: Tab = TABS.some((x) => x.id === raw) ? (raw as Tab) : 'flugprofil'
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">{t('settings.page.title')}</h1>
      <nav
        className="flex flex-wrap gap-1 border-b border-line"
        aria-label={t('settings.page.tabsLabel')}
      >
        {TABS.map((x) => (
          <Link
            key={x.id}
            to={`/einstellungen/${x.id}`}
            aria-current={x.id === tab ? 'page' : undefined}
            className={`-mb-px rounded-t-md border px-3 py-1.5 text-sm ${
              x.id === tab
                ? 'border-line border-b-ink bg-panel text-phosphor'
                : 'border-transparent text-muted hover:text-text'
            }`}
          >
            {t(x.labelKey)}
          </Link>
        ))}
      </nav>
      {tab === 'flugprofil' && (
        <>
          <section
            className="rounded-xl border border-line bg-panel p-5"
            aria-labelledby="sims-flugzeuge"
          >
            <h2 id="sims-flugzeuge" className="mb-3 font-semibold">
              {t('settings.flightProfile.simsHeading')}
            </h2>
            <SimFields />
          </section>
          <section className="rounded-xl border border-line bg-panel p-5">
            <h2 className="mb-3 font-semibold">{t('settings.flightProfile.callsignHeading')}</h2>
            <CallsignFields />
          </section>
          <section id="phraseologie" className="rounded-xl border border-line bg-panel p-5">
            <h2 className="mb-3 font-semibold">{t('settings.flightProfile.phraseologyHeading')}</h2>
            <PhraseologyField />
          </section>
        </>
      )}
      {tab === 'hoeren' && <AudioSettings />}
      {tab === 'sprechen' && <SpeechSettings />}
      {tab === 'anzeige' && <DisplaySettings />}
      <section className="rounded-xl border border-line bg-panel p-5">
        <h2 className="mb-1 font-semibold">{t('settings.demo.heading')}</h2>
        <p className="mb-3 text-sm text-muted">{t('settings.demo.text')}</p>
        <Link
          to="/demo"
          className="inline-block rounded-lg border border-phosphor/50 px-3 py-1.5 text-sm text-phosphor hover:bg-phosphor/10"
        >
          {t('settings.demo.start')}
        </Link>
      </section>
      <p className="flex flex-wrap gap-x-3 text-sm text-muted">
        <Link to="/lizenzen" className="underline hover:text-text">
          {t('settings.page.licensesLink')}
        </Link>
        <span>{t('settings.page.version', APP_VERSION)}</span>
      </p>
    </div>
  )
}
