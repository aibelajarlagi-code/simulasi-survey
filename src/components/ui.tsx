// Komponen dasar dengan gaya Survey Floor.
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col gap-3 rounded-xl border border-line bg-white p-4 ${className}`}>
      {children}
    </section>
  );
}

type Tone = 'ok' | 'run' | 'wait' | 'warn' | 'soft';
const TONES: Record<Tone, string> = {
  ok: 'bg-[#dbe8f8] text-ink',
  run: 'bg-accent text-ink',
  wait: 'bg-[#e8ecf4] text-muted',
  warn: 'bg-warn-bg text-warn-fg',
  soft: 'bg-accent-soft text-ink',
};

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-block self-start whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' }) {
  const look =
    variant === 'primary'
      ? 'bg-primary text-white hover:bg-ink'
      : 'border border-primary bg-white text-primary hover:bg-active';
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-medium disabled:cursor-not-allowed disabled:opacity-45 ${look} ${className}`}
      {...props}
    />
  );
}

export function TextField({
  label,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-muted">
        {label}
      </label>
      <input
        id={id}
        className="h-11 w-full rounded-lg border border-[#b9c4da] bg-white px-3 text-ink outline-none focus:ring-2 focus:ring-primary"
        {...props}
      />
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg border border-[#e0a35c] bg-[#fdf6ec] px-3 py-2 text-sm text-warn-fg">
      {children}
    </p>
  );
}

/** Logo penyelenggara dalam satu kartu putih: Bank Indonesia dan Belajarlagi, dipisah garis tipis. */
export function PartnerLogos({ className = '', stacked = false }: { className?: string; stacked?: boolean }) {
  return (
    <div
      className={`flex items-center justify-center rounded-xl border border-line bg-white shadow-sm ${
        stacked ? 'flex-col gap-3 px-3 py-4' : 'gap-3 px-4 py-3 sm:gap-5 sm:px-5'
      } ${className}`}
    >
      <img src="/logo-bi.png" alt="Bank Indonesia" className={stacked ? 'h-7 w-auto' : 'h-6 min-w-0 w-auto sm:h-9'} />
      <span aria-hidden="true" className={stacked ? 'h-px w-full bg-line' : 'h-8 w-px flex-none bg-line'} />
      <img src="/logo-bl.png" alt="Belajarlagi" className={stacked ? 'h-8 w-auto' : 'h-7 min-w-0 w-auto sm:h-10'} />
    </div>
  );
}

export function Logo({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const cls = size === 'lg' ? 'size-14 rounded-2xl text-xl' : 'size-9 rounded-lg text-sm';
  return (
    <span
      aria-hidden="true"
      className={`flex flex-none items-center justify-center bg-primary font-semibold text-white ${cls}`}
    >
      SF
    </span>
  );
}
