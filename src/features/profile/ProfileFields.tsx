import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { SIMS, type Sim } from '../../core/content/schema'
import { aircraftByEra, FLYING_SIMS } from '../../core/content/aircraft'
import { t } from '../../core/i18n'
import { createRng, newSeed } from '../../core/random/rng'
import { useApp } from '../../state/store'
import { ERA_LABELS, SIM_LABELS, SIM_SHORT } from '../../ui/labels'
import { rich } from '../../ui/rich'
import { content } from '../../ui/run'

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

/**
 * Zusatz zu einem Flugzeug-Chip: Funkgeräte und Hinweis (bei Sammelgruppen nur der Hinweis) – als Hover-Text und
 * zusätzlich unsichtbar im Chip, damit er auch vorgelesen wird. undefined, wenn es nichts gibt.
 */
function aircraftChipDetail(a: {
  group?: boolean
  radios: readonly string[]
  note?: string
}): string | undefined {
  return (a.group ? a.note : [...a.radios, a.note].filter(Boolean).join(' · ')) || undefined
}

function Chip({
  on,
  onClick,
  title,
  children,
}: {
  on: boolean
  onClick: () => void
  title?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      title={title}
      className={`rounded-lg border px-3 py-2 text-sm transition ${on ? 'border-phosphor bg-phosphor/10 text-phosphor' : 'border-line bg-panel-2 text-muted hover:text-text'}`}
    >
      {on ? '✓ ' : ''}
      {children}
    </button>
  )
}

/** Flugzeugauswahl, gruppiert nach Epoche und gefiltert nach den gewählten Sims. */
function AircraftFields() {
  const profile = useApp(
    useShallow((s) => ({ sims: s.profile.sims, aircraft: s.profile.aircraft })),
  )
  const setProfile = useApp((s) => s.setProfile)
  const [showAll, setShowAll] = useState(false)
  const types = content.aircraftTypes
  const groups = aircraftByEra(types, { sims: profile.sims, selected: profile.aircraft, showAll })
  const shown = groups.reduce((n, g) => n + g.items.length, 0)
  const filtered = profile.sims.some((s) => FLYING_SIMS.includes(s))
  return (
    <div>
      <h3 className="mb-2 font-semibold">{t('settings.aircraft.heading')}</h3>
      <div className="space-y-3">
        {groups.map((g) => (
          <div key={g.era}>
            <h4 className="mb-1.5 text-xs font-semibold tracking-wider text-muted uppercase">
              {ERA_LABELS[g.era]}
            </h4>
            <div className="flex flex-wrap gap-2">
              {g.items.map((a) => {
                const detail = aircraftChipDetail(a)
                return (
                  <Chip
                    key={a.id}
                    on={profile.aircraft.includes(a.id)}
                    onClick={() => setProfile({ aircraft: toggle(profile.aircraft, a.id) })}
                    title={detail}
                  >
                    {a.label}
                    <span className="ml-1.5 text-[0.6875rem] text-muted">
                      {a.sims
                        .filter((s) => FLYING_SIMS.includes(s))
                        .map((s) => SIM_SHORT[s])
                        .join('·')}
                    </span>
                    {/* Der Hover-Text erreicht Tastatur und Vorlesen nicht – Funkgeräte und Hinweis stehen deshalb auch hier */}
                    {detail && <span className="sr-only">: {detail}</span>}
                  </Chip>
                )
              })}
            </div>
            {g.items
              .filter((a) => a.group && a.note)
              .map((a) => (
                <p key={a.id} className="mt-1 text-xs text-muted">
                  {a.label}: {a.note}
                </p>
              ))}
          </div>
        ))}
      </div>
      {filtered && (showAll || shown < types.length) && (
        <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            className="accent-[#7dd87d]"
            checked={showAll}
            onChange={(e) => setShowAll(e.target.checked)}
          />
          {t('settings.aircraft.showOthers', showAll ? undefined : types.length - shown)}
        </label>
      )}
      <p className="mt-2 text-sm text-muted">{t('settings.aircraft.note')}</p>
    </div>
  )
}

