import React, { useState } from 'react';
import {
  Baby,
  Info,
  LayoutGrid,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import {
  FORMULA_CATEGORY_FILTERS,
  FORMULA_UNIVERSAL_SAFETY_RULES_FA,
  filterInfantFormulaGroups,
  recommendFormulaGroupByAgeMonths,
  type FormulaCategoryFilterId,
  type VerifiedInfantFormulaGroup,
} from '../data/pediatricSuspensionsAndFormulas.ts';
import { formatChildAgeLabelFa } from '../domain/supplementAgeContext.ts';

function FormulaFilterIcon({ id }: { id: FormulaCategoryFilterId }) {
  switch (id) {
    case 'all':
      return <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'base_1_3':
      return <Baby className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'specialty':
      return <Stethoscope className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

function FormulaGroupIcon({
  id,
  requiresClinicianOrder,
}: {
  id: VerifiedInfantFormulaGroup['id'];
  requiresClinicianOrder: boolean;
}) {
  const toneClass = requiresClinicianOrder
    ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
    : 'bg-[var(--mano-success-soft)] text-[var(--mano-success)]';
  let glyph: React.ReactNode;
  switch (id) {
    case 'stage_1_0_6m':
      glyph = <Baby className="h-4 w-4 shrink-0" aria-hidden="true" />;
      break;
    case 'stage_2_6_12m':
      glyph = <Utensils className="h-4 w-4 shrink-0" aria-hidden="true" />;
      break;
    case 'stage_3_12m_plus':
      glyph = <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />;
      break;
    case 'specialty_reflux_comfort':
      glyph = <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />;
      break;
    case 'specialty_allergy_lf_soy':
      glyph = <Stethoscope className="h-4 w-4 shrink-0" aria-hidden="true" />;
      break;
  }
  return (
    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${toneClass}`}>
      {glyph}
    </span>
  );
}

interface VerifiedInfantFormulaGuideCardProps {
  childAgeMonths?: number | null;
  childAliasFa?: string;
}

export const VerifiedInfantFormulaGuideCard: React.FC<VerifiedInfantFormulaGuideCardProps> = ({
  childAgeMonths = null,
  childAliasFa = '',
}) => {
  const [categoryFilter, setCategoryFilter] = useState<FormulaCategoryFilterId>('all');
  const recommendedGroupId = recommendFormulaGroupByAgeMonths(childAgeMonths);
  const visibleGroups = filterInfantFormulaGroups(categoryFilter);

  return (
    <section
      data-testid="verified-infant-formula-guide-card"
      className="mano-band-sage space-y-4 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--mano-surface)] text-[var(--mano-success)]">
            <Baby className="h-5 w-5 shrink-0" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              راهنمای رده‌های شیرخشک (نمونه‌ها نیازمند تطبیق برچسب ایران)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              تفکیک بالینی پایه‌های ۱ تا ۳ و شیرخشک‌های تخصصی AR، کامفورت و ضدحساسیت با اصول آماده‌سازی ایمن
            </p>
          </div>
        </div>
        <span
          data-testid="formula-pending-packshot-notice"
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mano-gold-soft)] px-3 py-1.5 text-xs font-bold text-[var(--mano-gold-ink)]"
        >
          <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>تصویر اختصاصی برخی شیرخشک‌ها (مانند ببلاک ۳ و سوپرامیل ۲) فعلاً نمایش داده نمی‌شود؛ همیشه نام و مرحله روی قوطی را بررسی کنید</span>
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5" data-testid="formula-category-filters">
        {FORMULA_CATEGORY_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            data-testid={`formula-filter-${f.id}`}
            onClick={() => setCategoryFilter(f.id)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors ${
              categoryFilter === f.id
                ? 'bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                : 'bg-[var(--mano-surface)] text-[var(--mano-muted)] hover:text-[var(--mano-ink)]'
            }`}
          >
            <FormulaFilterIcon id={f.id} />
            <span>{f.labelFa}</span>
          </button>
        ))}
      </div>

      {recommendedGroupId && childAgeMonths !== null ? (
        <div
          data-testid="formula-child-stage-highlight"
          className="flex items-center gap-2 rounded-[16px] bg-[var(--mano-info-soft)]/80 px-4 py-2.5 text-xs font-bold text-[var(--mano-info-ink)]"
        >
          <Info className="h-4 w-4 shrink-0" />
          <span>
            رده سنی فعال {childAliasFa?.trim() || 'کودک'} ({formatChildAgeLabelFa(childAgeMonths)}): رده سنی تجاری برجسته شده؛ این به معنی انتخاب مناسب یا نیاز به تغییر شیرخشک نیست.
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {visibleGroups.map((group) => {
          const isMatch = group.id === recommendedGroupId;
          return (
            <article
              key={group.id}
              data-testid={`formula-group-${group.id}`}
              className={`space-y-2.5 p-4 transition-colors ${
                isMatch
                  ? 'mano-focal-anchor'
                  : 'rounded-[20px] bg-[var(--mano-surface)]/85'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FormulaGroupIcon id={group.id} requiresClinicianOrder={group.requiresClinicianOrder} />
                  <h3
                    className={`font-display-fa text-sm font-extrabold ${
                      isMatch ? 'text-[var(--mano-success)]' : 'text-[var(--mano-ink)]'
                    }`}
                  >
                    {group.titleFa}
                  </h3>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                    group.requiresClinicianOrder
                      ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                      : 'bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                  }`}
                >
                  {group.requiresClinicianOrder ? 'نیازمند نظر پزشک' : group.ageRangeFa}
                </span>
              </div>

              <p className="text-xs leading-5 text-[var(--mano-ink)]">{group.clinicalRoleFa}</p>

              <div className="flex flex-wrap gap-1.5">
                {group.exampleBrandsFa.map((brand, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-[var(--mano-surface-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--mano-ink)]"
                  >
                    {brand}
                  </span>
                ))}
              </div>

              <p className="text-xs font-semibold leading-5 text-[var(--mano-info-ink)]">
                دستور نیازمند تطبیق: {group.preparationRuleFa}
              </p>
              <p className="text-xs leading-5 text-[var(--mano-muted)]">{group.safetyNoteFa}</p>
            </article>
          );
        })}
      </div>

      <div className="mano-band-warm space-y-1.5 p-4 text-xs leading-6 text-[var(--mano-ink)]">
        <div className="font-extrabold text-[var(--mano-gold-ink)]">اصول عمومی ایمنی آماده‌سازی و نگهداری پودر شیرخشک</div>
        <ul className="space-y-1 text-xs">
          {FORMULA_UNIVERSAL_SAFETY_RULES_FA.map((rule, idx) => (
            <li key={idx}>• {rule}</li>
          ))}
        </ul>
        <p className="text-xs leading-6">منابع عمومی، نه تأیید برچسب ایران: <a href="https://www.cdc.gov/infant-toddler-nutrition/formula-feeding/preparation-and-storage.html" target="_blank" rel="noopener noreferrer" className="underline">CDC</a> · <a href="https://www.who.int/publications/i/item/9789241595414" target="_blank" rel="noopener noreferrer" className="underline">WHO</a> · <a href="https://www.fda.gov/food/buy-store-serve-safe-food/handling-infant-formula-safely-what-you-need-know" target="_blank" rel="noopener noreferrer" className="underline">FDA</a></p>
      </div>
    </section>
  );
};
