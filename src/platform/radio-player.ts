/**
 * Ausgabe: ein gemeinsamer AudioContext mit Gesamtlautstärke. Spielt fertig gerechnete Übertragungen
 * (siehe `radio-fx.ts`) – immer nur eine auf einmal, eine neue beendet die alte.
 */
let ctx: AudioContext | null = null
let master: GainNode | null = null
let volume = 0.8
let current: { src: AudioBufferSourceNode; done: () => void; startedAt: number } | null = null

export function audioContext(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    master = ctx.createGain()
    master.gain.value = volume
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Ausgang mit Gesamtlautstärke (für Squelch-Klicks und Übertragungen). */
export function output(): AudioNode {
  audioContext()
  return master!
}

export function setVolume(v: number): void {
  volume = Math.min(1, Math.max(0, v))
  if (master && ctx) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.02)
}

/** Laufende Wiedergabe beenden (ihr Promise löst sich auf). */
export function stopPlayback(): void {
  if (!current) return
  const c = current
  current = null
  try {
    c.src.stop()
  } catch {
    // schon zu Ende
  }
  c.done()
}

/**
 * Wie weit die laufende Wiedergabe ist, in Sekunden ab Beginn des Puffers (so, wie sie gerade aus dem Lautsprecher
 * kommt) – null, wenn nichts läuft.
 */
export function playbackSeconds(): number | null {
  if (!current || !ctx) return null
  const latency = (ctx.outputLatency || 0) + (ctx.baseLatency || 0)
  return Math.max(0, ctx.currentTime - current.startedAt - latency)
}

/** Spielt einen Puffer ab; löst sich auf, wenn er zu Ende ist oder gestoppt wird (dann `false`). */
export function playBuffer(buf: AudioBuffer): Promise<boolean> {
  stopPlayback()
  const c = audioContext()
  const src = c.createBufferSource()
  src.buffer = buf
  src.connect(output())
  return new Promise<boolean>((resolve) => {
    let finished = false
    const entry = {
      src,
      startedAt: c.currentTime,
      done: () => {
        if (!finished) {
          finished = true
          resolve(false)
        }
      },
    }
    src.onended = () => {
      if (current === entry) current = null
      if (!finished) {
        finished = true
        resolve(true)
      }
    }
    current = entry
    src.start()
  })
}
