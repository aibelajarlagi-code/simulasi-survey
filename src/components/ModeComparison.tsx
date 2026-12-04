// Perbandingan wawancara kertas vs aplikasi (keputusan 4 Nov): ukuran yang sama untuk kedua cara pencatatan.
import { id } from '../i18n/id';

export interface ModeStats {
  mode: 'app' | 'paper';
  interviews: number;
  accuracyEntry: number | null;
  accuracyFinal: number | null;
  blankRate: number | null;
  unexplained: number;
  queriesPerInterview: number | null;
  correctionsPerInterview: number | null;
  medianMinutesToQc: number | null;
}

const METRICS: { key: keyof ModeStats; fmt: (v: number) => string }[] = [
  { key: 'interviews', fmt: (v) => String(v) },
  { key: 'accuracyEntry', fmt: (v) => `${Math.round(v * 100)}%` },
  { key: 'accuracyFinal', fmt: (v) => `${Math.round(v * 100)}%` },
  { key: 'blankRate', fmt: (v) => `${Math.round(v * 100)}%` },
  { key: 'unexplained', fmt: (v) => String(v) },
  { key: 'queriesPerInterview', fmt: (v) => v.toLocaleString('id-ID', { maximumFractionDigits: 1 }) },
  { key: 'correctionsPerInterview', fmt: (v) => v.toLocaleString('id-ID', { maximumFractionDigits: 1 }) },
  { key: 'medianMinutesToQc', fmt: (v) => id.paper.minutes(v) },
];

const th = 'px-3 py-2 text-left text-xs font-medium text-muted';
const td = 'px-3 py-2 text-sm';

export function ModeComparison({ modes }: { modes: ModeStats[] }) {
  const show = (m: ModeStats, k: keyof ModeStats, fmt: (v: number) => string) => {
    const v = m[k];
    return typeof v === 'number' && (k === 'interviews' || m.interviews > 0) ? fmt(v) : '—';
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-line">
            <th className={th} />
            {modes.map((m) => (
              <th key={m.mode} className={th}>
                {id.paper.mode[m.mode]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {METRICS.map(({ key, fmt }) => (
            <tr key={key} className="border-b border-line last:border-b-0">
              <td className={td}>{id.paper.metrics[key]}</td>
              {modes.map((m) => (
                <td key={m.mode} className={`${td} font-medium`}>
                  {show(m, key, fmt)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
