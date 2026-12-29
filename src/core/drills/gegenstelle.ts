/**
 * Antwort der Gegenstelle auf einen fehlerhaften Funkspruch.
 *
 * Die Antworten im Inhalt sind für den richtigen Funkspruch geschrieben („readback correct“, „concur“, „cleared hot“,
 * das Echo eines Werts). Fehlt ein Pflichtteil oder ist er falsch, bestätigt keine Gegenstelle das – sie korrigiert:
 *
 * - **Freigabe** („cleared hot“, „cleared to engage“): stattdessen „continue“ – weiterfliegen, nicht auslösen.
 * - **Needles** („concur“): „disregard needles“ (NAVEDTRA 14342A, so steht es in Modul Z4).
 * - **Readback** („readback correct“ oder die Gegenstelle hat den Wert vorher selbst genannt): „negative“ und der
 *   richtige Teil, möglichst in ihren eigenen Worten („negative, angels eight“). Der JTAC (auf FM) sagt wie in der
 *   CAS-Lektion „correction“.
 * - **Sonst** – die Gegenstelle kennt den richtigen Wert nicht oder hat den Spruch nicht verstanden: „say again“.
 *
 * Antworten, die neue Informationen bringen (eine Rollfreigabe, die Zuweisung, ein Bild vom AWACS), bleiben, wie sie
 * sind. Auf Schweigen folgt keine Bestätigung. Die Wertung ändert das nicht – nur, was auf der Frequenz zu hören ist.
 */
import type { Role } from '../content/schema'
import { catalogLabels } from '../i18n/labels'
import type { CallScore } from '../scoring/score'
import type { ResolvedSegment, ResolvedTransmission } from './types'

/** Was von der Antwort des Nutzers zählt (Teil von `CallResult`). */
export interface CallOutcome {
  silent: boolean
  detail?: CallScore
}

export type CorrectionKind = 'continue' | 'needles' | 'negative' | 'say-again'

/** Eine Antwort, die die Gegenstelle statt der Bestätigung gibt. */
export interface Correction {
  kind: CorrectionKind
  transmission: ResolvedTransmission
}

/** Rollen, an denen die Gegenstelle erkennt, wer spricht – sie korrigiert sie nicht. */
const WHO: ReadonlySet<Role> = new Set(['addressee', 'callsign'])
/** Rollen, die eine Gegenstelle vorher selbst nennt und im Readback zurückhört. */
const READBACK_ROLES: ReadonlySet<Role> = new Set(['value', 'position', 'instruction', 'info'])

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9']+/g, ' ')
    .trim()

/** Bestätigt, was gesagt wurde – kommt nie auf einen falschen Pflichtteil. */
const CONFIRM = new Set([
  'readback correct',
  'correct',
  'concur',
  'cleared hot',
  'cleared to engage',
])
/** Quittungen, die nur gelten, wenn die Antwort sonst nichts Neues bringt. */
const ACK = new Set([
  'roger',
  'copy',
  'copy all',
  'good copy',
  'wilco',
  'lasing',
  'affirm',
  'affirmative',
  // „continue“ des JTAC auf „IP inbound“ – auf einen unverständlichen Ruf kommt stattdessen „say again“
  'continue',
])
const CLEARANCE = new Set(['cleared hot', 'cleared to engage'])

const NUMBER_WORDS = new Set(
  (
    'zero one two three four five six seven eight nine niner ten eleven twelve thirteen fourteen fifteen sixteen ' +
    'seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand point decimal'
  ).split(' '),
)

const words = (s: string) => (s ? s.split(' ') : [])

/** Die Zahlwörter eines Texts als Folge („angels eight“ → „eight“, „niner“ = „nine“). */
const numbers = (s: string) =>
  words(norm(s))
    .filter((w) => NUMBER_WORDS.has(w) || /^\d+$/.test(w))
    .map((w) => (w === 'niner' ? 'nine' : w))
    .join(' ')

