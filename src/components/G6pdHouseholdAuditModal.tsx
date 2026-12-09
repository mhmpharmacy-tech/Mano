import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Home,
  PhoneCall,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ACUTE_HEMOLYSIS_RED_FLAGS_FA } from '../domain/g6pdActiveShield.ts';
import {
  G6PD_HOME_AUDIT_CHECKLIST,
  G6PD_HOUSEHOLD_CATEGORIES,
  G6PD_HOUSEHOLD_ENTRIES,
  G6PD_HOUSEHOLD_QUICK_CHIPS_FA,
  type G6pdHouseholdCategory,
  type G6pdHouseholdRiskLevel,
  type HomeAuditItemState,
  type HomeReadinessSummary,
  getHouseholdEntriesForCategory,
  normalizeHouseholdText,
  scanHouseholdTriggerQuery,
} from '../domain/g6pdHouseholdAudit.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

interface G6pdHouseholdAuditModalProps {
  open: boolean;
  auditStates: Record<string, HomeAuditItemState>;
  readiness: HomeReadinessSummary;
  onSetItemState: (itemId: string, state: HomeAuditItemState) => void;
  onResetAudit: () => void;
  onClose: () => void;
}

function riskClasses(level: G6pdHouseholdRiskLevel): {
  box: string;
  ink: string;
  codeEn: string;
} {
  switch (level) {
    case 'STRICT_AVOID':
      return {
        box: 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]',
        ink: 'text-[var(--mano-danger)]',
        codeEn: 'STRICT AVOID',
      };
    case 'CAUTION_VERIFY':
      return {
        box: 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]',
        ink: 'text-[var(--mano-gold-ink)]',
        codeEn: 'CHECK LABEL',
      };
    case 'USUALLY_TOLERATED':
      return {
        box: 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]',
        ink: 'text-[var(--mano-success-ink)]',
        codeEn: 'USUALLY TOLERATED',
      };
    default:
      return {
        box: 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]',
        ink: 'text-[var(--mano-gold-ink)]',
        codeEn: 'UNKNOWN / VERIFY',
      };
  }
}

