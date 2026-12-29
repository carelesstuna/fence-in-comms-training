/** Ein Text im Katalog: fest oder als Funktion der Werte, die er braucht. */
export type Message = string | ((...args: never[]) => string)

/**
 * Teilkatalog eines Bereichs. Jeder Schlüssel beginnt mit dem Bereichsnamen und einem Punkt; ein Schlüssel ohne
 * diesen Anfang ist beim Typprüfen ein Fehler. So können zwei Bereiche keinen Schlüssel doppelt belegen.
 */
export type Area<Name extends string> = Record<`${Name}.${string}`, Message>
