import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { asrModelsPlugin, messreihePlugin } from './scripts/vite-dev-plugins.ts'
import { licenseCollector, licensePlugin } from './scripts/license-plugin.ts'
import { contentIndexPlugin } from './scripts/content-plugin.ts'

const root = fileURLToPath(new URL('.', import.meta.url))
// Version der App (package.json) – für Ref-Zeile, Fehlerseite, Einstellungen und Sicherung (src/core/version.ts)
const version = (
  JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8')) as { version: string }
).version

// Cross-Origin-Isolation: Erst damit rechnet die Spracherkennung (onnxruntime-web) mit mehreren Threads.
const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

export default defineConfig({
  // contentIndexPlugin: Inhalte zur Build-Zeit bauen und prüfen, die App bekommt den fertigen Index (src/content.ts)
  plugins: [
    react(),
    tailwindcss(),
    messreihePlugin(),
    asrModelsPlugin(),
    licensePlugin(root),
    contentIndexPlugin(root),
  ],
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { headers: isolation },
  preview: { headers: isolation },
  worker: { format: 'es', plugins: () => [licenseCollector()] },
  // Gleich beim Start vorbereiten – sonst lädt Vite die Seite beim ersten Sprechen bzw. Abspielen einmal neu
  optimizeDeps: { include: ['@huggingface/transformers', 'onnxruntime-web/webgpu'] },
  // Die Tauri-CLI zeigt ihre eigenen Meldungen
  clearScreen: false,
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    // Einige Tests bauen den ganzen Inhaltsindex neu; im vollen Lauf unter Last reichen 5 s nicht immer
    testTimeout: 20000,
    // Abdeckung nur als Bericht, ohne Schwelle (npm run test:coverage → coverage/index.html; in der CI als Artefakt).
    // Instrumentiert laufen die Tests langsamer, daher setzt das Skript den Timeout höher.
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'html', 'json-summary'],
      include: ['src/**/*.{ts,tsx}', 'scripts/**/*.ts'],
      exclude: ['**/*.test.ts', '**/*.d.ts'],
      // Auch bei roten Tests schreiben – der Bericht hilft dann beim Suchen
      reportOnFailure: true,
    },
  },
})
