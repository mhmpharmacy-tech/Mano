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
  lockedCategoryId?: string | null;
  embedded?: boolean;
}

export const IranianBrandComparator: React.FC<IranianBrandComparatorProps> = ({
  preferredCategoryId = null,
  preferredLeftVariantId = null,
  defaultHygiene = false,
  lockedCategoryId = null,
  embedded = false,
}) => {
  const effectivePreferredCategoryId = lockedCategoryId ?? preferredCategoryId;
  // The new interaction is limited to the dedicated iron hub.
  const explicitIronSelection = lockedCategoryId === 'cmp_iron';
  const [ironSearch, setIronSearch] = useState('');
  const [ironLeft, setIronLeft] = useState(preferredLeftVariantId ?? '');
  const [ironRight, setIronRight] = useState('');

  const preferredCategory = IRANIAN_COMPARE_CATEGORIES.find(
    (category) => category.id === effectivePreferredCategoryId && category.variants.length >= 2,
  );
  const preferredLeft = preferredCategory?.variants.find(
    (variant) => variant.id === preferredLeftVariantId,
  ) ?? preferredCategory?.variants[0];
  const preferredRight = preferredCategory?.variants.find(
    (variant) => variant.id !== preferredLeft?.id,
  );
  const preferenceKey = JSON.stringify([effectivePreferredCategoryId, preferredLeftVariantId]);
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
    if (explicitIronSelection) {
      setIronLeft(preferredLeftVariantId ?? '');
      setIronRight('');
      setIronSearch('');
    }
    if (preferredCategory && preferredLeft && preferredRight) {
      setActiveCategoryId(preferredCategory.id);
      setLeftId(preferredLeft.id);
      setRightId(preferredRight.id);
    }
  }

  const resolvedCategoryId = lockedCategoryId ?? activeCategoryId;
  const activeCategory =
    IRANIAN_COMPARE_CATEGORIES.find((c) => c.id === resolvedCategoryId) ?? IRANIAN_COMPARE_CATEGORIES[0];

  const leftVariant: IranianPharmacyProductVariant =
    activeCategory.variants.find((v) => v.id === (explicitIronSelection ? ironLeft : leftId)) ?? activeCategory.variants[0];
  const rightVariant: IranianPharmacyProductVariant =
    activeCategory.variants.find((v) => v.id === (explicitIronSelection ? ironRight : rightId) && v.id !== leftVariant.id) ??
    activeCategory.variants.find((v) => v.id !== leftVariant.id) ??
    leftVariant;
  const concentrationMismatchFa = detectConcentrationMismatchFa(leftVariant, rightVariant);
  const showResults = !explicitIronSelection ||
    Boolean(ironLeft && ironRight && ironLeft !== ironRight &&
      leftVariant.id === ironLeft && rightVariant.id === ironRight);
  const normalizeName = (value: string) => value.normalize('NFKC').toLowerCase()
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c-]+/g, '');
  const searchTerm = normalizeName(ironSearch);
  const ironOptions = explicitIronSelection
    ? activeCategory.variants.filter(variant =>
      normalizeName(`${variant.nameFa} ${variant.brandMakerFa} ${variant.dosageFormFa} ${variant.searchAliases}`).includes(searchTerm))
    : [];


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
      id={lockedCategoryId ? `mano-comparator-${lockedCategoryId}` : 'mano-iranian-brand-comparator'}
      data-testid={lockedCategoryId ? `iranian-brand-comparator-${lockedCategoryId}` : 'iranian-brand-comparator'}
      className={embedded ? 'space-y-4' : 'mano-card space-y-4 p-5'}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
            <ArrowLeftRight className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              {lockedCategoryId
                ? `مقایسه برندهای ${activeCategory.labelFa}`
                : 'مقایسه برندهای ایرانی مکمل، شیرخشک و محصولات بهداشتی'}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              مقایسه ترکیبات بر اساس واحد درج‌شده، شرایط نگهداری و هشدارهای هم‌پوشانی
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mano-success-soft)] px-2.5 py-1 text-xs font-bold text-[var(--mano-success)]">
          <Verified className="h-3.5 w-3.5" />
          <span>مقایسه علمی غیرتجاری</span>
        </span>
      </div>

      {/* Category Switcher (hidden when locked inside a dedicated category hub) */}
      {!lockedCategoryId ? (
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
                      ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                      : 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-muted)] hover:text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]'
                }`}
              >
                {cat.labelFa}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Brand Selectors */}
      {explicitIronSelection ? (
        <fieldset className="min-w-0 space-y-3 rounded-2xl border border-[var(--mano-border)] p-3" data-testid="iron-name-picker">
          <legend className="px-2 text-sm font-bold text-[var(--mano-ink)]">دو محصول را با نام انتخاب کنید</legend>
          <label className="block space-y-1">
            <span className="block text-xs font-bold">جست‌وجوی نام یا شکل محصول</span>
            <input type="search" value={ironSearch} onChange={event => setIronSearch(event.currentTarget.value)}
              data-testid="iron-compare-search" className="mano-input min-h-[44px] w-full min-w-0 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)]" />
          </label>
          {ironOptions.length === 0 ? <p role="status" className="text-sm">محصولی با این نام پیدا نشد.</p> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              { label: 'محصول اول', id: 'left', selected: ironLeft, other: ironRight, setSelected: setIronLeft },
              { label: 'محصول دوم', id: 'right', selected: ironRight, other: ironLeft, setSelected: setIronRight },
            ]).map(({ label, id, selected, other, setSelected }) => (
              <label key={id} className="block min-w-0 space-y-1">
                <span className="block text-xs font-bold">{label}</span>
                <select value={selected} onChange={event => setSelected(event.currentTarget.value)}
                  data-testid={`iron-compare-${id}`} className="mano-input block min-h-[44px] w-full min-w-0 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)]">
                  <option value="">انتخاب محصول</option>
                  {activeCategory.variants.filter(variant => variant.id === selected || ironOptions.includes(variant)).map(variant =>
                    <option key={variant.id} value={variant.id} disabled={variant.id === other}>{variant.nameFa}</option>)}
                </select>
              </label>
            ))}
          </div>
          {!showResults ? <p className="text-sm text-[var(--mano-muted)]">نتیجه پس از انتخاب دو محصول متفاوت نمایش داده می‌شود.</p> : null}
        </fieldset>
      ) : (
      <div className={embedded ? 'mano-split-grid border-y border-[var(--mano-hairline)]' : 'grid grid-cols-1 gap-3 md:grid-cols-2'}>
        <div className={embedded ? 'space-y-1.5 py-3 lg:pl-4' : 'space-y-1.5 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] p-3 dark:bg-[var(--mano-surface-soft)]'}>
          <div className="text-xs font-extrabold text-[var(--mano-primary)]">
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
                      ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                  }`}
                >
                  {v.nameFa.split(' (')[0]}
                </button>
              );
            })}
          </div>
        </div>

        <div className={embedded ? 'space-y-1.5 py-3 lg:pr-4' : 'space-y-1.5 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] p-3 dark:bg-[var(--mano-surface-soft)]'}>
          <div className="text-xs font-extrabold text-[var(--mano-info)]">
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
                      ? 'border-[var(--mano-info)] bg-[var(--mano-info)] text-[var(--mano-on-primary)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                  }`}
                >
                  {v.nameFa.split(' (')[0]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      )}

      {showResults ? <>
      <p className="border-s-2 border-[var(--mano-primary-border)] ps-3 text-xs leading-6 text-[var(--mano-muted)]" data-testid="compare-serving-basis-note">
        مقادیر هر محصول بر اساس واحد درج‌شده در جدول همان محصول است. یک میلی‌لیتر، یک قطره یا یک پیمانه لزوماً معادل هم نیستند؛ از روی این جدول دوز را تبدیل یا جایگزین نکنید.
      </p>
      {concentrationMismatchFa ? (
        <div role="alert" data-testid="compare-concentration-mismatch" className="flex items-start gap-2 rounded-[10px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-3 py-2 text-xs font-bold leading-6 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{concentrationMismatchFa}</span>
        </div>
      ) : null}
      {explicitIronSelection ? (
        <section data-testid="iron-comparison-results" className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3 text-sm leading-6">
          <h3 className="font-bold">تفاوت‌ها در یک نگاه</h3>
          <p>شکل فرآورده: <bdi>{leftVariant.dosageFormFa}</bdi> / <bdi>{rightVariant.dosageFormFa}</bdi></p>
          <p>واحد درج‌شده: <bdi>{leftVariant.servingUnitFa}</bdi> / <bdi>{rightVariant.servingUnitFa}</bdi></p>
          <p className="text-[var(--mano-muted)]">مقدار ترکیبات فقط در صفحهٔ خود محصول آمده است. از این مقایسه برای تبدیل مقدار مصرف یا جایگزینی استفاده نکنید.</p>
        </section>
      ) : null}
      {/* Side-by-Side Comparison Panels */}
      <div className={embedded ? 'mano-split-grid border-t border-[var(--mano-hairline)]' : 'grid grid-cols-1 gap-3 md:grid-cols-2'}>
        {[
          { variant: leftVariant, accentBorder: 'border-[var(--mano-primary)]/35', label: 'برند اول' },
          { variant: rightVariant, accentBorder: 'border-[var(--mano-info)]/35', label: 'برند دوم' },
        ].map(({ variant, accentBorder, label }, colIdx) => (
          <div
            key={`${label}-${variant.id}`}
            className={
              embedded
                ? `space-y-3 py-4 ${colIdx === 0 ? 'lg:pl-5' : 'lg:pr-5'}`
                : `space-y-3 rounded-[16px] border ${accentBorder} bg-[var(--mano-bg)] p-4 dark:bg-[var(--mano-surface-soft)]`
            }
          >
            <div className="flex items-start gap-3">
              <VerifiedProductPhoto variant={variant} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-xs font-bold text-[var(--mano-primary)]">{variant.brandMakerFa}</div>
                <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                  {variant.nameFa}
                </h3>
                <div className="text-xs font-semibold text-[var(--mano-muted)]">
                  {variant.dosageFormFa} · {variant.ageRangeFa}
                </div>
              </div>
            </div>

            {/* Keep unverified quantitative comparisons out of the iron pilot. */}
            {!explicitIronSelection ? <div className="overflow-hidden rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface)]">
              <div className="flex items-center gap-1.5 border-b border-[var(--mano-border)] bg-[var(--mano-info-soft)]/80 px-3 py-1.5 text-xs font-extrabold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
                <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                <span>{variant.servingUnitFa}</span>
              </div>
              <div className="divide-y divide-[var(--mano-border)]/70">
                {variant.ingredients.map((ing, idx) => (
                  <div key={idx} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2 text-xs">
                    <span className="font-semibold text-[var(--mano-ink)]">{ing.nameFa}</span>
                    <span className="max-w-full break-words font-extrabold tabular-nums text-[var(--mano-primary)]">
                      {ing.amountPerDoseFa}
                    </span>
                  </div>
                ))}
              </div>
            </div> : null}

            {/* Timing & Storage */}
            <div className="space-y-1.5 rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-xs leading-5">
              <p className="text-[var(--mano-ink)]">
                <strong className="font-bold text-[var(--mano-primary)]">زمان مصرف: </strong>
                {variant.timingFa}
              </p>
              <p className="text-[var(--mano-muted)]">
                <strong className="font-bold text-[var(--mano-ink)]">نگهداری: </strong>
                {variant.storageOrSafetyNoteFa}
              </p>
            </div>

            {variant.overlapWarningFa ? (
              <div className="flex items-start gap-2 rounded-[10px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-2.5 text-xs font-bold leading-5 text-[var(--mano-danger)]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{variant.overlapWarningFa}</span>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <p className="text-xs leading-5 text-[var(--mano-muted)]">
        این مقایسه صرفاً جهت شناخت دقیق‌تر ترکیبات و جلوگیری از هم‌پوشانی دوز است؛ برچسب سری ساخت روی جعبه و نظر داروساز یا پزشک کودک ملاک نهایی مصرف است.
      </p>
      </> : null}
    </section>
  );
};
