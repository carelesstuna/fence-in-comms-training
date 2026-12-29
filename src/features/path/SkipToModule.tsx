/**
 * „Direkt zu Modul X“: ein Modul öffnen, das erst später empfohlen ist – mit Hinweis und Bestätigung, ohne Warnton.
 * Gilt für alle Module: Kernmodule öffnen die Kernmodule davor mit, Zusatz-, Einsatz- und Abschlussmodule nur sich
 * selbst.
 *
 * Tastatur: Der Knopf öffnet die Rückfrage, der Fokus steht dann auf der Bestätigung. Esc oder „Abbrechen“ schließen sie
 * und geben den Fokus an den Knopf zurück; nach dem Öffnen steht er auf der Überschrift des Moduls (`moduleHeadingId`).
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  checkridesRequiring,
  moduleState,
  modulesSkippedBy,
  recommendedBefore,
  unlockModule,
} from '../../core/progress/progress'
import { t } from '../../core/i18n'
import { useApp } from '../../state/store'
import { content } from '../../ui/run'
import { moduleHeadingId, skipConfirmLabel } from './skip'

export function SkipToModule({ moduleId }: { moduleId: string }) {
  const progress = useApp((s) => s.progress)
  const setProgress = useApp((s) => s.setProgress)
  const [asking, setAsking] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const yes = useRef<HTMLButtonElement>(null)
  /** Nach dem Schließen ohne Öffnen: Fokus zurück an „Direkt zu Modul …“. */
  const returnFocus = useRef(false)
  useEffect(() => {
    if (asking) yes.current?.focus()
    else if (returnFocus.current) {
      returnFocus.current = false
      trigger.current?.focus()
    }
  }, [asking])
  const m = content.modules.get(moduleId)
  if (!m || moduleState(content, progress, moduleId) !== 'locked') return null

  if (!asking) {
    return (
      <button
        ref={trigger}
        onClick={() => setAsking(true)}
        className="rounded-lg border border-line px-3 py-1.5 text-sm text-muted hover:border-phosphor-dim hover:text-text"
      >
        {t('learn.skip.button', m.code)}
      </button>
    )
  }

  const core = m.group === 'core'
  // Kernmodule überspringen die Kernmodule davor; andere Module lassen ihre empfohlenen Module, wie sie sind
  const skipped = core ? modulesSkippedBy(content, progress, moduleId) : []
  const recommended = core ? [] : recommendedBefore(content, progress, moduleId)
  // Checkrides, für die übersprungene Module (oder dieses selbst) als Ganzes noch erledigt werden müssen
  const affected = [...skipped, m].flatMap((x) =>
    checkridesRequiring(content, x.id)
      .filter((r) => !progress.checkrides?.[r.id]?.passed && r.checkride?.requires.includes(x.id))
      .map((r) => ({ module: x, rank: r })),
  )
  const cancel = () => {
    returnFocus.current = true
    setAsking(false)
  }
  const confirm = () => {
    setProgress(unlockModule(content, progress, moduleId))
    setAsking(false)
    // Das Modul ist jetzt offen, dieser Knopf verschwindet – der Fokus geht an die Überschrift des Moduls
    requestAnimationFrame(() => document.getElementById(moduleHeadingId(moduleId))?.focus())
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.stopPropagation()
    cancel()
  }
  return (
    <div
      role="alertdialog"
      aria-labelledby={`skip-${m.id}`}
      aria-describedby={`skip-${m.id}-text`}
      onKeyDown={onKeyDown}
      className="w-full rounded-lg border border-line bg-panel-2 p-3 text-sm"
    >
      <div id={`skip-${m.id}`} className="font-semibold text-text">
        {t('learn.skip.question', m.code, m.title)}
      </div>
      <div id={`skip-${m.id}-text`}>
        {core ? (
          <p className="mt-1">
            {t(
              'learn.skip.coreText',
              m.code,
              skipped.map((x) => x.code),
            )}
          </p>
        ) : (
          <p className="mt-1">
            {t(
              'learn.skip.otherText',
              m.code,
              recommended.map((x) => x.code),
            )}
          </p>
        )}
        {affected.length > 0 && (
          <p className="mt-1">
            {t(
              'learn.skip.checkrideNote',
              [...new Set(affected.map((a) => a.rank.name))],
              [...new Set(affected.map((a) => a.module.code))],
            )}
          </p>
        )}
        {m.placement && <p className="mt-1 text-muted">{t('learn.skip.placementTip')}</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          ref={yes}
          onClick={confirm}
          className="rounded-lg bg-phosphor px-3 py-1.5 font-semibold text-ink"
        >
          {skipConfirmLabel(m.code)}
        </button>
        <button
          onClick={cancel}
          className="rounded-lg border border-line px-3 py-1.5 text-muted hover:text-text"
        >
          {t('common.cancel')}
        </button>
      </div>
    </div>
  )
}
