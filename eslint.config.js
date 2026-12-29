import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

/**
 * Schichten unter src/, von unten nach oben. Eine Schicht importiert nur aus Schichten darunter; Tests dürfen quer
 * prüfen. `core` ist der reine Kern (kein React, kein Browser, keine Desktop-App, kein Speicher) und bekommt den
 * Inhaltsindex als Parameter statt aus src/content.ts. App.tsx und main.tsx importiert keine Schicht.
 */
const LAYERS = ['core', 'state', 'platform', 'ui', 'components', 'features']

/** Regeln je Schicht und Ordnertiefe: Relative Pfade wie `../ui/run` zeigen je nach Tiefe auf eine andere Schicht. */
function layerBoundaries() {
  return LAYERS.flatMap((layer, i) => {
    const above = LAYERS.slice(i + 1)
    const app = layer === 'core' ? ['App', 'main', 'content'] : ['App', 'main']
    return [1, 2, 3].map((depth) => {
      const up = '\\.\\./'.repeat(depth)
      const patterns = [
        {
          regex: `^${up}(${app.join('|')})(\\.tsx?)?$`,
          message: `src/${layer} importiert nicht aus der App-Ebene (${app.join(', ')}).`,
        },
      ]
      if (above.length) {
        patterns.push({
          regex: `^${up}(${above.join('|')})(/|$)`,
          message: `src/${layer} importiert nur aus tieferen Schichten – nicht aus ${above.join(', ')} (Reihenfolge: ${LAYERS.join(' → ')}).`,
        })
      }
      return {
        files: [`src/${layer}/${'*/'.repeat(depth - 1)}*.{ts,tsx}`],
        ignores: ['**/*.test.ts', '**/*.test.tsx'],
        rules: { 'no-restricted-imports': ['error', { patterns }] },
      }
    })
  })
}

/** Was nur im Browser existiert: Der Kern läuft auch in Node (Skripte, Tests, Inhaltsindex beim Build). */
const BROWSER_ONLY = [
  'window',
  'document',
  'navigator',
  'location',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'fetch',
  'XMLHttpRequest',
  'AudioContext',
  'requestAnimationFrame',
  'alert',
  'confirm',
]

const coreWithoutBrowser = {
  files: ['src/core/**/*.{ts,tsx}'],
  ignores: ['**/*.test.ts', '**/*.test.tsx'],
  rules: {
    'no-restricted-globals': [
      'error',
      ...BROWSER_ONLY.map((name) => ({
        name,
        message: 'src/core läuft ohne Browser – den Wert als Parameter übergeben.',
      })),
    ],
  },
}

/**
 * Oberflächentexte kommen über `t()` aus dem Katalog (src/core/i18n), damit eine weitere Sprache nur einen Katalog
 * braucht. Geprüft wird Fließtext im JSX und feste Texte in Attributen, die man sieht oder vorgelesen bekommt.
 * Was in keiner Sprache anders lautet (Einheiten, englische Funksprüche, Codes), steht als `{'MHz'}` im JSX.
 */
const LETTERS = '/[A-Za-zÄÖÜäöüß]{2,}/'
const TEXT_ATTRIBUTES =
  'aria-label|aria-description|title|placeholder|alt|label|hint|heading|caption|description'
const uiTextsFromCatalog = {
  files: ['src/App.tsx', 'src/components/**/*.tsx', 'src/features/**/*.tsx', 'src/ui/**/*.tsx'],
  ignores: ['**/*.test.tsx'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: `JSXText[value=${LETTERS}]`,
        message: 'Oberflächentext über t() aus src/core/i18n holen.',
      },
      {
        selector: `JSXAttribute[name.name=/^(${TEXT_ATTRIBUTES})$/] > Literal[value=${LETTERS}]`,
        message: 'Oberflächentext über t() aus src/core/i18n holen.',
      },
    ],
  },
}

export default tseslint.config(
  {
    ignores: [
      'dist',
      'node_modules',
      '.claude',
      '.asr',
      'src-tauri/target',
      'src-tauri/gen',
      'coverage',
      'playwright-report',
      'test-results',
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  ...layerBoundaries(),
  coreWithoutBrowser,
  uiTextsFromCatalog,
)
