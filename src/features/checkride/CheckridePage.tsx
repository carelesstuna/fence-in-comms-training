/**
 * Checkride (#/checkride/<rangId>): die Rangprüfung – ein Szenario ohne Hilfen.
 * Bestanden heißt: Ergebnis über der Grenze und (falls verlangt) kein kritischer Fehler.
 */
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { newSeed } from '../../core/random/rng'
import { resolveScenario } from '../../core/drills/resolve'
import { applyCheckrideResult, checkrideStatus, rankFor } from '../../core/progress/progress'
import type { CheckrideResult } from '../../core/scoring/checkride'
import { t } from '../../core/i18n'
import { useApp } from '../../state/store'
import { content, makeRun, RunContext } from '../../ui/run'
import { ScenarioPlayer } from '../../components/ScenarioPlayer'

export function CheckridePage() {
  const { rankId = '' } = useParams()
  return <CheckrideRun key={rankId} rankId={rankId} />
}

function CheckrideRun({ rankId }: { rankId: string }) {
  // Als Memo-Wert gilt der Rang für den React Compiler als unveränderlich; sonst könnten die Textaufrufe weiter unten
  // ihn (und damit das Szenario) verändern, und das Memo für `resolved` ließe sich nicht halten
  const rank = useMemo(() => content.curriculum.ranks.find((r) => r.id === rankId), [rankId])
  const setProgress = useApp((s) => s.setProgress)
  const [seed, setSeed] = useState(newSeed)
  const [promoted, setPromoted] = useState<string | null>(null)
  // Status beim Öffnen festhalten – sonst springt die Seite nach dem Bestehen auf „bestanden“ um
  const [status] = useState(() => checkrideStatus(content, useApp.getState().progress, rankId))
  const sc = rank?.checkride ? content.scenarios.get(rank.checkride.scenario) : undefined
  // Profil nur beim Würfeln lesen – nicht abonnieren, sonst würfelt jede Profiländerung neu
  const run = useMemo(() => makeRun(useApp.getState().profile, seed), [seed])
  const resolved = useMemo(
    () => (sc ? resolveScenario(sc, run.envFor('checkride')) : null),
    [sc, run],
  )

  if (!rank?.checkride || !status || !resolved) {
    return (
      <div>
        <h1 className="text-xl font-semibold text-white">
          {t('learn.checkride.notFound', rankId)}
        </h1>
        <Link to="/" className="mt-3 inline-block text-phosphor hover:underline">
          {t('learn.nav.backToTraining')}
        </Link>
      </div>
    )
  }

  if (status.state === 'locked') {
    return (
      <div className="space-y-4">
        <div>
          <div className="font-mono text-xs tracking-[0.2em] text-muted uppercase">
            {t('learn.checkride.eyebrow', rank.name)}
          </div>
          <h1 className="text-xl font-semibold text-white">{t('learn.checkride.notAdmitted')}</h1>
        </div>
        <div className="rounded-xl border border-line bg-panel p-4">
          <p>{t('learn.checkride.missingIntro', rank.name)}</p>
          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-muted">
            {status.missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
        <Link to="/" className="inline-block text-phosphor hover:underline">
          {t('learn.nav.backToTraining')}
        </Link>
      </div>
    )
  }

  const onCheckride = (v: CheckrideResult) => {
    // Stand erst beim Ergebnis lesen – nicht abonnieren, die Seite braucht ihn sonst nicht
    const progress = useApp.getState().progress
    const before = rankFor(content, progress).current.id
    const next = applyCheckrideResult(progress, rank.id, v.score, v.passed)
    setProgress(next)
    const after = rankFor(content, next).current
    if (after.id !== before) setPromoted(after.name)
  }

  return (
    <RunContext.Provider value={run}>
      <div className="mb-4">
        <div className="font-mono text-xs tracking-[0.2em] text-amber-hud uppercase">
          {t('learn.checkride.eyebrow', rank.name)}
        </div>
        <h1 className="text-xl font-semibold text-white">{resolved.title}</h1>
        <p className="text-sm text-muted">{rank.description}</p>
        {status.state === 'passed' && (
          <p className="mt-1 text-sm text-emerald-300">{t('learn.checkride.alreadyPassed')}</p>
        )}
      </div>
      {promoted && (
        <div className="mb-4 rounded-xl border border-amber-hud/60 bg-amber-hud/10 px-5 py-4">
          <div className="font-mono text-xs tracking-[0.2em] text-amber-hud uppercase">
            {t('learn.checkride.promotion')}
          </div>
          <div className="text-2xl font-semibold text-amber-hud">
            {t('learn.checkride.newRank', promoted)}
          </div>
          <Link to="/" className="mt-2 inline-block text-sm text-phosphor hover:underline">
            {t('learn.nav.backToTraining')}
          </Link>
        </div>
      )}
      <ScenarioPlayer
        key={seed}
        scenario={resolved}
        seed={seed}
        checkride={{ label: rank.name, rule: rank.checkride }}
        refParts={[t('learn.checkride.ref', rank.id)]}
        onCheckride={onCheckride}
        onRestart={() => {
          setPromoted(null)
          setSeed(newSeed())
        }}
      />
    </RunContext.Provider>
  )
}
