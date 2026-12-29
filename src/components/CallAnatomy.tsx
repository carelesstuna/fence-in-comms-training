/**
 * Funkspruch-Anatomie: Funksprüche als farbige, antippbare Segmente mit Erklärung.
 */
import { useEffect, useMemo, useState } from 'react'
import type { ResolvedExchange, ResolvedSegment, ResolvedTransmission } from '../core/drills/types'
import type { RadioKind } from '../core/content/schema'
import { t, type MessageKey } from '../core/i18n'
import { resolveExchange } from '../core/drills/resolve'
import { content, useRun } from '../ui/run'
import { moreForSegment } from '../core/glossary/more'
import { glossary } from '../ui/glossary'
import { roleInfo } from '../ui/roles'
import { SegmentGlossary } from './GlossaryTerm'
import { MoreLinkLine } from './MoreLink'
import { ExchangeAudio, HiddenLine, LinePlayButton, PlayAllButton } from './audio/ExchangeAudio'
import { castKeyFor, useLineAudio } from './audio/exchange-audio'
import { useRadioAudio } from '../platform/audio-context'
import { firstWords, visibleWords } from '../core/audio/reveal'
import { UncertainText } from './Uncertain'

export type Verdict = 'right' | 'wrong' | 'warn' | 'dim'

/**
 * Bewertung eines Teils nicht nur als Ringfarbe: Zeichen davor (Grün und Rot sind für viele kaum zu unterscheiden) und
 * für Screenreader ein Wort dahinter.
 */
const VERDICT_MARK = {
  right: { mark: '✓', labelKey: 'drills.anatomy.verdictRight' },
  wrong: { mark: '✗', labelKey: 'drills.anatomy.verdictWrong' },
  warn: { mark: '~', labelKey: 'drills.anatomy.verdictWarn' },
  dim: { mark: '', labelKey: 'drills.anatomy.verdictDim' },
} as const satisfies Record<Verdict, { mark: string; labelKey: MessageKey }>

export function SegmentChip({
  seg,
  selected = false,
  neutral = false,
  verdict,
  onClick,
  compact = false,
}: {
  seg: ResolvedSegment
  selected?: boolean
  neutral?: boolean
  verdict?: Verdict
  onClick?: () => void
  /** Kleiner, für schmale Kärtchen (CompactTransmissionLine). */
  compact?: boolean
}) {
  const { cls, label } = roleInfo(seg.role)
  const base = neutral ? 'bg-white/5 text-text hover:bg-white/10' : cls.chip
  const ring =
    verdict === 'right'
      ? 'ring-2 ring-emerald-400'
      : verdict === 'wrong'
        ? 'ring-2 ring-red-400'
        : verdict === 'warn'
          ? 'ring-2 ring-amber-400'
          : verdict === 'dim'
            ? 'opacity-50'
            : selected
              ? `ring-2 ${cls.ring}`
              : ''
  const v = verdict ? VERDICT_MARK[verdict] : null
  const className = `rounded-md font-mono leading-snug transition ${compact ? 'px-1.5 py-0.5 text-[0.78125rem]' : 'px-2 py-1 text-[0.95rem]'} ${base} ${ring} ${onClick ? 'cursor-pointer' : 'cursor-default'}`
  const body = (
    <>
      {v?.mark && (
        <span aria-hidden className="mr-1 font-sans font-semibold">
          {v.mark}
        </span>
      )}
      <span lang="en">{seg.text}</span>
      {v && <span className="sr-only">{` – ${t(v.labelKey)}`}</span>}
    </>
  )
  // Ohne Funktion kein Knopf – sonst ein Tabstopp, der nichts tut
  if (!onClick) {
    return (
      <span title={neutral ? undefined : label} className={className}>
        {body}
      </span>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={neutral ? undefined : label}
      className={className}
    >
      {body}
    </button>
  )
}

/**
 * „Mittel“ beim Abspielen: der Text einer Zeile im Takt der Stimme, Wort für Wort (Zeitmarken der Wiedergabe).
 */
function LiveSegments({
  t,
  neutral = false,
  compact = false,
}: {
  t: ResolvedTransmission
  neutral?: boolean
  compact?: boolean
}) {
  const { current, position } = useRadioAudio()
  const marks = current?.marks
  const [time, setTime] = useState(0)
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const p = position()
      // Auf 50 ms gerundet: neu gezeichnet wird nur, wenn sich etwas ändern kann
      if (p !== null) setTime(Math.floor(p * 20) / 20)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [position])
  const counts = marks ? visibleWords(t.segments, marks, time) : t.segments.map(() => Infinity)
  return (
    <>
      {t.segments.map((s, i) =>
        counts[i] > 0 ? (
          <SegmentChip
            key={i}
            seg={{ ...s, text: firstWords(s.text, counts[i]) }}
            neutral={neutral}
            compact={compact}
          />
        ) : null,
      )}
      <span className="animate-pulse self-center font-mono text-phosphor" aria-hidden>
        ▍
      </span>
    </>
  )
}

