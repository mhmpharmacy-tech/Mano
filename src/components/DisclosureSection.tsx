import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export type DisclosureTone = 'default' | 'sage' | 'warm' | 'info' | 'plum';

const TONE_SUMMARY_MAP: Record<DisclosureTone, string> = {
  default: 'hover:bg-[var(--mano-surface-soft)]/70',
  sage: 'bg-[var(--mano-band-sage)]/55 hover:bg-[var(--mano-band-sage)]/90',
  warm: 'bg-[var(--mano-band-warm)]/65 hover:bg-[var(--mano-band-warm)]/95',
  info: 'bg-[var(--mano-info-soft)]/50 hover:bg-[var(--mano-info-soft)]/85',
  plum: 'bg-[var(--mano-plum-soft)]/50 hover:bg-[var(--mano-plum-soft)]/85',
};

const TONE_BODY_MAP: Record<DisclosureTone, string> = {
  default: '',
  sage: 'bg-[var(--mano-band-sage)]/25',
  warm: 'bg-[var(--mano-band-warm)]/25',
  info: 'bg-[var(--mano-info-soft)]/20',
  plum: 'bg-[var(--mano-plum-soft)]/20',
};

interface DisclosureSectionProps {
  titleFa: string;
  subtitleFa?: string;
  badgeFa?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  tone?: DisclosureTone;
  variant?: 'sheet' | 'standalone';
  density?: 'comfortable' | 'compact';
  className?: string;
  bodyClassName?: string;
  testId?: string;
  summaryTestId?: string;
  children: React.ReactNode;
}

export const DisclosureSection: React.FC<DisclosureSectionProps> = ({
  titleFa,
  subtitleFa,
  badgeFa,
  icon,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  tone = 'default',
  variant = 'sheet',
  density = 'comfortable',
  className = '',
  bodyClassName = '',
  testId,
  summaryTestId,
  children,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const toggleOpen = () => {
    const next = !open;
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const contentId = useId();
  const wrapperClass =
    variant === 'standalone'
      ? 'mano-disclosure overflow-hidden rounded-[22px] border border-[var(--mano-glass-edge)] bg-[var(--mano-glass-strong)] shadow-[var(--mano-shadow-glass)] transition-shadow duration-300'
      : 'mano-disclosure';

  return (
    <section
      data-testid={testId}
      data-open={open ? 'true' : 'false'}
      className={`${wrapperClass} ${className}`}
    >
      <button
        type="button"
        data-testid={summaryTestId}
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggleOpen}
        className={`flex ${density === 'compact' ? 'min-h-[44px] py-2' : 'min-h-[48px] py-3'} w-full cursor-pointer select-none items-center justify-between gap-3 px-4 text-right transition-all duration-300 ease-[var(--mano-ease-spring)] active:scale-[0.992] sm:px-5 ${TONE_SUMMARY_MAP[tone]}`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {icon ? (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--mano-surface)]/80 text-[var(--mano-primary)] ring-1 ring-[var(--mano-hairline)] transition-transform duration-300">
              {icon}
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[var(--mano-ink)]">{titleFa}</span>
              {badgeFa ? (
                <span className="rounded-full bg-[var(--mano-surface)]/90 px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-muted)] ring-1 ring-[var(--mano-hairline)]">
                  {badgeFa}
                </span>
              ) : null}
            </div>
            {subtitleFa ? (
              <p className="mt-0.5 text-xs leading-5 text-[var(--mano-muted)]">{subtitleFa}</p>
            ) : null}
          </div>
        </div>
        <ChevronDown
          aria-hidden="true"
          className="mano-disclosure-chevron h-5 w-5 shrink-0 text-[var(--mano-muted)]"
        />
      </button>
      <div
        id={contentId}
        aria-hidden={!open}
        inert={!open}
        className="mano-disclosure-collapse"
      >
        <div className="mano-disclosure-collapse-inner">
          <div className={`mano-disclosure-content border-t border-[var(--mano-hairline)] px-4 py-3.5 sm:px-5 sm:py-4 ${TONE_BODY_MAP[tone]} ${bodyClassName}`}>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};
