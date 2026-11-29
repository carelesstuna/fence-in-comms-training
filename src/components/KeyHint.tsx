/** Kleiner Hinweis neben „Weiter“: Es geht auch mit Enter oder der Pfeiltaste (nur auf größeren Bildschirmen). */
export function KeyHint() {
  return (
    <span className="hidden font-mono text-[11px] text-muted sm:inline" title="Weiter mit Enter oder →, zurück mit ←">
      Enter ↵
    </span>
  )
}
