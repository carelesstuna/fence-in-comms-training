/**
 * Smoke-Tests: die wichtigsten Wege einmal im echten Browser gegen den gebauten Stand. Sie greifen nur über Routen,
 * Rollen, Bedienelemente (`data-step-next`, `data-choice-group`) und deren Beschriftung zu – nie über Lektionstexte, damit
 * Änderungen an den Inhalten sie nicht brechen.
 */
import { expect, test, type Page } from '@playwright/test'

/** Fehler im Browser sammeln: Abstürze im Skript und Fehlermeldungen in der Konsole. */
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`)
  })
  return errors
}

/** Einrichtung mit den Voreinstellungen durchklicken, bis der Ausbildungsweg erscheint. */
async function finishOnboarding(page: Page) {
  await page.goto('/')
  await expect(page).toHaveURL(/#\/start$/)
  const steps = page.getByRole('list', { name: 'Einrichtung' }).getByRole('listitem')
  const count = await steps.count()
  expect(count).toBeGreaterThan(1)
  for (let i = 0; i < count; i++) {
    await expect(steps.nth(i)).toHaveAttribute('aria-current', 'step')
    await page.locator('[data-step-next]').click()
  }
  await expect(page).toHaveURL(/#\/$/)
}

/**
 * Die sichtbare Übung beantworten – egal ob richtig: Auswahl (erste Antwort, bei Mehrfachauswahl danach „Prüfen“) oder
 * Freitext. Fertig ist sie, wenn die Rückmeldung erscheint.
 */
async function answerExercise(page: Page) {
  const option = page.locator('[data-choice-group] button').first()
  const field = page.getByRole('textbox', { name: 'Deine Antwort' })
  // Erst warten, bis die Übung steht – isVisible() wartet nicht
  await expect(option.or(field)).toBeVisible()
  if (await option.isVisible()) {
    await option.click()
    const check = page.getByRole('button', { name: 'Prüfen' })
    if (await check.isVisible()) await check.click()
  } else {
    await field.fill('one two three')
    await field.press('Enter')
  }
  await expect(page.getByRole('status').filter({ hasText: /Richtig|Nicht ganz/ })).toBeVisible()
}

test('Start: die Einrichtung führt zum Ausbildungsweg, der Fortschritt bleibt nach dem Neuladen', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await finishOnboarding(page)
  await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toBeVisible()
  await expect(page.locator('main a[href^="#/lesson/"]').first()).toBeVisible()

  await page.reload()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.locator('main a[href^="#/lesson/"]').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('Lektion: aus dem Ausbildungsweg öffnen und einen Schritt weiterblättern', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await finishOnboarding(page)
  await page.locator('main a[href^="#/lesson/"]').first().click()
  await expect(page).toHaveURL(/#\/lesson\/[^/?]+/)

  const first = page.getByRole('group', { name: /^Schritt 1 von \d+$/ })
  await expect(first).toBeVisible()
  const total = Number((await first.getAttribute('aria-label'))?.match(/von (\d+)/)?.[1])
  expect(total).toBeGreaterThan(1)

  const next = page.locator('[data-step-next]').first()
  // Beginnt die Lektion mit einer Übung, gibt es „Weiter“ erst nach der Antwort
  if (await next.isDisabled()) await answerExercise(page)
  await next.click()
  await expect(page.getByRole('group', { name: `Schritt 2 von ${total}` })).toBeVisible()
  expect(errors).toEqual([])
})

for (const id of ['auswahl', 'freitext']) {
  test(`Übung: Demo-Seite „${id}“ beantworten`, async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto(`/#/demo/${id}`)
    // Vor der Antwort ist „Weiter“ gesperrt (ohne data-step-next), danach frei
    await expect(page.locator('[data-step-next]')).toHaveCount(0)
    await answerExercise(page)
    await expect(page.locator('[data-step-next]')).toBeEnabled()
    expect(errors).toEqual([])
  })
}

test('Einstellungen: alle Bereiche öffnen, Lizenzen mit Link zur Release-Seite', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await finishOnboarding(page)
  await page
    .getByRole('navigation', { name: 'Hauptnavigation' })
    .locator('a[href="#/einstellungen"]')
    .click()
  await expect(page).toHaveURL(/#\/einstellungen$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const tabs = page
    .getByRole('navigation', { name: 'Bereiche der Einstellungen' })
    .getByRole('link')
  const count = await tabs.count()
  expect(count).toBeGreaterThan(1)
  for (let i = 0; i < count; i++) {
    const tab = tabs.nth(i)
    const href = (await tab.getAttribute('href')) ?? ''
    await tab.click()
    await expect(page).toHaveURL(new RegExp(`${href.replace(/[/#]/g, '\\$&')}$`))
    await expect(tab).toHaveAttribute('aria-current', 'page')
  }

  await page.locator('main a[href="#/lizenzen"]').click()
  await expect(page).toHaveURL(/#\/lizenzen$/)
  const update = page.getByRole('link', { name: 'Nach Updates suchen' })
  await expect(update).toHaveAttribute('href', /\/releases\/latest$/)
  await expect(update).toHaveAttribute('target', '_blank')
  expect(errors).toEqual([])
})
