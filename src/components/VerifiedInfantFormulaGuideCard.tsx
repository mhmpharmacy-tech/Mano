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
import { resolveStudioPackshotPath } from '../domain/studioPackshot.ts';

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

interface VerifiedFormulaPackshot {
  id: string;
  nameFa: string;
  stageTagFa: string;
  photoPath: string;
}

const STAGE_VERIFIED_PACKSHOTS: Partial<Record<VerifiedInfantFormulaGroup['id'], readonly VerifiedFormulaPackshot[]>> = {
  stage_1_0_6m: [
    {
      id: 'biomil-plus-1',
      nameFa: 'بیومیل پلاس ۱',
      stageTagFa: 'بدو تولد تا ۶ ماه',
      photoPath: '/assets/images/products/biomil-plus-1.webp',
    },
  ],
  stage_2_6_12m: [
    {
      id: 'aptamil-2',
      nameFa: 'آپتامیل ۲',
      stageTagFa: '۶ تا ۱۲ ماه',
      photoPath: '/assets/images/products/aptamil-2.webp',
    },
    {
      id: 'supramil-2',
      nameFa: 'سوپرامیل ۲',
      stageTagFa: '۶ تا ۱۲ ماه',
      photoPath: '/assets/images/products/supramil-2.webp',
    },
  ],
  stage_3_12m_plus: [
    {
      id: 'aptakid-3-plus',
      nameFa: 'آپتاکید ۳+',
      stageTagFa: 'بالای ۳ سال',
      photoPath: '/assets/images/products/aptakid-3-plus.webp',
    },
    {
      id: 'truevital-3',
      nameFa: 'تروویتال ۳',
      stageTagFa: '۱۲ ماه به بالا',
      photoPath: '/assets/images/products/truevital-3.webp',
    },
  ],
};

interface VerifiedBabyCerealItem {
  id: string;
  nameFa: string;
  ageBadgeFa: string;
  photoPath: string;
  cautionFa?: string;
}

const VERIFIED_BABY_CEREALS: readonly VerifiedBabyCerealItem[] = [
  {
    id: 'cerelac-rice',
    nameFa: 'سرلاک فرنی برنج نستله',
    ageBadgeFa: 'از پایان ۶ ماهگی',
    photoPath: '/assets/images/products/cerelac-rice.webp',
  },
  {
    id: 'cerelac-almond',
    nameFa: 'سرلاک حریره بادام نستله',
    ageBadgeFa: 'از پایان ۶ ماهگی',
    photoPath: '/assets/images/products/cerelac-almond.webp',
  },
  {
    id: 'truevital-cereal-rice-milk',
    nameFa: 'غذای کمکی برنج و شیر تروویتال',
    ageBadgeFa: 'از پایان ۶ ماهگی',
    photoPath: '/assets/images/products/truevital-cereal-rice-milk.webp',
  },
  {
    id: 'cerelac-wheat',
    nameFa: 'سرلاک گندم نستله',
    ageBadgeFa: 'از پایان ۷ ماهگی',
    photoPath: '/assets/images/products/cerelac-wheat.webp',
  },
  {
    id: 'cerelac-wheat-apple',
    nameFa: 'سرلاک گندم و سیب نستله',
    ageBadgeFa: 'از پایان ۷ ماهگی',
    photoPath: '/assets/images/products/cerelac-wheat-apple.webp',
  },
  {
    id: 'cerelac-wheat-honey',
    nameFa: 'سرلاک گندم و عسل نستله',
    ageBadgeFa: 'از پایان ۱۲ ماهگی',
    photoPath: '/assets/images/products/cerelac-wheat-honey.webp',
    cautionFa: 'حاوی عسل — برای شیرخوار زیر ۱۲ ماه ممنوع',
  },
  {
    id: 'cerelac-multigrain-fruits',
    nameFa: 'سرلاک چندغله و چندمیوه نستله',
    ageBadgeFa: 'از پایان ۱۲ ماهگی',
    photoPath: '/assets/images/products/cerelac-multigrain-fruits.webp',
  },
  {
    id: 'cerelac-nutribiscuit-wheat',
    nameFa: 'نوتری‌بیسکویت گندمی سرلاک',
    ageBadgeFa: 'از پایان ۱۲ ماهگی',
    photoPath: '/assets/images/products/cerelac-nutribiscuit-wheat.webp',
  },
];

interface VerifiedInfantFormulaGuideCardProps {
  childAgeMonths?: number | null;
  childAliasFa?: string;
  embedded?: boolean;
}

