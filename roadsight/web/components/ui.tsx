'use client';

import { forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, TriangleAlert, X, type LucideIcon } from 'lucide-react';
import { useT } from '@/lib/i18n';

/* ---------- Boutons ---------- */
type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'subtle';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const VARIANT: Record<Variant, string> = {
  primary: 'bg-primary text-primary-ink shadow-sm hover:bg-primary-hover',
  secondary: 'bg-surface text-ink border border-edge-strong shadow-sm hover:bg-surface-2',
  danger: 'bg-danger text-white shadow-sm hover:brightness-110',
  ghost: 'text-ink hover:bg-surface-2',
  subtle: 'bg-surface-2 text-ink hover:bg-edge',
};
const SIZE: Record<Size, string> = {
  sm: 'min-h-[36px] px-3 text-sm',
  md: 'min-h-[42px] px-4 text-[15px]',
  lg: 'min-h-[52px] px-6 text-base',
  xl: 'min-h-[68px] px-8 text-lg w-full',
};

export function Button({
  variant = 'secondary', size = 'md', loading = false, className = '', children, disabled, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex select-none items-center justify-center gap-2 rounded-input font-semibold transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
    >
      {loading && <Loader2 size={18} aria-hidden className="animate-spin" />}
      {children}
    </button>
  );
}

/* ---------- Surfaces ---------- */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rs-panel p-5 ${className}`}>{children}</div>;
}

export function Panel({
  title, description, actions, children, className = '',
}: { title: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rs-panel overflow-hidden ${className}`}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-edge px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {actions}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function PageHeader({
  title, subtitle, actions, eyebrow,
}: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-edge pb-6">
      <div className="min-w-0">
        {eyebrow && <p className="rs-eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight md:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label, value, hint, icon: Icon, tone = 'primary',
}: { label: string; value: string; hint?: string; icon?: LucideIcon; tone?: 'primary' | 'danger' | 'success' | 'warn' | 'info' }) {
  const toneCls: Record<string, string> = {
    primary: 'bg-[color-mix(in_srgb,var(--primary)_10%,transparent)] text-primary',
    danger: 'bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-danger',
    success: 'bg-[color-mix(in_srgb,var(--success)_10%,transparent)] text-success',
    warn: 'bg-[color-mix(in_srgb,var(--warn)_10%,transparent)] text-warn',
    info: 'bg-[color-mix(in_srgb,var(--info)_10%,transparent)] text-info',
  };
  return (
    <div className="rs-panel flex items-start gap-4 p-5">
      {Icon && (
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-input ${toneCls[tone]}`} aria-hidden>
          <Icon size={20} />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted">{label}</p>
        <p className="mt-1 text-[28px] font-semibold leading-none tabular-nums">{value}</p>
        {hint && <p className="mt-2 text-xs text-subtle">{hint}</p>}
      </div>
    </div>
  );
}

/* ---------- Badges ---------- */
type Tone = 'neutral' | 'info' | 'success' | 'danger' | 'warn' | 'primary';
const TONE: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-ink border-edge',
  primary: 'bg-[color-mix(in_srgb,var(--primary)_10%,transparent)] text-primary border-[color-mix(in_srgb,var(--primary)_30%,transparent)]',
  info: 'bg-[color-mix(in_srgb,var(--info)_10%,transparent)] text-info border-[color-mix(in_srgb,var(--info)_30%,transparent)]',
  success: 'bg-[color-mix(in_srgb,var(--success)_10%,transparent)] text-success border-[color-mix(in_srgb,var(--success)_30%,transparent)]',
  danger: 'bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-danger border-[color-mix(in_srgb,var(--danger)_30%,transparent)]',
  warn: 'bg-[color-mix(in_srgb,var(--warn)_10%,transparent)] text-warn border-[color-mix(in_srgb,var(--warn)_30%,transparent)]',
};
export function Badge({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[13px] font-medium ${TONE[tone]}`}>
      {icon}
      {children}
    </span>
  );
}

/* ---------- Formulaires ---------- */
export function Field({
  label, error, hint, children,
}: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-subtle">{hint}</span>}
      {error && <span role="alert" className="text-sm text-danger">{error}</span>}
    </label>
  );
}

