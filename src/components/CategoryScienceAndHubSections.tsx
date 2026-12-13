import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Clock,
  FlaskConical,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Verified,
  AlertTriangle,
} from 'lucide-react';
import {
  FOOD_SUPPLEMENTS_CATALOG,
  getCategoryScienceBanner,
  type CategoryAccentTone,
  type CategoryScienceBannerSpec,
} from '../data/categoryScienceAndFoodCatalog.ts';
import { getIranianCatalogForGuideId } from '../data/iranianPediatricCatalog.ts';
import type { SupplementOrHygieneGuide } from '../domain/models.ts';
import { IranianProductVariantsSection } from './IranianProductVariantsSection.tsx';
import { IranianBrandComparator } from './IranianBrandComparator.tsx';
import { VerifiedInfantFormulaGuideCard } from './VerifiedInfantFormulaGuideCard.tsx';
import { SeverityAlert } from './SeverityAlert.tsx';

function accentClasses(tone: CategoryAccentTone) {
  switch (tone) {
    case 'gold':
      return {
        border: 'border-[var(--mano-gold-border)]',
        soft: 'bg-[var(--mano-gold-soft)]',
        text: 'text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]',
        wash: 'from-[var(--mano-gold-soft)]/70 via-transparent to-transparent',
      };
    case 'coral':
      return {
        border: 'border-[var(--mano-danger-border)]',
        soft: 'bg-[var(--mano-danger-soft)]',
        text: 'text-[var(--mano-danger)]',
        wash: 'from-[var(--mano-danger-soft)]/65 via-transparent to-transparent',
      };
    case 'sage':
      return {
        border: 'border-[var(--mano-success-border)]',
        soft: 'bg-[var(--mano-success-soft)]',
        text: 'text-[var(--mano-success)]',
        wash: 'from-[var(--mano-success-soft)]/65 via-transparent to-transparent',
      };
    case 'plum':
      return {
        border: 'border-[var(--mano-plum-border)]',
        soft: 'bg-[var(--mano-plum-soft)]',
        text: 'text-[var(--mano-plum)]',
        wash: 'from-[var(--mano-plum-soft)]/65 via-transparent to-transparent',
      };
    case 'info':
    default:
      return {
        border: 'border-[var(--mano-info-border)]',
        soft: 'bg-[var(--mano-info-soft)]',
        text: 'text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]',
        wash: 'from-[var(--mano-info-soft)]/65 via-transparent to-transparent',
      };
  }
}

