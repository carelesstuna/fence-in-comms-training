/**
 * Eingabe eines eigenen Funkspruchs – tippen oder sprechen – mit Bewertung Segment für Segment.
 * Auch „Nichts sagen“ ist eine Antwort – manchmal die richtige (push, Meldungen für andere).
 *
 * Im Sprechmodus bleibt Tippen daneben möglich; das Textfeld bekommt dann aber nicht automatisch
 * den Fokus, damit die Leertaste als Sprechtaste frei ist.
 */
import { useMemo, useRef, useState } from 'react'
import type { ResolvedTransmission } from '../core/drills/types'
import type { CallScore } from '../core/scoring/score'
import { t } from '../core/i18n'
import type { CallResult } from '../ui/scoring'
import { criticalParts, type CriticalPart } from '../core/scoring/checkride'
import type { HintContext } from '../core/speech/hints'
import { roleInfo } from '../ui/roles'
import { scoreTransmission } from '../ui/scoring'
import { useApp } from '../state/store'
import { InlineMarkdown } from './Markdown'
import { RoleLegend, SegmentDetail, TransmissionLine, type Verdict } from './CallAnatomy'
import { SpeakPanel } from './speech/SpeakPanel'
import { SpeakToggle } from './speech/SpeakToggle'
import { SpokenNumbersNote, TypedNumbersNote } from './TypedNumbersNote'
import { issueInWords, numberInWords, transcriptInWords } from '../core/speech/display'
import { useSpeakMode, useTypeToFocus } from './speech/speak-mode'
import { rich } from '../ui/rich'
import { ExchangeAudio } from './audio/ExchangeAudio'

const STATUS_VERDICT: Record<string, Verdict> = {
  ok: 'right',
  wrong: 'wrong',
  missing: 'wrong',
  misplaced: 'warn',
  skipped: 'dim',
}

