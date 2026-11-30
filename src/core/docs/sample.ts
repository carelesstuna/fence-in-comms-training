/**
 * Musterdokumente (::muster{doc=…}): gewürfelte Beispiele für Unterlagen, die in den Lektionen erklärt werden –
 * die eigene Zeile aus der ATO („Frag“), die Comm Card, ein Auszug aus den SPINS und aus einer SOP sowie die Tankerkarte
 * aus dem Briefing (Modul Z3).
 *
 * Alles passt zum Durchlauf: eigenes Rufzeichen, Startplatz, Comm Plan und Rufzeichen von AWACS und Tanker kommen
 * aus denselben Würfeln wie in den Übungen. Es sind Lernbeispiele, keine Nachbildung echter Formulare.
 *
 * Das Dokument selbst ist englisch wie echte Unterlagen: Kopf (header), Art oben rechts (tag), Labels und Werte,
 * Zahlen im englischen Format (4.5, 1,000 ft). Deutsch bleiben der Titel (Bildunterschrift der App) und die Erklärung je
 * Zeile (hint) – was Lehrstoff ist, steht dort und nicht im Wert.
 */
import type { AircraftType, VarSpec } from '../content/schema'
import { resolveVars, type ResolveEnv } from '../random/vars'
import type { Value } from '../random/template'

import type { SampleDocKind } from './kinds'
export { SAMPLE_DOCS, type SampleDocKind } from './kinds'

export interface SampleDocRow {
  label: string
  value: string
  /** Was der Eintrag bedeutet (Erklärung für Anfänger). */
  hint?: string
}

export interface SampleDoc {
  kind: SampleDocKind
  /** Deutscher Titel für die Bildunterschrift der App (nicht Teil des Dokuments). */
  title: string
  /** Kopfzeile des Dokuments, z. B. Missionsnummer oder Einheit (englisch). */
  header: string
  /** Art des Dokuments oben rechts auf der Karte, englisch (z. B. „Frag – ATO line“). */
  tag: string
  rows: SampleDocRow[]
  /** Comm Card: Stationen in Reihenfolge. */
  stations?: { name: string; channel: string; freq: string }[]
}

const MISSIONS: Record<AircraftType['role'], { code: string; meaning: string }[]> = {
  fighter: [
    { code: 'DCA', meaning: 'Defensive Counter Air – eigenen Luftraum verteidigen (CAP)' },
    { code: 'SWEEP', meaning: 'Luftraum vor einem Angriff von gegnerischen Jägern freikämpfen' },
  ],
  multirole: [
    { code: 'DCA', meaning: 'Defensive Counter Air – eigenen Luftraum verteidigen (CAP)' },
    { code: 'CAS', meaning: 'Close Air Support – Luftnahunterstützung für Bodentruppen mit einem JTAC' },
    { code: 'SEAD', meaning: 'Suppression of Enemy Air Defenses – Flugabwehr niederhalten' },
  ],
  attack: [
    { code: 'CAS', meaning: 'Close Air Support – Luftnahunterstützung für Bodentruppen mit einem JTAC' },
    { code: 'AI', meaning: 'Air Interdiction – Nachschub und Reserven hinter der Front angreifen' },
  ],
  helicopter: [{ code: 'CAS', meaning: 'Close Air Support – Luftnahunterstützung für Bodentruppen mit einem JTAC' }],
  trainer: [{ code: 'TRNG', meaning: 'Übungsflug' }],
  transport: [{ code: 'AIRLIFT', meaning: 'Lufttransport' }],
  bomber: [{ code: 'STRIKE', meaning: 'Angriff auf ein festes Ziel' }],
}

/** Codenamen für den Bullseye-Bezugspunkt (frei erfunden, wie in Missionsunterlagen üblich). */
const BULLSEYE_NAMES = ['BULLDOG', 'ANVIL', 'MAGNUM', 'SHOTGUN', 'TOMAHAWK', 'GRANITE']
const ABORT_WORDS = ['BLUEBIRD', 'CHAMPAGNE', 'DIAMOND', 'SNOWFALL']

/**
 * Tanker für die Tankerkarte, je Betankungsart. Muster aus DCS und Falcon BMS (BMS Training Manual 4D.5: KC-135, KC-10,
 * KC-130 auch mit Korb). Auf der Karte englisch wie eine echte Tanker Card: drogue = Korb, pod = Behälter unter dem Flügel.
 */
