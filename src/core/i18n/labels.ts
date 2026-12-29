import { t, type MessageArgs, type MessageKey } from '.'

/** Schlüssel fester Katalogtexte (ohne Werte). */
export type TextKey = { [K in MessageKey]: MessageArgs<K> extends [] ? K : never }[MessageKey]

/** Tabelle von Anzeigenamen, die erst beim Lesen aus dem Katalog kommen – so gilt die eingestellte Sprache. */
export function catalogLabels<K extends string>(keys: Record<K, TextKey>): Record<K, string> {
  const labels = {} as Record<K, string>
  for (const k of Object.keys(keys) as K[]) {
    const key: TextKey = keys[k]
    Object.defineProperty(labels, k, { get: () => t(key), enumerable: true })
  }
  return labels
}
