// Kerangka aplikasi setelah masuk: header, navigasi per peran (tab bawah di HP, sidebar di desktop), menu.
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { id } from '../i18n/id';
import { api, getViewTeam, setToken, setViewTeam } from '../lib/api';
import { useHome, useLogout, useMe } from '../lib/session';
import { ROLE_TABS, STAGE_KEYS } from '../lib/stages';
import { isStaffRole, type Me, type StageKey, type StageStatus } from '../lib/types';
import ConnectionBanner from './ConnectionBanner';
import { Logo } from './ui';

const ICONS: Record<string, string> = {
  beranda: 'M3 11 12 4l9 7M5 10v10h14V10',
  tim: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  rencana: 'M5 4h14v17H5zM9 4h6v3H9zM9 12h6M9 16h4',
  wawancara: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  input: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8',
  qc: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM8.5 12l2.5 2.5 4.5-5',
  keputusan: 'M5 21V4h11l-2 4 2 4H5',
  audit: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',
  menu: 'M4 7h16M4 12h16M4 17h16',
  observasi: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  keluar: 'M10 5H5v14h5M14 8l4 4-4 4M18 12H9',
  panel: 'M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4',
  skor: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3',
};

function Icon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 flex-none"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] ${isActive ? 'font-semibold text-primary' : 'text-muted'}`;

const sideClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm ${isActive ? 'bg-active font-medium' : 'hover:bg-[#f4f6fa]'}`;

/** Role chip; a menu when the same person holds another role or team. */
function RoleSwitch({ me }: { me: Me }) {
  const alternates = useMe().data?.alternates ?? [];
  const client = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const chip = 'flex-none rounded-full bg-accent px-3 py-1.5 text-sm font-medium';
  if (!alternates.length) return <span className={chip}>{id.roles[me.role]}</span>;
  async function go(participantId: string) {
    if (!participantId) return;
    setBusy(true);
    try {
      const res = await api<{ token: string }>('/switch', { body: { participantId } });
      setToken(res.token);
      setViewTeam(null);
      client.clear();
      navigate('/beranda', { replace: true });
    } catch {
      window.alert(id.errors.generic);
    } finally {
      setBusy(false);
    }
  }
  // A native select laid over the chip: the phone's own picker, sized by the chip rather than the longest option.
  return (
    <span className="relative flex-none">
      <select
        aria-label={`${id.roles[me.role]}. ${id.app.switchRole}`}
        className="peer absolute inset-0 z-10 size-full cursor-pointer rounded-full opacity-0"
        value=""
        disabled={busy}
        onChange={(e) => go(e.target.value)}
      >
        <option value="" disabled>
          {id.roles[me.role]}
        </option>
        {alternates.map((a) => (
          <option key={a.id} value={a.id}>
            {id.app.switchTo(id.roles[a.role], a.team.name, a.team.survey)}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className={`${chip} flex min-h-11 items-center gap-1.5 peer-focus-visible:ring-2 peer-focus-visible:ring-ink`}
      >
        {id.roles[me.role]}
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
        </svg>
      </span>
    </span>
  );
}

export default function AppShell({ me, children }: { me: Me; children: ReactNode }) {
  const staff = isStaffRole(me.role);
  // Staff have no team until they pick one.
  const home = useHome(!staff || !!getViewTeam());
  const logout = useLogout();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const status = (k: StageKey): StageStatus | undefined => home.data?.stages.find((s) => s.key === k)?.status;
  const tabs = ROLE_TABS[me.role];

  useEffect(() => {
    if (menuOpen) closeRef.current?.focus();
  }, [menuOpen]);

  async function signOut() {
    setMenuOpen(false);
    await logout();
    navigate(staff ? '/masuk/staf' : '/masuk', { replace: true });
  }

  const stageLinks = (cls: typeof sideClass, onClick?: () => void) =>
    STAGE_KEYS.map((k, i) => (
      <NavLink key={k} to={`/${k}`} className={cls} onClick={onClick}>
        <span
          className={`flex size-6.5 flex-none items-center justify-center rounded-full border-2 text-xs ${status(k) === 'locked' ? 'border-dashed border-[#9aa7c2] text-muted' : 'border-primary'}`}
        >
          {i + 1}
        </span>
        <span className={status(k) === 'locked' ? 'text-muted' : ''}>
          {id.stages[k].label}
          {status(k) === 'locked' && <span className="sr-only"> ({id.stageStatus.locked})</span>}
        </span>
      </NavLink>
    ));

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 flex print:hidden items-center justify-between gap-3 border-b border-line bg-white px-4 py-2.5 lg:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <Logo />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-semibold">
              {home.data
                ? `${home.data.team.name} · ${home.data.team.instrument ?? home.data.team.cluster}`
                : id.app.name}
            </span>
            <span className="truncate text-xs text-muted">
              {me.displayName}
              {home.data?.team.period ? ` · ${home.data.team.period}` : ''}
            </span>
          </div>
        </div>
        <RoleSwitch me={me} />
      </header>
      <ConnectionBanner />

      <div className="flex flex-1">
        <nav
          aria-label={id.nav.stagesHeading}
          className="sticky top-15 hidden h-[calc(100vh-60px)] print:hidden w-62 flex-none flex-col gap-1 border-r border-line bg-white p-5 lg:flex"
        >
          <NavLink to="/beranda" className={sideClass}>
            <Icon name="beranda" />
            {id.nav.home}
          </NavLink>
          {me.role === 'facilitator' && (
            <NavLink to="/fasilitator" end className={sideClass}>
              <Icon name="panel" />
              {id.panel.nav}
            </NavLink>
          )}
          {staff && (
            <>
              <NavLink to="/staf/tim" className={sideClass}>
                <Icon name="tim" />
                {id.staff.pickTeam}
              </NavLink>
              <NavLink to="/observasi" className={sideClass}>
                <Icon name="observasi" />
                {id.observation.nav}
              </NavLink>
              {me.role === 'facilitator' && (
                <NavLink to="/skor" className={sideClass}>
                  <Icon name="skor" />
                  {id.scores.nav}
                </NavLink>
              )}
            </>
          )}
          <span className="mt-4 mb-1 px-3 text-xs font-medium tracking-wider text-muted uppercase">
            {id.nav.stagesHeading}
          </span>
          {stageLinks(sideClass)}
          <button
            type="button"
            onClick={signOut}
            className="mt-auto flex min-h-11 items-center gap-3 px-3 text-sm text-primary"
          >
            <Icon name="keluar" />
            {id.nav.logout}
          </button>
        </nav>

        <main className="min-w-0 flex-1 px-4 pt-5 pb-28 lg:px-8 lg:pt-7 lg:pb-12 print:p-0">{children}</main>
      </div>

      <nav
        aria-label={id.nav.menu}
        className="fixed inset-x-0 bottom-0 z-20 flex border-t print:hidden border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <NavLink to="/beranda" className={tabClass}>
          <Icon name="beranda" />
          {id.nav.home}
        </NavLink>
        {staff && (
          <>
            <NavLink to="/staf/tim" className={tabClass}>
              <Icon name="tim" />
              {id.nav.teams}
            </NavLink>
            {me.role === 'facilitator' ? (
              <NavLink to="/fasilitator" end className={tabClass}>
                <Icon name="panel" />
                {id.panel.nav}
              </NavLink>
            ) : (
              <NavLink to="/observasi" className={tabClass}>
                <Icon name="observasi" />
                {id.observation.nav}
              </NavLink>
            )}
          </>
        )}
        {tabs.map((k) => (
          <NavLink key={k} to={`/${k}`} className={tabClass}>
            <Icon name={k} />
            {id.stages[k].short}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-haspopup="dialog"
          className={tabClass({ isActive: false })}
        >
          <Icon name="menu" />
          {id.nav.menu}
        </button>
      </nav>

      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={id.nav.menu}
          className="fixed inset-0 z-40 flex items-end bg-ink/35 lg:hidden"
          onClick={(e) => e.target === e.currentTarget && setMenuOpen(false)}
          onKeyDown={(e) => e.key === 'Escape' && setMenuOpen(false)}
        >
          <div className="flex max-h-[80vh] w-full flex-col gap-2 overflow-auto rounded-t-2xl bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{id.nav.stagesHeading}</span>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setMenuOpen(false)}
                className="min-h-11 rounded-lg border border-primary px-4 text-primary"
              >
                {id.nav.close}
              </button>
            </div>
            {me.role === 'facilitator' && (
              <NavLink to="/observasi" className={sideClass} onClick={() => setMenuOpen(false)}>
                <Icon name="observasi" />
                {id.observation.nav}
              </NavLink>
            )}
            {me.role === 'facilitator' && (
              <NavLink to="/skor" className={sideClass} onClick={() => setMenuOpen(false)}>
                <Icon name="skor" />
                {id.scores.nav}
              </NavLink>
            )}
            {stageLinks(sideClass, () => setMenuOpen(false))}
            <button
              type="button"
              onClick={signOut}
              className="flex min-h-12 items-center gap-3 px-3 text-left text-warn-fg"
            >
              <Icon name="keluar" />
              {id.nav.logout}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
