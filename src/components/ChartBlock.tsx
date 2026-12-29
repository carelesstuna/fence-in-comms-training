/**
 * Baustein ::chart{kind=airport|approach airfield=<id> freqs=sim|real annotate} für Leseseiten.
 * Ohne airfield wird ein Flugplatz gewürfelt (mit Knopf „anderer Platz“).
 * Mit annotate lässt sich die Karte erkunden: Fährt man über einen Bereich, wird er hervorgehoben, und ein
 * Kärtchen erklärt ihn mit den Werten genau dieser Karte. Antippen heftet die Erklärung an (Touch), die Knöpfe
 * unter der Karte machen dasselbe per Tastatur.
 */
import { useMemo, useState } from 'react'
import { resolveChartBlock } from '../core/charts/block'
import type { ChartData } from '../core/charts/chart'
import { t } from '../core/i18n'
import { useRun } from '../ui/run'
import { Chart, HOTSPOT, type ChartExplore } from './Chart'
import { chartZones } from './chart-geometry'
import { airportNotes, approachNotes } from './chart-notes'

export function ChartBlock({
  kind,
  airfield,
  freqs,
  annotate,
}: {
  kind: 'airport' | 'approach'
  airfield?: string
  freqs?: 'sim' | 'real'
  annotate?: boolean
}) {
  const run = useRun()
  const [roll, setRoll] = useState(0)
  const chart = useMemo(
    () =>
      resolveChartBlock(
        kind,
        airfield,
        freqs ?? 'sim',
        run.envFor(`chart:${kind}:${airfield ?? ''}:${roll}`),
      ),
    [run, kind, airfield, freqs, roll],
  )
  return (
    <figure className="space-y-2">
      {annotate ? <ExploreChart data={chart} /> : <Chart data={chart} />}
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{t('sketch.chart.caption', kind === 'airport', chart.name, freqs === 'real')}</span>
        <button
          onClick={() => setRoll((r) => r + 1)}
          className="rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:border-phosphor-dim hover:text-phosphor"
        >
          {t(airfield ? 'sketch.reroll' : 'sketch.otherAirfield')}
        </button>
      </figcaption>
    </figure>
  )
}

// ---------------------------------------------------------------------------
// Erkunden
// ---------------------------------------------------------------------------

function ExploreChart({ data }: { data: ChartData }) {
  const [active, setActive] = useState<string>()
  const [pinned, setPinned] = useState(false)
  const notes = useMemo(
    () => (data.kind === 'approach' && data.approach ? approachNotes(data) : airportNotes(data)),
    [data],
  )
  const order = useMemo(
    () =>
      chartZones(data)
        .map((z) => z.id)
        .filter((id) => notes[id]),
    [data, notes],
  )
  const explore: ChartExplore = {
    notes,
    active,
    pinned,
    hover: (id) => {
      if (!pinned) setActive(id)
    },
    leave: () => {
      if (!pinned) setActive(undefined)
    },
    pick: (id) => {
      if (pinned && active === id) {
        setPinned(false)
        setActive(undefined)
      } else {
        setPinned(true)
        setActive(id)
      }
    },
  }
  return (
    <div className="space-y-2.5">
      <Chart data={data} explore={explore} />
      <div className="mx-auto flex max-w-[clamp(560px,42vw,820px)] flex-wrap items-center gap-1.5 text-xs">
        <span className="mr-1 text-muted">{t('sketch.chart.exploreHint')}</span>
        {order.map((id) => {
          const on = active === id
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on && pinned}
              onMouseEnter={() => explore.hover(id)}
              onMouseLeave={explore.leave}
              onFocus={() => explore.hover(id)}
              onBlur={explore.leave}
              onClick={() => explore.pick(id)}
              className={`rounded-full border px-2.5 py-0.5 transition-colors ${
                on
                  ? 'border-transparent text-white'
                  : 'border-line text-muted hover:border-phosphor-dim hover:text-text'
              }`}
              style={on ? { background: HOTSPOT } : undefined}
            >
              {notes[id].title}
            </button>
          )
        })}
      </div>
    </div>
  )
}
