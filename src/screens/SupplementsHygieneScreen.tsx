import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Info,
  ListChecks,
  Search,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  DAILY_HYGIENE_CHECKLIST,
  SUPPLEMENTS_AND_HYGIENE_GUIDES,
} from '../data/contentRepository.ts';
import type { SupplementOrHygieneGuide } from '../domain/models.ts';
import { scoreMatch, toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { AccessibleDialog } from '../components/AccessibleDialog.tsx';
import { IranianProductVariantsSection } from '../components/IranianProductVariantsSection.tsx';
import { CatalogIntakeReview } from '../components/CatalogIntakeReview.tsx';
import { IranianBrandComparator } from '../components/IranianBrandComparator.tsx';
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

type AgeFilter = 'ALL' | '0_6m' | '6_24m' | '2_6y';

export const SupplementsHygieneScreen: React.FC<{
  initialTab?: 'supplements' | 'hygiene';
  initialGuideId?: string;
}> = ({
  initialTab = 'supplements',
  initialGuideId,
}) => {
  const preselectedGuide = initialGuideId
    ? SUPPLEMENTS_AND_HYGIENE_GUIDES.find((g) => g.id === initialGuideId) ?? null
    : null;
  const { checkedHygieneIds, toggleHygieneItem, navigate, childProfile, vaccineBirthDateEpochMs } = useMano();
  const [activeTab, setActiveTab] = useState<'supplements' | 'hygiene'>(preselectedGuide?.tab ?? initialTab);
  const [ageFilter, setAgeFilter] = useState<AgeFilter>('ALL');
  const [query, setQuery] = useState('');
  const [selectedGuide, setSelectedGuide] = useState<SupplementOrHygieneGuide | null>(preselectedGuide);
  const [checklistModalOpen, setChecklistModalOpen] = useState(false);
  const [compareCategoryId, setCompareCategoryId] = useState<string | null>(null);
  const [compareLeftVariantId, setCompareLeftVariantId] = useState<string | null>(null);
  const guideTitleRef = useRef<HTMLHeadingElement>(null);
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
    setSelectedGuide(null);
    window.setTimeout(() => {
      document.getElementById('mano-iranian-brand-comparator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const filteredGuides = useMemo(() => {
    return SUPPLEMENTS_AND_HYGIENE_GUIDES.filter((g) => {
      if (g.tab !== activeTab) return false;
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
  }, [activeTab, ageFilter, query]);

  const completedCount = DAILY_HYGIENE_CHECKLIST.filter((c) => checkedHygieneIds.includes(c.id)).length;

  return (
    <div className="space-y-6" data-testid="supplements-hygiene-screen">
      <div className="relative overflow-hidden rounded-[22px] border border-[#E5E0D5] bg-gradient-to-l from-[#E7F3E8]/55 via-white to-white p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:from-[#173224]/45 dark:via-[#122226] dark:to-[#122226]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-11 w-1 shrink-0 rounded-full bg-[#266B45] dark:bg-[#7ED4A3]" />
            <div>
              <h1 className="font-display-fa text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                راهنمای آموزشی مکمل و بهداشت کودک
              </h1>
              <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
                مرور کاربرد مکمل، دوز پیشنهادی، سقف ایمنی، تداخل‌ها و مراقبت‌های بهداشتی کودک
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border border-[#E5E0D5] bg-white px-3.5 text-xs font-bold text-[#122B2A] transition-colors hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>خانه</span>
          </button>
        </div>
      </div>

      {/* Step 1: Tabs + Age Filter + Search */}
      <section className="space-y-3.5 rounded-[22px] border border-[#E5E0D5] bg-white p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:bg-[#122226]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[#E1F3F0] px-2.5 py-1 text-[11px] font-extrabold text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
            گام ۱ از ۳ · انتخاب بخش، سن کودک و جست‌وجو
          </span>
          <span className="text-[11px] font-bold text-[#476260] dark:text-[#A4BEB9]">
            {toPersianDigits(filteredGuides.length)} راهنمای منطبق
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="بخش‌های مکمل و بهداشت">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'supplements'}
            onClick={() => setActiveTab('supplements')}
            className={`min-h-[48px] rounded-[14px] border text-xs font-extrabold transition-colors ${
              activeTab === 'supplements'
                ? 'border-[#0F5C58] bg-[#0F5C58] text-white dark:border-[#66DFD1] dark:bg-[#66DFD1] dark:text-[#0B1618]'
                : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
            }`}
          >
            مکمل‌های پایه کودک
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hygiene'}
            onClick={() => setActiveTab('hygiene')}
            className={`min-h-[48px] rounded-[14px] border text-xs font-extrabold transition-colors ${
              activeTab === 'hygiene'
                ? 'border-[#0F5C58] bg-[#0F5C58] text-white dark:border-[#66DFD1] dark:bg-[#66DFD1] dark:text-[#0B1618]'
                : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
            }`}
          >
            بهداشت، دهان، حمام و پوشک
          </button>
        </div>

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
                onClick={() => setAgeFilter(f.id)}
                className={`min-h-[40px] rounded-[14px] border px-3 text-xs font-bold ${
                  ageFilter === f.id
                    ? 'border-[#266B45] bg-[#E7F3E8] text-[#266B45] dark:border-[#7ED4A3] dark:bg-[#173224] dark:text-[#7ED4A3]'
                    : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-[#476260]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو: سیدرال، پدی‌لاکت، فیروز، ایروکس، هیدرودرم..."
              className="min-h-[44px] w-full rounded-[14px] border border-[#E5E0D5] bg-[#F1F7F5] pr-9 pl-3 text-xs dark:border-[#264148] dark:bg-[#192F34]"
            />
          </div>
        </div>

        {recommendedChildBracket ? (
          <div
            data-testid="supplements-child-age-banner"
            className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#BCDCE9] bg-[#E1F1F7]/65 px-3 py-2 text-xs dark:border-[#28536B] dark:bg-[#142E3D]"
          >
            <div className="min-w-0 font-semibold text-[#124C66] dark:text-[#D8F1FC]">
              <span>پرونده فعال: </span>
              <strong className="font-extrabold">{childDisplayName}</strong>
              <span> · {childAgeLabelFa}</span>
              {childWeightFa ? <span> · {toPersianDigits(childWeightFa)} کیلوگرم</span> : null}
            </div>
            <button
              type="button"
              data-testid="supplements-match-child-age-btn"
              onClick={() =>
                setAgeFilter(ageFilter === recommendedChildBracket ? 'ALL' : recommendedChildBracket)
              }
              className={`min-h-[38px] rounded-full border px-3 py-1 text-[11px] font-extrabold transition-colors ${
                ageFilter === recommendedChildBracket
                  ? 'border-[#0F5C58] bg-[#0F5C58] text-white dark:border-[#66DFD1] dark:bg-[#66DFD1] dark:text-[#0B1618]'
                  : 'border-[#0F5C58]/35 bg-white text-[#0F5C58] hover:bg-[#E1F3F0] dark:border-[#66DFD1]/35 dark:bg-[#192F34] dark:text-[#66DFD1]'
              }`}
            >
              {ageFilter === recommendedChildBracket
                ? `فیلتر فعال: متناسب با سن ${childDisplayName} (نمایش همه)`
                : `فیلتر متناسب با سن ${childDisplayName} (${careBracketLabelFa(recommendedChildBracket)})`}
            </button>
          </div>
        ) : null}
      </section>

      {/* Step 2: Unified Guide Cards + Iranian Formulations */}
      <section className="space-y-3" aria-labelledby="supplements-step2-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#FBF1DC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#74450A] dark:bg-[#332714] dark:text-[#F0C674]">
              گام ۲ از ۳ · راهنمای ۴بخشی و فرم‌های داروخانه ایران
            </span>
            <h2 id="supplements-step2-heading" className="font-display-fa mt-1 text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
              روی هر مورد بزنید تا کاربرد، دوز، سقف ایمنی، تداخل و برندهای ایرانی باز شود
            </h2>
          </div>
        </div>

        {filteredGuides.length === 0 ? (
          <div className="space-y-3 rounded-[20px] border border-[#E5E0D5] bg-white p-5 text-center dark:border-[#264148] dark:bg-[#122226]">
            <p className="text-sm font-bold text-[#122B2A] dark:text-[#F6F4EE]">
              موردی با این فیلتر سنی یا جست‌وجو پیدا نشد.
            </p>
            <button
              type="button"
              onClick={() => {
                setAgeFilter('ALL');
                setQuery('');
              }}
              className="min-h-[44px] rounded-[14px] bg-[#0F5C58] px-4 text-xs font-bold text-white dark:bg-[#66DFD1] dark:text-[#0B1618]"
            >
              {guide.photoPath ? (
                <img
                  src={guide.photoPath}
                  alt={guide.titleFa}
                  className="mano-product-photo aspect-[4/3] w-24 shrink-0 rounded-[14px] border border-[#E5E0D5] object-contain dark:border-[#264148]"
                />
              ) : null}
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="text-xs font-semibold text-[#266B45] dark:text-[#7ED4A3]">
                  {guide.ageGroupFa} · {guide.sourceLabelFa}
                </div>
                <h3 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">{guide.titleFa}</h3>
                <p className="text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">{guide.summaryFa}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {catalogCount > 0 ? (
                    <span className="inline-block rounded-[10px] bg-[#E1F3F0] px-2.5 py-1 text-[11px] font-bold text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
                      {toPersianDigits(catalogCount)} برند ایرانی + جدول ترکیبات
                    </span>
                  ) : null}
                  {guide.shortHighlightFa ? (
                    <span className="inline-block rounded-[10px] bg-[#E7F3E8] px-2.5 py-1 text-[11px] font-bold text-[#266B45] dark:bg-[#173224] dark:text-[#7ED4A3]">
                      {guide.shortHighlightFa}
                    </span>
                  ) : null}
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E1F3F0] px-2.5 py-1 text-[11px] font-bold text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
                <span>جدول ترکیبات</span>
                <ChevronLeft className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredGuides.map((guide) => {
              const catalogCount = getIranianCatalogForGuideId(guide.id)?.variants.length ?? 0;
              return (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => setSelectedGuide(guide)}
                  data-testid={`supplement-guide-${guide.id}`}
                  aria-haspopup="dialog"
                  className="group flex items-start justify-between gap-3.5 rounded-[20px] border border-[#E5E0D5] bg-white p-4 text-right shadow-[0_2px_12px_rgba(18,43,42,0.03)] transition-all hover:border-[#0F5C58]/55 hover:shadow-sm dark:border-[#264148] dark:bg-[#122226] dark:hover:border-[#66DFD1]/60"
                >
                  {guide.photoPath ? (
                    <img
                      src={guide.photoPath}
                      alt={guide.titleFa}
                      className="aspect-[4/3] w-24 shrink-0 rounded-[14px] border border-[#E5E0D5]/80 object-cover dark:border-[#264148]"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="text-[11px] font-bold text-[#266B45] dark:text-[#7ED4A3]">
                      {guide.ageGroupFa} · {guide.sourceLabelFa}
                    </div>
                    <h3 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">{guide.titleFa}</h3>
                    <p className="text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">{guide.summaryFa}</p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {catalogCount > 0 ? (
                        <span className="inline-block rounded-[8px] bg-[#E1F3F0] px-2.5 py-0.5 text-[11px] font-bold text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
                          {toPersianDigits(catalogCount)} برند ایرانی + جدول ترکیبات
                        </span>
                      ) : null}
                      {guide.shortHighlightFa ? (
                        <span className="inline-block rounded-[8px] bg-[#FBF9F4] px-2 py-0.5 text-[11px] font-semibold text-[#476260] dark:bg-[#192F34]/80 dark:text-[#A4BEB9]">
                          {guide.shortHighlightFa}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F1F7F5] px-2.5 py-1 text-[11px] font-bold text-[#0F5C58] transition-colors group-hover:bg-[#E1F3F0] dark:bg-[#192F34] dark:text-[#66DFD1]">
                    <span>جزئیات</span>
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Step 3: Interactive Iranian Brand Side-by-Side Comparator + Daily Routine */}
      <div className="space-y-3">
        <div className="px-1">
          <span className="inline-flex items-center rounded-full bg-[#E7F3E8] px-2.5 py-0.5 text-[11px] font-extrabold text-[#266B45] dark:bg-[#173224] dark:text-[#7ED4A3]">
            گام ۳ از ۳ · مقایسه کنارهم برندها و برنامه روزانه
          </span>
        </div>

        <IranianBrandComparator
          preferredCategoryId={compareCategoryId}
          preferredLeftVariantId={compareLeftVariantId}
          defaultHygiene={activeTab === 'hygiene'}
        />

        <VerifiedInfantFormulaGuideCard
          childAgeMonths={effectiveChildAgeMonths}
          childAliasFa={childDisplayName}
        />
      </div>

      {/* Daily Routine Progress Card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#E7F3E8] text-[#266B45] dark:bg-[#173224] dark:text-[#7ED4A3]">
            <ListChecks className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
              چک‌لیست روزانه مکمل و بهداشت کودک
            </h2>
            <p className="text-xs text-[#476260] dark:text-[#A4BEB9]">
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
            className="min-h-[48px] rounded-[14px] bg-[#0F5C58] px-4 text-xs font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
          >
            تیک زدن برنامه امروز
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'ask-pharmacist', initialTopic: activeTab === 'supplements' ? 'supplement' : 'skin' })}
            className="min-h-[48px] rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] px-4 text-xs font-bold text-[#122B2A] hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
          >
            پرسش از داروساز
          </button>
        </div>
      </section>

      {import.meta.env.VITE_MANO_CATALOG_REVIEW === 'true' && (
        <CatalogIntakeReview childAgeMonths={effectiveChildAgeMonths} childAliasFa={childDisplayName} />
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
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1618]/70 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-xl space-y-3.5 overflow-y-auto overscroll-contain rounded-[22px] border border-[#E5E0D5] bg-white p-5 shadow-xl outline-none dark:border-[#264148] dark:bg-[#122226] sm:p-6"
        >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 break-words">
                <span className="text-xs font-bold text-[#266B45] dark:text-[#7ED4A3]">
                  {selectedGuide.categoryFa} · {selectedGuide.ageGroupFa}
                </span>
                <h2 ref={guideTitleRef} tabIndex={-1} className="font-display-fa mt-1 text-lg font-extrabold text-[#122B2A] outline-none dark:text-[#F6F4EE]">
                  {selectedGuide.titleFa}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGuide(null)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] text-[#476260] hover:bg-[#F1F7F5] dark:text-[#A4BEB9] dark:hover:bg-[#192F34]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedGuide.photoPath ? (
              <img
                src={selectedGuide.photoPath}
                alt={selectedGuide.titleFa}
                className="mano-product-photo h-36 w-full rounded-[16px] border border-[#E5E0D5] object-contain dark:border-[#264148]"
              />
            ) : null}

            {selectedGuide.indicationFa ? (
              <div className="rounded-[14px] border border-[#E5E0D5] bg-[#F1F7F5] p-3.5 dark:border-[#264148] dark:bg-[#192F34]">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
                  <Info className="h-4 w-4 shrink-0" />
                  <span>{selectedGuide.indicationTitleFa ?? 'کاربرد مکمل'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#122B2A] dark:text-[#F6F4EE]">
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
              <div className="rounded-[14px] border border-[#BCDCE9] bg-[#E1F1F7]/75 p-3.5 dark:border-[#28536B] dark:bg-[#142E3D]">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#165E7D] dark:text-[#75C9EE]">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>دوز مرجع پیشنهادی</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#122B2A] dark:text-[#D8F1FC]">
                  {selectedGuide.recommendedDosageFa}
                </p>
              </div>
            ) : null}

            {selectedGuide.maxDoseFa ? (
              <div className="rounded-[14px] border border-[#EAD19E] bg-[#FBF1DC] p-3.5 dark:border-[#5C4624] dark:bg-[#332714]">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#74450A] dark:text-[#F0C674]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{selectedGuide.maxDoseTitleFa ?? 'دوز ماکسیمم مجاز روزانه'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#74450A] dark:text-[#F8E3B8]">
                  {selectedGuide.maxDoseFa}
                </p>
              </div>
            ) : null}

            {selectedGuide.commonInteractionsFa ? (
              <div className="rounded-[14px] border border-[#F2C9BE] bg-[#FCECE7] p-3.5 dark:border-[#6B3934] dark:bg-[#3A201E]">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#B84231] dark:text-[#F49586]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{selectedGuide.commonInteractionsTitleFa ?? 'تداخل رایج دارویی و غذایی'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#8E2B1E] dark:text-[#FCECE7]">
                  {selectedGuide.commonInteractionsFa}
                </p>
              </div>
            ) : null}

            <div className="rounded-[14px] bg-[#F1F7F5] p-4 dark:bg-[#192F34]">
              <h3 className="text-xs font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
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

            <div className="flex items-start gap-2 rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 text-xs leading-6 dark:border-[#264148] dark:bg-[#192F34]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#945B10] dark:text-[#F0C674]" />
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
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#0F5C58] px-4 text-xs font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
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
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1618]/70 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto overscroll-contain rounded-[22px] border border-[#E5E0D5] bg-white p-5 shadow-xl outline-none dark:border-[#264148] dark:bg-[#122226] sm:p-6"
        >
            <div className="flex items-center justify-between gap-2">
              <h3 ref={checklistTitleRef} tabIndex={-1} className="font-display-fa min-w-0 break-words text-base font-extrabold text-[#122B2A] outline-none dark:text-[#F6F4EE]">
                روتین روزانه مکمل و بهداشت
              </h3>
              <button
                type="button"
                onClick={() => setChecklistModalOpen(false)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] text-[#476260]"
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
                        ? 'border-[#C4E0C7] bg-[#E7F3E8] text-[#266B45] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#7ED4A3]'
                        : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleHygieneItem(item.id)}
                      className="h-5 w-5 accent-[#0F5C58]"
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
              className="min-h-[48px] w-full rounded-[14px] bg-[#0F5C58] text-xs font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
            >
              تایید و بستن
            </button>
        </AccessibleDialog>
      ) : null}
    </div>
  );
};
