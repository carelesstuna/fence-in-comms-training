/**
 * Beginn einer Sendung – wie am echten Gerät: Wer sendet, hört nicht. Erst den laufenden Funk der Gegenstelle anhalten
 * (über Lautsprecher landete er sonst samt seinen Wörtern in der Aufnahme), dann aufnehmen, dann der Squelch-Klick.
 */
export function startTransmission(steps: {
  stopRadio: () => void
  startCapture: () => void
  squelch?: () => void
}): void {
  steps.stopRadio()
  steps.startCapture()
  steps.squelch?.()
}

/**
 * Zählt die Versuche eines Sprechfelds mit: Ergebnisse eines abgebrochenen oder überholten Versuchs werden verworfen.
 * `next()` beginnt einen Versuch und liefert die Prüfung, ob er noch der aktuelle ist; `cancel()` macht alle laufenden
 * ungültig.
 */
export class Attempts {
  private n = 0

  next(): () => boolean {
    const id = ++this.n
    return () => id === this.n
  }

  cancel(): void {
    this.n++
  }
}
