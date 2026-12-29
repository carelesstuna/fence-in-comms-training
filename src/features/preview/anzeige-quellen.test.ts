/**
 * Prüfungen am Quelltext: Seiten mit gewürfeltem Durchlauf lesen das Profil nur beim Würfeln, und Schriftgrößen der
 * Übungen und Szenarien wachsen mit der Schriftgrößen-Einstellung (sie skaliert rem, feste px-Werte nicht).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { t } from '../../core/i18n'

const src = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

describe('Gewürfelte Durchläufe', () => {
  it.each([
    'features/checkride/CheckridePage.tsx',
    'features/demo/DemoPage.tsx',
    'features/preview/ScenarioPage.tsx',
    'features/preview/DrillPreview.tsx',
  ])('%s abonniert das Profil nicht (eine Profiländerung würfelt nicht neu)', (path) => {
    const code = src(path)
    expect(code).not.toMatch(/useApp\(\(s\) => s\.profile\)/)
    expect(code).toContain('makeRun(useApp.getState().profile, seed), [seed]')
  })
})

describe('Anzeige-Einstellungen', () => {
  it('Funk-Log scrollt nur weich, wenn Animationen erwünscht sind', () => {
    const code = src('components/ScenarioPlayer.tsx')
    expect(code).not.toContain("behavior: 'smooth'")
    expect(code).toContain('behavior: scrollBehavior()')
  })

  it('Einrichtung verweist für den Kompaktmodus auf Einstellungen → Anzeige', () => {
    expect(src('features/onboarding/Onboarding.tsx')).toContain(
      "<CompactField note={t('settings.onboarding.compactNote')} />",
    )
    expect(t('settings.onboarding.compactNote')).toContain('Einstellungen → Anzeige')
  })

  it('„Sprechen“ ist eine Überschrift zweiter Ebene (direkt unter der Seitenüberschrift)', () => {
    expect(src('features/profile/SpeechSettings.tsx')).toContain(
      `<h2 className="font-semibold">{t('settings.speech.heading')}</h2>`,
    )
    expect(t('settings.speech.heading')).toBe('Sprechen')
  })
})

describe('Schriftgrößen in rem', () => {
  it.each([
    'components/CallAnatomy.tsx',
    'components/Drills.tsx',
    'components/KeyHint.tsx',
    'components/Kneeboard.tsx',
    'components/MemoryDrill.tsx',
    'components/NineLine.tsx',
    'components/RadioFrame.tsx',
    'components/ScenarioPlayer.tsx',
    'components/audio/ExchangeAudio.tsx',
    'features/checkride/CheckridePage.tsx',
    'features/demo/DemoPage.tsx',
    'features/onboarding/Onboarding.tsx',
    'features/preview/DrillPreview.tsx',
    'features/preview/ScenarioPage.tsx',
  ])('%s ohne feste px-Schriftgrößen', (path) => {
    expect(src(path)).not.toMatch(/text-\[[\d.]+px\]/)
  })

  it('Stepper: px nur im SVG der Fortschrittsanzeige (skaliert mit der Grafik)', () => {
    const code = src('components/Stepper.tsx')
    const sizes = [...code.matchAll(/text-\[[\d.]+px\]/g)]
    expect(sizes.length).toBeGreaterThan(0)
    // Das Element, in dessen Anfangs-Tag die Größe steht
    for (const m of sizes) expect(code.slice(code.lastIndexOf('<', m.index))).toMatch(/^<text\s/)
  })
})

describe('Lektionsspieler', () => {
  it('liest das Profil nur beim Start und nutzt keine festen px-Schriftgrößen (auch nicht in den Lernzielen)', () => {
    const code = src('features/lesson/LessonPlayer.tsx')
    expect(code).not.toMatch(/useApp\(\(s\) => s\.profile\)/)
    expect(code).toContain('makeRun(useApp.getState().profile, seed), [seed]')
    for (const path of ['features/lesson/LessonPlayer.tsx', 'components/LessonGoals.tsx'])
      expect(src(path), path).not.toMatch(/text-\[[\d.]+px\]/)
  })
})

describe('Lernweg: Seiten, Skizzen und Karten', () => {
  it.each([
    'features/path/PathPage.tsx',
    'features/daily/DailyDrill.tsx',
    'features/placement/PlacementTest.tsx',
    'components/PatternSketch.tsx',
    'components/BullseyeSketch.tsx',
    'components/SampleDoc.tsx',
    'components/Chart.tsx',
    'components/AirfieldSketch.tsx',
  ])('%s ohne feste px-Schriftgrößen', (path) => {
    expect(src(path)).not.toMatch(/text-\[[\d.]+px\]/)
  })

  it('Funk-Drill und Einstufung abonnieren nicht den ganzen Fortschritt oder das Profil', () => {
    for (const path of ['features/daily/DailyDrill.tsx', 'features/placement/PlacementTest.tsx']) {
      const code = src(path)
      expect(code, path).not.toMatch(/useApp\(\(s\) => s\.progress\)/)
      expect(code, path).not.toMatch(/useApp\(\(s\) => s\.profile\)/)
      expect(code, path).toContain('makeRun(useApp.getState().profile, seed), [seed]')
    }
  })

  it('Funkkarte: blasse Beschriftung mit mindestens 4,5:1 auf dem Papierton', async () => {
    const { contrastRatio, parseHex } = await import('../../core/contrast')
    const code = src('components/Chart.tsx')
    const hex = (name: string) =>
      parseHex(new RegExp(`const ${name} = '(#[0-9a-fA-F]{6})'`).exec(code)![1])
    expect(contrastRatio(hex('FAINT'), hex('PAPER'))).toBeGreaterThanOrEqual(4.5)
  })

  it('„Funken“ in der Eingabe-Übung schickt das Formular ab, ohne eigenen Klick-Handler', () => {
    const all = src('components/Drills.tsx')
    const start = all.indexOf('function Input(')
    const code = all.slice(start, all.indexOf('\nfunction ', start + 1))
    expect(code).toMatch(
      /<Btn type="submit" disabled=\{!text\.trim\(\)\}>\s*\{t\('drills\.action\.send'\)\}\s*<\/Btn>/,
    )
    expect(code).not.toMatch(/<Btn[^>]*onClick/)
    // Doppelt ausgelöst (Erkennung und Absenden im selben Ereignis) zählt nur einmal
    expect(code).toContain('committed.current')
  })

  it('„Direkt zu Modul …“: ohne Warnzeichen, Esc schließt, der Fokus geht weiter', () => {
    const code = src('features/path/SkipToModule.tsx')
    expect(code).not.toContain('⚠')
    expect(code).toContain("e.key !== 'Escape'")
    expect(code).toContain('moduleHeadingId(moduleId)')
    expect(code).toMatch(/trigger\.current\?\.focus\(\)/)
  })

  it('Funk-Drill: Eine fällige Karte aus einer nie gespielten Lektion bietet vorher die Erklärung an', () => {
    const code = src('features/daily/DailyDrill.tsx')
    expect(code).toMatch(/\{unplayed && !answered && drill\?\.explain && \(\s*<details/)
    expect(code).toContain("t('learn.daily.explainFirst')")
    expect(t('learn.daily.explainFirst')).toContain('Erst die Erklärung lesen')
  })
})
