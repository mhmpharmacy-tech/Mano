import {LabRangeWorksheet} from '../components/FamilyCareIntake.tsx';
import { PrivateCareScreen, privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useRef, useState } from 'react';
import {
  AlertOctagon,
  Baby,
  Bookmark,
  BookOpen,
  CalendarClock,
  ChevronLeft,
  FileText,
  NotebookPen,
  PenLine,
  Pill,
  Plus,
  Ruler,
  Save,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Syringe,
  Trash2,
  Utensils,
} from 'lucide-react';
import { AGE_BANDS } from '../domain/models.ts';
import { ageBandFromMonths, resolveClinicalAge } from '../domain/clinicalAge.ts';
import { getArticleBySlug, getMedicationBySlug } from '../data/contentRepository.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { parseClinicalDecimal } from '../domain/clinicalNumberInput.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { LocalBackupPanel } from '../components/LocalBackupPanel.tsx';
import { OnlineAccountPanel } from '../components/OnlineAccountPanel.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';

export const MyChildScreen: React.FC = () => privateCareEnabled ? <PrivateCareScreen surface="profile"/> : <LegacyMyChildScreen/>;
const LegacyMyChildScreen: React.FC = () => {
  const {
    childProfile,
    vaccineBirthDateEpochMs,
    updateChildProfile,
    treatmentPlan,
    vaccineSummary,
    growthMeasurements,
    savedVisitDrafts,
    saveVisitDraft,
    deleteVisitDraft,
    nutritionPlans,
    savedSyrupScans,
    bookmarkedSlugs,
    toggleBookmark,
    clearAllSavedLocalData,
    navigate,
  } = useMano();

  const [aliasFa, setAliasFa] = useState(childProfile.aliasFa);
  const [ageMonthsStr, setAgeMonthsStr] = useState(
    childProfile.ageMonthsExact !== null && childProfile.ageMonthsExact !== undefined
      ? String(childProfile.ageMonthsExact)
      : '',
  );
  const [sex, setSex] = useState<'boy' | 'girl' | 'unset'>(childProfile.sex ?? 'unset');
  const [weightKgText, setWeightKgText] = useState(childProfile.weightKgText);
  const [allergiesFa, setAllergiesFa] = useState(childProfile.allergiesFa);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearBirthDate, setClearBirthDate] = useState(false);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [noteTitleFa, setNoteTitleFa] = useState('');
  const [noteBodyFa, setNoteBodyFa] = useState('');
  const aliasInputRef = useRef<HTMLInputElement>(null);

  const currentAge = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  const hasBirthDate = childProfile.birthDateEpochMs != null || vaccineBirthDateEpochMs != null;
  const parsedAge = parseClinicalDecimal(ageMonthsStr);
  const draftAge = resolveClinicalAge({
    ...childProfile,
    ageMonthsExact: parsedAge,
    birthDateOrAgeFa: '',
    birthDateEpochMs: clearBirthDate ? null : childProfile.birthDateEpochMs,
  }, clearBirthDate ? null : vaccineBirthDateEpochMs);
  const derivedBand = ageBandFromMonths(draftAge.ageMonths);
  const latestHeightCm = growthMeasurements.find((m) => m.metricId === 'height_for_age')?.measuredValue ?? null;
  const latestNote = savedVisitDrafts[0] ?? null;

  const formattedAgeSummary =
    currentAge.status === 'known' && currentAge.ageMonths !== null
      ? currentAge.ageMonths >= 12
        ? `${toPersianDigits(Math.floor(currentAge.ageMonths / 12))} سال${Math.floor(currentAge.ageMonths % 12) > 0 ? ` و ${toPersianDigits(Math.floor(currentAge.ageMonths % 12))} ماه` : ''}`
        : `${toPersianDigits(currentAge.ageMonths)} ماه`
      : 'سن ثبت نشده';
  const sexSummary = childProfile.sex === 'boy' ? 'پسر' : childProfile.sex === 'girl' ? 'دختر' : null;
  const summarySubtitleParts = [formattedAgeSummary, sexSummary].filter(Boolean).join(' · ');

  const scrollToProfileEditor = () => {
    aliasInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    aliasInputRef.current?.focus();
  };

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanBody = noteBodyFa.trim();
    if (!cleanBody) return;
    saveVisitDraft(noteTitleFa.trim() || 'یادداشت والدین', cleanBody);
    setNoteTitleFa('');
    setNoteBodyFa('');
    setNoteComposerOpen(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMonths = parseClinicalDecimal(ageMonthsStr);
    if (ageMonthsStr.trim() && (parsedMonths === null || parsedMonths < 0 || parsedMonths > 144)) {
      setAgeError('سن را به صورت عدد واقعی از ۰ تا ۱۴۴ ماه وارد کنید؛ اعشار سن به بالا گرد نمی‌شود.');
      return;
    }
    if (draftAge.status === 'conflict' || draftAge.status === 'invalid') {
      setAgeError(draftAge.messageFa);
      return;
    }
    setAgeError(null);
    updateChildProfile({
      aliasFa: aliasFa.trim() || 'کودک من',
      ageBand: derivedBand ?? childProfile.ageBand,
      ageMonthsExact: draftAge.source === 'birth-date' ? null : parsedMonths,
      birthDateOrAgeFa: '',
      birthDateEpochMs: clearBirthDate ? null : childProfile.birthDateEpochMs ?? vaccineBirthDateEpochMs,
      sex: sex === 'unset' ? null : sex,
      weightKgText: weightKgText.trim(),
      allergiesFa: allergiesFa.trim(),
    });
    if (draftAge.source === 'birth-date') setAgeMonthsStr('');
    setClearBirthDate(false);
  };

  return (
    <div className="space-y-5" data-testid="my-child-screen">
      <ManoPageHeader
        eyebrowFa="خانه / پرونده کودک"
        titleFa="پرونده کودک"
        descriptionFa="نمای یکپارچه وضعیت، داروها، واکسن‌ها و یادداشت‌های مراقبت کودک"
        accentTone="lavender"
        className="mano-page-intro"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {(currentAge.status === 'conflict' || currentAge.status === 'invalid') && !clearBirthDate ? (
        <SeverityAlert severity="caution" title="سن پرونده نیاز به اصلاح دارد" body={currentAge.messageFa ?? ''} testId="age-profile-conflict" />
      ) : null}

      {/* Child Snapshot Overview Card */}
      <section
        aria-label="خلاصه پروفایل کودک"
        data-testid="child-profile-overview-card"
        className="mano-card space-y-4 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
              <Baby aria-hidden="true" className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display-fa truncate text-lg font-extrabold text-[var(--mano-ink)]">
                {childProfile.aliasFa.trim() || 'کودک من'}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[var(--mano-muted)]">
                {summarySubtitleParts}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={scrollToProfileEditor}
            data-testid="child-overview-edit-btn"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] px-3.5 text-xs font-bold text-[var(--mano-primary)] transition-colors hover:bg-[var(--mano-primary-soft-hover)]"
          >
            <PenLine aria-hidden="true" className="h-3.5 w-3.5" />
            <span>ویرایش پروفایل</span>
          </button>
        </div>

        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-[var(--mano-border)] rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] py-3 text-center dark:bg-[var(--mano-surface-soft)]">
          <div className="space-y-1 px-2">
            <div className="inline-flex items-center justify-center gap-1 text-xs font-bold text-[var(--mano-muted)]">
              <Scale aria-hidden="true" className="h-3.5 w-3.5 text-[var(--mano-primary)]" />
              <span>وزن</span>
            </div>
            <div className="text-xs font-extrabold tabular-nums text-[var(--mano-ink)]">
              {childProfile.weightKgText.trim() ? `${toPersianDigits(childProfile.weightKgText.trim())} کیلوگرم` : 'ثبت نشده'}
            </div>
          </div>
          <div className="space-y-1 px-2">
            <div className="inline-flex items-center justify-center gap-1 text-xs font-bold text-[var(--mano-muted)]">
              <Ruler aria-hidden="true" className="h-3.5 w-3.5 text-[var(--mano-info)]" />
              <span>قد</span>
            </div>
            <div className="text-xs font-extrabold tabular-nums text-[var(--mano-ink)]">
              {latestHeightCm !== null ? `${toPersianDigits(String(latestHeightCm))} سانتی‌متر` : 'ثبت نشده'}
            </div>
          </div>
          <div className="space-y-1 px-2">
            <div className="inline-flex items-center justify-center gap-1 text-xs font-bold text-[var(--mano-muted)]">
              <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5 text-[var(--mano-danger)]" />
              <span>حساسیت</span>
            </div>
            <div className="truncate text-xs font-extrabold text-[var(--mano-ink)]">
              {childProfile.allergiesFa.trim() || 'ثبت نشده'}
            </div>
          </div>
        </div>
      </section>

      {/* 2x2 Child Profile Quick Access Hub */}
      <section aria-label="دسترسی سریع بخش‌های پرونده" data-testid="child-quick-hub" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => navigate({ name: 'treatment-plan' })}
          data-testid="child-hub-meds"
          className="group flex min-h-[76px] items-center justify-between gap-3 rounded-[18px] border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-4 text-right transition-colors hover:bg-[var(--mano-primary-soft)]/45"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
              <Pill aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">داروها و برنامه درمانی</div>
              <div className="mt-0.5 text-xs text-[var(--mano-muted)]">
                {treatmentPlan.medications.length > 0
                  ? `${toPersianDigits(treatmentPlan.medications.length)} داروی فعال ثبت‌شده`
                  : 'داروهای جاری و یادآور نوبت‌ها'}
              </div>
            </div>
          </div>
          <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5" />
        </button>

        <button
          type="button"
          onClick={() => navigate({ name: 'medicines' })}
          data-testid="child-hub-allergies"
          className="group flex min-h-[76px] items-center justify-between gap-3 rounded-[18px] border border-[var(--mano-danger-border)] bg-[var(--mano-surface)] p-4 text-right transition-colors hover:bg-[var(--mano-danger-soft)]/35"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]">
              <ShieldAlert aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">آلرژی‌ها و فاویسم</div>
              <div className="mt-0.5 truncate text-xs text-[var(--mano-muted)]">
                {childProfile.allergiesFa.trim() || 'موارد حساسیت و بررسی سپر G6PD'}
              </div>
            </div>
          </div>
          <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5" />
        </button>

        <button
          type="button"
          onClick={() => navigate({ name: 'vaccines' })}
          data-testid="child-hub-vaccines"
          className="group flex min-h-[76px] items-center justify-between gap-3 rounded-[18px] border border-[var(--mano-info-border)] bg-[var(--mano-surface)] p-4 text-right transition-colors hover:bg-[var(--mano-info-soft)]/45"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[var(--mano-info-soft)] text-[var(--mano-info)]">
              <Syringe aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">واکسن‌ها</div>
              <div className="mt-0.5 truncate text-xs text-[var(--mano-muted)]">
                {vaccineSummary.nextUpcoming?.definition.titleFa
                  ? `نوبت بعدی: ${vaccineSummary.nextUpcoming.definition.titleFa}`
                  : 'تقویم واکسیناسیون و دریافت‌ها'}
              </div>
            </div>
          </div>
          <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5" />
        </button>

        <button
          type="button"
          onClick={() => navigate({ name: 'growth' })}
          data-testid="child-hub-visits-growth"
          className="group flex min-h-[76px] items-center justify-between gap-3 rounded-[18px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4 text-right transition-colors hover:bg-[var(--mano-surface-soft)]/65"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]">
              <CalendarClock aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">رشد و سوابق ویزیت</div>
              <div className="mt-0.5 text-xs text-[var(--mano-muted)]">
                {`${toPersianDigits(growthMeasurements.length)} پایش رشد · ${toPersianDigits(savedVisitDrafts.length)} پیش‌نویس`}
              </div>
            </div>
          </div>
          <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5" />
        </button>
      </section>

      {/* Compact Emergency Vital Info Bar */}
      <button
        type="button"
        onClick={() => setEmergencyOpen(true)}
        data-testid="child-emergency-info-bar"
        aria-haspopup="dialog"
        className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[18px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/65 px-4 py-3 text-right transition-colors hover:bg-[var(--mano-danger-soft)]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-surface)] text-[var(--mano-danger)]">
            <AlertOctagon aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="font-display-fa text-sm font-extrabold text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
              اطلاعات اضطراری و نکات حیاتی
            </div>
            <div className="mt-0.5 truncate text-xs font-medium text-[var(--mano-ink)]">
              {childProfile.allergiesFa.trim()
                ? `حساسیت ثبت‌شده: ${childProfile.allergiesFa.trim()} · مشاهده راهنمای اورژانس ۱۱۵`
                : 'کپی مشخصات فوری کودک و راهنمای شرایط اورژانسی ۱۱۵'}
            </div>
          </div>
        </div>
        <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-danger)]" />
      </button>

      {/* Parent Quick Notes Card */}
      <section
        aria-label="یادداشت والدین"
        data-testid="child-parent-notes-card"
        className="mano-card space-y-3 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-success-soft)] text-[var(--mano-success)]">
              <NotebookPen aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">یادداشت والدین</h2>
              <p className="text-xs text-[var(--mano-muted)]">ثبت نکات، تغییرات علائم و یادآوری‌های مهم برای ویزیت</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNoteComposerOpen((open) => !open)}
            data-testid="child-parent-note-toggle-btn"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] px-3.5 text-xs font-bold text-[var(--mano-success)] transition-colors hover:opacity-90"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            <span>{noteComposerOpen ? 'بستن' : 'ثبت جدید'}</span>
          </button>
        </div>

        {noteComposerOpen ? (
          <form onSubmit={handleSaveQuickNote} className="space-y-2.5 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] p-3.5 dark:bg-[var(--mano-surface-soft)]">
            <input
              type="text"
              value={noteTitleFa}
              onChange={(e) => setNoteTitleFa(e.target.value)}
              placeholder="عنوان کوتاه (مثلاً شروع سرفه خفیف)"
              data-testid="child-parent-note-title-input"
              className="min-h-[44px] w-full rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs text-[var(--mano-ink)]"
            />
            <textarea
              rows={2}
              value={noteBodyFa}
              onChange={(e) => setNoteBodyFa(e.target.value)}
              placeholder="توضیح مشاهده یا نکته مهم برای پزشک و داروساز..."
              data-testid="child-parent-note-body-input"
              className="w-full rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-xs leading-6 text-[var(--mano-ink)]"
            />
            <button
              type="submit"
              disabled={!noteBodyFa.trim()}
              data-testid="child-parent-note-save-btn"
              className="mano-btn-primary text-xs font-bold disabled:opacity-50"
            >
              <Save aria-hidden="true" className="h-4 w-4" />
              <span>ذخیره یادداشت در پرونده</span>
            </button>
          </form>
        ) : null}

        <div className="rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3.5 py-3 dark:bg-[var(--mano-surface-soft)]">
          {latestNote ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[var(--mano-ink)]">
                <span>{latestNote.titleFa}</span>
                <span className="text-[var(--mano-muted)]">{latestNote.createdAtLabelFa}</span>
              </div>
              <p className="line-clamp-2 text-xs leading-6 text-[var(--mano-muted)]">{latestNote.draftTextFa}</p>
            </div>
          ) : (
            <p className="text-xs text-[var(--mano-muted)]">
              هنوز یادداشتی ثبت نشده است. با دکمه «ثبت جدید» می‌توانید مشاهدات روزانه کودک را اینجا نگه دارید.
            </p>
          )}
        </div>
      </section>

      {/* Profile Editor */}
      <form
        onSubmit={handleSaveProfile}
        className="mano-card space-y-4 p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[var(--mano-plum)]">
            <Baby className="h-5 w-5" />
            <span>ویرایش مشخصات پایه کودک</span>
          </h2>
          <span className="text-xs text-[var(--mano-muted)]">{childProfile.updatedAtLabelFa}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="child-alias" className="block text-xs font-bold">
              نام مستعار کودک (مثلاً مهراد)
            </label>
            <input
              ref={aliasInputRef}
              id="child-alias"
              type="text"
              value={aliasFa}
              onChange={(e) => setAliasFa(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="child-age-band" className="block text-xs font-bold">
              رده سنی بر پایه سن واقعی
            </label>
            <select
              id="child-age-band"
              value={derivedBand ?? ''}
              disabled
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
            >
              <option value="">سن ثبت نشده یا نیازمند اصلاح است</option>
              {AGE_BANDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.labelFa}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="child-age-months" className="block text-xs font-bold">
              سن دقیق به ماه (اختیاری)
            </label>
            <input
              id="child-age-months"
              type="text"
              inputMode="decimal"
              value={ageMonthsStr}
              onChange={(e) => {
                setAgeMonthsStr(e.target.value);
                setAgeError(null);
              }}
              placeholder="مثلاً ۱۸"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="child-sex" className="block text-xs font-bold">
              جنسیت بیولوژیک (برای استاندارد WHO)
            </label>
            <select
              id="child-sex"
              value={sex}
              onChange={(e) => setSex(e.target.value as 'boy' | 'girl' | 'unset')}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
            >
              <option value="unset">انتخاب‌نشده</option>
              <option value="girl">دختر</option>
              <option value="boy">پسر</option>
            </select>
          </div>

          <div>
            <label htmlFor="child-weight" className="block text-xs font-bold">
              وزن فعلی (کیلوگرم)
            </label>
            <input
              id="child-weight"
              type="text"
              inputMode="decimal"
              value={weightKgText}
              onChange={(e) => setWeightKgText(e.target.value)}
              placeholder="مثلاً ۱۱٫۵"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="child-allergies" className="block text-xs font-bold">
              حساسیت دارویی یا غذایی
            </label>
            <input
              id="child-allergies"
              type="text"
              value={allergiesFa}
              onChange={(e) => setAllergiesFa(e.target.value)}
              placeholder="مثلاً حساسیت به پروتئین گاوی یا فاقد حساسیت"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
            />
          </div>
        </div>

        {hasBirthDate ? (
          <div className="space-y-2 rounded-2xl border border-[var(--mano-border)] p-3 text-xs leading-6">
            <p>تاریخ تولد در پرونده واکسیناسیون ثبت شده است. با نگه‌داشتن آن، سن از تاریخ تولد محاسبه می‌شود و سن عددی جداگانه ذخیره نمی‌شود.</p>
            <label className="flex items-start gap-2">
              <input type="checkbox" data-testid="child-clear-birthdate" checked={clearBirthDate} onChange={(e) => { setClearBirthDate(e.target.checked); setAgeError(null); }} className="mt-1 h-5 w-5 accent-[var(--mano-primary)]" />
              <span>حذف تاریخ تولد ثبت‌شده و استفاده از سن عددی را تأیید می‌کنم؛ زمان‌بندی واکسن تا ثبت دوباره تاریخ تولد غیرفعال می‌شود.</span>
            </label>
          </div>
        ) : null}
        {ageError ? <SeverityAlert severity="caution" title="سن ذخیره نشد" body={ageError} testId="child-age-error" /> : null}

        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-5 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
        >
          <Save className="h-4 w-4" />
          <span>ذخیره مشخصات کودک</span>
        </button>
      </form>

      <OnlineAccountPanel />
      <LocalBackupPanel />
      <LabRangeWorksheet />

      {/* Privacy Notice */}
      <SeverityAlert
        severity="info"
        title="سوابق و پیش‌نویس‌ها در مرورگر همین دستگاه ذخیره می‌شوند"
        body="این پرونده مستقل از حساب آنلاین است. ورود یا خروج از حساب، این ثبت‌ها را به سرور منتقل یا از دستگاه پاک نمی‌کند. در دستگاه مشترک، از اطلاعات واقعی بیمار استفاده نکنید. ارسال آنلاین فقط از فرم جداگانه و با رضایت شما انجام می‌شود؛ پاسخ هوش مصنوعی در این نسخه فعال نیست."
      />

      {/* Bookmarks */}
      <section className="mano-card space-y-3 p-5">
        <h2 className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-ink)]">
          <Bookmark className="h-4 w-4 text-[var(--mano-primary)]" />
          <span>مطالب و داروهای نشان‌شده ({toPersianDigits(bookmarkedSlugs.length)})</span>
        </h2>

        {bookmarkedSlugs.length === 0 ? (
          <p className="text-xs text-[var(--mano-muted)]">
            هنوز مقاله‌ای را نشان نکرده‌اید. از کتابخانه مقالات یا دارونامه می‌توانید موارد مهم را ذخیره کنید.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {bookmarkedSlugs.map((slug) => {
              const art = getArticleBySlug(slug);
              const med = getMedicationBySlug(slug);
              const label = art?.titleFa || med?.nameFa || slug;
              return (
                <div
                  key={slug}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() =>
                      art
                        ? navigate({ name: 'topic-detail', slug })
                        : med
                          ? navigate({ name: 'medicine-detail', slug })
                          : navigate({ name: 'topics' })
                    }
                    className="flex items-center gap-2 text-xs font-bold text-[var(--mano-primary)] hover:underline"
                  >
                    {art ? <BookOpen className="h-4 w-4" /> : <Pill className="h-4 w-4" />}
                    <span>{label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(slug)}
                    aria-label="حذف نشان"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-xs text-[var(--mano-danger)] hover:bg-[var(--mano-danger-soft)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Visit Drafts & Nutrition Plans & Syrup Scans */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="mano-card space-y-3 p-5">
          <h2 className="font-display-fa flex items-center gap-2 text-sm font-extrabold">
            <FileText className="h-4 w-4 text-[var(--mano-primary)]" />
            <span>پیش‌نویس‌های ویزیت پزشک ({toPersianDigits(savedVisitDrafts.length)})</span>
          </h2>
          {savedVisitDrafts.length === 0 ? (
            <p className="text-xs text-[var(--mano-muted)]">
              هنوز خلاصه ویزیتی ذخیره نشده است. از بالای بخش علائم یا داروها می‌توانید خلاصه ویزیت بسازید.
            </p>
          ) : (
            <div className="space-y-2">
              {savedVisitDrafts.map((d) => (
                <div
                  key={d.id}
                  className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-3 text-xs leading-5"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>{d.titleFa}</span>
                    <button
                      type="button"
                      onClick={() => deleteVisitDraft(d.id)}
                      aria-label="حذف پیش‌نویس"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--mano-danger)] hover:bg-[var(--mano-danger-soft)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-[var(--mano-muted)]">{d.draftTextFa}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mano-card space-y-3 p-5">
          <h2 className="font-display-fa flex items-center gap-2 text-sm font-extrabold">
            <Utensils className="h-4 w-4 text-[var(--mano-primary)]" />
            <span>تاریخچه تغذیه و اسکن شربت</span>
          </h2>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-2xl bg-[var(--mano-surface-soft)] p-3">
              <span>برنامه‌های غذایی ذخیره‌شده:</span>
              <strong className="tabular-nums">{toPersianDigits(nutritionPlans.length)} مورد</strong>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-[var(--mano-surface-soft)] p-3">
              <span>بطری‌های شربت اسکن‌شده و تاییدشده:</span>
              <strong className="tabular-nums">{toPersianDigits(savedSyrupScans.length)} مورد</strong>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate({ name: 'nutrition' })}
                className="mano-btn-outline text-xs"
              >
                مشاور تغذیه
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'syrup-scanner' })}
                className="mano-btn-outline text-xs"
              >
                اسکنر شربت
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Clear Local Data */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-5">
        <div className="flex items-center gap-2.5 text-xs">
          <ShieldCheck className="h-5 w-5 text-[var(--mano-danger)]" />
          <span>پاک‌سازی کامل داده‌های ذخیره‌شده کودک روی همین مرورگر</span>
        </div>

        {confirmClear ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                clearAllSavedLocalData();
                setConfirmClear(false);
              }}
              className="mano-btn-danger text-xs"
            >
              تایید حذف همه‌چیز
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="mano-btn-outline text-xs"
            >
              انصراف
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="min-h-[44px] rounded-[14px] border border-[var(--mano-danger)] px-4 text-xs font-bold text-[var(--mano-danger)]"
          >
            پاک‌سازی کامل داده‌های محلی
          </button>
        )}
      </section>

      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
};