export function CallInput({
  expected,
  expectSilence,
  hint,
  explain,
  blind = false,
  hintContext,
  typedDigits = false,
  onDone,
}: {
  expected?: ResolvedTransmission
  expectSilence: boolean
  hint?: string
  explain?: string
  /** Checkride: kein Hinweis, keine Bewertung sofort – die kommt erst im Debriefing. */
  blind?: boolean
  /** Für die Spracherkennung: Modul und Stationen (nie die Lösung). */
  hintContext?: HintContext
  /** Getippt dürfen Zahlen auch Ziffern sein (CAS, Modul E3, `typedDigitsFor`); sonst nur in Worten. */
  typedDigits?: boolean
  onDone: (r: CallResult) => void
}) {
  const speak = useSpeakMode()
  const [text, setText] = useState('')
  const [result, setResult] = useState<CallResult | null>(null)
  const [showHint, setShowHint] = useState(false)
  // Wortlaut der Musterlösung für die Anzeige erkannter Zahlen
  const expectedTexts =
    expected?.segments.flatMap((s) => [s.text, ...(s.alt ?? []), ...(s.weak ?? [])]) ?? []

  const evaluate = (input: string, spoken: boolean, rejected = 0): CallResult => {
    const extra = spoken ? { spoken, rejected, shown: transcriptInWords(input, expectedTexts) } : {}
    if (expectSilence || !expected)
      return { correct: false, score: 0, silent: false, text: input, ...extra }
    // Getippt zählen Zahlen nur in Worten (außer im CAS-Modul E3), gesprochen schreibt die Erkennung ohnehin Ziffern
    const detail = scoreTransmission(
      input,
      expected,
      spoken ? { source: 'spoken' } : { source: 'typed', numbersInWords: !typedDigits },
    )
    return {
      correct: detail.correct,
      score: detail.score,
      silent: false,
      text: input,
      detail,
      ...extra,
    }
  }

  const commit = (r: CallResult) => {
    if (result) return
    setResult(r)
    // Für Abzeichen zählen: richtiger Funkspruch (sauber = ohne überflüssiges Wort) bzw. richtiges Schweigen
    if (expectSilence) useApp.getState().track({ kind: 'silence', correct: r.correct })
    else
      useApp.getState().track({
        kind: 'call',
        correct: r.correct,
        clean: r.correct && (r.detail?.extras.length ?? 0) === 0,
      })
    onDone(r)
  }

  const submit = (silent: boolean) => {
    if (silent)
      return commit({
        correct: expectSilence,
        score: expectSilence ? 1 : 0,
        silent: true,
        text: '',
      })
    if (text.trim()) commit(evaluate(text, false))
  }

  const inputRef = useRef<HTMLInputElement>(null)
  useTypeToFocus(inputRef, speak && !result)

  const skeleton = expected?.segments
    .filter((s) => !s.optional)
    .map((s) => roleInfo(s.role).label)
    .join(' – ')

  return (
    <div>
      {!result && (
        <>
          <SpeakToggle className="mb-2" />
          {speak && (
            <div className="mb-2">
              <SpeakPanel
                blind={blind}
                hintContext={hintContext}
                display={blind ? undefined : (t) => transcriptInWords(t, expectedTexts)}
                judge={(t) => evaluate(t, true).correct}
                onCommit={(t, rejected) => commit(evaluate(t, true, rejected))}
              />
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit(false)
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <div className="flex flex-1 items-center gap-2 rounded-lg border border-line bg-black/30 px-3 focus-within:border-phosphor">
              <span aria-hidden className="font-mono text-xs text-amber-hud">
                {speak ? '⌨ ▸' : 'PTT ▸'}
              </span>
              <input
                ref={inputRef}
                autoFocus={!speak}
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label={t('scenario.callInput.inputLabel')}
                lang="en"
                placeholder={t(
                  speak
                    ? 'scenario.callInput.placeholderSpeak'
                    : 'scenario.callInput.placeholderType',
                )}
                spellCheck={false}
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent py-2 font-mono text-text outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!text.trim()}
              className="rounded-lg bg-phosphor px-4 py-2 font-semibold text-ink transition hover:brightness-110 disabled:opacity-40"
            >
              {t('scenario.callInput.send')}
            </button>
          </form>
          <TypedNumbersNote digits={typedDigits} className="mt-1.5" />
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
            <button
              onClick={() => submit(true)}
              className="rounded-md border border-line px-2.5 py-1 text-muted hover:text-text"
              title={t('scenario.callInput.silentTitle')}
            >
              {t('scenario.callInput.silent')}
            </button>
            {!blind && (hint || skeleton) && (
              <button onClick={() => setShowHint(true)} className="text-muted hover:text-text">
                {showHint
                  ? t('scenario.callInput.hint', hint ?? skeleton ?? '')
                  : t('scenario.callInput.showHint')}
              </button>
            )}
          </div>
        </>
      )}

      {result && blind && (
        <div
          role="status"
          className="mt-1 rounded-lg border border-line bg-black/20 px-4 py-2.5 text-sm"
        >
          {result.silent ? (
            <span className="text-muted">{t('scenario.callInput.blindSilent')}</span>
          ) : (
            <>
              <span className="text-muted">
                {t(
                  result.spoken ? 'scenario.callInput.sentSpoken' : 'scenario.callInput.sent',
                )}{' '}
              </span>
              <span lang="en" className="font-mono">
                „{result.text}“
              </span>
            </>
          )}
        </div>
      )}
      {result && !blind && (
        <CallFeedback
          result={result}
          expected={expected}
          expectSilence={expectSilence}
          explain={explain}
        />
      )}
    </div>
  )
}

const HEARD_CLASS: Record<string, string> = {
  ok: 'text-emerald-300',
  misplaced: 'text-amber-300 underline decoration-dotted',
  wrong: 'text-red-300 underline decoration-wavy',
}

/**
 * Das Erkannte Wort für Wort: Farbe zeigt, ob es zum Segment passte (grün), an anderer Stelle stand
 * (gelb), nicht stimmte (rot) oder übrig blieb (durchgestrichen). Der Tooltip nennt das Segment.
 */
function HeardLine({ detail, expected }: { detail: CallScore; expected?: ResolvedTransmission }) {
  const segTexts = (k: number | undefined) => {
    const s = k !== undefined ? expected?.segments[k] : undefined
    return s ? [s.text, ...(s.alt ?? []), ...(s.weak ?? [])] : []
  }
  const all = expected?.segments.flatMap((_, k) => segTexts(k)) ?? []
  return (
    <span lang="en" className="font-mono">
      „
      {detail.heard.map((w, i) => {
        const slot = w.slot !== undefined ? detail.slots[w.slot] : undefined
        const seg = w.slot !== undefined ? expected?.segments[w.slot] : undefined
        return (
          <span key={i}>
            {i > 0 && ' '}
            <span
              className={
                slot
                  ? slot.weak
                    ? HEARD_CLASS.misplaced
                    : (HEARD_CLASS[slot.status] ?? '')
                  : 'text-muted line-through'
              }
              title={
                seg
                  ? t('scenario.callInput.heardSlotTitle', roleInfo(seg.role).label, seg.text)
                  : t('scenario.callInput.heardNoSlot')
              }
            >
              {/* Zahlen schreibt die Erkennung als Ziffern – hier so, wie man sie spricht */}
              {/^\d+(\.\d+)?$/.test(w.text)
                ? numberInWords(
                    w.text,
                    [...segTexts(w.slot), ...all],
                    w.slot !== undefined ? segTexts(w.slot) : all,
                  )
                : w.text}
            </span>
          </span>
        )
      })}
      “
    </span>
  )
}

/** Bewertung eines Funkspruchs: richtig/falsch, Hinweise, aufgeschlüsselte Musterlösung, Erklärung. */
/** Pflichtteile eines Funkspruchs im Checkride-Debriefing: gesagt, falsch oder gefehlt. */
function CriticalPartsList({ parts }: { parts: CriticalPart[] }) {
  if (parts.length === 0) return null
  return (
    <div className="mt-2 text-sm">
      <div className="text-xs text-muted">{t('scenario.callInput.criticalParts')}</div>
      <ul className="mt-1 space-y-0.5">
        {parts.map((p, k) => (
          <li key={k}>
            <span className={p.status === 'ok' ? 'text-emerald-300' : 'text-red-300'}>
              {p.status === 'ok' ? '✓' : '✗'}
            </span>{' '}
            <span
              lang="en"
              className={`font-mono ${p.status === 'ok' ? '' : 'font-semibold text-red-200'}`}
            >
              „{p.text}“
            </span>
            {p.status === 'missing' && (
              <span className="text-muted">{` – ${t('scenario.callInput.partMissing')}`}</span>
            )}
            {p.status === 'wrong' && (
              <span className="text-muted">
                {' '}
                {rich(t('scenario.callInput.partWrong', p.heard ?? '?'), {
                  said: (s) => (
                    <span lang="en" className="font-mono">
                      {s}
                    </span>
                  ),
                })}
              </span>
            )}
            {p.form && (
              <span className="text-muted">{` – ${t('scenario.callInput.partDigitsOnly')}`}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function CallFeedback({
  result,
  expected,
  expectSilence,
  explain,
  critical,
}: {
  result: CallResult
  expected?: ResolvedTransmission
  expectSilence: boolean
  explain?: string
  /** Checkride: die Pflichtteile einzeln zeigen – jeder fehlende oder falsche ist KO. */
  critical?: boolean
}) {
  const [sel, setSel] = useState<number | null>(null)
  // Fester Funkspruch für die Musterlösung (gleiche Liste = gleiche Stimme und vorab gerechneter Ton)
  const modelLine = useMemo(() => (expected ? [expected] : []), [expected])
  const expectedTexts =
    expected?.segments.flatMap((s) => [s.text, ...(s.alt ?? []), ...(s.weak ?? [])]) ?? []
  const verdicts: Record<number, Verdict> = {}
  // Geduldete Form (weak): gilt, aber nicht nach Vorschrift – gelb wie „andere Reihenfolge“
  result.detail?.slots.forEach(
    (s) => (verdicts[s.index] = s.weak ? 'warn' : STATUS_VERDICT[s.status]),
  )
  const skipped = result.silent
    ? []
    : (result.detail?.slots ?? [])
        .filter((s) => s.status === 'skipped')
        .flatMap((s) => expected?.segments[s.index] ?? [])
  const weak = result.correct && !result.silent && !!result.detail?.weak
  return (
    <div
      role="status"
      className={`mt-1 rounded-lg border px-4 py-3 ${weak ? 'border-amber-400/40 bg-amber-500/10' : result.correct ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-red-400/40 bg-red-500/10'}`}
    >
      <div
        className={`font-semibold ${weak ? 'text-amber-300' : result.correct ? 'text-emerald-300' : 'text-red-300'}`}
      >
        {result.correct
          ? result.silent
            ? t('scenario.callInput.correctSilent')
            : weak
              ? t('scenario.callInput.weak', Math.min(99, Math.round(result.score * 100)))
              : t('scenario.callInput.clean')
          : result.silent
            ? t('scenario.callInput.shouldHaveCalled')
            : expectSilence
              ? t('scenario.callInput.shouldBeSilent')
              : t('scenario.callInput.notQuite', Math.min(99, Math.round(result.score * 100)))}
      </div>
      {!result.silent &&
        (result.spoken && result.detail ? (
          <div className="mt-1 text-sm">
            <span className="text-muted">{t('scenario.callInput.recognized')} </span>
            <HeardLine detail={result.detail} expected={expected} />
            {!!result.rejected && (
              <span className="ml-2 text-xs text-muted">
                {t('scenario.callInput.respoken', result.rejected)}
              </span>
            )}
            {result.detail.heard.some((w) => /\d/.test(w.text)) && (
              <SpokenNumbersNote className="mt-0.5" />
            )}
          </div>
        ) : (
          <div className="mt-1 text-sm">
            <span className="text-muted">
              {t(result.spoken ? 'scenario.callInput.recognized' : 'scenario.callInput.you')}{' '}
            </span>
            <span lang="en" className="font-mono">
              „{result.spoken ? (result.shown ?? result.text) : result.text}“
            </span>
          </div>
        ))}
      {result.detail && result.detail.issues.length > 0 && (
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
          {result.detail.issues.map((i, k) => (
            <li key={k}>{result.spoken ? issueInWords(i, expectedTexts) : i}</li>
          ))}
        </ul>
      )}
      {expected && !expectSilence && (
        <div className="mt-3 rounded-lg bg-black/20 px-3 py-2.5">
          {/* Das ist die Musterlösung, nicht dein Wortlaut – der steht oben */}
          <div className="mb-1.5 text-xs text-muted">
            {t(
              result.correct ? 'scenario.callInput.modelCorrect' : 'scenario.callInput.modelWrong',
            )}
          </div>
          {/* Eigener Ton-Rahmen: So lässt sich die Musterlösung anhören, egal wo die Eingabe steht */}
          <ExchangeAudio transmissions={modelLine}>
            <TransmissionLine
              t={expected}
              label={t('scenario.log.modelLabel')}
              verdicts={verdicts}
              selectedIndex={sel}
              onSelect={setSel}
            />
          </ExchangeAudio>
          {critical && (
            <CriticalPartsList
              parts={criticalParts(expected.segments, result.silent ? undefined : result.detail)}
            />
          )}
          {skipped.length > 0 && (
            <p className="mt-1.5 text-xs text-muted">
              {rich(t('scenario.callInput.skipped', skipped.length), {
                list: () =>
                  skipped.map((s, k) => (
                    <span key={k}>
                      {k > 0 && ', '}
                      <span lang="en" className="font-mono">
                        „{s.text}“
                      </span>
                    </span>
                  )),
              })}
            </p>
          )}
          <div className="mt-2">
            <SegmentDetail seg={sel !== null ? expected.segments[sel] : null} />
          </div>
          <div className="mt-2">
            <RoleLegend
              exchange={{ id: '', title: '', layer: 'core', transmissions: [expected] }}
            />
          </div>
        </div>
      )}
      {explain && (
        <div className="mt-2 text-[0.95rem]">
          <InlineMarkdown text={explain} />
        </div>
      )}
    </div>
  )
}
