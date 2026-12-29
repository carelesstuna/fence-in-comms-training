import { app } from './app'
import { common } from './common'
import { drills } from './drills'
import { feedback } from './feedback'
import { learn } from './learn'
import { scenario } from './scenario'
import { settings } from './settings'
import { sketch } from './sketch'

/** Bereiche des deutschen Katalogs, je eine Datei. */
export const areas = { app, common, drills, feedback, learn, scenario, settings, sketch }

/** Deutscher Katalog: alle Bereiche zusammen. */
export const de = {
  ...app,
  ...common,
  ...drills,
  ...feedback,
  ...learn,
  ...scenario,
  ...settings,
  ...sketch,
}
