/**
 * Glossar (#/glossary): Grundbegriffe, Brevity-Codes, Standardwörter, Alphabet und Zahlen – mit Suche.
 * ?q= Suchbegriff, ?tab= basics | brevity | prowords | alphabet, ?cat= Brevity-Gruppe.
 *
 * Die Liste hat über 400 Karten: Das Suchfeld zeigt jeden Tastendruck sofort, die Liste rechnet mit dem nachlaufenden
 * Suchwert (useDeferredValue), und Karten, die stehen bleiben, rendern nicht neu (memo).
 */
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { BREVITY_CATEGORIES, type BrevityCategory } from '../../core/content/schema'
import {
  CATEGORY_LABELS,
  lookupTerm,
  norm,
  searchGlossary,
  type GlossaryEntry,
  type GlossaryKind,
} from '../../core/glossary/glossary'
import type { GLOSSARY_TABS } from '../../core/glossary/more'
import { t } from '../../core/i18n'
import { content } from '../../ui/run'
import { glossary, topicOf } from '../../ui/glossary'
import { rich } from '../../ui/rich'

// Die Reiter, die „Mehr dazu“-Links ansteuern dürfen, stehen in core/glossary/more.ts (der Validator prüft dagegen)
type Tab = 'all' | (typeof GLOSSARY_TABS)[number]
const TABS = [
  ['all', 'learn.glossary.tabAll'],
  ['basics', 'learn.glossary.tabBasics'],
  ['brevity', 'learn.glossary.tabBrevity'],
  ['prowords', 'learn.glossary.tabProwords'],
  ['alphabet', 'learn.glossary.tabAlphabet'],
] as const satisfies readonly (readonly [Tab, string])[]
const TAB_KIND: Partial<Record<Tab, GlossaryKind>> = {
  basics: 'basic',
  brevity: 'brevity',
  prowords: 'proword',
}

/** Wert, der erst nach `ms` ohne Änderung übernommen wird – für Ansagen, die nicht jeden Tastendruck mitsprechen sollen. */
function useSettled(value: string, ms: number): string {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return settled
}

