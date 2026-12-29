/**
 * Merk-Übung zum Readback: Die Gegenstelle spricht, der Text erscheint Teil für Teil – im Takt der Sprachausgabe,
 * sofern sie läuft – und verschwindet je nach Stufe wieder (wer zuerst kam, geht zuerst). Danach liest du zurück,
 * aus dem Kopf oder von deinen Notizen auf dem Kneeboard.
 *
 * Acht Stufen, jeweils mit wenig und mit vielen Angaben: Text bleibt stehen, verschwindet langsam, verschwindet
 * schnell, nur hören. Die höchste geschaffte Stufe merkt sich der Fortschritt.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { MemoryDrill, MemorySet, ResolvedTransmission } from '../core/drills/types'
import { resolveDrill } from '../core/drills/resolve'
import { t, type MessageKey } from '../core/i18n'
import { pauseBefore } from '../core/audio/speech-text'
import { content, useRun } from '../ui/run'
import { useApp } from '../state/store'
import { useRadioAudio } from '../platform/audio-context'
import { castKeyFor, waitGap } from './audio/exchange-audio'
import { RadioTaskHeader } from './RadioFrame'
import { CallInput } from './CallInput'
import { RadioPanel, TransmissionLine } from './CallAnatomy'
import { hintContextForExchange, typedDigitsFor } from '../ui/speech'

type Show = 'stay' | 'slow' | 'fast' | 'none'

const MEMORY_LEVELS = [
  { level: 1, show: 'stay', many: false, labelKey: 'drills.memory.levelStayFew' },
  { level: 2, show: 'stay', many: true, labelKey: 'drills.memory.levelStayMany' },
  { level: 3, show: 'slow', many: false, labelKey: 'drills.memory.levelSlowFew' },
  { level: 4, show: 'slow', many: true, labelKey: 'drills.memory.levelSlowMany' },
  { level: 5, show: 'fast', many: false, labelKey: 'drills.memory.levelFastFew' },
  { level: 6, show: 'fast', many: true, labelKey: 'drills.memory.levelFastMany' },
  { level: 7, show: 'none', many: false, labelKey: 'drills.memory.levelListenFew' },
  { level: 8, show: 'none', many: true, labelKey: 'drills.memory.levelListenMany' },
] as const satisfies readonly { level: number; show: Show; many: boolean; labelKey: MessageKey }[]

/** So lange bleibt ein Teil stehen, nachdem er gesprochen wurde (Sekunden). */
const SHOW_SECONDS: Record<Show, number> = { stay: Infinity, slow: 6, fast: 2.5, none: 0 }
/** Sprechtempo für den Zeitplan ohne Ton: Wörter pro Sekunde bei Tempo 1. */
const WORDS_PER_SECOND = 2.6
/** Vorlauf bis zur Stimme (Taste drücken, Rauschen), wie in der Funkkette. */
const LEAD_IN = 0.5

type Phase = 'ready' | 'transmit' | 'hold' | 'answer' | 'done'

const words = (t: string) => t.split(/\s+/).filter(Boolean).length

/** Zeitplan einer Übertragung: wann jeder Teil gesprochen wird (Sekunden ab Start der Stimme) und wie lange. */
function timeline(t: ResolvedTransmission, tempo: number): { at: number; dur: number }[] {
  let at = 0
  return t.segments.map((s, i) => {
    if (i > 0) at += 0.12 + pauseBefore(t.segments, i, t.pace)
    const dur = Math.max(0.45, words(s.spoken ?? s.text) / (WORDS_PER_SECOND * tempo))
    const slot = { at, dur }
    at += dur
    return slot
  })
}

const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000))

