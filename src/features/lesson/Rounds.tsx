/**
 * Seiten mit mehreren Durchgängen im Lektionsspieler: Serien („3 richtig in Folge, höchstens 5“) und die eingeschobenen
 * Seiten Aufwärmen und Kurz-Check. Jeder Durchgang ist neu gewürfelt; nach jeder Antwort führt „Nächste Runde“ bzw.
 * „Nächste Übung“ weiter (Enter, Fokus wie bei „Weiter“). Die Antworten hält der Lektionsspieler – so übersteht der
 * Stand das Zurückkommen über die Zurück-Taste.
 */
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import type { ResolvedDrill } from '../../core/drills/types'
import { seriesReached, seriesStreak, type SeriesSpec } from '../../core/drills/series'
import type { PracticeMode } from '../../core/progress/practice'
import { t, type MessageKey } from '../../core/i18n'
import { DrillView } from '../../components/Drills'
import { KeyHint } from '../../components/KeyHint'
import { RefTag } from '../../components/RefTag'
import { focusStepStart, useFocusWhenReady } from '../../ui/step-keys'
import { inputText } from './debrief'

type RefParts = (string | false | null | undefined)[]

/**
 * Übung mit der eigenen Eingabe: `onValues` meldet, was eingegeben wurde (getippt, erkannt, gebaut, gewählt) – für
 * Debriefing und Nacharbeiten. Übungen, die nichts melden, zeigen dort einfach keine Eingabe. Die Erweiterung des Typs
 * gilt, bis DrillView `onValues` selbst nennt; danach ist sie wirkungslos.
 */
export const InputDrillView = DrillView as (
  props: ComponentProps<typeof DrillView> & { onValues?: (values: string[]) => void },
) => ReturnType<typeof DrillView>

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
  /** Eigene Eingabe eines Durchgangs, wenn die Übung sie meldet (Text wie getippt bzw. erkannt). */
  onInput?: (round: number, answer: string) => void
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
  onInput,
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
          <InputDrillView
            key={round}
            drill={drill}
            onAnswered={(c: boolean, answer?: unknown) => {
              if (answered) return
              const text = inputText(answer)
              if (text !== undefined) onInput?.(round, text)
              onAnswer(c)
            }}
            onValues={(values) => {
              const text = inputText(values)
              if (!answered && text !== undefined) onInput?.(round, text)
            }}
          />
        ) : (
          <p className="text-muted">{t('learn.rounds.missingDrill')}</p>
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
      <span className="sr-only">{t('learn.rounds.streakSr', streak, spec.goal)}</span>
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
  onInput,
  refParts,
  seed,
}: {
  spec: SeriesSpec
  answers: readonly boolean[]
  done: boolean
  drillAt: (round: number) => ResolvedDrill | null
  onAnswer: (correct: boolean) => void
  onInput?: (round: number, answer: string) => void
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
      onInput={onInput}
      nextLabel={t('learn.rounds.nextRound')}
      head={(round) => (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2">
          <span className="text-xs text-muted">
            {t('learn.rounds.seriesHead', round + 1, spec.max, spec.goal)}
          </span>
          <SeriesDots spec={spec} answers={answers} />
        </div>
      )}
      doneText={
        reached
          ? t('learn.rounds.seriesReached', spec.goal, correct, answers.length)
          : t('learn.rounds.seriesEnded', correct, answers.length)
      }
      refParts={refParts}
      seed={seed}
    />
  )
}

/** Texte je eingeschobener Seite; die Einleitung nennt die Zahl der Übungen. */
const PAGE_TEXT = {
  warmup: {
    title: 'learn.rounds.warmupTitle',
    label: 'learn.rounds.warmupLabel',
    intro: 'learn.rounds.warmupIntro',
  },
  recap: {
    title: 'learn.rounds.recapTitle',
    label: 'learn.rounds.recapLabel',
    intro: 'learn.rounds.recapIntro',
  },
} as const satisfies Record<
  PracticeMode,
  { title: MessageKey; label: MessageKey; intro: MessageKey }
>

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
  onInput,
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
  onInput?: (k: number, answer: string) => void
  /** Nur Aufwärmen: zur ersten Seite der Lektion. */
  onSkip?: () => void
  /** Titel der Lektion, aus der eine Übung stammt (Aufwärmen). */
  originOf?: (drillId: string) => string | undefined
  refParts: (k: number) => RefParts
  seed: string
}) {
  const keys = PAGE_TEXT[mode]
  const label = t(keys.label)
  const n = drillIds.length
  const done = answers.length >= n
  const correct = answers.filter(Boolean).length
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-xl font-semibold text-white">{t(keys.title)}</h2>
        <p className="mt-1 text-sm text-muted">{t(keys.intro, n)}</p>
      </div>
      <Rounds
        answers={answers}
        done={done}
        drillAt={drillAt}
        onAnswer={onAnswer}
        onInput={onInput}
        nextLabel={t('learn.rounds.nextDrill')}
        head={(k) => (
          <div className="mb-3 border-b border-line/60 pb-2 text-xs text-muted">
            {t('learn.rounds.practiceHead', label, k + 1, n, originOf?.(drillIds[k]))}
          </div>
        )}
        doneText={t('learn.rounds.practiceDone', label, correct, n)}
        refParts={refParts}
        seed={seed}
        extra={
          onSkip && (
            <button
              data-step-next
              onClick={onSkip}
              className="rounded-lg border border-line px-3 py-2 text-sm text-muted hover:border-phosphor-dim hover:text-text"
            >
              {t('learn.rounds.practiceSkip', label)}
            </button>
          )
        }
      />
    </div>
  )
}
