import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
import { projectRoot } from './content-files'

const eslint = new ESLint({ cwd: projectRoot })

/** Meldungen von no-restricted-imports für einen Quelltext, als läge er unter `file`. */
async function restricted(file: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: join(projectRoot, file) })
  return result.messages.filter((m) => m.ruleId === 'no-restricted-imports').map((m) => m.message)
}

describe('Schichtgrenzen (eslint.config.js)', () => {
  it.each([
    ['src/core/x.ts', "import { a } from '../ui/run'"],
    ['src/core/drills/x.ts', "import { a } from '../../platform/env'"],
    ['src/core/content/x.ts', "import { contentResult } from '../../content'"],
    ['src/core/x.ts', "import App from '../App'"],
    ['src/state/x.ts', "import { a } from '../features/drills/Drills'"],
    ['src/ui/x.ts', "import { a } from '../components/Stepper'"],
    ['src/components/x.tsx', "import { a } from '../features/lesson/LessonPlayer'"],
  ])('%s: %s ist verboten', async (file, code) => {
    expect(await restricted(file, `${code}\nexport const b = a`)).toHaveLength(1)
  })

  it.each([
    ['src/core/drills/x.ts', "import { a } from '../content/schema'"],
    ['src/state/x.ts', "import { a } from '../core/version'"],
    ['src/ui/x.ts', "import { a } from '../platform/env'"],
    ['src/features/x/y.tsx', "import { a } from '../../components/Stepper'"],
    ['src/core/x.test.ts', "import { a } from '../content'"],
  ])('%s: %s ist erlaubt', async (file, code) => {
    expect(await restricted(file, `${code}\nexport const b = a`)).toEqual([])
  })

  it('src/core nutzt keine Browser-Globale; gleichnamige Parameter sind erlaubt', async () => {
    const lint = async (file: string, code: string) => {
      const [result] = await eslint.lintText(code, { filePath: join(projectRoot, file) })
      return result.messages.filter((m) => m.ruleId === 'no-restricted-globals').length
    }
    expect(await lint('src/core/x.ts', "export const a = () => localStorage.getItem('k')")).toBe(1)
    expect(
      await lint(
        'src/core/drills/x.ts',
        'export const a = () => window.innerWidth + document.title.length',
      ),
    ).toBe(2)
    expect(
      await lint('src/core/x.ts', 'export const a = (window: number[]) => window.length'),
    ).toBe(0)
    expect(await lint('src/ui/x.ts', 'export const a = () => window.innerWidth')).toBe(0)
  })

  it('der Quelltext unter src hält die Grenzen ein', async () => {
    const results = await eslint.lintFiles(['src/**/*.{ts,tsx}'])
    const found = results.flatMap((r) =>
      r.messages
        .filter((m) => m.ruleId === 'no-restricted-imports' || m.ruleId === 'no-restricted-globals')
        .map((m) => `${relative(projectRoot, r.filePath).split(sep).join('/')}:${m.line}`),
    )
    expect(found).toEqual([])
  }, 120000)
})

describe('Importe unter src', () => {
  const src = join(projectRoot, 'src')
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) =>
      statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)],
    )
  const files = walk(src).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$|\.d\.ts$/.test(f))

  /** Laufzeit-Importe (ohne `import type`) einer Datei, als absolute Pfade. */
  function imports(file: string): string[] {
    const text = readFileSync(file, 'utf8')
    return [
      ...text.matchAll(/^(?:import|export)\s+(?!type\b)[^'"]*?from\s+['"](\.[^'"]+)['"]/gm),
    ].flatMap((m) => {
      const base = resolve(dirname(file), m[1])
      const found = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find(
        (c) => existsSync(c) && statSync(c).isFile(),
      )
      return found ? [found] : []
    })
  }

  it('bilden keinen Zyklus', () => {
    const graph = new Map(files.map((f) => [f, imports(f)]))
    const name = (f: string) => relative(src, f).split(sep).join('/')
    const cycles: string[] = []
    const stack: string[] = []
    const open = new Set<string>()
    const done = new Set<string>()
    const visit = (f: string) => {
      stack.push(f)
      open.add(f)
      for (const dep of graph.get(f) ?? []) {
        if (open.has(dep)) cycles.push(stack.slice(stack.indexOf(dep)).map(name).join(' → '))
        else if (!done.has(dep)) visit(dep)
      }
      stack.pop()
      open.delete(f)
      done.add(f)
    }
    for (const f of files) if (!done.has(f)) visit(f)
    expect(cycles).toEqual([])
  })
})