const CONTROL = 'min-h-[42px] w-full rounded-input border border-edge-strong bg-surface px-3 py-2 text-[15px] text-ink shadow-sm transition-colors placeholder:text-subtle hover:border-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_25%,transparent)] disabled:opacity-60';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = '', ...props }, ref) {
    return <input ref={ref} {...props} className={`${CONTROL} ${className}`} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className = '', ...props }, ref) {
    return <select ref={ref} {...props} className={`${CONTROL} ${className}`} />;
  },
);

/* ---------- Avertissements et états ---------- */
const NOTICE: Record<'info' | 'success' | 'warn' | 'danger', { cls: string; Icon: typeof Info }> = {
  info: { cls: 'border-[color-mix(in_srgb,var(--info)_50%,transparent)] bg-[color-mix(in_srgb,var(--info)_5%,transparent)]', Icon: Info },
  success: { cls: 'border-[color-mix(in_srgb,var(--success)_50%,transparent)] bg-[color-mix(in_srgb,var(--success)_5%,transparent)]', Icon: CheckCircle2 },
  warn: { cls: 'border-[color-mix(in_srgb,var(--warn)_50%,transparent)] bg-[color-mix(in_srgb,var(--warn)_5%,transparent)]', Icon: TriangleAlert },
  danger: { cls: 'border-[color-mix(in_srgb,var(--danger)_50%,transparent)] bg-[color-mix(in_srgb,var(--danger)_5%,transparent)]', Icon: AlertCircle },
};
const NOTICE_ICON: Record<'info' | 'success' | 'warn' | 'danger', string> = {
  info: 'text-info', success: 'text-success', warn: 'text-warn', danger: 'text-danger',
};
export function Notice({
  tone = 'info', children, action,
}: { tone?: 'info' | 'success' | 'warn' | 'danger'; children: ReactNode; action?: ReactNode }) {
  const { cls, Icon } = NOTICE[tone];
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`flex flex-wrap items-start gap-3 rounded-card border p-4 text-[15px] ${cls}`}>
      <Icon aria-hidden className={`mt-0.5 shrink-0 ${NOTICE_ICON[tone]}`} size={20} />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-input bg-surface-2 ${className}`} />;
}

export function EmptyState({ title, action, icon: Icon }: { title: string; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="grid place-items-center gap-3 rounded-card border border-dashed border-edge-strong bg-surface p-10 text-center">
      {Icon && (
        <span className="grid h-12 w-12 place-items-center rounded-full bg-surface-2 text-muted" aria-hidden>
          <Icon size={22} />
        </span>
      )}
      <p className="max-w-sm text-muted">{title}</p>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const t = useT();
  return (
    <Notice
      tone="danger"
      action={onRetry && <Button onClick={onRetry} size="sm">{t('retry')}</Button>}
    >
      <p className="font-semibold">{t('stateError')}</p>
      {message && <p className="text-sm text-muted">{message}</p>}
    </Notice>
  );
}

/* ---------- Boîte modale (dialog natif : focus piégé et Échap gérés par le navigateur) ---------- */
export function Modal({
  open, onClose, title, children, footer,
}: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      aria-labelledby="modal-title"
      className="m-auto w-[min(92vw,520px)] rounded-card border border-edge bg-surface p-0 text-ink shadow-lg"
    >
      <div className="grid gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="modal-title" className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="-me-2 -mt-1 grid h-9 w-9 place-items-center rounded-input text-muted hover:bg-surface-2 hover:text-ink"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="text-[15px] leading-relaxed text-ink">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-edge pt-4">{footer}</div>}
      </div>
    </dialog>
  );
}
