import React from 'react';
import { Baby, Info } from 'lucide-react';
import {
  FORMULA_UNIVERSAL_SAFETY_RULES_FA,
  VERIFIED_INFANT_FORMULA_MATRIX,
  recommendFormulaGroupByAgeMonths,
} from '../data/pediatricSuspensionsAndFormulas.ts';
import { formatChildAgeLabelFa } from '../domain/supplementAgeContext.ts';

interface VerifiedInfantFormulaGuideCardProps {
  childAgeMonths?: number | null;
  childAliasFa?: string;
}

export const VerifiedInfantFormulaGuideCard: React.FC<VerifiedInfantFormulaGuideCardProps> = ({
  childAgeMonths = null,
  childAliasFa = '',
}) => {
  const recommendedGroupId = recommendFormulaGroupByAgeMonths(childAgeMonths);

  return (
    <section
      data-testid="verified-infant-formula-guide-card"
      className="space-y-4 rounded-[22px] border border-[#E5E0D5] bg-white p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:bg-[#122226]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#C4E0C7] bg-[#E7F3E8] text-[#266B45] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#7ED4A3]">
            <Baby className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
              راهنمای رده‌های شیرخشک (نمونه‌ها نیازمند تطبیق برچسب ایران)
            </h2>
            <p className="mt-0.5 text-xs text-[#476260] dark:text-[#A4BEB9]">
              تفکیک بالینی پایه‌های ۱ تا ۳ و شیرخشک‌های تخصصی AR، کامفورت و ضدحساسیت با اصول آماده‌سازی ایمن
            </p>
          </div>
        </div>
      </div>

      {recommendedGroupId && childAgeMonths !== null ? (
        <div
          data-testid="formula-child-stage-highlight"
          className="flex items-center gap-2 rounded-[12px] border border-[#BCDCE9] bg-[#E1F1F7]/75 px-3.5 py-2 text-xs font-bold text-[#124C66] dark:border-[#28536B] dark:bg-[#142E3D] dark:text-[#75C9EE]"
        >
          <Info className="h-4 w-4 shrink-0" />
          <span>
            رده سنی فعال {childAliasFa?.trim() || 'کودک'} ({formatChildAgeLabelFa(childAgeMonths)}): رده سنی تجاری برجسته شده؛ این به معنی انتخاب مناسب یا نیاز به تغییر شیرخشک نیست.
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {VERIFIED_INFANT_FORMULA_MATRIX.map((group) => {
          const isMatch = group.id === recommendedGroupId;
          return (
            <article
              key={group.id}
              data-testid={`formula-group-${group.id}`}
              className={`space-y-2.5 rounded-[16px] border p-4 transition-colors ${
                isMatch
                  ? 'border-[#266B45] bg-[#E7F3E8]/55 dark:border-[#7ED4A3] dark:bg-[#173224]/55'
                  : 'border-[#E5E0D5] bg-[#FBF9F4]/65 dark:border-[#264148] dark:bg-[#192F34]/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3
                  className={`font-display-fa text-sm font-extrabold ${
                    isMatch ? 'text-[#266B45] dark:text-[#7ED4A3]' : 'text-[#122B2A] dark:text-[#F6F4EE]'
                  }`}
                >
                  {group.titleFa}
                </h3>
                <span
                  className={`shrink-0 rounded-[8px] px-2 py-0.5 text-[11px] font-bold ${
                    group.requiresClinicianOrder
                      ? 'bg-[#FBF1DC] text-[#74450A] dark:bg-[#332714] dark:text-[#F0C674]'
                      : 'bg-[#E7F3E8] text-[#266B45] dark:bg-[#173224] dark:text-[#7ED4A3]'
                  }`}
                >
                  {group.requiresClinicianOrder ? 'نیازمند نظر پزشک' : group.ageRangeFa}
                </span>
              </div>

              <p className="text-xs leading-5 text-[#122B2A] dark:text-[#F6F4EE]">{group.clinicalRoleFa}</p>

              <div className="flex flex-wrap gap-1.5">
                {group.exampleBrandsFa.map((brand, idx) => (
                  <span
                    key={idx}
                    className="rounded-[8px] border border-[#E5E0D5] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#122B2A] dark:border-[#264148] dark:bg-[#122226] dark:text-[#F6F4EE]"
                  >
                    {brand}
                  </span>
                ))}
              </div>

              <p className="text-[11px] font-semibold leading-5 text-[#124C66] dark:text-[#75C9EE]">
                دستور نیازمند تطبیق: {group.preparationRuleFa}
              </p>
              <p className="text-[11px] leading-5 text-[#476260] dark:text-[#A4BEB9]">{group.safetyNoteFa}</p>
            </article>
          );
        })}
      </div>

      <div className="space-y-1.5 rounded-[14px] border border-[#EAD19E] bg-[#FBF1DC]/70 p-3.5 text-xs leading-6 text-[#122B2A] dark:border-[#5C4624] dark:bg-[#332714]/70 dark:text-[#F6F4EE]">
        <div className="font-extrabold text-[#74450A] dark:text-[#F0C674]">اصول عمومی ایمنی آماده‌سازی و نگهداری پودر شیرخشک</div>
        <ul className="space-y-1 text-[11px]">
          {FORMULA_UNIVERSAL_SAFETY_RULES_FA.map((rule, idx) => (
            <li key={idx}>• {rule}</li>
          ))}
        </ul>
        <p className="text-xs leading-6">منابع عمومی، نه تأیید برچسب ایران: <a href="https://www.cdc.gov/infant-toddler-nutrition/formula-feeding/preparation-and-storage.html" target="_blank" rel="noopener noreferrer" className="underline">CDC</a> · <a href="https://www.who.int/publications/i/item/9789241595414" target="_blank" rel="noopener noreferrer" className="underline">WHO</a> · <a href="https://www.fda.gov/food/buy-store-serve-safe-food/handling-infant-formula-safely-what-you-need-know" target="_blank" rel="noopener noreferrer" className="underline">FDA</a></p>
      </div>
    </section>
  );
};