export function GlossaryPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const urlQ = params.get('q') ?? ''
  const tab = (TABS.some(([id]) => id === params.get('tab')) ? params.get('tab') : 'all') as Tab
  const cat = BREVITY_CATEGORIES.includes(params.get('cat') as BrevityCategory)
    ? (params.get('cat') as BrevityCategory)
    : null

  // Suchfeld mit eigenem Zustand (sofort sichtbar); die Adresse zieht mit, damit Zurück und Neuladen die Suche behalten.
  // Kommt ein Suchbegriff von außen (Link aus einer Lektion, Kopfzeile, „siehe“), wird er übernommen.
  const [q, setQ] = useState(urlQ)
  const [seenUrlQ, setSeenUrlQ] = useState(urlQ)
  if (urlQ !== seenUrlQ) {
    setSeenUrlQ(urlQ)
    setQ(urlQ)
  }
  const deferredQ = useDeferredValue(q)

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    setParams(next, { replace: true })
  }
  const search = (value: string) => {
    setQ(value)
    set({ q: value || null })
  }
  // Gleichbleibend, solange die Seite steht – sonst rendern alle Karten bei jedem Tastendruck neu
  const onSee = useCallback(
    (word: string) => {
      const w = word.toLowerCase()
      setQ(w)
      navigate(`/glossary?q=${encodeURIComponent(w)}`, { replace: true })
    },
    [navigate],
  )

  const hits = useMemo(() => {
    const pool = glossary.filter((e) => !TAB_KIND[tab] || e.kind === TAB_KIND[tab])
    return searchGlossary(pool, deferredQ).filter((e) => !cat || e.category === cat)
  }, [tab, cat, deferredQ])
  const count = (k: GlossaryKind) => glossary.filter((e) => e.kind === k).length
  // „9 Einträge für „bogey““ – Trefferzahl unter der Suche
  const countText = t('learn.glossary.hitCount', hits.length, deferredQ)
  // Ansage der Trefferzahl erst, wenn das Tippen kurz ruht
  const announced = useSettled(tab === 'alphabet' ? '' : countText, 800)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-white">{t('learn.glossary.title')}</h1>
        <p className="text-sm text-muted">
          {rich(t('learn.glossary.intro', count('basic'), count('brevity'), count('proword')), {
            link: (text) => (
              <Link to="/wissen" className="text-phosphor hover:underline">
                {text}
              </Link>
            ),
          })}
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-line bg-black/30 px-3 focus-within:border-phosphor">
        <span className="text-muted">⌕</span>
        <input
          autoFocus
          value={q}
          onChange={(e) => search(e.target.value)}
          placeholder={t('learn.glossary.searchPlaceholder')}
          spellCheck={false}
          autoComplete="off"
          aria-label={t('learn.glossary.searchLabel')}
          className="min-w-0 flex-1 bg-transparent py-2 font-mono text-text outline-none"
        />
        {q && (
          <button
            onClick={() => search('')}
            className="text-sm text-muted hover:text-text"
            aria-label={t('learn.glossary.clearSearch')}
          >
            ✕
          </button>
        )}
      </div>

      {/* Filter, keine Reiter: Sie schränken dieselbe Liste ein */}
      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label={t('learn.glossary.filterLabel')}
      >
        {TABS.map(([id, labelKey]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => set({ tab: id === 'all' ? null : id, cat: null })}
            className={`rounded-md border px-2.5 py-1 text-sm ${tab === id ? 'border-phosphor bg-phosphor/10 text-phosphor' : 'border-line text-muted hover:text-text'}`}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>

      {tab === 'brevity' && (
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label={t('learn.glossary.brevityGroupLabel')}
        >
          {BREVITY_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => set({ cat: cat === c ? null : c })}
              aria-pressed={cat === c}
              className={`rounded-full border px-2.5 py-0.5 text-xs ${cat === c ? 'border-amber-hud text-amber-hud' : 'border-line text-muted hover:text-text'}`}
            >
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {announced}
      </p>
      {tab === 'alphabet' ? (
        <Alphabet q={deferredQ} />
      ) : (
        <>
          <p className="text-xs text-muted">{countText}</p>
          {hits.length === 0 ? (
            <p className="rounded-xl border border-line bg-panel p-4 text-muted">
              {t('learn.glossary.nothingFound')}
            </p>
          ) : (
            <EntryList hits={hits} onSee={onSee} />
          )}
        </>
      )}

      <p className="border-t border-line pt-3 text-xs text-muted">
        {t('learn.glossary.sourcesNote')}
        <br />
        {rich(t('learn.glossary.licenseNote'), {
          article: (text) => (
            <a
              href="https://en.wikipedia.org/wiki/Multiservice_tactical_brevity_code"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-text"
            >
              {text}
            </a>
          ),
          license: (text) => (
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/deed.de"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-text"
            >
              {text}
            </a>
          ),
        })}
      </p>
    </div>
  )
}

const EntryList = memo(function EntryList({
  hits,
  onSee,
}: {
  hits: GlossaryEntry[]
  onSee: (word: string) => void
}) {
  return (
    <ul className="space-y-2">
      {hits.map((e) => (
        <EntryCard key={e.key} e={e} onSee={onSee} />
      ))}
    </ul>
  )
})

const EntryCard = memo(function EntryCard({
  e,
  onSee,
}: {
  e: GlossaryEntry
  onSee: (word: string) => void
}) {
  const topic = topicOf(e)
  // Brevity und Standardwörter sind englisch, Grundbegriffe teils deutsch (z. B. „Rufzeichen“)
  const lang = e.kind === 'basic' ? undefined : 'en'
  return (
    <li id={e.key} className="rounded-xl border border-line bg-panel p-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 lang={lang} className="font-mono text-lg font-semibold text-amber-hud">
          {e.word}
        </h2>
        {e.aliases.length > 0 && (
          <span className="font-mono text-xs text-muted">
            {rich(t('learn.glossary.aliases', e.aliases.join(', ')), {
              term: (text) => <span lang={lang}>{text}</span>,
            })}
          </span>
        )}
        <span className="rounded border border-line px-1.5 py-0.5 text-xs text-muted">
          {e.kind === 'brevity'
            ? e.category
              ? CATEGORY_LABELS[e.category]
              : t('learn.glossary.kindBrevity')
            : e.kind === 'proword'
              ? t('learn.glossary.kindProword')
              : t('learn.glossary.kindBasic')}
        </span>
        {e.layer === 'community' && (
          <span className="rounded border border-sky-400/40 px-1.5 py-0.5 text-xs text-sky-200">
            {t('learn.glossary.practiceChip')}
          </span>
        )}
        {e.check && (
          <span
            className="rounded border border-amber-hud/50 px-1.5 py-0.5 text-xs text-amber-hud"
            title={t('learn.glossary.uncertainTitle')}
          >
            {t('learn.glossary.uncertain')}
          </span>
        )}
      </div>
      <p className="mt-1">{e.meaning}</p>
      {e.note && <p className="mt-1 text-sm text-muted">{e.note}</p>}
      {e.example && (
        <p className="mt-1.5 font-mono text-sm text-phosphor">
          {rich(t('learn.glossary.example', e.example), {
            example: (text) => <span lang="en">{text}</span>,
          })}
        </p>
      )}
      {topic && (
        <p className="mt-2 text-sm">
          <Link to={topic.to} className="text-amber-hud hover:underline">
            {t('learn.glossary.readMore', topic.title)}
          </Link>
        </p>
      )}
      {e.see.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-muted">{t('learn.glossary.see')}</span>
          {e.see.map((s) => {
            const target = lookupTerm(glossary, s)
            return (
              <button
                key={s}
                type="button"
                lang={target?.kind === 'basic' ? undefined : 'en'}
                onClick={() => onSee(target?.word ?? s)}
                className="rounded border border-line px-1.5 py-0.5 font-mono hover:border-amber-hud hover:text-amber-hud"
              >
                {target?.word ?? s}
              </button>
            )
          })}
        </div>
      )}
    </li>
  )
})

function Alphabet({ q }: { q: string }) {
  const n = norm(q)
  const letters = content.phonetic.letters.filter(
    (l) => !n || norm(`${l.letter} ${l.word} ${l.say}`).includes(n),
  )
  const digits = content.phonetic.digits.filter(
    (d) => !n || norm(`${d.digit} ${d.word} ${d.icao} ${d.say}`).includes(n),
  )
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-line bg-panel p-4">
        <h2 className="mb-2 font-semibold">{t('learn.glossary.letters')}</h2>
        <table className="w-full text-sm">
          <tbody>
            {letters.map((l) => (
              <tr key={l.letter} className="border-t border-line/50">
                <td className="py-1 pr-3 font-mono text-amber-hud">{l.letter}</td>
                <td className="py-1 pr-3 font-mono">{l.word}</td>
                <td className="py-1 text-muted">{l.say}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rounded-xl border border-line bg-panel p-4">
        <h2 className="mb-2 font-semibold">{t('learn.glossary.digits')}</h2>
        <table className="w-full text-sm">
          <tbody>
            {digits.map((d) => (
              <tr key={d.digit} className="border-t border-line/50">
                <td className="py-1 pr-3 font-mono text-amber-hud">{d.digit}</td>
                <td className="py-1 pr-3 font-mono">{d.word}</td>
                <td className="py-1 pr-3 font-mono text-muted">{d.icao}</td>
                <td className="py-1 text-muted">{d.say}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
