/**
 * Übungskomponenten: Multiple Choice, Zuordnen, Baukasten, Anatomie, Freitext.
 */
import { Fragment, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import type {
  AnatomyDrill,
  BuildDrill,
  CallDrill,
  ChartTapDrill,
  ChoiceDrill,
  ClozeDrill,
  FormDrill,
  HearProbe,
  InputDrill,
  MatchDrill,
  PatternTapDrill,
  PlotDrill,
  ResolvedDrill,
  ResolvedTransmission,
  SequenceDrill,
  SequenceItem,
} from '../core/drills/types'
import { evaluateBuild, explainForBuild, tileMatches, type BuildTileStatus } from '../core/drills/resolve'
import { restatesSolution } from '../core/drills/solution'
import { gradeMatch, matchKey, matchStep, startUi, type MatchAction, type MatchUi } from '../core/drills/match'
import { gradePatternTap } from '../core/drills/grade'
import { containsNumber, matchAny, matchTyped, normalizeTokens, sameToken, segmentAnswers, typedNeedsWords, type SpellingFix } from '../core/phraseology/normalize'
import { InlineMarkdown } from './Markdown'
import { RadioPanel, RoleLegend, SegmentDetail, TransmissionLine } from './CallAnatomy'
import { RadioTaskHeader } from './RadioFrame'
import { roleInfo } from '../ui/roles'
import { matchSpoken, toItems } from '../core/scoring/score'
import { angleDiff, bearingDeg, distNm, type Point } from '../core/random/geo'
import { CallInput } from './CallInput'
import { SpeakPanel } from './speech/SpeakPanel'
import { SpeakToggle } from './speech/SpeakToggle'
import { useSpeakMode, useTypeToFocus } from './speech/speak-mode'
import { hintContextForDrill, hintContextForExchange, typedDigitsFor } from '../ui/speech'
import { SpokenNumbersNote, TypedNumbersNote } from './TypedNumbersNote'
import { transcriptInWords } from '../core/speech/display'
import { useApp } from '../state/store'
import { useRadioAudio } from '../platform/audio-context'
import { Scope, ScopeLegend, type ScopeMarker } from './Scope'
import { Chart, type ChartMark } from './Chart'
import { PatternSketch } from './PatternSketch'
import { patternText, type PatternPos } from '../core/charts/pattern'
import { NineLineDrillView } from './NineLine'
import { MemoryDrillView } from './MemoryDrill'
import { ExchangeAudio, PlayAllButton } from './audio/ExchangeAudio'
import { useLineAudio } from './audio/exchange-audio'
import { quotedCalls } from '../core/audio/quoted'

type Answer = (correct: boolean) => void

export function DrillView({ drill, onAnswered }: { drill: ResolvedDrill; onAnswered: Answer }) {
  switch (drill.kind) {
    case 'choice':
      return <Choice drill={drill} onAnswered={onAnswered} />
    case 'match':
      return <Match drill={drill} onAnswered={onAnswered} />
    case 'build':
      return <Build drill={drill} onAnswered={onAnswered} />
    case 'anatomy':
      return <Anatomy drill={drill} onAnswered={onAnswered} />
    case 'input':
      return <Input drill={drill} onAnswered={onAnswered} />
    case 'cloze':
      return <Cloze drill={drill} onAnswered={onAnswered} />
    case 'memory':
      return <MemoryDrillView drill={drill} onAnswered={onAnswered} />
    case 'sequence':
      return <Sequence drill={drill} onAnswered={onAnswered} />
    case 'form':
      return <Form drill={drill} onAnswered={onAnswered} />
    case 'call':
      return <CallDrillView drill={drill} onAnswered={onAnswered} />
    case 'plot':
      return <PlotDrillView drill={drill} onAnswered={onAnswered} />
    case 'chart-tap':
      return <ChartTapView drill={drill} onAnswered={onAnswered} />
    case 'pattern-tap':
      return <PatternTapView drill={drill} onAnswered={onAnswered} />
    case 'nineline':
      return <NineLineDrillView drill={drill} onAnswered={onAnswered} />
  }
}

function Prompt({ text, kind }: { text: string; kind: string }) {
  return (
    <div className="mb-4">
      <div className="mb-1 font-mono text-[11px] tracking-[0.2em] text-phosphor uppercase">{kind}</div>
      <div className="text-lg">
        <InlineMarkdown text={text} />
      </div>
    </div>
  )
}

export function Feedback({ correct, explain, children }: { correct: boolean; explain?: string; children?: ReactNode }) {
  return (
    <div
      className={`mt-4 rounded-lg border px-4 py-3 ${correct ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-red-400/40 bg-red-500/10'}`}
      role="status"
    >
      <div className={`font-semibold ${correct ? 'text-emerald-300' : 'text-red-300'}`}>
        {correct ? '✓ Richtig' : '✗ Nicht ganz'}
      </div>
      {children}
      {explain && (
        <div className="mt-1 text-[0.95rem]">
          <InlineMarkdown text={explain} />
        </div>
      )}
    </div>
  )
}

/**
 * Hinweis auf verziehene Tippfehler bei Buchstabierwörtern: Die Antwort zählt als richtig, die Schreibung wird gezeigt.
 * Gesprochen ist es kein Tippfehler, sondern die Schreibung der Erkennung.
 */
function SpellingNote({ fixes, spoken = false }: { fixes: SpellingFix[]; spoken?: boolean }) {
  if (fixes.length === 0) return null
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)
  return (
    <p className="mt-1 text-sm text-muted">
      {spoken ? 'Erkannt als:' : 'Schreibung:'}{' '}
      {fixes.map((f, i) => (
        <span key={i}>
          {i > 0 && ', '}
          {spoken ? (
            <>
              „{f.got}“ – gemeint <span className="font-mono text-text">{cap(f.want)}</span>
            </>
          ) : (
            <>
              <span className="font-mono text-text">{cap(f.want)}</span> statt „{f.got}“
            </>
          )}
        </span>
      ))}
    </p>
  )
}

function Btn({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  )
}

/**
 * Hörprobe über einer Auswahl- oder Freitext-Übung: die Übertragung zum Abspielen (z. B. der Ruf, dessen Lesbarkeit du
 * meldest). Ohne Sprachausgabe steht dort, was du gehört hättest.
 */
function HearProbeView({ hear }: { hear: HearProbe }) {
  const audio = useRadioAudio()
  const t = hear.exchange.transmissions[hear.transmission]
  if (!t) return null
  const silent = !audio.enabled || !audio.available
  return (
    <div className="mb-4 space-y-2">
      <RadioPanel exchange={hear.exchange} neutral>
        <TransmissionLine t={t} />
      </RadioPanel>
      {silent && hear.noAudio && (
        <p className="rounded-md border border-amber-hud/30 bg-amber-hud/5 px-3 py-2 text-sm text-amber-100">
          Ohne Ton: {hear.noAudio}
        </p>
      )}
    </div>
  )
}

/**
 * Funksprüche, die nur als Zitat in der Aufgabe stehen („Batumi Tower: „…““), zum Anhören. Nur mit eingeschalteter
 * Sprachausgabe – ohne Ton wäre es dieselbe Zeile noch einmal.
 */
function QuotedCallsProbe({ prompt }: { prompt: string }) {
  const audio = useRadioAudio()
  const lines = useMemo<ResolvedTransmission[]>(
    () =>
      quotedCalls(prompt).map((q) => ({
        speaker: q.speaker,
        you: false,
        channel: 'radio',
        segments: [{ text: q.text, role: 'info' }],
      })),
    [prompt],
  )
  if (!audio.enabled || lines.length === 0) return null
  return (
    <div className="-mt-2 mb-4 rounded-lg border border-line bg-black/20 px-3 py-2">
      <ExchangeAudio transmissions={lines}>
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-xs text-muted">Zum Anhören:</span>
          <PlayAllButton />
        </div>
        <div className="space-y-1.5">
          {lines.map((t, i) => (
            <TransmissionLine key={i} t={t} neutral />
          ))}
        </div>
      </ExchangeAudio>
    </div>
  )
}

