// Halaman tahap yang terkunci: tampil bila wawancara belum dibuka fasilitator.
import { Card } from '../components/ui';
import { id } from '../i18n/id';
import { useHome } from '../lib/session';
import type { StageKey } from '../lib/types';

export default function StagePage({ stage }: { stage: StageKey }) {
  const home = useHome();
  const st = id.stages[stage];

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold lg:text-[28px]">{st.label}</h1>
        <p className="mt-1 text-sm text-muted">{st.session}</p>
      </div>
      {home.data && !home.data.interviews.open && (
        <Card className="border-dashed border-[#9aa7c2] bg-[#f4f6fa]">
          <h2 className="font-semibold">{id.stage.lockedTitle}</h2>
          <p className="text-sm text-muted">{id.stage.locked[stage]}</p>
          <p className="text-sm text-muted">
            {id.home.phaseNow}: {id.phases[home.data.event.phase]}
          </p>
        </Card>
      )}
    </div>
  );
}
