/**
 * Veröffentlichte IDs: Fortschritt, Wiederholungskarten, „Zum Nacharbeiten“, Abzeichen und Profil speichern Verweise auf
 * Module, Lektionen, Übungen, Ränge (Checkrides), Abzeichen, Hangar-Karten, Flugzeuge und Szenarien. Eine ID, die mit
 * einem Release draußen war, darf deshalb nicht einfach verschwinden.
 *
 * - `released-ids.json` sammelt alle IDs, die je veröffentlicht wurden (nur dazu, nie weg). Fortgeschrieben wird er beim
 *   Release mit `npx tsx scripts/released-ids.ts` (siehe docs/desktop-app.md, Ablauf für eine neue Version).
 * - Fehlt eine davon in den Inhalten, muss sie umbenannt sein (Übungen: `RENAMED_DRILLS` unten, gespeicherte Verweise
 *   ziehen dann um) oder unter `retired` im Schnappschuss stehen – mit Grund, z. B. welche Migration die alten Einträge
 *   übernimmt. Geprüft in released-ids.test.ts.
 */
import type { ContentIndex } from './content/index'

export const ID_KINDS = [
  'modules',
  'lessons',
  'drills',
  'ranks',
  'achievements',
  'hangar',
  'aircraft',
  'scenarios',
] as const
export type IdKind = (typeof ID_KINDS)[number]

export interface ReleasedIds {
  /** Zur Orientierung: wofür die Datei da ist und wie sie fortgeschrieben wird. */
  about: string
  /** Letztes Release, dessen IDs eingetragen sind. */
  release: string
  /** Alle je veröffentlichten IDs je Art, sortiert. */
  ids: Record<IdKind, string[]>
  /** IDs ohne Nachfolger, die es nicht mehr gibt: ID → Grund. */
  retired: Partial<Record<IdKind, Record<string, string>>>
}

/**
 * Veröffentlichte Übungen mit neuer ID (alt → neu). Gespeicherte Verweise ziehen beim Laden auf die neue ID um
 * (Wiederholungskarten, „Zum Nacharbeiten“, Merk-Übungen; `sanitizePersisted` in src/state/persisted.ts).
 *
 * Regeln (geprüft in released-ids.test.ts gegen den Schnappschuss released-ids.json):
 * - Das Ziel gibt es in den Inhalten, die alte ID nicht mehr – sie wird nie wieder vergeben.
 * - Ketten auflösen: Wird ein Ziel später selbst umbenannt, zeigen alle alten IDs direkt auf die neueste.
 * - Erst reine Umbenennungen (gleiche Aufgabe), danach Nachfolger (gleicher Funkspruch in anderer Form) – bei zwei
 *   alten IDs mit demselben Ziel gewinnt die erste.
 */
