/**
 * Wiederholungskarten mit Werten, mit denen FSRS nicht rechnen kann: Das Lektionsende darf daran nie scheitern.
 */
import { Rating, State } from 'ts-fsrs'
import { describe, expect, it, vi } from 'vitest'
import { EMPTY_PROGRESS } from './progress/progress'
import { applyReviews, isUsableCard, reviewCard, type ReviewCard } from './progress/review'

const now = new Date('2026-11-26T08:00:00.000Z')
const card: ReviewCard = {
  due: '2026-11-25T08:00:00.000Z',
  stability: 3.2,
  difficulty: 5.1,
  elapsed_days: 0,
  scheduled_days: 4,
  learning_steps: 0,
  reps: 1,
  lapses: 0,
  state: State.Review,
  last_review: '2026-11-21T08:00:00.000Z',
}

const broken: [string, Partial<ReviewCard>][] = [
  ['stability 0', { stability: 0 }],
  ['stability negativ', { stability: -3 }],
  ['difficulty 0', { difficulty: 0 }],
  ['difficulty negativ', { difficulty: -1 }],
  ['difficulty über 10', { difficulty: 12 }],
  ['Datum unlesbar', { due: 'bald' }],
  ['letzte Wiederholung unlesbar', { last_review: 'gestern' }],
  ['Zustand unbekannt', { state: 7 }],
  ['Wiederholungen negativ', { reps: -1 }],
]

describe('Wiederholungskarten außerhalb des Bereichs von FSRS', () => {
  it.each(broken)('%s: nicht brauchbar', (_, patch) => {
    expect(isUsableCard({ ...card, ...patch })).toBe(false)
  })

  it('brauchbar: eine gültige Karte und eine neue ohne Werte', () => {
    expect(isUsableCard(card)).toBe(true)
    expect(isUsableCard({ ...card, state: State.New, stability: 0, difficulty: 0, reps: 0 })).toBe(
      true,
    )
  })

  it.each(broken)(
    '%s: die Wiederholung fängt wie bei einer neuen Karte an, statt abzubrechen',
    (_, patch) => {
      const next = reviewCard({ ...card, ...patch }, Rating.Good, now)
      expect(next).toEqual(reviewCard(undefined, Rating.Good, now))
      expect(isUsableCard(next)).toBe(true)
    },
  )

  it('das Lektionsende übernimmt die Antworten trotz kaputter Karte; die übrigen Karten rechnen normal weiter', () => {
    const p = { ...EMPTY_PROGRESS, reviews: { kaputt: { ...card, stability: 0 }, gut: card } }
    const after = applyReviews(
      p,
      [
        { drillId: 'kaputt', correct: true },
        { drillId: 'gut', correct: true },
      ],
      now,
    )
    expect(after.reviews.kaputt.reps).toBe(1)
    expect(isUsableCard(after.reviews.kaputt)).toBe(true)
    expect(after.reviews.gut).toEqual(reviewCard(card, Rating.Good, now))
    expect(after.reviews.gut.reps).toBe(2)
  })

  it('wirft nie: Scheitert eine Karte ganz (ungültiges Datum), bleibt sie, wie sie war', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const p = { ...EMPTY_PROGRESS, reviews: { gut: card } }
      const after = applyReviews(
        p,
        [
          { drillId: 'gut', correct: true },
          { drillId: 'neu', correct: false },
        ],
        new Date('kaputt'),
      )
      expect(after.reviews).toEqual({ gut: card })
      expect(warn).toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })
})
