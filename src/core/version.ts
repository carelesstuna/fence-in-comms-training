/**
 * Version der App aus package.json. Vite setzt sie beim Bauen und in den Tests ein (`define` in vite.config.ts);
 * Skripte, die ohne Vite laufen, bekommen „0.0.0-dev“.
 */
declare const __APP_VERSION__: string | undefined

export const APP_VERSION: string =
  typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0-dev'
