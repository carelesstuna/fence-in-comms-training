/**
 * Übungskomponenten: `DrillView` zeigt jede Übungsart (`drill.kind`) mit ihrer Ansicht. Die Ansichten stehen hier,
 * nur Gedächtnisübung (`MemoryDrill.tsx`) und 9-Line-Decoder (`NineLine.tsx`) haben eigene Dateien.
 */
import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from 'react'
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
import {
  evaluateBuild,
  explainForBuild,
  tileMatches,
  type BuildTileStatus,
} from '../core/drills/resolve'
import { restatesSolution } from '../core/drills/solution'
import {
  gradeMatch,
  matchKey,
  matchStep,
  startUi,
  type MatchAction,
  type MatchUi,
} from '../core/drills/match'
import { gradePatternTap } from '../core/drills/grade'
import {
  containsNumber,
  matchAny,
  matchTyped,
  normalizeTokens,
  sameToken,
  segmentAnswers,
  typedNeedsWords,
  type SpellingFix,
} from '../core/phraseology/normalize'
import { t, type MessageKey } from '../core/i18n'
import { InlineMarkdown } from './Markdown'
import { RadioPanel, RoleLegend, SegmentDetail, TransmissionLine } from './CallAnatomy'
import { RadioTaskHeader } from './RadioFrame'
import { roleInfo } from '../ui/roles'
import { matchSpoken } from '../core/scoring/score'
import { angleDiff, bearingDeg, distNm, type Point } from '../core/random/geo'
import { CallInput } from './CallInput'
import type { CallResult } from '../ui/scoring'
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
import { repliesTo } from '../core/drills/gegenstelle'
import { callDrillLog } from '../ui/callLog'
import { formCorrect, formFeedback, type FieldVerdict } from '../core/drills/form'
import { ownText } from '../ui/debriefing'
import { maskQuotedCalls, quotedCalls } from '../core/audio/quoted'
import {
  bullseyeOf,
  fieldsForPick,
  formatFix,
  gradePlace,
  pickFromFields,
  readNumber,
} from '../ui/plot'
import { CHOICE_KEYS, choiceKeyRange, focusAfterRemoval } from '../core/keys'
import { KeyHint } from './KeyHint'
import { rich } from '../ui/rich'

type Answer = (correct: boolean) => void
/**
 * Was eingegeben bzw. gewählt wurde – fürs Debriefing und die Nacharbeiten: getippt bzw. erkannt (Freitext, Funkspruch,
 * Readback; geschwiegen: leer), die Lücken, die gewählten Optionen, die Bausteine, die Felder. Kommt vor `onAnswered`.
 */
type Values = (values: string[]) => void

/**
 * Eine Übung. `blind` (Checkride): Das Formular zeigt nach dem Absenden keine Rückmeldung. `onValues` meldet die
 * Eingabe, damit das Debriefing sie neben der Lösung zeigen kann.
 */
export function DrillView({
  drill,
  onAnswered,
  blind = false,
  onValues,
}: {
  drill: ResolvedDrill
  onAnswered: Answer
  blind?: boolean
  onValues?: Values
}) {
  switch (drill.kind) {
    case 'choice':
      return <Choice drill={drill} onAnswered={onAnswered} onValues={onValues} />
    case 'match':
      return <Match drill={drill} onAnswered={onAnswered} />
    case 'build':
      return <Build drill={drill} onAnswered={onAnswered} onValues={onValues} />
    case 'anatomy':
      return <Anatomy drill={drill} onAnswered={onAnswered} />
    case 'input':
      return <Input drill={drill} onAnswered={onAnswered} onValues={onValues} />
    case 'cloze':
      return <Cloze drill={drill} onAnswered={onAnswered} onValues={onValues} />
    case 'memory':
      return <MemoryDrillView drill={drill} onAnswered={onAnswered} />
    case 'sequence':
      return <Sequence drill={drill} onAnswered={onAnswered} />
    case 'form':
      return <Form drill={drill} onAnswered={onAnswered} blind={blind} onValues={onValues} />
    case 'call':
      return <CallDrillView drill={drill} onAnswered={onAnswered} onValues={onValues} />
    case 'plot':
      return <PlotDrillView drill={drill} onAnswered={onAnswered} />
    case 'chart-tap':
      return <ChartTapView drill={drill} onAnswered={onAnswered} />
    case 'pattern-tap':
      return <PatternTapView drill={drill} onAnswered={onAnswered} />
    case 'nineline':
      return <NineLineDrillView drill={drill} onAnswered={onAnswered} onValues={onValues} />
  }
}

function Prompt({ text, kind, id }: { text: string; kind: string; id?: string }) {
  return (
    <div className="mb-4">
      <div className="mb-1 font-mono text-xs tracking-[0.2em] text-phosphor uppercase">{kind}</div>
      <div className="text-lg" id={id}>
        <InlineMarkdown text={text} />
      </div>
    </div>
  )
}

