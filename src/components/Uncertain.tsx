/**
 * ⚠ im Text heißt „nicht eindeutig belegt“. Damit man das nicht erst am Fuß des Glossars findet, trägt jedes Zeichen
 * seine Erklärung selbst (beim Darüberfahren) – in Markdown (`Markdown.tsx`) wie in reinem Text
 * (`UncertainText`, z. B. Erklärungen und Notizen an Funksprüchen).
 */
import { Fragment } from 'react'
import { t } from '../core/i18n'

/** Ein ⚠ mit Erklärung. */
export function UncertainMark() {
  return (
    <span
      role="img"
      aria-label={t('drills.uncertain.label')}
      title={t('drills.uncertain.title')}
      className="cursor-help"
    >
      ⚠
    </span>
  )
}

/** Reiner Text (kein Markdown), in dem jedes ⚠ seine Erklärung bekommt. Ohne ⚠ bleibt es beim Text. */
export function UncertainText({ text }: { text: string }) {
  if (!text.includes('⚠')) return <>{text}</>
  const parts = text.split('⚠')
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <UncertainMark />}
          {part}
        </Fragment>
      ))}
    </>
  )
}
