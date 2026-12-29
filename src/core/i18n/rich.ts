/** Ein Stück Katalogtext: schlichter Text oder ein ausgezeichneter Abschnitt wie `<link>Lizenzen</link>`. */
export type RichPart = string | { tag: string; text: string }

const TAG = /<([a-z][a-zA-Z0-9]*)>(.*?)<\/\1>/g

/**
 * Zerlegt einen Katalogtext an seinen Auszeichnungen. So bleibt ein Satz mit Link oder Hervorhebung in der
 * Übersetzung ein ganzer Satz, statt in Bruchstücke geteilt zu werden. Ohne Verschachtelung.
 */
export function parseRich(text: string): RichPart[] {
  const parts: RichPart[] = []
  let last = 0
  for (const match of text.matchAll(TAG)) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    parts.push({ tag: match[1], text: match[2] })
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}
