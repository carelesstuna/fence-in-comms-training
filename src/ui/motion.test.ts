import { describe, expect, it } from 'vitest'
import { scrollBehavior } from './motion'

const doc = (motion?: string) =>
  ({ documentElement: { dataset: motion ? { motion } : {} } }) as unknown as Document
const win = (reduce: boolean) => ({ matchMedia: () => ({ matches: reduce }) }) as unknown as Window

describe('Weiches Scrollen', () => {
  it('standardmäßig weich', () => {
    expect(scrollBehavior(doc(), win(false))).toBe('smooth')
  })

  it('nicht bei „Animationen ausschalten“', () => {
    expect(scrollBehavior(doc('reduced'), win(false))).toBe('auto')
  })

  it('nicht bei der Systemeinstellung „Bewegung reduzieren“', () => {
    expect(scrollBehavior(doc(), win(true))).toBe('auto')
  })

  it('ohne Dokument und Fenster (Tests, Server) weich', () => {
    expect(scrollBehavior(undefined, undefined)).toBe('smooth')
  })
})