const TANKERS = {
  boom: ['KC-135 · Boom', 'KC-10 · Boom'],
  probe: ['KC-130 · drogue, one pod under each wing', 'KC-135 · drogue on the boom (BDA)'],
} as const

const pad = (n: number, len = 2) => String(n).padStart(len, '0')
const zulu = (minutes: number) => `${pad(Math.floor(minutes / 60) % 24)}${pad(minutes % 60)}Z`
const field = (v: Value | undefined, key: string): Value | undefined => v?.fields?.[key]

function station(cp: Value, key: string) {
  const s = field(cp, key)
  return {
    name: field(s, 'name')?.text ?? key,
    channel: field(s, 'channel')?.text ?? '–',
    freq: field(s, 'freq')?.text ?? '–',
  }
}

export function buildSampleDoc(kind: SampleDocKind, env: ResolveEnv): SampleDoc {
  const specs: Record<string, VarSpec> = {
    af: { pool: 'airfields' },
    cp: { commplan: true, airfield: 'af' },
    // ATO, SPINS und Comm Card gehören zu heutigen Einsätzen – keine Warbirds oder MiG-15 auf der Frag-Zeile
    ac: { pool: 'aircraft', where: { era: 'modern' } },
    awacs: { pool: 'callsigns.awacs' },
    tanker: { pool: 'callsigns.tanker' },
    jtac: { pool: 'callsigns.jtac' },
    sq: { number: 'squawk' },
  }
  const v = resolveVars(specs, env)
  const { rng, self, content } = env
  const flightName = `${self.name} ${self.flight}`
  const acId = field(v.ac, 'id')?.text
  const role = content.aircraftTypes.find((a) => a.id === acId)?.role ?? 'multirole'
  const mission = rng.pick(MISSIONS[role] ?? MISSIONS.multirole)
  const count = rng.pick([2, 2, 4])
  const missionNo = rng.int(1000, 9899)
  const takeoff = rng.int(6 * 60, 15 * 60) - (rng.int(0, 11) % 12) * 5
  const onStation = takeoff + rng.int(4, 8) * 5
  const offStation = onStation + rng.pick([45, 60, 75])
  const bullseye = rng.pick(BULLSEYE_NAMES)
  const cp = v.cp
  const aw = station(cp, 'awacs')
  const tk = station(cp, 'tanker')
  const fl = station(cp, 'flight')
  const bearing = (n: number) => pad(n, 3)
  const capBrg = bearing(rng.int(0, 35) * 10)
  const capDist = rng.int(20, 60)
  const tankBrg = bearing(rng.int(0, 35) * 10)
  const tankFl = rng.pick([180, 200, 220, 240])
  const joker = rng.pick([4.0, 4.5, 5.0])
  const bingo = joker - 1
  const fuel = (n: number) => n.toFixed(1)
  const chan = (st: { channel: string; freq: string }) => (st.channel === '–' ? st.freq : `Ch ${st.channel}`)

  switch (kind) {
    case 'frag': {
      const target =
        mission.code === 'CAS'
          ? { label: 'Target/Area', value: `JTAC ${v.jtac.text}, Bullseye ${capBrg}/${capDist}`, hint: 'Wer dich am Boden einweist, und wo: Peilung und Entfernung vom Bullseye, dem Bezugspunkt der Mission (Modul E1, Lektion 3)' }
          : mission.code === 'DCA'
            ? { label: 'CAP', value: `Bullseye ${capBrg}/${capDist}`, hint: 'Wo du kreist und den Luftraum sicherst (CAP, Combat Air Patrol): Peilung und Entfernung vom Bullseye, dem Bezugspunkt der Mission (Modul E1, Lektion 3)' }
            : { label: 'Target/Area', value: `Bullseye ${capBrg}/${capDist}`, hint: 'Wohin der Auftrag führt, Ziel bzw. Zielraum: Peilung und Entfernung vom Bullseye, dem Bezugspunkt der Mission (Modul E1, Lektion 3)' }
      const onStationMission = mission.code === 'DCA' || mission.code === 'CAS'
      return {
        kind,
        title: 'Frag – deine Zeile aus der ATO',
        tag: 'Frag – ATO line',
        header: `ATO · Mission ${missionNo}`,
        rows: [
          { label: 'Mission', value: String(missionNo), hint: 'Missionsnummer, nennst du beim Check-in' },
          { label: 'Callsign', value: flightName.toUpperCase(), hint: 'Dein Flight-Rufzeichen für den ganzen Einsatz' },
          { label: 'Number/Type', value: `${count} × ${v.ac.text}`, hint: 'Wie viele Flugzeuge, welches Muster' },
          { label: 'Tasking', value: mission.code, hint: `Auftrag: ${mission.meaning}` },
          { label: 'Base', value: v.af.text, hint: 'Startplatz – von hier startest du' },
          { label: 'Takeoff', value: zulu(takeoff), hint: 'Startzeit in Zulu (UTC) – die „fragged“ Startzeit' },
          { label: onStationMission ? 'On station' : 'TOT', value: onStationMission ? `${zulu(onStation)}–${zulu(offStation)}` : zulu(onStation), hint: onStationMission ? 'Von wann bis wann du dort sein sollst' : 'Time on Target: wann die Waffen das Ziel treffen' },
          target,
          { label: 'Tanker', value: `${v.tanker.text}, Bullseye ${tankBrg}/${rng.int(30, 80)}, FL ${tankFl}`, hint: 'Wo du nachtanken kannst' },
          { label: 'Control', value: `${v.awacs.text}, ${chan(aw)}`, hint: 'Der AWACS, bei dem du dich anmeldest, mit Kanal (Ch)' },
          { label: 'IFF', value: `Mode 3 ${v.sq.text}`, hint: 'Code für den Transponder (squawk)' },
        ],
      }
    }
    case 'commcard': {
      const order = ['atis', 'ground', 'tower', 'departure', 'awacs', 'strike', 'tanker', 'flight', 'approach', 'guard']
      return {
        kind,
        title: 'Comm Card',
        tag: 'Comm Card',
        header: `${flightName.toUpperCase()} · ${v.af.text}`,
        rows: [],
        stations: order.map((k) => station(cp, k)),
      }
    }
    case 'spins':
      return {
        kind,
        title: 'SPINS – Auszug',
        tag: 'SPINS – extract',
        header: `Special Instructions · effective ${zulu(takeoff - 120)}`,
        rows: [
          { label: 'Bullseye', value: bullseye, hint: 'Codename des Bezugspunkts für alle Positionsangaben' },
          { label: 'Check-in', value: `${v.awacs.text}, ${chan(aw)} – mission no., callsign, number/type, altitude, tasking; “as fragged” if no changes`, hint: 'Wie und wo du dich anmeldest: Missionsnummer, Rufzeichen, Anzahl und Muster, Höhe, Auftrag. „As fragged“ heißt: alles wie geplant' },
          { label: 'Fence in', value: `${rng.pick(['PHASE LINE RED', 'PHASE LINE AXE', 'LINE ALPHA'])} – FENCE check`, hint: 'Ab wo du in den Einsatzraum einfliegst. An dieser Linie gehst du die Checkliste FENCE durch: Waffen und Treibstoff, Emitter und IFF, Navigation, Chaff/Flare, Master Arm (Modul E1)' },
          { label: 'Abort', value: `Code word ${rng.pick(ABORT_WORDS)} – all flights abort`, hint: 'Gemeinsames Codewort für den Abbruch: Wer es hört, bricht den Auftrag ab' },
          { label: 'Guard', value: '243.0 – emergencies only', hint: 'Die Notfrequenz ist nur für Notfälle und Notrufe da' },
          { label: 'Tanker', value: `${v.tanker.text}, ${chan(tk)}`, hint: 'Rufzeichen und Kanal des Tankers' },
        ],
      }
    case 'tanker': {
      // Betankungsart nach dem Profil: nur Boom- bzw. nur Sonden-Flugzeuge → diese Art, sonst gewürfelt
      const kinds = [
        ...new Set(
          (env.aircraft ?? [])
            .map((id) => content.aircraftTypes.find((a) => a.id === id)?.refuel)
            .filter((k): k is keyof typeof TANKERS => k !== undefined),
        ),
      ]
      const method = kinds.length === 1 ? kinds[0] : rng.pick(['boom', 'probe'] as const)
      const tkNo = `${rng.int(1, 4)}-1`
      const arFl = rng.int(20, 26) * 10
      const arct = onStation - rng.int(2, 6) * 5
      const tacan = rng.int(30, 63)
      const arip = { brg: bearing(rng.int(0, 35) * 10), dist: rng.int(40, 90) }
      const offload = rng.pick([3.0, 3.5, 4.0, 4.5, 5.0])
      // Die Karte selbst ist englisch (wie eine echte Tanker Card), die Erklärungen je Zeile bleiben deutsch
      return {
        kind,
        title: 'Tankerkarte – Auszug aus dem Briefing',
        tag: 'Tanker Card',
        header: `Air Refueling · ${flightName.toUpperCase()}`,
        rows: [
          { label: 'Tanker', value: `${v.tanker.text.toUpperCase()} ${tkNo}`, hint: 'Rufzeichen des Tankers – damit rufst du ihn' },
          { label: 'Type', value: rng.pick(TANKERS[method]), hint: method === 'boom' ? 'Muster und Betankungsart. Am Boom: Der Boomer steuert den Ausleger, du hältst die Position' : 'Muster und Betankungsart. Am Korb (drogue): Du fliegst deine Sonde selbst in den Korb' },
          { label: 'Track', value: `AR ${rng.int(100, 699)}`, hint: 'Name der Tankerstrecke (Track oder Anchor)' },
          { label: 'ARIP', value: `Bullseye ${arip.brg}/${arip.dist}`, hint: 'Einstiegspunkt der Strecke für dich als Receiver' },
          { label: 'ARCP', value: `Bullseye ${tankBrg}/${rng.int(20, 40)}`, hint: 'Hier wartet der Tanker, hier trefft ihr euch' },
          { label: 'ARCT', value: zulu(arct), hint: 'Geplante Zeit am ARCP – dein Termin' },
          { label: 'Altitude', value: `FL ${arFl} (block FL ${arFl - 10}–${arFl + 10})`, hint: 'Höhe des Tankers. Bis du ihn siehst, bleibst du 1.000 ft darunter' },
          { label: 'Offload', value: `${offload.toFixed(1)} per aircraft (thousand lb)`, hint: 'So viel Treibstoff bekommt jeder (in Tausend Pfund)' },
          { label: 'Freq', value: tk.channel === '–' ? tk.freq : `Ch ${tk.channel} · ${tk.freq}`, hint: 'Tankerfrequenz – darauf rufst du den Tanker' },
          { label: 'A/A TACAN', value: `${tacan}Y`, hint: 'Luft-Luft-TACAN: zeigt dir die Entfernung zum Tanker' },
          { label: 'EMCON', value: rng.pick(['Option 1', 'Option 2']), hint: 'Was gefunkt wird – Option 2 ist der Normalfall (Modul Z3, Lektion 4)' },
        ],
      }
    }
    case 'sop':
      return {
        kind,
        title: 'SOP – Auszug',
        tag: 'SOP – extract',
        header: `Standard Operating Procedures · ${v.af.text}`,
        rows: [
          { label: 'Intra-flight', value: `Ch ${fl.channel} (${fl.freq})`, hint: 'Frequenz für den eigenen Flight' },
          { label: 'Check', value: `“${flightName.toUpperCase()}, check” after each push – reply with position number only`, hint: 'Kommen alle mit? Nach jedem Kanalwechsel fragt der Lead ab, jeder antwortet nur mit seiner Nummer (Modul 4)' },
          { label: 'Comm', value: 'Lead talks for the flight, wingmen monitor', hint: 'Wer funkt: Der Lead spricht für den Flight, die anderen hören mit' },
          { label: 'Fuel', value: `Joker ${fuel(joker)}, Bingo ${fuel(bingo)} (thousand lb)`, hint: 'Ab wann umkehren – Werte in Tausend Pfund (Modul 4)' },
          { label: 'NORDO', value: 'Squawk 7600, visual signals, mission terminates, lead takes flight home', hint: 'Was bei Funkausfall gilt: Transponder 7600, im Verband Sichtzeichen geben, die Mission endet, der Lead führt zum Platz (Modul 4)' },
        ],
      }
  }
}
