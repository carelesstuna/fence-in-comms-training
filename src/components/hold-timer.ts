/**
 * Zeitgeber für Meldungen, die von selbst verschwinden: Er hält an, solange etwas ihn festhält (Maus darüber, Fokus
 * darin), und läuft danach wieder die volle Zeit. Ohne React, damit er sich mit falschen Uhren testen lässt.
 */
export interface HoldTimer {
  /** (Neu) starten – außer, etwas hält ihn gerade fest. */
  start: () => void
  /** Festhalten, z. B. `hold('hover')`; die Zeit läuft nicht weiter. */
  hold: (reason: string) => void
  /** Loslassen; ist nichts mehr festgehalten, läuft die volle Zeit von vorn. */
  release: (reason: string) => void
  /** Anhalten, ohne das Festhalten zu vergessen. */
  stop: () => void
  /** Anhalten und alles Festhalten vergessen (z. B. wenn die Meldung weg ist und kein „Maus weg“ mehr kommt). */
  reset: () => void
}

export function holdTimer(ms: number, onDone: () => void): HoldTimer {
  let timer: ReturnType<typeof setTimeout> | undefined
  const holds = new Set<string>()
  const stop = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }
  const start = () => {
    stop()
    if (holds.size === 0) timer = setTimeout(onDone, ms)
  }
  return {
    start,
    hold: (reason) => {
      holds.add(reason)
      stop()
    },
    release: (reason) => {
      if (!holds.delete(reason)) return
      start()
    },
    stop,
    reset: () => {
      holds.clear()
      stop()
    },
  }
}
