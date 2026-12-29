import { describe, expect, it } from 'vitest'
import { parseRich, t } from '.'
import { areas, de } from './de'

describe('Oberflächentexte', () => {
  it('liefert feste Texte und Texte mit Werten', () => {
    expect(t('common.back')).toBe('Zurück')
    expect(t('common.countOf', 3, 7)).toBe('3 von 7')
  })

  it('jeder Schlüssel beginnt mit seinem Bereich, keiner ist doppelt', () => {
    let total = 0
    for (const [name, area] of Object.entries(areas)) {
      for (const key of Object.keys(area)) expect(key.startsWith(`${name}.`), key).toBe(true)
      total += Object.keys(area).length
    }
    expect(Object.keys(de)).toHaveLength(total)
  })

  it('kein Text ist leer, Auszeichnungen sind geschlossen', () => {
    for (const [key, message] of Object.entries(de)) {
      if (typeof message !== 'string') continue
      expect(message.trim(), key).not.toBe('')
      const opened = message.match(/<[a-z][a-zA-Z0-9]*>/g) ?? []
      const closed = message.match(/<\/[a-z][a-zA-Z0-9]*>/g) ?? []
      expect(closed.length, key).toBe(opened.length)
    }
  })
})

describe('Auszeichnungen im Katalogtext', () => {
  it('zerlegt Text an den Auszeichnungen', () => {
    expect(parseRich('Mehr unter <link>Lizenzen</link> und <em>hier</em>.')).toEqual([
      'Mehr unter ',
      { tag: 'link', text: 'Lizenzen' },
      ' und ',
      { tag: 'em', text: 'hier' },
      '.',
    ])
  })

  it('lässt Text ohne Auszeichnung unverändert', () => {
    expect(parseRich('Abstand 5 < 10')).toEqual(['Abstand 5 < 10'])
    expect(parseRich('')).toEqual([])
  })

  it('erkennt nur gleichnamig geschlossene Auszeichnungen', () => {
    expect(parseRich('<a>x</b>')).toEqual(['<a>x</b>'])
  })
})