export const G6pdHouseholdAuditModal: React.FC<G6pdHouseholdAuditModalProps> = ({
  open,
  auditStates,
  readiness,
  onSetItemState,
  onResetAudit,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<G6pdHouseholdCategory | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const scanResult = useMemo(
    () => scanHouseholdTriggerQuery(query, selectedCategory),
    [query, selectedCategory],
  );
  const browsableEntries = useMemo(
    () => getHouseholdEntriesForCategory(selectedCategory),
    [selectedCategory],
  );

  if (!open) return null;

  const readinessStyles =
    readiness.status === 'ACTION_REQUIRED'
      ? {
          box: 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/85',
          ink: 'text-[var(--mano-danger)]',
          bar: 'bg-[var(--mano-danger)]',
        }
      : readiness.status === 'READY'
        ? {
            box: 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/85',
            ink: 'text-[var(--mano-success-ink)]',
            bar: 'bg-[var(--mano-success)]',
          }
        : readiness.status === 'IN_PROGRESS'
          ? {
              box: 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/85',
              ink: 'text-[var(--mano-gold-ink)]',
              bar: 'bg-[var(--mano-gold)]',
            }
          : {
              box: 'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)]/75',
              ink: 'text-[var(--mano-plum-ink)]',
              bar: 'bg-[var(--mano-plum)]',
            };

  const verdictTone = riskClasses(scanResult.riskLevel);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="g6pd-household-audit-title"
      data-testid="g6pd-household-audit-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[22px] border border-[var(--mano-border)] bg-[var(--mano-surface)] shadow-2xl">
        {/* Sticky Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--mano-border)] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${readinessStyles.box} ${readinessStyles.ink}`}
            >
              <Home className="h-5 w-5 shrink-0" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="g6pd-household-audit-title"
                className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)] sm:text-base"
              >
                پایش محرک‌های خانگی و خوراکی‌های فاویسم
              </h2>
              <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
                اسکن فوری خوراکی، شوینده، پوستی و گیاهی + چک‌لیست ایمنی منزل
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره پایش محرک‌های خانگی"
            data-testid="g6pd-household-modal-close-btn"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-ink)] transition hover:bg-[var(--mano-bg)]"
          >
            <X className="h-5 w-5 shrink-0" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* 1. Live Home-Readiness Progress Card */}
          <div
            data-testid="g6pd-household-readiness-card"
            className={`space-y-2.5 rounded-[16px] border p-4 ${readinessStyles.box}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={`flex items-center gap-2 text-sm font-extrabold ${readinessStyles.ink}`}>
                {readiness.status === 'READY' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{readiness.heroBadgeLabelFa}</span>
              </div>

              {readiness.clearedCount > 0 || readiness.presentTriggerCount > 0 ? (
                <button
                  type="button"
                  onClick={onResetAudit}
                  data-testid="g6pd-household-reset-btn"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold text-[var(--mano-ink)] transition hover:bg-[var(--mano-bg)]"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>شروع مجدد</span>
                </button>
              ) : null}
            </div>

            <p className="text-xs leading-5 text-[var(--mano-ink)]">{readiness.modalHeadlineFa}</p>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--mano-surface)]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${readinessStyles.bar}`}
                style={{ width: `${readiness.progressPercent}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              <span className="rounded-[8px] border border-[var(--mano-success-border)] bg-[var(--mano-surface)] px-2 py-1 text-[var(--mano-success-ink)]">
                ایمن‌شده: {toPersianDigits(readiness.clearedCount)}/{toPersianDigits(readiness.totalCount)}
              </span>
              {readiness.presentTriggerCount > 0 ? (
                <span className="rounded-[8px] border border-[var(--mano-danger-border)] bg-[var(--mano-surface)] px-2 py-1 text-[var(--mano-danger)]">
                  موجود در منزل: {toPersianDigits(readiness.presentTriggerCount)}
                </span>
              ) : null}
              <span className="rounded-[8px] border border-[var(--mano-border)] bg-[var(--mano-surface)] px-2 py-1 text-[var(--mano-muted)]">
                بررسی‌نشده: {toPersianDigits(readiness.unauditedCount)}
              </span>
            </div>
          </div>

          {/* 2. Instant Household & Food Search Bar */}
          <div className="relative">
            <Search className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 shrink-0 text-[var(--mano-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              data-testid="g6pd-household-search-input"
              placeholder="جست‌وجوی خوراکی، شوینده، ماده پوستی یا گیاهی: باقلاپلو، فلافل، عدس، نفتالین، حنا، ویکس..."
              className="mano-input pr-10 pl-11 text-xs"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="پاک کردن جست‌وجوی محرک خانگی"
                data-testid="g6pd-household-search-clear"
                className="absolute left-1 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
              >
                <X className="h-4 w-4 shrink-0" />
              </button>
            ) : null}
          </div>

          {/* Quick-Scan Chips */}
          <div className="flex flex-wrap gap-1.5">
            {G6PD_HOUSEHOLD_QUICK_CHIPS_FA.map((chip) => {
              const active = normalizeHouseholdText(query) === normalizeHouseholdText(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  data-testid={`g6pd-household-chip-${chip}`}
                  className={`min-h-[44px] rounded-[12px] border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-[var(--mano-plum)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum-ink)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)] hover:border-[var(--mano-plum-border)]'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>

          {/* Instant Verdict Card */}
          {query.trim() ? (
            <div
              data-testid={`g6pd-household-scan-result-${scanResult.riskLevel}`}
              className={`space-y-2.5 rounded-[14px] border p-4 ${verdictTone.box}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className={`font-display-fa text-sm font-extrabold ${verdictTone.ink}`}>
                  {scanResult.headlineFa}
                </h3>
                <span className={`rounded-[8px] bg-[var(--mano-surface)] px-2.5 py-1 text-xs font-extrabold ${verdictTone.ink}`}>
                  {scanResult.badgeFa}
                </span>
              </div>
              <p className="text-xs leading-6 text-[var(--mano-ink)]">{scanResult.guidanceFa}</p>
              <div className="rounded-[10px] border border-[var(--mano-border)]/70 bg-[var(--mano-surface)]/85 px-3 py-2 text-xs font-semibold text-[var(--mano-ink)]">
                توصیه ایمن‌تر: {scanResult.saferAlternativeFa}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]" dir="ltr">
                <span className={`font-extrabold ${verdictTone.ink}`}>{verdictTone.codeEn}</span>
                <span className="text-[var(--mano-muted)]">{scanResult.citationFa}</span>
              </div>
            </div>
          ) : null}

          {/* 3. 4-Category Reference Filter + Browsable List */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold text-[var(--mano-ink)] sm:text-sm">
              مرور سریع بر اساس دسته‌بندی محرک‌ها و خوراکی‌ها
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                data-testid="g6pd-household-cat-all"
                className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold transition ${
                  selectedCategory === null
                    ? 'border-[var(--mano-plum)] bg-[var(--mano-plum)] text-white'
                    : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
                }`}
              >
                همه ({toPersianDigits(G6PD_HOUSEHOLD_ENTRIES.length)})
              </button>
              {G6PD_HOUSEHOLD_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    data-testid={`g6pd-household-cat-${cat.id}`}
                    className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold transition ${
                      active
                        ? 'border-[var(--mano-plum)] bg-[var(--mano-plum)] text-white'
                        : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
                    }`}
                  >
                    {cat.labelFa}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              {browsableEntries.map((entry) => {
                const tone = riskClasses(entry.riskLevel);
                const categoryLabel =
                  G6PD_HOUSEHOLD_CATEGORIES.find((c) => c.id === entry.category)?.labelFa ?? '';
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setQuery(entry.nameFa)}
                    data-testid={`g6pd-household-entry-${entry.id}`}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-[12px] border px-3 py-2 text-right transition hover:opacity-95 ${tone.box}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[var(--mano-ink)]">{entry.nameFa}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--mano-muted)]">{categoryLabel}</div>
                    </div>
                    <span
                      className={`shrink-0 rounded-[8px] bg-[var(--mano-surface)] px-2 py-1 text-[11px] font-extrabold ${tone.ink}`}
                    >
                      {entry.badgeFa}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Persisted 8-Point Interactive Home Safety Audit Checklist */}
          <div
            data-testid="g6pd-household-checklist-section"
            className="space-y-2.5 border-t border-[var(--mano-border)] pt-4"
          >
            <div>
              <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                چک‌لیست ذخیره‌شونده پایش ایمنی منزل ({toPersianDigits(G6PD_HOME_AUDIT_CHECKLIST.length)} محور)
              </h3>
              <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
                وضعیت هر بخش را ثبت کنید تا نشان آمادگی منزل روی صفحه خانه به‌روزرسانی شود.
              </p>
            </div>

            <div className="space-y-2.5">
              {G6PD_HOME_AUDIT_CHECKLIST.map((item) => {
                const state = auditStates[item.id] ?? 'unaudited';
                const cardClass =
                  state === 'cleared'
                    ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/35'
                    : state === 'trigger_present'
                      ? 'border-[var(--mano-danger)] bg-[var(--mano-danger-soft)]/55'
                      : 'border-[var(--mano-border)] bg-[var(--mano-bg)]/60';
                return (
                  <div
                    key={item.id}
                    data-testid={`g6pd-checklist-card-${item.id}`}
                    className={`space-y-2 rounded-[14px] border p-3 ${cardClass}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-extrabold text-[var(--mano-plum-ink)]">
                        {item.roomLabelFa}
                      </span>
                      <span
                        className={`font-bold ${
                          state === 'cleared'
                            ? 'text-[var(--mano-success-ink)]'
                            : state === 'trigger_present'
                              ? 'text-[var(--mano-danger)]'
                              : 'text-[var(--mano-muted)]'
                        }`}
                      >
                        {state === 'cleared'
                          ? 'ایمن شد'
                          : state === 'trigger_present'
                            ? 'در منزل هست'
                            : 'بررسی‌نشده'}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-[var(--mano-ink)]">{item.titleFa}</div>
                    <p className="text-xs leading-5 text-[var(--mano-muted)]">{item.detailFa}</p>

                    <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                      {(
                        [
                          {
                            id: 'cleared',
                            labelFa: 'ایمن شد',
                            activeClass: 'border-[var(--mano-success)] bg-[var(--mano-success)] text-white',
                          },
                          {
                            id: 'trigger_present',
                            labelFa: 'در منزل هست',
                            activeClass: 'border-[var(--mano-danger)] bg-[var(--mano-danger)] text-white',
                          },
                          {
                            id: 'unaudited',
                            labelFa: 'بررسی‌نشده',
                            activeClass:
                              'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]',
                          },
                        ] as const
                      ).map((opt) => {
                        const selected = state === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onSetItemState(item.id, opt.id)}
                            data-testid={`g6pd-audit-${item.id}-${opt.id}`}
                            className={`min-h-[44px] rounded-[10px] border px-2 text-xs font-extrabold transition ${
                              selected
                                ? opt.activeClass
                                : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)] hover:bg-[var(--mano-surface-soft)]'
                            }`}
                          >
                            {opt.labelFa}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5. Acute Hemolysis Red Flags + Direct 115 Call */}
          <div
            data-testid="g6pd-household-red-flags"
            className="space-y-2 rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/75 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--mano-danger)]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>علائم خطر حمله همولیز حاد پس از تماس با محرک خانگی</span>
              </div>
              <a
                href="tel:115"
                data-testid="g6pd-household-call-115-btn"
                className="mano-btn-danger min-h-[44px] text-xs font-extrabold"
              >
                <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>تماس فوری ۱۱۵</span>
              </a>
            </div>
            <ul className="list-disc space-y-1 pr-5 text-xs leading-6 text-[var(--mano-ink)]">
              {ACUTE_HEMOLYSIS_RED_FLAGS_FA.map((flag, idx) => (
                <li key={idx}>{flag}</li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--mano-muted)]">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              نبودن محصول یا خوراکی در فهرست به‌معنی ایمنی قطعی نیست؛ همیشه برچسب ترکیبات را بررسی و با پزشک یا داروساز مشورت کنید.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
