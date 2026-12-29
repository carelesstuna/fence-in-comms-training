/**
 * Daten für die Leseseiten-Bausteine ::chart{kind=… airfield=… freqs=…} und ::pattern{… airfield=…}.
 */
import type { Airfield, VarSpec } from '../content/schema'
import type { PatternScene } from '../drills/types'
import type { Value } from '../random/template'
import { numOf, resolveVars, type ResolveEnv } from '../random/vars'
import type { ChartData, ChartKind } from './chart'

export function resolveChartBlock(
  kind: ChartKind,
  airfieldId: string | undefined,
  freqs: 'sim' | 'real',
  env: ResolveEnv,
): ChartData {
  const specs: Record<string, VarSpec> = {
    af: airfieldId ? { pool: 'airfields', where: { id: airfieldId } } : { pool: 'airfields' },
    cp: { commplan: true, airfield: 'af' },
    c: { chart: kind, airfield: 'af', commplan: 'cp', freqs },
  }
  return resolveVars(specs, env).c.data as ChartData
}

/** Wind für Skizzen (Pfeil und Kurzform) aus einer aufgelösten Wetter-Variable. */
export function sketchWind(wx: Value | undefined): PatternScene['wind'] {
  return wx?.fields?.windSpeed
    ? {
        dir: numOf(wx.fields.windDir) ?? 0,
        speed: numOf(wx.fields.windSpeed) ?? 0,
        text: wx.fields.wind.text,
      }
    : undefined
}

/** Platzrunden-Schema zu einer aufgelösten Flugplatz-Variable; die aktive Piste ist ihr Feld runway (nach dem Wetter). */
export function patternSceneOf(af: Value, wx?: Value): PatternScene {
  const a = af.data as Airfield
  return {
    airfield: { id: a.id, name: a.name, runways: a.runways, elevationFt: a.elevationFt },
    runway: af.fields?.runway?.text,
    wind: sketchWind(wx),
  }
}

/** Fester (ID) oder gewürfelter Platz mit gewürfeltem Wind und der Piste gegen den Wind. */
export function resolvePatternScene(airfieldId: string | undefined, env: ResolveEnv): PatternScene {
  const specs: Record<string, VarSpec> = {
    af: airfieldId ? { pool: 'airfields', where: { id: airfieldId } } : { pool: 'airfields' },
    // Platzrunde nach Sicht: Wolken spielen keine Rolle, der Wind bestimmt die Piste
    wx: { weather: true, airfield: 'af', wind: 'any', sky: 'vmc' },
  }
  const vars = resolveVars(specs, env)
  return patternSceneOf(vars.af, vars.wx)
}