export const CategoryScienceBanner: React.FC<{
  spec: CategoryScienceBannerSpec;
}> = ({ spec }) => {
  const tone = accentClasses(spec.accentTone);
  return (
    <section
      data-testid={`category-science-banner-${spec.categoryId}`}
      className={`overflow-hidden rounded-[22px] border ${tone.border} bg-gradient-to-b ${tone.wash} bg-[var(--mano-surface)] p-4 sm:p-5 space-y-4`}
    >
      {/* Hero Character + Category Title */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div
          data-testid={`category-character-art-${spec.categoryId}`}
          className={`h-[88px] w-[88px] shrink-0 overflow-hidden rounded-[22px] border-2 ${tone.border} ${tone.soft} shadow-sm`}
        >
          <img
            src={spec.characterImagePath}
            alt={`${spec.characterNameFa} — ${spec.titleFa}`}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border ${tone.border} ${tone.soft} px-2.5 py-0.5 text-[11px] font-extrabold ${tone.text}`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>کاراکتر {spec.characterNameFa} · معرفی علمی پایه</span>
          </span>
          <h2 className="font-display-fa text-lg font-extrabold text-[var(--mano-ink)]">
            {spec.titleFa}
          </h2>
          <p className="text-xs font-medium text-[var(--mano-muted)]">
            {spec.characterTaglineFa}
          </p>
        </div>
      </div>

      {/* Main "What is it good for?" Science Box */}
      <div className={`rounded-[16px] border ${tone.border} bg-[var(--mano-surface)] p-3.5 space-y-1.5`}>
        <div className={`flex items-center gap-1.5 text-xs font-extrabold ${tone.text}`}>
          <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{spec.whatIsItGoodForTitleFa}</span>
        </div>
        <p className="text-xs leading-6 text-[var(--mano-ink)]">{spec.whatIsItGoodForFa}</p>
      </div>

      {/* 3 Scientific Pillar Tiles */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
        <div className="rounded-[14px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/50 p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
            <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>مکانیسم علمی اثر</span>
          </div>
          <p className="text-xs leading-6 text-[var(--mano-ink)]">{spec.mechanismFa}</p>
        </div>

        <div className="rounded-[14px] border border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/50 p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-success)]">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>بازه سنی و نیاز پایه</span>
          </div>
          <p className="text-xs leading-6 text-[var(--mano-ink)]">{spec.ageAndDailyNeedFa}</p>
        </div>

        <div className="rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/50 p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-danger)]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>سقف ایمنی و خط قرمزها</span>
          </div>
          <p className="text-xs leading-6 text-[var(--mano-ink)]">{spec.safetyCeilingFa}</p>
        </div>
      </div>

      {/* Interactions + Reference Footer */}
      <div className="flex items-start gap-2 rounded-[14px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/60 px-3 py-2.5 text-xs leading-6 text-[var(--mano-ink)]">
        <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]" aria-hidden="true" />
        <span>
          <strong className="font-extrabold">تداخل و نکته جذب:</strong> {spec.keyInteractionsFa}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--mano-muted)]">
        <Verified className="h-3.5 w-3.5 shrink-0 text-[var(--mano-success)]" aria-hidden="true" />
        <span>مرجع علمی: {spec.evidenceSourceFa} (آموزشی — جایگزین تجویز پزشک نیست)</span>
      </div>
    </section>
  );
};

export const DedicatedSupplementCategoryHub: React.FC<{
  guide: SupplementOrHygieneGuide;
  childAgeMonths: number | null;
  onBack: () => void;
  onAskPharmacist: (categoryId: string) => void;
}> = ({ guide, childAgeMonths, onBack, onAskPharmacist }) => {
  const banner = getCategoryScienceBanner(guide.id);
  const catalog = getIranianCatalogForGuideId(guide.id);
  const [compareLeftId, setCompareLeftId] = useState<string | null>(null);
  const comparatorRef = useRef<HTMLDivElement>(null);

  return (
    <div
      data-testid={`dedicated-category-hub-${guide.id}`}
      className="mano-sheet space-y-5"
    >
      {/* Top Back & Pharmacist Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--mano-hairline)] px-4 py-3 sm:px-6">
        <button
          type="button"
          data-testid="category-hub-back-btn"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3.5 text-xs font-extrabold text-[var(--mano-ink)] hover:bg-[var(--mano-surface-soft)]"
        >
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>بازگشت به دسته‌بندی‌ها</span>
        </button>

        <button
          type="button"
          data-testid="category-hub-ask-pharmacist-btn"
          onClick={() => onAskPharmacist('supplement')}
          className="mano-btn-primary inline-flex min-h-[44px] items-center gap-1.5 text-xs"
        >
          <Stethoscope className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>مشورت با داروساز</span>
        </button>
      </div>

      <div className="space-y-5 px-4 pb-6 sm:px-6">
        {/* 1. Top Scientific Banner with 3D Character Mascot */}
        {banner ? <CategoryScienceBanner spec={banner} /> : null}

        {/* 2. Pharmacy Brand Info Cards for this category */}
        {catalog ? (
          <IranianProductVariantsSection
            catalog={catalog}
            childAgeMonths={childAgeMonths}
            onCompareVariant={(variant) => {
              setCompareLeftId(variant.id);
              comparatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        ) : null}

        {/* 3. Built-In Scoped Brand Comparator */}
        {banner?.compareCategoryId ? (
          <div ref={comparatorRef} data-testid={`category-hub-comparator-${guide.id}`} className="space-y-2.5 pt-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--mano-ink)]">
              <ArrowLeftRight className="h-4 w-4 text-[var(--mano-primary)]" aria-hidden="true" />
              <span>مقایسه برندهای این دسته با هم</span>
            </div>
            <IranianBrandComparator
              preferredCategoryId={banner.compareCategoryId}
              preferredLeftVariantId={compareLeftId}
              lockedCategoryId={banner.compareCategoryId}
            />
          </div>
        ) : null}

        {/* 4. Practical Usage & Safety Notes */}
        <section className="rounded-[18px] border border-[var(--mano-border)] bg-[var(--mano-bg)] p-4 space-y-3 dark:bg-[var(--mano-surface-soft)]">
          <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
            {guide.howToUseTitleFa} ({guide.ageGroupFa})
          </h3>
          <ul className="space-y-1.5 text-xs leading-6 text-[var(--mano-ink)]">
            {guide.howToUseFa.map((pt, idx) => (
              <li key={idx}>• {pt}</li>
            ))}
          </ul>
          {guide.safetyChecksFa.length > 0 || guide.avoidOrCautionFa.length > 0 ? (
            <div className="rounded-[12px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/50 p-3 space-y-1">
              <div className="text-xs font-extrabold text-[var(--mano-danger)]">نکات احتیاطی کلیدی</div>
              {[...guide.safetyChecksFa, ...guide.avoidOrCautionFa].map((pt, idx) => (
                <p key={idx} className="text-xs leading-6 text-[var(--mano-ink)]">• {pt}</p>
              ))}
            </div>
          ) : null}
          {guide.pharmacistNoteFa ? (
            <p className="text-xs leading-6 text-[var(--mano-muted)]">
              <strong className="font-extrabold text-[var(--mano-ink)]">یادداشت آموزشی داروساز: </strong>
              {guide.pharmacistNoteFa}
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
};

export const FoodSupplementsHubSection: React.FC<{
  childAgeMonths: number | null;
  onAskPharmacist?: (categoryId: string) => void;
  embedded?: boolean;
}> = ({ childAgeMonths, onAskPharmacist, embedded = false }) => {
  const banner = getCategoryScienceBanner('supp_food_cereal')!;
  const [subFilter, setSubFilter] = useState<'all' | 'cereals' | 'growth'>('all');
  const [compareLeftId, setCompareLeftId] = useState<string | null>(null);
  const comparatorRef = useRef<HTMLDivElement>(null);

  const filteredCatalog = useMemo(() => {
    const variants =
      subFilter === 'cereals'
        ? FOOD_SUPPLEMENTS_CATALOG.variants.filter((v) => v.id.includes('cerelac') || v.id.includes('truevital'))
        : subFilter === 'growth'
          ? FOOD_SUPPLEMENTS_CATALOG.variants.filter((v) => v.id.includes('gainup') || v.id.includes('pediasure'))
          : FOOD_SUPPLEMENTS_CATALOG.variants;
    return { ...FOOD_SUPPLEMENTS_CATALOG, variants };
  }, [subFilter]);

  return (
    <section
      data-testid="food-supplements-hub-section"
      className={embedded ? 'space-y-4' : 'space-y-5'}
    >
      <CategoryScienceBanner spec={banner} />

      {childAgeMonths !== null && childAgeMonths < 6 ? (
        <SeverityAlert
          severity="danger"
          title="قفل ایمنی زیر ۶ ماه: سرلاک و پودر مکمل غذایی مجاز نیست"
          body="طبق دستورالعمل WHO و وزارت بهداشت، تا پایان ۶ ماهگی تغذیه صرفاً شیر مادر یا شیرخشک استاندارد است. اطلاعات زیر صرفاً آموزشی برای آشنایی پیش از ۶ ماهگی است."
          testId="food-supplements-under6m-alert"
        />
      ) : childAgeMonths !== null && childAgeMonths < 12 ? (
        <SeverityAlert
          severity="caution"
          title="نکته ایمنی ۶ تا ۱۲ ماه: منع عسل و پودرهای وزن‌گیری بالای ۱ سال"
          body="در این بازه فقط غلات کمکی ساده (مثل سرلاک برنج یا حریره بادام با پایش حساسیت) قابل بررسی است؛ سرلاک حاوی عسل و پودرهای گین‌آپ/پدیاشور برای زیر ۱۲ ماه مجاز نیستند."
          testId="food-supplements-under12m-alert"
        />
      ) : null}

      <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر دسته مکمل غذایی">
        {[
          { id: 'all' as const, label: 'همه مکمل‌های غذایی (۶)' },
          { id: 'cereals' as const, label: 'سرلاک و غلات کمکی (۶ ماه+)' },
          { id: 'growth' as const, label: 'گین‌آپ و پدیاشور (وزن‌گیری ۱–۲ سال+)' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            data-testid={`food-filter-${f.id}`}
            onClick={() => setSubFilter(f.id)}
            className={`min-h-[44px] rounded-full border px-3.5 text-xs font-extrabold transition-colors ${
              subFilter === f.id
                ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <IranianProductVariantsSection
        catalog={filteredCatalog}
        childAgeMonths={childAgeMonths}
        onCompareVariant={(variant) => {
          setCompareLeftId(variant.id);
          comparatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      <div ref={comparatorRef} data-testid="food-supplements-comparator-wrap">
        <IranianBrandComparator
          preferredCategoryId="cmp_food_cereal"
          preferredLeftVariantId={compareLeftId}
          lockedCategoryId="cmp_food_cereal"
        />
      </div>

      {onAskPharmacist ? (
        <button
          type="button"
          data-testid="food-supplements-ask-pharmacist-btn"
          onClick={() => onAskPharmacist('nutrition')}
          className="mano-btn-secondary w-full justify-center"
        >
          <Stethoscope className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>پرسش از داروساز درباره انتخاب سرلاک یا گین‌آپ</span>
        </button>
      ) : null}
    </section>
  );
};

export const InfantFormulaHubAndComparatorSection: React.FC<{
  childAgeMonths: number | null;
  childAliasFa?: string;
  onAskPharmacist?: (categoryId: string) => void;
  embedded?: boolean;
}> = ({ childAgeMonths, childAliasFa = '', onAskPharmacist, embedded = false }) => {
  const banner = getCategoryScienceBanner('supp_formula')!;

  return (
    <section
      data-testid="infant-formula-hub-section"
      className={embedded ? 'space-y-4' : 'space-y-5'}
    >
      <CategoryScienceBanner spec={banner} />

      <VerifiedInfantFormulaGuideCard
        childAgeMonths={childAgeMonths}
        childAliasFa={childAliasFa}
        embedded={embedded}
      />

      <div data-testid="infant-formula-comparator-wrap">
        <IranianBrandComparator
          preferredCategoryId="cmp_formula"
          lockedCategoryId="cmp_formula"
        />
      </div>

      {onAskPharmacist ? (
        <button
          type="button"
          data-testid="infant-formula-ask-pharmacist-btn"
          onClick={() => onAskPharmacist('formula')}
          className="mano-btn-secondary w-full justify-center"
        >
          <Stethoscope className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>مشورت با داروساز درباره تفاوت شیرخشک‌ها</span>
        </button>
      ) : null}
    </section>
  );
};
