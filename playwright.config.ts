/**
 * Smoke-Tests im Browser (Ordner e2e/): gegen den gebauten Stand (`vite build` + `vite preview`), wie ihn auch die
 * Desktop-App ausliefert. Lokal `npm run test:e2e` (ein schon laufender Preview auf dem Port wird mitbenutzt), in der CI
 * jedes Mal frisch gebaut. Browser einmalig: `npx playwright install chromium`.
 */
import { defineConfig, devices } from '@playwright/test'

// Eigener Port, damit ein gerade laufendes `npm run preview` (4173) nicht stört
const PORT = 4180
const CI = !!process.env.CI

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'de-DE',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // Der Build mit allen Inhalten dauert auf den Runnern gut eine Minute
    timeout: 180_000,
    reuseExistingServer: !CI,
  },
})
