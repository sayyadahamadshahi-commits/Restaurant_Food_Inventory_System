interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
  size?: 'sm' | 'md';
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...rest }: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 disabled:cursor-not-allowed disabled:opacity-50';
  const sizes = size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2 text-sm';
  const variants: Record<string, string> = {
    primary: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700',
    secondary: 'border border-line bg-panel text-ink-900 hover:bg-canvas',
    ghost: 'text-ink-700 hover:bg-canvas',
    danger: 'bg-bad-500 text-white hover:bg-bad-600',
    subtle: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  };
  return (
    <button className={`${base} ${sizes} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink-700">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-ink-500">{hint}</p>}
      {error && <p className="text-xs font-medium text-bad-600">{error}</p>}
    </div>
  );
}

export const inputClass =
  'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:bg-ink-900/40 dark:text-ink-900 dark:placeholder:text-ink-300/60';

export function StatusPill({ kind, children }: { kind: 'good' | 'warn' | 'bad' | 'neutral'; children: React.ReactNode }) {
  const styles: Record<string, string> = {
    good: 'bg-good-100 text-good-700',
    warn: 'bg-warn-100 text-warn-700',
    bad: 'bg-bad-100 text-bad-700',
    neutral: 'bg-ink-300/30 text-ink-700',
  };
  return (
    <span className={`tnum inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[kind]}`}>
      {children}
    </span>
  );
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-line bg-panel shadow-card ${className}`}>{children}</div>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-ink-500">{icon}</div>
      <div>
        <p className="font-semibold text-ink-900">{title}</p>
        {description && <p className="mt-1 text-sm text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function POStatusPill({ status }: { status: 'Draft' | 'Submitted' | 'Partially Received' | 'Received' | 'Cancelled' }) {
  const map: Record<string, 'good' | 'warn' | 'bad' | 'neutral'> = {
    Draft: 'neutral',
    Submitted: 'warn',
    'Partially Received': 'warn',
    Received: 'good',
    Cancelled: 'bad',
  };
  return <StatusPill kind={map[status]}>{status}</StatusPill>;
}
