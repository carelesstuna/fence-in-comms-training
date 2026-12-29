import type { HangarCard } from '../core/content/index'
import { t } from '../core/i18n'
import { HANGAR_CATEGORY } from '../ui/labels'
import { Markdown } from './Markdown'
import { SourceList } from './SourceList'

/** `level`: Überschrift der Karte – 1, wenn die Karte allein die Seite füllt (Hangar), sonst 2 (unter der Lektion). */
export function HangarCardView({ card, level = 2 }: { card: HangarCard; level?: 1 | 2 }) {
  const Heading = level === 1 ? 'h1' : 'h2'
  const cat = HANGAR_CATEGORY[card.category]
  return (
    <article className="overflow-hidden rounded-xl border border-line bg-panel">
      <div className="flex items-center gap-2 border-b border-line bg-panel-2 px-5 py-2.5">
        <span className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
          {t('drills.hangar.kicker')}
        </span>
        <span className={`rounded border px-1.5 py-0.5 text-xs ${cat.cls}`}>{cat.label}</span>
      </div>
      <div className="px-5 py-4">
        <Heading className="text-xl font-semibold text-white">{card.title}</Heading>
        <p className="mt-1 text-muted italic">{card.teaser}</p>
        <Markdown text={card.markdown} className="mt-4" />
        {card.sources.length > 0 && (
          <div className="mt-5 border-t border-line pt-3 text-xs text-muted">
            <div className="mb-1 font-semibold">{t('drills.hangar.sources')}</div>
            <SourceList sources={card.sources} />
          </div>
        )}
      </div>
    </article>
  )
}
