import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SIMS, whereSchema } from './content/schema'

describe('Sim-Liste', () => {
  it('Fundorte kennen genau die Sims aus SIMS', () => {
    expect(Object.keys(whereSchema.shape)).toEqual([...SIMS])
    for (const s of SIMS)
      expect(whereSchema.parse({ [s]: 'Kneeboard' })).toEqual({ [s]: 'Kneeboard' })
    expect(whereSchema.safeParse({ msfs: 'Kneeboard' }).success).toBe(false)
  })

  it('steht nur einmal im Code; Fundort-Schema und Fundort-Typ leiten sich von SIMS ab', () => {
    // Als String ('dcs') oder als Schlüssel (dcs:)
    const count = (file: string) => {
      const src = readFileSync(new URL(file, import.meta.url), 'utf8')
      return SIMS.map((s) => (src.match(new RegExp(`['"]${s}['"]|\\b${s}:`, 'g')) ?? []).length)
    }
    expect(count('./content/schema.ts')).toEqual(SIMS.map(() => 1))
    expect(count('./drills/types.ts')).toEqual(SIMS.map(() => 0))
  })
})
