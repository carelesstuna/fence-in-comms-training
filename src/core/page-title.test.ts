/**
 * Seitentitel je Route: eigene Namen für jede Seite, Namen aus den Inhalten für Lektionen, Module, Themen und Ränge.
 */
import { describe, expect, it } from 'vitest'
import { contentResult } from '../content'
import { APP_TITLE, pageName, pageTitle, type TitleNames } from './page-title'

const content = contentResult.index!
const names: TitleNames = {
  lesson: (id) => content.lessons.get(id)?.title,
  module: (id) => content.modules.get(id)?.title,
  topic: (id) => content.topics.get(id)?.title,
  rank: (id) => content.curriculum.ranks.find((r) => r.id === id)?.name,
}

describe('Seitentitel', () => {
  it('nennt die Seite vor dem App-Namen', () => {
    expect(pageTitle('/glossary')).toBe(`Glossar – ${APP_TITLE}`)
    expect(pageTitle('/')).toBe(`Ausbildungsweg – ${APP_TITLE}`)
    expect(pageTitle('/einstellungen/hoeren')).toBe(`Einstellungen – ${APP_TITLE}`)
    expect(pageTitle('/fortschritt')).toBe(`Fortschritt – ${APP_TITLE}`)
  })

  it('jede Hauptseite hat einen eigenen Titel', () => {
    const paths = [
      '/',
      '/start',
      '/hangar',
      '/wissen',
      '/fortschritt',
      '/einstellungen',
      '/glossary',
      '/daily',
      '/nacharbeiten',
      '/demo',
      '/lizenzen',
    ]
    const titles = paths.map((p) => pageName(p))
    expect(titles.every((t) => !!t)).toBe(true)
    expect(new Set(titles).size).toBe(paths.length)
  })

  it('Lektion, Modul, Themenseite und Checkride heißen wie in den Inhalten', () => {
    const lesson = [...content.lessons.values()][0]
    expect(pageName(`/lesson/${lesson.id}`, names)).toBe(lesson.title)
    const module = [...content.modules.values()][0]
    expect(pageName(`/placement/${module.id}`, names)).toBe(`Einstufungstest: ${module.title}`)
    expect(pageName(`/exam/${module.id}`, names)).toBe(`Modulprüfung: ${module.title}`)
    const topic = [...content.topics.values()][0]
    expect(pageName(`/wissen/${topic.id}`, names)).toBe(topic.title)
    const rank = content.curriculum.ranks.find((r) => r.checkride)!
    expect(pageName(`/checkride/${rank.id}`, names)).toBe(`Checkride: ${rank.name}`)
  })

  it('Adressen wie /constructor sind unbekannt', () => {
    expect(pageName('/constructor')).toBeNull()
    expect(pageName('/toString')).toBeNull()
  })

  it('unbekannte IDs und Adressen fallen auf allgemeine Titel zurück', () => {
    expect(pageName('/lesson/gibt-es-nicht', names)).toBe('Lektion')
    expect(pageName('/wissen/gibt-es-nicht', names)).toBe('Wissen')
    expect(pageName('/lesson/%E0%A4%A', names)).toBe('Lektion')
    expect(pageTitle('/irgendwo')).toBe(APP_TITLE)
  })
})
