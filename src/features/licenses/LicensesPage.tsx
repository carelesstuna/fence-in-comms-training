/**
 * Lizenzen: Version und Updates, die eigene Lizenz und alle Drittbausteine. Die Liste entsteht beim Build
 * (scripts/license-plugin.ts) und liegt als `licenses.json` bzw. `LICENSES.txt` neben der App.
 */
import { useEffect, useState } from 'react'
import { TTS_LICENSES } from '../../platform/tts-config'
import { t } from '../../core/i18n'
import { APP_VERSION } from '../../core/version'
import { rich } from '../../ui/rich'
import { releaseLinks } from './release-info'

interface Entry {
  name: string
  version: string
  license: string
  url?: string
  text?: string
}

interface LicenseList {
  generated: string
  npm: Entry[]
  cargo: Entry[]
  /** Spracherkennung der Desktop-App (fehlt in älteren Listen). */
  asr?: Entry[]
  /** Daten aus fremden Quellen im Paket, z. B. das Teil-Lexikon der Sprachausgabe (fehlt in älteren Listen). */
  data?: Entry[]
}

/**
 * Installierte Version, „Nach Updates suchen“ und woher man die App lädt. Links mit target="_blank" öffnen in der
 * Desktop-App den Systembrowser (setupBlankLinks), im Browser einen neuen Tab.
 */
function UpdateSection() {
  const links = releaseLinks(APP_VERSION)
  const current = links.current
  const version = (s: string) => <span className="font-mono">{s}</span>
  return (
    <section className="space-y-2 rounded-xl border border-line bg-panel p-5 text-[0.95rem]">
      <h2 className="font-semibold">{t('settings.licenses.updatesHeading')}</h2>
      <p>
        {current
          ? rich(t('settings.licenses.installedWithChanges', APP_VERSION), {
              version,
              link: (s) => (
                <a
                  href={current}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2 hover:text-text"
                >
                  {s}
                </a>
              ),
            })
          : rich(t('settings.licenses.installed', APP_VERSION), { version })}
      </p>
      <p>
        <a
          href={links.latest}
          target="_blank"
          rel="noreferrer"
          className="inline-block rounded-lg border border-line px-3 py-1.5 text-sm hover:border-phosphor"
        >
          {t('settings.licenses.checkUpdates')}
        </a>{' '}
        <span className="text-sm text-muted">{t('settings.licenses.checkUpdatesNote')}</span>
      </p>
      <p className="text-sm text-muted">{t('settings.licenses.downloadSource')}</p>
    </section>
  )
}

function Table({ title, entries }: { title: string; entries: Entry[] }) {
  if (!entries.length) return null
  return (
    <section className="rounded-xl border border-line bg-panel p-5">
      <h2 className="mb-2 font-semibold">
        {title} <span className="text-sm font-normal text-muted">({entries.length})</span>
      </h2>
      <div className="max-h-96 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 pr-3 font-normal">{t('settings.licenses.colPackage')}</th>
              <th className="py-1 pr-3 font-normal">{t('settings.licenses.colVersion')}</th>
              <th className="py-1 pr-3 font-normal">{t('settings.licenses.colLicense')}</th>
              <th className="py-1 font-normal">{t('settings.licenses.colSource')}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={`${e.name}@${e.version}`} className="border-t border-line/50">
                <td className="py-1 pr-3 font-mono text-xs">{e.name}</td>
                <td className="py-1 pr-3 font-mono text-xs text-muted">{e.version}</td>
                <td className="py-1 pr-3">{e.license}</td>
                {/* Als Text, nicht als Link: In der Desktop-App würde ein Link das Fenster wegnavigieren */}
                <td className="py-1 font-mono text-xs break-all text-muted select-all">
                  {e.url ?? '–'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function LicensesPage() {
  const [list, setList] = useState<LicenseList | null>(null)
  const [missing, setMissing] = useState(false)
  const [fullText, setFullText] = useState<string | null>(null)

  useEffect(() => {
    fetch('./licenses.json')
      .then((r) =>
        r.ok ? (r.json() as Promise<LicenseList>) : Promise.reject(new Error(String(r.status))),
      )
      .then(setList)
      .catch(() => setMissing(true))
  }, [])

  const showTexts = () => {
    fetch('./LICENSES.txt')
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then(setFullText)
      .catch(() => setFullText(t('settings.licenses.textsMissing')))
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">{t('settings.licenses.title')}</h1>
      <UpdateSection />
      <section className="space-y-2 rounded-xl border border-line bg-panel p-5 text-[0.95rem]">
        <h2 className="font-semibold">{'Fence In Comms Training'}</h2>
        <p>{rich(t('settings.licenses.ownLicense'), { b: (s) => <b>{s}</b> })}</p>
        <p className="text-sm text-muted">{t('settings.licenses.thirdParty')}</p>
        <p className="text-sm text-muted">{t('settings.licenses.privacy')}</p>
      </section>

      <section
        id="rechtliches"
        className="space-y-2 rounded-xl border border-line bg-panel p-5 text-[0.95rem]"
      >
        <h2 className="font-semibold">{t('settings.licenses.legalHeading')}</h2>
        <p>{t('drills.legal.notice')}</p>
        <p className="text-sm text-muted">{t('settings.licenses.legalContact')}</p>
      </section>

      {missing && <p className="text-sm text-muted">{t('settings.licenses.listMissing')}</p>}
      {list && (
        <>
          <Table title={t('settings.licenses.tableNpm')} entries={list.npm} />
          <Table title={t('settings.licenses.tableCargo')} entries={list.cargo} />
          <Table title={t('settings.licenses.tableAsr')} entries={list.asr ?? []} />
          <Table title={t('settings.licenses.tableData')} entries={list.data ?? []} />
          <p className="text-xs text-muted">
            {t('settings.licenses.generated', new Date(list.generated).toLocaleString('de-DE'))}
          </p>
        </>
      )}

      {/* Nicht im Paket: lädt die App erst auf Klick von der Originalquelle (Einstellungen → Hören) */}
      <Table
        title={t('settings.licenses.tableTts')}
        entries={TTS_LICENSES.map(({ nameKey, ...entry }) => ({ ...entry, name: t(nameKey) }))}
      />

      <section className="rounded-xl border border-line bg-panel p-5">
        {fullText === null ? (
          <button
            className="rounded-lg border border-line px-3 py-1.5 text-sm hover:border-phosphor"
            onClick={showTexts}
          >
            {t('settings.licenses.showTexts')}
          </button>
        ) : (
          <pre className="max-h-[32rem] overflow-auto text-xs whitespace-pre-wrap">{fullText}</pre>
        )}
      </section>
    </div>
  )
}
