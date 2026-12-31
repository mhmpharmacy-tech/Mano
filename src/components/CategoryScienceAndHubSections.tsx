import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { VerifiedBabyCerealsGallery, VerifiedInfantFormulaGuideCard } from './VerifiedInfantFormulaGuideCard.tsx';
import { SeverityAlert } from './SeverityAlert.tsx';
import { DisclosureSection } from './DisclosureSection.tsx';
import { buildSupplementProductCounseling } from '../domain/supplementProductCounseling.ts';

function CatalogSectionHero({
  kind, context, title, backRef, backLabel, backTestId, onBack, children,
}: {
  kind: 'product' | 'category';
  context: string;
  title: string;
  backRef: React.Ref<HTMLButtonElement>;
  backLabel: string;
  backTestId: string;
  onBack: () => void;
  children?: React.ReactNode;
}) {
  return (
    <header
      data-testid={`catalog-${kind}-hero`}
      dir="rtl"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-2xl border border-[var(--mano-primary-border)] bg-gradient-to-l from-[var(--mano-primary-soft)] to-[var(--mano-surface)] px-3 py-2.5 sm:items-center sm:px-5 sm:py-3"
    >
      <div className="min-w-0 border-s-2 border-[var(--mano-primary)] ps-2.5">
        <p className="break-words text-xs font-semibold leading-5 text-[var(--mano-primary)]">مانو کید <span aria-hidden="true">/</span> {context}</p>
        <h1 dir="auto" className="break-words font-display-fa text-lg font-extrabold leading-8 text-[var(--mano-ink)] sm:text-xl">{title}</h1>
      </div>
      <button type="button" ref={backRef} data-testid={backTestId} aria-label={backLabel} onClick={onBack} className="mano-btn-outline inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2">
        <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
        <span>بازگشت</span>
      </button>
      {children && <div className="col-span-full">{children}</div>}
    </header>
  );
}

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
  unifiedGuide?: SupplementOrHygieneGuide;
}> = ({ spec, unifiedGuide }) => {
  const tone = accentClasses(spec.accentTone);
  const maxDoseTitle = unifiedGuide?.maxDoseTitleFa ?? 'سقف ایمنی و خط قرمزها';
  const maxDoseBody = unifiedGuide?.maxDoseFa ?? spec.safetyCeilingFa;
  const interactionsTitle = unifiedGuide?.commonInteractionsTitleFa ?? 'تداخل‌های رایج و نکات جذب';
  const interactionsBody = unifiedGuide?.commonInteractionsFa ?? spec.keyInteractionsFa;

  return (
    <section
      data-testid={`category-science-banner-${spec.categoryId}`}
      className={`relative overflow-hidden rounded-[28px] border border-white/70 dark:border-white/15 bg-gradient-to-br ${tone.wash} bg-[var(--mano-surface)]/80 p-4 shadow-[0_14px_38px_-18px_rgba(15,23,42,0.18)] backdrop-blur-xl sm:p-6`}
    >
      {/* Ambient Soft-Glass Aura Orbs */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full blur-3xl opacity-55 ${tone.soft}`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-[var(--mano-info-soft)] blur-3xl opacity-45"
      />

      <div className="relative space-y-4">
        {/* 1. Luminous Hero Character + Unified Identity */}
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
          <div
            data-testid={`category-character-art-${spec.categoryId}`}
            className={`h-[92px] w-[92px] shrink-0 overflow-hidden rounded-[24px] border-2 border-white/80 dark:border-white/20 ${tone.soft} p-1 shadow-[0_10px_24px_-10px_rgba(15,23,42,0.25)] backdrop-blur-md`}
          >
            <img
              src={spec.characterImagePath}
              alt={`${spec.characterNameFa} — ${spec.titleFa}`}
              className="h-full w-full rounded-[20px] object-cover"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full border ${tone.border} bg-[var(--mano-surface)]/75 px-2.5 py-0.5 text-[11px] font-extrabold backdrop-blur-md ${tone.text}`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>کاراکتر {spec.characterNameFa} · بنر علمی یکپارچه</span>
              </span>
              {unifiedGuide?.ageGroupFa ? (
                <span className="inline-flex items-center rounded-full border border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/75 px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-success)] backdrop-blur-md">
                  {unifiedGuide.ageGroupFa}
                </span>
              ) : null}
            </div>
            <h2 className="font-display-fa text-lg font-extrabold text-[var(--mano-ink)] sm:text-xl">
              {spec.titleFa}
            </h2>
            <p className="text-xs font-medium text-[var(--mano-muted)]">
              {spec.characterTaglineFa}
            </p>
          </div>
        </div>

        {/* 2. Unified Frosted Lead Glass Panel: Purpose + Educational Baseline Dosage */}
        <div className="rounded-[20px] border border-white/75 dark:border-white/15 bg-[var(--mano-surface)]/80 p-4 shadow-sm backdrop-blur-md space-y-2.5">
          <div className={`flex items-center gap-2 text-xs font-extrabold ${tone.text}`}>
            <span className={`flex h-7 w-7 items-center justify-center rounded-[10px] ${tone.soft}`}>
              <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
            </span>
            <span>{spec.whatIsItGoodForTitleFa}</span>
          </div>
          <p className="text-xs leading-6 text-[var(--mano-ink)]">{spec.whatIsItGoodForFa}</p>

          {unifiedGuide?.recommendedDosageFa ? (
            <div className="border-t border-[var(--mano-hairline)] pt-2.5 space-y-1">
              <div className="text-xs font-extrabold text-[var(--mano-ink)]">مقدار مصرف آموزشی پایه</div>
              <p className="text-xs leading-6 text-[var(--mano-muted)]">
                {unifiedGuide.recommendedDosageFa}
              </p>
            </div>
          ) : null}
        </div>

        {/* 3. Unified 2×2 Frosted-Glass Scientific Pillar Grid */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div className="rounded-[18px] border border-[var(--mano-info-border)]/75 bg-[var(--mano-surface)]/70 p-3.5 backdrop-blur-md space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-[9px] bg-[var(--mano-info-soft)]">
                <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </span>
              <span>مکانیسم علمی اثر در بدن کودک</span>
            </div>
            <p className="text-xs leading-6 text-[var(--mano-ink)]">{spec.mechanismFa}</p>
          </div>

          <details className="rounded-[18px] border border-[var(--mano-success-border)]/75 bg-[var(--mano-surface)]/70 p-3.5 backdrop-blur-md space-y-1.5">
            <summary className="min-h-11 cursor-pointer flex items-center gap-2 text-xs font-extrabold text-[var(--mano-success)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-[9px] bg-[var(--mano-success-soft)]">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </span>
              <span>بازه سنی و نیاز علمی پایه</span>
             ▾</summary>
            <p className="text-xs leading-6 text-[var(--mano-ink)]">{spec.ageAndDailyNeedFa}</p>
          </details>

          <div className="rounded-[18px] border border-[var(--mano-danger-border)]/80 bg-[var(--mano-surface)]/70 p-3.5 backdrop-blur-md space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--mano-danger)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-[9px] bg-[var(--mano-danger-soft)]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </span>
              <span>{maxDoseTitle}</span>
            </div>
            <p className="text-xs leading-6 text-[var(--mano-ink)]">{maxDoseBody}</p>
          </div>

          <div className="rounded-[18px] border border-[var(--mano-gold-border)]/80 bg-[var(--mano-surface)]/70 p-3.5 backdrop-blur-md space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-[9px] bg-[var(--mano-gold-soft)]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </span>
              <span>{interactionsTitle}</span>
            </div>
            <p className="text-xs leading-6 text-[var(--mano-ink)]">{interactionsBody}</p>
          </div>
        </div>

        {/* 4. Frosted Scientific Evidence Strip */}
        <div className="flex items-center gap-2 rounded-[14px] border border-white/65 dark:border-white/15 bg-[var(--mano-surface)]/65 px-3 py-2 text-[11px] font-semibold text-[var(--mano-muted)] backdrop-blur-md">
          <Verified className="h-3.5 w-3.5 shrink-0 text-[var(--mano-success)]" aria-hidden="true" />
          <span>مرجع علمی: {spec.evidenceSourceFa} (آموزشی — جایگزین تجویز پزشک نیست)</span>
        </div>
      </div>
    </section>
  );
};

export const DedicatedSupplementCategoryHub: React.FC<{
  guide: SupplementOrHygieneGuide;
  childAgeMonths: number | null;
  onBack: () => void;
  onAskPharmacist: (categoryId: string) => void;
  initialVariantId?: string;
  onOpenVariant?: (id: string) => void;
  onBackToProducts?: () => void;
}> = ({ guide, childAgeMonths, onBack, onAskPharmacist, initialVariantId, onOpenVariant, onBackToProducts }) => {
  const banner = getCategoryScienceBanner(guide.id);
  const catalog = getIranianCatalogForGuideId(guide.id);
  const [compareLeftId, setCompareLeftId] = useState<string | null>(null);
  const comparatorRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const selectedVariant = catalog?.variants.find(variant => variant.id === initialVariantId);
  const lastVariantRef = useRef<string | null>(null);
  useEffect(() => {
    if (initialVariantId && selectedVariant) {
      lastVariantRef.current = selectedVariant.id;
      backRef.current?.focus();
    } else if (lastVariantRef.current) {
      const target = document.querySelector<HTMLElement>(`[data-testid="open-supplement-variant-${CSS.escape(lastVariantRef.current)}"]`);
      (target ?? backRef.current)?.focus();
      lastVariantRef.current = null;
    } else {
      backRef.current?.focus();
    }
  }, [guide.id, initialVariantId, selectedVariant]);

  const counseling = selectedVariant ? buildSupplementProductCounseling(selectedVariant) : null;
  const ironDetail = banner?.compareCategoryId === 'cmp_iron';
  const formulaDetail = guide.id === 'supp_formula';
  const foodDetail = guide.id === 'supp_food_cereal';
  const compactDetailKind = formulaDetail ? 'formula' : foodDetail ? 'food' : ironDetail ? 'iron' : undefined;

  if (initialVariantId && !selectedVariant) return <section role="status" className="mano-sheet space-y-3 p-4"><h1 className="font-display-fa font-extrabold">محصول پیدا نشد</h1><p className="text-sm">شناسه محصول با این دسته تطابق ندارد.</p><button type="button" className="mano-btn-secondary min-h-[44px]" onClick={onBackToProducts ?? onBack}>بازگشت به محصولات</button></section>;

  const productFaq = counseling ? <section data-testid="supplement-product-faq" className="space-y-2">
        <h2 className="text-base font-extrabold text-[var(--mano-ink)]">پرسش‌های متداول همین محصول</h2>
        {counseling.faqs.map(item => foodDetail ? (
          <article key={item.questionFa} className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 py-2">
            <h3 className="break-words text-sm font-bold text-[var(--mano-ink)]">{item.questionFa}</h3>
            <p className="break-words text-sm leading-7 text-[var(--mano-muted)]">{item.answerFa}</p>
          </article>
        ) : <details key={item.questionFa} className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)]">
          <summary className="min-h-[44px] cursor-pointer break-words px-3 py-3 text-sm font-bold text-[var(--mano-ink)]">{item.questionFa}</summary>
          <p className="break-words border-t border-[var(--mano-hairline)] px-3 py-3 text-sm leading-7 text-[var(--mano-muted)]">{item.answerFa}</p>
        </details>)}
        <DisclosureSection tone="info" titleFa="منابع آموزشی و محدودیت‌ها">
          <p className="text-xs leading-6 text-[var(--mano-muted)]">منابع درباره مواد مؤثره و گروه درمانی هستند؛ صحت مشخصات برند ایرانی و برچسب سری ساخت نیازمند تأیید جداگانه است.</p>
          {counseling.sources.map(s => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="block min-h-[44px] break-words py-2 text-sm text-[var(--mano-primary)] underline">{s.label}</a>)}
        </DisclosureSection>
      </section> : null;

  const productAudience = selectedVariant ? (
    <section data-testid="supplement-audience" className="space-y-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3">
        <h2 className="text-sm font-extrabold text-[var(--mano-ink)]">بیشتر برای چه کودکانی کاربرد دارد؟</h2>
        <p className="text-sm leading-7 text-[var(--mano-ink)]">{counseling?.audienceFa ?? 'کاربرد اختصاصی این فرآورده هنوز نیاز به بررسی دارد.'}</p>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">بازه سنی ثبت‌شده: {selectedVariant.ageRangeFa} — تأیید برچسب واقعی و نظر داروساز لازم است.</p>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">راهنمای آموزشی در انتظار بازبینی بالینی؛ نه تجویز یا تأیید اختصاصی برند.</p>
      </section>
  ) : null;

  const groupSafety = (
      <section className="rounded-xl border border-[var(--mano-danger-border)] p-3 text-xs leading-6 text-[var(--mano-ink)]">
        <h2 className="font-extrabold text-[var(--mano-danger)]">نکات ایمنی این گروه</h2>
        {guide.maxDoseFa ? <p>{guide.maxDoseFa}</p> : null}
        {guide.commonInteractionsFa ? <p>{guide.commonInteractionsFa}</p> : null}
        {[...guide.safetyChecksFa, ...guide.avoidOrCautionFa].map((note, i) => <p key={i}>• {note}</p>)}
      </section>
  );

  if (selectedVariant && catalog) return (
    <section data-testid={`supplement-variant-page-${selectedVariant.id}`} className="mano-sheet space-y-4 p-3 sm:p-5">
      <CatalogSectionHero
        kind="product"
        context={guide.shortTitleFa}
        title={selectedVariant.nameFa}
        backRef={backRef}
        backLabel="بازگشت به محصولات"
        backTestId="supplement-variant-back"
        onBack={onBackToProducts ?? onBack}
      />
      {!compactDetailKind && productAudience ? <DisclosureSection tone="info" titleFa="گروه مخاطب محصول">{productAudience}</DisclosureSection> : null}
      {foodDetail && childAgeMonths !== null && (childAgeMonths < 6 || (childAgeMonths < 12 && ['var_food_cerelac_wheat_honey','var_food_gainup_pediatric','var_food_pediasure_complete'].includes(selectedVariant.id)) || (childAgeMonths < 24 && selectedVariant.id === 'var_food_gainup_pediatric')) ? <SeverityAlert severity="danger" title="محدودیت سنی؛ مصرف خودسرانه مجاز نیست" body="سن کودک و برچسب دقیق محصول باید پیش از مصرف بررسی شود." /> : null}
      {formulaDetail ? <SeverityAlert severity="caution" title="شناسایی شیرخشک، نه توصیه تغییر" body="مرحله، ترکیب، نسبت آب و پودر و نیاز کودک باید با پزشک یا داروساز تأیید شوند؛ فرآورده‌های تخصصی صرفاً با نظر پزشک." /> : null}
      <IranianProductVariantsSection key={selectedVariant.id} catalog={catalog} onlyVariantId={selectedVariant.id} childAgeMonths={childAgeMonths} compactDetailKind={compactDetailKind} detailSummary={formulaDetail ? (
        <DisclosureSection tone="info" titleFa="این بسته برای چه گروهی ثبت شده؟" summaryTestId="formula-product-audience">{productAudience}</DisclosureSection>
      ) : foodDetail ? <>{groupSafety}{productAudience}</> : ironDetail ? productAudience : undefined} />
      {!foodDetail ? groupSafety : null}
      {compactDetailKind && productFaq ? (
        <DisclosureSection tone="plum" key={`faq-${selectedVariant.id}`} titleFa="سؤال‌های رایج" summaryTestId={`${compactDetailKind}-product-faq`}>{productFaq}</DisclosureSection>
      ) : productFaq}
      {banner ? <DisclosureSection tone="sage" titleFa="راهنمای علمی این گروه"><CategoryScienceBanner spec={banner} unifiedGuide={guide} /></DisclosureSection> : null}
      <button type="button" onClick={() => onAskPharmacist('supplement')} className="mano-btn-primary min-h-[48px] w-full">پرسش از داروساز</button>
    </section>
  );

  return (
    <div
      data-testid={`dedicated-category-hub-${guide.id}`}
      className="mano-sheet space-y-5"
    >
      <div className="px-3 pt-3 sm:px-5 sm:pt-5">
        <CatalogSectionHero
          kind="category"
          context="دسته‌بندی محصولات"
          title={guide.titleFa}
          backRef={backRef}
          backLabel="بازگشت به دسته‌بندی‌ها"
          backTestId="category-hub-back-btn"
          onBack={onBack}
        >
          <button type="button" data-testid="category-hub-ask-pharmacist-btn" onClick={() => onAskPharmacist('supplement')} className="mano-btn-primary inline-flex min-h-[44px] items-center gap-1.5 text-xs">
            <Stethoscope className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>مشورت با داروساز</span>
          </button>
        </CatalogSectionHero>
      </div>

      <div className="space-y-5 px-4 pb-6 sm:px-6">
        {banner ? <DisclosureSection tone="warm" titleFa="راهنمای علمی و مصرف ایمن"><CategoryScienceBanner spec={banner} unifiedGuide={guide} /></DisclosureSection> : null}

        {/* 2. Pharmacy Brand Info Cards for this category */}
        {catalog ? (
          <IranianProductVariantsSection
            catalog={catalog}
            childAgeMonths={childAgeMonths}
            onOpenVariant={onOpenVariant ? variant => onOpenVariant(variant.id) : undefined}
            onCompareVariant={(variant) => {
              setCompareLeftId(variant.id);
              comparatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        ) : null}

        {/* 3. Built-In Scoped Brand Comparator */}
        {banner?.compareCategoryId ? (
          <DisclosureSection tone="plum" titleFa="مقایسه برندهای این دسته">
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
          </DisclosureSection>
        ) : null}

        {/* 4. Practical Usage & Safety Notes */}
        <DisclosureSection tone="warm" titleFa="روش مصرف و احتیاط‌های گروه">
        <section className="rounded-[20px] border border-white/65 dark:border-white/15 bg-[var(--mano-surface)]/75 p-4 backdrop-blur-md space-y-3">
          <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
            {guide.howToUseTitleFa} ({guide.ageGroupFa})
          </h3>
          <ul className="space-y-1.5 text-xs leading-6 text-[var(--mano-ink)]">
            {guide.howToUseFa.map((pt, idx) => (
              <li key={idx}>• {pt}</li>
            ))}
          </ul>
          {guide.safetyChecksFa.length > 0 || guide.avoidOrCautionFa.length > 0 ? (
            <div className="rounded-[14px] border border-[var(--mano-danger-border)]/75 bg-[var(--mano-danger-soft)]/50 p-3 space-y-1">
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
        </DisclosureSection>
      </div>
    </div>
  );
};

export const FoodSupplementsHubSection: React.FC<{
  childAgeMonths: number | null;
  onAskPharmacist?: (categoryId: string) => void;
  embedded?: boolean;
  onOpenVariant?: (id:string)=>void;
}> = ({ childAgeMonths, onAskPharmacist, embedded = false, onOpenVariant }) => {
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
      <DisclosureSection tone="sage" titleFa="راهنمای تغذیه تکمیلی"><CategoryScienceBanner spec={banner} /></DisclosureSection>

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
          { id: 'all' as const, label: `همه مکمل‌های غذایی (${FOOD_SUPPLEMENTS_CATALOG.variants.length.toLocaleString('fa-IR')})` },
          { id: 'cereals' as const, label: 'سرلاک و غلات کمکی (۶ ماه+)' },
          { id: 'growth' as const, label: 'گین‌آپ و پدیاشور (وزن‌گیری ۱–۲ سال+)' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            data-testid={`food-filter-${f.id}`}
            aria-pressed={subFilter === f.id}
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

      <p role="status" className="text-xs leading-6 text-[var(--mano-muted)]">{filteredCatalog.variants.length.toLocaleString('fa-IR')} گونه محصول در این دسته ثبت شده است؛ فیلتر به معنی تأیید مصرف یا موجودی نیست.</p>
      <IranianProductVariantsSection
        catalog={filteredCatalog}
        childAgeMonths={childAgeMonths}
        onOpenVariant={onOpenVariant ? v=>onOpenVariant(v.id) : undefined}
        onCompareVariant={(variant) => {
          setCompareLeftId(variant.id);
          comparatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      {subFilter !== 'growth' && <DisclosureSection tone="sage" density="compact" titleFa="تصاویر بسته‌بندی سرلاک و غلات کمکی">
        <VerifiedBabyCerealsGallery embedded />
      </DisclosureSection>}

      <DisclosureSection tone="plum" titleFa="مقایسه مکمل‌های غذایی">
      <div ref={comparatorRef} data-testid="food-supplements-comparator-wrap">
        <IranianBrandComparator
          preferredCategoryId="cmp_food_cereal"
          preferredLeftVariantId={compareLeftId}
          lockedCategoryId="cmp_food_cereal"
        />
      </div>
      </DisclosureSection>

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
  onOpenVariant?: (id:string)=>void;
}> = ({ childAgeMonths, childAliasFa = '', onAskPharmacist, embedded = false, onOpenVariant }) => {
  const banner = getCategoryScienceBanner('supp_formula')!;

  return (
    <section
      data-testid="infant-formula-hub-section"
      className={embedded ? 'space-y-4' : 'space-y-5'}
    >
      <DisclosureSection tone="sage" titleFa="راهنمای علمی شیرخشک"><CategoryScienceBanner spec={banner} /></DisclosureSection>

      <p className="rounded-xl border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] p-3 text-sm leading-7 text-[var(--mano-info)]">این بخش برای شناخت و مقایسه ترکیبات است؛ انتخاب یا تغییر شیرخشک، به‌ویژه فرآورده‌های ویژه، نیازمند بررسی شرایط کودک با پزشک یا داروساز است.</p>
      {onOpenVariant ? <IranianProductVariantsSection catalog={getIranianCatalogForGuideId('supp_formula')!} childAgeMonths={childAgeMonths} onOpenVariant={v=>onOpenVariant(v.id)} /> : null}
      <DisclosureSection tone="info" titleFa="سوابق شیرخشک · نان AL110">
        <p className="text-sm leading-7">نان AL110 در کاتالوگ فعال نیست و رکورد آن از ببلاک LF و NAN ExpertPro LF جداست.</p>
        <a className="inline-flex min-h-[44px] items-center text-sm font-bold underline" href="https://grocerapp.pk/products/nestle-al-110-8952/" target="_blank" rel="noopener noreferrer">مشاهدهٔ بستهٔ AL110 در بازار پاکستان</a>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">مرجع تاریخی بازار دیگر؛ تطابق با بستهٔ بازار ایران بررسی نشده است.</p>
        <a className="inline-flex min-h-[44px] items-center text-sm font-bold underline" href="https://www.nestle.ir/fa/brands/nan-lf" target="_blank" rel="noopener noreferrer">مرجع نستله ایران برای تغییر بسته‌بندی</a>
      </DisclosureSection>
      <DisclosureSection tone="sage" titleFa="راهنمای رده‌های شیرخشک و تصاویر">
      <VerifiedInfantFormulaGuideCard
        childAgeMonths={childAgeMonths}
        childAliasFa={childAliasFa}
        embedded={embedded}
      />
      </DisclosureSection>

      <DisclosureSection tone="plum" titleFa="مقایسه شیرخشک‌ها">
      <div data-testid="infant-formula-comparator-wrap">
        <IranianBrandComparator
          preferredCategoryId="cmp_formula"
          lockedCategoryId="cmp_formula"
        />
      </div>
      </DisclosureSection>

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
