import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  getCategoryScienceBanner,
  type CategoryAccentTone,
  type CategoryScienceBannerSpec,
} from '../data/categoryScienceAndFoodCatalog.ts';
import {
  getIranianCatalogForGuideId,
  type IranianGuideProductCatalog,
} from '../data/iranianPediatricCatalog.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { IranianBrandComparator } from './IranianBrandComparator.tsx';

const POPULAR_QUICK_CATEGORY_IDS = [
  'supp_vit_ad_d3',
  'supp_iron',
  'supp_probiotic',
  'supp_zinc_multi',
  'supp_omega3',
  'supp_food_cereal',
] as const;

function toneStyles(tone: CategoryAccentTone) {
  switch (tone) {
    case 'gold':
      return {
        border: 'border-[var(--mano-gold-border)]',
        soft: 'bg-[var(--mano-gold-soft)]',
        text: 'text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]',
        solid: 'bg-[var(--mano-gold)] text-[var(--mano-on-primary)]',
      };
    case 'coral':
      return {
        border: 'border-[var(--mano-danger-border)]',
        soft: 'bg-[var(--mano-danger-soft)]',
        text: 'text-[var(--mano-danger)]',
        solid: 'bg-[var(--mano-danger)] text-[var(--mano-on-primary)]',
      };
    case 'sage':
      return {
        border: 'border-[var(--mano-success-border)]',
        soft: 'bg-[var(--mano-success-soft)]',
        text: 'text-[var(--mano-success)]',
        solid: 'bg-[var(--mano-success)] text-[var(--mano-on-primary)]',
      };
    case 'plum':
      return {
        border: 'border-[var(--mano-plum-border)]',
        soft: 'bg-[var(--mano-plum-soft)]',
        text: 'text-[var(--mano-plum)]',
        solid: 'bg-[var(--mano-plum)] text-[var(--mano-on-primary)]',
      };
    case 'info':
    default:
      return {
        border: 'border-[var(--mano-info-border)]',
        soft: 'bg-[var(--mano-info-soft)]',
        text: 'text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]',
        solid: 'bg-[var(--mano-info)] text-[var(--mano-on-primary)]',
      };
  }
}

