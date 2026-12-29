/**
 * Profil-Sektion „Fortschritt sichern“: Export/Import als Datei, dauerhafter Speicher,
 * die Sicherung beschädigter Daten und der Hinweis auf einen Stand aus einer neueren Version.
 */
import { useEffect, useRef, useState } from 'react'
import { t } from '../../core/i18n'
import { useApp } from '../../state/store'
import {
  clearBackup,
  newerStoredState,
  overwriteNewerState,
  parseJson,
  readBackup,
} from '../../state/persisted'
import { APP_VERSION } from '../../core/version'
import {
  downloadFile,
  downloadProgress,
  isStoragePersisted,
  MAX_IMPORT_BYTES,
  parseImport,
  requestPersistentStorage,
  type ImportResult,
} from '../../state/transfer'
import type { ProgressState } from '../../core/progress/progress'
import { rich } from '../../ui/rich'

type Pending = Extract<ImportResult, { ok: true }> & { fileName: string }

const formatDate = (iso: string | undefined) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })
    : null
}
/** Lektionen und XP eines Stands, für die Texte mit Kurzfassung. */
const counts = (p: ProgressState) => [Object.keys(p.lessons).length, p.xp] as const
const button = 'rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-white/5'

export function ProgressTransfer() {
  const progress = useApp((s) => s.progress)
  const importState = useApp((s) => s.importState)
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [backup, setBackup] = useState(() => readBackup())
  const [newer, setNewer] = useState(() => newerStoredState())

  /** Stand aus der neueren Version sichern und ab jetzt wieder speichern. */
  const leaveReadOnly = () => {
    overwriteNewerState()
    setNewer(null)
    setBackup(readBackup())
  }

  useEffect(() => {
    let alive = true
    void isStoragePersisted().then((p) => alive && setPersisted(p))
    return () => {
      alive = false
    }
  }, [])

  const onFile = async (file: File) => {
    setMessage(null)
    setPending(null)
    if (file.size > MAX_IMPORT_BYTES) {
      setMessage({ ok: false, text: t('settings.transfer.tooLarge') })
      return
    }
    const r = parseImport(await file.text())
    if (r.ok) setPending({ ...r, fileName: file.name })
    else setMessage({ ok: false, text: r.error })
  }

  const confirmImport = () => {
    if (!pending) return
    // Einlesen ersetzt den Stand – auch einen aus einer neueren Version (der kommt vorher in die Sicherung)
    leaveReadOnly()
    importState(pending.state)
    setPending(null)
    setMessage({
      ok: true,
      text: t('settings.transfer.imported', ...counts(pending.state.progress)),
    })
  }

  const askPersist = async () => {
    const p = await requestPersistentStorage()
    setPersisted(p)
    if (p === false) setMessage({ ok: false, text: t('settings.transfer.persistDenied') })
  }

  const downloadBackup = () => {
    if (!backup) return
    let json = true
    try {
      parseJson(backup.raw)
    } catch {
      json = false
    }
    downloadFile(
      `fence-in-comms-training-original-${(backup.at || 'unbekannt').slice(0, 10)}.${json ? 'json' : 'txt'}`,
      backup.raw,
      json ? 'application/json' : 'text/plain',
    )
  }

  return (
    <section className="rounded-xl border border-line bg-panel p-5">
      <h2 className="mb-1 font-semibold">{t('settings.transfer.heading')}</h2>
      <p className="text-sm text-muted">{t('settings.transfer.intro')}</p>
      {newer && (
        <div className="mt-3 rounded-lg border border-amber-hud/40 bg-amber-hud/5 p-3 text-sm">
          <p>{t('settings.transfer.newerStored', newer.appVersion, APP_VERSION)}</p>
          <p className="mt-1 text-muted">{t('settings.transfer.newerHint')}</p>
          <button
            type="button"
            onClick={() => {
              leaveReadOnly()
              // Den aktuellen Stand gleich speichern
              useApp.setState({})
            }}
            className={`mt-2 ${button}`}
          >
            {t('settings.transfer.keepSaving')}
          </button>
        </div>
      )}
      {persisted === true && (
        <p className="mt-2 text-sm text-phosphor">{t('settings.transfer.persisted')}</p>
      )}
      {persisted === false && (
        <p className="mt-2 text-sm text-muted">
          {t('settings.transfer.notPersisted')}{' '}
          <button
            type="button"
            onClick={() => void askPersist()}
            className="text-amber-hud underline-offset-2 hover:underline"
          >
            {t('settings.transfer.askPersist')}
          </button>
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setMessage(
              downloadProgress()
                ? { ok: true, text: t('settings.transfer.downloaded') }
                : { ok: false, text: t('settings.transfer.downloadFailed') },
            )
          }}
          className={button}
        >
          {t('settings.transfer.download')}
        </button>
        <button type="button" onClick={() => fileInput.current?.click()} className={button}>
          {t('settings.transfer.import')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label={t('settings.transfer.fileInputLabel')}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void onFile(file)
          }}
        />
      </div>

      {pending && (
        <div className="mt-3 rounded-lg border border-amber-hud/40 bg-amber-hud/5 p-3 text-sm">
          <p>
            {rich(
              t(
                'settings.transfer.pendingFile',
                formatDate(pending.exportedAt),
                ...counts(pending.state.progress),
              ),
              {
                file: () => <span className="font-semibold">{pending.fileName}</span>,
              },
            )}
          </p>
          <p className="mt-1">{t('settings.transfer.replaceWarning', ...counts(progress))}</p>
          {pending.newer && (
            <p className="mt-1 text-amber-hud">
              {t('settings.transfer.pendingNewer', pending.appVersion, APP_VERSION)}
            </p>
          )}
          {pending.repaired.length > 0 && (
            <p className="mt-1 text-muted">
              {t('settings.transfer.pendingRepaired', pending.repaired.length)}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={confirmImport}
              className="rounded-lg bg-amber-hud px-3 py-1.5 text-sm font-semibold text-ink"
            >
              {t('settings.transfer.confirmImport')}
            </button>
            <button type="button" onClick={() => downloadProgress()} className={button}>
              {t('settings.transfer.backupCurrentFirst')}
            </button>
            <button type="button" onClick={() => setPending(null)} className={button}>
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}

      {message && (
        <p
          role="status"
          className={`mt-3 text-sm ${message.ok ? 'text-phosphor' : 'text-red-300'}`}
        >
          {message.text}
        </p>
      )}

      {backup && (
        <div className="mt-4 rounded-lg border border-line bg-panel-2 p-3 text-sm">
          <p>{t('settings.transfer.backupNote', formatDate(backup.at))}</p>
          {backup.reason && <p className="mt-1 text-xs break-words text-muted">{backup.reason}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={downloadBackup} className={button}>
              {t('settings.transfer.downloadOriginal')}
            </button>
            <button
              type="button"
              onClick={() => {
                clearBackup()
                setBackup(null)
              }}
              className={button}
            >
              {t('settings.transfer.deleteBackup')}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
