// Panel Fasilitator (SPEC 5.8). Bagian dipilih lewat ?bagian= agar bisa ditautkan.
import { Link, Navigate, useSearchParams } from 'react-router';
import { id } from '../../i18n/id';
import { useMe } from '../../lib/session';
import { Cards, Injections, Monitor, PhaseControl, Practice } from './Sections';
import Setup from './Setup';

const TABS = ['pantauan', 'fase', 'setup', 'injeksi', 'kartu', 'latihan'] as const;
type Tab = (typeof TABS)[number];

const BODY: Record<Tab, () => React.JSX.Element> = {
  pantauan: Monitor,
  fase: PhaseControl,
  setup: Setup,
  injeksi: Injections,
  kartu: Cards,
  latihan: Practice,
};

export default function Panel() {
  const me = useMe().data?.me;
  const [params, setParams] = useSearchParams();
  const tab = (TABS as readonly string[]).includes(params.get('bagian') ?? '')
    ? (params.get('bagian') as Tab)
    : 'pantauan';
  if (me && me.role !== 'facilitator') return <Navigate to="/beranda" replace />;
  const Body = BODY[tab];
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold lg:text-[28px]">{id.panel.title}</h1>
        <p className="mt-1 text-sm text-muted">{id.panel.lead}</p>
        <div className="mt-2 flex flex-wrap gap-x-4">
          <Link to="/fasilitator/observasi" className="min-h-11 py-2 text-sm font-medium text-primary underline">
            {id.obsSummary.nav}
          </Link>
          <Link to="/skor" className="min-h-11 py-2 text-sm font-medium text-primary underline">
            {id.scores.title}
          </Link>
        </div>
      </div>
      <div
        role="tablist"
        aria-label={id.panel.title}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0"
      >
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={t === tab}
            onClick={() => setParams({ bagian: t })}
            className={`min-h-11 flex-none rounded-full border px-4 text-sm ${t === tab ? 'border-primary bg-primary text-white' : 'border-[#b9c4da] bg-white'}`}
          >
            {id.panel.tabs[t]}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        <Body />
      </div>
    </div>
  );
}
