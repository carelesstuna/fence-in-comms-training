import { describe, expect, it } from 'vitest'
import { hangarMetaSchema } from './content/schema'

const card = (url: string) => ({
  id: 'probe',
  title: 'Probe',
  category: 'technik',
  teaser: 'Probe',
  sources: [{ title: 'Quelle', url }],
})

describe('Quellen-URLs in Inhalten', () => {
  it.each(['https://www.faa.gov/air_traffic/publications/', 'http://example.org/a?b=1'])(
    '%s: angenommen',
    (url) => {
      expect(hangarMetaSchema.safeParse(card(url)).success).toBe(true)
    },
  )

  it.each([
    'javascript:alert(1)',
    'file:///C:/Windows/win.ini',
    'ms-settings:privacy',
    'data:text/html,hallo',
    'ftp://example.org/x',
  ])('%s: abgelehnt – nur http(s)', (url) => {
    expect(hangarMetaSchema.safeParse(card(url)).success).toBe(false)
  })
})
