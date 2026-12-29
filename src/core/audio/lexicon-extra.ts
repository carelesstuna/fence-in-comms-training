/**
 * Aussprache von Hand – für Wörter, die in den misaki-Lexika fehlen oder dort für den Funk falsch
 * stehen: Ortsnamen der Karten, Rufzeichen, Brevity-Wörter. `coverage.test.ts` meldet, was fehlt.
 *
 * Schreibweise wie bei misaki (Kokoro-Phoneme): ˈ Hauptbetonung, ˌ Nebenbetonung; US: A = eɪ, I = aɪ,
 * O = oʊ, W = aʊ, Y = ɔɪ, ɹ für r; GB zusätzlich Q = əʊ, ː für lange Vokale, kein r am Silbenende.
 * Schlüssel klein geschrieben. Fehlt „gb“, gilt „us“ auch für britische Stimmen.
 */
export const LEXICON_EXTRA: Readonly<Record<string, { us: string; gb?: string }>> = {
  // Zahlen und Funkwörter
  niner: { us: 'nˈInəɹ', gb: 'nˈInə' },
  braa: { us: 'bɹˈɑ', gb: 'bɹˈɑː' },
  // „lead“ im Flight ist immer der Führende (nicht das Metall)
  lead: { us: 'lˈid', gb: 'lˈiːd' },
  juliett: { us: 'ʤˈuliˌɛt', gb: 'ʤˈuːliˌɛt' },
  rolex: { us: 'ɹˈOlˌɛks', gb: 'ɹˈQlɛks' },
  vic: { us: 'vˈɪk' },
  hawg: { us: 'hˈɔɡ', gb: 'hˈɔːɡ' },
  jtac: { us: 'ʤˈAtˌæk', gb: 'ʤˈAtak' },
  atis: { us: 'ˈAtɪs' },
  tacan: { us: 'tˈækˌæn', gb: 'tˈakan' },
  // Instrumentenanflug (Modul 5): Leitstrahl des ILS
  localizer: { us: 'lˈOkəlˌIzəɹ', gb: 'lˈQkəlˌIzə' },
  // PAR (Precision Approach Radar) wird buchstabiert, nicht wie das Wort „par“ (FAA JO 7110.65: „P-A-R APPROACH“)
  par: { us: 'pˈi ˈA ˈɑɹ', gb: 'pˈiː ˈA ˈɑː' },
  // „Willie Pete“: Markierungsrakete mit weißem Phosphor
  willie: { us: 'wˈɪli' },
  // Flugzeugtyp in Verkehrshinweisen (Modul 2)
  cessna: { us: 'sˈɛsnə' },
  // Flugplätze (Kaukasus, Persischer Golf, NTTR, Marianen, Korea)
  al: { us: 'ˈæl', gb: 'ˈal' },
  andersen: { us: 'ˈændəɹsən', gb: 'ˈandəsən' },
  batumi: { us: 'bɑtˈumi', gb: 'batˈuːmi' },
  cheongju: { us: 'ʧˈʌŋʤˌu', gb: 'ʧˈʌŋʤuː' },
  creech: { us: 'kɹˈiʧ', gb: 'kɹˈiːʧ' },
  daegu: { us: 'dˈAɡu', gb: 'dˈAɡuː' },
  dhafra: { us: 'dˈɑfɹə', gb: 'dˈafɹə' },
  enfield: { us: 'ˈɛnfˌild', gb: 'ˈɛnfiːld' },
  gwangju: { us: 'ɡwˈɑŋʤˌu', gb: 'ɡwˈaŋʤuː' },
  khasab: { us: 'kˈɑsəb', gb: 'kˈasab' },
  kobuleti: { us: 'kˌObulˈɛti', gb: 'kˌQbʊlˈɛti' },
  kolkhi: { us: 'kˈOlki', gb: 'kˈQlki' },
  nellis: { us: 'nˈɛlɪs' },
  osan: { us: 'ˈOsˌɑn', gb: 'ˈQsan' },
  senaki: { us: 'sənˈɑki', gb: 'sənˈɑːki' },
  seosan: { us: 'sˈʌsˌɑn', gb: 'sˈʌsan' },
  // Luftbetankung (Modul Z3): Tanker-Rufzeichen; ARIP und ARCP werden buchstabiert (FAA JO 7110.65, 9-2-13: „A-R-I-P“)
  texaco: { us: 'tˈɛksəkˌO', gb: 'tˈɛksəkˌQ' },
  arip: { us: 'ˈA ˈɑɹ ˈI pˈi', gb: 'ˈA ˈɑː ˈI pˈiː' },
  arcp: { us: 'ˈA ˈɑɹ sˈi pˈi', gb: 'ˈA ˈɑː sˈiː pˈiː' },
  // Mehrsitzer (Modul Z1): „your comm“ – die Bedienung des Funkgeräts in der F-4E (COMM CMD)
  comm: { us: 'kˈɑm', gb: 'kˈɒm' },
  // „I've got ATC“ – die Flugsicherung, buchstabiert
  atc: { us: 'ˈA tˈi sˈi', gb: 'ˈA tˈiː sˈiː' },
  // Trägerbetrieb (Modul Z4): BRC wird buchstabiert („B-R-C“, Base Recovery Course)
  brc: { us: 'bˈi ˈɑɹ sˈi', gb: 'bˈiː ˈɑː sˈiː' },
  // ACLS (Automatic Carrier Landing System) wird buchstabiert
  acls: { us: 'ˈA sˈi ˈɛl ˈɛs', gb: 'ˈA sˈiː ˈɛl ˈɛs' },
  // „Clara“: kein Ball in Sicht (Ball Call am Träger)
  clara: { us: 'klˈɛɹə', gb: 'klˈeəɹə' },
  // Abfangen (Modul E4): „ID“ wird buchstabiert; im Lexikon steht es wie die Silbe „id“
  id: { us: 'ˈI dˈi', gb: 'ˈI dˈiː' },
}
