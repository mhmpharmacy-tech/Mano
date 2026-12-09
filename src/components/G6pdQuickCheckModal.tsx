import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  PhoneCall,
  Pill,
  Search,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ACUTE_HEMOLYSIS_RED_FLAGS_FA,
  G6PD_SHIELD_QUICK_CHIPS_FA,
  type G6pdSavedMedicationAuditSeverity,
  auditSavedMedicationsForG6pd,
  evaluateG6pdQuery,
  normalizeG6pdText,
} from '../domain/g6pdActiveShield.ts';
import { loadHomeMedicineCabinet } from '../domain/homeMedicineCabinet.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

interface G6pdQuickCheckModalProps {
  open: boolean;
  shieldEnabled: boolean;
  currentMedsFa: string;
  treatmentMedNamesFa: string[];
  onToggleShield: (next: boolean) => void;
  onClose: () => void;
}

function auditSeverityClasses(severity: G6pdSavedMedicationAuditSeverity): {
  box: string;
  badge: string;
} {
  switch (severity) {
    case 'critical':
      return {
        box: 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/70',
        badge: 'border-[var(--mano-danger-border)] text-[var(--mano-danger)]',
      };
    case 'caution':
    case 'unknown':
      return {
        box: 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/70',
        badge: 'border-[var(--mano-gold-border)] text-[var(--mano-gold-ink)]',
      };
    case 'info':
      return {
        box: 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/70',
        badge: 'border-[var(--mano-info-border)] text-[var(--mano-info-ink)]',
      };
    default:
      return {
        box: 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/70',
        badge: 'border-[var(--mano-success-border)] text-[var(--mano-success-ink)]',
      };
  }
}

