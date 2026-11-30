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
      className="space-y-4 rounded-[18px] border border-[#E3DFD3] bg-white p-5 dark:border-[#2A4244] dark:bg-[#172728]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
            <ArrowLeftRight className="h-5 w-5 text-[#426B59] dark:text-[#A7E1DF]" />
            <span>مقایسه علمی محصولات سلامت کودک (بدون تبلیغ تجاری)</span>
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">
            مقایسه بی‌طرفانه ابزارهای اندازه‌گیری، اشکال تب‌بر، محلول‌های آبرسانی و وسایل تنفسی بر پایه AAP، WHO و FDA.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#426B59] dark:text-[#A7E1DF]">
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
                ? 'border-[#426B59] bg-[#DCE8DF] text-[#426B59] dark:border-[#A7E1DF] dark:bg-[#1F3436] dark:text-[#A7E1DF]'
                : 'border-[#E3DFD3] bg-[#EDF4EF] text-[#52675D] hover:text-[#243D35] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#B2C2BC]'
            }`}
          >
            {cat.chipLabelFa}
          </button>
        ))}
      </div>

      <div className="border-t border-[#E3DFD3] pt-3 dark:border-[#2A4244]">
        <h3 className="text-sm font-bold text-[#426B59] dark:text-[#A7E1DF]">{activeCategory.titleFa}</h3>
        <p className="mt-1 text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">{activeCategory.summaryFa}</p>
        <div className="mt-1.5 text-[11px] text-[#52675D] dark:text-[#B2C2BC]">
          مرجع علمی: {activeCategory.sourceCitationFa} · {CLINICAL_REVIEWER_IDENTITY_FA}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {activeCategory.options.map((option, idx) => {
          const isDanger = option.prosFa.length === 0;
          const borderStyle = option.isGoldStandard
            ? 'border-[#BEDAC9] bg-[#EDF4EF] dark:border-[#366852] dark:bg-[#1C382B]'
            : isDanger
              ? 'border-[#EABAC0] bg-[#FDECEE] dark:border-[#72443B] dark:bg-[#4A1D22]'
              : 'border-[#EEDBBE] bg-[#FDF5E6] dark:border-[#5A4929] dark:bg-[#332917]';

          return (
            <div key={idx} className={`rounded-2xl border p-4 space-y-2.5 ${borderStyle}`}>
              <div className="flex items-start gap-2">
                {option.isGoldStandard ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#426B59] dark:text-[#A7E1DF]" />
                ) : isDanger ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B93838] dark:text-[#F28B95]" />
                ) : (
                  <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#8A530B] dark:text-[#E0C997]" />
                )}
                <div>
                  <h4 className="text-sm font-bold text-[#243D35] dark:text-[#F8F7F2]">{option.nameFa}</h4>
                  <div className="mt-0.5 text-xs text-[#52675D] dark:text-[#B2C2BC]">{option.technicalSpecFa}</div>
                  <div className="mt-1 text-xs font-bold text-[#426B59] dark:text-[#A7E1DF]">
                    نتیجه علمی: {option.clinicalVerdictFa}
                  </div>
                </div>
              </div>

              {option.prosFa.length > 0 ? (
                <div>
                  <div className="text-xs font-bold text-[#426B59] dark:text-[#84C4A8]">مزایای بالینی و ایمنی:</div>
                  <ul className="mt-1 space-y-1 text-xs leading-5 text-[#243D35] dark:text-[#F8F7F2]">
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
                      isDanger ? 'text-[#B93838] dark:text-[#F28B95]' : 'text-[#8A530B] dark:text-[#E0C997]'
                    }`}
                  >
                    هشدارها و محدودیت‌های ایمنی:
                  </div>
                  <ul className="mt-1 space-y-1 text-xs leading-5 text-[#243D35] dark:text-[#F8F7F2]">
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
