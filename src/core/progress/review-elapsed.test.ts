import { describe, expect, it } from 'vitest'
import { Rating } from 'ts-fsrs'
import { reviewCard } from './review'

describe('gespeicherte Karte: Tage seit der vorigen Wiederholung', () => {
  it('neue Karte 0, danach ganze Tage seit der letzten Wiederholung', () => {
    const start = new Date('2026-12-01T10:00:00Z')
    const first = reviewCard(undefined, Rating.Good, start)
    expect(first.elapsed_days).toBe(0)
    const second = reviewCard(first, Rating.Good, new Date('2026-12-04T09:00:00Z'))
    expect(second.elapsed_days).toBe(2)
    expect(second.last_review).toBe('2026-12-04T09:00:00.000Z')
  })
})
