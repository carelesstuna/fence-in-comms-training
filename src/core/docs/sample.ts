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
 *
 * Würfelpools (Aufträge, Codenamen, Tanker), Titel und Erklärungen stehen in content/pools/sample-docs.yaml (Index:
 * `sampleDocs`); hier stehen Aufbau, Labels und Zahlen der Dokumente.
 */
import type { VarSpec } from '../content/schema'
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
  const pools = env.content.sampleDocs
  if (!pools)
    throw new Error('Musterdokumente: content/pools/sample-docs.yaml fehlt im Inhaltsindex')
  const v = resolveVars(specs, env)
  const { rng, self, content } = env
  const flightName = `${self.name} ${self.flight}`
  const acId = field(v.ac, 'id')?.text
  const role = content.aircraftTypes.find((a) => a.id === acId)?.role ?? 'multirole'
  const code = rng.pick(pools.roleMissions[role] ?? pools.roleMissions.multirole)
  const mission = { code, meaning: pools.missions[code] ?? code }
  const count = rng.pick([2, 2, 4])
  const missionNo = rng.int(1000, 9899)
  const takeoff = rng.int(6 * 60, 15 * 60) - (rng.int(0, 11) % 12) * 5
  const onStation = takeoff + rng.int(4, 8) * 5
  const offStation = onStation + rng.pick([45, 60, 75])
  const bullseye = rng.pick(pools.bullseyeNames)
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
  const chan = (st: { channel: string; freq: string }) =>
    st.channel === '–' ? st.freq : `Ch ${st.channel}`

  switch (kind) {
    case 'frag': {
      const doc = pools.docs.frag
      const h = doc.hints
      const target =
        mission.code === 'CAS'
          ? {
              label: 'Target/Area',
              value: `JTAC ${v.jtac.text}, Bullseye ${capBrg}/${capDist}`,
              hint: h.targetCas,
            }
          : mission.code === 'DCA'
            ? { label: 'CAP', value: `Bullseye ${capBrg}/${capDist}`, hint: h.cap }
            : { label: 'Target/Area', value: `Bullseye ${capBrg}/${capDist}`, hint: h.target }
      const onStationMission = mission.code === 'DCA' || mission.code === 'CAS'
      return {
        kind,
        title: doc.title,
        tag: 'Frag – ATO line',
        header: `ATO · Mission ${missionNo}`,
        rows: [
          { label: 'Mission', value: String(missionNo), hint: h.mission },
          { label: 'Callsign', value: flightName.toUpperCase(), hint: h.callsign },
          { label: 'Number/Type', value: `${count} × ${v.ac.text}`, hint: h.numberType },
          {
            label: 'Tasking',
            value: mission.code,
            hint: h.tasking.replace('{meaning}', () => mission.meaning),
          },
          { label: 'Base', value: v.af.text, hint: h.base },
          { label: 'Takeoff', value: zulu(takeoff), hint: h.takeoff },
          {
            label: onStationMission ? 'On station' : 'TOT',
            value: onStationMission ? `${zulu(onStation)}–${zulu(offStation)}` : zulu(onStation),
            hint: onStationMission ? h.onStation : h.tot,
          },
          target,
          {
            label: 'Tanker',
            value: `${v.tanker.text}, Bullseye ${tankBrg}/${rng.int(30, 80)}, FL ${tankFl}`,
            hint: h.tanker,
          },
          { label: 'Control', value: `${v.awacs.text}, ${chan(aw)}`, hint: h.control },
          { label: 'IFF', value: `Mode 3 ${v.sq.text}`, hint: h.iff },
        ],
      }
    }
    case 'commcard': {
      const order = [
        'atis',
        'ground',
        'tower',
        'departure',
        'awacs',
        'strike',
        'tanker',
        'flight',
        'approach',
        'guard',
      ]
      return {
        kind,
        title: pools.docs.commcard.title,
        tag: 'Comm Card',
        header: `${flightName.toUpperCase()} · ${v.af.text}`,
        rows: [],
        stations: order.map((k) => station(cp, k)),
      }
    }
    case 'spins': {
      const doc = pools.docs.spins
      const h = doc.hints
      return {
        kind,
        title: doc.title,
        tag: 'SPINS – extract',
        header: `Special Instructions · effective ${zulu(takeoff - 120)}`,
        rows: [
          { label: 'Bullseye', value: bullseye, hint: h.bullseye },
          {
            label: 'Check-in',
            value: `${v.awacs.text}, ${chan(aw)} – mission no., callsign, number/type, altitude, tasking; “as fragged” if no changes`,
            hint: h.checkIn,
          },
          {
            label: 'Fence in',
            value: `${rng.pick(pools.fenceLines)} – FENCE check`,
            hint: h.fenceIn,
          },
          {
            label: 'Abort',
            value: `Code word ${rng.pick(pools.abortWords)} – all flights abort`,
            hint: h.abort,
          },
          { label: 'Guard', value: '243.0 – emergencies only', hint: h.guard },
          { label: 'Tanker', value: `${v.tanker.text}, ${chan(tk)}`, hint: h.tanker },
        ],
      }
    }
    case 'tanker': {
      // Betankungsart nach dem Profil: nur Boom- bzw. nur Sonden-Flugzeuge → diese Art, sonst gewürfelt
      const kinds = [
        ...new Set(
          (env.aircraft ?? [])
            .map((id) => content.aircraftTypes.find((a) => a.id === id)?.refuel)
            .filter((k) => k !== undefined),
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
      const doc = pools.docs.tanker
      const h = doc.hints
      return {
        kind,
        title: doc.title,
        tag: 'Tanker Card',
        header: `Air Refueling · ${flightName.toUpperCase()}`,
        rows: [
          { label: 'Tanker', value: `${v.tanker.text.toUpperCase()} ${tkNo}`, hint: h.tanker },
          {
            label: 'Type',
            value: rng.pick(pools.tankers[method]),
            hint: method === 'boom' ? h.typeBoom : h.typeProbe,
          },
          { label: 'Track', value: `AR ${rng.int(100, 699)}`, hint: h.track },
          { label: 'ARIP', value: `Bullseye ${arip.brg}/${arip.dist}`, hint: h.arip },
          { label: 'ARCP', value: `Bullseye ${tankBrg}/${rng.int(20, 40)}`, hint: h.arcp },
          { label: 'ARCT', value: zulu(arct), hint: h.arct },
          {
            label: 'Altitude',
            value: `FL ${arFl} (block FL ${arFl - 10}–${arFl + 10})`,
            hint: h.altitude,
          },
          {
            label: 'Offload',
            value: `${offload.toFixed(1)} per aircraft (thousand lb)`,
            hint: h.offload,
          },
          {
            label: 'Freq',
            value: tk.channel === '–' ? tk.freq : `Ch ${tk.channel} · ${tk.freq}`,
            hint: h.freq,
          },
          { label: 'A/A TACAN', value: `${tacan}Y`, hint: h.tacan },
          { label: 'EMCON', value: rng.pick(['Option 1', 'Option 2']), hint: h.emcon },
        ],
      }
    }
    case 'sop': {
      const doc = pools.docs.sop
      const h = doc.hints
      return {
        kind,
        title: doc.title,
        tag: 'SOP – extract',
        header: `Standard Operating Procedures · ${v.af.text}`,
        rows: [
          { label: 'Intra-flight', value: `Ch ${fl.channel} (${fl.freq})`, hint: h.intraFlight },
          {
            label: 'Check',
            value: `“${flightName.toUpperCase()}, check” after each push – reply with position number only`,
            hint: h.check,
          },
          { label: 'Comm', value: 'Lead talks for the flight, wingmen monitor', hint: h.comm },
          {
            label: 'Fuel',
            value: `Joker ${fuel(joker)}, Bingo ${fuel(bingo)} (thousand lb)`,
            hint: h.fuel,
          },
          {
            label: 'NORDO',
            value: 'Squawk 7600, visual signals, mission terminates, lead takes flight home',
            hint: h.nordo,
          },
        ],
      }
    }
  }
}
