import { describe, expect, it } from 'vitest'
import { t } from '../core/i18n'
import { DEFAULT_TRANSFORMERS_MODEL, DEFAULT_WHISPER_MODEL } from '../core/model-defaults'
import { TRANSFORMERS_MODELS } from './transformers-config'
import { WHISPER_MODELS } from './whisper-config'

describe('Standardmodelle der Spracherkennung', () => {
  it('stehen in den Modelllisten: Desktop „empfohlen“, Browser als erster Eintrag („Standard“)', () => {
    expect(t(WHISPER_MODELS.find((m) => m.id === DEFAULT_WHISPER_MODEL)!.noteKey)).toBe('empfohlen')
    expect(TRANSFORMERS_MODELS[0].id).toBe(DEFAULT_TRANSFORMERS_MODEL)
    expect(t(TRANSFORMERS_MODELS[0].noteKey)).toBe('Standard')
  })
})
