/**
 * Begründungen für die häufigsten Rückmeldungen der Bewertung: warum ein fehlender Teil zählt, warum ein fehlendes
 * Schlüsselwort zählt, und wie zusätzlich Gesagtes einzuordnen ist – unnötig, falsch oder optional.
 *
 * Die Sätze sind kurz und stehen hinter der eigentlichen Meldung („Pflichtteil fehlt: … – <Begründung>“). Belegt sind
 * sie in den Lektionen: Platzname vorn und hinten, „for the option“, „number two“, „active runway“ und „please advise“
 * ohne Tower (FAA AIM 4-1-9, 4-3-23, AC 90-66C), Pflicht-Readbacks (ICAO Annex 10, FAA AIM 4-4-7).
 */
import { t } from '../i18n'
import { normalizeTokens } from '../phraseology/normalize'

type Seg = { text: string; role: string }

/** Selbstansage ohne Tower („… Traffic“), Anruf einer Stelle, oder ohne Adressat (meist Zurücklesen). */
export type CallKind = 'self' | 'station' | 'none'

export function callKind(segments: readonly Seg[]): CallKind {
  const to = segments.find((s) => s.role === 'addressee')
  if (!to) return 'none'
  return /\btraffic\b/i.test(to.text) ? 'self' : 'station'
}

/** Wörter, die eine Stelle bezeichnen, nicht den Platz: „Senaki Approach“ → Platzname „senaki“. */
const STATION_WORDS = new Set([
  'traffic',
  'tower',
  'ground',
  'approach',
  'departure',
  'arrival',
  'center',
  'centre',
  'clearance',
  'delivery',
  'radar',
  'control',
  'director',
  'radio',
  'information',
  'info',
  'apron',
  'ramp',
  'unicom',
  'ops',
  'operations',
])

/** Die Wörter des Platznamens im Adressaten (ohne Tower, Ground, Traffic …), normalisiert. */
export function placeWords(segments: readonly Seg[]): Set<string> {
  const to = segments.find((s) => s.role === 'addressee')
  return new Set(
    to ? normalizeTokens(to.text).filter((w) => !STATION_WORDS.has(w) && !/^[\d.]+$/.test(w)) : [],
  )
}

/** Absichten am Ende der Runde. */
const INTENTS = [
  ['full', 'stop'],
  ['touch', 'and', 'go'],
  ['low', 'approach'],
  ['stop', 'and', 'go'],
]
const isIntent = (words: readonly string[]) =>
  INTENTS.some((p) => p.length === words.length && p.every((w, k) => words[k] === w))

const SIDE = /\b(left|right|center)\b/i
const RUNWAY = /\brunway\b/i

/**
 * Warum ein fehlender Teil zählt – für die häufigsten Teile: Piste (bei Parallelbahnen samt Seite), Halteanweisung,
 * Freigaben für die Piste, Höhenmesser, Squawk, Rufzeichen, Adressat, Platzname am Ende, Absicht. Sonst `undefined`.
 */
export function missingWhy(seg: Seg, segments: readonly Seg[]): string | undefined {
  const text = seg.text
  const kind = callKind(segments)
  const side = SIDE.exec(text)?.[1]?.toLowerCase()
  if (RUNWAY.test(text) && side) return t('feedback.why.runwaySide', side)
  if (/\bhold short\b/i.test(text)) return t('feedback.why.holdShort')
  if (/\b(cleared (for takeoff|to land)|line up and wait|cross runway)\b/i.test(text)) {
    return t('feedback.why.runwayClearance')
  }
  if (/\b(altimeter|qnh)\b/i.test(text)) return t('feedback.why.altimeter')
  if (/\bsquawk\b/i.test(text)) return t('feedback.why.squawk')
  if (RUNWAY.test(text)) return t('feedback.why.runwayNumber')
  if (seg.role === 'callsign') return t('feedback.why.callsign')
  if (seg.role === 'addressee')
    return t(kind === 'self' ? 'feedback.why.addresseeTraffic' : 'feedback.why.addressee')
  const words = normalizeTokens(text)
  const place = placeWords(segments)
  if (kind === 'self' && words.length > 0 && words.every((w) => place.has(w)))
    return t('feedback.why.placeAtEnd')
  if (seg.role === 'intent' && isIntent(words)) return t('feedback.why.intent')
  return undefined
}

