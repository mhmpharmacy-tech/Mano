import { VerifiedProductPhoto } from './VerifiedProductPhoto.tsx';
import React, { useState } from 'react';
import {
  ArrowLeftRight,
  FlaskConical,
  ShieldAlert,
  Verified,
} from 'lucide-react';
import {
  detectConcentrationMismatchFa,
  IRANIAN_COMPARE_CATEGORIES,
  type IranianPharmacyProductVariant,
} from '../data/iranianPediatricCatalog.ts';

interface IranianBrandComparatorProps {
  preferredCategoryId?: string | null;
  preferredLeftVariantId?: string | null;
  defaultHygiene?: boolean;
}

export const IranianBrandComparator: React.FC<IranianBrandComparatorProps> = ({
  preferredCategoryId = null,
  preferredLeftVariantId = null,
  defaultHygiene = false,
}) => {
  const preferredCategory = IRANIAN_COMPARE_CATEGORIES.find(
    (category) => category.id === preferredCategoryId && category.variants.length >= 2,
  );
  const preferredLeft = preferredCategory?.variants.find(
    (variant) => variant.id === preferredLeftVariantId,
  ) ?? preferredCategory?.variants[0];
  const preferredRight = preferredCategory?.variants.find(
    (variant) => variant.id !== preferredLeft?.id,
  );
  const preferenceKey = JSON.stringify([preferredCategoryId, preferredLeftVariantId]);
  const [previousPreferenceKey, setPreviousPreferenceKey] = useState(preferenceKey);
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    preferredCategory?.id ?? (defaultHygiene ? 'cmp_diaper' : 'cmp_iron'),
  );
  const [leftId, setLeftId] = useState<string>(preferredLeft?.id ?? '');
  const [rightId, setRightId] = useState<string>(preferredRight?.id ?? '');

  // Reconcile a changed external selection before rendering, not in an effect.
  // Unchanged or absent preferences must not override manual brand selections.
  if (preferenceKey !== previousPreferenceKey) {
    setPreviousPreferenceKey(preferenceKey);
    if (preferredCategory && preferredLeft && preferredRight) {
      setActiveCategoryId(preferredCategory.id);
      setLeftId(preferredLeft.id);
      setRightId(preferredRight.id);
    }
  }

  const activeCategory =
    IRANIAN_COMPARE_CATEGORIES.find((c) => c.id === activeCategoryId) ?? IRANIAN_COMPARE_CATEGORIES[0];

  const leftVariant: IranianPharmacyProductVariant =
    activeCategory.variants.find((v) => v.id === leftId) ?? activeCategory.variants[0];
  const rightVariant: IranianPharmacyProductVariant =
    activeCategory.variants.find((v) => v.id === rightId && v.id !== leftVariant.id) ??
    activeCategory.variants.find((v) => v.id !== leftVariant.id) ??
    leftVariant;
  const concentrationMismatchFa = detectConcentrationMismatchFa(leftVariant, rightVariant);

  const handleCategoryChange = (catId: string) => {
    setActiveCategoryId(catId);
    const nextCat = IRANIAN_COMPARE_CATEGORIES.find((c) => c.id === catId);
    if (nextCat && nextCat.variants.length >= 2) {
      setLeftId(nextCat.variants[0].id);
      setRightId(nextCat.variants[1].id);
    }
  };

  return (
    <section
      id="mano-iranian-brand-comparator"
      data-testid="iranian-brand-comparator"
      className="space-y-4 rounded-[22px] border border-[#E5E0D5] bg-white p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:bg-[#122226]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#E1F3F0] text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
            <ArrowLeftRight className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
              مقایسه برندهای ایرانی مکمل و محصولات بهداشتی
            </h2>
            <p className="mt-0.5 text-xs text-[#476260] dark:text-[#A4BEB9]">
              مقایسه ترکیبات بر اساس واحد درج‌شده، شرایط نگهداری و هشدارهای هم‌پوشانی
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F3E8] px-2.5 py-1 text-[11px] font-bold text-[#266B45] dark:bg-[#173224] dark:text-[#7ED4A3]">
          <Verified className="h-3.5 w-3.5" />
          <span>مقایسه علمی غیرتجاری</span>
        </span>
      </div>

      {/* Category Switcher */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="دسته‌بندی مقایسه برندهای ایرانی">
        {IRANIAN_COMPARE_CATEGORIES.map((cat) => {
          const selected = cat.id === activeCategory.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={selected}
              data-testid={`compare-cat-${cat.id}`}
              onClick={() => handleCategoryChange(cat.id)}
              className={`min-h-[44px] rounded-full border px-3 text-xs font-bold transition-colors ${
                selected
                  ? cat.isHygiene
                    ? 'border-[#266B45] bg-[#E7F3E8] text-[#266B45] dark:border-[#7ED4A3] dark:bg-[#173224] dark:text-[#7ED4A3]'
                    : 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#192F34] dark:text-[#66DFD1]'
                  : 'border-[#E5E0D5] bg-[#FBF9F4] text-[#476260] hover:text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
              }`}
            >
              {cat.labelFa}
            </button>
          );
        })}
      </div>

      {/* Brand Selectors */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1.5 rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] p-3 dark:border-[#264148] dark:bg-[#0F1D21]">
          <div className="text-[11px] font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
            انتخاب برند اول (ستون راست):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeCategory.variants.map((v) => {
              const selected = v.id === leftVariant.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  data-testid={`compare-left-${v.id}`}
                  aria-pressed={selected}
                  onClick={() => {
                    setLeftId(v.id);
                    if (rightVariant.id === v.id) {
                      const alt = activeCategory.variants.find((item) => item.id !== v.id);
                      if (alt) setRightId(alt.id);
                    }
                  }}
                  className={`min-h-[44px] rounded-full border px-2.5 text-xs font-bold transition-colors ${
                    selected
                      ? 'border-[#0F5C58] bg-[#0F5C58] text-white dark:border-[#66DFD1] dark:bg-[#66DFD1] dark:text-[#0B1618]'
                      : 'border-[#E5E0D5] bg-white text-[#122B2A] dark:border-[#264148] dark:bg-[#122226] dark:text-[#F6F4EE]'
                  }`}
                >
                  {v.nameFa.split(' (')[0]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] p-3 dark:border-[#264148] dark:bg-[#0F1D21]">
          <div className="text-[11px] font-extrabold text-[#165E7D] dark:text-[#75C9EE]">
            انتخاب برند دوم (ستون چپ):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeCategory.variants.map((v) => {
              const selected = v.id === rightVariant.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  data-testid={`compare-right-${v.id}`}
                  aria-pressed={selected}
                  onClick={() => {
                    setRightId(v.id);
                    if (leftVariant.id === v.id) {
                      const alt = activeCategory.variants.find((item) => item.id !== v.id);
                      if (alt) setLeftId(alt.id);
                    }
                  }}
                  className={`min-h-[44px] rounded-full border px-2.5 text-xs font-bold transition-colors ${
                    selected
                      ? 'border-[#165E7D] bg-[#165E7D] text-white dark:border-[#75C9EE] dark:bg-[#75C9EE] dark:text-[#0B1618]'
                      : 'border-[#E5E0D5] bg-white text-[#122B2A] dark:border-[#264148] dark:bg-[#122226] dark:text-[#F6F4EE]'
                  }`}
                >
                  {v.nameFa.split(' (')[0]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <p className="border-s-2 border-[#82B6AF] ps-3 text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]" data-testid="compare-serving-basis-note">
        مقادیر هر محصول بر اساس واحد درج‌شده در جدول همان محصول است. یک میلی‌لیتر، یک قطره یا یک پیمانه لزوماً معادل هم نیستند؛ از روی این جدول دوز را تبدیل یا جایگزین نکنید.
      </p>
      {concentrationMismatchFa ? (
        <div role="alert" data-testid="compare-concentration-mismatch" className="flex items-start gap-2 rounded-[10px] border border-[#EAD19E] bg-[#FBF1DC] px-3 py-2 text-xs font-bold leading-6 text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{concentrationMismatchFa}</span>
        </div>
      ) : null}
      {/* Side-by-Side Comparison Panels */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {[
          { variant: leftVariant, accentBorder: 'border-[#0F5C58]/35 dark:border-[#66DFD1]/35', label: 'برند اول' },
          { variant: rightVariant, accentBorder: 'border-[#165E7D]/35 dark:border-[#75C9EE]/35', label: 'برند دوم' },
        ].map(({ variant, accentBorder, label }) => (
          <div
            key={`${label}-${variant.id}`}
            className={`space-y-3 rounded-[16px] border ${accentBorder} bg-[#FBF9F4] p-4 dark:bg-[#0F1D21]`}
          >
            <div className="flex items-start gap-3">
              <VerifiedProductPhoto variant={variant} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11px] font-bold text-[#0F5C58] dark:text-[#66DFD1]">{variant.brandMakerFa}</div>
                <h3 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                  {variant.nameFa}
                </h3>
                <div className="text-[11px] font-semibold text-[#476260] dark:text-[#A4BEB9]">
                  {variant.dosageFormFa} · {variant.ageRangeFa}
                </div>
              </div>
            </div>

            {/* Per-Dose Ingredient Table */}
            <div className="overflow-hidden rounded-[12px] border border-[#E5E0D5] bg-white dark:border-[#264148] dark:bg-[#122226]">
              <div className="flex items-center gap-1.5 border-b border-[#E5E0D5] bg-[#E1F1F7]/80 px-3 py-1.5 text-[11px] font-extrabold text-[#124C66] dark:border-[#264148] dark:bg-[#142E3D] dark:text-[#75C9EE]">
                <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                <span>{variant.servingUnitFa}</span>
              </div>
              <div className="divide-y divide-[#E5E0D5]/70 dark:divide-[#264148]/70">
                {variant.ingredients.map((ing, idx) => (
                  <div key={idx} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2 text-xs">
                    <span className="font-semibold text-[#122B2A] dark:text-[#F6F4EE]">{ing.nameFa}</span>
                    <span className="max-w-full break-words font-extrabold tabular-nums text-[#0F5C58] dark:text-[#66DFD1]">
                      {ing.amountPerDoseFa}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Timing & Storage */}
            <div className="space-y-1.5 rounded-[12px] border border-[#E5E0D5] bg-white p-3 text-xs leading-5 dark:border-[#264148] dark:bg-[#122226]">
              <p className="text-[#122B2A] dark:text-[#F6F4EE]">
                <strong className="font-bold text-[#0F5C58] dark:text-[#66DFD1]">زمان مصرف: </strong>
                {variant.timingFa}
              </p>
              <p className="text-[#476260] dark:text-[#A4BEB9]">
                <strong className="font-bold text-[#122B2A] dark:text-[#F6F4EE]">نگهداری: </strong>
                {variant.storageOrSafetyNoteFa}
              </p>
            </div>

            {variant.overlapWarningFa ? (
              <div className="flex items-start gap-2 rounded-[10px] border border-[#F2C9BE] bg-[#FCECE7] p-2.5 text-[11px] font-bold leading-5 text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{variant.overlapWarningFa}</span>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <p className="text-[11px] leading-5 text-[#476260] dark:text-[#A4BEB9]">
        این مقایسه صرفاً جهت شناخت دقیق‌تر ترکیبات و جلوگیری از هم‌پوشانی دوز است؛ برچسب سری ساخت روی جعبه و نظر داروساز یا پزشک کودک ملاک نهایی مصرف است.
      </p>
    </section>
  );
};
