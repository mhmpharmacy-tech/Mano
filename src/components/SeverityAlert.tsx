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
      'bg-[#FDECEE] dark:bg-[#4A1D22] border-[#EABAC0] dark:border-[#72443B] text-[#6B1D1D] dark:text-[#FDECEE]',
    title: 'text-[#B93838] dark:text-[#F28B95]',
    iconWrap: 'bg-[#FADADF] dark:bg-[#5E282E] text-[#B93838] dark:text-[#F28B95]',
    Icon: ShieldAlert,
  },
  caution: {
    container:
      'bg-[#FDF5E6] dark:bg-[#332917] border-[#EEDBBE] dark:border-[#5A4929] text-[#6A4008] dark:text-[#F4DFB8]',
    title: 'text-[#8A530B] dark:text-[#E0C997]',
    iconWrap: 'bg-[#F4DFB8] dark:bg-[#473920] text-[#8A530B] dark:text-[#E0C997]',
    Icon: AlertTriangle,
  },
  success: {
    container:
      'bg-[#EDF4EF] dark:bg-[#1C382B] border-[#BEDAC9] dark:border-[#366852] text-[#1D4D37] dark:text-[#DDF5E8]',
    title: 'text-[#426B59] dark:text-[#84C4A8]',
    iconWrap: 'bg-[#DCE8DF] dark:bg-[#244838] text-[#426B59] dark:text-[#84C4A8]',
    Icon: CheckCircle2,
  },
  info: {
    container:
      'bg-[#DCEAF4] dark:bg-[#1A3142] border-[#B8D2E3] dark:border-[#335C7B] text-[#1D405C] dark:text-[#D8EEFA]',
    title: 'text-[#2A587D] dark:text-[#7CC6EE]',
    iconWrap: 'bg-[#DCEAF4] dark:bg-[#223F54] text-[#2A587D] dark:text-[#7CC6EE]',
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
      className={`rounded-2xl border p-4 ${palette.container} ${className}`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${palette.iconWrap}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className={`text-sm font-bold leading-6 ${palette.title}`}>{title}</h3>
          {body ? <p className="text-sm leading-6 whitespace-pre-line">{body}</p> : null}
          {bullets && bullets.length > 0 ? (
            <ul className="list-disc space-y-1 pr-5 text-sm leading-6">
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
