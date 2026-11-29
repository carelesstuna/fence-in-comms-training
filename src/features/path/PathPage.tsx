import { Link } from 'react-router'
import type { Module, ModuleGroup, RequiredFor } from '../../core/content/schema'
import {
  checkridesRequiring,
  checkrideStatus,
  doneVia,
  isModuleSkipped,
  lessonDuty,
  lessonState,
  modulePrerequisites,
  moduleState,
  nextLesson,
  openedBy,
  profileLessons,
  rankFor,
  type ModuleState,
} from '../../core/progress/progress'
import { hasExam } from '../../core/progress/exam'
import { currentStreak, dailyPlan, doneToday, formatDue } from '../../core/progress/review'
import { openMistakes } from '../../core/progress/mistakes'
import { MISTAKES_PATH, practiceMistakesUrl } from '../mistakes/links'
import { useApp } from '../../state/store'
import { content } from '../../ui/run'
import { aircraftLabel } from '../../core/content/aircraft'
import { RankBar } from '../../components/Layout'
import { BUILDING_DONE, BUILDING_TITLE, OPENED_BY_UPDATE, OPENED_BY_UPDATE_TITLE } from '../../ui/labels'
import { SkipToModule } from './SkipToModule'

const STATE_BADGE: Record<string, [string, string]> = {
  planned: ['in Vorbereitung', 'text-muted border-line'],
  locked: ['gesperrt', 'text-muted border-line'],
  available: ['offen', 'text-phosphor border-phosphor/50'],
  done: ['erledigt', 'text-amber-hud border-amber-hud/50'],
}

const TAG = 'rounded border px-1.5 py-0.5 text-[11px]'