export function MemoryDrillView({
  drill: first,
  onAnswered,
}: {
  drill: MemoryDrill
  onAnswered: (correct: boolean) => void
}) {
  const run = useRun()
  const audio = useRadioAudio()
  const tempo = useApp((s) => s.profile.audio.tempo)
  const passed = useApp((s) => s.progress.memory?.[first.id] ?? 0)
  const passMemoryLevel = useApp((s) => s.passMemoryLevel)
  const [level, setLevel] = useState(() => Math.min(8, Math.max(first.level, passed + 1)))
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<Phase>('ready')
  const [visible, setVisible] = useState<ReadonlySet<string>>(new Set())
  const [notes, setNotes] = useState('')
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null)
  const answered = useRef(false)
  const timers = useRef<number[]>([])
  /** Laufender Durchgang; jeder Neustart oder Abbruch zählt weiter, ältere Durchgänge hören dann auf. */
  const runId = useRef(0)
  const current = audio.current
  const currentRef = useRef(current)
  useEffect(() => {
    currentRef.current = current
  }, [current])

  // Neuer Versuch: neu gewürfelt (gleiche Übung, anderer Seed)
  const drill = useMemo<MemoryDrill>(() => {
    if (attempt === 0) return first
    const raw = content.drills.get(first.id)
    const d = raw ? resolveDrill(raw, run.envFor(`memory:${first.id}:${attempt}`)) : first
    return d.kind === 'memory' ? d : first
  }, [attempt, first, run])
  const meta = MEMORY_LEVELS[level - 1]
  const levelLabel = (k: number) => t(MEMORY_LEVELS[k - 1].labelKey)
  const set: MemorySet = meta.many ? drill.many : drill.few
  const cast = castKeyFor(set.exchange)
  const sound = audio.enabled && audio.available
  // Nur hören geht nur mit Ton; ohne Ton wird daraus „verschwindet schnell“
  const show: Show = meta.show === 'none' && !sound ? 'fast' : meta.show
  const expected = set.answer >= 0 ? set.answerExchange.transmissions[set.answer] : undefined

  const clearTimers = () => {
    for (const t of timers.current) window.clearTimeout(t)
    timers.current = []
  }
  useEffect(
    () => () => {
      runId.current++
      clearTimers()
    },
    [],
  )

  const reset = () => {
    runId.current++
    clearTimers()
    if (audio.current?.key.startsWith('mem:')) audio.stop()
    setVisible(new Set())
    setPhase('ready')
    setNotes('')
    setLastCorrect(null)
  }

  /** Teile einer Übertragung nach Zeitplan ein- und (je nach Stufe) wieder ausblenden; gibt die Dauer zurück. */
  const schedule = (ti: number, t: ResolvedTransmission, offset: number): number => {
    const slots = timeline(t, tempo)
    const keep = SHOW_SECONDS[show]
    slots.forEach(({ at, dur }, si) => {
      const key = `${ti}:${si}`
      if (show !== 'none') {
        timers.current.push(
          window.setTimeout(() => setVisible((v) => new Set(v).add(key)), (offset + at) * 1000),
        )
      }
      if (Number.isFinite(keep) && show !== 'none') {
        timers.current.push(
          window.setTimeout(
            () =>
              setVisible((v) => {
                const n = new Set(v)
                n.delete(key)
                return n
              }),
            (offset + at + Math.max(dur, keep)) * 1000,
          ),
        )
      }
    })
    const last = slots[slots.length - 1]
    return offset + (last ? last.at + Math.max(last.dur, Number.isFinite(keep) ? keep : 0) : 0)
  }

  const start = async () => {
    reset()
    const my = runId.current
    const dead = () => runId.current !== my
    setPhase('transmit')
    let until = 0
    for (let k = 0; k < set.heard.length; k++) {
      const ti = set.heard[k]
      const t = set.exchange.transmissions[ti]
      if (!t || t.skip) continue
      if (k > 0 && !(await waitGap(dead))) return
      if (sound) {
        const req = {
          key: `mem:${cast}:${ti}`,
          transmissions: set.exchange.transmissions,
          index: ti,
          cast,
        }
        const playing = audio.play(req)
        // Text im Takt: erst einplanen, wenn die Wiedergabe wirklich läuft (die Stimme wird vorher gerechnet)
        const t0 = Date.now()
        while (
          !dead() &&
          !(currentRef.current?.key === req.key && currentRef.current.phase === 'playing')
        ) {
          if (Date.now() - t0 > 20000) break
          await sleep(0.04)
        }
        const startedAt = Date.now()
        const end = schedule(ti, t, LEAD_IN)
        await playing
        until = Math.max(0, end - (Date.now() - startedAt) / 1000)
      } else {
        // Ohne Ton: so lange, wie das Sprechen ungefähr dauern würde
        const end = schedule(ti, t, 0.3)
        const slots = timeline(t, tempo)
        const spoken =
          0.3 + (slots.length ? slots[slots.length - 1].at + slots[slots.length - 1].dur : 0)
        await sleep(spoken)
        until = Math.max(0, end - spoken)
      }
      if (dead()) return
    }
    if (show === 'stay') {
      setPhase('hold')
      return
    }
    // Erst wenn der letzte Teil weg ist, wird zurückgelesen
    await sleep(Math.min(until, 8))
    if (dead()) return
    clearTimers()
    setVisible(new Set())
    setPhase('answer')
  }

  const toAnswer = () => {
    clearTimers()
    setVisible(new Set())
    setPhase('answer')
  }

  const heard = set.heard
    .map((ti) => ({ ti, t: set.exchange.transmissions[ti] }))
    .filter(({ t }) => t && !t.skip)

  return (
    <div>
      <RadioTaskHeader kind={t('drills.memory.kind')} drill={{ ...set, prompt: drill.prompt }} />

      {/* Stufen */}
      <div
        className="mb-3 flex flex-wrap items-center gap-1.5"
        role="radiogroup"
        aria-label={t('drills.memory.levelGroup')}
      >
        {MEMORY_LEVELS.map((l) => (
          <button
            key={l.level}
            role="radio"
            aria-checked={l.level === level}
            title={levelLabel(l.level)}
            disabled={phase === 'transmit'}
            onClick={() => {
              setLevel(l.level)
              reset()
            }}
            className={`rounded-md border px-2 py-0.5 font-mono text-xs ${
              l.level === level
                ? 'border-phosphor bg-phosphor/15 text-phosphor'
                : 'border-line text-muted hover:border-phosphor-dim'
            }`}
          >
            {l.level}
            {passed >= l.level ? ' ✓' : ''}
          </button>
        ))}
        <span className="text-sm text-muted">
          {t('drills.memory.levelLine', level, levelLabel(level))}
          {meta.show === 'none' && !sound ? ` ${t('drills.memory.noSound')}` : ''}
        </span>
      </div>

      {/* Funk: Teile erscheinen und verschwinden */}
      <div className="scanlines overflow-hidden rounded-xl border border-line bg-panel">
        <div className="border-b border-line bg-panel-2 px-4 py-2 text-sm font-semibold text-text">
          {t('drills.anatomy.onFrequency')}
        </div>
        <div className="min-h-24 space-y-3 px-4 py-3">
          {phase === 'ready' && (
            <p className="text-sm text-muted">
              {show === 'none'
                ? t('drills.memory.introListen')
                : show === 'stay'
                  ? t('drills.memory.introStay')
                  : t('drills.memory.introFade', SHOW_SECONDS[show])}{' '}
              {t('drills.memory.writeDown')}
            </p>
          )}
          {(phase === 'transmit' || phase === 'hold') &&
            heard.map(({ ti, t }) => (
              <div key={ti} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
                <div className="flex shrink-0 items-center gap-2 pt-1 sm:w-44">
                  <span className="h-2 w-2 rounded-full bg-phosphor" />
                  <span
                    lang="en"
                    className="font-mono text-xs tracking-wide text-phosphor uppercase"
                  >
                    {t.speaker}
                  </span>
                  {audio.current?.key === `mem:${cast}:${ti}` && (
                    <span className="text-xs text-muted">◉</span>
                  )}
                </div>
                <div className="flex min-h-8 flex-wrap gap-1.5">
                  {t.segments.map((s, si) => (
                    <span
                      key={si}
                      lang="en"
                      className={`rounded-md bg-white/5 px-2 py-1 font-mono text-[0.95rem] transition-opacity duration-500 ${
                        visible.has(`${ti}:${si}`) ? 'opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden={!visible.has(`${ti}:${si}`)}
                    >
                      {s.text}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          {phase === 'answer' && (
            <p className="text-sm text-muted">{t('drills.memory.yourTurn')}</p>
          )}
          {phase === 'done' && (
            <RadioPanel exchange={set.exchange} neutral>
              {heard.map(({ ti, t }) => (
                <TransmissionLine key={ti} t={t} />
              ))}
            </RadioPanel>
          )}
        </div>
      </div>

      {/* Kneeboard */}
      {phase !== 'ready' && (
        <label className="mt-3 block rounded-xl border border-[#c9c2ae] bg-[#f3efe4] p-3 text-[#1d1d1b] shadow-inner">
          <span className="mb-1 flex items-center justify-between text-[0.6875rem] font-semibold tracking-wider text-[#6b6657] uppercase">
            <span>{t('drills.memory.kneeboard')}</span>
            <span className="font-normal normal-case">{t('drills.memory.notScored')}</span>
          </span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            spellCheck={false}
            placeholder={t('drills.memory.notesPlaceholder')}
            className="w-full resize-y bg-transparent font-mono text-[0.8125rem] outline-none placeholder:text-[#9b9481]"
          />
        </label>
      )}

      {/* Ein Knopf für alle Phasen: So bleibt der Fokus darauf, wenn aus „Abspielen“ „Abbrechen“ wird */}
      {(phase === 'ready' || phase === 'transmit' || phase === 'hold') && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={
              phase === 'ready' ? () => void start() : phase === 'transmit' ? reset : toAnswer
            }
            className={
              phase === 'transmit'
                ? 'rounded-lg border border-line px-3 py-2 text-sm text-muted hover:text-text'
                : 'rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink hover:brightness-110'
            }
          >
            {phase === 'ready'
              ? t(sound ? 'drills.memory.play' : 'drills.memory.show')
              : phase === 'transmit'
                ? t('common.cancel')
                : t('drills.memory.readBack')}
          </button>
        </div>
      )}

      {(phase === 'answer' || phase === 'done') && expected && (
        <div className="mt-4">
          <CallInput
            key={`${attempt}:${level}`}
            expected={expected}
            expectSilence={false}
            explain={drill.explain}
            hintContext={hintContextForExchange(set.exchange, set.self)}
            typedDigits={typedDigitsFor({ drillId: drill.id })}
            onDone={(r) => {
              setPhase('done')
              setLastCorrect(r.correct)
              if (r.correct) passMemoryLevel(first.id, level)
              if (!answered.current) {
                answered.current = true
                onAnswered(r.correct)
              }
            }}
          />
        </div>
      )}

      {phase === 'done' && (
        <div className="mt-3 flex flex-wrap gap-2">
          {lastCorrect && level < 8 && (
            <button
              onClick={() => {
                setLevel(level + 1)
                setAttempt((a) => a + 1)
                reset()
              }}
              className="rounded-lg border border-phosphor px-3 py-2 text-sm text-phosphor hover:bg-phosphor/10"
            >
              {t('drills.memory.nextLevel', level + 1, levelLabel(level + 1))}
            </button>
          )}
          <button
            onClick={() => {
              setAttempt((a) => a + 1)
              reset()
            }}
            className="rounded-lg border border-line px-3 py-2 text-sm text-muted hover:text-text"
          >
            {t('drills.memory.again')}
          </button>
        </div>
      )}
    </div>
  )
}
