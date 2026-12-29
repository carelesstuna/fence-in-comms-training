/**
 * Oberflächentexte der App. Jeder Text, den die Oberfläche selbst zeigt (Knöpfe, Überschriften, Hinweise,
 * Rückmeldungen), kommt über `t()` aus einem Katalog. Heute gibt es nur den deutschen Katalog (`de/`); eine
 * weitere Sprache ist ein zweiter Katalog vom Typ `Messages` – das Typprüfen erzwingt dann dieselben Schlüssel.
 *
 * Schlüssel sind flach und beginnen mit ihrem Bereich (`drills.check`). Texte mit Werten sind Funktionen, damit
 * Mehrzahl und Satzstellung je Sprache frei bleiben. Hervorhebungen und Links im Satz stehen als `<name>…</name>`
 * im Text und werden in der Oberfläche mit `rich()` (src/ui/rich.tsx) zu Elementen.
 *
 * Nicht hierher gehören Lehrinhalte (die stehen in `content/`), Funksprüche (englisch, Teil der Inhalte) und
 * Meldungen, die nur Entwickler sehen (Validator, Build).
 */
import { de } from './de'

type Catalog = typeof de

/** Form eines Katalogs: gleiche Schlüssel wie der deutsche, gleiche Parameter je Text. */
export type Messages = {
  readonly [K in keyof Catalog]: Catalog[K] extends (...args: infer A) => string
    ? (...args: A) => string
    : string
}

export type MessageKey = keyof Messages

/** Parameter eines Textes: leer bei festen Texten, sonst die Parameter seiner Funktion. */
export type MessageArgs<K extends MessageKey> = Messages[K] extends (...args: infer A) => string
  ? A
  : []

const messages: Messages = de

/** Text zum Schlüssel in der eingestellten Sprache. */
export function t<K extends MessageKey>(key: K, ...args: MessageArgs<K>): string {
  const message = messages[key] as string | ((...values: MessageArgs<K>) => string)
  return typeof message === 'function' ? message(...args) : message
}

export { parseRich, type RichPart } from './rich'
