import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Search,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ACUTE_HEMOLYSIS_RED_FLAGS_FA,
  G6PD_SHIELD_QUICK_CHIPS_FA,
  evaluateG6pdQuery,
  loadG6pdShieldEnabled,
  normalizeG6pdText,
  saveG6pdShieldEnabled,
} from '../domain/g6pdActiveShield.ts';
import { useMano } from '../state/ManoStore.tsx';

export const G6pdActiveShieldCard: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { notify } = useMano();
  const [shieldEnabled, setShieldEnabled] = useState<boolean>(() => loadG6pdShieldEnabled());
  const [query, setQuery] = useState<string>('');

  const lookup = useMemo(() => evaluateG6pdQuery(query), [query]);

  const toggleShield = () => {
    const next = !shieldEnabled;
    setShieldEnabled(next);
    saveG6pdShieldEnabled(next);
    notify(
      next
        ? 'سپر فعال فاویسم (G6PD) روشن شد — هشدار خودکار در کمد دارویی، صفحه اصلی و برگه مطب فعال است.'
        : 'سپر فعال فاویسم غیرفعال شد.',
      next ? 'success' : 'info',
    );
  };

  const resultStyles =
    lookup.tier === 'HIGH_AVOID' || lookup.tier === 'HOUSEHOLD_TRIGGER_AVOID'
      ? {
          box: 'border-[var(--mano-danger-border)] border-r-[4px] border-r-[var(--mano-danger)] bg-[var(--mano-danger-soft)]',
          ink: 'text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]',
        }
      : lookup.tier === 'CAUTION_REGIMEN_DEPENDENT' || lookup.tier === 'UNKNOWN_REQUIRE_REVIEW'
        ? {
            box: 'border-[var(--mano-gold-border)] border-r-[4px] border-r-[var(--mano-gold)] bg-[var(--mano-gold-soft)]',
            ink: 'text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]',
          }
        : lookup.tier === 'CPIC_LOW_TO_NO_REVIEW'
          ? {
              box: 'border-[var(--mano-info-border)] border-r-[4px] border-r-[var(--mano-info)] bg-[var(--mano-info-soft)]',
              ink: 'text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]',
            }
          : {
              box: 'border-[var(--mano-success-border)] border-r-[4px] border-r-[var(--mano-success)] bg-[var(--mano-success-soft)]',
              ink: 'text-[var(--mano-success-ink)] dark:text-[var(--mano-success)]',
            };

  return (
    <section
      data-testid="g6pd-active-shield-card"
      className={
        embedded
          ? 'mano-sheet-section mano-sheet-band-lavender space-y-4'
          : `mano-card space-y-4 p-5 ${
              shieldEnabled ? 'border-[var(--mano-plum)]' : 'border-[var(--mano-plum-border)]'
            }`
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]">
            <Shield className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              سپر فعال فاویسم (کمبود آنزیم G6PD)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              بررسی داروهای پرخطر (CPIC 2023)، محرک‌های خانگی و هشدار خودکار در کمد دارویی و برگه مطب
            </p>
          </div>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={shieldEnabled}
        onClick={toggleShield}
        data-testid="g6pd-shield-toggle"
        className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-right transition ${
          shieldEnabled
            ? 'border-[var(--mano-plum)] bg-[var(--mano-plum-soft)]'
            : 'border-[var(--mano-border)] bg-[var(--mano-bg)]/70'
        }`}
      >
        <div>
          <div
            className={`text-sm font-extrabold ${
              shieldEnabled ? 'text-[var(--mano-plum-ink)]' : 'text-[var(--mano-ink)]'
            }`}
          >
            {shieldEnabled ? 'سپر فاویسم برای کودک فعال است' : 'کودک مبتلا به فاویسم (G6PD) است؟'}
          </div>
          <div className="mt-0.5 text-xs text-[var(--mano-muted)]">
            {shieldEnabled
              ? 'هشدار فاویسم در صفحه اصلی، کمد داروی خانگی و کارت خلاصه چاپی پزشک فعال شد.'
              : 'با فعال‌سازی، کمد دارویی و برگه چاپی مطب به‌طور خودکار هشدار G6PD نمایش می‌دهند.'}
          </div>
        </div>
        <span
          className={`inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition ${
            shieldEnabled ? 'justify-start bg-[var(--mano-plum)]' : 'justify-end bg-[var(--mano-border)]'
          }`}
        >
          <span className="h-5 w-5 rounded-full bg-white" />
        </span>
      </button>

      <div className="relative">
        <Search className="pointer-events-none absolute right-3.5 top-4 h-4 w-4 text-[var(--mano-muted)]" />
        <input
          type="search"
          aria-label="جست‌وجوی دارو یا محرک خانگی برای بررسی فاویسم"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          data-testid="g6pd-search-input"
          placeholder="بررسی دارو یا محرک خانگی: باقلا، نفتالین، حنا، کوتریموکسازول، نیتروفورانتوئین، آسپرین..."
          className="mano-input pr-10 pl-11 text-xs"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="پاک کردن جست‌وجوی فاویسم"
            data-testid="g6pd-search-clear"
            className="absolute left-1 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {G6PD_SHIELD_QUICK_CHIPS_FA.map((chip) => {
          const active = normalizeG6pdText(query) === normalizeG6pdText(chip);
          return (
            <button
              key={chip}
              type="button"
              onClick={() => setQuery(chip)}
              data-testid={`g6pd-chip-${chip}`}
              className={`min-h-[44px] rounded-[14px] border px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? 'border-[var(--mano-plum)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum-ink)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {query.trim() ? (
        <div
          data-testid={`g6pd-result-${lookup.tier}`}
          className={`space-y-2 rounded-[14px] border p-4 ${resultStyles.box}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={`font-display-fa text-sm font-extrabold ${resultStyles.ink}`}>
              {lookup.headlineFa}
            </h3>
            <span className={`rounded-[8px] bg-[var(--mano-surface)] px-2.5 py-1 text-xs font-extrabold ${resultStyles.ink}`}>
              {lookup.badgeFa}
            </span>
          </div>
          <p className="text-xs leading-6 text-[var(--mano-ink)]">{lookup.guidanceFa}</p>
          <div className="text-xs font-medium text-[var(--mano-muted)]" dir="ltr">
            {lookup.citationFa}
          </div>
        </div>
      ) : null}

      <div
        data-testid="g6pd-hemolysis-red-flags"
        className="space-y-2 rounded-[14px] border border-[var(--mano-danger-border)] border-r-[4px] border-r-[var(--mano-danger)] bg-[var(--mano-danger-soft)]/85 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--mano-danger)]" />
            <span>علائم خطر حمله همولیز حاد — مراجعه فوری به اورژانس</span>
          </div>
          <span
            data-testid="g6pd-er-referral-badge"
            className="inline-flex items-center rounded-full bg-[var(--mano-danger-solid)] px-3 py-1 text-xs font-extrabold text-[var(--mano-on-danger)]"
          >
            مراجعه فوری به مرکز اورژانس
          </span>
        </div>
        <ul className="list-disc space-y-1 pr-5 text-xs leading-6 text-[var(--mano-ink)]">
          {ACUTE_HEMOLYSIS_RED_FLAGS_FA.map((flag, i) => (
            <li key={i}>{flag}</li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-2 text-xs text-[var(--mano-muted)]">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>
          نبودن نام دارو در فهرست به معنی بی‌خطر بودن آن نیست؛ همیشه پیش از مصرف با پزشک یا داروساز تطبیق دهید.
        </span>
      </div>
    </section>
  );
};
