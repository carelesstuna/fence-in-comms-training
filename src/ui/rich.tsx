import { Fragment, type ReactNode } from 'react'
import { parseRich } from '../core/i18n'

/**
 * Setzt einen Katalogtext mit Auszeichnungen in Elemente um, etwa
 * `rich(t('licenses.intro'), { link: (text) => <Link to="/lizenzen">{text}</Link> })`.
 * Eine Auszeichnung ohne Umsetzung ist ein Fehler im Katalog und fällt sofort auf.
 */
export function rich(text: string, tags: Record<string, (text: string) => ReactNode>): ReactNode {
  return parseRich(text).map((part, i) => {
    if (typeof part === 'string') return part
    const render = tags[part.tag]
    if (!render) throw new Error(`Katalogtext mit unbekannter Auszeichnung <${part.tag}>: ${text}`)
    return <Fragment key={i}>{render(part.text)}</Fragment>
  })
}
