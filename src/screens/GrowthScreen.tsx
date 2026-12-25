import { privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useMemo, useState } from 'react';
import { CheckSquare, MoonStar, Printer, Plus, Scale, Trash2 } from 'lucide-react';
import { DEVELOPMENTAL_MILESTONES } from '../data/contentRepository.ts';
import {
  GROWTH_METRICS,
  evaluateWhoGrowth,
  type ChildSexId,
  type GrowthMetricId,
} from '../domain/whoGrowthStandardsEngine.ts';
import { parseClinicalDecimal } from '../domain/clinicalNumberInput.ts';
import { resolveClinicalAge } from '../domain/clinicalAge.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { openSafePrintableClinicalSheet } from '../domain/printExport.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { WhoGrowthChartCard } from '../components/WhoGrowthChartCard.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { DisclosureSection } from '../components/DisclosureSection.tsx';

export const GrowthScreen: React.FC<{ initialTab?: 'chart' | 'milestones' }> = ({ initialTab = 'chart' }) => {
  const { childProfile, vaccineBirthDateEpochMs } = useMano();
  const profileAge = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  // A new child context remounts the local form synchronously; no stale measurement state.
  const profileKey = JSON.stringify([childProfile.id, childProfile.sex, profileAge.status, profileAge.ageMonths]);
  return <GrowthScreenForProfile key={profileKey} initialTab={initialTab} />;
};

