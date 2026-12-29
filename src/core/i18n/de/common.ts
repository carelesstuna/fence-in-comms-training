import type { Area } from '../area'

/** Texte, die mehrere Bereiche gleich verwenden. */
export const common = {
  'common.back': 'Zurück',
  'common.next': 'Weiter',
  'common.cancel': 'Abbrechen',
  'common.close': 'Schließen',
  'common.check': 'Prüfen',
  'common.countOf': (count: number, total: number) => `${count} von ${total}`,
} satisfies Area<'common'>
