import React, { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Shield, AlertTriangle, Verified } from 'lucide-react';
import { SCIENTIFIC_PRODUCT_COMPARISONS } from '../data/productComparison.ts';
import { CLINICAL_REVIEWER_IDENTITY_FA } from '../data/contentRepository.ts';

export const ProductComparisonSection: React.FC = () => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const activeCategory = SCIENTIFIC_PRODUCT_COMPARISONS[selectedIdx] ?? SCIENTIFIC_PRODUCT_COMPARISONS[0];

  return (
    <section
      data-testid="scientific-product-comparison-section"
      className="space-y-4 rounded-[18px] border border-[#E5E0D5] bg-white p-5 dark:border-[#264148] dark:bg-[#122226]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            <ArrowLeftRight className="h-5 w-5 text-[#0F5C58] dark:text-[#66DFD1]" />
            <span>مقایسه علمی محصولات سلامت کودک (بدون تبلیغ تجاری)</span>
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
            مقایسه بی‌طرفانه ابزارهای اندازه‌گیری، اشکال تب‌بر، محلول‌های آبرسانی و وسایل تنفسی بر پایه AAP، WHO و FDA.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C58] dark:text-[#66DFD1]">
          <Verified className="h-4 w-4" />
          <span>مستند بالینی</span>
        </span>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="دسته‌بندی مقایسه علمی">
        {SCIENTIFIC_PRODUCT_COMPARISONS.map((cat, idx) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={idx === selectedIdx}
            onClick={() => setSelectedIdx(idx)}
            className={`min-h-[40px] whitespace-nowrap rounded-xl border px-3.5 text-xs font-bold transition-colors ${
              idx === selectedIdx
                ? 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#192F34] dark:text-[#66DFD1]'
                : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] hover:text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
            }`}
          >
            {cat.chipLabelFa}
          </button>
        ))}
      </div>

      <div className="border-t border-[#E5E0D5] pt-3 dark:border-[#264148]">
        <h3 className="text-sm font-bold text-[#0F5C58] dark:text-[#66DFD1]">{activeCategory.titleFa}</h3>
        <p className="mt-1 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">{activeCategory.summaryFa}</p>
        <div className="mt-1.5 text-[11px] text-[#476260] dark:text-[#A4BEB9]">
          مرجع علمی: {activeCategory.sourceCitationFa} · {CLINICAL_REVIEWER_IDENTITY_FA}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {activeCategory.options.map((option, idx) => {
          const isDanger = option.prosFa.length === 0;
          const borderStyle = option.isGoldStandard
            ? 'border-[#C4E0C7] bg-[#F1F7F5] dark:border-[#2B5C41] dark:bg-[#173224]'
            : isDanger
              ? 'border-[#F2C9BE] bg-[#FCECE7] dark:border-[#6B3934] dark:bg-[#3A201E]'
              : 'border-[#EAD19E] bg-[#FBF1DC] dark:border-[#5C4624] dark:bg-[#332714]';

          return (
            <div key={idx} className={`rounded-2xl border p-4 space-y-2.5 ${borderStyle}`}>
              <div className="flex items-start gap-2">
                {option.isGoldStandard ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F5C58] dark:text-[#66DFD1]" />
                ) : isDanger ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B84231] dark:text-[#F49586]" />
                ) : (
                  <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#74450A] dark:text-[#F0C674]" />
                )}
                <div>
                  <h4 className="text-sm font-bold text-[#122B2A] dark:text-[#F6F4EE]">{option.nameFa}</h4>
                  <div className="mt-0.5 text-xs text-[#476260] dark:text-[#A4BEB9]">{option.technicalSpecFa}</div>
                  <div className="mt-1 text-xs font-bold text-[#0F5C58] dark:text-[#66DFD1]">
                    نتیجه علمی: {option.clinicalVerdictFa}
                  </div>
                </div>
              </div>

              {option.prosFa.length > 0 ? (
                <div>
                  <div className="text-xs font-bold text-[#0F5C58] dark:text-[#7ED4A3]">مزایای بالینی و ایمنی:</div>
                  <ul className="mt-1 space-y-1 text-xs leading-5 text-[#122B2A] dark:text-[#F6F4EE]">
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
                      isDanger ? 'text-[#B84231] dark:text-[#F49586]' : 'text-[#74450A] dark:text-[#F0C674]'
                    }`}
                  >
                    هشدارها و محدودیت‌های ایمنی:
                  </div>
                  <ul className="mt-1 space-y-1 text-xs leading-5 text-[#122B2A] dark:text-[#F6F4EE]">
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