/** `inner` steht als ganze Wörter in `outer`. */
const containsWords = (outer: string, inner: string) =>
  inner.length > 0 && ` ${outer} `.includes(` ${inner} `)

const texts = (seg: ResolvedSegment) => [seg.text, ...(seg.alt ?? [])].map(norm)

/**
 * Pflichtteile, die fehlen oder falsch sind – ohne Adressat und Rufzeichen. Hat der Funkspruch keine Pflichtteile,
 * zählt jeder nicht optionale Teil. Ein richtiger Wert in Ziffern (`form`) ist kein Fehler auf der Frequenz.
 */
export function missedParts(
  segments: readonly ResolvedSegment[],
  call: CallOutcome,
): ResolvedSegment[] {
  const hasCritical = segments.some((s) => s.critical)
  const counts = (s: ResolvedSegment) =>
    !WHO.has(s.role) && !s.optional && (hasCritical ? !!s.critical : true)
  if (call.silent) return segments.filter(counts)
  if (!call.detail) return []
  return call.detail.slots
    .filter((sl) => (sl.status === 'missing' || sl.status === 'wrong') && !sl.form)
    .map((sl) => segments[sl.index])
    .filter((s): s is ResolvedSegment => !!s && counts(s))
}

/**
 * Wiederholt die Gegenstelle einen Wert aus dem eigenen Funkspruch („steer zero five zero“, „state six point one“)?
 * Nur mit Zahl – „you're clean“ oder „visual“ einer anderen Station sind eigene Meldungen, kein Echo.
 */
function echoes(seg: ResolvedSegment, own: readonly ResolvedSegment[]): boolean {
  const said = norm(seg.text)
  if (!numbers(said)) return false
  return own.some((m) =>
    texts(m).some((t) => t === said || (words(said).length >= 2 && containsWords(t, said))),
  )
}

/** Inhalt einer Antwort: alles außer den Rufzeichen. */
const content = (t: ResolvedTransmission) => t.segments.filter((s) => !WHO.has(s.role))

/**
 * Bestätigt die Antwort den Funkspruch? Ja bei „readback correct“, „concur“ oder einer Freigabe, bei einer reinen
 * Quittung („Two“, „roger“, „lasing“) und wenn sie nur einen gesagten Wert wiederholt – nicht, wenn sie Neues bringt.
 */
export function confirms(t: ResolvedTransmission, own: readonly ResolvedSegment[]): boolean {
  const rest = content(t)
  if (rest.length === 0) return true
  if (rest.some((s) => CONFIRM.has(norm(s.text)))) return true
  const mine = own.filter((s) => !WHO.has(s.role))
  return rest.every((s) => ACK.has(norm(s.text)) || echoes(s, mine))
}

/**
 * Hat die antwortende Station den Teil vorher selbst gesagt? Dann kennt sie den richtigen Wert. Zurück kommt ihr
 * eigener Wortlaut (bzw. der des Teils, wenn ihrer mehr enthält) – oder nichts.
 */
function saidBefore(
  m: ResolvedSegment,
  speaker: string,
  earlier: readonly ResolvedTransmission[],
): ResolvedSegment | null {
  const mine = texts(m)
  const digits = numbers(m.text)
  for (const t of earlier) {
    if (t.you || t.skip || t.speaker !== speaker) continue
    for (const s of content(t)) {
      const said = norm(s.text)
      if (mine.includes(said)) return s
      if (words(said).length >= 2 && mine.some((x) => containsWords(x, said))) return s
      if (mine.some((x) => words(x).length >= 2 && containsWords(said, x))) return m
      if (words(digits).length >= 2 && containsWords(numbers(s.text), digits)) return m
    }
  }
  return null
}

/** Ein Teil der Korrektur: Text und Sprechform übernommen, ohne Bewertungsangaben. */
const part = (s: ResolvedSegment): ResolvedSegment => ({
  text: s.text,
  role: s.role,
  ...(s.spoken ? { spoken: s.spoken } : {}),
})