export function SimFields() {
  const profile = useApp(useShallow((s) => ({ sims: s.profile.sims })))
  const setProfile = useApp((s) => s.setProfile)
  return (
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 font-semibold">{t('settings.sims.heading')}</h3>
        <div className="flex flex-wrap gap-2">
          {SIMS.map((s: Sim) => (
            <Chip
              key={s}
              on={profile.sims.includes(s)}
              onClick={() => setProfile({ sims: toggle(profile.sims, s) })}
            >
              {SIM_LABELS[s]}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{t('settings.sims.note')}</p>
        {SIMS.includes('srs') && (
          <p className="mt-1 text-sm text-muted">
            {rich(t('settings.sims.srsNote', SIM_LABELS.srs), {
              b: (s) => <b className="font-semibold text-text/90">{s}</b>,
            })}
          </p>
        )}
      </div>
      <AircraftFields />
    </div>
  )
}

/** Aufwärmen am Lektionsanfang und Kurz-Check vor „Merke“ – in den Einstellungen (Anzeige), Standard an. */
export function PracticePagesField() {
  const on = useApp((s) => s.profile.practicePages !== false)
  const setProfile = useApp((s) => s.setProfile)
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-panel-2 p-3">
      <input
        type="checkbox"
        className="mt-1 accent-[#7dd87d]"
        checked={on}
        onChange={() => setProfile({ practicePages: !on })}
      />
      <span>
        <span className="font-semibold">{t('settings.practicePages.title')}</span>
        <span className="block text-sm text-muted">{t('settings.practicePages.text')}</span>
      </span>
    </label>
  )
}

/** Kompaktmodus für Lektionen – in den Einstellungen (Anzeige) und schon im Onboarding. */
export function CompactField({ note = t('settings.compact.noteDefault') }: { note?: string }) {
  const compact = useApp((s) => !!s.profile.compact)
  const setProfile = useApp((s) => s.setProfile)
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-panel-2 p-3">
      <input
        type="checkbox"
        className="mt-1 accent-[#7dd87d]"
        checked={compact}
        onChange={() => setProfile({ compact: !compact })}
      />
      <span>
        <span className="font-semibold">{t('settings.compact.title')}</span>
        <span className="block text-sm text-muted">
          {t('settings.compact.text')} {note}
        </span>
      </span>
    </label>
  )
}

/** Phraseologie der Lotsen: immer US-Form (Standard) oder je nach Karte. */
export function PhraseologyField() {
  const setting = useApp((s) => s.profile.phraseology)
  const setProfile = useApp((s) => s.setProfile)
  return (
    <div className="space-y-3">
      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-panel-2 p-3">
        <input
          type="radio"
          name="phraseology"
          className="mt-1 accent-[#7dd87d]"
          checked={setting !== 'map'}
          onChange={() => setProfile({ phraseology: 'us' })}
        />
        <span>
          <span className="font-semibold">{t('settings.phraseology.usTitle')}</span>{' '}
          <span className="text-xs text-phosphor">{t('settings.phraseology.usBadge')}</span>
          <span className="block text-sm text-muted">{t('settings.phraseology.usText')}</span>
        </span>
      </label>
      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-panel-2 p-3">
        <input
          type="radio"
          name="phraseology"
          className="mt-1 accent-[#7dd87d]"
          checked={setting === 'map'}
          onChange={() => setProfile({ phraseology: 'map' })}
        />
        <span>
          <span className="font-semibold">{t('settings.phraseology.mapTitle')}</span>{' '}
          <span className="text-xs text-muted">{t('settings.phraseology.mapBadge')}</span>
          <span className="block text-sm text-muted">{t('settings.phraseology.mapText')}</span>
        </span>
      </label>
      <p className="text-sm text-muted">{t('settings.phraseology.note')}</p>
    </div>
  )
}

export function CallsignFields() {
  const profile = useApp(
    useShallow((s) => ({
      randomCallsign: s.profile.randomCallsign,
      callsignName: s.profile.callsignName,
      flightNum: s.profile.flightNum,
    })),
  )
  const setProfile = useApp((s) => s.setProfile)
  const names = [
    ...new Set([...(content.callsigns.fighter ?? []), ...(content.callsigns.attack ?? [])]),
  ].sort()
  const roll = () => {
    const rng = createRng(newSeed())
    setProfile({ callsignName: rng.pick(names), flightNum: rng.int(1, 9) })
  }
  return (
    <div className="space-y-3">
      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-panel-2 p-3">
        <input
          type="radio"
          className="mt-1 accent-[#7dd87d]"
          checked={profile.randomCallsign}
          onChange={() => setProfile({ randomCallsign: true })}
        />
        <span>
          <span className="font-semibold">{t('settings.callsign.randomTitle')}</span>{' '}
          <span className="text-xs text-phosphor">{t('settings.callsign.randomBadge')}</span>
          <span className="block text-sm text-muted">{t('settings.callsign.randomText')}</span>
        </span>
      </label>
      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-panel-2 p-3">
        <input
          type="radio"
          className="mt-1 accent-[#7dd87d]"
          checked={!profile.randomCallsign}
          onChange={() => setProfile({ randomCallsign: false })}
        />
        <span className="flex-1">
          <span className="font-semibold">{t('settings.callsign.fixedTitle')}</span>
          <span className="block text-sm text-muted">{t('settings.callsign.fixedText')}</span>
          {!profile.randomCallsign && (
            <span className="mt-2 flex flex-wrap items-center gap-2">
              <input
                list="callsign-names"
                value={profile.callsignName}
                onChange={(e) =>
                  setProfile({
                    callsignName: e.target.value.replace(/[^A-Za-z]/g, '').slice(0, 14),
                  })
                }
                className="w-36 rounded-md border border-line bg-black/30 px-2 py-1 font-mono"
              />
              <datalist id="callsign-names">
                {names.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
              <select
                value={profile.flightNum}
                onChange={(e) => setProfile({ flightNum: Number(e.target.value) })}
                className="rounded-md border border-line bg-black/30 px-2 py-1 font-mono"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <span className="font-mono text-amber-hud">
                → {profile.callsignName || '…'} {profile.flightNum}-1
              </span>
              <button
                type="button"
                onClick={roll}
                className="rounded-md border border-line px-2 py-1 text-xs text-muted hover:text-text"
              >
                ⟳ {t('settings.callsign.roll')}
              </button>
            </span>
          )}
        </span>
      </label>
    </div>
  )
}
