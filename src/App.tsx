import { useEffect } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';
import AppShell from './components/AppShell';
import { id } from './i18n/id';
import { ApiError, getToken, getViewTeam, setToken } from './lib/api';
import { useMe } from './lib/session';
import { isStaffRole } from './lib/types';
import Audit from './routes/Audit';
import Decisions from './routes/Decisions';
import Home from './routes/Home';
import Interview from './routes/Interview';
import Interviews from './routes/Interviews';
import Join from './routes/Join';
import Observation from './routes/Observation';
import { InputPage, QCPage } from './routes/Pipeline';
import Panel from './routes/panel/Panel';
import Plan from './routes/Plan';
import PrintPack from './routes/PrintPack';
import Projector from './routes/Projector';
import Scores from './routes/Scores';
import StaffLogin from './routes/StaffLogin';
import TeamCards from './routes/TeamCards';
import ObservationSummary from './routes/ObservationSummary';
import TeamPicker from './routes/TeamPicker';

/** Screens behind a session. Sends people without one to the join screen. */
function RequireSession() {
  const me = useMe();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const expired = me.error instanceof ApiError && me.error.status === 401;

  useEffect(() => {
    if (expired) {
      setToken(null);
      navigate('/masuk', { replace: true });
    }
  }, [expired, navigate]);

  if (!getToken()) return <Navigate to="/masuk" replace />;
  if (me.isPending || expired) return <p className="p-6 text-muted">{id.status.checking}</p>;
  if (me.isError) return <p className="p-6 text-warn-fg">{me.error.message}</p>;

  // Staff look at one team at a time; they choose it first. Event-wide screens need no team.
  const eventWide = pathname === '/staf/tim' || pathname.startsWith('/fasilitator') || pathname === '/skor';
  if (isStaffRole(me.data.me.role) && !getViewTeam() && !eventWide && pathname !== '/proyektor')
    return <Navigate to="/staf/tim" replace />;
  // The projector screen fills the display without the app frame.
  if (pathname === '/proyektor') return <Outlet />;

  return (
    <AppShell me={me.data.me}>
      <Outlet />
    </AppShell>
  );
}

function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-3 px-4 py-10">
      <h1 className="text-2xl font-semibold">{id.notFound.title}</h1>
      <Link to="/" className="text-primary underline">
        {id.notFound.back}
      </Link>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={getToken() ? '/beranda' : '/masuk'} replace />} />
      <Route path="/masuk" element={<Join />} />
      <Route path="/masuk/staf" element={<StaffLogin />} />
      <Route element={<RequireSession />}>
        <Route path="/beranda" element={<Home />} />
        <Route path="/staf/tim" element={<TeamPicker />} />
        <Route path="/rencana" element={<Plan />} />
        <Route path="/wawancara" element={<Interviews />} />
        <Route path="/wawancara/:interviewId" element={<Interview />} />
        <Route path="/observasi" element={<Observation />} />
        <Route path="/input" element={<InputPage />} />
        <Route path="/qc" element={<QCPage />} />
        <Route path="/keputusan" element={<Decisions />} />
        <Route path="/audit" element={<Audit />} />
        <Route path="/skor" element={<Scores />} />
        <Route path="/fasilitator" element={<Panel />} />
        <Route path="/fasilitator/kartu" element={<TeamCards />} />
        <Route path="/fasilitator/cetak" element={<PrintPack />} />
        <Route path="/fasilitator/observasi" element={<ObservationSummary />} />
        <Route path="/proyektor" element={<Projector />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
