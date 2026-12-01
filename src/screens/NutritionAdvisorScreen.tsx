import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Loader2, ShieldAlert, Utensils, XCircle } from 'lucide-react';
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
    <div className="space-y-6" data-testid="nutrition-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#C4E0C7]/75 bg-gradient-to-l from-[#E7F3E8]/80 via-white to-white p-4 dark:border-[#2B5C41] dark:from-[#173224]/70 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <h1 className="font-display-fa text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            راهنمای آموزشی تغذیه بومی کودک
          </h1>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
            ساده‌سازی نمونه‌های آموزشی تغذیه ۶ ماه به بالا با قفل‌های ایمنی قطعی سن، آلرژی و پیشگیری از خفگی (تجویز بالینی نیست)
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-4 shadow-xs dark:border-[#264148] dark:bg-[#122226]"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="nutrition-age-input" className="block text-xs font-bold">سن کودک (ماه)</label>
            <input
              id="nutrition-age-input"
              data-testid="nutrition-age-input"
              type="text"
              inputMode="decimal"
              value={ageMonthsText}
              readOnly={ageResolution.status === 'known'}
              onChange={(e) => {
                resetRequest();
                setAgeMonthsText(e.target.value);
              }}
              placeholder="سن واقعی به ماه"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-sm tabular-nums dark:border-[#264148] dark:bg-[#192F34]"
            />
            {ageResolution.status === 'known' ? (
              <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">سن از پرونده کودک خوانده شده است؛ برای اصلاح آن پرونده را ویرایش کنید.</p>
            ) : null}
          </div>
          <div>
            <label className="block text-xs font-bold">وزن فعلی (کیلوگرم، اختیاری)</label>
            <input
              type="text"
              value={weightKg}
              onChange={(e) => {
                resetRequest();
                setWeightKg(e.target.value);
              }}
              placeholder="مثلاً 9.5"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-sm tabular-nums dark:border-[#264148] dark:bg-[#192F34]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold">سابقه حساسیت غذایی</label>
            <input
              type="text"
              value={allergiesFa}
              onChange={(e) => {
                resetRequest();
                setAllergiesFa(e.target.value);
              }}
              placeholder="ندارد (یا نام حساسیت)"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-sm dark:border-[#264148] dark:bg-[#192F34]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold">هدف یا تمرکز تغذیه‌ای</label>
          <input
            type="text"
            value={dietGoalFa}
            onChange={(e) => {
              resetRequest();
              setDietGoalFa(e.target.value);
            }}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-sm dark:border-[#264148] dark:bg-[#192F34]"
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
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F5C58] px-5 text-sm font-bold text-white hover:bg-[#0B4643] disabled:opacity-60 dark:bg-[#66DFD1] dark:text-[#0B1618]"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Utensils className="h-4 w-4" />}
              <span>{loading ? 'در حال تنظیم نمونه‌های ایمن...' : 'دریافت نمونه‌های آموزشی تغذیه'}</span>
            </button>
            {loading ? (
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#F2C9BE] bg-[#FCECE7] px-4 text-xs font-bold text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]"
              >
                <XCircle className="h-4 w-4" />
                <span>لغو</span>
              </button>
            ) : null}
          </div>
        )}

        <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[40px] text-xs font-bold text-[#0F5C58] dark:text-[#66DFD1]">
          بررسی و اصلاح سن در پرونده کودک
        </button>

        {errorMsg ? <SeverityAlert severity="caution" title="وضعیت راهنمای تغذیه" body={errorMsg} /> : null}
        {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}
      </form>

      {!isBlocked && ageMonths !== null && ageMonths < 12 ? (
        <div className="flex items-center gap-2 rounded-2xl border border-[#F2C9BE] bg-[#FCECE7] p-3 text-xs font-bold text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>محدودیت زیر ۱۲ ماه: عسل، شیر گاو به عنوان نوشیدنی، نمک افزوده، انگور و آجیل کامل اکیداً ممنوع هستند.</span>
        </div>
      ) : null}

      {activePlan && !isBlocked ? (
        <section className="space-y-4">
          <div className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-2 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
            <h2 className="font-display-fa text-base font-extrabold text-[#266B45] dark:text-[#7ED4A3]">
              {activePlan.planTitleFa}
            </h2>
            <p className="text-sm leading-6 text-[#122B2A] dark:text-[#F6F4EE]">{activePlan.overviewFa}</p>
            <div className="grid grid-cols-1 gap-2 pt-2 text-xs sm:grid-cols-2">
              <div className="rounded-2xl bg-[#F1F7F5] p-3 dark:bg-[#192F34]">
                <span className="font-bold">تمرکز رشد: </span>
                {activePlan.growthNutritionFocusFa}
              </div>
              <div className="rounded-2xl bg-[#F1F7F5] p-3 dark:bg-[#192F34]">
                <span className="font-bold">آبرسانی: </span>
                {activePlan.hydrationTipFa}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activePlan.meals.map((meal, idx) => (
              <article
                key={idx}
                className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-2.5 shadow-xs dark:border-[#264148] dark:bg-[#122226]"
              >
                <div className="text-xs font-bold text-[#266B45] dark:text-[#7ED4A3]">{meal.mealTypeFa}</div>
                <h3 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">{meal.titleFa}</h3>
                <p className="text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">{meal.whySuitableFa}</p>
                <div className="rounded-xl bg-[#F1F7F5] p-2.5 text-xs dark:bg-[#192F34]">
                  <span className="font-bold">بافت و اندازه سهم: </span>
                  {meal.textureAndPortionFa}
                </div>
                <div className="text-xs">
                  <div className="font-bold">مواد لازم:</div>
                  <p className="text-[#476260] dark:text-[#A4BEB9]">{meal.ingredientsFa.join('، ')}</p>
                </div>
                <div className="text-xs">
                  <div className="font-bold">روش تهیه:</div>
                  <ul className="list-disc pr-5 text-[#122B2A] dark:text-[#F6F4EE]">
                    {meal.prepStepsFa.map((s, sIdx) => (
                      <li key={sIdx}>{s}</li>
                    ))}
                  </ul>
                </div>
                {meal.safetyAvoidListFa.length > 0 ? (
                  <div className="text-xs text-[#B84231] dark:text-[#F49586]">
                    <span className="font-bold">موارد منع ایمنی: </span>
                    {meal.safetyAvoidListFa.join('، ')}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <SourceBadge sourceIds={['nelson8_growth']} />
    </div>
  );
};