export const VerifiedInfantFormulaGuideCard: React.FC<VerifiedInfantFormulaGuideCardProps> = ({
  childAgeMonths = null,
  childAliasFa = '',
  embedded = false,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<FormulaCategoryFilterId>('all');
  const recommendedGroupId = recommendFormulaGroupByAgeMonths(childAgeMonths);
  const visibleGroups = filterInfantFormulaGroups(categoryFilter);

  return (
    <section
      data-testid="verified-infant-formula-guide-card"
      className={embedded ? 'space-y-4' : 'mano-band-sage space-y-4 p-5 sm:p-6'}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--mano-surface)] text-[var(--mano-success)]">
            <Baby className="h-5 w-5 shrink-0" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              راهنمای رده‌های شیرخشک و غلات کمکی (با تصاویر تأییدشده بسته‌بندی)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              تفکیک بالینی پایه‌های ۱ تا ۳، شیرخشک‌های تخصصی AR/حساسیت و غلات کمکی با اصول آماده‌سازی ایمن
            </p>
          </div>
        </div>
        <span
          data-testid="formula-pending-packshot-notice"
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mano-gold-soft)] px-3 py-1.5 text-xs font-bold text-[var(--mano-gold-ink)]"
        >
          <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>تصاویر تأییدشده تنها برای تطبیق ظاهری است؛ قوطی‌های فاقد تصویر تأییدشده (مانند ببلاک ۳) نمایش داده نمی‌شوند — همیشه مرحله روی قوطی را بررسی کنید</span>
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

      <div className={embedded ? 'mano-list-divided border-t border-[var(--mano-hairline)]' : 'grid grid-cols-1 gap-3 lg:grid-cols-2'}>
        {visibleGroups.map((group) => {
          const isMatch = group.id === recommendedGroupId;
          const packshots = STAGE_VERIFIED_PACKSHOTS[group.id] ?? [];
          return (
            <article
              key={group.id}
              data-testid={`formula-group-${group.id}`}
              className={
                embedded
                  ? `space-y-2.5 py-4 ${isMatch ? 'border-r-[3px] border-r-[var(--mano-success)] pr-3' : ''}`
                  : `space-y-2.5 p-4 transition-colors ${
                      isMatch
                        ? 'mano-focal-anchor'
                        : 'rounded-[20px] bg-[var(--mano-surface)]/85'
                    }`
              }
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

              {packshots.length > 0 ? (
                <div
                  data-testid={`formula-stage-packshots-${group.id}`}
                  className="grid grid-cols-2 gap-2 pt-1"
                >
                  {packshots.map((pack) => {
                    const displayPath = resolveStudioPackshotPath(pack.photoPath) ?? pack.photoPath;
                    return (
                    <a
                      key={pack.id}
                      href={displayPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`formula-packshot-${pack.id}`}
                      className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2.5 text-center transition-colors hover:border-[var(--mano-primary)]"
                    >
                      <div className="mano-packshot-stage w-full max-w-[132px] p-2">
                        <img
                          src={displayPath}
                          alt={pack.nameFa}
                          loading="lazy"
                          decoding="async"
                          width={320}
                          height={320}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <span className="text-xs font-extrabold text-[var(--mano-ink)]">{pack.nameFa}</span>
                      <span className="rounded-full bg-[var(--mano-success-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--mano-success)]">
                        {pack.stageTagFa}
                      </span>
                    </a>
                    );
                  })}
                </div>
              ) : null}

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

      <div className={embedded ? 'border-t border-[var(--mano-hairline)] pt-4 space-y-1.5 text-xs leading-6 text-[var(--mano-ink)]' : 'mano-band-warm space-y-1.5 p-4 text-xs leading-6 text-[var(--mano-ink)]'}>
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

export function VerifiedBabyCerealsGallery({ embedded = false }: { embedded?: boolean }) {
  return (
      <div
        data-testid="verified-baby-cereals-gallery"
        className={embedded ? 'space-y-3 border-t border-[var(--mano-hairline)] pt-4' : 'space-y-3 rounded-[20px] bg-[var(--mano-surface)]/90 p-4'}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
              غذای کمکی و سرلاک‌های تأییدشده (تفکیک بر اساس سن شروع)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              شروع غذای کمکی از پایان ۶ ماهگی با هماهنگی پزشک؛ فرآورده‌های حاوی عسل تا پایان ۱۲ ماهگی کاملاً ممنوع هستند.
            </p>
          </div>
          <span className="rounded-full bg-[var(--mano-success-soft)] px-2.5 py-1 text-xs font-bold text-[var(--mano-success)]">
            ۸ بسته‌بندی تأییدشده
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {VERIFIED_BABY_CEREALS.map((cereal) => {
            const displayPath = resolveStudioPackshotPath(cereal.photoPath) ?? cereal.photoPath;
            return (
            <a
              key={cereal.id}
              href={displayPath}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={`cereal-packshot-${cereal.id}`}
              className="flex flex-col items-center justify-between gap-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2.5 text-center transition-colors hover:border-[var(--mano-primary)]"
            >
              <div className="mano-packshot-stage w-full max-w-[132px] p-2">
                <img
                  src={displayPath}
                  alt={cereal.nameFa}
                  loading="lazy"
                  decoding="async"
                  width={320}
                  height={320}
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="text-xs font-extrabold leading-4 text-[var(--mano-ink)]">{cereal.nameFa}</span>
              <span className="rounded-full bg-[var(--mano-info-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--mano-info-ink)]">
                {cereal.ageBadgeFa}
              </span>
              {cereal.cautionFa ? (
                <span className="rounded-md bg-[var(--mano-danger-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--mano-danger-ink)]">
                  {cereal.cautionFa}
                </span>
              ) : null}
            </a>
            );
          })}
        </div>
      </div>
  );
}