export function Feedback({
  correct,
  explain,
  children,
}: {
  correct: boolean
  explain?: string
  children?: ReactNode
}) {
  return (
    <div
      className={`mt-4 rounded-lg border px-4 py-3 ${correct ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-red-400/40 bg-red-500/10'}`}
      role="status"
    >
      <div className={`font-semibold ${correct ? 'text-emerald-300' : 'text-red-300'}`}>
        {t(correct ? 'drills.feedback.correct' : 'drills.feedback.notQuite')}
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
  const word = (s: string) => <span className="font-mono text-text">{s}</span>
  return (
    <p className="mt-1 text-sm text-muted">
      {t(spoken ? 'drills.spelling.spokenLabel' : 'drills.spelling.typedLabel')}{' '}
      {fixes.map((f, i) => (
        <span key={i}>
          {i > 0 && ', '}
          {rich(
            t(
              spoken ? 'drills.spelling.spokenItem' : 'drills.spelling.typedItem',
              f.got,
              cap(f.want),
            ),
            { word },
          )}
        </span>
      ))}
    </p>
  )
}

/**
 * Hauptknopf einer Übung. In einem Formular mit eigenem onSubmit: `type="submit"` ohne onClick – sonst prüft ein Klick
 * zweimal (erst onClick, dann das Absenden).
 */
function Btn({
  children,
  onClick,
  disabled,
  ref,
  type,
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  ref?: Ref<HTMLButtonElement>
  type?: 'button' | 'submit'
}) {
  return (
    <button
      ref={ref}
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  )
}

/**
 * Aufgabentext, in dem Funkspruch-Zitate verdeckt sind, solange die Schwierigkeit ihren Text verbirgt – sie stehen zum
 * Anhören darunter (`QuotedCallsProbe`). `hidden`: noch nicht beantwortet und die Zitate sind die Hörprobe.
 */
function useMaskedPrompt(prompt: string, hidden: boolean): string {
  const { difficulty } = useRadioAudio()
  return hidden && difficulty !== 'easy' ? maskQuotedCalls(prompt) : prompt
}

/**
 * Hörprobe über einer Auswahl- oder Freitext-Übung: die Übertragung zum Abspielen (z. B. der Ruf, dessen Lesbarkeit du
 * meldest). Ohne Sprachausgabe steht dort, was du gehört hättest. Auf „Mittel“ und „Schwer“ ist ihr Text verborgen, bis
 * die Aufgabe beantwortet ist.
 */
function HearProbeView({ hear, answered }: { hear: HearProbe; answered: boolean }) {
  const audio = useRadioAudio()
  const tx = hear.exchange.transmissions[hear.transmission]
  if (!tx) return null
  const silent = !audio.enabled || !audio.available
  return (
    <div className="mb-4 space-y-2">
      <RadioPanel exchange={hear.exchange} neutral listen answered={answered}>
        <TransmissionLine t={tx} />
      </RadioPanel>
      {silent && hear.noAudio && (
        <p className="rounded-md border border-amber-hud/30 bg-amber-hud/5 px-3 py-2 text-sm text-amber-100">
          {t('drills.hear.noAudio', hear.noAudio)}
        </p>
      )}
    </div>
  )
}

/**
 * Funksprüche, die nur als Zitat in der Aufgabe stehen („Batumi Tower: „…““), zum Anhören. Nur mit eingeschalteter
 * Sprachausgabe – ohne Ton wäre es dieselbe Zeile noch einmal. Wie eine Hörprobe: Auf „Mittel“ und „Schwer“ sind die
 * Zitate verborgen, auch im Aufgabentext (`useMaskedPrompt`).
 */
function QuotedCallsProbe({ prompt, answered }: { prompt: string; answered: boolean }) {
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
      <ExchangeAudio transmissions={lines} listen answered={answered}>
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-xs text-muted">{t('drills.hear.quotedCalls')}</span>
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

function Choice({
  drill,
  onAnswered,
  onValues,
}: {
  drill: ChoiceDrill
  onAnswered: Answer
  onValues?: Values
}) {
  const [picked, setPicked] = useState<number[]>([])
  const [done, setDone] = useState(false)
  const prompt = useMaskedPrompt(drill.prompt, !done && !drill.hear)
  const isCorrect = (sel: number[]) =>
    sel.length === drill.correct.length && drill.correct.every((c) => sel.includes(c))
  const keys = choiceKeyRange(drill.options.length)
  const submit = (sel: number[]) => {
    setPicked(sel)
    setDone(true)
    onValues?.(sel.map((i) => drill.options[i]))
    onAnswered(isCorrect(sel))
  }
  return (
    <div>
      <Prompt
        text={prompt}
        kind={t(drill.multi ? 'drills.choice.kindMulti' : 'drills.choice.kind')}
      />
      {drill.hear ? (
        <HearProbeView hear={drill.hear} answered={done} />
      ) : (
        <QuotedCallsProbe prompt={drill.prompt} answered={done} />
      )}
      {drill.multi && !done && (
        <p className="-mt-2 mb-3 text-sm text-muted">{t('drills.choice.multiHint')}</p>
      )}
      {!done && keys && (
        <div className="-mt-2 mb-2 flex justify-end">
          <KeyHint
            keys={t('drills.choice.keys', keys)}
            title={t(drill.multi ? 'drills.choice.keysTitleMulti' : 'drills.choice.keysTitle')}
          />
        </div>
      )}
      <div className="grid gap-2" data-choice-group>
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
              // Zifferntasten 1–9 lösen die Antwort aus (src/ui/step-keys.ts)
              data-choice-key={!done && i < CHOICE_KEYS ? i + 1 : undefined}
              onClick={() =>
                drill.multi
                  ? setPicked(isPicked ? picked.filter((p) => p !== i) : [...picked, i])
                  : submit([i])
              }
              className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-left transition ${drill.mono ? 'font-mono' : ''} ${state}`}
            >
              {drill.multi && (
                <span aria-hidden className="mt-0.5 font-mono text-phosphor">
                  {isPicked ? '[x]' : '[ ]'}
                </span>
              )}
              <span className="flex-1" lang={drill.mono ? 'en' : undefined}>
                {o}
              </span>
              {/* Nicht nur Farbe: Die richtige Antwort und die falsch gewählte stehen auch als Text da */}
              {done && isRight && (
                <span className="shrink-0 font-sans text-sm font-semibold text-emerald-300">
                  {t('drills.choice.right')}
                </span>
              )}
              {done && isPicked && !isRight && (
                <span className="shrink-0 font-sans text-sm font-semibold text-red-300">
                  {t('drills.choice.wrong')}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {drill.multi && !done && (
        <div className="mt-4">
          <Btn disabled={picked.length === 0} onClick={() => submit(picked)}>
            {t('common.check')}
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
      {[1, 5].map((cx) =>
        [1, 5, 9].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1} />),
      )}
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
      setSay(
        t(
          'drills.match.swapped',
          pair[0] + 1,
          cardText(next.order, pair[0]),
          pair[1] + 1,
          cardText(next.order, pair[1]),
        ),
      )
      setFlash(pair)
      window.setTimeout(() => setFlash((f) => (f === pair ? null : f)), 600)
    } else if (next.picked !== null && ui.picked === null) {
      setSay(t('drills.match.picked', cardText(next.order, next.picked)))
    } else if (next.picked === null && ui.picked !== null) {
      setSay(t('drills.match.putBack'))
    }
    return next
  }

  /** Zeile unter dem Zeiger – nur nach der Höhe, damit auch ein Ablegen neben der Karte (auf der linken Seite) zählt. */
  const rowAt = (x: number, y: number): number | null => {
    const box = listRef.current?.getBoundingClientRect()
    if (!box || x < box.left - 48 || x > box.right + 48 || y < box.top - 24 || y > box.bottom + 24)
      return null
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
      setSay(t('drills.match.dragCancelled'))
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
      <Prompt text={drill.prompt} kind={t('drills.match.kind')} />
      {!checked && (
        <div className="-mt-2 mb-3 text-sm text-muted">
          <p>{t('drills.match.intro')}</p>
          <p id={hintId} className="mt-0.5 text-xs">
            {t('drills.match.keyboard')}
          </p>
        </div>
      )}
      {/* data-own-arrows: ←/→ blättern hier nicht (src/ui/step-keys.ts), Enter auf einer Karte löst die Karte aus */}
      <div
        ref={listRef}
        data-own-arrows
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setUi((s) => matchStep(s, { type: 'focus', row: null }))
        }}
        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-2 gap-y-2"
      >
        {drill.left.map((l, row) => {
          const text = cardText(ui.order, row)
          const ok = grade.rows[row]
          const dragged = drag?.from === row
          const picked = !checked && ui.picked === row
          const target =
            !checked &&
            (drag
              ? drag.over === row && drag.from !== row
              : ui.picked !== null && ui.picked !== row && ui.cursor === row)
          const flashing = flash !== null && flash.includes(row)
          const over =
            drag && dragged && drag.over !== null && drag.over !== row
              ? cardText(ui.order, drag.over)
              : null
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
          const leftState = checked
            ? ok
              ? 'border-emerald-400/60'
              : 'border-red-400/60'
            : picked || target
              ? 'border-amber-hud/50'
              : 'border-line'
          return (
            <Fragment key={row}>
              {/* Kurze Einträge (Funksprüche, Begriffe) in Mono, ganze Sätze in normaler Schrift – lesbarer */}
              <div
                className={`flex items-center rounded-lg border bg-panel-2 px-3 py-2 ${l.length > 48 ? 'text-[0.95rem]' : 'font-mono'} ${leftState}`}
              >
                {l}
              </div>
              <div
                aria-hidden
                className={`flex items-center font-mono ${checked ? (ok ? 'text-emerald-300' : 'text-red-300') : 'text-muted'}`}
              >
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
                  aria-label={t('drills.match.cardLabel', text, l, checked ? ok : undefined)}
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
                  style={
                    dragged && drag
                      ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` }
                      : undefined
                  }
                  className={`relative flex flex-1 touch-none items-center gap-2 rounded-lg border px-3 py-2 text-left text-[0.95rem] transition-[background-color] duration-300 select-none ${checked ? '' : dragged ? '' : 'cursor-grab'} ${cardState}`}
                >
                  {!checked && <GripDots />}
                  <span className="flex-1">{text}</span>
                  {(picked || target) && (
                    <span
                      aria-hidden
                      className="absolute -top-2 right-2 rounded bg-ink px-1 font-mono text-[0.6875rem] tracking-wider text-amber-hud uppercase"
                    >
                      {t(picked ? 'drills.match.badgePicked' : 'drills.match.badgeTarget')}
                    </span>
                  )}
                </button>
                {checked && !ok && (
                  <p className="mt-1 px-1 text-sm text-emerald-300">
                    <span className="text-muted">{t('drills.match.correctLabel')} </span>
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
            {t('common.check')}
          </Btn>
        </div>
      )}
      {checked && (
        <Feedback correct={grade.correct} explain={drill.explain}>
          {!grade.correct && (
            <p className="mt-1 text-sm">{t('drills.match.result', grade.right, grade.total)}</p>
          )}
        </Feedback>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

/** Markierung der gewählten Bausteine nach dem Funken – Farbe plus Zeichen, damit Farbe nicht das einzige Mittel ist. */
const TILE_VERDICT = {
  ok: { cls: 'bg-emerald-500/15 text-emerald-100', mark: '', titleKey: null },
  moved: {
    cls: 'bg-amber-hud/20 text-amber-100 underline decoration-dotted',
    mark: '⇄ ',
    titleKey: 'drills.build.tileMoved',
  },
  extra: {
    cls: 'bg-red-500/15 text-red-200 line-through',
    mark: '✗ ',
    titleKey: 'drills.build.tileExtra',
  },
  duplicate: {
    cls: 'bg-red-500/15 text-red-200 line-through',
    mark: '✗ ',
    titleKey: 'drills.build.tileDuplicate',
  },
} as const satisfies Record<
  BuildTileStatus,
  { cls: string; mark: string; titleKey: MessageKey | null }
>

function Build({
  drill,
  onAnswered,
  onValues,
}: {
  drill: BuildDrill
  onAnswered: Answer
  onValues?: Values
}) {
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
  const unchosen = pool
    .filter((t) => !segments.some((s) => tileMatches(t.text, s)))
    .map((t) => t.text)
  const explain = correct ? drill.explain : explainForBuild(drill.explain, unchosen, segments)
  const shown = new Set(result.tiles.map((t) => t.status))
  // Ein angetippter Baustein verschwindet aus seiner Reihe – der Fokus geht an den Nachbarn (bzw. auf „Funken“),
  // statt ins Leere zu fallen
  const poolRefs = useRef<(HTMLButtonElement | null)[]>([])
  const pickedRefs = useRef<(HTMLButtonElement | null)[]>([])
  const sendRef = useRef<HTMLButtonElement>(null)
  const refocus = useRef<{ row: 'pool' | 'picked'; index: number } | null>(null)
  useEffect(() => {
    const r = refocus.current
    if (!r) return
    refocus.current = null
    const el =
      r.index >= 0 ? (r.row === 'pool' ? poolRefs.current : pickedRefs.current)[r.index] : null
    ;(el ?? (r.row === 'pool' ? sendRef.current : poolRefs.current[0]))?.focus({
      preventScroll: true,
    })
  }, [picked])
  const take = (key: string, index: number) => {
    refocus.current = { row: 'pool', index: focusAfterRemoval(index, pool.length - 1) }
    setPicked([...picked, key])
  }
  const putBack = (key: string, pos: number) => {
    refocus.current = { row: 'picked', index: focusAfterRemoval(pos, picked.length - 1) }
    setPicked(picked.filter((p) => p !== key))
  }

  return (
    <div>
      <RadioTaskHeader kind={t('drills.build.kind')} drill={drill} />
      {/* Eigenständige Übung: was vorher auf der Frequenz kam. Im Szenario steht das im Funk-Log. */}
      {drill.self && !checked && (
        <div className="mb-3">
          <RadioPanel exchange={drill.exchange} neutral listen>
            {before.length === 0 && <p className="text-sm text-muted">{t('drills.log.quiet')}</p>}
            {before.map((t, i) => (
              <TransmissionLine key={i} t={t} />
            ))}
          </RadioPanel>
        </div>
      )}
      <div className="min-h-14 rounded-lg border border-dashed border-phosphor-dim/60 bg-black/20 p-2">
        <div className="mb-1 font-mono text-xs tracking-wider text-amber-hud uppercase">
          {t('drills.build.you')}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {picked.length === 0 && (
            <span className="px-1 py-1 text-sm text-muted">{t('drills.build.empty')}</span>
          )}
          {picked.map((k, pos) => {
            const v = checked ? TILE_VERDICT[result.tiles[pos].status] : null
            const title = v?.titleKey ? t(v.titleKey) : undefined
            return (
              <button
                key={k}
                ref={(el) => {
                  pickedRefs.current[pos] = el
                }}
                disabled={checked}
                title={title}
                onClick={() => putBack(k, pos)}
                className={`rounded-md px-2 py-1 font-mono ${v ? v.cls : 'bg-amber-hud/15 text-amber-100 hover:bg-amber-hud/25'}`}
              >
                {v?.mark}
                <span lang="en">{drill.tiles.find((t) => t.key === k)!.text}</span>
                {title && <span className="sr-only">{` (${title})`}</span>}
              </button>
            )
          })}
          {checked &&
            result.missing.map((i) => (
              <span
                key={`m${i}`}
                title={t('drills.build.missingTitle')}
                className="rounded-md border border-dashed border-red-400/70 px-2 py-1 font-mono text-red-200"
              >
                <span className="font-sans text-xs text-red-300">
                  {t('drills.build.missingLabel')}{' '}
                </span>
                <span lang="en">{segments[i].text}</span>
              </span>
            ))}
        </div>
        {checked &&
          (shown.has('extra') ||
            shown.has('duplicate') ||
            shown.has('moved') ||
            result.missing.length > 0) && (
            <p className="mt-1.5 text-xs text-muted">
              {[
                (shown.has('extra') || shown.has('duplicate')) && t('drills.build.legendExtra'),
                shown.has('moved') && t('drills.build.legendMoved'),
                result.missing.length > 0 && t('drills.build.legendMissing'),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
      </div>
      {!checked && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {pool.map((t, i) => (
            <button
              key={t.key}
              ref={(el) => {
                poolRefs.current[i] = el
              }}
              lang="en"
              onClick={() => take(t.key, i)}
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
            ref={sendRef}
            disabled={picked.length === 0}
            onClick={() => {
              setChecked(true)
              onValues?.(answer)
              onAnswered(correct)
            }}
          >
            {t('drills.action.send')}
          </Btn>
          {picked.length > 0 && (
            <button
              onClick={() => {
                refocus.current = { row: 'picked', index: -1 }
                setPicked([])
              }}
              className="rounded-lg border border-line px-3 py-2 text-sm text-muted hover:text-text"
            >
              {t('drills.action.reset')}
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
            {t(
              !correct
                ? 'drills.build.solutionWrong'
                : result.reordered
                  ? 'drills.build.solutionReordered'
                  : 'drills.build.solutionCorrect',
            )}
          </p>
          <div className="mt-2 space-y-3">
            <RadioPanel exchange={drill.exchange}>
              {drill.exchange.transmissions.map((t, ti) => (
                <TransmissionLine
                  key={ti}
                  t={t}
                  selectedIndex={sel?.[0] === ti ? sel[1] : null}
                  onSelect={(si) => setSel([ti, si])}
                />
              ))}
              <div className="rounded-lg bg-black/20 px-3 py-2.5">
                <SegmentDetail
                  seg={sel ? drill.exchange.transmissions[sel[0]].segments[sel[1]] : null}
                />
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

/** „das Rufzeichen“, „der Adressat“ – für Sätze wie „das ist das Rufzeichen, gesucht war der Adressat“. */
function withArticle(role: string): string {
  return t('drills.anatomy.roleWithArticle', role, roleInfo(role).label)
}

function Anatomy({ drill, onAnswered }: { drill: AnatomyDrill; onAnswered: Answer }) {
  const [picked, setPicked] = useState<number | null>(null)
  const tx = drill.exchange.transmissions[drill.transmission]
  const done = picked !== null
  const correct = done && tx.segments[picked].role === drill.target
  const verdicts: Record<number, 'right' | 'wrong'> = {}
  if (done) {
    tx.segments.forEach((s, i) => {
      if (s.role === drill.target) verdicts[i] = 'right'
    })
    if (!correct) verdicts[picked] = 'wrong'
  }
  return (
    <div>
      <Prompt text={drill.prompt} kind={t('drills.anatomy.kind')} />
      <RadioPanel exchange={drill.exchange}>
        <TransmissionLine
          t={tx}
          neutral={!done}
          verdicts={verdicts}
          onSelect={
            done
              ? undefined
              : (i) => {
                  setPicked(i)
                  onAnswered(tx.segments[i].role === drill.target)
                }
          }
        />
      </RadioPanel>
      {done && (
        <Feedback correct={correct} explain={drill.explain}>
          <div className="mt-2 rounded-lg bg-black/20 px-3 py-2.5">
            <SegmentDetail seg={tx.segments.find((s) => s.role === drill.target) ?? null} />
          </div>
          {!correct && (
            <p className="mt-2 text-sm text-muted">
              {t(
                'drills.anatomy.wrongPick',
                tx.segments[picked].text,
                withArticle(tx.segments[picked].role),
                withArticle(drill.target),
              )}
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
function Input({
  drill,
  onAnswered,
  onValues,
}: {
  drill: InputDrill
  onAnswered: Answer
  onValues?: Values
}) {
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const [spoken, setSpoken] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const speak = useSpeakMode()
  const prompt = useMaskedPrompt(drill.prompt, !checked && !drill.hear)
  const inputRef = useRef<HTMLInputElement>(null)
  const promptId = useId()
  useTypeToFocus(inputRef, speak && !checked)
  // Getippt: Zahlen in Worten, außer im CAS-Modul E3 oder wo die Antwort selbst Ziffern zulässt (Rechen- und Einstell-Aufgaben)
  const digitsOk = typedDigitsFor({ drillId: drill.id })
  const words = !digitsOk && typedNeedsWords(drill.accept)
  const check = (t: string, bySpeech: boolean) =>
    bySpeech
      ? matchSpoken(t, drill.accept)
      : digitsOk
        ? matchAny(t, drill.accept)
        : matchTyped(t, drill.accept)
  const match = check(text, spoken)
  const correct = match !== null
  // Gesprochen steht im Feld das Transkript mit Zahlen in Worten; gewertet wird das Transkript selbst
  const shown = spoken ? transcriptInWords(text, drill.accept) : text
  // Schon geprüft – auch innerhalb desselben Ereignisses, bevor `checked` neu gerendert ist (z. B. Erkennung und Absenden)
  const committed = useRef(false)
  const commit = (t: string, bySpeech: boolean) => {
    if (!t.trim() || checked || committed.current) return
    committed.current = true
    const ok = check(t, bySpeech) !== null
    setText(t)
    setSpoken(bySpeech)
    setChecked(true)
    // Funk-Wendung: zählt für Abzeichen wie „Mikrofon offen“ (genau getroffen = sauber)
    useApp.getState().track({ kind: 'call', correct: ok, clean: ok })
    onValues?.([bySpeech ? transcriptInWords(t, drill.accept) : t])
    onAnswered(ok)
  }
  return (
    <div>
      <Prompt text={prompt} kind={t('drills.input.kind')} id={promptId} />
      {drill.hear ? (
        <HearProbeView hear={drill.hear} answered={checked} />
      ) : (
        <QuotedCallsProbe prompt={drill.prompt} answered={checked} />
      )}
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
          aria-label={t('drills.input.answerLabel')}
          aria-describedby={promptId}
          lang="en"
          placeholder={
            drill.placeholder ??
            t(speak ? 'drills.input.placeholderSpeak' : 'drills.input.placeholderType')
          }
          spellCheck={false}
          autoComplete="off"
          className="flex-1 rounded-lg border border-line bg-black/30 px-3 py-2 font-mono text-text outline-none focus:border-phosphor"
        />
        {!checked && (
          // Nur absenden – ein onClick dazu prüfte einmal beim Klick und noch einmal beim Absenden
          <Btn type="submit" disabled={!text.trim()}>
            {t('drills.action.send')}
          </Btn>
        )}
      </form>
      {!checked && drill.accept.some(containsNumber) && (
        <TypedNumbersNote digits={!words} className="mt-1.5" />
      )}
      {drill.hint && !checked && (
        <button
          onClick={() => setShowHint(true)}
          className="mt-2 text-sm text-muted hover:text-text"
        >
          {showHint ? t('drills.input.hint', drill.hint) : t('drills.input.showHint')}
        </button>
      )}
      {checked && (
        // Sagt die Erklärung nur die Lösung („Richtig ist: …“), steht sie nach einer falschen Antwort schon unter „Erwartet“
        <Feedback
          correct={correct}
          explain={
            !correct && restatesSolution(drill.explain, drill.accept.slice(0, 1))
              ? undefined
              : drill.explain
          }
        >
          {correct ? (
            <>
              <SpellingNote fixes={match} spoken={spoken} />
              {spoken && shown !== text && <SpokenNumbersNote className="mt-1" />}
            </>
          ) : (
            <>
              {/* Nur die Schreibweise der Zahlen war falsch */}
              {!spoken && matchAny(text, drill.accept) && (
                <p className="mt-1 text-sm text-amber-hud">{t('drills.input.digitsOnly')}</p>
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
function InputDiff({
  got,
  expected,
  spoken = false,
}: {
  got: string
  expected: string
  spoken?: boolean
}) {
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
        <span className="text-muted">
          {t(spoken ? 'drills.input.recognized' : 'drills.input.you')}{' '}
        </span>
        <span lang="en" className="font-mono">
          „{got}“
        </span>
      </p>
      <p>
        <span className="text-muted">{t('drills.input.expected')} </span>
        <span lang="en" className="font-mono">
          {words.map((w, i) => (
            <span key={i}>
              {i > 0 && ' '}
              {missing[i] ? (
                <mark className="rounded bg-amber-hud/25 px-0.5 text-amber-hud">{w}</mark>
              ) : (
                w
              )}
            </span>
          ))}
        </span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------

function Cloze({
  drill,
  onAnswered,
  onValues,
}: {
  drill: ClozeDrill
  onAnswered: Answer
  onValues?: Values
}) {
  const tx = drill.exchange.transmissions[drill.transmission]
  const [values, setValues] = useState<Record<number, string>>({})
  const [checked, setChecked] = useState(false)
  // Neben dem Segmenttext gelten auch seine gleichwertigen Formulierungen (`alt`), wie bei der Funkspruch-Bewertung.
  // Zahlen in Worten zählen getippt nur in Worten (`matchTyped`) – außer im CAS-Modul E3
  const digitsOk = typedDigitsFor({ drillId: drill.id })
  const matchOf = (i: number) =>
    (digitsOk ? matchAny : matchTyped)(values[i] ?? '', segmentAnswers(tx.segments[i]))
  const blankAnswers = drill.blanks.map((b) => segmentAnswers(tx.segments[b]))
  const numbers = blankAnswers.some((answers) => answers.some(containsNumber))
  const words = !digitsOk && blankAnswers.some(typedNeedsWords)
  /** Lücke falsch, aber nur weil eine Zahl in Ziffern statt in Worten steht. */
  const digitsOnly = (i: number) =>
    !ok(i) && matchAny(values[i] ?? '', segmentAnswers(tx.segments[i])) !== null
  const ok = (i: number) => matchOf(i) !== null
  const allFilled = drill.blanks.every((b) => (values[b] ?? '').trim())
  const correct = drill.blanks.every(ok)
  const before = drill.exchange.transmissions.slice(0, drill.transmission)
  // Alle Lücken gleich breit, damit die Breite nichts über die Antwort verrät
  const blankWidth = Math.max(
    16,
    ...drill.blanks.map((b) => (tx.segments[b]?.text.length ?? 0) + 2),
  )
  const submit = () => {
    if (!allFilled || checked) return
    setChecked(true)
    onValues?.(drill.blanks.map((b) => values[b] ?? ''))
    onAnswered(correct)
  }
  return (
    <div>
      <RadioTaskHeader kind={t('drills.cloze.kind')} drill={drill} />
      <p className="-mt-2 mb-3 text-sm text-muted">{t('drills.cloze.hint')}</p>
      <RadioPanel exchange={drill.exchange} neutral listen answered={checked}>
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
            <span className={`h-2 w-2 rounded-full ${tx.you ? 'bg-amber-hud' : 'bg-phosphor'}`} />
            <span
              className={`font-mono text-xs tracking-wide uppercase ${tx.you ? 'text-amber-hud' : 'text-phosphor'}`}
            >
              {tx.you ? t('drills.anatomy.you') : tx.speaker}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {tx.segments.map((seg, i) => {
              if (!drill.blanks.includes(i)) {
                return (
                  <span
                    key={i}
                    lang="en"
                    className="rounded-md bg-white/5 px-2 py-1 font-mono text-[0.95rem]"
                  >
                    {seg.text}
                  </span>
                )
              }
              const verdict = checked
                ? ok(i)
                  ? 'border-emerald-400'
                  : 'border-red-400'
                : 'border-phosphor-dim focus:border-phosphor'
              return (
                <input
                  key={i}
                  autoFocus={i === drill.blanks[0]}
                  disabled={checked}
                  value={values[i] ?? ''}
                  onChange={(e) => setValues({ ...values, [i]: e.target.value })}
                  // Neutral: Rolle oder Länge würden die Lösung verraten („Zahlenwert“, wo „runway two seven“ gefragt ist)
                  placeholder="…"
                  aria-label={t('drills.cloze.blankLabel', drill.blanks.indexOf(i) + 1)}
                  lang="en"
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
            {t('drills.action.send')}
          </Btn>
        </div>
      )}
      {checked && (
        <Feedback correct={correct} explain={drill.explain}>
          {correct && <SpellingNote fixes={drill.blanks.flatMap((b) => matchOf(b) ?? [])} />}
          {!correct && drill.blanks.some(digitsOnly) && (
            <p className="mt-1 text-sm text-amber-hud">{t('drills.cloze.digitsOnly')}</p>
          )}
          {!correct && (
            <p className="mt-1 text-sm">
              {rich(t('drills.cloze.solution', tx.segments.map((s) => s.text).join(', ')), {
                answer: (s) => (
                  <span lang="en" className="font-mono">
                    {s}
                  </span>
                ),
              })}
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
        {item.speaker && (
          <span className="mr-2 font-mono text-xs tracking-wide text-muted uppercase">
            {item.speaker}
          </span>
        )}
        <span className={item.speaker ? 'font-mono' : ''} lang={item.speaker ? 'en' : undefined}>
          {item.label}
        </span>
      </span>
    </span>
  )
}

/** ▶ für einen Eintrag der Reihenfolge, der eine Übertragung ist (neben dem Eintrag, nicht darin). */
function SequencePlay({ t: tx }: { t: ResolvedTransmission }) {
  const line = useLineAudio(tx)
  if (!line) return null
  return (
    <button
      type="button"
      onClick={line.state === 'idle' ? line.play : line.stop}
      onMouseEnter={line.warm}
      title={t(line.state === 'idle' ? 'scenario.audio.listenTitle' : 'scenario.audio.stop')}
      aria-label={
        line.state === 'idle'
          ? t('scenario.audio.listenFrom', line.speaker)
          : t('scenario.audio.stopLabel')
      }
      className="shrink-0 rounded-md border border-line bg-panel-2 px-2.5 text-phosphor hover:border-phosphor-dim"
    >
      {line.state === 'idle' ? '▶' : line.state === 'preparing' ? '…' : '■'}
    </button>
  )
}

/** Reihenfolge; stammen die Einträge aus einem Funkspruch, lassen sie sich anhören. */
function Sequence({ drill, onAnswered }: { drill: SequenceDrill; onAnswered: Answer }) {
  const body = <SequenceBody drill={drill} onAnswered={onAnswered} />
  return drill.exchange ? (
    <ExchangeAudio transmissions={drill.exchange.transmissions}>{body}</ExchangeAudio>
  ) : (
    body
  )
}

function SequenceBody({ drill, onAnswered }: { drill: SequenceDrill; onAnswered: Answer }) {
  const [order, setOrder] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const byKey = (k: string) => drill.items.find((i) => i.key === k)!
  const pool = drill.items.filter((i) => !order.includes(i.key))
  const correct =
    order.length === drill.solution.length && order.every((k, i) => k === drill.solution[i])
  // Die gelegte Reihenfolge anhören – nie die Lösung (die spielte „Alle abspielen“ in Funkspruch-Reihenfolge)
  const heard = drill.exchange
    ? order
        .map((k) => byKey(k).t)
        .flatMap((t) => (t ? [drill.exchange!.transmissions.indexOf(t)] : []))
        .filter((i) => i >= 0)
    : []
  return (
    <div>
      <Prompt text={drill.prompt} kind={t('drills.sequence.kind')} />
      {heard.length >= 2 && (
        <div className="mb-1.5 flex justify-end">
          <PlayAllButton order={heard} label={t('drills.sequence.playOrder')} />
        </div>
      )}
      <div className="min-h-14 space-y-1.5 rounded-lg border border-dashed border-phosphor-dim/60 bg-black/20 p-2">
        {order.length === 0 && (
          <p className="px-1 py-1 text-sm text-muted">{t('drills.sequence.empty')}</p>
        )}
        {order.map((k, i) => {
          const verdict = checked
            ? drill.solution[i] === k
              ? 'border-emerald-400'
              : 'border-red-400'
            : 'border-line'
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
            {t('common.check')}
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

function Form({
  drill,
  onAnswered,
  blind = false,
  onValues,
}: {
  drill: FormDrill
  onAnswered: Answer
  blind?: boolean
  onValues?: Values
}) {
  const [values, setValues] = useState<string[]>(drill.fields.map(() => ''))
  const [checked, setChecked] = useState(false)
  const matchOf = (i: number) => matchAny(values[i], drill.fields[i].accept)
  const prompt = useMaskedPrompt(drill.prompt, !checked && !drill.exchange)
  // Im Checkride keine Rückmeldung je Feld – die Auswertung kommt im Debriefing
  const feedback = formFeedback(drill.fields, values, { checked, blind })
  const correct = formCorrect(drill.fields, values).every(Boolean)
  const allFilled = values.every((v) => v.trim())
  const submit = () => {
    if (!allFilled || checked) return
    setChecked(true)
    onValues?.(values)
    onAnswered(correct)
  }
  const shown = drill.exchange
    ? drill.transmission !== undefined
      ? [drill.exchange.transmissions[drill.transmission]]
      : drill.exchange.transmissions
    : []
  return (
    <div>
      <Prompt text={prompt} kind={t('drills.form.kind')} />
      {!drill.exchange && <QuotedCallsProbe prompt={drill.prompt} answered={checked} />}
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
          <RadioPanel exchange={drill.exchange} listen answered={checked}>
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
              className={`w-full rounded-lg border bg-black/30 px-3 py-2 font-mono outline-none ${FIELD_BORDER[feedback.fields[i]]}`}
            />
            {feedback.fields[i] === 'wrong' && (
              <span className="mt-0.5 block text-xs text-red-300">
                {t('drills.form.fieldCorrect', f.accept[0])}
              </span>
            )}
            {feedback.fields[i] === 'ok' && <SpellingNote fixes={matchOf(i) ?? []} />}
          </label>
        ))}
        <button type="submit" className="hidden" />
      </form>
      {!checked && (
        <div className="mt-4">
          <Btn disabled={!allFilled} onClick={submit}>
            {blind ? t('drills.form.submitBlind') : t('common.check')}
          </Btn>
        </div>
      )}
      {feedback.summary === 'noted' && (
        <p className="mt-2 text-sm text-muted">{t('drills.form.noted')}</p>
      )}
      {(feedback.summary === 'correct' || feedback.summary === 'wrong') && (
        <Feedback correct={correct} explain={drill.explain} />
      )}
    </div>
  )
}

const FIELD_BORDER: Record<FieldVerdict, string> = {
  open: 'border-line focus:border-phosphor',
  ok: 'border-emerald-400',
  wrong: 'border-red-400',
}

// ---------------------------------------------------------------------------

function CallDrillView({
  drill,
  onAnswered,
  onValues,
}: {
  drill: CallDrill
  onAnswered: Answer
  onValues?: Values
}) {
  const [call, setCall] = useState<CallResult | null>(null)
  const done = call !== null
  const all = drill.exchange.transmissions
  const own = drill.transmission
  const expected = own !== null ? all[own] : undefined
  // Die Antworten nach deinem Funkspruch – so, wie die Gegenstelle sie auf diesen Versuch gibt (Korrektur statt Bestätigung)
  const replies = useMemo(
    () =>
      expected && own !== null && call
        ? repliesTo(expected, call, all.slice(own + 1), all.slice(0, own))
        : null,
    [expected, own, call, all],
  )
  // Das Log mit der Korrektur als eigener Übertragung im selben Kasten: „Alle abspielen“ spielt sie an ihrer Stelle mit
  const log = useMemo(
    () => callDrillLog(all, drill.heard, own, replies, done),
    [all, drill.heard, own, replies, done],
  )
  return (
    <div>
      <RadioTaskHeader
        kind={t(drill.expect === 'silence' ? 'drills.call.kindSilence' : 'drills.call.kind')}
        drill={drill}
      />
      <RadioPanel
        exchange={drill.exchange}
        transmissions={log.transmissions}
        playOrder={log.order}
        listen
        answered={done}
        neutral
      >
        {!log.lines.some((l) => l.heard) && (
          <p className="text-sm text-muted">{t('drills.log.quiet')}</p>
        )}
        {log.lines.map(({ t, key, heard }) =>
          heard ? (
            <TransmissionLine key={key} t={t} />
          ) : (
            <div key={key} className="opacity-80">
              <TransmissionLine t={t} />
            </div>
          ),
        )}
      </RadioPanel>
      <div className="mt-4">
        <CallInput
          expected={expected}
          expectSilence={drill.expect === 'silence'}
          hint={drill.hint}
          explain={drill.explain}
          hintContext={hintContextForExchange(drill.exchange, drill.self)}
          typedDigits={typedDigitsFor({ drillId: drill.id })}
          onDone={(r) => {
            setCall(r)
            const own = ownText(r)
            onValues?.(own === null ? [] : [own])
            onAnswered(r.correct)
          }}
        />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

function PlotDrillView({ drill, onAnswered }: { drill: PlotDrill; onAnswered: Answer }) {
  const p = drill.picture
  const g = p.groups[drill.group]
  const [bearing, setBearing] = useState('')
  const [range, setRange] = useState('')
  const [result, setResult] = useState<{ correct: boolean; text: string } | null>(null)
  const origin = drill.mode === 'braa' ? p.own : { x: 0, y: 0 }
  const trueBearing = bearingDeg(origin, g)
  const trueRange = Math.round(distNm(origin, g))
  const fmt = (b: number, r: number) => `${String(b).padStart(3, '0')}/${r}`
  // Gruppe setzen: Klick und Felder laufen über dieselben Werte (ui/plot.ts) – der Punkt kommt immer aus den Feldern
  const pick = drill.mode === 'place' ? pickFromFields(bearing, range) : null
  const checkRef = useRef<HTMLButtonElement>(null)
  const pickedOnMap = useRef(false)
  const placeAt = (q: Point) => {
    const f = fieldsForPick(q)
    setBearing(f.bearing)
    setRange(f.range)
    pickedOnMap.current = true
  }
  // Nach dem Klick auf die Karte steht der Fokus auf „Prüfen“: Enter prüft, Tab zurück führt in die Felder
  useEffect(() => {
    if (!pickedOnMap.current) return
    pickedOnMap.current = false
    checkRef.current?.focus({ preventScroll: true })
  }, [bearing, range])

  const checkPlace = () => {
    if (!pick || result) return
    const r = gradePlace(pick, g, drill.rangeTolerance)
    setResult({
      correct: r.correct,
      text: t(
        'drills.plot.placeResult',
        formatFix(r.you),
        formatFix(r.truth),
        Math.round(r.miss),
        Math.round(r.allowed),
      ),
    })
    onAnswered(r.correct)
  }

  const checkRead = () => {
    if (result) return
    const b = readNumber(bearing)
    const r = readNumber(range)
    if (b === null || r === null) return
    const okB = angleDiff(b, trueBearing) <= drill.bearingTolerance
    const okR = Math.abs(r - trueRange) <= drill.rangeTolerance
    const correct = okB && okR
    const reversed = !okB && angleDiff(b, (trueBearing + 180) % 360) <= drill.bearingTolerance
    const text = t(
      'drills.plot.readResult',
      fmt(b, r),
      fmt(trueBearing, trueRange),
      drill.bearingTolerance,
      drill.rangeTolerance,
    )
    setResult({ correct, text: reversed ? `${text} ${t('drills.plot.reversedTip')}` : text })
    onAnswered(correct)
  }

  const revealed = result !== null
  const showGroups =
    drill.mode === 'place' ? (revealed ? p.groups.map((_, i) => i) : []) : [drill.group]
  const markers: ScopeMarker[] = []
  if (pick) markers.push({ ...pick, tone: 'user', label: t('drills.plot.youMarker') })
  const lines: [Point, Point][] =
    revealed && pick ? [[pick, g]] : drill.mode === 'braa' && revealed ? [[p.own, g]] : []
  const context =
    drill.context ??
    (drill.mode === 'place' && !drill.exchange ? `„${groupCallText(drill)}“` : undefined)

  return (
    <div>
      <Prompt text={drill.prompt} kind={t('drills.plot.kind')} />
      {context && (
        <div className="mb-3 rounded-lg border border-line bg-black/20 px-4 py-3 font-mono text-[0.95rem]">
          <InlineMarkdown text={context} />
        </div>
      )}
      {drill.exchange && (
        <div className="mb-3">
          <RadioPanel exchange={drill.exchange} listen answered={revealed}>
            {drill.exchange.transmissions.map((t, i) =>
              t.skip ? null : <TransmissionLine key={i} t={t} />,
            )}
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
            onPick={drill.mode === 'place' && !revealed ? placeAt : undefined}
          />
          <div className="mt-2">
            <ScopeLegend showOwn={drill.mode !== 'bullseye'} />
          </div>
        </div>
        <div className="w-full flex-1">
          {drill.mode === 'place' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                checkPlace()
              }}
              className="grid gap-2"
            >
              <p className="text-sm text-muted">{t('drills.plot.placeHint')}</p>
              <label className="block">
                <span className="mb-1 block text-sm text-muted">
                  {t('drills.plot.bearingFromBullseye')}
                </span>
                <input
                  disabled={revealed}
                  value={bearing}
                  onChange={(e) => setBearing(e.target.value)}
                  placeholder={t('drills.plot.bearingPlaceholder')}
                  spellCheck={false}
                  autoComplete="off"
                  className="w-full rounded-lg border border-line bg-black/30 px-3 py-2 font-mono outline-none focus:border-phosphor"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-muted">
                  {t('drills.plot.rangeFromBullseye')}
                </span>
                <input
                  disabled={revealed}
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  placeholder={t('drills.plot.rangePlaceholder')}
                  spellCheck={false}
                  autoComplete="off"
                  className="w-full rounded-lg border border-line bg-black/30 px-3 py-2 font-mono outline-none focus:border-phosphor"
                />
              </label>
              {pick && !revealed && (
                <p lang="en" className="font-mono text-sm text-amber-hud">
                  {`bullseye ${formatFix(bullseyeOf(pick))}`}
                </p>
              )}
              <button type="submit" className="hidden" />
              {!revealed && (
                <div className="mt-1">
                  <Btn ref={checkRef} type="submit" disabled={!pick}>
                    {t('common.check')}
                  </Btn>
                </div>
              )}
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                checkRead()
              }}
              className="grid gap-2"
            >
              <p className="text-sm text-muted">
                {t(
                  drill.mode === 'braa'
                    ? 'drills.plot.readHintBraa'
                    : 'drills.plot.readHintBullseye',
                )}
              </p>
              <label className="block">
                <span className="mb-1 block text-sm text-muted">{t('drills.plot.bearing')}</span>
                <input
                  autoFocus
                  disabled={revealed}
                  value={bearing}
                  onChange={(e) => setBearing(e.target.value)}
                  placeholder={t('drills.plot.bearingPlaceholder')}
                  className="w-full rounded-lg border border-line bg-black/30 px-3 py-2 font-mono outline-none focus:border-phosphor"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-muted">{t('drills.plot.range')}</span>
                <input
                  disabled={revealed}
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  placeholder={t('drills.plot.rangePlaceholder')}
                  className="w-full rounded-lg border border-line bg-black/30 px-3 py-2 font-mono outline-none focus:border-phosphor"
                />
              </label>
              <button type="submit" className="hidden" />
              {!revealed && (
                <div className="mt-1">
                  <Btn
                    type="submit"
                    disabled={readNumber(bearing) === null || readNumber(range) === null}
                  >
                    {t('common.check')}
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

const ELEMENT_LABELS = {
  atis: 'drills.chart.atis',
  clearance: 'drills.chart.clearance',
  ground: 'drills.chart.ground',
  tower: 'drills.chart.tower',
  approach: 'drills.chart.approach',
  departure: 'drills.chart.departure',
  elevation: 'drills.chart.elevation',
  tacan: 'drills.chart.tacan',
  navaid: 'drills.chart.navaid',
  course: 'drills.chart.course',
  faf: 'drills.chart.faf',
  da: 'drills.chart.da',
  msa: 'drills.chart.msa',
  missed: 'drills.chart.missed',
  minima: 'drills.chart.minima',
  iaf: 'drills.chart.iaf',
} as const satisfies Record<string, MessageKey>

function chartElementLabel(id: string): string {
  if (id.startsWith('rwy:')) return t('drills.chart.runway', id.slice(4))
  return Object.hasOwn(ELEMENT_LABELS, id)
    ? t(ELEMENT_LABELS[id as keyof typeof ELEMENT_LABELS])
    : id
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
    const spot = patternText(p, drill.variant)
    return t('sketch.pattern.spot', spot.de, spot.en)
  }
  const { correct: right, wrong } = gradePatternTap(drill.targets, picked)
  const correct = done && right
  return (
    <div>
      <Prompt
        text={drill.prompt}
        kind={t(drill.multi ? 'drills.pattern.kindMulti' : 'drills.pattern.kind')}
      />
      {drill.hear && <HearProbeView hear={drill.hear} answered={done} />}
      {!done && (
        <p className="-mt-2 mb-3 text-sm text-muted">
          {t(drill.multi ? 'drills.pattern.hintMulti' : 'drills.pattern.hint')}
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
            : (p) =>
                drill.multi
                  ? setPicked((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]))
                  : submit([p])
        }
      />
      {drill.multi && !done && (
        <div className="mt-4">
          <Btn disabled={picked.length === 0} onClick={() => submit(picked)}>
            {t('common.check')}
          </Btn>
        </div>
      )}
      {done && (
        <Feedback correct={correct} explain={drill.explain}>
          {!correct && (
            <p className="mt-1 text-sm">
              {wrong.length > 0 && `${t('drills.pattern.wrongPicked', wrong.map(name))} `}
              {t('drills.pattern.solution', drill.targets.map(name))}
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
      <Prompt text={drill.prompt} kind={t('drills.chartTap.kind')} />
      <p className="-mt-2 mb-3 text-sm text-muted">{t('drills.chartTap.hint')}</p>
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
              {t(
                'drills.chartTap.wrong',
                chartElementLabel(picked),
                drill.targets.map(chartElementLabel),
              )}
            </p>
          )}
        </Feedback>
      )}
    </div>
  )
}