/** Erklärung unter der Korrektur (nur auf Übungsseiten zu sehen, im Checkride nicht). */
export const CORRECTION_NOTES = catalogLabels<CorrectionKind>({
  continue: 'feedback.correction.continue',
  needles: 'feedback.correction.needles',
  negative: 'feedback.correction.negative',
  'say-again': 'feedback.correction.sayAgain',
})

/** Die Korrektur anstelle der Antwort `reply`. */
export function correctionFor(
  reply: ResolvedTransmission,
  missed: readonly ResolvedSegment[],
  earlier: readonly ResolvedTransmission[],
): Correction {
  const lead: ResolvedSegment[] = []
  for (const s of reply.segments) {
    if (!WHO.has(s.role)) break
    lead.push(part(s))
  }
  const said = reply.segments.map((s) => norm(s.text))
  // „readback correct“ heißt: Die Gegenstelle hat die Werte vorgegeben und kennt sie
  const readback = said.includes('readback correct')
  const known = missed.flatMap((m) => {
    if (!READBACK_ROLES.has(m.role)) return []
    const own = saidBefore(m, reply.speaker, earlier)
    return own ? [part(own)] : readback ? [part(m)] : []
  })
  let kind: CorrectionKind
  let rest: ResolvedSegment[]
  if (said.some((s) => CLEARANCE.has(s))) {
    kind = 'continue'
    rest = [{ text: 'continue', role: 'brevity' }]
  } else if (said.includes('concur')) {
    kind = 'needles'
    rest = [{ text: 'disregard needles', role: 'instruction' }]
  } else if (known.length > 0) {
    kind = 'negative'
    // Der JTAC (FM) korrigiert wie in der CAS-Lektion mit „correction“, die Flugsicherung mit „negative“
    rest = [{ text: reply.radio === 'fm' ? 'correction' : 'negative', role: 'proword' }, ...known]
  } else {
    kind = 'say-again'
    rest = [{ text: 'say again', role: 'proword' }]
  }
  return {
    kind,
    transmission: {
      ...reply,
      mix: undefined,
      segments: [...lead, ...rest],
      note: CORRECTION_NOTES[kind],
    },
  }
}

/**
 * Die Antworten auf einen Funkspruch – so, wie die Gegenstellen sie auf diesen Versuch geben. Ohne Fehler im
 * Pflichtteil kommt dieselbe Liste zurück (gleiches Objekt). Sonst wird die erste Bestätigung zur Korrektur, weitere
 * Bestätigungen (Three, Four …) entfallen; auf Schweigen entfallen alle Bestätigungen. Ab dem nächsten eigenen
 * Funkspruch bleibt alles, wie es ist – das ist schon die Antwort darauf.
 *
 * `earlier`: was vorher auf der Frequenz zu hören war – daran erkennt die Gegenstelle einen falschen Readback.
 */
export function repliesTo(
  own: ResolvedTransmission,
  call: CallOutcome | undefined,
  replies: readonly ResolvedTransmission[],
  earlier: readonly ResolvedTransmission[],
): readonly ResolvedTransmission[] {
  if (!call || replies.length === 0) return replies
  const missed = missedParts(own.segments, call)
  if (missed.length === 0) return replies
  const out: ResolvedTransmission[] = []
  let corrected = false
  let changed = false
  let answered = false
  for (const r of replies) {
    answered ||= r.you
    if (answered || r.skip || !confirms(r, own.segments)) {
      out.push(r)
      continue
    }
    changed = true
    if (call.silent || corrected) continue
    out.push(correctionFor(r, missed, earlier).transmission)
    corrected = true
  }
  return changed ? out : replies
}

/** Steht diese Antwort so nicht im Inhalt – ist sie also eine Korrektur? */
export const isCorrection = (t: ResolvedTransmission, original: readonly ResolvedTransmission[]) =>
  !t.you && !original.includes(t)
