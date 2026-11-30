import { privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useState } from 'react';
import {
  ArrowLeft, Baby, Calculator, ChevronDown, Moon, Search, Sparkles, Stethoscope, Sun,
} from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { initialAgeMonthsFromProfile } from '../domain/liquidDoseVisualizerEngine.ts';
import { getTreatmentSlotCounts } from '../domain/treatmentPlan.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { FEATURES, FEATURE_GROUPS, type FeatureId } from '../navigation/featureCatalog.ts';
import { RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS } from '../data/supplementsHygiene.ts';
import { FEATURE_ICONS } from '../components/featureIcons.ts';
import { FeverDoseTimelineCard } from '../components/FeverDoseTimelineCard.tsx';
import { NonDrugFeverCareSheet } from '../components/NonDrugFeverCareSheet.tsx';

const DAILY_FEATURE_IDS: readonly FeatureId[] = ['growth', 'vaccines', 'treatment-plan', 'syrup-scanner'];
const VISIBLE_FEATURE_IDS = new Set<FeatureId>(['symptoms', 'fever-dose', 'my-child', ...DAILY_FEATURE_IDS]);
const GUIDE_GROUPS = FEATURE_GROUPS.map((group) => ({
  ...group,
  featureIds: group.featureIds.filter((id) => !VISIBLE_FEATURE_IDS.has(id)),
})).filter((group) => group.featureIds.length > 0);

const SUPPLEMENT_HIGHLIGHTS = RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS.filter((p) => p.group === 'supplements' && p.photoPath);