export const G6pdQuickCheckModal: React.FC<G6pdQuickCheckModalProps> = ({
  open,
  shieldEnabled,
  currentMedsFa,
  treatmentMedNamesFa,
  onToggleShield,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const lookup = useMemo(() => evaluateG6pdQuery(query), [query]);

  const savedAuditItems = useMemo(() => {
    if (!open) return [];
    return auditSavedMedicationsForG6pd({
      cabinetItems: loadHomeMedicineCabinet(),
      treatmentMedNamesFa,
      currentMedsFa,
    });
  }, [open, treatmentMedNamesFa, currentMedsFa]);

  const flaggedCount = useMemo(
    () =>
      savedAuditItems.filter(
        (item) =>
          item.severity === 'critical' ||
          item.severity === 'caution' ||
          item.severity === 'unknown',
      ).length,
    [savedAuditItems],
  );

  if (!open) return null;

  const resultStyles =
    lookup.tier === 'HIGH_AVOID' || lookup.tier === 'HOUSEHOLD_TRIGGER_AVOID'
      ? {
          box: 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]',
          ink: 'text-[var(--mano-danger)]',
        }
      : lookup.tier === 'CAUTION_REGIMEN_DEPENDENT' || lookup.tier === 'UNKNOWN_REQUIRE_REVIEW'
        ? {
            box: 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]',
            ink: 'text-[var(--mano-gold-ink)]',
          }
        : lookup.tier === 'CPIC_LOW_TO_NO_REVIEW'
          ? {
              box: 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]',
              ink: 'text-[var(--mano-info-ink)]',
            }
          : {
              box: 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]',
              ink: 'text-[var(--mano-success-ink)]',
            };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="g6pd-quick-check-title"
      data-testid="g6pd-quick-check-modal"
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
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${
                shieldEnabled
                  ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                  : 'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]'
              }`}
            >
              <Shield className="h-5 w-5 shrink-0" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="g6pd-quick-check-title"
                className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)] sm:text-base"
              >
                بررسی سریع دارو و محرک فاویسم (G6PD)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
                بررسی آفلاین و قطعی بر پایه CPIC 2023 و WHO/AAP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره بررسی فاویسم"
            data-testid="g6pd-modal-close-btn"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-ink)] transition hover:bg-[var(--mano-bg)]"
          >
            <X className="h-5 w-5 shrink-0" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Live Shield Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={shieldEnabled}
            onClick={() => onToggleShield(!shieldEnabled)}
            data-testid="g6pd-modal-shield-toggle"
            className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-right transition ${
              shieldEnabled
                ? 'border-[var(--mano-plum)] bg-[var(--mano-plum-soft)]'
                : 'border-[var(--mano-border)] bg-[var(--mano-bg)]/70'
            }`}
          >
            <div>
              <div
                className={`text-xs font-extrabold sm:text-sm ${
                  shieldEnabled ? 'text-[var(--mano-plum-ink)]' : 'text-[var(--mano-ink)]'
                }`}
              >
                {shieldEnabled ? 'سپر فعال فاویسم (G6PD) روشن است' : 'فعال‌سازی سپر فاویسم برای کودک'}
              </div>
              <div className="mt-0.5 text-xs text-[var(--mano-muted)]">
                همگام با صفحه خانه، کمد دارویی و برگه چاپی ویزیت پزشک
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

          {/* Instant Search Bar */}
          <div className="relative">
            <Search className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 shrink-0 text-[var(--mano-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              data-testid="g6pd-modal-search-input"
              placeholder="نام دارو، ماده مؤثره یا محرک خانگی: باقلا، نفتالین، حنا، داپسون، کوتریموکسازول..."
              className="mano-input pr-10 pl-11 text-xs"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="پاک کردن جست‌وجوی فاویسم"
                data-testid="g6pd-modal-search-clear"
                className="absolute left-1 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
              >
                <X className="h-4 w-4 shrink-0" />
              </button>
            ) : null}
          </div>

          {/* Quick Trigger Chips */}
          <div className="flex flex-wrap gap-1.5">
            {G6PD_SHIELD_QUICK_CHIPS_FA.map((chip) => {
              const active = normalizeG6pdText(query) === normalizeG6pdText(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  data-testid={`g6pd-modal-chip-${chip}`}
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

          {/* Deterministic Verdict Card */}
          {query.trim() ? (
            <div
              data-testid={`g6pd-modal-result-${lookup.tier}`}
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

          {/* Saved Child Medications & Home Cabinet Audit */}
          <div
            data-testid="g6pd-modal-saved-meds-section"
            className="space-y-2.5 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)]/60 p-4"
          >
            <div className="flex items-start gap-2.5">
              <Pill className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mano-plum)]" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h3 className="text-xs font-extrabold text-[var(--mano-ink)] sm:text-sm">
                  بررسی خودکار داروهای ثبت‌شده کودک و کمد خانگی
                </h3>
                <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
                  {savedAuditItems.length === 0
                    ? 'هنوز دارویی در کمد خانگی، برنامه درمانی یا پرونده کودک ثبت نشده است.'
                    : `${toPersianDigits(savedAuditItems.length)} قلم بررسی شد (${toPersianDigits(flaggedCount)} مورد نیازمند توجه یا تأیید داروساز)`}
                </p>
              </div>
            </div>

            {savedAuditItems.length > 0 ? (
              <div className="space-y-2">
                {savedAuditItems.map((item) => {
                  const tone = auditSeverityClasses(item.severity);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setQuery(item.medicationLabelFa)}
                      data-testid={`g6pd-modal-audit-item-${item.id}`}
                      className={`flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-[12px] border px-3 py-2 text-right transition hover:opacity-95 ${tone.box}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-[var(--mano-ink)]">
                          {item.medicationLabelFa}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--mano-muted)]">
                          {item.sourceLabelFa}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-[8px] border bg-[var(--mano-surface)] px-2 py-1 text-[11px] font-extrabold ${tone.badge}`}
                      >
                        {item.badgeFa}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs leading-5 text-[var(--mano-muted)]">
                با ثبت داروهای کودک در پرونده، برنامه درمانی یا کمد خانگی، وضعیت فاویسم آن‌ها به‌صورت خودکار اینجا بررسی می‌شود.
              </p>
            )}
          </div>

          {/* Acute Hemolysis Red Flags */}
          <div
            data-testid="g6pd-modal-red-flags"
            className="space-y-2 rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/75 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--mano-danger)]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>علائم خطر حمله همولیز حاد — مراجعه فوری به اورژانس</span>
              </div>
              <a
                href="tel:115"
                data-testid="g6pd-modal-call-115-btn"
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
              نبودن نام دارو در فهرست به معنی بی‌خطر بودن آن نیست؛ همیشه پیش از مصرف با پزشک یا داروساز تطبیق دهید.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