export const RENAMED_DRILLS: Readonly<Record<string, string>> = {
  // 0.3.0: Bullseye-Lektion m2-l10
  'm2-l8-x-ruler-west': 'm2-l10-x-ruler-west',
  'm2-l8-ruler-variation': 'm2-l10-ruler-variation',
  // 0.4.0: Prüfungsfragen in die Module, die die Lektion heute prüfen
  'm1-l1-x-reply': 'g2-radio-check-x-reply',
  'm1-l1-x-call-radio-check': 'g2-radio-check-x-call-radio-check',
  'm2-l5-x-listen-send': 'g4-cockpit-funk-x-listen-send',
  'm2-l5-x-match-intercom': 'g4-cockpit-funk-x-match-intercom',
  'm2-l5-x-bms-wingman': 'g4-cockpit-funk-x-bms-wingman',
  'm3-l7-x-parts': 'm1-l1-x-parts',
  'm1-l3-north': 'm2-l8-x-north',
  'm1-l3-angels-meaning': 'm5-l1-x-angels-meaning',
  'm1-l3-time': 'm4-l2-x-time',
  'm1-l3-anatomy-altimeter': 'm1-l6-x-anatomy-altimeter',
  // 0.5.0: Lehrplan nach Flugschul-Logik
  'm1-l7-x-am-fm': 'g4-physik-x-am-fm',
  'm3-l3-x-clearance-readback': 'g5-freigabe-x-clearance-readback',
  'm4-l7-x-lost-order': 'g5-lost-wingman-x-lost-order',
  'm4-l7-x-lead-values': 'g5-lost-wingman-x-lead-values',
  'm2-l7-match-parts': 'g5-anflugkarte-x-match-parts',
  'm2-l7-msa': 'g5-anflugkarte-x-msa',
  'm3-l3-clearance-items': 'g5-freigabe-x-clearance-items',
  'm3-l5-interval': 'g4-boden-x-interval',
  'm3-l5-ack-clearance': 'g4-boden-x-ack-clearance',
  'm3-l6-formation-squawk': 'g4-boden-x-formation-squawk',
  // 0.6.0: Pflichtfragen der Modulprüfungen (`<lektion>-pflicht-…`)
  'e2-commit-x-self': 'e2-commit-pflicht-commit',
  'e2-targeting-x-bulls': 'e2-targeting-pflicht-targeted',
  'e2-fox-x-call': 'e2-fox-pflicht-fox',
  'e2-defensiv-x-break': 'e2-defensiv-pflicht-break',
  'e2-wvr-x-supporting': 'e2-wvr-pflicht-supporting',
  'e2-ergebnis-x-bingo': 'e2-ergebnis-pflicht-bugout',
  'm1-l1-x-call-taxi': 'm1-l1-pflicht-taxi',
  'g1-runde-x-call-remain': 'g1-runde-pflicht-departing',
  'm3-l7-x-call-final': 'm3-l7-pflicht-final',
  'g1-einflug-x-call-entering': 'g1-einflug-pflicht-entering',
  'g2-ankunft-x-initial': 'g2-ankunft-pflicht-initial',
  'g2-ankunft-x-cleared': 'g2-ankunft-pflicht-landing',
  'g3-funkausfall-x-blind': 'g3-funkausfall-pflicht-blind',
  'g3-notlandung-x-mayday': 'g3-notlandung-pflicht-straight-in',
  'g3-helfen-x-pass-on': 'g3-helfen-pflicht-relay',
  'g3-notruf-x-call-mayday': 'g3-notruf-pflicht-mayday',
  'g3-verirrt-x-call-pan': 'g3-verirrt-pflicht-pan',
  'g5-freigabe-x-expect-readback': 'g5-freigabe-pflicht-readback',
  'g5-abflug-x-vector-readback': 'g5-abflug-pflicht-vector',
  'g5-center-x-checkin': 'g5-center-pflicht-checkin',
  'g5-anflug-x-cleared-readback': 'g5-anflug-pflicht-cleared',
  'g5-lost-comms-x-missed-request': 'g5-lost-comms-pflicht-missed',
  'gm-mission-x-checkout': 'gm-mission-pflicht-checkout',
  'gm-mission-x-checkin': 'gm-mission-pflicht-checkin',
  'm1-l4-x-call-taxi': 'm1-l4-pflicht-taxi',
  'm1-l6-x-call-taxi-readback': 'm1-l6-pflicht-taxi-hold-short',
  'm2-l2-x-call-push': 'm2-l2-pflicht-push',
  'm2-l3-x-call-guard-reply': 'm2-l3-pflicht-guard-reply',
  'm2-l10-x-call-posit': 'm2-l10-pflicht-posit',
  'm3-l5-x-lineup-readback': 'm3-l5-pflicht-line-up',
  'm3-l5-x-takeoff-readback': 'm3-l5-pflicht-takeoff',
  'm4-l1-x-ack-four': 'm4-l1-pflicht-ack',
  'm4-l4-x-state-call': 'm4-l4-pflicht-state',
  'm5-l3-x-call-bogey-group': 'm5-l3-pflicht-bogey-dope',
  'm5-l5-x-call-declare': 'm5-l5-pflicht-declare',
  'z-crew-wer-spricht-x-split': 'z-crew-wer-spricht-pflicht-split',
  'z-crew-disziplin-x-goahead': 'z-crew-disziplin-pflicht-goahead',
  'z-crew-checklisten-x-seats': 'z-crew-checklisten-pflicht-seats',
  'z-crew-callouts-x-readback': 'z-crew-callouts-pflicht-readback',
  'z-tanker-rendezvous-x-checkin': 'z-tanker-rendezvous-pflicht-checkin',
  'z-tanker-boom-x-ready': 'z-tanker-boom-pflicht-ready',
  'z-tanker-korb-x-astern': 'z-tanker-korb-pflicht-astern',
  'z-tanker-emcon-x-breakaway': 'z-tanker-emcon-pflicht-breakaway',
  'z-tanker-track-x-arip': 'z-tanker-track-pflicht-arip',
  'z-traeger-deck-x-departure': 'z-traeger-deck-pflicht-departure',
  'z-traeger-marshal-x-checkin': 'z-traeger-marshal-pflicht-checkin',
  'z-traeger-case1-x-ball': 'z-traeger-case1-pflicht-ball',
  'z-traeger-case3-x-commencing': 'z-traeger-case3-pflicht-commencing',
  'z-traeger-lso-x-bingo': 'z-traeger-lso-pflicht-bingo',
  // 0.6.0: geteilte Lektionen – die Prüfungsfragen gehören zur neuen Lektion
  'm1-l2-x-hold-line': 'g1-rollen-x-hold-line',
  'm1-l2-x-cloze-taxi': 'g1-rollen-x-cloze-taxi',
  'g1-einflug-x-roger': 'g1-verkehr-x-roger',
  'm1-l6-x-reply': 'g2-radio-check-x-reply',
  'm1-l6-x-call-radio-check': 'g2-radio-check-x-call-radio-check',
  'm1-l6-x-input-readability': 'g2-radio-check-x-input-readability',
  'm1-l6-match-readability': 'g2-radio-check-match-readability',
  'm1-l6-five-by-five': 'g2-radio-check-five-by-five',
  'm2-l1-x-listen-send': 'g4-cockpit-funk-x-listen-send',
  'm2-l1-x-match-intercom': 'g4-cockpit-funk-x-match-intercom',
  'm2-l1-x-bms-wingman': 'g4-cockpit-funk-x-bms-wingman',
  'g3-funkausfall-x-flashing-red': 'g3-lichtzeichen-x-flashing-red',
  'g3-funkausfall-x-taxi': 'g3-lichtzeichen-x-taxi',
  'g3-funkausfall-x-ack-night': 'g3-lichtzeichen-x-ack-night',
  // Nachfolger: gleicher Funkspruch in anderer Form
  'm3-l7-x-cloze-taxi': 'g1-rollen-x-cloze-taxi', // 0.4.0: Lückentext mit Abstellplatz
  'm3-l1-x-build-initial': 'm3-l1-x-call-startup', // 0.6.0: tippen statt bauen
  'z-tanker-boom-x-breakaway': 'z-tanker-emcon-pflicht-breakaway', // 0.6.0: Breakaway nur noch unter EMCON
}

