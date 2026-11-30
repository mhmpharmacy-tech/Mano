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
import { SupplementsHygieneRecommendedCard } from '../components/SupplementsHygieneRecommendedCard.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { AccessibleDialog } from '../components/AccessibleDialog.tsx';

type AgeFilter = 'ALL' | '0_6m' | '6_24m' | '2_6y';

export const SupplementsHygieneScreen: React.FC<{ initialTab?: 'supplements' | 'hygiene' }> = ({
  initialTab = 'supplements',
}) => {
  const { checkedHygieneIds, toggleHygieneItem, navigate } = useMano();
  const [activeTab, setActiveTab] = useState<'supplements' | 'hygiene'>(initialTab);
  const [ageFilter, setAgeFilter] = useState<AgeFilter>('ALL');
  const [query, setQuery] = useState('');
  const [selectedGuide, setSelectedGuide] = useState<SupplementOrHygieneGuide | null>(null);
  const [checklistModalOpen, setChecklistModalOpen] = useState(false);
  const guideTitleRef = useRef<HTMLHeadingElement>(null);
  const checklistTitleRef = useRef<HTMLHeadingElement>(null);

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
      ]) > 0;
    });
  }, [activeTab, ageFilter, query]);

  const completedCount = DAILY_HYGIENE_CHECKLIST.filter((c) => checkedHygieneIds.includes(c.id)).length;

  return (
    <div className="space-y-6" data-testid="supplements-hygiene-screen">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
            راهنمای آموزشی مکمل و بهداشت کودک
          </h1>
          <p className="mt-1 text-xs text-[#52675D] dark:text-[#B2C2BC]">
            مرور کاربرد مکمل، دوز پیشنهادی، سقف ایمنی، تداخل‌ها و مراقبت‌های بهداشتی کودک
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border border-[#E3DFD3] bg-white px-3 text-xs font-bold dark:border-[#2A4244] dark:bg-[#172728]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      {/* Daily Routine Progress Card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-[#E3DFD3] bg-white p-5 dark:border-[#2A4244] dark:bg-[#172728]">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#DCE8DF] text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]">
            <ListChecks className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
              چک‌لیست روزانه مکمل و بهداشت کودک
            </h2>
            <p className="text-xs text-[#52675D] dark:text-[#B2C2BC]">
              انجام‌شده: {toPersianDigits(completedCount)} از {toPersianDigits(DAILY_HYGIENE_CHECKLIST.length)} مورد روزانه
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setChecklistModalOpen(true)}
          data-testid="supplements-open-checklist-btn"
          aria-haspopup="dialog"
          className="min-h-[48px] rounded-[14px] bg-[#426B59] px-4 text-xs font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
        >
          تیک زدن برنامه امروز
        </button>
      </section>

      {/* Tabs + Age Filter + Search */}
      <section className="space-y-3 rounded-[18px] border border-[#E3DFD3] bg-white p-5 dark:border-[#2A4244] dark:bg-[#172728]">
        <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="بخش‌های مکمل و بهداشت">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'supplements'}
            onClick={() => setActiveTab('supplements')}
            className={`min-h-[48px] rounded-[14px] border text-xs font-extrabold transition-colors ${
              activeTab === 'supplements'
                ? 'border-[#426B59] bg-[#426B59] text-white dark:border-[#A7E1DF] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]'
                : 'border-[#E3DFD3] bg-[#EDF4EF] text-[#52675D] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#B2C2BC]'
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
                ? 'border-[#426B59] bg-[#426B59] text-white dark:border-[#A7E1DF] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]'
                : 'border-[#E3DFD3] bg-[#EDF4EF] text-[#52675D] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#B2C2BC]'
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
                    ? 'border-[#426B59] bg-[#DCE8DF] text-[#426B59] dark:border-[#A7E1DF] dark:bg-[#1F3436] dark:text-[#A7E1DF]'
                    : 'border-[#E3DFD3] bg-[#EDF4EF] text-[#52675D] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#B2C2BC]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-[#52675D]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو: آهن، ویتامین، مسواک..."
              className="min-h-[44px] w-full rounded-[14px] border border-[#E3DFD3] bg-[#EDF4EF] pr-9 pl-3 text-xs dark:border-[#2A4244] dark:bg-[#1F3436]"
            />
          </div>
        </div>
      </section>

      {/* Guides Grid */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filteredGuides.map((guide) => (
          <button
            key={guide.id}
            type="button"
            onClick={() => setSelectedGuide(guide)}
            data-testid={`supplement-guide-${guide.id}`}
            aria-haspopup="dialog"
            className="flex items-start justify-between gap-3 rounded-[18px] border border-[#E3DFD3] bg-white p-4 text-right transition-colors hover:border-[#426B59] dark:border-[#2A4244] dark:bg-[#172728] dark:hover:border-[#A7E1DF]"
          >
            {guide.photoPath ? (
              <img
                src={guide.photoPath}
                alt={guide.titleFa}
                className="h-16 w-16 shrink-0 rounded-[14px] border border-[#E3DFD3] object-cover dark:border-[#2A4244]"
              />
            ) : null}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="text-xs font-semibold text-[#426B59] dark:text-[#A7E1DF]">
                {guide.ageGroupFa} · {guide.sourceLabelFa}
              </div>
              <h3 className="text-base font-extrabold text-[#243D35] dark:text-[#F8F7F2]">{guide.titleFa}</h3>
              <p className="text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">{guide.summaryFa}</p>
              {guide.shortHighlightFa ? (
                <div className="inline-block rounded-[10px] bg-[#EDF4EF] px-2.5 py-1 text-[11px] font-bold text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]">
                  {guide.shortHighlightFa}
                </div>
              ) : null}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#DCE8DF]/80 px-2.5 py-1 text-[11px] font-bold text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]">
              <span>اطلاعات بیشتر</span>
              <ChevronLeft className="h-3.5 w-3.5" />
            </span>
          </button>
        ))}
      </section>

      {/* Non-commercial Recommended Categories */}
      <SupplementsHygieneRecommendedCard
        onAskPharmacist={(cat) => navigate({ name: 'ask-pharmacist', initialTopic: cat })}
      />

      {/* Guide Detail Modal */}
      {selectedGuide ? (
        <AccessibleDialog
          id="mano-supplement-guide-dialog"
          label={selectedGuide.titleFa}
          initialFocusRef={guideTitleRef}
          fallbackFocusId="mano-main-content"
          onClose={() => setSelectedGuide(null)}
          closeOnBackdrop
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B1C]/70 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-xl space-y-3.5 overflow-y-auto overscroll-contain rounded-[18px] border border-[#E3DFD3] bg-white p-5 outline-none dark:border-[#2A4244] dark:bg-[#172728] sm:p-6"
        >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 break-words">
                <span className="text-xs font-bold text-[#426B59] dark:text-[#A7E1DF]">
                  {selectedGuide.categoryFa} · {selectedGuide.ageGroupFa}
                </span>
                <h2 ref={guideTitleRef} tabIndex={-1} className="mt-1 text-lg font-extrabold text-[#243D35] outline-none dark:text-[#F8F7F2]">
                  {selectedGuide.titleFa}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGuide(null)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] text-[#52675D] hover:bg-[#EDF4EF] dark:hover:bg-[#1F3436]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedGuide.photoPath ? (
              <img
                src={selectedGuide.photoPath}
                alt={selectedGuide.titleFa}
                className="h-36 w-full rounded-[16px] border border-[#E3DFD3] object-cover dark:border-[#2A4244]"
              />
            ) : null}

            {selectedGuide.indicationFa ? (
              <div className="rounded-[14px] border border-[#E3DFD3] bg-[#EDF4EF] p-3.5 dark:border-[#2A4244] dark:bg-[#1F3436]">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#426B59] dark:text-[#A7E1DF]">
                  <Info className="h-4 w-4 shrink-0" />
                  <span>{selectedGuide.indicationTitleFa ?? 'کاربرد مکمل'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#243D35] dark:text-[#F8F7F2]">
                  {selectedGuide.indicationFa}
                </p>
              </div>
            ) : null}

            {selectedGuide.recommendedDosageFa ? (
              <div className="rounded-[14px] border border-[#B8D2E3] bg-[#DCEFF0]/65 p-3.5 dark:border-[#2A4244] dark:bg-[#1A3142]">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2A587D] dark:text-[#7CC6EE]">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>دوز مرجع پیشنهادی</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#243D35] dark:text-[#D8EEFA]">
                  {selectedGuide.recommendedDosageFa}
                </p>
              </div>
            ) : null}

            {selectedGuide.maxDoseFa ? (
              <div className="rounded-[14px] border border-[#EEDBBE] bg-[#FDF5E6] p-3.5 dark:border-[#5A4929] dark:bg-[#332917]">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#8A530B] dark:text-[#E0C997]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{selectedGuide.maxDoseTitleFa ?? 'دوز ماکسیمم مجاز روزانه'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#6A4008] dark:text-[#F4DFB8]">
                  {selectedGuide.maxDoseFa}
                </p>
              </div>
            ) : null}

            {selectedGuide.commonInteractionsFa ? (
              <div className="rounded-[14px] border border-[#EABAC0] bg-[#FDECEE] p-3.5 dark:border-[#72443B] dark:bg-[#4A1D22]">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#B93838] dark:text-[#F28B95]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{selectedGuide.commonInteractionsTitleFa ?? 'تداخل رایج دارویی و غذایی'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#6B1D1D] dark:text-[#FDECEE]">
                  {selectedGuide.commonInteractionsFa}
                </p>
              </div>
            ) : null}

            <div className="rounded-[14px] bg-[#EDF4EF] p-4 dark:bg-[#1F3436]">
              <h3 className="text-xs font-extrabold text-[#426B59] dark:text-[#A7E1DF]">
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

            <div className="flex items-start gap-2 rounded-[14px] border border-[#E3DFD3] bg-[#F8F7F2] p-3.5 text-xs leading-6 dark:border-[#2A4244] dark:bg-[#1F3436]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#A36B19]" />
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
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#426B59] px-4 text-xs font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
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
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B1C]/70 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto overscroll-contain rounded-[18px] border border-[#E3DFD3] bg-white p-5 outline-none dark:border-[#2A4244] dark:bg-[#172728] sm:p-6"
        >
            <div className="flex items-center justify-between gap-2">
              <h3 ref={checklistTitleRef} tabIndex={-1} className="min-w-0 break-words text-base font-extrabold text-[#243D35] outline-none dark:text-[#F8F7F2]">
                روتین روزانه مکمل و بهداشت
              </h3>
              <button
                type="button"
                onClick={() => setChecklistModalOpen(false)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] text-[#52675D]"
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
                        ? 'border-[#BEDAC9] bg-[#EDF4EF] text-[#426B59] dark:border-[#366852] dark:bg-[#1C382B] dark:text-[#84C4A8]'
                        : 'border-[#E3DFD3] bg-[#EDF4EF] text-[#243D35] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#F8F7F2]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleHygieneItem(item.id)}
                      className="h-5 w-5 accent-[#426B59]"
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
              className="min-h-[48px] w-full rounded-[14px] bg-[#426B59] text-xs font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
            >
              تایید و بستن
            </button>
        </AccessibleDialog>
      ) : null}
    </div>
  );
};
