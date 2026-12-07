import { describe, expect, it } from 'vitest'
import { stripTags } from './test-html'

describe('stripTags', () => {
  it('entfernt Tags samt Attributen', () => {
    expect(stripTags('<g role="button"><text x="1">BRAVO</text></g>')).toBe('BRAVO')
  })

  it('lässt aus verschachtelten Resten kein Tag übrig', () => {
    for (const html of ['<<b>script>x<</b>/script>', '<scr<i>ipt>x</scr<i>ipt>', '<<>b>x'])
      expect(stripTags(html)).not.toMatch(/<[^>]*>/)
  })
})
