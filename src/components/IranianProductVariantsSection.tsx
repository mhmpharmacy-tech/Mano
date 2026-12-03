import { VerifiedProductPhoto } from './VerifiedProductPhoto.tsx';
import React from 'react';
import {
  ArrowLeftRight,
  Clock,
  FlaskConical,
  Pill,
  ShieldAlert,
  Verified,
} from 'lucide-react';
import {
  findCompareCategoryByVariantId,
  type IranianGuideProductCatalog,
  type IranianPharmacyProductVariant,
} from '../data/iranianPediatricCatalog.ts';

import {
  evaluateVariantAgeSuitability,
} from '../domain/supplementAgeContext.ts';
import {
  extractVariantDifferentiators,
  resolveAssetProvenance,
} from '../domain/productDisambiguation.ts';

interface IranianProductVariantsSectionProps {
  catalog: IranianGuideProductCatalog;
  onCompareVariant?: (variant: IranianPharmacyProductVariant) => void;
  childAgeMonths?: number | null;
}

export const IranianProductVariantsSection: React.FC<IranianProductVariantsSectionProps> = ({
  catalog,
  onCompareVariant,
  childAgeMonths = null,
}) => {
  if (!catalog.variants.length) return null;

  return (
    <div className="space-y-3" data-testid="iranian-product-variants-section">
      {/* Optimal Timing Banner */}
      <div className="rounded-[14px] border border-[#BCDCE9] bg-[#E1F1F7]/80 p-3.5 dark:border-[#28536B] dark:bg-[#142E3D]">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#124C66] dark:text-[#75C9EE]">
          <Clock className="h-4 w-4 shrink-0" />
          <span>زمان و روتین بهینه مصرف</span>
        </div>
        <p className="mt-1 text-xs font-bold leading-5 text-[#122B2A] dark:text-[#F6F4EE]">
          {catalog.timingHeadlineFa}
        </p>
        <p className="mt-1 text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">
          {catalog.timingDetailsFa}
        </p>
      </div>

      {/* Product Cards with Studio 4:3 Photos & Per-Dose Ingredient Tables */}
      <div className="space-y-3 border-y border-[#D2E7E3] py-4 dark:border-[#264148]">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#E1F3F0] text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
            <Pill className="h-4 w-4" />
          </span>
          <div>
            <h4 className="font-display-fa text-xs font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
              محصولات داروخانه‌ای ایران ({catalog.formsBadgeFa})
            </h4>
            <p className="text-[11px] text-[#476260] dark:text-[#A4BEB9]">
              عکس بسته‌بندی تأییدشده در صورت وجود، ترکیبات بر اساس واحد درج‌شده و هشدارهای هم‌پوشانی
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {catalog.variants.map((variant) => {
            const canCompare =
              onCompareVariant != null &&
              (findCompareCategoryByVariantId(variant.id)?.variants.length ?? 0) >= 2;
            const ageSuitability = evaluateVariantAgeSuitability(variant.id, childAgeMonths);
            const provenance = resolveAssetProvenance(variant.id, variant.photoPath);
            const differentiators = extractVariantDifferentiators(
              `${variant.nameFa} ${variant.dosageFormFa} ${variant.elementalPerMlFa ?? ''}`,
            ).slice(0, 3);
            const provenanceClass =
              provenance.kind === 'VERIFIED_PACKAGING'
                ? 'border-[#C4E0C7] bg-[#E7F3E8] text-[#266B45] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#7ED4A3]'
                : provenance.kind === 'EDUCATIONAL_ILLUSTRATION'
                  ? 'border-[#BCDCE9] bg-[#E1F1F7] text-[#124C66] dark:border-[#28536B] dark:bg-[#142E3D] dark:text-[#75C9EE]'
                  : 'border-[#EAD19E] bg-[#FBF1DC] text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]';

            return (
              <article
                key={variant.id}
                data-testid={`iranian-variant-${variant.id}`}
                className="space-y-3 border-b border-[#D2E7E3] px-1 pb-5 pt-3 last:border-b-0 sm:px-3 dark:border-[#264148]"
              >
                <div className="flex items-start gap-3">
                  <VerifiedProductPhoto variant={variant} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <h5 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                      {variant.nameFa}
                    </h5>
                    <div className="text-[11px] font-medium text-[#476260] dark:text-[#A4BEB9]">
                      {variant.brandMakerFa} · <span className="font-bold text-[#0F5C58] dark:text-[#66DFD1]">{variant.dosageFormFa}</span> · {variant.ageRangeFa}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span
                        data-testid={`variant-provenance-${variant.id}`}
                        className={`rounded-lg border px-2 py-0.5 text-[10px] font-extrabold ${provenanceClass}`}
                      >
                        {provenance.labelFa}
                      </span>
                      {differentiators.map((diff) => (
                        <span
                          key={diff.code}
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                            diff.caution
                              ? 'bg-[#FBF1DC] text-[#74450A] dark:bg-[#332714] dark:text-[#F0C674]'
                              : 'bg-[#F1F7F5] text-[#476260] dark:bg-[#192F34] dark:text-[#A4BEB9]'
                          }`}
                        >
                          {diff.labelFa}
                        </span>
                      ))}
                      {variant.elementalPerMlFa ? (
                        <span className="rounded-lg bg-[#E1F1F7] px-2 py-0.5 text-[11px] font-extrabold text-[#124C66] dark:bg-[#142E3D] dark:text-[#75C9EE]">
                          مؤثره در واحد پایه: {variant.elementalPerMlFa}
                        </span>
                      ) : null}
                      {variant.openedShelfLifeFa ? (
                        <span
                          data-testid={`variant-shelf-life-${variant.id}`}
                          className="rounded-lg border border-[#EAD19E]/80 bg-[#FBF1DC] px-2 py-0.5 text-[11px] font-bold text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]"
                        >
                          {variant.openedShelfLifeFa}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {ageSuitability ? (
                  <div
                    data-testid={`variant-age-badge-${variant.id}`}
                    className={`flex items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 text-[11px] font-bold ${
                      ageSuitability.status === 'avoid_under_12m'
                        ? 'border-[#F2C9BE] bg-[#FCECE7] text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]'
                        : ageSuitability.status === 'caution'
                          ? 'border-[#EAD19E] bg-[#FBF1DC] text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]'
                          : 'border-[#C4E0C7] bg-[#E7F3E8] text-[#266B45] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#7ED4A3]'
                    }`}
                  >
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>{ageSuitability.badgeFa}</span>
                  </div>
                ) : null}

                {/* Safety & Feature Badges */}
                {variant.highlightsFa.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {variant.highlightsFa.map((tag, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg bg-[#F1F7F5] px-2 py-0.5 text-[11px] font-semibold text-[#266B45] dark:bg-[#173224]/75 dark:text-[#7ED4A3]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}

                {/* Per-Dose Supplement Facts / Hygiene Active Ingredients Table */}
                {variant.ingredients.length > 0 ? (
                  <div
                    data-testid={`variant-ingredients-table-${variant.id}`}
                    className="overflow-hidden rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F4] dark:border-[#264148] dark:bg-[#0F1D21]"
                  >
                    <div className="flex items-center gap-1.5 border-b border-[#E5E0D5] bg-[#F1F7F5] px-3 py-2 text-[11px] font-extrabold text-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#66DFD1]">
                      <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                      <span>جدول ترکیبات ({variant.servingUnitFa})</span>
                    </div>
                    <div className="divide-y divide-[#E5E0D5]/70 dark:divide-[#264148]/70">
                      {variant.ingredients.map((ing, ingIdx) => (
                        <div key={ingIdx} className="px-3 py-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <span className="text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                              {ing.nameFa}
                            </span>
                            <span className="max-w-full break-words rounded-md bg-[#E1F1F7] px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-[#124C66] dark:bg-[#142E3D] dark:text-[#75C9EE]">
                              {ing.amountPerDoseFa}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-5 text-[#476260] dark:text-[#A4BEB9]">
                            {ing.roleOrNoteFa}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="space-y-1.5 border-t border-[#E5E0D5]/80 pt-2 text-xs leading-6 dark:border-[#264148]/80">
                  <p className="text-[#122B2A] dark:text-[#F6F4EE]">
                    <strong className="font-bold">نحوه مصرف: </strong>
                    {variant.howToUseFa}
                  </p>
                  <p className="font-semibold text-[#124C66] dark:text-[#75C9EE]">
                    <strong className="font-extrabold">زمان مصرف: </strong>
                    {variant.timingFa}
                  </p>
                  <p className="text-[11px] text-[#476260] dark:text-[#A4BEB9]">
                    <strong className="font-bold">نگهداری و احتیاط: </strong>
                    {variant.storageOrSafetyNoteFa}
                  </p>
                </div>

                {variant.overlapWarningFa ? (
                  <div className="flex items-start gap-2 rounded-[10px] border border-[#F2C9BE] bg-[#FCECE7] p-2.5 text-[11px] font-bold leading-5 text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{variant.overlapWarningFa}</span>
                  </div>
                ) : null}

                {canCompare ? (
                  <button
                    type="button"
                    onClick={() => onCompareVariant?.(variant)}
                    data-testid={`compare-trigger-${variant.id}`}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[12px] border border-[#0F5C58]/30 bg-[#E1F3F0] px-3 text-xs font-extrabold text-[#0F5C58] transition-colors hover:bg-[#CBEAE5] dark:border-[#66DFD1]/30 dark:bg-[#192F34] dark:text-[#66DFD1] dark:hover:bg-[#223F45]"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>مقایسه با سایر برندهای ایرانی این دسته</span>
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>

        <div className="flex items-start gap-1.5 pt-1 text-[11px] leading-5 text-[#476260] dark:text-[#A4BEB9]">
          <Verified className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F5C58] dark:text-[#66DFD1]" />
          <span>
            نام و جدول ترکیبات صرفاً جهت آموزش و مقایسه علمی است؛ برچسب سری ساخت روی جعبه و نظر پزشک یا داروساز ملاک نهایی مصرف است.
          </span>
        </div>
      </div>
    </div>
  );
};
