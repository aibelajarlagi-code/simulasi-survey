// Kartu kode tim untuk dicetak dan dibagikan (SPEC 5.8 "cetak kode tim").
import { Navigate } from 'react-router';
import { Button, ErrorText } from '../components/ui';
import { id } from '../i18n/id';
import { useMe } from '../lib/session';
import { useSetup } from './panel/data';

export default function TeamCards() {
  const me = useMe().data?.me;
  const q = useSetup();
  if (me && me.role !== 'facilitator') return <Navigate to="/beranda" replace />;
  const d = q.data;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <h1 className="text-2xl font-semibold">{id.printCards.title}</h1>
        <Button onClick={() => window.print()}>{id.printCards.print}</Button>
      </div>
      <ErrorText>{q.error?.message}</ErrorText>
      <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
        {d?.teams.map((t) => {
          const cluster = d.clusters.find((c) => c.key === t.clusterKey);
          const survey = cluster?.instruments.find((i) => i.key === t.surveyKey)?.title;
          return (
            <section
              key={t.code}
              className="flex break-inside-avoid flex-col gap-2 rounded-xl border-2 border-dashed border-ink bg-white p-5"
            >
              <span className="text-sm text-muted">{d.event.name}</span>
              <b className="text-xl font-semibold">{t.name}</b>
              <span className="text-sm">
                {cluster?.name}
                {survey ? ` · ${survey}` : ''}
              </span>
              <span className="text-xs text-muted">{id.printCards.teamCode}</span>
              <span className="font-mono text-4xl font-semibold tracking-[0.2em]">{t.code}</span>
              <span className="text-sm">{t.members.map((m) => m.name).join(', ')}</span>
              <span className="text-xs text-muted">{id.printCards.howTo(d.event.joinCode)}</span>
            </section>
          );
        })}
      </div>
    </div>
  );
}
