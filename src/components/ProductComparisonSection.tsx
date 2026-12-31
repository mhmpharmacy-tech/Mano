import React, { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Shield, AlertTriangle, Verified } from 'lucide-react';
import { SCIENTIFIC_PRODUCT_COMPARISONS } from '../data/productComparison.ts';
import { CLINICAL_REVIEWER_IDENTITY_FA } from '../data/contentRepository.ts';

export const ProductComparisonSection: React.FC<{ embedded?: boolean; scope?: 'skin' | 'devices' }> = ({ embedded = false, scope }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const categories = scope === 'skin'
    ? SCIENTIFIC_PRODUCT_COMPARISONS.filter(category => category.id === 'skin_barrier')
    : scope === 'devices'
      ? SCIENTIFIC_PRODUCT_COMPARISONS.filter(category => ['dosing_tools', 'respiratory_devices'].includes(category.id))
      : SCIENTIFIC_PRODUCT_COMPARISONS;
  const activeCategory = categories[selectedIdx] ?? categories[0];
  if (!activeCategory) return null;

  return (
    <section
      data-testid="scientific-product-comparison-section"
      className={embedded ? 'space-y-4' : 'mano-card space-y-4 p-5'}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--mano-ink)]">
            <ArrowLeftRight className="h-5 w-5 text-[var(--mano-primary)]" />
            <span>{scope === 'skin' ? 'مقایسه علمی مراقبت پوست' : scope === 'devices' ? 'مقایسه علمی ابزارهای مراقبت خانگی' : 'مقایسه علمی محصولات سلامت کودک (بدون تبلیغ تجاری)'}</span>
          </h2>
          <p className="mt-1 text-xs leading-5 text-[var(--mano-muted)]">
            {scope === 'skin' ? 'مقایسه گزینه‌های محافظت از سد پوستی' : scope === 'devices' ? 'مقایسه ابزارهای اندازه‌گیری و وسایل تنفسی' : 'مقایسه بی‌طرفانه ابزارهای اندازه‌گیری، اشکال تب‌بر، محلول‌های آبرسانی و وسایل تنفسی بر پایه AAP، WHO و FDA.'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mano-primary)]">
          <Verified className="h-4 w-4" />
          <span>مستند بالینی</span>
        </span>
      </div>

      {categories.length > 1 ? <div className="flex flex-wrap gap-2" role="tablist" aria-label="دسته‌بندی مقایسه علمی">
        {categories.map((cat, idx) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={idx === selectedIdx}
            onClick={() => setSelectedIdx(idx)}
            className={`min-h-[44px] whitespace-nowrap rounded-[12px] border px-3.5 text-xs font-bold transition-colors ${
              idx === selectedIdx
                ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] hover:text-[var(--mano-ink)]'
            }`}
          >
            {cat.chipLabelFa}
          </button>
        ))}
      </div> : null}

      <div className="border-t border-[var(--mano-hairline)] pt-3">
        <h3 className="text-sm font-bold text-[var(--mano-primary)]">{activeCategory.titleFa}</h3>
        <p className="mt-1 text-xs leading-5 text-[var(--mano-muted)]">{activeCategory.summaryFa}</p>
        <div className="mt-1.5 text-xs text-[var(--mano-muted)]">
          مرجع علمی: {activeCategory.sourceCitationFa} · {CLINICAL_REVIEWER_IDENTITY_FA}
        </div>
      </div>

      <div className="mano-split-grid border-t border-[var(--mano-hairline)]">
        {activeCategory.options.map((option, idx) => {
          const isDanger = option.prosFa.length === 0;
          const toneStyle = option.isGoldStandard
            ? 'bg-[var(--mano-success-soft)]/40'
            : isDanger
              ? 'bg-[var(--mano-danger-soft)]/50'
              : 'bg-[var(--mano-gold-soft)]/40';

          return (
            <div key={idx} className={`space-y-2.5 p-4 ${toneStyle}`}>
              <div className="flex items-start gap-2">
                {option.isGoldStandard ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--mano-primary)]" />
                ) : isDanger ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--mano-danger)]" />
                ) : (
                  <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]" />
                )}
                <div>
                  <h4 className="text-sm font-bold text-[var(--mano-ink)]">{option.nameFa}</h4>
                  <div className="mt-0.5 text-xs text-[var(--mano-muted)]">{option.technicalSpecFa}</div>
                  <div className="mt-1 text-xs font-bold text-[var(--mano-primary)]">
                    نتیجه علمی: {option.clinicalVerdictFa}
                  </div>
                </div>
              </div>

              {option.prosFa.length > 0 ? (
                <div>
                  <div className="text-xs font-bold text-[var(--mano-primary)] dark:text-[var(--mano-success)]">مزایای بالینی و ایمنی:</div>
                  <ul className="mt-1 space-y-1 text-xs leading-5 text-[var(--mano-ink)]">
                    {option.prosFa.map((pro, pIdx) => (
                      <li key={pIdx}>✓ {pro}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {option.cautionsFa.length > 0 ? (
                <div>
                  <div
                    className={`text-xs font-bold ${
                      isDanger ? 'text-[var(--mano-danger)]' : 'text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                    }`}
                  >
                    هشدارها و محدودیت‌های ایمنی:
                  </div>
                  <ul className="mt-1 space-y-1 text-xs leading-5 text-[var(--mano-ink)]">
                    {option.cautionsFa.map((warn, wIdx) => (
                      <li key={wIdx}>• {warn}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
};