const GrowthScreenForProfile: React.FC<{ initialTab: 'chart' | 'milestones' }> = ({ initialTab }) => {
  const {
    childProfile,
    vaccineBirthDateEpochMs,
    growthMeasurements,
    addGrowthMeasurement,
    deleteGrowthMeasurement,
    checkedMilestones,
    toggleMilestone,
    navigate,
    notify,
  } = useMano();

  const [activeTab, setActiveTab] = useState<'chart' | 'milestones'>(initialTab);
  const profileAge = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  const ageConflict = profileAge.status === 'conflict' || profileAge.status === 'invalid';
  // Zero fabricated sex or initial measurement! Explicitly starts null unless profile already has sex.
  const [selectedSex, setSelectedSex] = useState<ChildSexId | null>(childProfile.sex ?? null);
  const [metricId, setMetricId] = useState<GrowthMetricId>('weight_for_age');
  const [ageMonthsText, setAgeMonthsText] = useState(() =>
    profileAge.ageMonths !== null
      ? String(profileAge.ageMonths)
      : '',
  );
  const [measuredValueText, setMeasuredValueText] = useState('');
  const [heightMethodConfirmed, setHeightMethodConfirmed] = useState(false);


  const parsedAge = parseClinicalDecimal(ageMonthsText);
  const parsedVal = parseClinicalDecimal(measuredValueText);

  const currentAssessment = useMemo(() => {
    if (ageConflict || !selectedSex || parsedAge === null || parsedVal === null) return null;
    if (metricId === 'height_for_age' && !heightMethodConfirmed) return null;
    return evaluateWhoGrowth(metricId, selectedSex, parsedAge, parsedVal);
  }, [ageConflict, selectedSex, metricId, parsedAge, parsedVal, heightMethodConfirmed]);

  const handleRecordMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (ageConflict) {
      notify(profileAge.messageFa || 'ابتدا اختلاف سن پرونده کودک را اصلاح کنید.', 'danger');
      return;
    }
    if (!selectedSex) {
      notify('لطفاً ابتدا جنسیت کودک را برای انتخاب جدول استاندارد WHO انتخاب کنید.', 'danger');
      return;
    }
    if (metricId === 'height_for_age' && !heightMethodConfirmed) {
      notify('لطفاً روش صحیح اندازه‌گیری قد (خوابیده زیر ۲ سال / ایستاده بالای ۲ سال) را تأیید کنید.', 'danger');
      return;
    }
    const cfg = GROWTH_METRICS[metricId];
    if (parsedAge === null || parsedAge < 0 || parsedAge > cfg.maxAgeMonths) {
      notify(`سن برای ${cfg.labelFa} باید بین ۰ تا ${toPersianDigits(cfg.maxAgeMonths)} ماه باشد.`, 'danger');
      return;
    }
    if (parsedVal === null || parsedVal < cfg.minValid || parsedVal > cfg.maxValid) {
      notify(`مقدار ${cfg.labelFa} باید بین ${cfg.minValid} تا ${cfg.maxValid} ${cfg.unitFa} باشد.`, 'danger');
      return;
    }
    const evaluated = evaluateWhoGrowth(metricId, selectedSex, parsedAge, parsedVal);
    if (!evaluated) return;

    addGrowthMeasurement({
      id: `gm_${Date.now()}`,
      metricId,
      sex: selectedSex,
      ageMonths: parsedAge,
      measuredValue: parsedVal,
      zScore: evaluated.zScore,
      percentile: evaluated.percentile,
      bandLabelFa: evaluated.bandLabelFa,
      recordedAtLabelFa: 'هم‌اکنون',
    });
  };

  const handleExportGrowthPdf = () => {
    const checkedMs = DEVELOPMENTAL_MILESTONES.filter((ms) => checkedMilestones.includes(ms.id));
    if (growthMeasurements.length === 0 && checkedMs.length === 0) {
      notify('ابتدا حداقل یک اندازه‌گیری رشد یا مهارت رشدی را ثبت کنید.', 'info');
      return;
    }
    const sexLabel = selectedSex === 'boy' ? 'پسر' : selectedSex === 'girl' ? 'دختر' : 'انتخاب‌نشده';
    // growthMeasurements is stored newest-first; sort chronologically ascending to compute deltas.
    const indexed = growthMeasurements.map((entry, originalIndex) => ({ entry, originalIndex }));
    const chronological = [...indexed].sort(
      (a, b) => a.entry.ageMonths - b.entry.ageMonths || b.originalIndex - a.originalIndex,
    );
    const lastByMetric = new Map<string, number>();
    const deltaById = new Map<string, string>();
    for (const { entry } of chronological) {
      const unit = entry.metricId === 'weight_for_age' ? 'kg' : 'cm';
      const prev = lastByMetric.get(entry.metricId);
      if (prev === undefined) {
        deltaById.set(entry.id, '—');
      } else {
        const diff = entry.measuredValue - prev;
        if (Math.abs(diff) < 0.005) {
          deltaById.set(entry.id, 'بدون تغییر');
        } else {
          const sign = diff > 0 ? '+' : '-';
          deltaById.set(entry.id, `\u200E${sign}${toPersianDigits(Math.abs(diff).toFixed(1))} ${unit}\u200E`);
        }
      }
      lastByMetric.set(entry.metricId, entry.measuredValue);
    }

    const latestWeight = growthMeasurements.find((g) => g.metricId === 'weight_for_age');
    const latestHeight = growthMeasurements.find((g) => g.metricId === 'height_for_age');
    const latestHeadCirc = growthMeasurements.find(
      (g) => g.metricId === 'head_circumference_for_age',
    );

    const growthRows = growthMeasurements.map((entry, idx) => {
      const unit = entry.metricId === 'weight_for_age' ? 'kg' : 'cm';
      return [
        toPersianDigits(idx + 1),
        entry.metricId === 'weight_for_age'
          ? 'وزن برای سن'
          : entry.metricId === 'head_circumference_for_age'
            ? 'دور سر برای سن'
            : 'قد برای سن',
        `${toPersianDigits(entry.ageMonths)} ماه`,
        `\u200E${toPersianDigits(entry.measuredValue)} ${unit}\u200E`,
        deltaById.get(entry.id) ?? '—',
        `\u200EZ: ${toPersianDigits(entry.zScore.toFixed(2))}\u200E · صدک ${toPersianDigits(Math.round(entry.percentile))}`,
        entry.bandLabelFa,
        entry.recordedAtLabelFa || '—',
      ];
    });
    const milestoneRows = checkedMs.map((ms, idx) => [
      toPersianDigits(idx + 1),
      ms.ageRangeLabelFa,
      ms.domainLabelFa,
      [...ms.motorSkillsFa, ...ms.languageSocialFa].join('، '),
    ]);
    const ok = openSafePrintableClinicalSheet({
      titleFa: 'گزارش و جدول رشد کودک (WHO)',
      subtitleFa: 'سند استاندارد راست‌چین A4 جهت ارائه به پزشک اطفال',
      badgeFa: `${toPersianDigits(growthMeasurements.length)} اندازه‌گیری ثبت‌شده`,
      generatedAtFa: new Date().toLocaleDateString('fa-IR'),
      metaPairs: [
        { labelFa: 'نام / لقب کودک', valueFa: childProfile.aliasFa || 'ثبت‌نشده' },
        { labelFa: 'جنسیت مرجع WHO', valueFa: sexLabel },
        {
          labelFa: 'سن ثبت‌شده فعلی',
          valueFa: profileAge.ageMonths !== null ? `${toPersianDigits(profileAge.ageMonths)} ماه` : 'ثبت‌نشده',
        },
        {
          labelFa: 'آخرین وزن ثبت‌شده',
          valueFa: latestWeight ? `\u200E${toPersianDigits(latestWeight.measuredValue)} kg\u200E` : 'ثبت‌نشده',
        },
        {
          labelFa: 'آخرین قد ثبت‌شده',
          valueFa: latestHeight ? `\u200E${toPersianDigits(latestHeight.measuredValue)} cm\u200E` : 'ثبت‌نشده',
        },
        {
          labelFa: 'آخرین دور سر ثبت‌شده (۰–۲۴ ماه)',
          valueFa: latestHeadCirc ? `\u200E${toPersianDigits(latestHeadCirc.measuredValue)} cm\u200E` : 'ثبت‌نشده',
        },
        {
          labelFa: 'مهارت‌های رشدی علامت‌گذاری‌شده',
          valueFa: `${toPersianDigits(checkedMs.length)} از ${toPersianDigits(DEVELOPMENTAL_MILESTONES.length)} مورد`,
        },
      ],
      tables: [
        ...(growthRows.length > 0
          ? [
              {
                headingFa: 'جدول تاریخچه اندازه‌گیری‌های رشد (جدیدترین تا قدیمی‌ترین)',
                captionFa: 'مقادیر Z-Score و صدک تقریب آموزشی بر اساس جداول ماهانه WHO (وزن و قد ۰–۶۰ ماه، دور سر ۰–۲۴ ماه) هستند.',
                columnsFa: ['ردیف', 'شاخص', 'سن', 'مقدار', 'تغییر نسبت به ثبت قبلی', 'Z-Score / صدک', 'تفسیر آموزشی', 'زمان ثبت'],
                rowsFa: growthRows,
                boldColumns: [1, 3],
                centerColumns: [0, 2, 3, 4, 5],
              },
            ]
          : []),
        ...(milestoneRows.length > 0
          ? [
              {
                headingFa: 'نقاط عطف تکاملی علامت‌گذاری‌شده توسط والد',
                columnsFa: ['ردیف', 'بازه سنی', 'حوزه', 'مهارت‌ها'],
                rowsFa: milestoneRows,
                boldColumns: [2],
                centerColumns: [0],
              },
            ]
          : []),
      ],
      sections:
        growthRows.length === 0
          ? [
              {
                headingFa: 'جدول اندازه‌گیری‌های رشد',
                linesFa: ['هنوز اندازه‌گیری وزن، قد یا دور سری ثبت نشده است.'],
                tone: 'info',
              },
            ]
          : [],
      disclaimerFa:
        'این گزارش خلاصه ثبت‌های خانوادگی و تقریب آموزشی منحنی رشد سازمان جهانی بهداشت (WHO) است و جایگزین معاینه حضوری یا تفسیر رسمی پزشک اطفال نیست.',
    });
    if (!ok) {
      notify('پنجره چاپ توسط مرورگر مسدود شد؛ لطفاً دسترسی Pop-up را بررسی کنید.', 'info');
    }
  };

  return (
    <div className="mano-sheet" data-testid="growth-screen">
      <ManoPageHeader
        variant="sheet"
        titleFa="پایش رشد WHO و نقاط عطف تکامل کودک"
        descriptionFa="تقریب آموزشی جداول ماهانه سازمان جهانی بهداشت (۰ تا ۶۰ ماه) و چک‌لیست تکاملی برای گفت‌وگو با پزشک"
        accentTone="sky"
        className="mano-page-intro"
        onBackHome={() => navigate({ name: 'home' })}
      />

      <nav className="mano-sheet-section" aria-label="راهنمای خانواده درباره مکمل">
        <a href="#/faq?guide=nutrition" className="mano-btn-outline min-h-[44px]" data-testid="nutrition-family-guide">آیا کودک به مکمل نیاز دارد؟</a>
      </nav>

      {privateCareEnabled && (
        <aside className="mano-sheet-section mano-sheet-band-warm flex flex-wrap items-center justify-between gap-3 text-sm" data-testid="local-tracking-separation">
          <p>این ابزار از ثبت محلی همین دستگاه استفاده می‌کند و به پرونده حساب آنلاین متصل نیست.</p>
          <button type="button" className="mano-btn-outline" onClick={() => navigate({ name: 'my-child' })}>
            ثبت خصوصی در پرونده فرزند انتخاب‌شده
          </button>
        </aside>
      )}

      {ageConflict ? (
        <div className="mano-sheet-section">
          <SeverityAlert
            severity="caution"
            title="سن پرونده نیاز به اصلاح دارد"
            body={profileAge.messageFa || 'پیش از ثبت اندازه‌گیری، سن پرونده کودک را اصلاح کنید.'}
            testId="growth-age-conflict"
          />
        </div>
      ) : null}

      {/* Tab Switcher */}
      <div className="mano-sheet-section flex flex-wrap gap-2 py-3">
        <button
          type="button"
          aria-pressed={activeTab === 'chart'}
          onClick={() => setActiveTab('chart')}
          className={`min-h-[44px] rounded-full border px-4 text-xs font-bold transition-colors ${
            activeTab === 'chart'
              ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
          }`}
        >
          منحنی رشد استاندارد WHO
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'milestones'}
          onClick={() => setActiveTab('milestones')}
          className={`min-h-[44px] rounded-full border px-4 text-xs font-bold transition-colors ${
            activeTab === 'milestones'
              ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
          }`}
        >
          نقاط عطف تکامل ({toPersianDigits(checkedMilestones.length)})
        </button>
      </div>

      {activeTab === 'chart' ? (
        <div className="mano-list-divided">
          {/* Measurement Form */}
          <form
            onSubmit={handleRecordMeasurement}
            className="mano-sheet-section mano-sheet-band-sage space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <div className="text-xs font-bold text-[var(--mano-ink)]">
                  ۱. جنسیت کودک (الزامی برای جداول WHO)
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    data-testid="growth-sex-boy"
                    aria-pressed={selectedSex === 'boy'}
                    onClick={() => { if (selectedSex !== 'boy') { setSelectedSex('boy'); setMeasuredValueText(''); setHeightMethodConfirmed(false); } }}
                    className={`min-h-[48px] min-w-0 flex-1 rounded-xl border px-2 text-sm font-bold ${
                      selectedSex === 'boy'
                        ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                    }`}
                  >
                    پسر
                  </button>
                  <button
                    type="button"
                    data-testid="growth-sex-girl"
                    aria-pressed={selectedSex === 'girl'}
                    onClick={() => { if (selectedSex !== 'girl') { setSelectedSex('girl'); setMeasuredValueText(''); setHeightMethodConfirmed(false); } }}
                    className={`min-h-[48px] min-w-0 flex-1 rounded-xl border px-2 text-sm font-bold ${
                      selectedSex === 'girl'
                        ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                    }`}
                  >
                    دختر
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-[var(--mano-ink)]">۲. شاخص اندازه‌گیری</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={metricId === 'weight_for_age'}
                    onClick={() => {
                      if (metricId !== 'weight_for_age') setMeasuredValueText('');
                      setMetricId('weight_for_age');
                      setHeightMethodConfirmed(false);
                    }}
                    className={`min-h-[48px] min-w-[96px] flex-1 rounded-xl border px-2 text-xs font-bold ${
                      metricId === 'weight_for_age'
                        ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                    }`}
                  >
                    وزن (kg)
                  </button>
                  <button
                    type="button"
                    aria-pressed={metricId === 'height_for_age'}
                    onClick={() => {
                      if (metricId !== 'height_for_age') setMeasuredValueText('');
                      setMetricId('height_for_age');
                      setHeightMethodConfirmed(false);
                    }}
                    className={`min-h-[48px] min-w-[96px] flex-1 rounded-xl border px-2 text-xs font-bold ${
                      metricId === 'height_for_age'
                        ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                    }`}
                  >
                    قد (cm)
                  </button>
                  <button
                    type="button"
                    data-testid="growth-metric-head-circumference"
                    aria-pressed={metricId === 'head_circumference_for_age'}
                    onClick={() => {
                      if (metricId !== 'head_circumference_for_age') setMeasuredValueText('');
                      setMetricId('head_circumference_for_age');
                      setHeightMethodConfirmed(false);
                    }}
                    className={`min-h-[48px] min-w-[96px] flex-1 rounded-xl border px-2 text-xs font-bold ${
                      metricId === 'head_circumference_for_age'
                        ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                    }`}
                  >
                    دور سر (cm)
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="growth-age-input" className="block text-xs font-bold">
                  سن کودک (۰ تا {toPersianDigits(GROWTH_METRICS[metricId].maxAgeMonths)} ماه)
                </label>
                <input
                  id="growth-age-input"
                  data-testid="growth-age-input"
                  type="text"
                  dir="ltr"
                  inputMode="decimal"
                  value={ageMonthsText}
                  onChange={(e) => { setAgeMonthsText(e.target.value); setHeightMethodConfirmed(false); }}
                  placeholder={metricId === 'head_circumference_for_age' ? 'مثلاً 6' : 'مثلاً 12'}
                  className="mano-input mt-1.5 tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="growth-value-input" className="block text-xs font-bold">
                  {metricId === 'weight_for_age'
                    ? 'وزن (کیلوگرم)'
                    : metricId === 'head_circumference_for_age'
                      ? 'دور سر (سانتی‌متر)'
                      : 'قد (سانتی‌متر)'}
                </label>
                <input
                  id="growth-value-input"
                  data-testid="growth-value-input"
                  type="text"
                  dir="ltr"
                  inputMode="decimal"
                  value={measuredValueText}
                  onChange={(e) => { setMeasuredValueText(e.target.value); setHeightMethodConfirmed(false); }}
                  placeholder={
                    metricId === 'weight_for_age'
                      ? 'مثلاً 9.5'
                      : metricId === 'head_circumference_for_age'
                        ? 'مثلاً 43.3'
                        : 'مثلاً 75.5'
                  }
                  className="mano-input mt-1.5 tabular-nums"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  data-testid="growth-save-btn"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>ثبت و رسم روی نمودار</span>
                </button>
              </div>
            </div>

            {metricId === 'height_for_age' ? (
              <label className="flex items-start gap-2.5 rounded-2xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-sm font-bold leading-7 text-[var(--mano-gold-ink)]">
                <input
                  type="checkbox"
                  checked={heightMethodConfirmed}
                  data-testid="growth-height-method-confirm"
                  onChange={(e) => setHeightMethodConfirmed(e.target.checked)}
                  className="mt-0.5 h-5 w-5 accent-[var(--mano-primary)]"
                />
                <span>
                  تأیید می‌کنم که قد کودک زیر ۲۴ ماه به‌صورت خوابیده (طول بدن) و از ۲۴ ماهگی به‌صورت ایستاده بدون کفش اندازه گرفته شده است (تفاوت ۰٫۷ سانتی‌متر استاندارد WHO).
                </span>
              </label>
            ) : metricId === 'head_circumference_for_age' ? (
              <div className="rounded-2xl border border-[var(--mano-info)]/30 bg-[var(--mano-info-soft)]/50 p-3 text-xs leading-6 text-[var(--mano-ink)]">
                نمودار دور سر WHO ویژه بازه <strong>۰ تا ۲۴ ماه</strong> است. از متر غیرکشسان روی برجسته‌ترین بخش پشت سر و بالای ابروها استفاده کنید و روند چندنوبته را با پزشک اطفال بسنجید.
              </div>
            ) : null}
          </form>

          <div className="mano-sheet-section space-y-4">
            {!selectedSex ? (
              <SeverityAlert
                severity="info"
                title="جنسیت کودک هنوز انتخاب نشده است"
                body="برای نمایش دقیق منحنی رشد استاندارد سازمان جهانی بهداشت (WHO) بدون پیش‌فرض تصادفی، ابتدا جنسیت کودک را در بالا انتخاب کنید."
                testId="growth-sex-required-alert"
              />
            ) : (
              <>
                <WhoGrowthChartCard
                  embedded
                  metricId={metricId}
                  sex={selectedSex}
                  assessment={currentAssessment}
                  historyPoints={growthMeasurements}
                />

                {currentAssessment ? (
                  <SeverityAlert
                    severity={currentAssessment.needsPediatricReview ? 'caution' : 'success'}
                    title={`تفسیر آموزشی: ${currentAssessment.bandLabelFa}`}
                    body={currentAssessment.guidanceFa}
                  />
                ) : null}
              </>
            )}
          </div>

          {/* Recorded Growth History */}
          <DisclosureSection
            titleFa="تاریخچه اندازه‌گیری‌های ثبت‌شده"
            badgeFa={`${toPersianDigits(growthMeasurements.length)} مورد`}
            icon={<Scale className="h-4 w-4" />}
            defaultOpen={growthMeasurements.length > 0}
            tone="warm"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)]/50 px-3 py-2.5">
              <span className="text-xs leading-6 text-[var(--mano-ink)]">
                خروجی استاندارد راست‌چین A4 برای ارائه جدول رشد و مهارت‌ها به پزشک
              </span>
              <button
                type="button"
                data-testid="growth-export-pdf-btn"
                onClick={handleExportGrowthPdf}
                disabled={growthMeasurements.length === 0 && checkedMilestones.length === 0}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--mano-primary)] px-3.5 text-xs font-bold text-[var(--mano-on-primary)] transition-colors hover:bg-[var(--mano-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Printer className="h-4 w-4 shrink-0" />
                <span>خروجی PDF جدول رشد</span>
              </button>
            </div>
            {growthMeasurements.length === 0 ? (
              <p className="text-xs text-[var(--mano-muted)]">
                هنوز اندازه‌گیری ثبت نشده است. با فرم بالا اولین وزن، قد یا دور سر کودک را ثبت کنید تا روند رشد شکل بگیرد.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--mano-hairline)]">
                {growthMeasurements.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                    <div className="min-w-0 text-start">
                      <span className="font-bold">
                        {entry.metricId === 'weight_for_age'
                          ? 'وزن'
                          : entry.metricId === 'head_circumference_for_age'
                            ? 'دور سر'
                            : 'قد'}{' '}
                        ·{' '}
                        <span dir="ltr" className="inline-block tabular-nums">
                          {toPersianDigits(entry.measuredValue)} {entry.metricId === 'weight_for_age' ? 'kg' : 'cm'}
                        </span>
                      </span>
                      <span className="mx-1.5 text-[var(--mano-muted)]">·</span>
                      <span className="tabular-nums text-[var(--mano-muted)]">
                        سن {toPersianDigits(entry.ageMonths)} ماه ·{' '}
                        <span dir="ltr" className="inline-block tabular-nums">
                          Z: {toPersianDigits(entry.zScore.toFixed(2))}
                        </span>{' '}
                        · {entry.bandLabelFa}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteGrowthMeasurement(entry.id)}
                      aria-label="حذف اندازه‌گیری"
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--mano-muted)] hover:text-[var(--mano-danger)]"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </DisclosureSection>
        </div>
      ) : (
        <div className="mano-list-divided">
          <div className="mano-sheet-section">
            <SeverityAlert
              severity="info"
              title="چک‌لیست نقاط عطف تکامل (ابزار گفت‌وگو با پزشک)"
              body="این موارد تشخیص یا غربالگری قطعی نیستند؛ در صورت از دست رفتن مهارتی که کودک قبلاً داشته یا نگرانی درباره گفتار و حرکت، موضوع را با پزشک اطفال مطرح کنید."
            />
          </div>

          <div className="mano-list-divided">
            {DEVELOPMENTAL_MILESTONES.map((ms) => {
              const checked = checkedMilestones.includes(ms.id);
              return (
                <article
                  key={ms.id}
                  className="mano-sheet-section space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[var(--mano-info)]">
                        {ms.ageRangeLabelFa} · {ms.domainLabelFa}
                      </div>
                      <h3 className="font-display-fa mt-1 text-sm font-extrabold text-[var(--mano-ink)]">
                        مهارت‌های مورد انتظار این بازه
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMilestone(ms.id)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border px-3 text-xs font-bold ${
                        checked
                          ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                          : 'border-[var(--mano-border)] text-[var(--mano-muted)]'
                      }`}
                    >
                      <CheckSquare className="h-4 w-4 shrink-0" />
                      <span>{checked ? 'مشاهده شد' : 'علامت‌گذاری'}</span>
                    </button>
                  </div>

                  <ul className="list-disc space-y-1 pr-5 text-xs leading-6 text-[var(--mano-ink)]">
                    {[...ms.motorSkillsFa, ...ms.languageSocialFa].map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>

                  <div className="border-t border-[var(--mano-hairline)] pt-2 text-xs text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
                    <span className="font-bold">چه زمانی با پزشک مطرح شود: </span>
                    {ms.whenToDiscussFa}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <section className="mano-sheet-section mano-sheet-band-sage">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-primary)]">
              <MoonStar className="h-5 w-5 shrink-0" />
              <span>راهنمای جامع خواب ایمن نوزاد و روتین خواب کودک</span>
            </h2>
            <p className="text-xs leading-6 text-[var(--mano-muted)]">
              اصول AAP ABC (تنها، به پشت، سطح صاف و سفت)، ساعات خواب استاندارد بر اساس سن و پرهیز از داروهای خواب‌آور.
            </p>
          </div>
          <button
            type="button"
            data-testid="growth-safe-sleep-btn"
            onClick={() => navigate({ name: 'topic-detail', slug: 'safe-sleep-and-routine' })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
          >
            <MoonStar className="h-4 w-4 shrink-0" />
            <span>مطالعه راهنمای خواب ایمن</span>
          </button>
        </div>
      </section>

      <SourceBadge embedded sourceIds={['who_growth', 'cdc_milestones', 'nelson8_growth', 'nelson8_development']} />
    </div>
  );
};
