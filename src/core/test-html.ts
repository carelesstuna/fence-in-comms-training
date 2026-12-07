/** Hilfen für Tests, die gerendertes statisches HTML lesen. */

/**
 * Entfernt alle Tags. Wiederholt die Ersetzung, bis sich nichts mehr ändert – so bleibt auch aus verschachtelten Resten
 * kein Tag übrig (Muster nach CodeQL js/incomplete-multi-character-sanitization).
 */
export function stripTags(html: string): string {
  let previous: string
  let text = html
  do {
    previous = text
    text = text.replace(/<[^>]*>/g, '')
  } while (text !== previous)
  return text
}
