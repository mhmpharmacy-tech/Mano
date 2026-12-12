import React from 'react';
import { AlertTriangle, CheckCircle2, Home, Search, Shield } from 'lucide-react';
import type { HomeReadinessSummary } from '../domain/g6pdHouseholdAudit.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

interface HeroG6pdShieldStripProps {
  shieldEnabled: boolean;
  profileHintDetected: boolean;
  flaggedSavedCount: number;
  homeReadinessSummary?: HomeReadinessSummary;
  onToggleShield: (next: boolean) => void;
  onOpenQuickCheck: () => void;
  onOpenHouseholdAudit?: () => void;
  embedded?: boolean;
}

function readinessBadgeClasses(summary: HomeReadinessSummary): string {
  switch (summary.status) {
    case 'ACTION_REQUIRED':
      return 'border-[var(--mano-danger)] bg-[var(--mano-surface)] text-[var(--mano-danger)]';
    case 'READY':
      return 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]';
    case 'IN_PROGRESS':
      return 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]';
    default:
      return 'border-[var(--mano-border)] bg-[var(--mano-surface)]/85 text-[var(--mano-muted)]';
  }
}

export const HeroG6pdShieldStrip: React.FC<HeroG6pdShieldStripProps> = ({
  shieldEnabled,
  profileHintDetected,
  flaggedSavedCount,
  homeReadinessSummary,
  onToggleShield,
  onOpenQuickCheck,
  onOpenHouseholdAudit,
  embedded = false,
}) => {
  const hasHouseholdDanger = homeReadinessSummary?.status === 'ACTION_REQUIRED';

  if (shieldEnabled) {
    const hasFlags = flaggedSavedCount > 0 || hasHouseholdDanger;
    return (
      <div
        data-testid="hero-g6pd-active-banner"
        className={`space-y-2.5 transition-all ${
          embedded
            ? hasFlags
              ? 'mano-sheet-section mano-sheet-band-danger'
              : 'mano-sheet-section mano-sheet-band-lavender text-[var(--mano-plum-ink)] dark:text-[var(--mano-plum)]'
            : `rounded-[18px] border-2 p-3.5 ${
                hasFlags
                  ? 'border-[var(--mano-danger)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]'
                  : 'border-[var(--mano-plum)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum-ink)] dark:text-[var(--mano-plum)]'
              }`
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-start gap-2.5">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white ${
                hasFlags ? 'bg-[var(--mano-danger)]' : 'bg-[var(--mano-plum)]'
              }`}
            >
              {hasFlags ? (
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-display-fa text-xs font-extrabold sm:text-sm">
                  سپر فاویسم (G6PD) فعال است
                </span>
                <span
                  dir="ltr"
                  className="rounded-md border border-current/40 bg-[var(--mano-surface)] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide"
                >
                  G6PD ACTIVE
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-5 text-[var(--mano-ink)]">
                {hasHouseholdDanger && homeReadinessSummary
                  ? homeReadinessSummary.modalHeadlineFa
                  : flaggedSavedCount > 0
                    ? `${toPersianDigits(flaggedSavedCount)} داروی ثبت‌شده نیازمند بررسی فاویسم است — پرهیز از باقلا، نفتالین و حنا`
                    : 'پایش خودکار در خانه، کمد دارویی و برگه چاپی ویزیت پزشک روشن است'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={true}
            aria-label="تغییر وضعیت سپر فاویسم G6PD"
            onClick={() => onToggleShield(false)}
            data-testid="hero-g6pd-toggle"
            className="inline-flex min-h-[44px] min-w-[48px] shrink-0 items-center justify-center rounded-full px-1"
          >
            <span
              className={`inline-flex h-7 w-12 items-center justify-start rounded-full p-1 transition ${
                hasFlags ? 'bg-[var(--mano-danger)]' : 'bg-[var(--mano-plum)]'
              }`}
            >
              <span className="h-5 w-5 rounded-full bg-white" />
            </span>
          </button>
        </div>

        {homeReadinessSummary ? (
          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="hero-g6pd-home-readiness-badge"
              className={`inline-flex items-center gap-1.5 rounded-[10px] border px-2.5 py-1 text-[11px] font-extrabold ${readinessBadgeClasses(homeReadinessSummary)}`}
            >
              {homeReadinessSummary.status === 'READY' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : homeReadinessSummary.status === 'ACTION_REQUIRED' ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{homeReadinessSummary.heroBadgeLabelFa}</span>
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onOpenQuickCheck}
            data-testid="hero-g6pd-quick-check-btn"
            className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:opacity-95 ${
              hasFlags ? 'bg-[var(--mano-danger)]' : 'bg-[var(--mano-plum)]'
            }`}
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>بررسی دارو</span>
          </button>

          {onOpenHouseholdAudit ? (
            <button
              type="button"
              onClick={onOpenHouseholdAudit}
              data-testid="hero-g6pd-household-audit-btn"
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] border bg-[var(--mano-surface)] px-3.5 py-2.5 text-xs font-extrabold transition hover:opacity-95 ${
                hasFlags
                  ? 'border-[var(--mano-danger)] text-[var(--mano-danger)]'
                  : 'border-[var(--mano-plum)] text-[var(--mano-plum-ink)]'
              }`}
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>پایش خانه و خوراکی</span>
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="hero-g6pd-compact-pill"
      className={`space-y-2 transition-all ${
        embedded
          ? hasHouseholdDanger
            ? 'mano-sheet-section mano-sheet-band-danger'
            : profileHintDetected
              ? 'mano-sheet-section mano-sheet-band-warm text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
              : 'mano-sheet-section mano-sheet-band-lavender text-[var(--mano-ink)]'
          : `rounded-[16px] border px-3 py-2.5 backdrop-blur-sm ${
              hasHouseholdDanger
                ? 'border-[var(--mano-danger)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]'
                : profileHintDetected
                  ? 'border-[var(--mano-gold)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                  : 'border-[var(--mano-primary-border)]/70 bg-[var(--mano-surface)]/80 text-[var(--mano-family-hero-ink)] dark:border-white/20 dark:bg-white/10'
            }`
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              hasHouseholdDanger
                ? 'bg-[var(--mano-danger)]/20 text-[var(--mano-danger)]'
                : profileHintDetected
                  ? 'bg-[var(--mano-gold)]/20 text-[var(--mano-gold-ink)]'
                  : 'bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]'
            }`}
          >
            {profileHintDetected || hasHouseholdDanger ? (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold">
              {profileHintDetected
                ? 'سابقه فاویسم در پرونده — فعال‌سازی سپر'
                : 'سپر فاویسم (G6PD): غیرفعال'}
            </div>
            <div
              data-testid="hero-g6pd-home-readiness-badge"
              className="truncate text-[11px] text-[var(--mano-family-hero-muted)]"
            >
              {homeReadinessSummary?.heroBadgeLabelFa ?? 'بررسی سریع داروهای ممنوع و محرک‌های خانگی'}
            </div>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={false}
          aria-label="فعال‌سازی سپر فاویسم G6PD"
          onClick={() => onToggleShield(true)}
          data-testid="hero-g6pd-toggle"
          className="inline-flex min-h-[44px] min-w-[48px] shrink-0 items-center justify-center rounded-full px-1"
        >
          <span className="inline-flex h-7 w-12 items-center justify-end rounded-full bg-[var(--mano-border)] p-1 transition">
            <span className="h-5 w-5 rounded-full bg-white" />
          </span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onOpenQuickCheck}
          data-testid="hero-g6pd-quick-check-btn"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] px-3 text-xs font-extrabold text-[var(--mano-plum-ink)] transition hover:opacity-90"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>بررسی دارو</span>
        </button>

        {onOpenHouseholdAudit ? (
          <button
            type="button"
            onClick={onOpenHouseholdAudit}
            data-testid="hero-g6pd-household-audit-btn"
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border px-3 text-xs font-extrabold transition hover:opacity-90 ${
              hasHouseholdDanger
                ? 'border-[var(--mano-danger)] bg-[var(--mano-danger)] text-white'
                : 'border-[var(--mano-success-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
            }`}
          >
            <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>پایش خانه و خوراکی</span>
          </button>
        ) : null}
      </div>
    </div>
  );
};
