/**
 * Seitentitel je Route („Glossar – Fence In Comms Training“): Browser-Tab, Verlauf und Screenreader nennen so die Seite
 * statt immer nur den App-Namen. Reine Funktionen ohne React; Namen aus den Inhalten kommen über `TitleNames`.
 */
import { t } from './i18n'
import type { TextKey } from './i18n/labels'

export const APP_TITLE = 'Fence In Comms Training'

/** Namen aus den Inhalten nachschlagen (Lektion, Modul, Themenseite, Dienstgrad). Fehlt einer, gilt ein allgemeiner Titel. */
export interface TitleNames {
  lesson?: (id: string) => string | undefined
  module?: (id: string) => string | undefined
  topic?: (id: string) => string | undefined
  rank?: (id: string) => string | undefined
}

/** Seiten ohne eigenen Namen aus den Inhalten, nach dem ersten Teil der Adresse. */
const FIXED: Record<string, TextKey> = {
  '': 'feedback.title.path',
  start: 'feedback.title.start',
  hangar: 'feedback.title.hangar',
  fortschritt: 'feedback.title.progress',
  einstellungen: 'feedback.title.settings',
  profile: 'feedback.title.settings',
  glossary: 'feedback.title.glossary',
  daily: 'feedback.title.daily',
  nacharbeiten: 'feedback.title.mistakes',
  demo: 'feedback.title.demo',
  lizenzen: 'feedback.title.licenses',
  drill: 'feedback.title.drill',
  scenario: 'feedback.title.scenario',
}

function decode(part: string | undefined): string | undefined {
  if (!part) return undefined
  try {
    return decodeURIComponent(part)
  } catch {
    return part
  }
}

/** Name der Seite zu einem Pfad (ohne App-Namen), null bei unbekannter Adresse. */
export function pageName(pathname: string, names: TitleNames = {}): string | null {
  const [area = '', rawId] = pathname.replace(/^\/+/, '').split('/')
  const id = decode(rawId)
  const named = (lookup: ((id: string) => string | undefined) | undefined) =>
    id && lookup ? lookup(id) : undefined
  switch (area) {
    case 'lesson':
      return named(names.lesson) ?? t('feedback.title.lesson')
    case 'placement':
      return t('feedback.title.placement', named(names.module))
    case 'exam':
      return t('feedback.title.exam', named(names.module))
    case 'wissen':
      return named(names.topic) ?? t('feedback.title.topics')
    case 'checkride':
      return t('feedback.title.checkride', named(names.rank))
    default:
      return Object.hasOwn(FIXED, area) ? t(FIXED[area]) : null
  }
}

/** Vollständiger Titel für `document.title`. */
export function pageTitle(pathname: string, names: TitleNames = {}): string {
  const name = pageName(pathname, names)
  return name ? t('feedback.title.withApp', name, APP_TITLE) : APP_TITLE
}
