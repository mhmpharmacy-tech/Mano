import { AtlasDisclosure } from '../components/AtlasDisclosure.tsx';
import { ScopedPackageGallery } from '../components/ScopedPackageGallery.tsx';
import {ComplementaryFoodGuide} from '../components/FamilyCareIntake.tsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Baby, Loader2, ShieldAlert, Sparkles, Utensils, XCircle } from 'lucide-react';
import { resolveClinicalAge } from '../domain/clinicalAge.ts';
import { parseClinicalDecimal } from '../domain/clinicalNumberInput.ts';
import { buildChildContextSummaryFa } from '../domain/promptBuilders.ts';
import type { GatewayResponseMeta } from '../domain/aiGatewayContracts.ts';
import {
  ApiClientError,
  isRequestCancelledError,
  requestNutritionPlan,
} from '../api/geminiClient.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { GatewayMetaBanner } from '../components/GatewayMetaBanner.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import {
  FoodSupplementsHubSection,
  InfantFormulaHubAndComparatorSection,
} from '../components/CategoryScienceAndHubSections.tsx';

const NO_ALLERGY_TOKENS = new Set([
  '',
  'ندارد',
  'ثبت نشده',
  'موردی ثبت نشده',
  'هیچ',
  'ندارد/ثبت نشده',
  'خیر',
  'none',
]);