const list = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} und ${items[items.length - 1]}` : items.join(''))

/** Für wen eine Lektion mit `requiredFor` Pflicht ist – für die Hinweise an optionalen Lektionen. */
const REQUIRED_FOR_LABEL: Record<RequiredFor, string> = { jets: 'Jets' }

/** Die vier Abschnitte des Ausbildungswegs. */
const SECTIONS: { group: ModuleGroup; title: string; intro: string }[] = [
  {
    group: 'core',
    title: 'Grundausbildung',
    intro:
      'Der Weg einer Flugschule – von der Platzrunde ohne Tower über den Überlandflug bis zum Verband. Modul für Modul, die Lektionen darin in freier Wahl. Was du schon kannst, überspringst du per Einstufungstest (jederzeit und beliebig oft) oder bewusst mit „Direkt zu Modul …“.',
  },
  {
    group: 'extra',
    title: 'Zusatzqualifikationen',
    intro:
      'Was bestimmte Muster zusätzlich brauchen – je nach Flugzeug empfohlen. Sie bringen XP und Abzeichen, sind aber keine Voraussetzung für Checkrides. Jedes Modul sagt, wonach es empfohlen ist; öffnen lässt es sich jederzeit.',
  },
  {
    group: 'ops',
    title: 'Einsatzausbildung',
    intro: 'Funk im Einsatz – mit AWACS, im Luftkampf und mit dem JTAC. Jedes Modul sagt, wonach es empfohlen ist; öffnen lässt es sich jederzeit.',
  },
  { group: 'final', title: 'Gesamtmissionen', intro: 'Komplette Missionen, in denen alles Gelernte zusammenkommt.' },
]

/** Hinweis, wenn ein Modul außerhalb der Grundausbildung gesperrt ist: wonach es empfohlen ist. */
function lockedText(m: Module): string {
  const req = modulePrerequisites(content, m.id)
  const many = req.length > 1
  return `Empfohlen nach Modul ${list(req.map((x) => x.code))} – öffnet sich, wenn ${many ? 'sie' : 'es'} erledigt ${many ? 'sind' : 'ist'} (per Lektionen, Einstufung oder Modulprüfung), oder gleich mit „Direkt zu Modul ${m.code}“.`
}

/**
 * Wann ein übersprungenes Modul als erledigt zählt – nur mit den Wegen, die es hat (G3 z. B. hat keine Einstufung, aber
 * eine Prüfung). Lektionen nur für bestimmte Flugzeuge (`requiredFor`) zählen dafür nie mit.
 */
function skippedText(m: Module): string {
  const special = [...new Set(m.lessons.flatMap((id) => content.lessons.get(id)?.requiredFor ?? []))]
  const lessons = `alle Pflichtlektionen gespielt sind${special.length ? ` (die Lektionen nur für ${list(special.map((r) => REQUIRED_FOR_LABEL[r]))} zählen nicht mit)` : ''}`
  const tests = [m.placement && 'die Einstufung', hasExam(content, m.id) && 'die Modulprüfung'].filter((x): x is string => !!x)
  const or = tests.length ? ` oder ${tests.join(' oder ')} bestanden ist` : ''
  return `Ein späteres Modul ist schon erreicht. Dieses zählt erst als erledigt, wenn ${lessons}${or}.`
}

/** Hinweis, wenn ein Modul zu den Flugzeugen im Profil passt – damit man es findet (P3-01). */
function aircraftTag(m: Module, profileAircraft: readonly string[]): string | null {
  if (m.group === 'core' || !profileAircraft.some((a) => m.aircraft.includes(a))) return null
  return 'empfohlen für dein Flugzeug'
}

/** Knopf zum Einstufungstest – Beschriftung je nach bisherigen Versuchen. */
function PlacementButton({ m, state }: { m: Module; state: ModuleState }) {
  const record = useApp((s) => s.progress.placements?.[m.id])
  if (!m.placement) return null
  if (state === 'done') {
    // Wer per Lektionen fertig ist, braucht keine Einstufung mehr – nachgeholt werden kann sie unter Fortschritt
    if (!record) return null
    return (
      <Link to={`/placement/${m.id}`} className="self-center px-1 text-sm text-muted underline-offset-2 hover:text-text hover:underline">
        Einstufung wiederholen
      </Link>
    )
  }
  const last = record && !record.passed ? ` (zuletzt ${Math.round(record.score * 100)} %)` : ''
  return (
    <Link
      to={`/placement/${m.id}`}
      className={`rounded-lg border px-3 py-1.5 text-sm ${state === 'locked' ? 'border-phosphor/50 text-phosphor hover:bg-phosphor/10' : 'border-line text-muted hover:text-text'}`}
    >
      {record ? `Einstufung nochmal${last}` : 'Kenne ich schon – Einstufungstest'}
    </Link>
  )
}

/** Knopf zur Modulprüfung: neue Fragen zu allen Lektionen, die Prüfung setzt das Modul auf „erledigt“. */
function ExamButton({ m, state, lessonsDone }: { m: Module; state: ModuleState; lessonsDone: boolean }) {
  const record = useApp((s) => s.progress.exams?.[m.id])
  if (!hasExam(content, m.id) || (state !== 'available' && state !== 'done')) return null
  if (record?.passed) {
    return (
      <Link to={`/exam/${m.id}`} className="self-center px-1 text-sm text-muted underline-offset-2 hover:text-text hover:underline">
        Modulprüfung wiederholen
      </Link>
    )
  }
  const last = record ? ` (zuletzt ${Math.round(record.score * 100)} %)` : ''
  return (
    <Link
      to={`/exam/${m.id}`}
      title="Neue Fragen zu allen Lektionen des Moduls. Wer besteht, hat das Modul abgeschlossen."
      className={`rounded-lg border px-3 py-1.5 text-sm ${lessonsDone ? 'border-phosphor/50 text-phosphor hover:bg-phosphor/10' : 'border-line text-muted hover:text-text'}`}
    >
      {record ? `Modulprüfung nochmal${last}` : 'Modulprüfung ablegen'}
    </Link>
  )
}

function ModuleCard({ m }: { m: Module }) {
  const progress = useApp((s) => s.progress)
  const profileAircraft = useApp((s) => s.profile.aircraft)
  const fitsAircraft = aircraftTag(m, profileAircraft)
  const state = moduleState(content, progress, m.id)
  // Im Aufbau und über die Lektionen erledigt: nur bis neue Lektionen dazukommen
  const [badge, badgeCls] =
    state === 'done' && m.building && doneVia(content, m, progress) === 'lessons' ? [BUILDING_DONE, STATE_BADGE.done[1]] : STATE_BADGE[state]
  // Fortschritt zählt die Lektionen, die für dieses Profil Pflicht sind (mit Jet z. B. auch den Crew Chief)
  const counted = profileLessons(content, m, profileAircraft)
  const doneCount = counted.filter((id) => progress.lessons[id]).length
  const placed = progress.placements?.[m.id]?.passed
  const examined = progress.exams?.[m.id]?.passed
  const skipped = isModuleSkipped(content, progress, m.id)
  // Nur dank einer Freischaltung offen: selbst mit „Direkt zu …“ oder von der Umstellung auf den neuen Lehrplan
  const opened = skipped ? null : openedBy(content, progress, m.id)
  const next = nextLesson(content, progress, m.id, profileAircraft)
  const active = state === 'available' || state === 'done'
  const core = content.curriculum.modules.filter((x) => x.group === 'core' && x.status === 'available')
  const before = m.group === 'core' ? core[core.findIndex((x) => x.id === m.id) - 1] : undefined
  // Für welchen noch offenen Checkride dieses Modul erledigt sein muss – passend zur Checkride-Karte – bzw. welche
  // seiner Lektionen der Checkride verlangt (die zählen auch nach Einstufung oder Prüfung erst, wenn sie gespielt sind)
  const rides = state === 'planned' ? [] : checkridesRequiring(content, m.id).filter((r) => !progress.checkrides?.[r.id]?.passed)
  const checkrides = state === 'done' ? [] : rides.filter((r) => r.checkride?.requires.includes(m.id))
  const rideLessons = rides.flatMap((r) =>
    (r.checkride?.requires ?? []).filter((id) => m.lessons.includes(id) && !progress.lessons[id]).map((id) => ({ rank: r, lessonId: id })),
  )
  return (
    <section className={`rounded-xl border bg-panel ${active ? 'border-line' : 'border-line/60'}`}>
      <div className="flex items-start gap-4 p-4">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border font-mono text-lg font-semibold ${state === 'done' ? 'border-amber-hud/60 text-amber-hud' : active ? 'border-phosphor/60 text-phosphor' : 'border-line text-muted'}`}
        >
          {m.code}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={`text-lg font-semibold ${active ? 'text-white' : 'text-white/70'}`}>{m.title}</h3>
            <span className={`${TAG} ${badgeCls}`}>{badge}</span>
            {m.building && state !== 'planned' && (
              <span className={`${TAG} border-line text-muted`} title={BUILDING_TITLE}>
                im Aufbau
              </span>
            )}
            {placed &&<span className={`${TAG} border-amber-hud/40 text-amber-hud`}>eingestuft</span>}
            {examined && <span className={`${TAG} border-amber-hud/40 text-amber-hud`}>geprüft</span>}
            {skipped && (
              <span className={`${TAG} border-line text-muted`} title={skippedText(m)}>
                übersprungen
              </span>
            )}
            {opened === 'skip' && <span className={`${TAG} border-line text-muted`}>direkt freigeschaltet</span>}
            {opened === 'update' && (
              <span className={`${TAG} border-line text-muted`} title={OPENED_BY_UPDATE_TITLE}>
                {OPENED_BY_UPDATE}
              </span>
            )}
            {fitsAircraft && <span className={`${TAG} border-violet-400/40 text-violet-200`}>{fitsAircraft}</span>}
          </div>
          <p className="text-sm text-muted">{m.subtitle}</p>
          {state === 'locked' && m.group !== 'core' && <p className="mt-1 text-sm text-muted">{lockedText(m)}</p>}
          {state === 'locked' && before && (
            <p className="mt-1 text-sm text-muted">
              Öffnet sich, wenn Modul {before.code} erledigt ist{m.placement ? ' – oder sofort mit bestandenem Einstufungstest' : ''}.
            </p>
          )}
          {checkrides.length > 0 && (
            <p className="mt-1 text-sm text-amber-hud/90">
              Voraussetzung für den Checkride zum {checkrides.map((r) => r.name).join(' und ')}: alle Lektionen spielen oder Einstufung bzw. Modulprüfung bestehen.
            </p>
          )}
          {rideLessons.length > 0 && (
            <p className="mt-1 text-sm text-amber-hud/90">
              Voraussetzung für den Checkride zum {list([...new Set(rideLessons.map((x) => x.rank.name))])}: die Lektion
              {rideLessons.length > 1 ? 'en' : ''} {list(rideLessons.map((x) => `„${content.lessons.get(x.lessonId)?.title ?? x.lessonId}“`))}.
            </p>
          )}
          {m.lessons.length > 0 && active && (
            <>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/5">
                <div className="h-full bg-phosphor" style={{ width: `${counted.length ? (doneCount / counted.length) * 100 : 0}%` }} />
              </div>
              <ol className="mt-3 space-y-1">
                {m.lessons.map((id, i) => {
                  const l = content.lessons.get(id)
                  const ls = lessonState(content, progress, id)
                  const recommended = state !== 'done' && id === next
                  const icon = ls === 'done' ? '✓' : recommended ? '▸' : '○'
                  const duty = lessonDuty(content, id, profileAircraft)
                  const dutyFor = l?.requiredFor ? REQUIRED_FOR_LABEL[l.requiredFor] : ''
                  const dutyTag =
                    duty === 'aircraft' ? (
                      <span
                        className={`${TAG} border-violet-400/40 font-normal text-violet-200`}
                        title={`Pflicht für ${dutyFor} – zählt für deinen Fortschritt, aber nicht dafür, ob das Modul erledigt ist.`}
                      >
                        Pflicht für dein Flugzeug
                      </span>
                    ) : duty === 'optional' ? (
                      <span className={`${TAG} border-line font-normal text-muted`} title={`Pflicht für ${dutyFor} – mit den Flugzeugen in deinem Profil freiwillig.`}>
                        optional
                      </span>
                    ) : null
                  return (
                    <li key={id}>
                      {ls === 'locked' ? (
                        <span className="flex items-center gap-2 py-1 text-sm text-muted">
                          <span className="w-4 text-center font-mono">·</span>
                          {i + 1}. {l?.title}
                          {dutyTag}
                        </span>
                      ) : (
                        <Link
                          to={`/lesson/${id}`}
                          className={`group flex items-center gap-2 rounded-md py-1 text-sm hover:text-phosphor ${recommended ? 'font-semibold text-phosphor' : ''}`}
                        >
                          <span className={`w-4 text-center font-mono ${ls === 'done' ? 'text-amber-hud' : recommended ? 'text-phosphor' : 'text-muted'}`}>{icon}</span>
                          <span>
                            {i + 1}. {l?.title}
                          </span>
                          {recommended && <span className={`${TAG} border-phosphor/50 font-normal text-phosphor`}>empfohlen</span>}
                          {dutyTag}
                          <span className="hidden text-xs font-normal text-muted group-hover:inline">· {l?.minutes} min</span>
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ol>
              {state === 'available' && doneCount < counted.length && m.lessons.length > 1 && (
                <p className="mt-1 text-xs text-muted">Jede Lektion ist frei wählbar – die empfohlene folgt der Reihenfolge.</p>
              )}
            </>
          )}
          {state !== 'planned' && (
            <div className="mt-3 flex flex-wrap gap-2">
              {active && next && (
                <Link
                  to={`/lesson/${next}`}
                  className={state === 'done' ? 'rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim' : 'rounded-lg bg-phosphor px-3 py-1.5 text-sm font-semibold text-ink'}
                >
                  {state === 'done' ? 'Auffrischen' : doneCount === 0 ? 'Starten' : 'Weiter'}: {content.lessons.get(next)?.title}
                </Link>
              )}
              <PlacementButton m={m} state={state} />
              <ExamButton m={m} state={state} lessonsDone={counted.length > 0 && doneCount === counted.length} />
              <SkipToModule moduleId={m.id} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/** Funk-Drill des Tages – sobald es Übungen aus erledigten Lektionen gibt. */
function DailyCard() {
  const progress = useApp((s) => s.progress)
  const profile = useApp((s) => s.profile)
  const now = new Date()
  const plan = dailyPlan(content, progress, profile, now)
  if (plan.learned.length === 0) return null
  const streak = currentStreak(progress.daily, now)
  const done = doneToday(progress.daily, now)
  const open = plan.queue.length
  return (
    <section className={`rounded-xl border p-4 ${open && !done ? 'border-phosphor/50 bg-phosphor/5' : 'border-line bg-panel'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] tracking-[0.2em] text-phosphor uppercase">Täglich</span>
        <h3 className="font-semibold text-white">Funk-Drill des Tages</h3>
        {streak > 0 && <span className="text-sm text-amber-hud">🔥 {streak} {streak === 1 ? 'Tag' : 'Tage'} in Folge</span>}
        {done && <span className="rounded border border-amber-hud/50 px-1.5 py-0.5 text-[11px] text-amber-hud">heute erledigt</span>}
      </div>
      <p className="mt-1 text-sm text-muted">
        {open > 0
          ? `${[plan.due && `${plan.due} fällig`, plan.fresh && `${plan.fresh} neu`].filter(Boolean).join(', ')} – etwa ${Math.max(2, Math.round(open / 2))} Minuten. Was sitzt, kommt seltener; Fehler kommen bald wieder.`
          : `Heute ist nichts fällig.${plan.nextDue ? ` Nächste Übung: ${formatDue(plan.nextDue, now)}.` : ''}`}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {open > 0 && (
          <Link to="/daily" className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${done ? 'border border-line text-text' : 'bg-phosphor text-ink'}`}>
            {done ? `Weiter üben (${open})` : 'Drill starten'}
          </Link>
        )}
        <Link to="/daily?frei" className="rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim">
          Freies Training
        </Link>
      </div>
    </section>
  )
}

/** Zum Nacharbeiten: falsch beantwortete Übungen, bis sie einmal richtig sind – nur, wenn etwas offen ist. */
function MistakesCard() {
  const progress = useApp((s) => s.progress)
  const profile = useApp((s) => s.profile)
  const open = openMistakes(content, progress, profile).length
  if (open === 0) return null
  return (
    <section className="rounded-xl border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] tracking-[0.2em] text-amber-hud uppercase">Fehler</span>
        <h3 className="font-semibold text-white">Zum Nacharbeiten · {open}</h3>
      </div>
      <p className="mt-1 text-sm text-muted">
        {open === 1 ? 'Eine Übung, die' : `${open} Übungen, die`} noch nicht saß{open === 1 ? '' : 'en'} – mit der Erklärung aus der Lektion und neu
        gewürfelt zum Üben. Einmal richtig, und sie {open === 1 ? 'ist' : 'sind'} von der Liste.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link to={MISTAKES_PATH} className="rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim">
          Liste ansehen
        </Link>
        <Link to={practiceMistakesUrl()} className="rounded-lg border border-line px-3 py-1.5 text-sm text-text hover:border-phosphor-dim">
          Alle üben
        </Link>
      </div>
    </section>
  )
}

/** Der Checkride zum nächsten Rang – sobald es einen gibt. */
function CheckrideCard() {
  const progress = useApp((s) => s.progress)
  const { next } = rankFor(content, progress)
  if (!next?.checkride) return null
  const status = checkrideStatus(content, progress, next.id)
  if (!status || status.state === 'passed') return null
  const ready = status.state === 'available'
  const last = progress.checkrides?.[next.id]
  return (
    <section className={`rounded-xl border p-4 ${ready ? 'border-amber-hud/60 bg-amber-hud/5' : 'border-line bg-panel opacity-80'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] tracking-[0.2em] text-amber-hud uppercase">Checkride</span>
        <h3 className="font-semibold text-white">Prüfungsflug zum {next.name}</h3>
      </div>
      {/* Den ganzen Einsatz erst beschreiben, wenn er offen ist – vorher schreckt die Liste eher ab */}
      {ready && (
        <p className="mt-1 text-sm text-muted">
          {content.scenarios.get(next.checkride.scenario)?.summary} Ohne Hinweise, bewertet erst im Debriefing. Bestanden ab{' '}
          {Math.round(next.checkride.passScore * 100)} %{next.checkride.noCritical ? ' und ohne kritischen Fehler' : ''}.
        </p>
      )}
      {ready ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Link to={`/checkride/${next.id}`} className="rounded-lg bg-amber-hud px-3 py-1.5 text-sm font-semibold text-ink">
            {last ? 'Checkride wiederholen' : 'Checkride fliegen'}
          </Link>
          {last && (
            <span className="text-xs text-muted">
              {last.attempts} Versuch{last.attempts === 1 ? '' : 'e'}, bestes Ergebnis {Math.round(last.bestScore * 100)} %
            </span>
          )}
        </div>
      ) : (
        <p className="mt-2 text-sm">
          <span className="text-muted">Zulassung fehlt noch: </span>
          {status.missing.join(' · ')}
        </p>
      )}
    </section>
  )
}

/** Kleine Kachel für ein Modul in Vorbereitung (außerhalb der Grundausbildung). */
function PlannedCard({ m }: { m: Module }) {
  const profileAircraft = useApp((s) => s.profile.aircraft)
  const fitsAircraft = aircraftTag(m, profileAircraft)
  return (
    <div className="rounded-xl border border-line/70 bg-panel p-4 opacity-80">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line font-mono font-semibold text-muted">{m.code}</span>
        <h3 className="font-semibold text-white">{m.title}</h3>
        {fitsAircraft && <span className={`${TAG} border-violet-400/40 text-violet-200`}>{fitsAircraft}</span>}
      </div>
      <p className="mt-2 text-sm text-muted">{m.subtitle}</p>
      {m.aircraft.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {m.aircraft.map((a) => (
            <span key={a} className="rounded bg-white/5 px-1.5 py-0.5 text-[11px] text-muted">
              {aircraftLabel(a, content.aircraftTypes)}
            </span>
          ))}
        </div>
      )}
      {/* plannedFor ist Projektplanung („Etappe 5“) und bleibt intern (E5-11, U1-15, U2-18) */}
      <p className="mt-2 text-xs text-muted">In Vorbereitung</p>
    </div>
  )
}

export function PathPage() {
  const modules = content.curriculum.modules
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <RankBar />
        <DailyCard />
        <MistakesCard />
        <CheckrideCard />
      </div>
      {SECTIONS.map(({ group, title, intro }) => {
        const inGroup = modules.filter((m) => m.group === group)
        if (inGroup.length === 0) return null
        // Spielbare Module bekommen die volle Modulkarte, geplante außerhalb der Grundausbildung kleine Kacheln
        const cards = group === 'core' ? inGroup : inGroup.filter((m) => m.status === 'available')
        const tiles = group === 'core' ? [] : inGroup.filter((m) => m.status !== 'available')
        return (
          <div key={group}>
            <h2 className="mb-1 text-lg font-semibold">{title}</h2>
            <p className="mb-3 text-sm text-muted">{intro}</p>
            {cards.length > 0 && (
              <div className="mb-3 space-y-3">
                {cards.map((m) => (
                  <ModuleCard key={m.id} m={m} />
                ))}
              </div>
            )}
            {tiles.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {tiles.map((m) => (
                  <PlannedCard key={m.id} m={m} />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