/**
 * Funkspruch-Zeile für schmale Kärtchen (Erklärkärtchen im Platzrunden-Schema): ▶ vor den farbigen, antippbaren
 * Teilen, ohne die Spalte mit dem Sprecher. ▶ gibt es nur innerhalb von ExchangeAudio mit eingeschaltetem Ton.
 */
export function CompactTransmissionLine({
  t,
  selectedIndex,
  onSelect,
}: {
  t: ResolvedTransmission
  selectedIndex?: number | null
  onSelect?: (i: number) => void
}) {
  const line = useLineAudio(t)
  return (
    <div className="flex flex-wrap items-center gap-1">
      {line && <LinePlayButton line={line} />}
      {line?.hidden ? (
        <HiddenLine line={line} />
      ) : line?.live ? (
        <LiveSegments t={t} compact />
      ) : (
        t.segments.map((s, i) => (
          <SegmentChip
            key={i}
            seg={s}
            compact
            selected={selectedIndex === i}
            onClick={onSelect ? () => onSelect(i) : undefined}
          />
        ))
      )}
    </div>
  )
}

const RADIO_BADGE = {
  uhf: { label: 'UHF', titleKey: 'drills.anatomy.radioUhf', cls: 'bg-sky-500/20 text-sky-200' },
  vhf: { label: 'VHF', titleKey: 'drills.anatomy.radioVhf', cls: 'bg-teal-500/20 text-teal-200' },
  fm: { label: 'FM', titleKey: 'drills.anatomy.radioFm', cls: 'bg-lime-500/20 text-lime-200' },
  intercom: {
    label: 'ICS',
    titleKey: 'drills.anatomy.radioIntercom',
    cls: 'bg-violet-500/20 text-violet-200',
  },
} as const satisfies Record<RadioKind, { label: string; titleKey: MessageKey; cls: string }>

/** Funkgerät einer Übertragung, z. B. FM beim JTAC. Was das Kürzel heißt, steht auch ohne Zeigen in `RadioLegend`. */
export function RadioBadge({ radio }: { radio: RadioKind }) {
  const b = RADIO_BADGE[radio]
  const title = t(b.titleKey)
  return (
    <span title={title} className={`rounded px-1 font-mono text-[0.6875rem] ${b.cls}`}>
      <span aria-hidden>{b.label}</span>
      <span className="sr-only">{title}</span>
    </span>
  )
}

/** Funkgerät einer Zeile: das angegebene, bei Bordsprechanlage ohne Angabe ICS. */
const radioOf = (t: ResolvedTransmission): RadioKind | undefined =>
  t.radio ?? (t.channel === 'intercom' ? 'intercom' : undefined)

/** Die Funkgeräte, die in diesen Zeilen vorkommen – in fester Reihenfolge. */
function radiosIn(transmissions: readonly ResolvedTransmission[]): RadioKind[] {
  const used = new Set(transmissions.flatMap((t) => (t.skip ? [] : (radioOf(t) ?? []))))
  return (Object.keys(RADIO_BADGE) as RadioKind[]).filter((r) => used.has(r))
}

/** Was die Funkgerät-Kürzel der Zeilen bedeuten – sichtbar, nicht nur beim Zeigen mit der Maus. */
export function RadioLegend({ transmissions }: { transmissions: readonly ResolvedTransmission[] }) {
  const radios = radiosIn(transmissions)
  if (radios.length === 0) return null
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
      {radios.map((r) => (
        <span key={r}>
          <span className="font-mono">{RADIO_BADGE[r].label}</span> = {t(RADIO_BADGE[r].titleKey)}
        </span>
      ))}
    </p>
  )
}

