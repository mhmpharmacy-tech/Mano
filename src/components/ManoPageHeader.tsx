import React from 'react';
import { ArrowRight } from 'lucide-react';

export type ManoHeaderAccentTone = 'emerald' | 'coral' | 'sky' | 'lavender' | 'olive' | 'gold';

const TONE_MAP: Record<
  ManoHeaderAccentTone,
  {
    borderClass: string;
    gradientClass: string;
    barClass: string;
    eyebrowClass: string;
    mascotBoxClass: string;
  }
> = {
  emerald: {
    borderClass: 'border-[var(--mano-primary-border)]/80',
    gradientClass: 'bg-gradient-to-l from-[var(--mano-primary-soft)]/80 via-[var(--mano-surface)] to-[var(--mano-surface)]',
    barClass: 'bg-[var(--mano-primary)]',
    eyebrowClass: 'text-[var(--mano-primary)]',
    mascotBoxClass: 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)]/65',
  },
  coral: {
    borderClass: 'border-[var(--mano-danger-border)]/85',
    gradientClass: 'bg-gradient-to-l from-[var(--mano-danger-soft)]/80 via-[var(--mano-surface)] to-[var(--mano-surface)]',
    barClass: 'bg-[var(--mano-danger)]',
    eyebrowClass: 'text-[var(--mano-danger)]',
    mascotBoxClass: 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/65',
  },
  sky: {
    borderClass: 'border-[var(--mano-info-border)]/85',
    gradientClass: 'bg-gradient-to-l from-[var(--mano-info-soft)]/80 via-[var(--mano-surface)] to-[var(--mano-surface)]',
    barClass: 'bg-[var(--mano-info-ink)]',
    eyebrowClass: 'text-[var(--mano-info-ink)]',
    mascotBoxClass: 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/65',
  },
  lavender: {
    borderClass: 'border-[var(--mano-plum-border)]/85',
    gradientClass: 'bg-gradient-to-l from-[var(--mano-plum-soft)]/80 via-[var(--mano-surface)] to-[var(--mano-surface)]',
    barClass: 'bg-[var(--mano-plum)]',
    eyebrowClass: 'text-[var(--mano-plum)]',
    mascotBoxClass: 'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)]/65',
  },
  olive: {
    borderClass: 'border-[var(--mano-success-border)]/85',
    gradientClass: 'bg-gradient-to-l from-[var(--mano-success-soft)]/80 via-[var(--mano-surface)] to-[var(--mano-surface)]',
    barClass: 'bg-[var(--mano-success)]',
    eyebrowClass: 'text-[var(--mano-success)]',
    mascotBoxClass: 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/65',
  },
  gold: {
    borderClass: 'border-[var(--mano-gold-border)]/85',
    gradientClass: 'bg-gradient-to-l from-[var(--mano-gold-soft)]/80 via-[var(--mano-surface)] to-[var(--mano-surface)]',
    barClass: 'bg-[var(--mano-gold-ink)] dark:bg-[var(--mano-gold)]',
    eyebrowClass: 'text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]',
    mascotBoxClass: 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/65',
  },
};

interface ManoPageHeaderProps {
  titleFa: string;
  descriptionFa: string;
  accentTone?: ManoHeaderAccentTone;
  eyebrowFa?: string;
  onBackHome: () => void;
  backLabelFa?: string;
  actions?: React.ReactNode;
  withMascot?: boolean;
  variant?: 'standalone' | 'sheet';
  density?: 'regular' | 'compact';
  className?: string;
  testId?: string;
}

export const ManoPageHeader: React.FC<ManoPageHeaderProps> = ({
  titleFa,
  descriptionFa,
  accentTone = 'emerald',
  eyebrowFa,
  onBackHome,
  backLabelFa = 'خانه',
  actions,
  withMascot = true,
  variant = 'standalone',
  density = 'regular',
  className = '',
  testId,
}) => {
  const tone = TONE_MAP[accentTone];
  const compact = density === 'compact';
  const padding = compact ? 'px-3 py-2.5 sm:px-5 sm:py-3' : 'px-4 py-4 sm:px-6 sm:py-5';
  const containerClass =
    variant === 'sheet'
      ? `mano-page-intro-sheet border-b border-[var(--mano-hairline)] ${tone.gradientClass} ${padding} ${className}`
      : `mano-card-reveal rounded-[24px] border ${tone.borderClass} ${tone.gradientClass} ${padding} shadow-[var(--mano-shadow-glass)] backdrop-blur-lg ${className}`;

  return (
    <header
      data-testid={testId}
      data-density={compact ? 'compact' : undefined}
      className={containerClass}
    >
      <div className={compact ? "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:items-center" : "flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"}>
        <div className={compact ? "flex min-w-0 items-start gap-2" : "flex w-full min-w-0 items-start gap-3.5 sm:w-auto sm:flex-1"}>
          <span aria-hidden="true" className={`h-11 w-1 shrink-0 rounded-full ${tone.barClass}`} />

          {withMascot ? (
            <span
              aria-hidden="true"
              className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border p-2 sm:flex ${tone.mascotBoxClass}`}
            >
              <img
                src="/assets/images/mano-orbit-transparent.png"
                alt=""
                className="h-full w-full object-contain"
                referrerPolicy="no-referrer"
              />
            </span>
          ) : null}

          <div className="min-w-0 flex-1">
            {eyebrowFa ? (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold text-[var(--mano-muted)]">مانو کید</span>
                <span aria-hidden="true" className="text-[var(--mano-muted)]/60">/</span>
                <span className={`font-extrabold ${tone.eyebrowClass}`}>{eyebrowFa}</span>
              </div>
            ) : null}
            <h1 className="font-display-fa mt-0.5 break-words text-lg font-bold leading-relaxed text-[var(--mano-ink)] sm:text-xl">
              {titleFa}
            </h1>
            <p className={compact ? 'mt-1 break-words text-xs leading-6 text-[var(--mano-ink)] sm:text-sm' : 'mt-1 break-words text-sm leading-relaxed text-[var(--mano-muted)]'}>{descriptionFa}</p>
          </div>
        </div>

        <div className={compact ? "flex min-w-0 flex-wrap items-center gap-2" : "flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto"}>
          {actions}
          <button
            type="button"
            onClick={onBackHome}
            className={compact ? "mano-btn-outline min-h-[44px] rounded-xl px-2.5 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2" : "mano-btn-outline rounded-full text-xs font-bold"}
          >
            <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>{backLabelFa}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
