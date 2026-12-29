/**
 * Einstellungen „Anzeige“: Schriftgröße der ganzen Oberfläche, Animationen aus, dazu für Lektionen Kompaktmodus und
 * Aufwärmen/Kurz-Check.
 */
import { FONT_SCALES, formatScale, normalizeFontScale } from '../../core/display'
import { t } from '../../core/i18n'
import { useApp } from '../../state/store'
import { CompactField, PracticePagesField } from './ProfileFields'

/** Schriftgröße: wirkt sofort auf die ganze Oberfläche (App.tsx setzt sie an `html`). */
export function FontScaleField() {
  const scale = useApp((s) => normalizeFontScale(s.profile.fontScale))
  const setProfile = useApp((s) => s.setProfile)
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 font-semibold">{t('settings.fontScale.legend')}</legend>
      <div className="flex flex-wrap gap-2">
        {FONT_SCALES.map((s) => (
          <label
            key={s.value}
            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${scale === s.value ? 'border-phosphor bg-phosphor/10 text-phosphor' : 'border-line bg-panel-2 text-muted hover:text-text'}`}
          >
            <input
              type="radio"
              name="font-scale"
              className="accent-[#7dd87d]"
              checked={scale === s.value}
              onChange={() => setProfile({ fontScale: s.value })}
            />
            {s.label} <span className="font-mono text-xs">({formatScale(s.value)})</span>
          </label>
        ))}
      </div>
      <p className="text-sm text-muted">{t('settings.fontScale.note')}</p>
    </fieldset>
  )
}

/** Animationen aus: pulsierende und blinkende Markierungen bleiben ruhig. */
export function MotionField() {
  const reduceMotion = useApp((s) => s.profile.reduceMotion)
  const setProfile = useApp((s) => s.setProfile)
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-panel-2 p-3">
      <input
        type="checkbox"
        className="mt-1 accent-[#7dd87d]"
        checked={reduceMotion}
        onChange={() => setProfile({ reduceMotion: !reduceMotion })}
      />
      <span>
        <span className="font-semibold">{t('settings.motion.title')}</span>
        <span className="block text-sm text-muted">{t('settings.motion.text')}</span>
      </span>
    </label>
  )
}

export function DisplaySettings() {
  return (
    <>
      <section
        className="space-y-4 rounded-xl border border-line bg-panel p-5"
        aria-labelledby="anzeige"
      >
        <h2 id="anzeige" className="font-semibold">
          {t('settings.display.heading')}
        </h2>
        <FontScaleField />
        <MotionField />
      </section>
      <section id="kompakt" className="space-y-3 rounded-xl border border-line bg-panel p-5">
        <h2 className="font-semibold">{t('settings.display.lessonsHeading')}</h2>
        <CompactField />
        <PracticePagesField />
      </section>
    </>
  )
}