export const HomeScreen: React.FC = () => {
  const {
    navigate, theme, toggleTheme, childProfile, vaccineBirthDateEpochMs,
    treatmentPlan, vaccineSummary, setSearchOpen,
  } = useMano();
  const [comfortSheetOpen, setComfortSheetOpen] = useState(false);
  const slotCounts = getTreatmentSlotCounts(treatmentPlan);
  const knownAgeMonths = initialAgeMonthsFromProfile(childProfile, vaccineBirthDateEpochMs);
  const ageLabel = knownAgeMonths === null ? 'سن کودک ثبت نشده است' : `${toPersianDigits(knownAgeMonths)} ماه`;
  const profileHasDetails = knownAgeMonths !== null || Boolean(childProfile.weightKgText.trim()) || Boolean(childProfile.allergiesFa.trim());

  const renderFeature = (id: FeatureId) => {
    const feature = FEATURES[id];
    const Icon = FEATURE_ICONS[feature.iconKey];
    return (
      <button
        key={id}
        type="button"
        onClick={() => navigate(feature.route)}
        data-testid={`home-tool-${id}`}
        className="group flex min-h-[92px] items-start gap-3 rounded-[18px] border border-[#E3DFD3] bg-white p-3.5 text-right transition-colors hover:border-[#426B59] hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:bg-[#172728] dark:hover:border-[#A7E1DF] dark:hover:bg-[#1F3436]"
      >
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#DCE8DF]/80 text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]">
          <Icon aria-hidden="true" className="h-4 w-4" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-bold leading-6 text-[#243D35] dark:text-[#F8F7F2]">{feature.labelFa}</span>
          <span className="mt-1 block text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">{feature.descriptionFa}</span>
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-5" data-testid="home-screen">
      <section
        aria-labelledby="home-heading"
        className="space-y-4 rounded-[20px] border border-[#E3DFD3] bg-gradient-to-br from-white via-[#F8F7F2] to-[#DCEFF0]/70 p-4 shadow-[0_6px_24px_rgba(36,61,53,0.04)] sm:p-6 dark:border-[#2A4244] dark:from-[#172728] dark:via-[#172728] dark:to-[#1F3436]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E3DFD3] bg-[#DCE8DF]/75 px-3 py-1 text-xs font-bold text-[#426B59] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#A7E1DF]">
            همراه سلامت کودک و خانواده
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              data-testid="home-search-btn"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border border-[#E3DFD3] bg-white px-3 text-xs font-bold text-[#243D35] hover:border-[#426B59] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#F8F7F2]"
            >
              <Search aria-hidden="true" className="h-4 w-4 text-[#426B59] dark:text-[#A7E1DF]" />
              <span>جست‌وجو</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              data-testid="home-theme-toggle-btn"
              aria-label={theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border border-[#E3DFD3] bg-white px-3 text-xs font-bold text-[#243D35] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#F8F7F2]"
            >
              {theme === 'dark' ? <Sun aria-hidden="true" className="h-4 w-4 text-[#E0C997]" /> : <Moon aria-hidden="true" className="h-4 w-4 text-[#426B59]" />}
              <span>{theme === 'dark' ? 'روشن' : 'تیره'}</span>
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div className="min-w-0 flex-1 basis-48 space-y-2">
            <h1 id="home-heading" className="text-balance text-xl font-extrabold leading-8 text-[#243D35] sm:text-3xl sm:leading-10 dark:text-[#F8F7F2]">
              برای مراقبت امروز، از کجا شروع کنیم؟
            </h1>
            <p className="text-sm leading-6 text-[#52675D] dark:text-[#B2C2BC]">راهنما را بخوانید و ثبت‌های روزانه را در همین دستگاه مرور کنید.</p>
          </div>
          <img
            src="/assets/images/img_mano_hero_clean.png"
            alt=""
            className="h-20 w-20 shrink-0 rounded-[18px] border border-[#E3DFD3]/80 bg-[#DCEFF0]/70 object-contain p-1 sm:h-28 sm:w-28 dark:border-[#2A4244] dark:bg-[#1F3436]"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => navigate(FEATURES.symptoms.route)}
            data-testid="home-cta-symptoms"
            className="flex min-h-[54px] items-center gap-3 rounded-[14px] bg-[#426B59] px-4 py-3 text-right text-sm font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
          >
            <Stethoscope aria-hidden="true" className="h-5 w-5 shrink-0" />
            <span className="flex-1">{FEATURES.symptoms.labelFa}</span>
            <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => navigate(FEATURES['fever-dose'].route)}
            data-testid="home-cta-fever-dose"
            className="flex min-h-[54px] items-center gap-3 rounded-[14px] border border-[#E3DFD3] bg-[#EDF4EF] px-4 py-3 text-right text-sm font-bold text-[#243D35] hover:border-[#426B59] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#F8F7F2]"
          >
            <Calculator aria-hidden="true" className="h-5 w-5 shrink-0 text-[#426B59] dark:text-[#A7E1DF]" />
            <span className="flex-1">{FEATURES['fever-dose'].labelFa}</span>
            <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </section>

      <button
        type="button"
        onClick={() => navigate(FEATURES['my-child'].route)}
        data-testid="home-child-profile-btn"
        className="flex min-h-[76px] w-full flex-wrap items-center gap-3 rounded-[18px] border border-[#E3DFD3] bg-white px-4 py-3 text-right hover:border-[#426B59] dark:border-[#2A4244] dark:bg-[#172728]"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#DCE8DF] text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]">
          <Baby aria-hidden="true" className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1 basis-36 space-y-1">
          <span className="block break-words text-sm font-bold text-[#243D35] dark:text-[#F8F7F2]">{profileHasDetails ? childProfile.aliasFa : 'پرونده آموزشی کودک'}</span>
          <span data-testid="home-child-age" className="block text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">
            {ageLabel}{childProfile.weightKgText.trim() ? ` · ${toPersianDigits(childProfile.weightKgText.trim())} کیلوگرم` : ''}
          </span>
        </span>
        <span className="rounded-full bg-[#DCE8DF]/75 px-3 py-1 text-xs font-bold text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]">{profileHasDetails ? 'ویرایش' : 'ثبت مشخصات'}</span>
        <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[#426B59] dark:text-[#A7E1DF]" />
      </button>

      {privateCareEnabled && (
        <button type="button" onClick={() => navigate({ name: 'care-cards' })}
          className="block min-h-[48px] text-sm font-bold text-[#426B59] underline dark:text-[#A7E1DF]">
          ادامهٔ مراقبت داروخانه
        </button>
      )}

      <section aria-labelledby="home-daily-tools-heading" className="space-y-3">
        <h2 id="home-daily-tools-heading" className="text-base font-extrabold">ابزارهای روزانه</h2>
        <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 lg:grid-cols-4">{DAILY_FEATURE_IDS.map(renderFeature)}</div>
      </section>

      <section aria-labelledby="home-records-heading" className="space-y-3 rounded-[18px] border border-[#E3DFD3] bg-white p-4 sm:p-5 dark:border-[#2A4244] dark:bg-[#172728]">
        <h2 id="home-records-heading" className="text-base font-extrabold">ثبت‌های امروز</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1 rounded-[14px] bg-[#F8F7F2] p-3.5 dark:bg-[#1F3436]">
            <h3 className="text-sm font-bold">{FEATURES['treatment-plan'].labelFa}</h3>
            <p className="text-xs leading-6 text-[#52675D] dark:text-[#B2C2BC]">
              {slotCounts.totalDailySlots > 0
                ? `${toPersianDigits(slotCounts.completedTodaySlots)} از ${toPersianDigits(slotCounts.totalDailySlots)} نوبت امروز ثبت شده`
                : 'هنوز برنامه‌ای ثبت نشده است.'}
            </p>
          </div>
          <div className="space-y-1 rounded-[14px] bg-[#F8F7F2] p-3.5 dark:bg-[#1F3436]">
            <h3 className="text-sm font-bold">{FEATURES.vaccines.labelFa}</h3>
            <p data-testid="home-vaccine-next-summary" className="text-xs leading-6 text-[#52675D] dark:text-[#B2C2BC]">
              {vaccineBirthDateEpochMs === null
                ? 'تاریخ تولد کودک را برای زمان‌بندی واکسن‌ها ثبت کنید.'
                : vaccineSummary.nextUpcoming
                  ? `موعد بعدی: ${vaccineSummary.nextUpcoming.definition.titleFa}`
                  : 'در جدول فعلی نوبت آینده‌ای نمایش داده نمی‌شود.'}
            </p>
          </div>
        </div>
      </section>

      <FeverDoseTimelineCard compact />

      <section
        aria-labelledby="home-supplements-heading"
        data-testid="home-supplements-card"
        className="space-y-3 rounded-[18px] border border-[#E3DFD3] bg-white p-4 sm:p-5 dark:border-[#2A4244] dark:bg-[#172728]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#DCE8DF] text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]">
              <Sparkles aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <h2 id="home-supplements-heading" className="text-sm font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
                مکمل‌های پرمصرف و بهداشت کودک
              </h2>
              <p className="text-xs text-[#52675D] dark:text-[#B2C2BC]">
                کاربرد، دوز پیشنهادی، سقف ایمنی روزانه و تداخل‌های رایج
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'supplements-hygiene' })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] bg-[#DCE8DF] px-3.5 text-xs font-bold text-[#426B59] hover:bg-[#BEDAC9]/60 dark:bg-[#1F3436] dark:text-[#A7E1DF]"
          >
            <span>اطلاعات بیشتر</span>
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {SUPPLEMENT_HIGHLIGHTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate({ name: 'supplements-hygiene' })}
              className="flex items-center gap-2.5 rounded-[14px] border border-[#E3DFD3] bg-[#F8F7F2] p-2.5 text-right transition-colors hover:border-[#426B59] hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:bg-[#1F3436]/75 dark:hover:border-[#A7E1DF]"
            >
              {item.photoPath ? (
                <img
                  src={item.photoPath}
                  alt={item.titleFa}
                  className="h-11 w-11 shrink-0 rounded-[10px] border border-[#E3DFD3] object-cover dark:border-[#2A4244]"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-[#243D35] dark:text-[#F8F7F2]">{item.categoryTagFa}</div>
                <div className="truncate text-[11px] text-[#52675D] dark:text-[#B2C2BC]">{item.ageHintFa}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="home-guides-heading" className="space-y-3">
        <div>
          <h2 id="home-guides-heading" className="text-base font-extrabold">راهنماهای بیشتر</h2>
          <p className="mt-1 text-xs leading-6 text-[#52675D] dark:text-[#B2C2BC]">برای دیدن ابزارهای هر بخش، عنوان آن را باز کنید.</p>
        </div>
        {GUIDE_GROUPS.map((group) => (
          <details key={group.id} data-testid={`home-guide-group-${group.id}`} className="group rounded-[18px] border border-[#E3DFD3] bg-white dark:border-[#2A4244] dark:bg-[#172728]">
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 rounded-[18px] px-4 py-3 text-sm font-bold marker:content-none [&::-webkit-details-marker]:hidden">
              <span>{group.titleFa}</span>
              <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-[#52675D] transition-transform group-open:rotate-180 dark:text-[#B2C2BC]" />
            </summary>
            <div className="grid gap-2 px-3 pb-3 sm:grid-cols-2">{group.featureIds.map(renderFeature)}</div>
          </details>
        ))}
        <button
          type="button"
          onClick={() => setComfortSheetOpen(true)}
          data-testid="home-fever-comfort-btn"
          className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[18px] border border-[#E3DFD3] bg-[#EDF4EF] px-4 py-3 text-right text-sm font-bold text-[#426B59] hover:border-[#426B59] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#A7E1DF]"
        >
          <span>مراقبت غیردارویی تب</span>
          <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
        </button>
      </section>
      <NonDrugFeverCareSheet open={comfortSheetOpen} onClose={() => setComfortSheetOpen(false)} />
    </div>
  );
};