/** Statt des Sprechers bei eigenen Funksprüchen (die Zeile selbst heißt `t`). */
const youLabel = () => t('drills.anatomy.you')

export function TransmissionLine({
  t,
  selectedIndex,
  onSelect,
  neutral = false,
  verdicts,
  label,
  model = false,
}: {
  t: ResolvedTransmission
  selectedIndex?: number | null
  onSelect?: (i: number) => void
  neutral?: boolean
  verdicts?: Record<number, Verdict>
  /** Statt „Du“ bzw. der Station, z. B. „Musterlösung“. */
  label?: string
  /** Musterlösung, nicht gesendet: gedimmt und mit hohlem Punkt. */
  model?: boolean
}) {
  // Abspielen (▶) und Hörübung, wenn die Zeile zu einem Funkspruch mit Ton gehört
  const line = useLineAudio(t)
  const radio = radioOf(t)
  return (
    <div
      className={`flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3 ${model ? 'opacity-75' : ''}`}
    >
      <div className="flex shrink-0 items-center gap-2 pt-1 sm:w-44">
        <span
          className={`h-2 w-2 rounded-full ${model ? 'border border-muted' : t.you ? 'bg-amber-hud' : 'bg-phosphor'}`}
        />
        <span
          lang={label || t.you ? undefined : 'en'}
          className={`font-mono text-xs tracking-wide uppercase ${model ? 'text-muted' : t.you ? 'text-amber-hud' : 'text-phosphor'}`}
        >
          {label ?? (t.you ? youLabel() : t.speaker)}
        </span>
        {radio && <RadioBadge radio={radio} />}
        {line && <LinePlayButton line={line} />}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {line?.hidden ? (
          <HiddenLine line={line} />
        ) : line?.live ? (
          <LiveSegments t={t} neutral={neutral} />
        ) : (
          t.segments.map((s, i) => (
            <SegmentChip
              key={i}
              seg={s}
              neutral={neutral}
              selected={selectedIndex === i}
              verdict={verdicts?.[i]}
              onClick={onSelect ? () => onSelect(i) : undefined}
            />
          ))
        )}
        {/* Regieanweisung zur Übertragung („Auf der neuen Frequenz.“, „Lesbarkeit 3“) – nur auf Leseseiten */}
        {!neutral && t.note && !line?.hidden && !line?.live && (
          <span className="basis-full text-xs text-muted italic">
            <UncertainText text={t.note} />
          </span>
        )}
      </div>
    </div>
  )
}

/** Erklärung zum angetippten Teil – als Live-Region, damit ein Wechsel auch ohne Hinsehen ankommt. */
export function SegmentDetail({
  seg,
  compact = false,
}: {
  seg: ResolvedSegment | null
  compact?: boolean
}) {
  return (
    <div aria-live="polite">
      <SegmentDetailBody seg={seg} compact={compact} />
    </div>
  )
}