// ---------------------------------------------------------------------------

function Choice({ drill, onAnswered }: { drill: ChoiceDrill; onAnswered: Answer }) {
  const [picked, setPicked] = useState<number[]>([])
  const [done, setDone] = useState(false)
  const isCorrect = (sel: number[]) => sel.length === drill.correct.length && drill.correct.every((c) => sel.includes(c))
  const submit = (sel: number[]) => {
    setPicked(sel)
    setDone(true)
    onAnswered(isCorrect(sel))
  }
  return (
    <div>
      <Prompt text={drill.prompt} kind={drill.multi ? 'Mehrfachauswahl' : 'Auswahl'} />
      {drill.hear ? <HearProbeView hear={drill.hear} /> : <QuotedCallsProbe prompt={drill.prompt} />}
      {drill.multi && !done && <p className="-mt-2 mb-3 text-sm text-muted">Alles Zutreffende ankreuzen, dann prüfen.</p>}
      <div className="grid gap-2">
        {drill.options.map((o, i) => {
          const isRight = drill.correct.includes(i)
          const isPicked = picked.includes(i)
          // Rahmen und Hintergrund nur je Zustand setzen: Zwei Rahmenfarben in einer Klassenliste entscheidet Tailwind
          // nach seiner eigenen Reihenfolge, nicht nach der hier – das Grün der richtigen Antwort ging so verloren.
          const state = !done
            ? isPicked
              ? 'border-phosphor bg-phosphor/10'
              : 'border-line bg-panel-2 hover:border-phosphor-dim'
            : isRight
              ? 'border-emerald-400 bg-emerald-500/10'
              : isPicked
                ? 'border-red-400 bg-red-500/10'
                : 'border-line bg-panel-2 opacity-50'
          return (
            <button
              key={i}
              disabled={done}
              aria-pressed={drill.multi ? isPicked : undefined}
              onClick={() => (drill.multi ? setPicked(isPicked ? picked.filter((p) => p !== i) : [...picked, i]) : submit([i]))}
              className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-left transition ${drill.mono ? 'font-mono' : ''} ${state}`}
            >
              {drill.multi && <span className="mt-0.5 font-mono text-phosphor">{isPicked ? '[x]' : '[ ]'}</span>}
              <span className="flex-1">{o}</span>
              {/* Nicht nur Farbe: Die richtige Antwort und die falsch gewählte stehen auch als Text da */}
              {done && isRight && <span className="shrink-0 font-sans text-sm font-semibold text-emerald-300">✓ richtig</span>}
              {done && isPicked && !isRight && <span className="shrink-0 font-sans text-sm font-semibold text-red-300">✗ falsch</span>}
            </button>
          )
        })}
      </div>
      {drill.multi && !done && (
        <div className="mt-4">
          <Btn disabled={picked.length === 0} onClick={() => submit(picked)}>
            Prüfen
          </Btn>
        </div>
      )}
      {done && <Feedback correct={isCorrect(picked)} explain={drill.explain} />}
    </div>
  )
}

// ---------------------------------------------------------------------------

/** Griff (zwei mal drei Punkte): Die Karte lässt sich ziehen. */
function GripDots() {
  return (
    <svg aria-hidden viewBox="0 0 6 10" className="h-3.5 w-2 shrink-0 fill-current text-muted">
      {[1, 5].map((cx) => [1, 5, 9].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1} />))}
    </svg>
  )
}

/** Gezogene Karte: aus welcher Zeile, wie weit verschoben, über welcher Zeile. */
interface MatchDrag {
  from: number
  dx: number
  dy: number
  over: number | null
}

/** Gedrückter Zeiger auf einer Karte; `drag` erst, wenn er sich ein paar Pixel bewegt hat (sonst ist es ein Klick). */
interface MatchPress {
  row: number
  id: number
  x: number
  y: number
  drag: MatchDrag | null
  /** Mit Esc abgebrochen: Loslassen legt nichts ab. */
  cancelled?: boolean
}

/**
 * Zuordnen: Die linke Spalte steht fest, rechts liegt von Anfang an neben jeder Zeile eine Karte (höchstens eine schon
 * richtig, siehe `initialOrder`). Tauschen: Karte auf eine andere ziehen, zwei Karten nacheinander anklicken oder per
 * Tastatur (Enter/Leertaste nimmt auf, ↑/↓ wählt das Ziel, Enter/Leertaste tauscht, Esc legt zurück). „Prüfen“ geht
 * jederzeit; gewertet wird alles oder nichts. Die Logik steht in src/core/drills/match.ts.
 */
function Match({ drill, onAnswered }: { drill: MatchDrill; onAnswered: Answer }) {
  const [ui, setUi] = useState(() => startUi(drill.left.map((_, i) => i)))
  const [checked, setChecked] = useState(false)
  const [drag, setDrag] = useState<MatchDrag | null>(null)
  const [flash, setFlash] = useState<readonly [number, number] | null>(null)
  const [say, setSay] = useState('')
  const hintId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLButtonElement | null)[]>([])
  const slots = useRef<(HTMLDivElement | null)[]>([])
  const press = useRef<MatchPress | null>(null)
  const swallowClick = useRef(false)
  const grade = gradeMatch(ui.order, drill.solution, drill.right)
  const cardText = (order: readonly number[], row: number) => drill.right[order[row]]

  /** Aktion anwenden, für Screenreader ansagen und getauschte Zeilen kurz aufleuchten lassen. */
  const act = (a: MatchAction): MatchUi => {
    const next = matchStep(ui, a)
    setUi(next)
    if (next.swapped && next.swapped !== ui.swapped) {
      const pair = next.swapped
      setSay(`Getauscht. Zeile ${pair[0] + 1}: „${cardText(next.order, pair[0])}“, Zeile ${pair[1] + 1}: „${cardText(next.order, pair[1])}“.`)
      setFlash(pair)
      window.setTimeout(() => setFlash((f) => (f === pair ? null : f)), 600)
    } else if (next.picked !== null && ui.picked === null) {
      setSay(`„${cardText(next.order, next.picked)}“ aufgenommen. Pfeil hoch oder runter wählt das Ziel, Enter tauscht, Escape legt zurück.`)
    } else if (next.picked === null && ui.picked !== null) {
      setSay('Zurückgelegt.')
    }
    return next
  }

  /** Zeile unter dem Zeiger – nur nach der Höhe, damit auch ein Ablegen neben der Karte (auf der linken Seite) zählt. */
  const rowAt = (x: number, y: number): number | null => {
    const box = listRef.current?.getBoundingClientRect()
    if (!box || x < box.left - 48 || x > box.right + 48 || y < box.top - 24 || y > box.bottom + 24) return null
    let best: number | null = null
    let dist = Infinity
    slots.current.forEach((el, row) => {
      if (!el) return
      const r = el.getBoundingClientRect()
      const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0
      if (d < dist) {
        dist = d
        best = row
      }
    })
    return best
  }

  const onPointerDown = (row: number, e: ReactPointerEvent<HTMLButtonElement>) => {
    if (checked || e.button !== 0 || !e.isPrimary) return
    swallowClick.current = false
    press.current = { row, id: e.pointerId, x: e.clientX, y: e.clientY, drag: null }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current
    if (!p || p.id !== e.pointerId || p.cancelled) return
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    if (!p.drag && Math.hypot(dx, dy) < 6) return
    // Wer zieht, legt eine per Klick aufgenommene Karte stillschweigend zurück
    if (!p.drag) setUi((s) => matchStep(s, { type: 'cancel' }))
    p.drag = { from: p.row, dx, dy, over: rowAt(e.clientX, e.clientY) }
    setDrag(p.drag)
  }

  const onPointerEnd = (e: ReactPointerEvent<HTMLButtonElement>, drop: boolean) => {
    const p = press.current
    if (!p || p.id !== e.pointerId) return
    press.current = null
    if (!p.drag) return
    // Auf das Loslassen folgt ein Klick auf die Karte – der soll nicht noch einmal aufnehmen
    swallowClick.current = true
    window.setTimeout(() => {
      swallowClick.current = false
    }, 0)
    setDrag(null)
    const to = rowAt(e.clientX, e.clientY)
    if (drop && !p.cancelled && to !== null && to !== p.row) act({ type: 'drop', from: p.row, to })
  }

  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    // Esc beim Ziehen: Karte springt zurück, das Loslassen danach tauscht nichts
    const p = press.current
    if (e.key === 'Escape' && p?.drag && !p.cancelled) {
      e.preventDefault()
      p.cancelled = true
      setDrag(null)
      setSay('Ziehen abgebrochen.')
      return
    }
    const a = matchKey(e, ui.picked !== null)
    if (!a) return
    // Kein Seitenscrollen; `stepKeyAction` lässt verarbeitete Tasten in Ruhe
    e.preventDefault()
    const next = act(a)
    if (next.cursor !== null) cards.current[next.cursor]?.focus()
  }

  return (
    <div>
      <Prompt text={drill.prompt} kind="Zuordnen" />
      {!checked && (
        <div className="-mt-2 mb-3 text-sm text-muted">
          <p>Neben jeder Zeile liegt rechts eine Karte. Ziehe eine Karte auf eine andere, dann tauschen beide die Plätze – oder klicke zwei Karten nacheinander an.</p>
          <p id={hintId} className="mt-0.5 text-xs">
            Tastatur: Enter oder Leertaste nimmt eine Karte auf, ↑ ↓ wählt das Ziel, Enter tauscht, Esc legt zurück.
          </p>
        </div>
      )}
      {/* data-own-arrows: ←/→ blättern hier nicht (src/ui/step-keys.ts), Enter auf einer Karte löst die Karte aus */}
      <div
        ref={listRef}
        data-own-arrows
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setUi((s) => matchStep(s, { type: 'focus', row: null }))
        }}
        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-2 gap-y-2"
      >
        {drill.left.map((l, row) => {
          const text = cardText(ui.order, row)
          const ok = grade.rows[row]
          const dragged = drag?.from === row
          const picked = !checked && ui.picked === row
          const target = !checked && (drag ? drag.over === row && drag.from !== row : ui.picked !== null && ui.picked !== row && ui.cursor === row)
          const flashing = flash !== null && flash.includes(row)
          const over = drag && dragged && drag.over !== null && drag.over !== row ? cardText(ui.order, drag.over) : null
          // Rahmen und Hintergrund nur je Zustand setzen (wie bei der Auswahl): zwei Rahmenfarben entscheidet sonst Tailwind
          const cardState = checked
            ? ok
              ? 'border-emerald-400 bg-emerald-500/10'
              : 'border-red-400 bg-red-500/10'
            : dragged
              ? 'z-20 cursor-grabbing border-amber-hud bg-panel shadow-xl shadow-black/60'
              : picked
                ? 'border-amber-hud bg-amber-hud/10'
                : target
                  ? 'border-dashed border-amber-hud bg-amber-hud/5'
                  : `border-line ${flashing ? 'bg-amber-hud/15' : 'bg-panel-2'} ${ui.picked !== null ? 'hover:border-dashed hover:border-amber-hud' : 'hover:border-phosphor-dim'}`
          const leftState = checked ? (ok ? 'border-emerald-400/60' : 'border-red-400/60') : picked || target ? 'border-amber-hud/50' : 'border-line'
          return (
            <Fragment key={row}>
              {/* Kurze Einträge (Funksprüche, Begriffe) in Mono, ganze Sätze in normaler Schrift – lesbarer */}
              <div className={`flex items-center rounded-lg border bg-panel-2 px-3 py-2 ${l.length > 48 ? 'text-[0.95rem]' : 'font-mono'} ${leftState}`}>{l}</div>
              <div aria-hidden className={`flex items-center font-mono ${checked ? (ok ? 'text-emerald-300' : 'text-red-300') : 'text-muted'}`}>
                {checked ? (ok ? '✓' : '✗') : '→'}
              </div>
              <div
                ref={(el) => {
                  slots.current[row] = el
                }}
                className={`relative flex flex-col rounded-lg ${dragged ? 'outline-1 outline-amber-hud/40 outline-dashed' : ''}`}
              >
                {/* Vorschau beim Ziehen: Diese Karte käme hierher */}
                {over && (
                  <div className="pointer-events-none absolute inset-0 flex items-center rounded-lg px-3 py-2 pl-7 text-[0.95rem] text-muted opacity-70">
                    {over}
                  </div>
                )}
                <button
                  ref={(el) => {
                    cards.current[row] = el
                  }}
                  type="button"
                  disabled={checked}
                  aria-pressed={checked ? undefined : picked}
                  aria-label={`„${text}“ neben „${l}“${checked ? (ok ? ' – richtig' : ' – falsch') : ''}`}
                  aria-describedby={checked ? undefined : hintId}
                  onClick={() => {
                    if (swallowClick.current) {
                      swallowClick.current = false
                      return
                    }
                    act({ type: 'activate', row })
                  }}
                  onFocus={() => setUi((s) => matchStep(s, { type: 'focus', row }))}
                  onKeyDown={onKeyDown}
                  onPointerDown={(e) => onPointerDown(row, e)}
                  onPointerMove={onPointerMove}
                  onPointerUp={(e) => onPointerEnd(e, true)}
                  onPointerCancel={(e) => onPointerEnd(e, false)}
                  onLostPointerCapture={(e) => onPointerEnd(e, false)}
                  style={dragged && drag ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined}
                  className={`relative flex flex-1 touch-none items-center gap-2 rounded-lg border px-3 py-2 text-left text-[0.95rem] transition-[background-color] duration-300 select-none ${checked ? '' : dragged ? '' : 'cursor-grab'} ${cardState}`}
                >
                  {!checked && <GripDots />}
                  <span className="flex-1">{text}</span>
                  {(picked || target) && (
                    <span aria-hidden className="absolute -top-2 right-2 rounded bg-ink px-1 font-mono text-[10px] tracking-wider text-amber-hud uppercase">
                      {picked ? 'aufgenommen' : '⇄ tauschen'}
                    </span>
                  )}
                </button>
                {checked && !ok && (
                  <p className="mt-1 px-1 text-sm text-emerald-300">
                    <span className="text-muted">richtig: </span>
                    {drill.right[drill.solution[row]]}
                  </p>
                )}
              </div>
            </Fragment>
          )
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {say}
      </p>
      {!checked && (
        <div className="mt-4">
          <Btn
            onClick={() => {
              press.current = null
              setDrag(null)
              setChecked(true)
              onAnswered(grade.correct)
            }}
          >
            Prüfen
          </Btn>
        </div>
      )}
      {checked && (
        <Feedback correct={grade.correct} explain={drill.explain}>
          {!grade.correct && (
            <p className="mt-1 text-sm">
              {grade.right} von {grade.total} richtig. In den roten Zeilen steht, welche Karte dorthin gehört.
            </p>
          )}
        </Feedback>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

/** Markierung der gewählten Bausteine nach dem Funken – Farbe plus Zeichen, damit Farbe nicht das einzige Mittel ist. */
const TILE_VERDICT: Record<BuildTileStatus, { cls: string; mark: string; title: string }> = {
  ok: { cls: 'bg-emerald-500/15 text-emerald-100', mark: '', title: '' },
  moved: { cls: 'bg-amber-hud/20 text-amber-100 underline decoration-dotted', mark: '⇄ ', title: 'steht woanders als in der Musterlösung' },
  extra: { cls: 'bg-red-500/15 text-red-200 line-through', mark: '✗ ', title: 'gehört nicht in diesen Funkspruch' },
  duplicate: { cls: 'bg-red-500/15 text-red-200 line-through', mark: '✗ ', title: 'doppelt' },
}

function Build({ drill, onAnswered }: { drill: BuildDrill; onAnswered: Answer }) {
  const [picked, setPicked] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [sel, setSel] = useState<[number, number] | null>(null)
  const pool = drill.tiles.filter((t) => !picked.includes(t.key))
  const answer = picked.map((k) => drill.tiles.find((t) => t.key === k)!.text)
  const segments = drill.exchange.transmissions[drill.transmission].segments
  // Wie beim getippten Funkspruch: freie Teile überall, Varianten gelten, Rückmeldung je Fehler
  const result = evaluateBuild(answer, segments, (r) => roleInfo(r).label)
  const correct = result.correct
  const before = drill.exchange.transmissions.slice(0, drill.transmission)
  // Die Erklärung nach einem Fehler ohne Sätze zu Störbausteinen, die man gar nicht gewählt hat
  const unchosen = pool.filter((t) => !segments.some((s) => tileMatches(t.text, s))).map((t) => t.text)
  const explain = correct ? drill.explain : explainForBuild(drill.explain, unchosen, segments)
  const shown = new Set(result.tiles.map((t) => t.status))

  return (
    <div>
      <RadioTaskHeader kind="Funkspruch-Baukasten" drill={drill} />
      {/* Eigenständige Übung: was vorher auf der Frequenz kam. Im Szenario steht das im Funk-Log. */}
      {drill.self && !checked && (
        <div className="mb-3">
          <RadioPanel exchange={drill.exchange} neutral>
            {before.length === 0 && <p className="text-sm text-muted">Frei – niemand spricht.</p>}
            {before.map((t, i) => (
              <TransmissionLine key={i} t={t} />
            ))}
          </RadioPanel>
        </div>
      )}
      <div className="min-h-14 rounded-lg border border-dashed border-phosphor-dim/60 bg-black/20 p-2">
        <div className="mb-1 font-mono text-[11px] tracking-wider text-amber-hud uppercase">Du ▸</div>
        <div className="flex flex-wrap gap-1.5">
          {picked.length === 0 && <span className="px-1 py-1 text-sm text-muted">Tippe unten die Bausteine in der richtigen Reihenfolge an …</span>}
          {picked.map((k, pos) => {
            const v = checked ? TILE_VERDICT[result.tiles[pos].status] : null
            return (
              <button
                key={k}
                disabled={checked}
                title={v?.title || undefined}
                onClick={() => setPicked(picked.filter((p) => p !== k))}
                className={`rounded-md px-2 py-1 font-mono ${v ? v.cls : 'bg-amber-hud/15 text-amber-100 hover:bg-amber-hud/25'}`}
              >
                {v?.mark}
                {drill.tiles.find((t) => t.key === k)!.text}
                {v?.title && <span className="sr-only"> ({v.title})</span>}
              </button>
            )
          })}
          {checked &&
            result.missing.map((i) => (
              <span key={`m${i}`} title="fehlt" className="rounded-md border border-dashed border-red-400/70 px-2 py-1 font-mono text-red-200">
                <span className="font-sans text-xs text-red-300">fehlt: </span>
                {segments[i].text}
              </span>
            ))}
        </div>
        {checked && (shown.has('extra') || shown.has('duplicate') || shown.has('moved') || result.missing.length > 0) && (
          <p className="mt-1.5 text-xs text-muted">
            {[
              (shown.has('extra') || shown.has('duplicate')) && '✗ gehört nicht hinein',
              shown.has('moved') && '⇄ steht woanders',
              result.missing.length > 0 && 'gestrichelt: fehlt',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
      </div>
      {!checked && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {pool.map((t) => (
            <button
              key={t.key}
              onClick={() => setPicked([...picked, t.key])}
              className="rounded-md border border-line bg-panel-2 px-2 py-1 font-mono hover:border-phosphor-dim"
            >
              {t.text}
            </button>
          ))}
        </div>
      )}
      {!checked && (
        <div className="mt-4 flex gap-2">
          <Btn
            disabled={picked.length === 0}
            onClick={() => {
              setChecked(true)
              onAnswered(correct)
            }}
          >
            Funken
          </Btn>
          {picked.length > 0 && (
            <button onClick={() => setPicked([])} className="rounded-lg border border-line px-3 py-2 text-sm text-muted hover:text-text">
              Zurücksetzen
            </button>
          )}
        </div>
      )}
      {checked && (
        <Feedback correct={correct} explain={explain}>
          {result.issues.length > 0 && (
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
              {result.issues.map((issue, i) => (
                <li key={i}>{issue}</li>
              ))}
            </ul>
          )}
          <p className="mt-1 text-sm text-muted">
            {!correct ? 'Richtig wäre:' : result.reordered ? 'Auch richtig – üblicher ist diese Reihenfolge:' : 'So sieht dein Funkspruch aufgeschlüsselt aus:'}
          </p>
          <div className="mt-2 space-y-3">
            <RadioPanel exchange={drill.exchange}>
              {drill.exchange.transmissions.map((t, ti) => (
                <TransmissionLine key={ti} t={t} selectedIndex={sel?.[0] === ti ? sel[1] : null} onSelect={(si) => setSel([ti, si])} />
              ))}
              <div className="rounded-lg bg-black/20 px-3 py-2.5">
                <SegmentDetail seg={sel ? drill.exchange.transmissions[sel[0]].segments[sel[1]] : null} />
              </div>
              <RoleLegend exchange={drill.exchange} />
            </RadioPanel>
          </div>
        </Feedback>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

/** Bestimmter Artikel zum Rollen-Label aus `content/glossary/roles.yaml` (Adressat, Rufzeichen, Position …). */
const ROLE_ARTICLE: Record<string, string> = {
  addressee: 'der',
  callsign: 'das',
  position: 'die',
  intent: 'die',
  info: 'die',
  request: 'die',
  instruction: 'die',
  value: 'der',
  proword: 'das',
  brevity: 'der',
}

/** „das Rufzeichen“, „der Adressat“ – für Sätze wie „das ist das Rufzeichen, gesucht war der Adressat“. */
function withArticle(role: string): string {
  const { label } = roleInfo(role)
  return ROLE_ARTICLE[role] ? `${ROLE_ARTICLE[role]} ${label}` : label
}

function Anatomy({ drill, onAnswered }: { drill: AnatomyDrill; onAnswered: Answer }) {
  const [picked, setPicked] = useState<number | null>(null)
  const t = drill.exchange.transmissions[drill.transmission]
  const done = picked !== null
  const correct = done && t.segments[picked].role === drill.target
  const verdicts: Record<number, 'right' | 'wrong'> = {}
  if (done) {
    t.segments.forEach((s, i) => {
      if (s.role === drill.target) verdicts[i] = 'right'
    })
    if (!correct) verdicts[picked] = 'wrong'
  }
  return (
    <div>
      <Prompt text={drill.prompt} kind="Funkspruch-Anatomie" />
      <RadioPanel exchange={drill.exchange}>
        <TransmissionLine
          t={t}
          neutral={!done}
          verdicts={verdicts}
          onSelect={
            done
              ? undefined
              : (i) => {
                  setPicked(i)
                  onAnswered(t.segments[i].role === drill.target)
                }
          }
        />
      </RadioPanel>
      {done && (
        <Feedback correct={correct} explain={drill.explain}>
          <div className="mt-2 rounded-lg bg-black/20 px-3 py-2.5">
            <SegmentDetail seg={t.segments.find((s) => s.role === drill.target) ?? null} />
          </div>
          {!correct && (
            <p className="mt-2 text-sm text-muted">
              Du hast „{t.segments[picked].text}“ gewählt – das ist {withArticle(t.segments[picked].role)}, gesucht war{' '}
              {withArticle(drill.target)}.
            </p>
          )}
        </Feedback>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

/**
 * Freitext: eine Funk-Wendung, Zahl oder Antwort eintippen – oder sprechen (wie bei den Funksprüchen). Gesprochen
 * gelten die Regeln der Erkennung (`matchSpoken`); das Transkript steht danach im Feld. Getippt zählen Ziffern nur,
 * wo die Antwort selbst Ziffern hat (`matchTyped`) – steht sie in Worten, ist die Funk-Form gefragt.
 */
function Input({ drill, onAnswered }: { drill: InputDrill; onAnswered: Answer }) {
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const [spoken, setSpoken] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const speak = useSpeakMode()
  const inputRef = useRef<HTMLInputElement>(null)
  useTypeToFocus(inputRef, speak && !checked)
  // Getippt: Zahlen in Worten, außer im CAS-Modul E3 oder wo die Antwort selbst Ziffern zulässt (Rechen- und Einstell-Aufgaben)
  const digitsOk = typedDigitsFor({ drillId: drill.id })
  const words = !digitsOk && typedNeedsWords(drill.accept)
  const check = (t: string, bySpeech: boolean) => (bySpeech ? matchSpoken(t, drill.accept) : digitsOk ? matchAny(t, drill.accept) : matchTyped(t, drill.accept))
  const match = check(text, spoken)
  const correct = match !== null
  // Gesprochen steht im Feld das Transkript mit Zahlen in Worten; gewertet wird das Transkript selbst
  const shown = spoken ? transcriptInWords(text, drill.accept) : text
  const commit = (t: string, bySpeech: boolean) => {
    if (!t.trim() || checked) return
    const ok = check(t, bySpeech) !== null
    setText(t)
    setSpoken(bySpeech)
    setChecked(true)
    // Funk-Wendung: zählt für Abzeichen wie „Mikrofon offen“ (genau getroffen = sauber)
    useApp.getState().track({ kind: 'call', correct: ok, clean: ok })
    onAnswered(ok)
  }
  return (
    <div>
      <Prompt text={drill.prompt} kind="Freitext" />
      {drill.hear ? <HearProbeView hear={drill.hear} /> : <QuotedCallsProbe prompt={drill.prompt} />}
      {!checked && (
        <>
          <SpeakToggle className="mb-2" />
          {speak && (
            <div className="mb-2">
              <SpeakPanel
                blind={false}
                hintContext={hintContextForDrill(drill.id)}
                display={(t) => transcriptInWords(t, drill.accept)}
                judge={(t) => check(t, true) !== null}
                onCommit={(t) => commit(t, true)}
              />
            </div>
          )}
        </>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          commit(text, false)
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          ref={inputRef}
          autoFocus={!speak}
          value={shown}
          disabled={checked}
          onChange={(e) => setText(e.target.value)}
          placeholder={drill.placeholder ?? (speak ? '… oder tippen' : 'Funkspruch eintippen …')}
          spellCheck={false}
          autoComplete="off"
          className="flex-1 rounded-lg border border-line bg-black/30 px-3 py-2 font-mono text-text outline-none focus:border-phosphor"
        />
        {!checked && (
          <Btn onClick={() => commit(text, false)} disabled={!text.trim()}>
            Funken
          </Btn>
        )}
      </form>
      {!checked && drill.accept.some(containsNumber) && <TypedNumbersNote digits={!words} className="mt-1.5" />}
      {drill.hint && !checked && (
        <button onClick={() => setShowHint(true)} className="mt-2 text-sm text-muted hover:text-text">
          {showHint ? `Hinweis: ${drill.hint}` : 'Hinweis anzeigen'}
        </button>
      )}
      {checked && (
        // Sagt die Erklärung nur die Lösung („Richtig ist: …“), steht sie nach einer falschen Antwort schon unter „Erwartet“
        <Feedback correct={correct} explain={!correct && restatesSolution(drill.explain, drill.accept.slice(0, 1)) ? undefined : drill.explain}>
          {correct ? (
            <>
              <SpellingNote fixes={match} spoken={spoken} />
              {spoken && shown !== text && <SpokenNumbersNote className="mt-1" />}
            </>
          ) : (
            <>
              {/* Nur die Schreibweise der Zahlen war falsch */}
              {!spoken && matchAny(text, drill.accept) && (
                <p className="mt-1 text-sm text-amber-hud">Der Wert stimmt – getippt zählt aber nur die Funk-Form in Worten.</p>
              )}
              <InputDiff got={shown} expected={drill.accept[0]} spoken={spoken} />
              {spoken && shown !== text && <SpokenNumbersNote className="mt-1" />}
            </>
          )}
        </Feedback>
      )}
    </div>
  )
}

/** Eigene Eingabe und erwartete Antwort – abweichende Wörter der Antwort sind markiert. */
function InputDiff({ got, expected, spoken = false }: { got: string; expected: string; spoken?: boolean }) {
  const have = normalizeTokens(got)
  const words = expected.split(/\s+/)
  const missing = words.map((w) => {
    const t = normalizeTokens(w)
    if (t.length === 0) return false
    // Buchstabierwörter mit einem Tippfehler zählen als getroffen (wie bei der Wertung)
    const at = (x: string) => have.findIndex((h) => sameToken(h, x))
    const hit = t.every((x) => at(x) >= 0)
    if (hit) for (const x of t) have.splice(at(x), 1)
    return !hit
  })
  return (
    <div className="mt-1 space-y-0.5 text-sm">
      <p>
        <span className="text-muted">{spoken ? 'Erkannt: ' : 'Du: '}</span>
        <span lang="en" className="font-mono">„{got}“</span>
      </p>
      <p>
        <span className="text-muted">Erwartet: </span>
        <span className="font-mono">
          {words.map((w, i) => (
            <span key={i}>
              {i > 0 && ' '}
              {missing[i] ? <mark className="rounded bg-amber-hud/25 px-0.5 text-amber-hud">{w}</mark> : w}
            </span>
          ))}
        </span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------

function Cloze({ drill, onAnswered }: { drill: ClozeDrill; onAnswered: Answer }) {
  const t = drill.exchange.transmissions[drill.transmission]
  const [values, setValues] = useState<Record<number, string>>({})
  const [checked, setChecked] = useState(false)
  // Neben dem Segmenttext gelten auch seine gleichwertigen Formulierungen (`alt`), wie bei der Funkspruch-Bewertung.
  // Zahlen in Worten zählen getippt nur in Worten (`matchTyped`) – außer im CAS-Modul E3
  const digitsOk = typedDigitsFor({ drillId: drill.id })
  const matchOf = (i: number) => (digitsOk ? matchAny : matchTyped)(values[i] ?? '', segmentAnswers(t.segments[i]))
  const blankAnswers = drill.blanks.map((b) => segmentAnswers(t.segments[b]))
  const numbers = blankAnswers.some((answers) => answers.some(containsNumber))
  const words = !digitsOk && blankAnswers.some(typedNeedsWords)
  /** Lücke falsch, aber nur weil eine Zahl in Ziffern statt in Worten steht. */
  const digitsOnly = (i: number) => !ok(i) && matchAny(values[i] ?? '', segmentAnswers(t.segments[i])) !== null
  const ok = (i: number) => matchOf(i) !== null
  const allFilled = drill.blanks.every((b) => (values[b] ?? '').trim())
  const correct = drill.blanks.every(ok)
  const before = drill.exchange.transmissions.slice(0, drill.transmission)
  // Alle Lücken gleich breit, damit die Breite nichts über die Antwort verrät
  const blankWidth = Math.max(16, ...drill.blanks.map((b) => (t.segments[b]?.text.length ?? 0) + 2))
  const submit = () => {
    if (!allFilled || checked) return
    setChecked(true)
    onAnswered(correct)
  }
  return (
    <div>
      <RadioTaskHeader kind="Lückentext" drill={drill} />
      <p className="-mt-2 mb-3 text-sm text-muted">Jede Lücke ist ein ganzer Teil des Funkspruchs, oft mehrere Wörter.</p>
      <RadioPanel exchange={drill.exchange} neutral>
        {before.map((bt, i) => (
          <TransmissionLine key={i} t={bt} />
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3"
        >
          <div className="flex shrink-0 items-center gap-2 pt-1 sm:w-44">
            <span className={`h-2 w-2 rounded-full ${t.you ? 'bg-amber-hud' : 'bg-phosphor'}`} />
            <span className={`font-mono text-xs tracking-wide uppercase ${t.you ? 'text-amber-hud' : 'text-phosphor'}`}>{t.you ? 'Du' : t.speaker}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {t.segments.map((seg, i) => {
              if (!drill.blanks.includes(i)) {
                return (
                  <span key={i} className="rounded-md bg-white/5 px-2 py-1 font-mono text-[0.95rem]">
                    {seg.text}
                  </span>
                )
              }
              const verdict = checked ? (ok(i) ? 'border-emerald-400' : 'border-red-400') : 'border-phosphor-dim focus:border-phosphor'
              return (
                <input
                  key={i}
                  autoFocus={i === drill.blanks[0]}
                  disabled={checked}
                  value={values[i] ?? ''}
                  onChange={(e) => setValues({ ...values, [i]: e.target.value })}
                  // Neutral: Rolle oder Länge würden die Lösung verraten („Zahlenwert“, wo „runway two seven“ gefragt ist)
                  placeholder="…"
                  aria-label={`Lücke ${drill.blanks.indexOf(i) + 1}`}
                  spellCheck={false}
                  autoComplete="off"
                  style={{ width: `${blankWidth}ch` }}
                  className={`rounded-md border bg-black/30 px-2 py-1 font-mono text-[0.95rem] outline-none ${verdict}`}
                />
              )
            })}
            <button type="submit" className="hidden" />
          </div>
        </form>
      </RadioPanel>
      {!checked && numbers && <TypedNumbersNote digits={!words} className="mt-2" />}
      {!checked && (
        <div className="mt-4">
          <Btn disabled={!allFilled} onClick={submit}>
            Funken
          </Btn>
        </div>
      )}
      {checked && (
        <Feedback correct={correct} explain={drill.explain}>
          {correct && <SpellingNote fixes={drill.blanks.flatMap((b) => matchOf(b) ?? [])} />}
          {!correct && drill.blanks.some(digitsOnly) && (
            <p className="mt-1 text-sm text-amber-hud">Der Wert stimmt – getippt zählen Zahlen aber nur in Worten, so wie du sie sprichst.</p>
          )}
          {!correct && (
            <p className="mt-1 text-sm">
              Richtig: <span className="font-mono">{t.segments.map((s) => s.text).join(', ')}</span>
            </p>
          )}
        </Feedback>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

function SequenceItemView({ item, n }: { item: SequenceItem; n?: number }) {
  return (
    <span className="flex items-start gap-2 text-left">
      {n !== undefined && <span className="font-mono text-phosphor">{n}.</span>}
      <span>
        {item.speaker && <span className="mr-2 font-mono text-xs tracking-wide text-muted uppercase">{item.speaker}</span>}
        <span className={item.speaker ? 'font-mono' : ''}>{item.label}</span>
      </span>
    </span>
  )
}

/** ▶ für einen Eintrag der Reihenfolge, der eine Übertragung ist (neben dem Eintrag, nicht darin). */
function SequencePlay({ t }: { t: ResolvedTransmission }) {
  const line = useLineAudio(t)
  if (!line) return null
  return (
    <button
      type="button"
      onClick={line.state === 'idle' ? line.play : line.stop}
      onMouseEnter={line.warm}
      title={line.state === 'idle' ? 'Anhören' : 'Stopp'}
      aria-label={line.state === 'idle' ? `Funkspruch von ${line.speaker} anhören` : 'Wiedergabe stoppen'}
      className="shrink-0 rounded-md border border-line bg-panel-2 px-2.5 text-phosphor hover:border-phosphor-dim"
    >
      {line.state === 'idle' ? '▶' : line.state === 'preparing' ? '…' : '■'}
    </button>
  )
}

/** Reihenfolge; stammen die Einträge aus einem Funkspruch, lassen sie sich anhören. */
function Sequence({ drill, onAnswered }: { drill: SequenceDrill; onAnswered: Answer }) {
  const body = <SequenceBody drill={drill} onAnswered={onAnswered} />
  return drill.exchange ? <ExchangeAudio transmissions={drill.exchange.transmissions}>{body}</ExchangeAudio> : body
}

function SequenceBody({ drill, onAnswered }: { drill: SequenceDrill; onAnswered: Answer }) {
  const [order, setOrder] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const byKey = (k: string) => drill.items.find((i) => i.key === k)!
  const pool = drill.items.filter((i) => !order.includes(i.key))
  const correct = order.length === drill.solution.length && order.every((k, i) => k === drill.solution[i])
  // Die gelegte Reihenfolge anhören – nie die Lösung (die spielte „Alle abspielen“ in Funkspruch-Reihenfolge)
  const heard = drill.exchange
    ? order.map((k) => byKey(k).t).flatMap((t) => (t ? [drill.exchange!.transmissions.indexOf(t)] : [])).filter((i) => i >= 0)
    : []
  return (
    <div>
      <Prompt text={drill.prompt} kind="Reihenfolge" />
      {heard.length >= 2 && (
        <div className="mb-1.5 flex justify-end">
          <PlayAllButton order={heard} label="Deine Reihenfolge anhören" />
        </div>
      )}
      <div className="min-h-14 space-y-1.5 rounded-lg border border-dashed border-phosphor-dim/60 bg-black/20 p-2">
        {order.length === 0 && <p className="px-1 py-1 text-sm text-muted">Tippe die Einträge unten in der richtigen Reihenfolge an …</p>}
        {order.map((k, i) => {
          const verdict = checked ? (drill.solution[i] === k ? 'border-emerald-400' : 'border-red-400') : 'border-line'
          return (
            <div key={k} className="flex items-stretch gap-1.5">
              <button
                disabled={checked}
                onClick={() => setOrder(order.filter((o) => o !== k))}
                className={`block min-w-0 flex-1 rounded-md border bg-panel-2 px-3 py-2 ${verdict}`}
              >
                <SequenceItemView item={byKey(k)} n={i + 1} />
              </button>
              {byKey(k).t && <SequencePlay t={byKey(k).t!} />}
            </div>
          )
        })}
      </div>
      {!checked && (
        <div className="mt-3 space-y-1.5">
          {pool.map((it) => (
            <div key={it.key} className="flex items-stretch gap-1.5">
              <button
                onClick={() => setOrder([...order, it.key])}
                className="block min-w-0 flex-1 rounded-md border border-line bg-panel-2 px-3 py-2 hover:border-phosphor-dim"
              >
                <SequenceItemView item={it} />
              </button>
              {it.t && <SequencePlay t={it.t} />}
            </div>
          ))}
        </div>
      )}
      {!checked && (
        <div className="mt-4">
          <Btn
            disabled={pool.length > 0}
            onClick={() => {
              setChecked(true)
              onAnswered(correct)
            }}
          >
            Prüfen
          </Btn>
        </div>
      )}
      {checked && (
        <Feedback correct={correct} explain={drill.explain}>
          {!correct && (
            <ol className="mt-2 space-y-1 text-sm">
              {drill.solution.map((k, i) => (
                <li key={k}>
                  <SequenceItemView item={byKey(k)} n={i + 1} />
                </li>
              ))}
            </ol>
          )}
        </Feedback>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

function Form({ drill, onAnswered }: { drill: FormDrill; onAnswered: Answer }) {
  const [values, setValues] = useState<string[]>(drill.fields.map(() => ''))
  const [checked, setChecked] = useState(false)
  const matchOf = (i: number) => matchAny(values[i], drill.fields[i].accept)
  const ok = (i: number) => matchOf(i) !== null
  const correct = drill.fields.every((_, i) => ok(i))
  const allFilled = values.every((v) => v.trim())
  const submit = () => {
    if (!allFilled || checked) return
    setChecked(true)
    onAnswered(correct)
  }
  const shown = drill.exchange
    ? drill.transmission !== undefined
      ? [drill.exchange.transmissions[drill.transmission]]
      : drill.exchange.transmissions
    : []
  return (
    <div>
      <Prompt text={drill.prompt} kind="Mitschreiben" />
      {!drill.exchange && <QuotedCallsProbe prompt={drill.prompt} />}
      {drill.chart && (
        <div className="mb-3">
          <Chart data={drill.chart} />
        </div>
      )}
      {drill.context && (
        <div className="mb-3 rounded-lg border border-line bg-black/20 px-4 py-3 font-mono text-[0.95rem]">
          <InlineMarkdown text={drill.context} />
        </div>
      )}
      {drill.exchange && (
        <div className="mb-3">
          <RadioPanel exchange={drill.exchange} listen>
            {shown.map((t, i) => (
              <TransmissionLine key={i} t={t} neutral />
            ))}
          </RadioPanel>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="grid gap-2 sm:grid-cols-2"
      >
        {drill.fields.map((f, i) => (
          <label key={i} className="block">
            <span className="mb-1 block text-sm text-muted">{f.label}</span>
            <input
              autoFocus={i === 0}
              disabled={checked}
              value={values[i]}
              onChange={(e) => setValues(values.map((v, j) => (j === i ? e.target.value : v)))}
              placeholder={f.placeholder}
              spellCheck={false}
              autoComplete="off"
              className={`w-full rounded-lg border bg-black/30 px-3 py-2 font-mono outline-none ${checked ? (ok(i) ? 'border-emerald-400' : 'border-red-400') : 'border-line focus:border-phosphor'}`}
            />
            {checked && !ok(i) && <span className="mt-0.5 block text-xs text-red-300">Richtig: {f.accept[0]}</span>}
            {checked && ok(i) && <SpellingNote fixes={matchOf(i) ?? []} />}
          </label>
        ))}
        <button type="submit" className="hidden" />
      </form>
      {!checked && (
        <div className="mt-4">
          <Btn disabled={!allFilled} onClick={submit}>
            Prüfen
          </Btn>
        </div>
      )}
      {checked && <Feedback correct={correct} explain={drill.explain} />}
    </div>
  )
}

// ---------------------------------------------------------------------------

function CallDrillView({ drill, onAnswered }: { drill: CallDrill; onAnswered: Answer }) {
  const [done, setDone] = useState(false)
  const visible = drill.exchange.transmissions.map((t, i) => ({ t, i })).filter(({ t }) => !t.skip)
  const heard = visible.slice(0, drill.heard)
  const after = done ? visible.filter(({ i }) => i !== drill.transmission).slice(drill.heard) : []
  const expected = drill.transmission !== null ? drill.exchange.transmissions[drill.transmission] : undefined
  return (
    <div>
      <RadioTaskHeader kind={drill.expect === 'silence' ? 'Funkdisziplin' : 'Funkspruch'} drill={drill} />
      <RadioPanel exchange={drill.exchange} listen neutral>
        {heard.length === 0 && <p className="text-sm text-muted">Frei – niemand spricht.</p>}
        {heard.map(({ t, i }) => (
          <TransmissionLine key={i} t={t} />
        ))}
        {after.map(({ t, i }) => (
          <div key={i} className="opacity-80">
            <TransmissionLine t={t} />
          </div>
        ))}
      </RadioPanel>
      <div className="mt-4">
        <CallInput
          expected={expected}
          expectSilence={drill.expect === 'silence'}
          hint={drill.hint}
          explain={drill.explain}
          hintContext={hintContextForExchange(drill.exchange)}
          typedDigits={typedDigitsFor({ drillId: drill.id })}
          onDone={(r) => {
            setDone(true)
            onAnswered(r.correct)
          }}
        />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

function readNumber(input: string): number | null {
  const n = toItems(input).find((i) => i.kind === 'num')
  return n && n.kind === 'num' ? n.n : null
}

function PlotDrillView({ drill, onAnswered }: { drill: PlotDrill; onAnswered: Answer }) {
  const p = drill.picture
  const g = p.groups[drill.group]
  const [pick, setPick] = useState<Point | null>(null)
  const [bearing, setBearing] = useState('')
  const [range, setRange] = useState('')
  const [result, setResult] = useState<{ correct: boolean; text: string } | null>(null)
  const origin = drill.mode === 'braa' ? p.own : { x: 0, y: 0 }
  const trueBearing = bearingDeg(origin, g)
  const trueRange = Math.round(distNm(origin, g))
  const fmt = (b: number, r: number) => `${String(b).padStart(3, '0')}/${r}`

  const checkPlace = () => {
    if (!pick) return
    const miss = distNm(pick, g)
    const allowed = Math.max(drill.rangeTolerance * 2, 0.12 * distNm({ x: 0, y: 0 }, g))
    const userB = bearingDeg({ x: 0, y: 0 }, pick)
    const userR = Math.round(distNm({ x: 0, y: 0 }, pick))
    const correct = miss <= allowed
    setResult({
      correct,
      text: `Du hast bullseye ${fmt(userB, userR)} gesetzt, richtig ist ${fmt(bearingDeg({ x: 0, y: 0 }, g), Math.round(distNm({ x: 0, y: 0 }, g)))} – Abweichung ${Math.round(miss)} NM (erlaubt ${Math.round(allowed)} NM).`,
    })
    onAnswered(correct)
  }

  const checkRead = () => {
    const b = readNumber(bearing)
    const r = readNumber(range)
    if (b === null || r === null) return
    const okB = angleDiff(b, trueBearing) <= drill.bearingTolerance
    const okR = Math.abs(r - trueRange) <= drill.rangeTolerance
    const correct = okB && okR
    const tip =
      !okB && angleDiff(b, (trueBearing + 180) % 360) <= drill.bearingTolerance
        ? ' Tipp: Du hast die Gegenrichtung genommen – die Peilung zeigt immer VOM Bezugspunkt ZUR Gruppe.'
        : ''
    setResult({
      correct,
      text: `Du: ${fmt(b, r)}, richtig: ${fmt(trueBearing, trueRange)} (Toleranz ±${drill.bearingTolerance}° / ±${drill.rangeTolerance} NM).${tip}`,
    })
    onAnswered(correct)
  }

  const revealed = result !== null
  const showGroups = drill.mode === 'place' ? (revealed ? p.groups.map((_, i) => i) : []) : [drill.group]
  const markers: ScopeMarker[] = []
  if (pick) markers.push({ ...pick, tone: 'user', label: 'du' })
  const lines: [Point, Point][] = revealed && pick ? [[pick, g]] : drill.mode === 'braa' && revealed ? [[p.own, g]] : []
  const context = drill.context ?? (drill.mode === 'place' && !drill.exchange ? `„${groupCallText(drill)}“` : undefined)

  return (
    <div>
      <Prompt text={drill.prompt} kind="Lagebild" />
      {context && (
        <div className="mb-3 rounded-lg border border-line bg-black/20 px-4 py-3 font-mono text-[0.95rem]">
          <InlineMarkdown text={context} />
        </div>
      )}
      {drill.exchange && (
        <div className="mb-3">
          <RadioPanel exchange={drill.exchange} listen>
            {drill.exchange.transmissions.map((t, i) => (t.skip ? null : <TransmissionLine key={i} t={t} />))}
          </RadioPanel>
        </div>
      )}
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <div className="w-full max-w-[clamp(460px,32vw,640px)]">
          <Scope
            picture={p}
            showGroups={showGroups}
            highlight={drill.group}
            showOwn={drill.mode !== 'bullseye' || revealed}
            markers={markers}
            lines={lines}
            onPick={drill.mode === 'place' && !revealed ? setPick : undefined}
          />
          <div className="mt-2">
            <ScopeLegend showOwn={drill.mode !== 'bullseye'} />
          </div>
        </div>
        <div className="w-full flex-1">
          {drill.mode === 'place' ? (
            <>
              <p className="text-sm text-muted">Tippe auf die Karte, wo die Gruppe steht. Peilung VOM Bullseye, Entfernung in NM.</p>
              {pick && !revealed && (
                <p className="mt-2 font-mono text-sm text-amber-hud">
                  bullseye {fmt(bearingDeg({ x: 0, y: 0 }, pick), Math.round(distNm({ x: 0, y: 0 }, pick)))}
                </p>
              )}
              {!revealed && (
                <div className="mt-3">
                  <Btn disabled={!pick} onClick={checkPlace}>
                    Prüfen
                  </Btn>
                </div>
              )}
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                checkRead()
              }}
              className="grid gap-2"
            >
              <p className="text-sm text-muted">
                {drill.mode === 'braa'
                  ? 'Peilung und Entfernung VON DIR (blaues Dreieck) zur roten Gruppe.'
                  : 'Peilung und Entfernung VOM Bullseye zur roten Gruppe.'}
              </p>
              <label className="block">
                <span className="mb-1 block text-sm text-muted">Peilung (°)</span>
                <input
                  autoFocus
                  disabled={revealed}
                  value={bearing}
                  onChange={(e) => setBearing(e.target.value)}
                  placeholder="z. B. 045"
                  className="w-full rounded-lg border border-line bg-black/30 px-3 py-2 font-mono outline-none focus:border-phosphor"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-muted">Entfernung (NM)</span>
                <input
                  disabled={revealed}
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  placeholder="z. B. 40"
                  className="w-full rounded-lg border border-line bg-black/30 px-3 py-2 font-mono outline-none focus:border-phosphor"
                />
              </label>
              <button type="submit" className="hidden" />
              {!revealed && (
                <div className="mt-1">
                  <Btn disabled={readNumber(bearing) === null || readNumber(range) === null} onClick={checkRead}>
                    Prüfen
                  </Btn>
                </div>
              )}
            </form>
          )}
          {result && (
            <Feedback correct={result.correct} explain={drill.explain}>
              <p className="mt-1 text-sm">{result.text}</p>
            </Feedback>
          )}
        </div>
      </div>
    </div>
  )
}

function groupCallText(drill: PlotDrill): string {
  const p = drill.picture
  const g = p.groups[drill.group]
  const b = bearingDeg({ x: 0, y: 0 }, g)
  const r = Math.round(distNm({ x: 0, y: 0 }, g))
  return `${g.name} bullseye ${String(b).padStart(3, '0')}/${r}, ${Math.round(g.altFt / 1000)} thousand, ${g.id}`
}

// ---------------------------------------------------------------------------

const ELEMENT_LABELS: Record<string, string> = {
  atis: 'ATIS-Frequenz',
  clearance: 'Clearance Delivery',
  ground: 'Ground-Frequenz',
  tower: 'Tower-Frequenz',
  approach: 'Approach-Frequenz',
  departure: 'Departure-Frequenz',
  elevation: 'Platzhöhe',
  tacan: 'TACAN',
  navaid: 'Navigationshilfe',
  course: 'Endanflugkurs',
  faf: 'Final Approach Fix (FAF)',
  da: 'Entscheidungs- bzw. Mindesthöhe',
  msa: 'Mindestsicherheitshöhe (MSA)',
  missed: 'Fehlanflugverfahren',
  minima: 'Minima-Zeile',
  iaf: 'Initial Approach Fix (IAF)',
}

function chartElementLabel(id: string): string {
  return id.startsWith('rwy:') ? `Runway ${id.slice(4)}` : (ELEMENT_LABELS[id] ?? id)
}

/**
 * Platzrunden-Schema: auf die gesuchte Stelle tippen (Beschriftungen ausgeblendet). Mehrere Ziele = Mehrfachauswahl mit
 * „Prüfen“. Danach erscheinen die Namen, Richtiges grün, falsch Gewähltes rot, und das Kärtchen erklärt die Stellen.
 */
function PatternTapView({ drill, onAnswered }: { drill: PatternTapDrill; onAnswered: Answer }) {
  const [picked, setPicked] = useState<PatternPos[]>([])
  const [done, setDone] = useState(false)
  const submit = (sel: PatternPos[]) => {
    setPicked(sel)
    setDone(true)
    onAnswered(gradePatternTap(drill.targets, sel).correct)
  }
  const name = (p: PatternPos) => {
    const t = patternText(p, drill.variant)
    return `${t.de} (${t.en})`
  }
  const { correct: right, wrong } = gradePatternTap(drill.targets, picked)
  const correct = done && right
  return (
    <div>
      <Prompt text={drill.prompt} kind={drill.multi ? 'Platzrunde · Mehrfachauswahl' : 'Platzrunde'} />
      {drill.hear && <HearProbeView hear={drill.hear} />}
      {!done && (
        <p className="-mt-2 mb-3 text-sm text-muted">
          {drill.multi ? 'Tippe alle zutreffenden Stellen im Schema an, dann prüfen.' : 'Tippe auf die passende Stelle im Schema.'}
        </p>
      )}
      <PatternSketch
        airfield={drill.scene.airfield}
        runway={drill.scene.runway}
        wind={drill.scene.wind}
        variant={drill.variant}
        side={drill.side}
        atc={drill.atc}
        hideLabels={!done}
        annotate={done}
        note={drill.targets[0]}
        picked={picked}
        correct={done ? drill.targets : undefined}
        vars={drill.callsign ? { callsign: drill.callsign } : undefined}
        onPick={
          done
            ? undefined
            : (p) => (drill.multi ? setPicked((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p])) : submit([p]))
        }
      />
      {drill.multi && !done && (
        <div className="mt-4">
          <Btn disabled={picked.length === 0} onClick={() => submit(picked)}>
            Prüfen
          </Btn>
        </div>
      )}
      {done && (
        <Feedback correct={correct} explain={drill.explain}>
          {!correct && (
            <p className="mt-1 text-sm">
              {wrong.length > 0 && <>Du hast {wrong.map((p) => `„${name(p)}“`).join(', ')} gewählt. </>}
              Richtig: {drill.targets.map(name).join(' und ')} (grün markiert).
            </p>
          )}
        </Feedback>
      )}
    </div>
  )
}

function ChartTapView({ drill, onAnswered }: { drill: ChartTapDrill; onAnswered: Answer }) {
  const [picked, setPicked] = useState<string | null>(null)
  const correct = picked !== null && drill.targets.includes(picked)
  const marks: Record<string, ChartMark> = {}
  if (picked) {
    for (const t of drill.targets) marks[t] = 'right'
    if (!correct) marks[picked] = 'wrong'
  }
  return (
    <div>
      <Prompt text={drill.prompt} kind="Karte" />
      <p className="-mt-2 mb-3 text-sm text-muted">Tippe auf das passende Element der Karte.</p>
      <Chart
        data={drill.chart}
        marks={marks}
        onTap={
          picked
            ? undefined
            : (id) => {
                setPicked(id)
                onAnswered(drill.targets.includes(id))
              }
        }
      />
      {picked && (
        <Feedback correct={correct} explain={drill.explain}>
          {!correct && (
            <p className="mt-1 text-sm">
              Du hast „{chartElementLabel(picked)}“ gewählt. Richtig: {drill.targets.map(chartElementLabel).join(' oder ')} (grün markiert).
            </p>
          )}
        </Feedback>
      )}
    </div>
  )
}
