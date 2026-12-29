/**
 * Weiches Scrollen nur, wenn Bewegung erwünscht ist: nicht bei „Animationen ausschalten“ (`data-motion="reduced"` auf
 * `html`, gesetzt in App.tsx) und nicht bei der Systemeinstellung „Bewegung reduzieren“ (prefers-reduced-motion).
 */
export function scrollBehavior(
  doc: Document | undefined = globalThis.document,
  win: Window | undefined = globalThis.window,
): ScrollBehavior {
  if (doc?.documentElement.dataset.motion === 'reduced') return 'auto'
  if (win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'auto'
  return 'smooth'
}