function SegmentDetailBody({ seg, compact }: { seg: ResolvedSegment | null; compact: boolean }) {
  if (!seg) {
    return <p className="text-sm text-muted">{t('drills.anatomy.tapHint')}</p>
  }
  const { label, question, cls } = roleInfo(seg.role)
  const more = moreForSegment(seg, content.roles, glossary)
  return (
    <div className={`flex ${compact ? 'gap-2' : 'gap-3'}`}>
      <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${cls.dot}`} />
      <div>
        <div className={compact ? 'text-xs' : 'text-sm'}>
          <span className={`font-semibold ${cls.text}`}>{label}</span>
          <span className="text-muted"> – {question}</span>
        </div>
        {!compact && (
          <div lang="en" className="mt-0.5 font-mono text-sm text-text">
            „{seg.text}“
          </div>
        )}
        {seg.note && (
          <p className={`mt-1 text-text/90 ${compact ? 'text-[0.8125rem]' : 'text-[0.95rem]'}`}>
            <UncertainText text={seg.note} />
          </p>
        )}
        <SegmentGlossary text={seg.text} role={seg.role} />
        {more && <MoreLinkLine link={more} />}
      </div>
    </div>
  )
}

export function RoleLegend({ exchange }: { exchange: ResolvedExchange }) {
  const roles = [...new Set(exchange.transmissions.flatMap((t) => t.segments.map((s) => s.role)))]
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      {roles.map((r) => {
        const { label, cls } = roleInfo(r)
        return (
          <span key={r} className="flex items-center gap-1.5 text-xs text-muted">
            <span className={`h-2 w-2 rounded-full ${cls.dot}`} />
            {label}
          </span>
        )
      })}
    </div>
  )
}

/**
 * Funkspruch im Kasten. Sichtbare Zeilen lassen sich abspielen. `listen` (Übung): Es gilt die Schwierigkeit aus dem
 * Profil – auf „Mittel“ und „Schwer“ ist der Text der Gegenstellen verborgen, bis `answered` (ohne Ton nie).
 * `neutral` (in Übungen): nur, was auf der Frequenz zu hören ist – ohne Titel, Frequenz und Erklärung; Rufzeichen,
 * Ort und Funk stehen dort in der Rahmenleiste, die Lage darunter.
 * `transmissions`/`playOrder`: Was im Kasten abspielbar ist, wenn es mehr als der Funkspruch ist (etwa die Korrektur
 * der Gegenstelle, siehe ui/callLog.ts), und in welcher Reihenfolge „Alle abspielen“ es spielt. Die Stimmen bleiben die
 * des Funkspruchs.
 */
export function RadioPanel({
  exchange,
  transmissions,
  playOrder,
  listen = false,
  answered = false,
  neutral = false,
  children,
}: {
  exchange: ResolvedExchange
  transmissions?: readonly ResolvedTransmission[]
  playOrder?: readonly number[]
  listen?: boolean
  /** Aufgabe beantwortet: Text frei (siehe `ExchangeAudio`). */
  answered?: boolean
  neutral?: boolean
  children: React.ReactNode
}) {
  return (
    <ExchangeAudio
      transmissions={transmissions ?? exchange.transmissions}
      cast={castKeyFor(exchange.transmissions)}
      listen={listen}
      answered={answered}
    >
      <div className="scanlines overflow-hidden rounded-xl border border-line bg-panel">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-panel-2 px-4 py-2">
          <span className="text-sm font-semibold text-text">
            {neutral ? t('drills.anatomy.onFrequency') : exchange.title}
          </span>
          <span className="flex items-center gap-2">
            <PlayAllButton order={playOrder} />
            {!neutral && exchange.freq && (
              <span className="font-mono text-xs text-phosphor">◉ {exchange.freq}</span>
            )}
          </span>
        </div>
        <div className="space-y-3 px-4 py-3">
          {!neutral && exchange.context && (
            <p className="text-sm text-muted italic">
              <UncertainText text={exchange.context} />
            </p>
          )}
          {children}
          <RadioLegend transmissions={transmissions ?? exchange.transmissions} />
        </div>
      </div>
    </ExchangeAudio>
  )
}

/** Interaktiver Funkspruch in Leseseiten (::call{id=…}). */
export function CallAnatomy({ exchangeId, as }: { exchangeId: string; as?: string }) {
  const run = useRun()
  const [roll, setRoll] = useState(0)
  const [sel, setSel] = useState<[number, number] | null>(null)
  const exchange = useMemo(() => {
    const x = content.exchanges.get(exchangeId)
    return x ? resolveExchange(x, run.envFor(`call:${exchangeId}:${roll}`), { as }) : null
  }, [exchangeId, roll, run, as])
  if (!exchange) return <p className="text-red-300">{t('drills.anatomy.missing', exchangeId)}</p>
  const selected = sel ? (exchange.transmissions[sel[0]]?.segments[sel[1]] ?? null) : null
  return (
    <RadioPanel exchange={exchange}>
      <div className="space-y-3">
        {exchange.transmissions.map((t, ti) =>
          t.skip ? null : (
            <TransmissionLine
              key={ti}
              t={t}
              selectedIndex={sel?.[0] === ti ? sel[1] : null}
              onSelect={(si) => setSel([ti, si])}
            />
          ),
        )}
      </div>
      <div className="rounded-lg bg-black/20 px-3 py-2.5">
        <SegmentDetail seg={selected} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <RoleLegend exchange={exchange} />
        <button
          onClick={() => {
            setRoll((r) => r + 1)
            setSel(null)
          }}
          className="rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:border-phosphor-dim hover:text-phosphor"
          title={t('drills.anatomy.rerollTitle')}
        >
          {t('drills.anatomy.reroll')}
        </button>
      </div>
    </RadioPanel>
  )
}