/**
 * Warum ein fehlendes Wort zählt, wenn der Rest des Teils stimmt („two niner seven five“ ohne „altimeter“, „runway zero
 * six“ ohne „left“). Sonst `undefined`.
 */
export function keywordWhy(seg: Seg, missing: readonly string[]): string | undefined {
  const side = missing.find((w) => SIDE.test(w))
  if (side && RUNWAY.test(seg.text)) return t('feedback.why.runwaySide', side)
  if (
    seg.role === 'value' &&
    /\d|\b(zero|one|two|three|four|five|six|seven|eight|nine|niner)\b/i.test(seg.text)
  ) {
    return t('feedback.why.valueWords', missing.length)
  }
  if (/\bhold short\b/i.test(seg.text)) return t('feedback.why.holdShort')
  return undefined
}

/** Einordnung von zusätzlich Gesagtem. */
export type ExtraKind = 'needless' | 'wrong' | 'optional'

export interface ExtraNote {
  /** Das zusätzlich Gesagte, wie eingegeben. */
  said: string
  kind: ExtraKind
  /** Kurze Begründung (Oberflächentext, ohne Punkt am Ende). */
  why: string
}

export interface ExtraContext {
  /** Alle Teile des Funkspruchs. */
  segments: readonly Seg[]
  /** Teile, die fehlen oder falsch sind. */
  missing: readonly Seg[]
  /** Wörter und Zahlen des eigenen Rufzeichens (normalisiert, Zahlen wie „11“). */
  callsign: ReadonlySet<string>
}

/**
 * Zusätzlich Gesagtes (normalisierte Wörter eines zusammenhängenden Stücks) einordnen: falsch („for the option“, „please
 * advise“ und „number two“ ohne Tower, „active runway“, eine Absicht, die der Lage widerspricht), optional (eine Absicht,
 * die hier nicht Pflicht ist) oder unnötig (Platzname oder Rufzeichen doppelt, alles andere).
 */
export function classifyExtra(
  words: readonly string[],
  ctx: ExtraContext,
): { kind: ExtraKind; why: string } {
  const kind = callKind(ctx.segments)
  const has = (w: string) => words.includes(w)
  if (kind === 'self' && has('option')) return { kind: 'wrong', why: t('feedback.why.extraOption') }
  if (kind === 'self' && has('advise')) return { kind: 'wrong', why: t('feedback.why.extraAdvise') }
  if (has('active')) return { kind: 'wrong', why: t('feedback.why.extraActive') }
  const number = words.indexOf('number')
  if (kind === 'self' && number >= 0 && /^\d+$/.test(words[number + 1] ?? '')) {
    return { kind: 'wrong', why: t('feedback.why.extraNumber') }
  }
  if (isIntent(words)) {
    const asked = ctx.missing.find((s) => s.role === 'intent' && isIntent(normalizeTokens(s.text)))
    if (asked) return { kind: 'wrong', why: t('feedback.why.extraIntentWrong', asked.text) }
    return { kind: 'optional', why: t('feedback.why.extraIntentOptional') }
  }
  const place = placeWords(ctx.segments)
  if (words.length > 0 && words.every((w) => place.has(w))) {
    return {
      kind: 'needless',
      why: t(kind === 'self' ? 'feedback.why.extraPlaceSelf' : 'feedback.why.extraPlaceStation'),
    }
  }
  if (words.length > 0 && words.every((w) => ctx.callsign.has(w)))
    return { kind: 'needless', why: t('feedback.why.extraCallsign') }
  return { kind: 'needless', why: t('feedback.why.extraOther') }
}
