/**
 * Seiten mit mehreren Durchgängen im Lektionsspieler: Serien („3 richtig in Folge, höchstens 5“) und die eingeschobenen
 * Seiten Aufwärmen und Kurz-Check. Jeder Durchgang ist neu gewürfelt; nach jeder Antwort führt „Nächste Runde“ bzw.
 * „Nächste Übung“ weiter (Enter, Fokus wie bei „Weiter“). Die Antworten hält der Lektionsspieler – so übersteht der
 * Stand das Zurückkommen über die Zurück-Taste.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ResolvedDrill } from '../../core/drills/types'
import { seriesReached, seriesStreak, type SeriesSpec } from '../../core/drills/series'
import type { PracticeMode } from '../../core/progress/practice'
import { DrillView } from '../../components/Drills'
import { KeyHint } from '../../components/KeyHint'
import { RefTag } from '../../components/RefTag'
import { focusStepStart, useFocusWhenReady } from '../../ui/step-keys'

type RefParts = (string | false | null | undefined)[]

/** „Nächste Runde“: erscheint nach der Antwort und bekommt dann den Fokus – Enter führt weiter. */
function NextRoundButton({
  ready,
  onClick,
  children,
}: {
  ready: boolean
  onClick: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLButtonElement>(null)
  useFocusWhenReady(ref, ready)
  if (!ready) return null
  return (
    <span className="flex items-center gap-2">
      <KeyHint />
      <button
        ref={ref}
        data-step-next
        onClick={onClick}
        className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink transition hover:brightness-110"
      >
        {children}
      </button>
    </span>
  )
}

interface RoundsProps {
  /** Antworten der bisherigen Durchgänge. */
  answers: readonly boolean[]
  /** Alle Durchgänge gespielt (Serie beendet bzw. alle Übungen der Seite beantwortet). */
  done: boolean
  /** Übung eines Durchgangs – gleiche Runde, gleiches Objekt (der Lektionsspieler merkt sie sich). */
  drillAt: (round: number) => ResolvedDrill | null
  onAnswer: (correct: boolean) => void
  nextLabel: string
  /** Kopfzeile über der Übung eines Durchgangs. */
  head: (round: number) => ReactNode
  /** Abschluss unter der Rückmeldung des letzten Durchgangs – und allein, wenn die Seite schon fertig war. */
  doneText: ReactNode
  refParts: (round: number) => RefParts
  seed: string
  /** Weitere Knöpfe neben „Nächste Runde“ (z. B. „Aufwärmen überspringen“). */
  extra?: ReactNode
}

function Rounds({
  answers,
  done,
  drillAt,
  onAnswer,
  nextLabel,
  head,
  doneText,
  refParts,
  seed,
  extra,
}: RoundsProps) {
  // Beim Zurückkommen auf eine fertige Seite steht nur das Ergebnis da (-1), sonst der nächste offene Durchgang
  const [round, setRound] = useState(() => (done ? -1 : answers.length))
  const box = useRef<HTMLDivElement>(null)
  const shown = useRef(round)
  useEffect(() => {
    if (shown.current === round) return
    shown.current = round
    // Neuer Durchgang: Tab beginnt wieder oben in der Übung (ein Textfeld mit Autofokus behält den Fokus)
    focusStepStart(box.current)
    box.current?.scrollIntoView({ block: 'nearest' })
  }, [round])

  if (round < 0)
    return <div className="rounded-xl border border-line bg-panel px-5 py-4">{doneText}</div>
  const drill = drillAt(round)
  const answered = answers.length > round
  return (
    <>
      <div className="rounded-xl border border-line bg-panel p-5">
        <div ref={box} tabIndex={-1} className="outline-none">
          {head(round)}
        </div>
        {drill ? (
          <DrillView
            key={round}
            drill={drill}
            onAnswered={(c) => {
              if (!answered) onAnswer(c)
            }}
          />
        ) : (
          <p className="text-muted">Diese Übung gibt es nicht mehr.</p>
        )}
        {answered && done && (
          <div className="mt-3 rounded-lg border border-line/60 bg-black/20 px-3 py-2 text-sm">
            {doneText}
          </div>
        )}
        {/* „Nächste Runde“ steht im Dokument vor „Überspringen“: Enter löst den ersten freien Knopf aus */}
        <div className="mt-4 flex flex-row-reverse flex-wrap items-center gap-3 empty:hidden">
          <NextRoundButton ready={answered && !done} onClick={() => setRound(round + 1)}>
            {nextLabel} →
          </NextRoundButton>
          {!done && extra}
        </div>
      </div>
      <RefTag parts={refParts(round)} seed={seed} />
    </>
  )
}

/** Fortschritt einer Serie als Punkte: gefüllt = richtig in Folge. */
function SeriesDots({ spec, answers }: { spec: SeriesSpec; answers: readonly boolean[] }) {
  const streak = Math.min(seriesStreak(answers), spec.goal)
  return (
    <span className="flex items-center gap-2 text-xs text-muted">
      <span aria-hidden className="flex gap-1">
        {Array.from({ length: spec.goal }, (_, i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full ${i < streak ? 'bg-phosphor' : 'bg-white/15'}`}
          />
        ))}
      </span>
      <span className="sr-only">
        {streak} von {spec.goal} richtig in Folge
      </span>
    </span>
  )
}

/**
 * Serie: dieselbe Übung mit jedes Mal neuen Werten, bis `goal` in Folge richtig sind oder `max` Durchgänge gespielt.
 * Erst dann ist die Seite beantwortet.
 */
export function SeriesView({
  spec,
  answers,
  done,
  drillAt,
  onAnswer,
  refParts,
  seed,
}: {
  spec: SeriesSpec
  answers: readonly boolean[]
  done: boolean
  drillAt: (round: number) => ResolvedDrill | null
  onAnswer: (correct: boolean) => void
  refParts: (round: number) => RefParts
  seed: string
}) {
  const correct = answers.filter(Boolean).length
  const reached = seriesReached(spec, answers)
  return (
    <Rounds
      answers={answers}
      done={done}
      drillAt={drillAt}
      onAnswer={onAnswer}
      nextLabel="Nächste Runde"
      head={(round) => (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2">
          <span className="text-xs text-muted">
            Serie · Runde {round + 1} von höchstens {spec.max} · Ziel: {spec.goal} richtig in Folge,
            jede Runde neu gewürfelt
          </span>
          <SeriesDots spec={spec} answers={answers} />
        </div>
      )}
      doneText={
        <>
          {reached ? `✓ Serie geschafft: ${spec.goal} richtig in Folge` : 'Serie beendet'} –{' '}
          {correct} von {answers.length} {answers.length === 1 ? 'Runde' : 'Runden'} richtig.
        </>
      }
      refParts={refParts}
      seed={seed}
    />
  )
}

const PAGE_TEXT: Record<
  PracticeMode,
  { title: string; label: string; intro: (n: string) => string }
> = {
  warmup: {
    title: 'Aufwärmen – was weißt du noch?',
    label: 'Aufwärmen',
    intro: (n) =>
      `${n} Übungen aus früheren Lektionen dieses Moduls, neu gewürfelt. Sie zählen nicht für die Wertung dieser Lektion, aber für deine Wiederholungen.`,
  },
  recap: {
    title: 'Kurz-Check – ohne Nachschauen',
    label: 'Kurz-Check',
    intro: (n) =>
      `${n} Übungen von früheren Seiten dieser Lektion, neu gewürfelt. Versuch es aus dem Kopf. Sie zählen nicht für die Wertung, aber für deine Wiederholungen.`,
  },
}

const NUMBER_WORDS = ['Keine', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf']

/**
 * Eingeschobene Seite (Aufwärmen, Kurz-Check): ihre Übungen nacheinander. Beantwortet, wenn alle beantwortet sind;
 * das Aufwärmen lässt sich überspringen.
 */
export function PracticePage({
  mode,
  drillIds,
  answers,
  drillAt,
  onAnswer,
  onSkip,
  originOf,
  refParts,
  seed,
}: {
  mode: PracticeMode
  drillIds: readonly string[]
  answers: readonly boolean[]
  drillAt: (k: number) => ResolvedDrill | null
  onAnswer: (correct: boolean) => void
  /** Nur Aufwärmen: zur ersten Seite der Lektion. */
  onSkip?: () => void
  /** Titel der Lektion, aus der eine Übung stammt (Aufwärmen). */
  originOf?: (drillId: string) => string | undefined
  refParts: (k: number) => RefParts
  seed: string
}) {
  const text = PAGE_TEXT[mode]
  const n = drillIds.length
  const done = answers.length >= n
  const correct = answers.filter(Boolean).length
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-xl font-semibold text-white">{text.title}</h2>
        <p className="mt-1 text-sm text-muted">{text.intro(NUMBER_WORDS[n] ?? String(n))}</p>
      </div>
      <Rounds
        answers={answers}
        done={done}
        drillAt={drillAt}
        onAnswer={onAnswer}
        nextLabel="Nächste Übung"
        head={(k) => {
          const origin = originOf?.(drillIds[k])
          return (
            <div className="mb-3 border-b border-line/60 pb-2 text-xs text-muted">
              {text.label} · Übung {k + 1} von {n}
              {origin && <> · aus „{origin}“</>}
            </div>
          )
        }}
        doneText={
          <>
            {text.label} erledigt: {correct} von {n} richtig.
          </>
        }
        refParts={refParts}
        seed={seed}
        extra={
          onSkip && (
            <button
              data-step-next
              onClick={onSkip}
              className="rounded-lg border border-line px-3 py-2 text-sm text-muted hover:border-phosphor-dim hover:text-text"
            >
              {text.label} überspringen
            </button>
          )
        }
      />
    </div>
  )
}
