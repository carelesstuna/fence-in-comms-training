/**
 * Baustein ::pattern{variant=rect|overhead side=left|right atc=none|tower pos=<Position> annotate airfield=<id>} für
 * Leseseiten. atc: Kärtchen mit Selbstansagen ohne Tower (Standard) oder mit Funk mit Tower.
 * Ohne airfield wird ein Flugplatz gewürfelt (Knopf „anderer Platz“), wie bei ::chart; die aktive Piste liegt gegen
 * den gewürfelten Wind.
 */
import { useMemo, useState } from 'react'
import { resolvePatternScene } from '../core/charts/block'
import type { PatternAtc, PatternPos, PatternSide, PatternVariant } from '../core/charts/pattern'
import { t } from '../core/i18n'
import { builtinVars } from '../core/random/vars'
import { useRun } from '../ui/run'
import { PatternSketch } from './PatternSketch'

export function PatternBlock({
  variant,
  side,
  atc,
  pos,
  annotate,
  airfield,
}: {
  variant?: PatternVariant
  side?: PatternSide
  atc?: PatternAtc
  pos?: PatternPos
  annotate?: boolean
  airfield?: string
}) {
  const run = useRun()
  const [roll, setRoll] = useState(0)
  const scene = useMemo(
    () => resolvePatternScene(airfield, run.envFor(`pattern:${airfield ?? ''}:${roll}`)),
    [run, airfield, roll],
  )
  const vars = useMemo(() => builtinVars(run.self), [run.self])
  return (
    <div className="space-y-2">
      <PatternSketch
        airfield={scene.airfield}
        runway={scene.runway}
        wind={scene.wind}
        variant={variant}
        side={side}
        atc={atc}
        pos={pos}
        annotate={annotate}
        vars={vars}
      />
      <div className="flex justify-end">
        <button
          onClick={() => setRoll((r) => r + 1)}
          className="rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:border-phosphor-dim hover:text-phosphor"
        >
          {t(airfield ? 'sketch.reroll' : 'sketch.otherAirfield')}
        </button>
      </div>
    </div>
  )
}
