/**
 * Erklärkärtchen zur Karte (ChartBlock mit annotate): lesen die Karte am konkreten Beispiel vor, mit den Werten genau
 * dieser Karte. Deutsch – sie erklären die Karte, sie sind nicht Teil davon. Die Sätze stehen im Katalog (Bereich
 * sketch); <v> darin ist ein Wert, wie er auf der Karte steht, <b> derselbe fett.
 */
import { FREQ_LABELS, type ChartData, type FreqId } from '../core/charts/chart'
import { t } from '../core/i18n'
import { formatAltitude, formatFrequency, formatHeading } from '../core/phraseology/spoken'
import { rich } from '../ui/rich'
import { NoteValue as V, type ChartNote } from './Chart'

function freq(data: ChartData, id: FreqId): string {
  const f = data.freqs.find((x) => x.id === id)
  return f?.mhz !== undefined ? formatFrequency(f.mhz) : '—'
}

const ft = (n: number) => `${formatAltitude(n)} ft`

/** Katalogtext mit Werten als Elemente. */
const withValues = (text: string) =>
  rich(text, { v: (value) => <V>{value}</V>, b: (value) => <V bold>{value}</V> })

export function airportNotes(data: ChartData): Record<string, ChartNote> {
  const shown = data.freqs.filter((f) => f.id !== 'departure' || f.mhz !== undefined)
  const [a, b] = data.runways[0].split('/')
  const course = (end: string) => formatHeading(Number(end.replace(/[LRC]/, '')) * 10)
  const parallel = data.runways.some((r) => /[LRC]/.test(r))
  return {
    radio: {
      title: t('sketch.chartNote.radio.title'),
      body: (
        <>
          <span className="mb-1.5 grid grid-cols-[auto_auto] justify-start gap-x-4 gap-y-0.5">
            {shown.map((f) => (
              <span key={f.id} className="contents">
                <span>{f.label}</span>
                <V bold={f.id === 'tower'}>{f.mhz !== undefined ? formatFrequency(f.mhz) : '—'}</V>
              </span>
            ))}
          </span>
          {t('sketch.chartNote.radio.body')}
        </>
      ),
    },
    runways: {
      title: t('sketch.chartNote.runways.title', data.runways.length),
      body: withValues(
        t('sketch.chartNote.runways.body', {
          list: data.runways.join(', '),
          a,
          aCourse: course(a),
          b,
          bCourse: course(b),
          parallel,
        }),
      ),
    },
    taxi: {
      title: t('sketch.chartNote.taxi.title'),
      body: data.taxi?.length
        ? withValues(
            t(
              'sketch.chartNote.taxi.body',
              data.taxi.map(taxiwayLabel).join(', '),
              data.activeEnd ?? '',
            ),
          )
        : t('sketch.chartNote.taxi.none'),
    },
    elevation: {
      title: t('sketch.chartNote.elevation.title', !!data.tacan),
      body: withValues(
        t(
          'sketch.chartNote.elevation.body',
          data.elevationFt !== undefined ? formatAltitude(data.elevationFt) : '—',
          data.tacan,
        ),
      ),
    },
  }
}

export function approachNotes(data: ChartData): Record<string, ChartNote> {
  const ap = data.approach!
  const elev = data.elevationFt
  return {
    'head-nav': {
      title: t('sketch.chartNote.headNav.title'),
      body: withValues(
        t(
          'sketch.chartNote.headNav.body',
          ap.navaid,
          formatHeading(ap.course),
          ap.minimumLabel === 'DA',
        ),
      ),
    },
    'head-missed': {
      title: t('sketch.chartNote.headMissed.title'),
      body: withValues(t('sketch.chartNote.headMissed.body', ap.missedText, ft(ap.missedAlt))),
    },
    'head-freqs': {
      title: t('sketch.chartNote.headFreqs.title'),
      body: (
        <>
          <span className="mb-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            {(['atis', 'approach', 'tower', 'ground'] as const).map((id, i) => (
              <span key={id} className="whitespace-nowrap">
                {i > 0 && '→ '}
                {FREQ_LABELS[id]} <V bold={id === 'tower'}>{freq(data, id)}</V>
              </span>
            ))}
          </span>
          {t('sketch.chartNote.headFreqs.body')}
        </>
      ),
    },
    plan: {
      title: t('sketch.chartNote.plan.title'),
      body: withValues(
        t('sketch.chartNote.plan.body', {
          iafFix: ap.iafFix,
          iafAlt: ft(ap.iafAlt),
          iafNm: ap.iafNm,
          fafFix: ap.fafFix,
          fafNm: ap.fafNm,
          course: formatHeading(ap.course),
        }),
      ),
    },
    msa: {
      title: t('sketch.chartNote.msa.title'),
      body: withValues(t('sketch.chartNote.msa.body', ft(ap.msa))),
    },
    profile: {
      title: t('sketch.chartNote.profile.title'),
      body: withValues(
        t('sketch.chartNote.profile.body', {
          fafAlt: ft(ap.fafAlt),
          descent: ap.origin === 'invented' ? 'glidepath3' : ap.type === 'ILS' ? 'ils' : 'mda',
          runway: ap.runway,
          approach: freq(data, 'approach'),
          tower: freq(data, 'tower'),
        }),
      ),
    },
    minima: {
      title: t('sketch.chartNote.minima.title'),
      body: withValues(
        t('sketch.chartNote.minima.body', {
          label: ap.minimumLabel,
          minimum: ft(ap.minimumFt),
          aboveField: elev !== undefined ? formatAltitude(ap.minimumFt - elev) : undefined,
          visibility: ap.visibility,
          decisionAltitude: ap.minimumLabel === 'DA',
        }),
      ),
    },
  }
}

/** Rollweg im Kartenhinweis: Buchstabierwort wie geschrieben, Ziffern-Rollweg als „Rollweg 1“. */
function taxiwayLabel(name: string): string {
  return /^[0-9]+$/.test(name) ? t('sketch.chartNote.taxiway', name) : name
}
