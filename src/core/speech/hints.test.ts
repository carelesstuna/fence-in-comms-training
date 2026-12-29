/**
 * Prompt für die Erkennung: Länge (Schätzung gegen den echten Tokenizer von Whisper), Auslastung, Stationen und eigenes
 * Rufzeichen. Dass der Prompt nie die Lösung enthält, prüft `src/core/speech.test.ts`.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contentResult } from '../../content'
import { createRng } from '../random/rng'
import { asrDir } from '../../../scripts/local-dirs'
import { buildHints, estimateTokens, PROMPT_BUDGET } from './hints'
import { speakableCalls } from './variants'

const index = contentResult.index!

/** Prompts aller sprechbaren Funksprüche (wie in der Messreihe gewürfelt), ohne doppelte. */
const prompts = [
  ...new Set(
    Array.from({ length: 4 }, (_, k) => speakableCalls(index, createRng(`hints-${k}`)))
      .flat()
      .map((c) => buildHints(index, { moduleId: c.moduleId, stations: c.stations }).prompt),
  ),
]
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]

describe('Prompt: Länge', () => {
  it('die Schätzung trifft den echten Tokenizer auf ±10 %', () => {
    // Typischer Prompt: Stationen, Standardwörter, Rufzeichen, Alphabet, Brevity. Mit dem Tokenizer von Whisper
    // (GPT-2-BPE, base.en) gezählt: 199 Tokens
    const prompt = [
      'Darkstar, Viper. roger, wilco, say again, unable, affirm, negative, standby, request, cleared, contact, monitor, runway, holding short, line up and wait, taxi, ready for departure.',
      'Kutaisi Ground, Kutaisi Tower, Senaki Tower, Enfield, Springfield, Uzi, Colt, Dodge, Ford, Chevy, Pontiac. Alfa, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, India, Juliett, Kilo, Lima, Mike, November, Oscar, Papa, Quebec, Romeo, Sierra, Tango, Uniform, Victor, Whiskey, X-ray, Yankee, Zulu.',
      'Batumi Approach, Overlord, Texaco. tally, no joy, visual, blind, contact, judy, bingo, joker, winchester, fox two, splash, bandit, bogey, picture, bullseye, commit, declare, sorted, merged.',
    ].join(' ')
    expect(Math.abs(estimateTokens(prompt) - 199) / 199).toBeLessThanOrEqual(0.1)
  })

  it('kein Prompt über der Obergrenze, die meisten schöpfen sie fast aus', () => {
    const est = prompts.map(estimateTokens)
    expect(prompts.length).toBeGreaterThan(50)
    expect(Math.max(...est)).toBeLessThanOrEqual(PROMPT_BUDGET)
    // Früher blieben im Mittel rund 90 echte Tokens ungenutzt
    expect(median(est)).toBeGreaterThanOrEqual(PROMPT_BUDGET - 40)
  })

  const tokenizerDir = join(asrDir(), 'transformers')
  const haveTokenizer = existsSync(
    join(tokenizerDir, 'onnx-community', 'whisper-base.en', 'tokenizer.json'),
  )

  // Nur wo die Modelle lokal liegen (`npm run fetch-asr`); in CI übersprungen
  it.skipIf(!haveTokenizer)(
    'mit dem echten Tokenizer: alle Prompts unter den 224 Tokens von Whisper',
    async () => {
      const { AutoTokenizer, env } = await import('@huggingface/transformers')
      env.allowRemoteModels = false
      env.localModelPath = tokenizerDir + '/'
      const tok = await AutoTokenizer.from_pretrained('onnx-community/whisper-base.en')
      const real = prompts.map((p) => tok.encode(p, { add_special_tokens: false }).length)
      expect(Math.max(...real)).toBeLessThanOrEqual(220)
      expect(median(real)).toBeGreaterThanOrEqual(160)
    },
  )
})

describe('Prompt: Stationen und eigenes Rufzeichen', () => {
  it('Klammerzusätze, doppelte und deutsche Sprecher-Bezeichnungen fallen weg', () => {
    const h = buildHints(index, {
      stations: [
        'Darkstar (AWACS)',
        'Darkstar',
        'Hinterer Sitz',
        'zwei Stationen gleichzeitig',
        'Texaco (Boomer)',
      ],
    })
    expect(h.prompt.startsWith('Darkstar, Texaco.')).toBe(true)
    expect(h.prompt).not.toMatch(/AWACS|Boomer|Hinterer|Stationen/)
  })

  it('das eigene Rufzeichen steht ohne Zahl hinter den Stationen', () => {
    expect(
      buildHints(index, { stations: ['Darkstar'], callsign: 'Viper 1-1' }).prompt.startsWith(
        'Darkstar, Viper.',
      ),
    ).toBe(true)
    // Auch ein Rufzeichen, das nicht in den Texten steht (eigener Name im Profil)
    expect(
      buildHints(index, { stations: ['Batumi Ground'], callsign: 'Tuna 1' }).prompt.startsWith(
        'Batumi Ground, Tuna.',
      ),
    ).toBe(true)
  })
})
