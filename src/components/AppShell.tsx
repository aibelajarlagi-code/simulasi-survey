// Kerangka aplikasi setelah masuk: header, navigasi per peran (tab bawah di HP, sidebar di desktop), menu.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { id } from '../i18n/id';
import { getViewTeam } from '../lib/api';
import { useHome, useLogout } from '../lib/session';
import { ROLE_TABS, STAGE_KEYS } from '../lib/stages';
import { isStaffRole, type Me } from '../lib/types';
import ConnectionBanner from './ConnectionBanner';
import { Logo } from './ui';

const ICONS: Record<string, string> = {
  beranda: 'M3 11 12 4l9 7M5 10v10h14V10',
  tim: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  wawancara: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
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

/** The signed-in role. */
function RoleChip({ me }: { me: Me }) {
  return <span className="flex-none rounded-full bg-accent px-3 py-1.5 text-sm font-medium">{id.roles[me.role]}</span>;
}

export default function AppShell({ me, children }: { me: Me; children: ReactNode }) {
  const staff = isStaffRole(me.role);
  // Staff have no team until they pick one.
  const home = useHome(!staff || !!getViewTeam());
  const logout = useLogout();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Interviews are the only stage; they are locked until the facilitator opens them.
  const locked = home.data ? !home.data.interviews.open : false;
  const tabs = ROLE_TABS[me.role] ?? [];

  // Ronde berganti (observer menekan Lanjut, atau fasilitator memindahkan): peserta kembali ke Beranda untuk melihat
  // peran barunya. Pembukaan pertama tidak dihitung.
  const roundKey = home.data?.round
    ? `${home.data.event.phase}-${home.data.round.session}-${home.data.round.round}`
    : null;
  const lastRound = useRef<string | null>(null);
  useEffect(() => {
    if (roundKey == null) return;
    if (lastRound.current != null && lastRound.current !== roundKey && !staff) navigate('/beranda');
    lastRound.current = roundKey;
  }, [roundKey, staff, navigate]);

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
          className={`flex size-6.5 flex-none items-center justify-center rounded-full border-2 text-xs ${locked ? 'border-dashed border-[#9aa7c2] text-muted' : 'border-primary'}`}
        >
          {i + 1}
        </span>
        <span className={locked ? 'text-muted' : ''}>
          {id.stages[k].label}
          {locked && <span className="sr-only"> ({id.stage.lockedTitle})</span>}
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
        <RoleChip me={me} />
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
          {me.role === 'enumerator' && (
            <NavLink to="/observasi" className={sideClass}>
              <Icon name="observasi" />
              {id.observation.nav}
            </NavLink>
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
        {me.role === 'enumerator' && (
          <NavLink to="/observasi" className={tabClass}>
            <Icon name="observasi" />
            {id.observation.nav}
          </NavLink>
        )}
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
