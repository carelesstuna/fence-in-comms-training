import type { Source } from '../core/content/schema'

/** Quellenliste unter Hangar-Karten und am Ende einer Lektion: Titel, mit Link, wenn es einen gibt. */
export function SourceList({ sources }: { sources: readonly Source[] }) {
  return (
    <ul className="space-y-0.5">
      {sources.map((s, i) => (
        <li key={i}>
          {s.url ? (
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-text"
            >
              {s.title}
            </a>
          ) : (
            s.title
          )}
        </li>
      ))}
    </ul>
  )
}