const sorted = (ids: Iterable<string>) => [...new Set(ids)].sort()

/** Alle IDs der aktuellen Inhalte je Art, sortiert. */
export function collectIds(index: ContentIndex): Record<IdKind, string[]> {
  return {
    modules: sorted(index.modules.keys()),
    lessons: sorted(index.lessons.keys()),
    drills: sorted(index.drills.keys()),
    ranks: sorted(index.curriculum.ranks.map((r) => r.id)),
    achievements: sorted(index.achievements.map((a) => a.id)),
    hangar: sorted(index.hangar.keys()),
    aircraft: sorted(index.aircraftTypes.map((a) => a.id)),
    scenarios: sorted(index.scenarios.keys()),
  }
}

/** Schnappschuss um die IDs eines Releases ergänzen: Vorhandene bleiben, neue kommen dazu. */
export function addRelease(
  snapshot: ReleasedIds,
  current: Record<IdKind, string[]>,
  release: string,
): ReleasedIds {
  const ids = Object.fromEntries(
    ID_KINDS.map((k) => [k, sorted([...(snapshot.ids[k] ?? []), ...current[k]])]),
  ) as Record<IdKind, string[]>
  return { ...snapshot, release, ids }
}

/**
 * Veröffentlichte IDs, die in den Inhalten fehlen und weder umbenannt (`renamed`, nur Übungen) noch ausgemustert sind –
 * jede davon würde gespeicherte Verweise ins Leere zeigen lassen.
 */
export function missingReleasedIds(
  snapshot: ReleasedIds,
  current: Record<IdKind, string[]>,
  renamed: Readonly<Record<string, string>>,
): { kind: IdKind; id: string }[] {
  return ID_KINDS.flatMap((kind) => {
    const now = new Set(current[kind])
    const retired = snapshot.retired[kind] ?? {}
    return (snapshot.ids[kind] ?? [])
      .filter(
        (id) =>
          !now.has(id) &&
          !Object.hasOwn(retired, id) &&
          !(kind === 'drills' && Object.hasOwn(renamed, id)),
      )
      .map((id) => ({ kind, id }))
  })
}
