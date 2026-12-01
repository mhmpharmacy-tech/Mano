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
      'bg-[#FCECE7] dark:bg-[#3A201E] border-[#F2C9BE] dark:border-[#6B3934] text-[#8E2B1E] dark:text-[#FCECE7]',
    title: 'text-[#B84231] dark:text-[#F49586]',
    iconWrap: 'bg-[#F9DDD4] dark:bg-[#522A27] text-[#B84231] dark:text-[#F49586]',
    Icon: ShieldAlert,
  },
  caution: {
    container:
      'bg-[#FBF1DC] dark:bg-[#332714] border-[#EAD19E] dark:border-[#5C4624] text-[#6B410B] dark:text-[#F8E3B8]',
    title: 'text-[#74450A] dark:text-[#F0C674]',
    iconWrap: 'bg-[#F5E3BE] dark:bg-[#49371D] text-[#74450A] dark:text-[#F0C674]',
    Icon: AlertTriangle,
  },
  success: {
    container:
      'bg-[#E7F3E8] dark:bg-[#173224] border-[#C4E0C7] dark:border-[#2B5C41] text-[#1D5436] dark:text-[#E7F3E8]',
    title: 'text-[#266B45] dark:text-[#7ED4A3]',
    iconWrap: 'bg-[#D6ECDA] dark:bg-[#224734] text-[#266B45] dark:text-[#7ED4A3]',
    Icon: CheckCircle2,
  },
  info: {
    container:
      'bg-[#E1F1F7] dark:bg-[#142E3D] border-[#BCDCE9] dark:border-[#28536B] text-[#124C66] dark:text-[#D8F1FC]',
    title: 'text-[#124C66] dark:text-[#75C9EE]',
    iconWrap: 'bg-[#CEE7F1] dark:bg-[#1E4155] text-[#165E7D] dark:text-[#75C9EE]',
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
          <h3 className={`font-display-fa text-sm font-bold leading-6 ${palette.title}`}>{title}</h3>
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