export const PopularSupplementsQuickShowcase: React.FC<{
  onOpenCategoryHub: (categoryId: string) => void;
}> = ({ onOpenCategoryHub }) => {
  const popularItems = useMemo(() => {
    const list: Array<{ banner: CategoryScienceBannerSpec; catalog: IranianGuideProductCatalog }> = [];
    for (const id of POPULAR_QUICK_CATEGORY_IDS) {
      const banner = getCategoryScienceBanner(id);
      const catalog = getIranianCatalogForGuideId(id);
      if (banner && catalog) {
        list.push({ banner, catalog });
      }
    }
    return list;
  }, []);

  const [activeCompareCategoryId, setActiveCompareCategoryId] = useState<string | null>(null);
  const [activeCompareLeftVariantId, setActiveCompareLeftVariantId] = useState<string | null>(null);

  if (popularItems.length === 0) return null;

  const activeItem = popularItems.find(
    (item) => item.banner.compareCategoryId === activeCompareCategoryId,
  ) ?? null;

  return (
    <section
      data-testid="popular-supplements-quick-showcase"
      aria-labelledby="popular-supplements-quick-heading"
      className="mano-sheet-section space-y-4 bg-gradient-to-b from-[var(--mano-gold-soft)]/50 via-[var(--mano-surface)] to-[var(--mano-surface)]"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
            <Star className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="popular-supplements-quick-heading"
              className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)] sm:text-base"
            >
              محبوب‌ترین مکمل‌های کودک (نمایش سریع و مقایسه برندها)
            </h2>
            <p className="text-xs text-[var(--mano-muted)]">
              روی هر برند یا دکمه «مقایسه برندها» بزنید تا ترکیبات دو برند کنارهم باز شود
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="quick-showcase-toggle-compare-btn"
          onClick={() => {
            if (activeCompareCategoryId) {
              setActiveCompareCategoryId(null);
              setActiveCompareLeftVariantId(null);
            } else {
              setActiveCompareCategoryId(popularItems[0].banner.compareCategoryId);
              setActiveCompareLeftVariantId(null);
            }
          }}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-extrabold transition-all duration-300 ease-[var(--mano-ease-spring)] active:scale-[0.97] ${
            activeCompareCategoryId
              ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
              : 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)] hover:bg-[var(--mano-success)] hover:text-[var(--mano-on-primary)]'
          }`}
        >
          {activeCompareCategoryId ? (
            <>
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>بستن مقایسه سریع</span>
            </>
          ) : (
            <>
              <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>مقایسه سریع برندها</span>
            </>
          )}
        </button>
      </div>

      {/* Responsive Quick Showcase Cards (horizontal snap on mobile, crisp 3-col grid on desktop) */}
      <div
        data-testid="popular-supplements-quick-carousel"
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 lg:grid lg:grid-cols-3 lg:overflow-visible"
      >
        {popularItems.map(({ banner, catalog }) => {
          const tone = toneStyles(banner.accentTone);
          const isComparingThis =
            activeCompareCategoryId !== null &&
            activeCompareCategoryId === banner.compareCategoryId;

          return (
            <article
              key={banner.categoryId}
              data-testid={`quick-popular-card-${banner.categoryId}`}
              className={`flex w-[276px] shrink-0 snap-start flex-col justify-between gap-3 rounded-[18px] border bg-[var(--mano-surface)] p-3.5 shadow-sm transition-all duration-300 ease-[var(--mano-ease-spring)] lg:w-auto ${
                isComparingThis
                  ? `-translate-y-0.5 ${tone.border} ring-2 ring-[var(--mano-primary)]/20`
                  : 'border-[var(--mano-border)] hover:border-[var(--mano-primary)]/40'
              }`}
            >
              <div className="space-y-3">
                {/* Character Mascot + Title */}
                <div className="flex items-center gap-3">
                  <div
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-[16px] border ${tone.border} ${tone.soft}`}
                  >
                    <img
                      src={banner.characterImagePath}
                      alt={`${banner.characterNameFa} — ${banner.titleFa}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${tone.soft} ${tone.text}`}
                      >
                        <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{banner.characterNameFa}</span>
                      </span>
                      <span className="text-[11px] font-bold text-[var(--mano-muted)]">
                        {toPersianDigits(catalog.variants.length)} برند
                      </span>
                    </div>
                    <h3 className="font-display-fa truncate text-sm font-extrabold text-[var(--mano-ink)]">
                      {banner.titleFa}
                    </h3>
                    <p className="truncate text-[11px] text-[var(--mano-muted)]">
                      {banner.characterTaglineFa}
                    </p>
                  </div>
                </div>

                {/* Clickable Top Iranian Pharmacy Brand Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {catalog.variants.slice(0, 3).map((variant) => {
                    const shortBrand = variant.nameFa.split('(')[0].trim();
                    const isChipSelected =
                      isComparingThis && activeCompareLeftVariantId === variant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        data-testid={`quick-brand-chip-${variant.id}`}
                        onClick={() => {
                          setActiveCompareCategoryId(banner.compareCategoryId);
                          setActiveCompareLeftVariantId(variant.id);
                        }}
                        className={`rounded-[9px] border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          isChipSelected
                            ? `${tone.border} ${tone.soft} ${tone.text}`
                            : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-ink)] hover:border-[var(--mano-primary)]/40'
                        }`}
                      >
                        {shortBrand}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  data-testid={`quick-compare-btn-${banner.categoryId}`}
                  onClick={() => {
                    if (isComparingThis && activeCompareLeftVariantId === null) {
                      setActiveCompareCategoryId(null);
                    } else {
                      setActiveCompareCategoryId(banner.compareCategoryId);
                      setActiveCompareLeftVariantId(null);
                    }
                  }}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-[12px] border px-2 text-xs font-extrabold transition-colors ${
                    isComparingThis
                      ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                      : `${tone.border} ${tone.soft} ${tone.text}`
                  }`}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{isComparingThis ? 'در حال مقایسه' : 'مقایسه برندها'}</span>
                </button>

                <button
                  type="button"
                  data-testid={`quick-hub-btn-${banner.categoryId}`}
                  onClick={() => onOpenCategoryHub(banner.categoryId)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-bg)] px-2 text-xs font-bold text-[var(--mano-ink)] hover:border-[var(--mano-primary)]/40 dark:bg-[var(--mano-surface-soft)]"
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--mano-muted)]" aria-hidden="true" />
                  <span>صفحه دسته</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Expandable Inline Quick Brand Comparator Panel */}
      {activeItem ? (
        <div
          key={activeItem.banner.categoryId}
          data-testid="quick-popular-comparator-panel"
          className="mano-drawer-panel-in space-y-3 rounded-[20px] border border-[var(--mano-gold-border)] bg-[var(--mano-surface)] p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--mano-hairline)] pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={activeItem.banner.characterImagePath}
                alt={activeItem.banner.characterNameFa}
                className="h-10 w-10 shrink-0 rounded-[12px] border border-[var(--mano-border)] object-cover"
              />
              <div className="min-w-0">
                <h3 className="font-display-fa truncate text-sm font-extrabold text-[var(--mano-ink)]">
                  مقایسه سریع برندهای {activeItem.banner.titleFa}
                </h3>
                <p className="text-xs text-[var(--mano-muted)]">
                  ترکیبات هر دوز، سن مجاز، شرایط نگهداری و تداخل دو برند کنارهم
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="quick-compare-close-btn"
              onClick={() => {
                setActiveCompareCategoryId(null);
                setActiveCompareLeftVariantId(null);
              }}
              aria-label="بستن پنل مقایسه سریع"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] hover:text-[var(--mano-ink)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Quick Category Switcher Pills */}
          <div className="flex flex-wrap gap-1.5">
            {popularItems.map(({ banner }) => {
              const selected = banner.compareCategoryId === activeCompareCategoryId;
              const tone = toneStyles(banner.accentTone);
              return (
                <button
                  key={banner.categoryId}
                  type="button"
                  data-testid={`quick-compare-cat-pill-${banner.categoryId}`}
                  onClick={() => {
                    setActiveCompareCategoryId(banner.compareCategoryId);
                    setActiveCompareLeftVariantId(null);
                  }}
                  className={`min-h-[40px] rounded-full border px-3 text-xs font-extrabold transition-colors ${
                    selected
                      ? `${tone.border} ${tone.soft} ${tone.text}`
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                  }`}
                >
                  {banner.characterNameFa}
                </button>
              );
            })}
          </div>

          <IranianBrandComparator
            embedded
            preferredCategoryId={activeItem.banner.compareCategoryId}
            preferredLeftVariantId={activeCompareLeftVariantId}
            lockedCategoryId={activeItem.banner.compareCategoryId}
          />

          <button
            type="button"
            data-testid="quick-compare-open-full-hub-btn"
            onClick={() => onOpenCategoryHub(activeItem.banner.categoryId)}
            className="mano-btn-secondary w-full justify-center text-xs"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>مشاهده بنر علمی و همه برندهای {activeItem.banner.titleFa}</span>
          </button>
        </div>
      ) : null}
    </section>
  );
};
