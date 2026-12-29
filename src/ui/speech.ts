/**
 * Kontext für die Hinweise der Spracherkennung: Modul, Stationen auf der Frequenz und Platz der Übung – nie die Lösung.
 */
import type { ResolvedExchange, ResolvedScenario } from '../core/drills/types'
import { hintStations, moduleOf, placeNames, type HintContext } from '../core/speech/hints'
import { content } from './run'

/**
 * Für eine Übung mit Funkspruch: die anderen Sprecher des Austauschs und der Platz aus dem Ort der Übung. Bei einer
 * Selbstansage („Seosan Traffic …“) funkt sonst niemand, und der Platzname fehlte im Prompt. `self` ist das eigene
 * Rufzeichen der Übung (Rahmenleiste) – es steht im Prompt hinter den Stationen.
 */
export function hintContextForExchange(x: ResolvedExchange, self?: string): HintContext {
  return {
    moduleId: moduleOf(content, { exchangeId: x.id }),
    callsign: self,
    stations: hintStations(
      x.transmissions.filter((t) => !t.you && !t.skip).map((t) => t.speaker),
      placeNames(content, [x.place]),
    ),
  }
}

/** Für eine Freitext-Übung: nur das Modul (die Stationen stehen dort im Aufgabentext, nicht auf der Frequenz). */
export function hintContextForDrill(drillId: string): HintContext {
  return { moduleId: moduleOf(content, { drillId }) }
}

/**
 * Dürfen Zahlen getippt in Ziffern stehen? Nur in Modulen mit `typedDigits` (CAS, Modul E3); sonst zählen sie getippt nur in
 * Worten, so wie man sie spricht. Unbekannte Übungen (z. B. Checkride-Szenarien außerhalb der Lektionen): in Worten.
 */
export function typedDigitsFor(ref: { drillId?: string; scenarioId?: string }): boolean {
  const moduleId = moduleOf(content, ref)
  return !!moduleId && !!content.modules.get(moduleId)?.typedDigits
}

/** Für ein Szenario: alle Stationen, die darin funken oder eingestellt werden, und die Plätze aus den Orten der Schritte. */
export function hintContextForScenario(s: ResolvedScenario): HintContext {
  const tuned = s.steps.flatMap((st) => (st.tune ? [st.tune.name] : []))
  const heard = s.steps.flatMap((st) => [...st.hear, ...st.reply]).filter((t) => !t.you)
  return {
    moduleId: moduleOf(content, { scenarioId: s.id }),
    callsign: s.selfLabel ?? s.self.name,
    stations: hintStations(
      [...tuned, ...heard.map((t) => t.speaker)],
      placeNames(
        content,
        s.steps.map((st) => st.place),
      ),
    ),
  }
}
