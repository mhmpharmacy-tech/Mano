import { ScopedPackageGallery } from '../components/ScopedPackageGallery.tsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Baby,
  Bath,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Droplets,
  Ear,
  Fish,
  FlaskConical,
  Info,
  LayoutGrid,
  ListChecks,
  Pill,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import {
  DAILY_HYGIENE_CHECKLIST,
  SUPPLEMENTS_AND_HYGIENE_GUIDES,
} from '../data/contentRepository.ts';
import type { SupplementOrHygieneGuide } from '../domain/models.ts';
import { scoreMatch, toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { SupplementsHygieneRecommendedCard } from '../components/SupplementsHygieneRecommendedCard.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { AccessibleDialog } from '../components/AccessibleDialog.tsx';
import { IranianProductVariantsSection } from '../components/IranianProductVariantsSection.tsx';
import { CatalogIntakeReview } from '../components/CatalogIntakeReview.tsx';
import { UnifiedComparisonHub } from '../components/UnifiedComparisonHub.tsx';
import { VerifiedInfantFormulaGuideCard } from '../components/VerifiedInfantFormulaGuideCard.tsx';
import {
  buildIranianCatalogSearchText,
  findCompareCategoryByVariantId,
  getIranianCatalogForGuideId,
  type IranianPharmacyProductVariant,
} from '../data/iranianPediatricCatalog.ts';
import {
  careBracketFromAgeMonths,
  careBracketLabelFa,
  formatChildAgeLabelFa,
  resolveEffectiveChildAgeMonths,
} from '../domain/supplementAgeContext.ts';
import {
  HYGIENE_TOPIC_FILTERS,
  SUPPLEMENT_TOPIC_FILTERS,
  type HygieneTopicIconKey,
  type HygieneTopicId,
  type SupplementTopicIconKey,
  type SupplementTopicId,
} from '../domain/supplementTimingCatalog.ts';
import { SupplementTimingSummaryCard } from '../components/SupplementTimingSummaryCard.tsx';
import type { AtlasCategory } from '../domain/atlasBrowseTaxonomy.ts';
import { DisclosureSection } from '../components/DisclosureSection.tsx';
import {
  DedicatedSupplementCategoryHub,
  FoodSupplementsHubSection,
  InfantFormulaHubAndComparatorSection,
} from '../components/CategoryScienceAndHubSections.tsx';
import { PopularSupplementsQuickShowcase } from '../components/PopularSupplementsQuickShowcase.tsx';

type AgeFilter = 'ALL' | '0_6m' | '6_24m' | '2_6y';
type CareGuideTab = 'supplements' | 'food_supplements' | 'formula' | 'hygiene';
const TAB_PHOTOS: Record<CareGuideTab, { title: string; categories: readonly [AtlasCategory, ...AtlasCategory[]] }> = {
  supplements: { title: 'تصاویر بسته‌بندی مکمل‌ها', categories: ['supplement'] },
  food_supplements: { title: 'تصاویر بسته‌بندی غذای کمکی', categories: ['food', 'special_nutrition', 'appetite_growth'] },
  formula: { title: 'تصاویر بسته‌بندی شیر خشک', categories: ['formula', 'special_formula'] },
  hygiene: { title: 'تصاویر بسته‌بندی پوست و بهداشت کودک', categories: ['skin_care', 'baby_cleanser', 'diaper_care', 'sun_care', 'oral_care', 'teething'] },
};
const CATALOG_HERO: Record<CareGuideTab, {title: string; description: string}> = {
  supplements: {title: 'مکمل و بهداشت کودک', description: 'مکمل‌ها را بر اساس نام یا دسته پیدا کنید.'},
  food_supplements: {title: 'غذا و سرلاک کودک', description: 'نام و نوع غذای کودک را برای دیدن بسته و اطلاعات آن پیدا کنید.'},
  formula: {title: 'شیرخشک کودک', description: 'بسته را از روی نام و مرحلهٔ شیرخشک شناسایی کنید.'},
  hygiene: {title: 'بهداشت کودک', description: 'محصولات مراقبت و بهداشت را بر اساس دسته مرور کنید.'},
};


function SupplementTopicIcon({ iconKey, className = 'h-4 w-4 shrink-0' }: { iconKey: SupplementTopicIconKey; className?: string }) {
  switch (iconKey) {
    case 'all':
      return <LayoutGrid className={className} aria-hidden="true" />;
    case 'sun':
      return <Sun className={className} aria-hidden="true" />;
    case 'drop':
      return <Droplets className={className} aria-hidden="true" />;
    case 'probiotic':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'zinc_multi':
      return <Pill className={className} aria-hidden="true" />;
    case 'omega3':
      return <Fish className={className} aria-hidden="true" />;
  }
}

function HygieneTopicIcon({ iconKey, className = 'h-4 w-4 shrink-0' }: { iconKey: HygieneTopicIconKey; className?: string }) {
  switch (iconKey) {
    case 'all':
      return <LayoutGrid className={className} aria-hidden="true" />;
    case 'oral':
      return <Smile className={className} aria-hidden="true" />;
    case 'bath':
      return <Bath className={className} aria-hidden="true" />;
    case 'diaper':
      return <Baby className={className} aria-hidden="true" />;
    case 'sun_skin':
      return <Sun className={className} aria-hidden="true" />;
    case 'anti_lice':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'feeding':
      return <Baby className={className} aria-hidden="true" />;
    case 'ear_nose':
      return <Ear className={className} aria-hidden="true" />;
    case 'sanitation':
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

function GuideTopicIcon({ guideId, className = 'h-4 w-4 shrink-0' }: { guideId: string; className?: string }) {
  switch (guideId) {
    case 'supp_vit_ad_d3':
      return <SupplementTopicIcon iconKey="sun" className={className} />;
    case 'supp_iron':
      return <SupplementTopicIcon iconKey="drop" className={className} />;
    case 'supp_probiotic':
      return <SupplementTopicIcon iconKey="probiotic" className={className} />;
    case 'supp_zinc_multi':
      return <SupplementTopicIcon iconKey="zinc_multi" className={className} />;
    case 'supp_omega3':
      return <SupplementTopicIcon iconKey="omega3" className={className} />;
    case 'supp_food_cereal':
      return <Utensils className={className} aria-hidden="true" />;
    case 'hyg_oral_teeth':
      return <HygieneTopicIcon iconKey="oral" className={className} />;
    case 'hyg_bath_skin':
      return <HygieneTopicIcon iconKey="bath" className={className} />;
    case 'hyg_diaper':
      return <HygieneTopicIcon iconKey="diaper" className={className} />;
    case 'hyg_sun_eczema_scalp':
      return <HygieneTopicIcon iconKey="sun_skin" className={className} />;
    case 'hyg_anti_lice':
      return <HygieneTopicIcon iconKey="anti_lice" className={className} />;
    case 'hyg_feeding_baby_gear':
      return <HygieneTopicIcon iconKey="feeding" className={className} />;
    case 'hyg_nose_eye_ear':
      return <HygieneTopicIcon iconKey="ear_nose" className={className} />;
    case 'hyg_hands_nails_bottles':
    default:
      return <HygieneTopicIcon iconKey="sanitation" className={className} />;
  }
}

function AgeFilterIcon({ id }: { id: AgeFilter }) {
  switch (id) {
    case 'ALL':
      return <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case '0_6m':
      return <Baby className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case '6_24m':
      return <Smile className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case '2_6y':
      return <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

export const SupplementsHygieneScreen: React.FC<{
  initialTab?: CareGuideTab;
  initialGuideId?: string;
  initialVariantId?: string;
}> = ({
  initialTab = 'supplements',
  initialGuideId,
  initialVariantId,
}) => {
  const preselectedGuide = initialGuideId
    ? SUPPLEMENTS_AND_HYGIENE_GUIDES.find((g) => g.id === initialGuideId) ?? null
    : null;
  const { checkedHygieneIds, toggleHygieneItem, navigate, childProfile, vaccineBirthDateEpochMs } = useMano();
  const [activeTab, setActiveTab] = useState<CareGuideTab>(initialGuideId === 'supp_food_cereal' ? 'food_supplements' : initialGuideId === 'supp_formula' ? 'formula' : preselectedGuide?.tab ?? initialTab);
  const [supplementTopicFilter, setSupplementTopicFilter] = useState<SupplementTopicId>('all');
  const [hygieneTopicFilter, setHygieneTopicFilter] = useState<HygieneTopicId>('all');
  const [ageFilter, setAgeFilter] = useState<AgeFilter>('ALL');
  const [query, setQuery] = useState('');
  const [selectedGuide, setSelectedGuide] = useState<SupplementOrHygieneGuide | null>(preselectedGuide);
  const [checklistModalOpen, setChecklistModalOpen] = useState(false);
  const [compareCategoryId, setCompareCategoryId] = useState<string | null>(null);
  const [compareLeftVariantId, setCompareLeftVariantId] = useState<string | null>(null);
  const [compareHubOpen, setCompareHubOpen] = useState(false);
  const guideTitleRef = useRef<HTMLHeadingElement>(null);
  const previousCategoryTrigger = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedGuide && previousCategoryTrigger.current) {
      const trigger = document.querySelector<HTMLElement>(`[data-testid="${previousCategoryTrigger.current}"]`);
      (trigger ?? document.getElementById('mano-main-content'))?.focus();
      previousCategoryTrigger.current = null;
    }
  }, [selectedGuide]);
  const checklistTitleRef = useRef<HTMLHeadingElement>(null);

  const effectiveChildAgeMonths = useMemo(
    () => resolveEffectiveChildAgeMonths(childProfile, vaccineBirthDateEpochMs),
    [childProfile, vaccineBirthDateEpochMs],
  );
  const recommendedChildBracket = useMemo(
    () => careBracketFromAgeMonths(effectiveChildAgeMonths),
    [effectiveChildAgeMonths],
  );
  const childAgeLabelFa = formatChildAgeLabelFa(effectiveChildAgeMonths);
  const childDisplayName = childProfile.aliasFa?.trim() || 'کودک';
  const childWeightFa = childProfile.weightKgText?.trim();

  const handleCompareVariant = (variant: IranianPharmacyProductVariant) => {
    const cmpCat = findCompareCategoryByVariantId(variant.id);
    if (!cmpCat) return;
    setCompareCategoryId(cmpCat.id);
    setCompareLeftVariantId(variant.id);
    setCompareHubOpen(true);
    setSelectedGuide(null);
    window.setTimeout(() => {
      document.getElementById('mano-unified-comparison-hub')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const filteredGuides = useMemo(() => {
    return SUPPLEMENTS_AND_HYGIENE_GUIDES.filter((g) => {
      if (g.tab !== activeTab) return false;
      if (activeTab === 'supplements' && supplementTopicFilter !== 'all' && g.id !== supplementTopicFilter) {
        return false;
      }
      if (activeTab === 'hygiene' && hygieneTopicFilter !== 'all' && g.id !== hygieneTopicFilter) {
        return false;
      }
      if (ageFilter !== 'ALL' && !g.ageFilters.includes(ageFilter)) return false;
      if (!query.trim()) return true;
      return scoreMatch(query, [
        g.titleFa,
        g.shortTitleFa,
        g.categoryFa,
        g.summaryFa,
        g.indicationFa ?? '',
        g.maxDoseFa ?? '',
        g.commonInteractionsFa ?? '',
        buildIranianCatalogSearchText(g.id),
      ]) > 0;
    });
  }, [activeTab, supplementTopicFilter, hygieneTopicFilter, ageFilter, query]);

  const completedCount = DAILY_HYGIENE_CHECKLIST.filter((c) => checkedHygieneIds.includes(c.id)).length;

  if (initialGuideId === 'supp_formula' && initialVariantId) {
    const formulaGuide: SupplementOrHygieneGuide = {
      id:'supp_formula', tab:'supplements', shortTitleFa:'شیرخشک', titleFa:'شیرخشک کودک', categoryFa:'شناسایی فرآورده تغذیه شیرخوار',
      ageGroupFa:'طبق مرحله و برچسب', ageFilters:['0_6m','6_24m','2_6y'], accentRole:'sky',
      summaryFa:'شناخت فرآورده؛ نه انتخاب یا تغییر شیرخشک.', howToUseTitleFa:'آماده‌سازی ایمن',
      howToUseFa:['نسبت آب و پودر و پیمانه فقط از برچسب همان بسته تعیین شود.'],
      safetyChecksFa:['فرآورده تخصصی تنها با نظر پزشک.'], avoidOrCautionFa:['نسبت آب و پودر را خودسرانه تغییر ندهید.'],
      pharmacistNoteFa:'مرحله و ترکیب برچسب واقعی را تطبیق دهید.', sourceIds:[], sourceLabelFa:'WHO • ESPGHAN',
    };
    return <div className="mano-flow-page space-y-6" data-testid="supplements-hygiene-screen"><DedicatedSupplementCategoryHub guide={formulaGuide} childAgeMonths={effectiveChildAgeMonths} initialVariantId={initialVariantId} onBack={()=>navigate({name:'supplements-hygiene',initialTab:'formula'})} onBackToProducts={()=>navigate({name:'supplements-hygiene',initialTab:'formula'})} onAskPharmacist={()=>navigate({name:'ask-pharmacist',initialTopic:'supplement'})} /></div>;
  }
  if (selectedGuide && selectedGuide.tab === 'supplements') {
    return (
      <div className="mano-flow-page space-y-6" data-testid="supplements-hygiene-screen">
        <DedicatedSupplementCategoryHub
          guide={selectedGuide}
          childAgeMonths={effectiveChildAgeMonths}
          initialVariantId={initialVariantId}
          onOpenVariant={(id) => navigate({ name: 'supplements-hygiene', initialGuideId: selectedGuide.id, initialVariantId: id })}
          onBackToProducts={() => selectedGuide.id === 'supp_food_cereal' ? navigate({name:'supplements-hygiene',initialTab:'food_supplements'}) : navigate({ name: 'supplements-hygiene', initialGuideId: selectedGuide.id })}
          onBack={() => initialGuideId ? navigate({ name: 'supplements-hygiene' }) : setSelectedGuide(null)}
          onAskPharmacist={() => navigate({ name: 'ask-pharmacist', initialTopic: 'supplement' })}
        />
      </div>
    );
  }

  return (
    <div className="mano-flow-page space-y-6" data-testid="supplements-hygiene-screen">
      <div className="mano-sheet">
        <ManoPageHeader
          variant="sheet"
          density="compact"
          eyebrowFa="کاتالوگ کودک"
          titleFa={CATALOG_HERO[activeTab].title}
          descriptionFa={CATALOG_HERO[activeTab].description}
          accentTone="emerald"
          withMascot={false}
          testId="children-catalog-hero"
          className="mano-page-intro"
          onBackHome={() => navigate({ name: 'home' })}
        />

        {activeTab === 'supplements' && (
          <nav className="mano-sheet-section" aria-label="راهنمای خانواده درباره مکمل">
            <a href="#/faq?guide=nutrition" className="mano-btn-outline min-h-[44px]" data-testid="nutrition-family-guide">آیا کودک به مکمل نیاز دارد؟</a>
          </nav>
        )}

        {/* Step 1: Tabs + Age Filter + Search */}
        <section className="mano-sheet-section mano-sheet-band-sage space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-[var(--mano-primary-soft)] px-2.5 py-1 text-xs font-extrabold text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]">
              انتخاب بخش، سن کودک و جست‌وجو
            </span>
            <span className="text-xs font-bold text-[var(--mano-muted)]">
              {toPersianDigits(filteredGuides.length)} راهنمای منطبق
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4" role="tablist" aria-label="بخش‌های مکمل، سرلاک، شیرخشک و بهداشت">
            <button
              type="button"
              role="tab"
              data-testid="tab-supplements"
              aria-selected={activeTab === 'supplements'}
              onClick={() => setActiveTab('supplements')}
              className={`inline-flex min-h-[48px] min-w-0 items-center justify-center gap-2 rounded-[14px] border px-3 py-2 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                activeTab === 'supplements'
                  ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
              }`}
            >
              <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>مکمل‌های پایه</span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="tab-food-supplements"
              aria-selected={activeTab === 'food_supplements'}
              onClick={() => setActiveTab('food_supplements')}
              className={`inline-flex min-h-[48px] min-w-0 items-center justify-center gap-2 rounded-[14px] border px-3 py-2 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                activeTab === 'food_supplements'
                  ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
              }`}
            >
              <Utensils className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>سرلاک و گین‌آپ</span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="tab-formula"
              aria-selected={activeTab === 'formula'}
              onClick={() => setActiveTab('formula')}
              className={`inline-flex min-h-[48px] min-w-0 items-center justify-center gap-2 rounded-[14px] border px-3 py-2 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                activeTab === 'formula'
                  ? 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
              }`}
            >
              <Baby className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>شیرخشک و مقایسه</span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="tab-hygiene"
              aria-selected={activeTab === 'hygiene'}
              onClick={() => setActiveTab('hygiene')}
              className={`inline-flex min-h-[48px] min-w-0 items-center justify-center gap-2 rounded-[14px] border px-3 py-2 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                activeTab === 'hygiene'
                  ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
              }`}
            >
              <Bath className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>بهداشت کودک</span>
            </button>
          </div>

          {activeTab === 'supplements' || activeTab === 'hygiene' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'ALL', label: 'همه سنین' },
                      { id: '0_6m', label: '۰ تا ۶ ماه' },
                      { id: '6_24m', label: '۶ تا ۲۴ ماه' },
                      { id: '2_6y', label: '۲ تا ۶ سال' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={ageFilter === f.id}
                      onClick={() => setAgeFilter(f.id)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border px-3 text-xs font-bold ${
                        ageFilter === f.id
                          ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                      }`}
                    >
                      <AgeFilterIcon id={f.id} />
                      <span>{f.label}</span>
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mano-muted)]" />
                  <input
                    type="search"
                    aria-label="جست‌وجوی راهنمای مکمل و بهداشت"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="جست‌وجو: سیدرال، پدی‌لاکت، سرلاک، گین‌آپ، فیروز..."
                    className="mano-input pr-9 pl-9 text-xs"
                  />
                  {query.trim() ? (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="پاک کردن جست‌وجو"
                      className="absolute left-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)] hover:text-[var(--mano-ink)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>

              {activeTab === 'supplements' ? (
                <div className="flex flex-wrap gap-1.5" data-testid="supplements-topic-filters">
                  {SUPPLEMENT_TOPIC_FILTERS.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      data-testid={`supp-topic-chip-${topic.id}`}
                      aria-pressed={supplementTopicFilter === topic.id}
                      onClick={() => setSupplementTopicFilter(topic.id)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border px-3 text-xs font-bold transition-colors ${
                        supplementTopicFilter === topic.id
                          ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] hover:border-[var(--mano-primary)]/40'
                      }`}
                    >
                      <SupplementTopicIcon iconKey={topic.iconKey} />
                      <span>{topic.labelFa}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5" data-testid="hygiene-topic-filters">
                  {HYGIENE_TOPIC_FILTERS.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      data-testid={`hyg-topic-chip-${topic.id}`}
                      aria-pressed={hygieneTopicFilter === topic.id}
                      onClick={() => setHygieneTopicFilter(topic.id)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border px-3 text-xs font-bold transition-colors ${
                        hygieneTopicFilter === topic.id
                          ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] hover:border-[var(--mano-success)]/40'
                      }`}
                    >
                      <HygieneTopicIcon iconKey={topic.iconKey} />
                      <span>{topic.labelFa}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : null}

          {recommendedChildBracket ? (
            <div
              data-testid="supplements-child-age-banner"
              className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--mano-hairline)] pt-2.5 text-xs"
            >
              <div className="min-w-0 font-semibold text-[var(--mano-info-ink)]">
                <span>پرونده فعال: </span>
                <strong className="font-extrabold">{childDisplayName}</strong>
                <span> · {childAgeLabelFa}</span>
                {childWeightFa ? <span> · {toPersianDigits(childWeightFa)} کیلوگرم</span> : null}
              </div>
              {activeTab === 'supplements' || activeTab === 'hygiene' ? (
                <button
                  type="button"
                  data-testid="supplements-match-child-age-btn"
                  aria-pressed={ageFilter === recommendedChildBracket}
                  onClick={() =>
                    setAgeFilter(ageFilter === recommendedChildBracket ? 'ALL' : recommendedChildBracket)
                  }
                  className={`min-h-[44px] rounded-full border px-3.5 py-1 text-xs font-extrabold transition-colors ${
                    ageFilter === recommendedChildBracket
                      ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                      : 'border-[var(--mano-primary)]/35 bg-[var(--mano-surface)] text-[var(--mano-primary)] hover:bg-[var(--mano-primary-soft)] dark:bg-[var(--mano-surface-soft)]'
                  }`}
                >
                  {ageFilter === recommendedChildBracket
                    ? `فیلتر فعال: متناسب با سن ${childDisplayName} (نمایش همه)`
                    : `فیلتر متناسب با سن ${childDisplayName} (${careBracketLabelFa(recommendedChildBracket)})`}
                </button>
              ) : null}
            </div>
          ) : null}

          <div
            data-testid="supplements-academy-quick-links"
            className="flex flex-wrap items-center gap-1.5 border-t border-[var(--mano-hairline)] pt-2.5"
          >
            <span className="ml-1 text-xs font-extrabold text-[var(--mano-primary)]">آموزش تعاملی مصرف:</span>
            {([
              { id: 'inhaler_spacer', label: 'اسپری تنفسی و دمیار' },
              { id: 'nasal_spray', label: 'اسپری بینی' },
              { id: 'antibiotic_suspension', label: 'تهیه سوسپانسیون' },
              { id: 'eye_drops', label: 'قطره چشمی' },
              { id: 'ear_drops', label: 'قطره گوشی' },
              { id: 'multivitamin_drops', label: 'مولتی‌ویتامین (جدا از زینک)' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`quick-academy-link-${item.id}`}
                onClick={() => navigate({ name: 'devices', initialGuideId: item.id })}
                className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[var(--mano-primary-border)] bg-white px-3 text-xs font-bold text-[var(--mano-primary)] transition hover:bg-[var(--mano-primary-soft)] dark:bg-[var(--mano-surface-soft)]"
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* Quick Showcase of Most Popular Child Supplements + Instant Brand Comparison */}
        {activeTab === 'supplements' ? (
          <DisclosureSection titleFa="مرور سریع و مقایسه مکمل‌ها">
          <PopularSupplementsQuickShowcase
            onOpenCategoryHub={(categoryId) => {
              const target = SUPPLEMENTS_AND_HYGIENE_GUIDES.find((g) => g.id === categoryId) ?? null;
              if (target) setSelectedGuide(target);
            }}
          />
          </DisclosureSection>
        ) : null}

        {/* Step 2: Dedicated Hub Content per Active Tab */}
        {activeTab === 'food_supplements' ? (
          <section className="mano-sheet-section">
            <FoodSupplementsHubSection
              onOpenVariant={id=>navigate({name:'supplements-hygiene',initialTab:'food_supplements',initialGuideId:'supp_food_cereal',initialVariantId:id})}
              childAgeMonths={effectiveChildAgeMonths}
              onAskPharmacist={() => navigate({ name: 'ask-pharmacist', initialTopic: 'supplement' })}
            />
          </section>
        ) : activeTab === 'formula' ? (
          <section className="mano-sheet-section">
            <InfantFormulaHubAndComparatorSection
              onOpenVariant={id=>navigate({name:'supplements-hygiene',initialTab:'formula',initialGuideId:'supp_formula',initialVariantId:id})}
              childAgeMonths={effectiveChildAgeMonths}
              childAliasFa={childDisplayName}
              onAskPharmacist={() => navigate({ name: 'ask-pharmacist', initialTopic: 'supplement' })}
            />
          </section>
        ) : (
          <section className="mano-sheet-section space-y-3" aria-labelledby="supplements-step2-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="supplements-step2-heading" className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                  {activeTab === 'supplements'
                    ? 'دسته‌های مکمل کودک'
                    : 'راهنمای ۴بخشی و فرم‌های بهداشتی داروخانه ایران'}
                </h2>
              </div>
            </div>

            {filteredGuides.length === 0 ? (
              <div className="space-y-3 py-6 text-center">
                <p role="status" className="text-sm font-bold text-[var(--mano-ink)]">
                  موردی با این فیلتر سنی یا جست‌وجو پیدا نشد.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAgeFilter('ALL');
                    setSupplementTopicFilter('all');
                    setHygieneTopicFilter('all');
                    setQuery('');
                  }}
                  className="min-h-[44px] rounded-[14px] bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)]"
                >
                  پاک کردن فیلترها
                </button>
              </div>
            ) : (
              <div className={activeTab === 'supplements' ? 'grid grid-cols-1 gap-2 sm:grid-cols-2' : 'mano-list-divided border-t border-[var(--mano-hairline)]'}>
                {filteredGuides.map((guide) => {
                  const catalogCount = getIranianCatalogForGuideId(guide.id)?.variants.length ?? 0;
                  return (
                    <button
                      key={guide.id}
                      type="button"
                      onClick={() => {
                        if (guide.tab === 'supplements') previousCategoryTrigger.current = `supplement-guide-${guide.id}`;
                        setSelectedGuide(guide);
                      }}
                      data-testid={`supplement-guide-${guide.id}`}
                      aria-haspopup={guide.tab === 'hygiene' ? 'dialog' : undefined}
                      className="mano-subrow group flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--mano-border)] px-2 py-3 text-right"
                    >
                      {guide.photoPath ? (
                        <img
                          src={guide.photoPath}
                          alt={guide.titleFa}
                          className="mano-product-photo aspect-square h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[var(--mano-success)]">
                          <GuideTopicIcon guideId={guide.id} className="h-4 w-4 shrink-0" />
                          <span>{guide.ageGroupFa}{guide.tab !== 'supplements' ? ` · ${guide.sourceLabelFa}` : ''}</span>
                        </div>
                        <h3 className="font-display-fa break-words text-base font-extrabold text-[var(--mano-ink)]">{guide.titleFa}</h3>
                        {guide.tab !== 'supplements' ? <p className="text-xs leading-5 text-[var(--mano-muted)]">{guide.summaryFa}</p> : null}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {catalogCount > 0 ? (
                            <span className="inline-block rounded-[8px] bg-[var(--mano-primary-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]">
                              {toPersianDigits(catalogCount)} محصول
                            </span>
                          ) : null}
                          {guide.tab !== 'supplements' && guide.shortHighlightFa ? (
                            <span className="inline-block rounded-[8px] bg-[var(--mano-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--mano-muted)] dark:bg-[var(--mano-surface-soft)]/80">
                              {guide.shortHighlightFa}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--mano-surface-soft)] px-2.5 py-1 text-xs font-bold text-[var(--mano-primary)] transition-colors group-hover:bg-[var(--mano-primary-soft)]">
                        {guide.tab !== 'supplements' ? <span>جزئیات</span> : null}
                        <ChevronLeft className="h-4 w-4 shrink-0" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === 'supplements' ? (
          <DisclosureSection
            titleFa="برنامه یکپارچه بهترین زمان مصرف مکمل‌ها و فاصله تداخل‌ها"
            subtitleFa="فیلتر سریع بر اساس نوبت صبح، عصر یا همراه غذا"
            icon={<Clock className="h-4 w-4" />}
            tone="info"
          >
            <SupplementTimingSummaryCard
              embedded
              selectedTopicId={supplementTopicFilter}
              onSelectTopic={(id) => setSupplementTopicFilter(id)}
            />
          </DisclosureSection>
        ) : null}

        {(activeTab === 'supplements' || activeTab === 'hygiene' || compareHubOpen) && (
        <DisclosureSection
          titleFa="مرکز یکپارچه مقایسه محصولات و برندها"
          subtitleFa="برندهای ایرانی، مقایسه علمی اشکال دارویی و تطبیق ظاهر بسته‌ها"
          tone="default"
          open={compareHubOpen}
          onOpenChange={setCompareHubOpen}
        >
          <UnifiedComparisonHub
            embedded
            initialTab="brands"
            preferredCategoryId={compareCategoryId}
            preferredLeftVariantId={compareLeftVariantId}
            defaultHygiene={activeTab === 'hygiene'}
          />
        </DisclosureSection>
        )}

        {(activeTab === 'formula' || activeTab === 'food_supplements') && (
        <DisclosureSection
          titleFa="راهنمای رده‌های شیرخشک و غلات کمکی"
          subtitleFa="تفکیک پایه‌های ۱ تا ۳، شیرخشک‌های تخصصی و سرلاک‌ها با تصاویر تأییدشده"
          icon={<Baby className="h-4 w-4" />}
          tone="sage"
        >
          <VerifiedInfantFormulaGuideCard
            embedded
            childAgeMonths={effectiveChildAgeMonths}
            childAliasFa={childDisplayName}
          />
        </DisclosureSection>
        )}

        {(activeTab === 'supplements' || activeTab === 'hygiene') && <>
        <DisclosureSection
          titleFa={activeTab === 'supplements' ? 'مرور سریع مکمل‌های کودک' : 'مرور سریع محصولات بهداشتی کودک'}
          subtitleFa="جدول ترکیبات هر دوز، سقف ایمنی و لینک پرسش از داروساز"
          tone="default"
        >
          <SupplementsHygieneRecommendedCard
            embedded
            groupScope={activeTab}
            onAskPharmacist={(category) => navigate({ name: 'ask-pharmacist', initialTopic: category === 'skin' ? 'skin' : 'supplement' })}
          />
        </DisclosureSection>

        {/* Daily Routine Progress Strip */}
        <section className="mano-sheet-section mano-flow-section mano-sheet-band-warm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--mano-success-soft)] text-[var(--mano-success)]">
              <ListChecks className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                چک‌لیست روزانه مکمل و بهداشت کودک
              </h2>
              <p className="text-xs text-[var(--mano-muted)]">
                انجام‌شده: {toPersianDigits(completedCount)} از {toPersianDigits(DAILY_HYGIENE_CHECKLIST.length)} مورد روزانه
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setChecklistModalOpen(true)}
              data-testid="supplements-open-checklist-btn"
              aria-haspopup="dialog"
              className="min-h-[48px] rounded-[14px] bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
            >
              تیک زدن برنامه امروز
            </button>
            <button
              type="button"
              onClick={() => navigate({ name: 'ask-pharmacist', initialTopic: activeTab === 'supplements' ? 'supplement' : 'skin' })}
              className="min-h-[48px] rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] px-4 text-xs font-bold text-[var(--mano-ink)] hover:border-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]"
            >
              پرسش از داروساز
            </button>
          </div>
        </section>
        </>}
      </div>

      <ScopedPackageGallery key={activeTab} {...TAB_PHOTOS[activeTab]} />

      {import.meta.env.VITE_MANO_CATALOG_REVIEW === 'true' && (
        <CatalogIntakeReview />
      )}

      {/* Guide Detail Modal */}
      {selectedGuide ? (
        <AccessibleDialog
          id="mano-supplement-guide-dialog"
          label={selectedGuide.titleFa}
          initialFocusRef={guideTitleRef}
          fallbackFocusId="mano-main-content"
          onClose={() => setSelectedGuide(null)}
          closeOnBackdrop
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[var(--mano-overlay)]/70 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-xl space-y-3.5 overflow-y-auto overscroll-contain rounded-[18px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-[var(--mano-shadow-elevated)] outline-none sm:p-6"
        >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 break-words">
                <span className="text-xs font-bold text-[var(--mano-success)]">
                  {selectedGuide.categoryFa} · {selectedGuide.ageGroupFa}
                </span>
                <h2 ref={guideTitleRef} tabIndex={-1} className="font-display-fa mt-1 text-lg font-extrabold text-[var(--mano-ink)] outline-none">
                  {selectedGuide.titleFa}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGuide(null)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedGuide.photoPath ? (
              <img
                src={selectedGuide.photoPath}
                alt={selectedGuide.titleFa}
                className="mano-product-photo h-36 w-full object-contain"
              />
            ) : null}

            {selectedGuide.indicationFa ? (
              <div className="rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-primary)]">
                  <Info className="h-4 w-4 shrink-0" />
                  <span>{selectedGuide.indicationTitleFa ?? 'کاربرد مکمل'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[var(--mano-ink)]">
                  {selectedGuide.indicationFa}
                </p>
              </div>
            ) : null}

            {getIranianCatalogForGuideId(selectedGuide.id) ? (
              <IranianProductVariantsSection
                catalog={getIranianCatalogForGuideId(selectedGuide.id)!}
                onCompareVariant={handleCompareVariant}
                childAgeMonths={effectiveChildAgeMonths}
              />
            ) : null}

            {selectedGuide.recommendedDosageFa ? (
              <div className="rounded-[14px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/75 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-info)]">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>دوز مرجع پیشنهادی</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[var(--mano-ink)] dark:text-[var(--mano-info-ink)]">
                  {selectedGuide.recommendedDosageFa}
                </p>
              </div>
            ) : null}

            {selectedGuide.maxDoseFa ? (
              <div className="rounded-[14px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-gold-ink)]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{selectedGuide.maxDoseTitleFa ?? 'دوز ماکسیمم مجاز روزانه'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[var(--mano-gold-ink)]">
                  {selectedGuide.maxDoseFa}
                </p>
              </div>
            ) : null}

            {selectedGuide.commonInteractionsFa ? (
              <div className="rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-danger)]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{selectedGuide.commonInteractionsTitleFa ?? 'تداخل رایج دارویی و غذایی'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[var(--mano-danger-ink)]">
                  {selectedGuide.commonInteractionsFa}
                </p>
              </div>
            ) : null}

            <div className="rounded-[14px] bg-[var(--mano-surface-soft)] p-4">
              <h3 className="text-xs font-extrabold text-[var(--mano-primary)]">
                {selectedGuide.howToUseTitleFa}
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pr-5 text-xs leading-6">
                {selectedGuide.howToUseFa.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <SeverityAlert
              severity="caution"
              title="هشدارها و نکات احتیاط"
              bullets={[...selectedGuide.safetyChecksFa, ...selectedGuide.avoidOrCautionFa]}
            />

            <div className="flex items-start gap-2 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] p-3.5 text-xs leading-6 dark:bg-[var(--mano-surface-soft)]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mano-gold)]" />
              <div>
                <strong className="font-bold">یادداشت آموزشی: </strong>
                {selectedGuide.pharmacistNoteFa}
              </div>
            </div>

            <SourceBadge sourceIds={selectedGuide.sourceIds} reviewStatus="NEEDS_CLINICAL_REVIEW" compact />

            <button
              type="button"
              onClick={() => {
                setSelectedGuide(null);
                navigate({
                  name: 'ask-pharmacist',
                  initialTopic: selectedGuide.tab === 'supplements' ? 'supplement' : 'skin',
                });
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
            >
              <Stethoscope className="h-4 w-4" />
              <span>نوشتن پرسش درباره این موضوع</span>
            </button>
        </AccessibleDialog>
      ) : null}

      {/* Daily Checklist Modal */}
      {checklistModalOpen ? (
        <AccessibleDialog
          id="mano-hygiene-checklist-dialog"
          label="چک‌لیست روزانه بهداشت و مکمل"
          initialFocusRef={checklistTitleRef}
          fallbackFocusId="mano-main-content"
          onClose={() => setChecklistModalOpen(false)}
          closeOnBackdrop
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[var(--mano-overlay)]/70 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto overscroll-contain rounded-[18px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-[var(--mano-shadow-elevated)] outline-none sm:p-6"
        >
            <div className="flex items-center justify-between gap-2">
              <h3 ref={checklistTitleRef} tabIndex={-1} className="font-display-fa min-w-0 break-words text-base font-extrabold text-[var(--mano-ink)] outline-none">
                روتین روزانه مکمل و بهداشت
              </h3>
              <button
                type="button"
                onClick={() => setChecklistModalOpen(false)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] text-[var(--mano-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              {DAILY_HYGIENE_CHECKLIST.map((item) => {
                const checked = checkedHygieneIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-[14px] border p-3 text-xs font-bold ${
                      checked
                        ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-ink)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleHygieneItem(item.id)}
                      className="h-5 w-5 accent-[var(--mano-primary)]"
                    />
                    <CheckCircle2 className={`h-4 w-4 ${checked ? 'opacity-100' : 'opacity-30'}`} />
                    <span>{item.labelFa}</span>
                  </label>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setChecklistModalOpen(false)}
              className="min-h-[48px] w-full rounded-[14px] bg-[var(--mano-primary)] text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
            >
              تایید و بستن
            </button>
        </AccessibleDialog>
      ) : null}
    </div>
  );
};
