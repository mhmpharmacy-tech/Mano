import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { AlertSeverity } from '../domain/models.ts';

interface SeverityAlertProps {
  severity: AlertSeverity;
  title: string;
  body?: string;
  bullets?: string[];
  className?: string;
  testId?: string;
  children?: React.ReactNode;
}

const STYLE_MAP: Record<
  AlertSeverity,
  { container: string; title: string; iconWrap: string; Icon: React.FC<{ className?: string }> }
> = {
  danger: {
    container:
      'bg-[var(--mano-danger-soft)] border-[var(--mano-danger-border)] border-r-[4px] border-r-[var(--mano-danger)] text-[var(--mano-ink)]',
    title: 'text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]',
    iconWrap: 'bg-[var(--mano-danger-soft-hover)] text-[var(--mano-danger)]',
    Icon: ShieldAlert,
  },
  caution: {
    container:
      'bg-[var(--mano-gold-soft)] border-[var(--mano-gold-border)] border-r-[4px] border-r-[var(--mano-gold)] text-[var(--mano-ink)]',
    title: 'text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]',
    iconWrap: 'bg-[var(--mano-gold-soft-hover)] text-[var(--mano-gold)]',
    Icon: AlertTriangle,
  },
  success: {
    container:
      'bg-[var(--mano-success-soft)] border-[var(--mano-success-border)] border-r-[4px] border-r-[var(--mano-success)] text-[var(--mano-ink)]',
    title: 'text-[var(--mano-success-ink)] dark:text-[var(--mano-success)]',
    iconWrap: 'bg-[var(--mano-success-soft-hover)] text-[var(--mano-success)]',
    Icon: CheckCircle2,
  },
  info: {
    container:
      'bg-[var(--mano-info-soft)] border-[var(--mano-info-border)] border-r-[4px] border-r-[var(--mano-info)] text-[var(--mano-ink)]',
    title: 'text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]',
    iconWrap: 'bg-[var(--mano-info-soft-hover)] text-[var(--mano-info)]',
    Icon: Info,
  },
};

export const SeverityAlert: React.FC<SeverityAlertProps> = ({
  severity,
  title,
  body,
  bullets,
  className = '',
  testId,
  children,
}) => {
  const palette = STYLE_MAP[severity];
  const Icon = palette.Icon;

  return (
    <div
      role={severity === 'danger' ? 'alert' : 'status'}
      data-testid={testId}
      className={`rounded-[18px] border p-4 ${palette.container} ${className}`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${palette.iconWrap}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className={`font-display-fa text-sm font-bold leading-6 ${palette.title}`}>{title}</h3>
          {body ? <p className="text-sm leading-6 whitespace-pre-line text-[var(--mano-ink)]">{body}</p> : null}
          {bullets && bullets.length > 0 ? (
            <ul className="list-disc space-y-1 pr-5 text-sm leading-6 text-[var(--mano-ink)]">
              {bullets.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : null}
          {children ? <div className="pt-2">{children}</div> : null}
        </div>
      </div>
    </div>
  );
};