export const NutritionAdvisorScreen: React.FC = () => {
  const { childProfile, vaccineBirthDateEpochMs, nutritionPlans, saveNutritionPlan, navigate } =
    useMano();

  const ageResolution = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  const [ageMonthsText, setAgeMonthsText] = useState(() =>
    ageResolution.ageMonths === null ? '' : String(ageResolution.ageMonths),
  );
  const ageMonths = parseClinicalDecimal(ageMonthsText);
  const [weightKg, setWeightKg] = useState(childProfile.weightKgText || '');
  const [allergiesFa, setAllergiesFa] = useState(childProfile.allergiesFa || '');
  const [dietGoalFa, setDietGoalFa] = useState('برنامه غذایی متعادل و متنوع برای رشد سالم');

  const [nutritionSection, setNutritionSection] = useState<'planner' | 'formula' | 'food_cereal'>('planner');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gatewayMeta, setGatewayMeta] = useState<GatewayResponseMeta | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const isProfileAgeBlocked = ageResolution.status === 'conflict' || ageResolution.status === 'invalid';
  const hasValidAge = ageMonths !== null && ageMonths >= 0 && ageMonths <= 144;
  const isUnder6Months = hasValidAge && ageMonths < 6;
  const hasRecordedAllergy = !NO_ALLERGY_TOKENS.has(allergiesFa.trim().toLowerCase());
  const isBlocked = isProfileAgeBlocked || !hasValidAge || isUnder6Months || hasRecordedAllergy;

  const activePlan = useMemo(
    () => isBlocked ? null : nutritionPlans.find((plan) => plan.ageMonthsSnapshot === ageMonths) ?? null,
    [isBlocked, nutritionPlans, ageMonths],
  );

  const resetRequest = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setErrorMsg(null);
    setGatewayMeta(null);
    setPolicyError(null);
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setErrorMsg('درخواست راهنمای آموزشی تغذیه توسط کاربر لغو شد.');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBlocked || ageMonths === null) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    setPolicyError(null);
    setGatewayMeta(null);
    try {
      const result = await requestNutritionPlan({
        ageMonths,
        weightKg: weightKg.trim(),
        allergiesFa: allergiesFa.trim(),
        dietGoalFa: dietGoalFa.trim(),
        childContextSummaryFa: buildChildContextSummaryFa({
          ...childProfile,
          ageMonthsExact: ageMonths,
          weightKgText: weightKg.trim(),
          allergiesFa: allergiesFa.trim(),
        }),
        signal: controller.signal,
      });
      if (controller.signal.aborted || abortRef.current !== controller) return;
      saveNutritionPlan(result.plan);
      setGatewayMeta(result.meta);
      setPolicyError(result.policyError ?? null);
    } catch (err) {
      if (abortRef.current !== controller) return;
      if (isRequestCancelledError(err)) {
        setErrorMsg('درخواست توسط کاربر لغو شد.');
      } else {
        setErrorMsg(err instanceof ApiClientError || err instanceof Error ? err.message : 'خطا در تولید نمونه‌های آموزشی تغذیه.');
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  };

  return (
    <div className="mano-sheet" data-testid="nutrition-screen">
      <ManoPageHeader
        accentTone="olive"
        eyebrowFa="تغذیه ایمن و متناسب با سن"
        titleFa="راهنمای آموزشی تغذیه بومی کودک"
        descriptionFa="برنامه غذایی ۶ ماه به بالا همراه با راهنما و مقایسه شیرخشک‌ها و مکمل‌های غذایی (سرلاک و گین‌آپ)"
        variant="sheet"
        onBackHome={() => navigate({ name: 'home' })}
      />

      <div
        className="mano-sheet-section grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2"
        role="tablist"
        aria-label="بخش‌های تغذیه کودک"
        data-testid="nutrition-section-tabs"
      >
        <button
          type="button"
          role="tab"
          data-testid="nutrition-tab-planner"
          aria-selected={nutritionSection === 'planner'}
          onClick={() => setNutritionSection('planner')}
          className={`inline-flex min-h-[48px] min-w-0 items-center justify-center gap-2 rounded-[14px] border px-3 py-2 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
            nutritionSection === 'planner'
              ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
          }`}
        >
          <Utensils className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>برنامه تغذیه</span>
        </button>
        <button
          type="button"
          role="tab"
          data-testid="nutrition-tab-formula"
          aria-selected={nutritionSection === 'formula'}
          onClick={() => setNutritionSection('formula')}
          className={`inline-flex min-h-[48px] min-w-0 items-center justify-center gap-2 rounded-[14px] border px-3 py-2 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
            nutritionSection === 'formula'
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
          data-testid="nutrition-tab-food-cereal"
          aria-selected={nutritionSection === 'food_cereal'}
          onClick={() => setNutritionSection('food_cereal')}
          className={`inline-flex min-h-[48px] min-w-0 items-center justify-center gap-2 rounded-[14px] border px-3 py-2 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
            nutritionSection === 'food_cereal'
              ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
          }`}
        >
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>سرلاک و گین‌آپ</span>
        </button>
      </div>

      {nutritionSection === 'planner' && <nav className="mano-sheet-section" aria-label="راهنمای خانواده درباره مکمل">
        <a href="#/faq?guide=nutrition" className="mano-btn-outline min-h-[44px]" data-testid="nutrition-family-guide">آیا کودک به مکمل نیاز دارد؟</a>
      </nav>}
      {nutritionSection === 'formula' ? (
        <section className="mano-sheet-section">
          <InfantFormulaHubAndComparatorSection
            embedded
            childAgeMonths={hasValidAge ? ageMonths : null}
            childAliasFa={childProfile.aliasFa?.trim() || 'کودک'}
            onAskPharmacist={() => navigate({ name: 'ask-pharmacist', initialTopic: 'supplement' })}
          />
          <ScopedPackageGallery title="تصاویر بسته‌بندی شیر خشک" categories={['formula', 'special_formula']} />
        </section>
      ) : nutritionSection === 'food_cereal' ? (
        <section className="mano-sheet-section">
          <FoodSupplementsHubSection
            embedded
            childAgeMonths={hasValidAge ? ageMonths : null}
            onAskPharmacist={() => navigate({ name: 'ask-pharmacist', initialTopic: 'supplement' })}
          />
          <ScopedPackageGallery title="تصاویر بسته‌بندی غذا و غلات کودک" categories={['food', 'special_nutrition', 'appetite_growth']} />
        </section>
      ) : (
        <>
          <ComplementaryFoodGuide embedded />

          <form
            onSubmit={handleGenerate}
            className="mano-sheet-section mano-sheet-band-warm space-y-4"
          >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="nutrition-age-input" className="block text-xs font-bold">سن کودک (ماه)</label>
            <input
              id="nutrition-age-input"
              data-testid="nutrition-age-input"
              type="text"
              dir="ltr"
              inputMode="decimal"
              value={ageMonthsText}
              readOnly={ageResolution.status === 'known'}
              onChange={(e) => {
                resetRequest();
                setAgeMonthsText(e.target.value);
              }}
              placeholder="سن واقعی به ماه"
              className="mano-input mt-1.5 tabular-nums"
            />
            {ageResolution.status === 'known' ? (
              <p className="mt-1 text-xs text-[var(--mano-muted)]">سن از پرونده کودک خوانده شده است؛ برای اصلاح آن پرونده را ویرایش کنید.</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="nutrition-weight-input" className="block text-xs font-bold">وزن فعلی (کیلوگرم، اختیاری)</label>
            <input
              id="nutrition-weight-input"
              dir="ltr"
              inputMode="decimal"
              type="text"
              value={weightKg}
              onChange={(e) => {
                resetRequest();
                setWeightKg(e.target.value);
              }}
              placeholder="مثلاً 9.5"
              className="mano-input mt-1.5 tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="nutrition-allergy-input" className="block text-xs font-bold">سابقه حساسیت غذایی</label>
            <input
              id="nutrition-allergy-input"
              type="text"
              value={allergiesFa}
              onChange={(e) => {
                resetRequest();
                setAllergiesFa(e.target.value);
              }}
              placeholder="نام حساسیت، یا وضعیت ثبت‌شده"
              className="mano-input mt-1.5"
            />
          </div>
        </div>

        <div>
          <label htmlFor="nutrition-goal-input" className="block text-xs font-bold">هدف یا تمرکز تغذیه‌ای</label>
          <input
            id="nutrition-goal-input"
            type="text"
            value={dietGoalFa}
            onChange={(e) => {
              resetRequest();
              setDietGoalFa(e.target.value);
            }}
            className="mano-input mt-1.5"
          />
        </div>

        {isProfileAgeBlocked ? (
          <SeverityAlert
            severity="caution"
            title="سن پرونده نیاز به اصلاح دارد"
            body={ageResolution.messageFa || 'سن و تاریخ تولد پرونده هماهنگ نیستند. پیش از دریافت راهنمای تغذیه، پرونده را اصلاح کنید.'}
            testId="nutrition-profile-age-lock"
          />
        ) : !hasValidAge ? (
          <SeverityAlert
            severity="caution"
            title="سن واقعی کودک ثبت نشده یا نامعتبر است"
            body="برای بررسی محدودیت‌های تغذیه، سن واقعی را از ۰ تا ۱۴۴ ماه وارد کنید؛ سن کودک حدس زده نمی‌شود."
            testId="nutrition-age-required-lock"
          />
        ) : isUnder6Months ? (
          <SeverityAlert
            severity="danger"
            title="قفل ایمنی زیر ۶ ماه: تغذیه تکمیلی غیرفعال است"
            body="طبق دستورالعمل WHO و وزارت بهداشت، در شیرخواران زیر ۶ ماه غذای کمکی شروع نمی‌شود و تغذیه منحصراً با شیر مادر یا شیر خشک طبق نظر پزشک کودک انجام می‌شود."
            testId="nutrition-under6m-lock"
          />
        ) : hasRecordedAllergy ? (
          <SeverityAlert
            severity="danger"
            title="محدودیت ایمنی آلرژی غذایی"
            body="به دلیل ثبت حساسیت یا آلرژی غذایی، پیشنهاد برنامه غذایی خودکار غیرفعال شده است تا ریسک واکنش آلرژیک ایجاد نشود. برنامه تغذیه را مستقیماً با پزشک کودک تنظیم کنید."
            testId="nutrition-allergy-lock"
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              data-testid="nutrition-generate-btn"
              disabled={loading}
              className="mano-btn-primary disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Utensils className="h-4 w-4 shrink-0" />}
              <span>{loading ? 'در حال تنظیم نمونه‌های ایمن...' : 'دریافت نمونه‌های آموزشی تغذیه'}</span>
            </button>
            {loading ? (
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-4 text-xs font-bold text-[var(--mano-danger)]"
              >
                <XCircle className="h-4 w-4 shrink-0" />
                <span>لغو</span>
              </button>
            ) : null}
          </div>
        )}

        <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[44px] text-xs font-bold text-[var(--mano-primary)] hover:underline">
          بررسی و اصلاح سن در پرونده کودک
        </button>

        {errorMsg ? <SeverityAlert severity="caution" title="وضعیت راهنمای تغذیه" body={errorMsg} /> : null}
        {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}
      </form>

      {!isBlocked && ageMonths !== null && ageMonths < 12 ? (
        <div className="mano-sheet-section mano-sheet-band-danger flex items-center gap-2 text-xs font-bold">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>محدودیت زیر ۱۲ ماه: عسل و شیر گاو به‌عنوان نوشیدنی ندهید و به غذای کودک نمک اضافه نکنید.</span>
        </div>
      ) : null}

      {!isBlocked ? (
        <SeverityAlert
          severity="caution"
          title="پیشگیری از خفگی هنگام غذا خوردن"
          body="خطر خفگی با یک‌سالگی تمام نمی‌شود. به کودک خردسال انگور کامل یا مغز کامل ندهید. اندازه، شکل و نرمی غذا را با توان جویدن و بلع کودک هماهنگ کنید و هنگام غذا خوردن، کودک را نشسته و زیر نظر نگه دارید."
        />
      ) : null}

      {activePlan && !isBlocked ? (
        <section className="mano-list-divided">
          <div className="mano-sheet-section mano-sheet-band-sage space-y-2">
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-success)]">
              {activePlan.planTitleFa}
            </h2>
            <p className="text-sm leading-6 text-[var(--mano-ink)]">{activePlan.overviewFa}</p>
            <div className="mano-split-grid border-t border-[var(--mano-hairline)] pt-2 text-xs">
              <div className="py-2 lg:pe-4">
                <span className="font-bold text-[var(--mano-primary)]">تمرکز رشد: </span>
                {activePlan.growthNutritionFocusFa}
              </div>
              <div className="py-2 lg:ps-4">
                <span className="font-bold text-[var(--mano-info)]">آبرسانی: </span>
                {activePlan.hydrationTipFa}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[var(--mano-hairline)] md:grid-cols-2 md:divide-y-0">
            {activePlan.meals.map((meal, idx) => (
              <article
                key={idx}
                className={`mano-sheet-section space-y-2.5 ${idx % 2 === 1 ? 'md:border-s md:border-[var(--mano-hairline)]' : ''} ${idx >= 2 ? 'md:border-t md:border-[var(--mano-hairline)]' : ''}`}
              >
                <div className="text-xs font-bold text-[var(--mano-success)]">{meal.mealTypeFa}</div>
                <h3 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">{meal.titleFa}</h3>
                <p className="text-xs leading-5 text-[var(--mano-muted)]">{meal.whySuitableFa}</p>
                <div className="rounded-xl bg-[var(--mano-surface-soft)] px-3 py-2 text-xs">
                  <span className="font-bold">بافت و اندازه سهم: </span>
                  {meal.textureAndPortionFa}
                </div>
                <AtlasDisclosure tone="composition" title="مواد لازم">
                  <p className="text-xs text-[var(--mano-muted)]">{meal.ingredientsFa.join('، ')}</p>
                </AtlasDisclosure>
                <AtlasDisclosure tone="guidance" title="روش تهیه">
                  <ol className="list-decimal pr-5 text-xs leading-6 text-[var(--mano-ink)]">
                    {meal.prepStepsFa.map((step, index) => <li key={index}>{step}</li>)}
                  </ol>
                </AtlasDisclosure>
                {meal.safetyAvoidListFa.length > 0 ? (
                  <div className="text-xs text-[var(--mano-danger)]">
                    <span className="font-bold">موارد منع ایمنی: </span>
                    {meal.safetyAvoidListFa.join('، ')}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
          </section>
        ) : null}
        </>
      )}

      <SourceBadge sourceIds={['nelson8_growth']} embedded />
    </div>
  );
};
