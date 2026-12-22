import React, { useMemo, useState } from 'react';
import { Check, Copy, FileCheck2, ShieldAlert } from 'lucide-react';
import {
  VERIFICATION_AUDIT_STATUS_LABELS_FA,
  VERIFICATION_REGISTER_METRICS,
  buildVerificationAuditDigestFa,
  filterMedicationVerificationAudit,
  type VerificationAuditFilter,
  type VerificationAuditStatus,
} from '../domain/medicationVerificationAudit.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

interface MedicationVerificationAuditCardProps {
  compact?: boolean;
}

const FILTER_ORDER: VerificationAuditFilter[] = [
  'ALL',
  'CONFLICT_HOLD',
  'IRAN_LEAFLET_PENDING',
  'PHOTO_QUARANTINE',
  'FAMILY_VERIFIED',
];

function badgeStyleForStatus(status: VerificationAuditStatus): string {
  switch (status) {
    case 'FAMILY_VERIFIED':
      return 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]';
    case 'IRAN_LEAFLET_PENDING':
      return 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]';
    case 'CONFLICT_HOLD':
    case 'PHOTO_QUARANTINE':
      return 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]';
  }
}

export const MedicationVerificationAuditCard: React.FC<MedicationVerificationAuditCardProps> = ({
  compact = false,
}) => {
  const [filter, setFilter] = useState<VerificationAuditFilter>('ALL');
  const [copied, setCopied] = useState(false);

  const items = useMemo(() => filterMedicationVerificationAudit(filter), [filter]);
  const m = VERIFICATION_REGISTER_METRICS;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildVerificationAuditDigestFa());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      data-testid="medication-verification-audit-desk"
      className={`mano-card space-y-3 border-[var(--mano-info-border)] ${compact ? 'p-4' : 'p-5'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--mano-info-soft)] text-[var(--mano-info)]">
            <FileCheck2 className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
              میز ممیزی نهایی بانک دارویی و بروشورهای ایران (REVIEW_ONLY)
            </h3>
            <p className="mt-0.5 text-xs leading-5 text-[var(--mano-muted)]">
              ردیابی اقلام در انتظار بروشور کارتن ایران، تعارض‌های غلظت/نگهداری و قرنطینه تصاویر؛ غیرقابل انتشار مستقیم برای خانواده.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          data-testid="audit-desk-copy-btn"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-xs font-bold text-[var(--mano-ink)] hover:border-[var(--mano-primary)]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[var(--mano-success)]" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'کپی شد' : 'کپی گزارش ممیزی'}</span>
        </button>
      </div>

      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-2.5 text-xs">
          <div className="text-[var(--mano-muted)]">مرز خانواده / داروساز</div>
          <div className="mt-0.5 font-extrabold text-[var(--mano-primary)]">
            {toPersianDigits(m.familyMonographsCount)} تایید · {toPersianDigits(m.pharmacistKbCount)} KB
          </div>
        </div>
        <div className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-2.5 text-xs">
          <div className="text-[var(--mano-muted)]">بروشور رقیق‌سازی</div>
          <div className="mt-0.5 font-extrabold text-[var(--mano-gold-ink)]">
            {toPersianDigits(m.reconstitutionLeafletsPending)} از {toPersianDigits(m.reconstitutionTotalSkus)} در انتظار
          </div>
        </div>
        <div className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-2.5 text-xs">
          <div className="text-[var(--mano-muted)]">نگهداری موقت</div>
          <div className="mt-0.5 font-extrabold text-[var(--mano-gold-ink)]">
            {toPersianDigits(m.provisionalStorageCount)} مورد (۰ بروشور ایران)
          </div>
        </div>
        <div className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-2.5 text-xs">
          <div className="text-[var(--mano-muted)]">قرنطینه و مسدودسازی عکس</div>
          <div className="mt-0.5 font-extrabold text-[var(--mano-danger)]">
            {toPersianDigits(m.quarantinedWatermarkPhotos)} واترمارک · {toPersianDigits(m.blockedFormulaAssets)} مسدود
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {FILTER_ORDER.map((f) => (
          <button
            key={f}
            type="button"
            data-testid={`audit-filter-${f}`}
            onClick={() => setFilter(f)}
            className={`min-h-[36px] rounded-xl border px-3 text-xs font-bold transition-colors ${
              filter === f
                ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
            }`}
          >
            {VERIFICATION_AUDIT_STATUS_LABELS_FA[f]}
          </button>
        ))}
      </div>

      {/* Audit Items */}
      <div className="space-y-2.5">
        {items.map((item) => (
          <article
            key={item.id}
            data-testid={`audit-item-${item.id}`}
            className="space-y-1.5 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)]/70 p-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-[var(--mano-ink)]">{item.titleFa}</div>
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${badgeStyleForStatus(item.status)}`}>
                {item.statusBadgeFa}
              </span>
            </div>
            <p className="leading-6 text-[var(--mano-muted)]">{item.scopeNoteFa}</p>
            <div className="flex items-start gap-1.5 font-semibold text-[var(--mano-ink)]">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--mano-gold)]" />
              <span>اقدام لازم: {item.requiredActionFa}</span>
            </div>
            <div dir="ltr" className="text-[11px] text-[var(--mano-muted)]">
              Ref: {item.evidenceRef} · publishToFamily={String(item.publishToFamilyAllowed)}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
