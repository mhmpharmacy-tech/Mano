import { LabRangeWorksheet } from '../components/FamilyCareIntake.tsx';
import { PrivateCareScreen, privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  Baby,
  Bookmark,
  BookOpen,
  CalendarClock,
  ChevronLeft,
  ClipboardList,
  Database,
  FileText,
  LockKeyhole,
  NotebookPen,
  PenLine,
  Pill,
  Plus,
  Ruler,
  Save,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Syringe,
  Trash2,
  UserCheck,
  Utensils,
} from 'lucide-react';
import { AGE_BANDS } from '../domain/models.ts';
import { ageBandFromMonths, resolveClinicalAge } from '../domain/clinicalAge.ts';
import { formatPersianDate, parseFlexibleDateToEpochMs } from '../domain/vaccinationScheduleEngine.ts';
import { getArticleBySlug, getMedicationBySlug } from '../data/contentRepository.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { parseClinicalDecimal } from '../domain/clinicalNumberInput.ts';
import {
  auditSavedMedicationsForG6pd,
  detectG6pdProfileHint,
  loadG6pdShieldEnabled,
  saveG6pdShieldEnabled,
} from '../domain/g6pdActiveShield.ts';
import {
  type HomeAuditItemState,
  evaluateHomeReadiness,
  loadHomeAuditStates,
  resetHomeAuditStates,
  saveHomeAuditStates,
} from '../domain/g6pdHouseholdAudit.ts';
import { loadHomeMedicineCabinet } from '../domain/homeMedicineCabinet.ts';
import { useSafetyClock } from '../hooks/useSafetyClock.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { LocalBackupPanel } from '../components/LocalBackupPanel.tsx';
import { OnlineAccountPanel } from '../components/OnlineAccountPanel.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';
import { HeroG6pdShieldStrip } from '../components/HeroG6pdShieldStrip.tsx';
import { G6pdQuickCheckModal } from '../components/G6pdQuickCheckModal.tsx';
import { G6pdHouseholdAuditModal } from '../components/G6pdHouseholdAuditModal.tsx';
import { DisclosureSection } from '../components/DisclosureSection.tsx';
import { HomeActiveSafetyDigestCard } from '../components/HomeActiveSafetyDigestCard.tsx';
import { FeverDoseTimelineCard } from '../components/FeverDoseTimelineCard.tsx';
import { PharmacyClinicSummaryCard } from '../components/PharmacyClinicSummaryCard.tsx';

const EXACT_AGE_MONTH_PRESETS = [2, 6, 12, 18, 24, 36, 60] as const;
const NO_ALLERGY_LABEL_FA = 'فاقد حساسیت دارویی';
const ALLERGY_QUICK_CHIPS_FA = [
  'پنی‌سیلین / آموکسی‌سیلین',
  'ایبوپروفن (NSAID)',
  'کوتریموکسازول / سولفا',
  'فاویسم (G6PD)',
  'پروتئین شیر گاو',
  NO_ALLERGY_LABEL_FA,
] as const;
const NO_HISTORY_LABEL_FA = 'بدون سابقه بیماری خاص';
const PAST_HISTORY_QUICK_CHIPS_FA = [
  'تشنج تب‌دار قبلی',
  'آسم یا خس‌خس مکرر',
  'فاویسم (G6PD)',
  'ریفلاکس / گوارشی',
  'بیماری کلیوی یا کبدی',
  'کم‌خونی / تالاسمی',
  'تولد نارس',
  NO_HISTORY_LABEL_FA,
] as const;

function splitTagsFa(raw: string): string[] {
  return raw
.split(/[،,\n]+/)
.map((item) => item.trim())
.filter(Boolean);
}

function toggleProfileTagFa(current: string, tag: string, noneLabel: string): string {
  const tokens = splitTagsFa(current);
  if (tag === noneLabel) {
    return tokens.length === 1 && tokens[0] === noneLabel ? '' : noneLabel;
  }
  const active = tokens.filter((item) => item !== noneLabel);
  const exists = active.includes(tag);
  const next = exists ? active.filter((item) => item !== tag) : [...active, tag];
  return next.join('، ');
}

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
    notify,
  } = useMano();

  const [aliasFa, setAliasFa] = useState(childProfile.aliasFa);
  const [ageMonthsStr, setAgeMonthsStr] = useState(
    childProfile.ageMonthsExact !== null && childProfile.ageMonthsExact !== undefined
      ? String(childProfile.ageMonthsExact)
      : '',
  );
  const activeBirthEpochMs = childProfile.birthDateEpochMs ?? vaccineBirthDateEpochMs ?? null;
  const [birthDateInputFa, setBirthDateInputFa] = useState(
    activeBirthEpochMs ? formatPersianDate(activeBirthEpochMs) : '',
  );
  const [sex, setSex] = useState<'boy' | 'girl' | 'unset'>(childProfile.sex ?? 'unset');
  const [weightKgText, setWeightKgText] = useState(childProfile.weightKgText);
  const [allergiesFa, setAllergiesFa] = useState(childProfile.allergiesFa);
  const [pastMedicalHistoryFa, setPastMedicalHistoryFa] = useState(childProfile.pastMedicalHistoryFa ?? '');
  const [currentMedsFa, setCurrentMedsFa] = useState(childProfile.currentMedsFa ?? '');
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearBirthDate, setClearBirthDate] = useState(false);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [weightError, setWeightError] = useState<string | null>(null);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [g6pdModalOpen, setG6pdModalOpen] = useState(false);
  const [householdAuditOpen, setHouseholdAuditOpen] = useState(false);
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [noteTitleFa, setNoteTitleFa] = useState('');
  const [noteBodyFa, setNoteBodyFa] = useState('');
  const aliasInputRef = useRef<HTMLInputElement>(null);

  const safetyTick = useSafetyClock();
  const g6pdShieldEnabled = useMemo(() => loadG6pdShieldEnabled(), [safetyTick]);
  const [householdAuditStates, setHouseholdAuditStates] = useState<Record<string, HomeAuditItemState>>(
    () => loadHomeAuditStates(),
  );
  const homeReadinessSummary = useMemo(
    () => evaluateHomeReadiness(householdAuditStates),
    [householdAuditStates],
  );
  const profileG6pdHint = useMemo(
    () =>
      detectG6pdProfileHint(
        [childProfile.allergiesFa, childProfile.pastMedicalHistoryFa ?? ''].filter(Boolean).join(' '),
        childProfile.currentMedsFa,
      ),
    [childProfile.allergiesFa, childProfile.pastMedicalHistoryFa, childProfile.currentMedsFa],
  );
  const treatmentMedNamesFa = useMemo(
    () => treatmentPlan.medications.map((med) => med.nameWithStrengthFa),
    [treatmentPlan.medications],
  );
  const flaggedSavedG6pdCount = useMemo(() => {
    if (!g6pdShieldEnabled) return 0;
    return auditSavedMedicationsForG6pd({
      cabinetItems: loadHomeMedicineCabinet(),
      treatmentMedNamesFa,
      currentMedsFa: childProfile.currentMedsFa,
    }).filter((item) => item.severity === 'critical' || item.severity === 'caution').length;
  }, [g6pdShieldEnabled, safetyTick, treatmentMedNamesFa, childProfile.currentMedsFa]);

  const handleToggleG6pdShield = (next: boolean) => {
    saveG6pdShieldEnabled(next);
    notify(
      next
        ? 'سپر فعال فاویسم (G6PD) روشن شد — هشدار خودکار در پرونده کودک، کمد دارویی و برگه ویزیت فعال است.'
        : 'سپر فعال فاویسم (G6PD) غیرفعال شد.',
      next ? 'success' : 'info',
    );
  };

  const handleSetHouseholdAuditItem = (itemId: string, state: HomeAuditItemState) => {
    setHouseholdAuditStates((prev) => {
      const next = { ...prev, [itemId]: state };
      return saveHomeAuditStates(next);
    });
  };

  const handleResetHouseholdAudit = () => {
    setHouseholdAuditStates(resetHomeAuditStates());
    notify('چک‌لیست پایش محرک‌های خانگی بازنشانی شد.', 'info');
  };

  const savedProfileKey = JSON.stringify([
    childProfile.id, childProfile.aliasFa, childProfile.ageMonthsExact,
    activeBirthEpochMs, childProfile.sex, childProfile.weightKgText,
    childProfile.allergiesFa, childProfile.pastMedicalHistoryFa, childProfile.currentMedsFa,
  ]);
  const [previousProfileKey, setPreviousProfileKey] = useState(savedProfileKey);
  if (savedProfileKey !== previousProfileKey) {
    setPreviousProfileKey(savedProfileKey);
    setClearBirthDate(false);
    setAgeError(null);
    setWeightError(null);
    setAliasFa(childProfile.aliasFa);
    setAgeMonthsStr(
      childProfile.ageMonthsExact !== null && childProfile.ageMonthsExact !== undefined
        ? String(childProfile.ageMonthsExact)
        : '',
    );
    setBirthDateInputFa(activeBirthEpochMs ? formatPersianDate(activeBirthEpochMs) : '');
    setSex(childProfile.sex ?? 'unset');
    setWeightKgText(childProfile.weightKgText);
    setAllergiesFa(childProfile.allergiesFa);
    setPastMedicalHistoryFa(childProfile.pastMedicalHistoryFa ?? '');
    setCurrentMedsFa(childProfile.currentMedsFa ?? '');
  }

  const currentAge = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  const hasBirthDate = childProfile.birthDateEpochMs != null || vaccineBirthDateEpochMs != null;
  const parsedAge = parseClinicalDecimal(ageMonthsStr);
  const parsedNewBirthEpoch = !hasBirthDate && birthDateInputFa.trim()
    ? parseFlexibleDateToEpochMs(birthDateInputFa)
    : null;
  const effectiveDraftBirthEpoch = clearBirthDate
    ? null
    : (activeBirthEpochMs ?? parsedNewBirthEpoch);
  const draftAge = resolveClinicalAge({
...childProfile,
    ageMonthsExact: parsedAge,
    birthDateOrAgeFa: '',
    birthDateEpochMs: effectiveDraftBirthEpoch,
  }, clearBirthDate ? null : (vaccineBirthDateEpochMs ?? parsedNewBirthEpoch));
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
    const cleanBirthText = birthDateInputFa.trim();
    let resolvedBirthEpoch: number | null = clearBirthDate ? null : activeBirthEpochMs;
    if (!clearBirthDate && cleanBirthText) {
      const parsedEpoch = parseFlexibleDateToEpochMs(cleanBirthText);
      if (!parsedEpoch || parsedEpoch > Date.now()) {
        setAgeError('فرمت تاریخ تولد معتبر نیست یا در آینده است. مثال شمسی: ۱۴۰۳/۰۵/۱۲ یا میلادی: 2024-08-03');
        return;
      }
      resolvedBirthEpoch = parsedEpoch;
    }

    const parsedMonths = parseClinicalDecimal(ageMonthsStr);
    if (ageMonthsStr.trim() && (parsedMonths === null || parsedMonths < 0 || parsedMonths > 144)) {
      setAgeError('سن را به صورت عدد واقعی از ۰ تا ۱۴۴ ماه وارد کنید؛ اعشار سن به بالا گرد نمی‌شود.');
      return;
    }

    const cleanWeightText = weightKgText.trim();
    if (cleanWeightText) {
      const parsedWeight = parseClinicalDecimal(cleanWeightText);
      if (parsedWeight === null || parsedWeight < 1.5 || parsedWeight > 60) {
        setWeightError('وزن کودک باید عددی معتبر بین ۱٫۵ تا ۶۰ کیلوگرم باشد (مثال: ۱۱٫۵).');
        return;
      }
    }
    setWeightError(null);

    const nextResolution = resolveClinicalAge(
      {
        ageMonthsExact: resolvedBirthEpoch !== null && !ageMonthsStr.trim() ? null : parsedMonths,
        birthDateOrAgeFa: '',
        birthDateEpochMs: resolvedBirthEpoch,
      },
      clearBirthDate ? null : resolvedBirthEpoch,
    );

    if (nextResolution.status === 'conflict' || nextResolution.status === 'invalid') {
      setAgeError(nextResolution.messageFa);
      return;
    }
    setAgeError(null);
    updateChildProfile({
      aliasFa: aliasFa.trim() || 'کودک من',
      ageBand: ageBandFromMonths(nextResolution.ageMonths) ?? childProfile.ageBand,
      ageMonthsExact: nextResolution.source === 'birth-date' ? null : parsedMonths,
      birthDateOrAgeFa: '',
      birthDateEpochMs: resolvedBirthEpoch,
      sex: sex === 'unset' ? null : sex,
      weightKgText: cleanWeightText,
      allergiesFa: allergiesFa.trim(),
      pastMedicalHistoryFa: pastMedicalHistoryFa.trim(),
      currentMedsFa: currentMedsFa.trim(),
    });
    if (nextResolution.source === 'birth-date') setAgeMonthsStr('');
    setClearBirthDate(false);
  };

  return (
    <div data-testid="my-child-screen" className="mano-reference-route">
      <div className="mano-sheet">
        <ManoPageHeader
          variant="sheet"
          eyebrowFa="خانه / پرونده کودک"
          titleFa="پرونده کودک"
          descriptionFa="نمای یکپارچه وضعیت، داروها، واکسن‌ها و یادداشت‌های مراقبت کودک"
          accentTone="lavender"
          className="mano-page-intro"
          onBackHome={() => navigate({ name: 'home' })}
        />

        {(currentAge.status === 'conflict' || currentAge.status === 'invalid') && !clearBirthDate ? (
          <div className="mano-sheet-section">
            <SeverityAlert severity="caution" title="سن پرونده نیاز به اصلاح دارد" body={currentAge.messageFa ?? ''} testId="age-profile-conflict" />
          </div>
        ) : null}

        {/* Child Snapshot Overview */}
        <section
          aria-label="خلاصه پروفایل کودک"
          data-testid="child-profile-overview-card"
          className="mano-sheet-section space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
                <Baby aria-hidden="true" className="h-6 w-6 shrink-0" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display-fa break-words text-lg font-extrabold text-[var(--mano-ink)]">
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--mano-primary-soft)] px-4 text-xs font-bold text-[var(--mano-primary)] transition-colors hover:bg-[var(--mano-primary-soft-hover)]"
            >
              <PenLine aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>ویرایش پروفایل</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 border-y border-[var(--mano-hairline)] py-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1 rounded-xl border border-[var(--mano-border)] p-3">
              <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--mano-muted)]">
                <Scale aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
                <span>وزن</span>
              </div>
              <div className="text-xs font-extrabold tabular-nums text-[var(--mano-ink)]">
                {childProfile.weightKgText.trim() ? `${toPersianDigits(childProfile.weightKgText.trim())} کیلوگرم` : 'ثبت نشده'}
              </div>
            </div>
            <div className="min-w-0 space-y-1 rounded-xl border border-[var(--mano-border)] p-3">
              <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--mano-muted)]">
                <Ruler aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-info)]" />
                <span>قد</span>
              </div>
              <div className="text-xs font-extrabold tabular-nums text-[var(--mano-ink)]">
                {latestHeightCm !== null ? `${toPersianDigits(String(latestHeightCm))} سانتی‌متر` : 'ثبت نشده'}
              </div>
            </div>
            <div className="min-w-0 space-y-1 rounded-xl border border-[var(--mano-border)] p-3 sm:col-span-2">
              <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--mano-muted)]">
                <ShieldAlert aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-danger)]" />
                <span>حساسیت</span>
              </div>
              <div className="break-words text-sm font-extrabold text-[var(--mano-ink)]">
                {childProfile.allergiesFa.trim() || 'ثبت نشده'}
              </div>
            </div>
          </div>

          {(childProfile.pastMedicalHistoryFa?.trim() || childProfile.currentMedsFa?.trim()) ? (
            <div
              data-testid="child-overview-clinical-history"
              className="grid grid-cols-1 gap-2 pt-1 text-xs sm:grid-cols-2"
            >
              <div className="flex items-start gap-2">
                <Stethoscope aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mano-plum)]" />
                <div className="min-w-0">
                  <span className="font-bold text-[var(--mano-muted)]">سابقه بیماری‌های قبلی: </span>
                  <span className="font-semibold text-[var(--mano-ink)]">
                    {childProfile.pastMedicalHistoryFa?.trim() || 'ثبت نشده'}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Pill aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
                <div className="min-w-0">
                  <span className="font-bold text-[var(--mano-muted)]">داروهای فعلی: </span>
                  <span className="font-semibold text-[var(--mano-ink)]">
                    {childProfile.currentMedsFa?.trim() || 'ثبت نشده'}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* G6PD Favism Safety Hub */}
        <section aria-label="سپر ایمنی فاویسم (G6PD)" data-testid="child-g6pd-safety-hub">
          <HeroG6pdShieldStrip
            embedded
            shieldEnabled={g6pdShieldEnabled}
            profileHintDetected={profileG6pdHint}
            flaggedSavedCount={flaggedSavedG6pdCount}
            homeReadinessSummary={homeReadinessSummary}
            onToggleShield={handleToggleG6pdShield}
            onOpenQuickCheck={() => setG6pdModalOpen(true)}
            onOpenHouseholdAudit={() => setHouseholdAuditOpen(true)}
          />
        </section>

        {/* Emergency Vital Info Bar — Always visible */}
        <button
          type="button"
          onClick={() => setEmergencyOpen(true)}
          data-testid="child-emergency-info-bar"
          aria-haspopup="dialog"
          className="mano-sheet-band-danger flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-right transition-opacity hover:opacity-95 sm:px-6"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-surface)] text-[var(--mano-danger)]">
              <AlertOctagon aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-display-fa text-sm font-extrabold text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
                اطلاعات اضطراری و نکات حیاتی
              </div>
              <div className="mt-0.5 break-words text-xs leading-6 font-medium text-[var(--mano-ink)]">
                {childProfile.allergiesFa.trim()
                  ? `حساسیت ثبت‌شده: ${childProfile.allergiesFa.trim()} · مشاهده راهنمای اورژانس`
                  : 'کپی مشخصات فوری کودک و راهنمای شرایط اورژانسی'}
              </div>
            </div>
          </div>
          <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-danger)]" />
        </button>

        {/* Connected Quick Access Hub */}
        <section aria-label="دسترسی سریع بخش‌های پرونده" data-testid="child-quick-hub" className="grid grid-cols-1 divide-y divide-[var(--mano-hairline)] sm:grid-cols-2 sm:divide-y-0">
          <button
            type="button"
            onClick={() => navigate({ name: 'treatment-plan' })}
            data-testid="child-hub-meds"
            className="mano-subrow group flex min-h-[72px] items-center justify-between gap-3 rounded-none px-4 py-3.5 text-right sm:border-b sm:border-e sm:border-[var(--mano-hairline)] sm:px-6"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
                <Pill aria-hidden="true" className="h-5 w-5 shrink-0" />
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
            onClick={() => setG6pdModalOpen(true)}
            data-testid="child-hub-allergies"
            className="mano-subrow group flex min-h-[72px] items-center justify-between gap-3 rounded-none px-4 py-3.5 text-right sm:border-b sm:border-[var(--mano-hairline)] sm:px-6"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]">
                <ShieldAlert aria-hidden="true" className="h-5 w-5 shrink-0" />
              </span>
              <div className="min-w-0">
                <div className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">آلرژی‌ها و فاویسم</div>
                <div className="mt-0.5 break-words text-xs leading-6 text-[var(--mano-muted)]">
                  {childProfile.allergiesFa.trim() || 'بررسی فوری دارو و سپر G6PD'}
                </div>
              </div>
            </div>
            <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'vaccines' })}
            data-testid="child-hub-vaccines"
            className="mano-subrow group flex min-h-[72px] items-center justify-between gap-3 rounded-none px-4 py-3.5 text-right sm:border-e sm:border-[var(--mano-hairline)] sm:px-6"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-info-soft)] text-[var(--mano-info)]">
                <Syringe aria-hidden="true" className="h-5 w-5 shrink-0" />
              </span>
              <div className="min-w-0">
                <div className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">واکسن‌ها</div>
                <div className="mt-0.5 break-words text-xs leading-6 text-[var(--mano-muted)]">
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
            className="mano-subrow group flex min-h-[72px] items-center justify-between gap-3 rounded-none px-4 py-3.5 text-right sm:px-6"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]">
                <CalendarClock aria-hidden="true" className="h-5 w-5 shrink-0" />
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

        {/* Active Child Safety Digest */}
        <HomeActiveSafetyDigestCard embedded />

        {/* Child Vaccination Schedule Tracking */}
        <section
          aria-label="پیگیری مراقبت و واکسیناسیون کودک"
          data-testid="profile-vaccine-tracking"
          className="mano-sheet-section mano-sheet-band-sage min-w-0 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-info-soft)] text-[var(--mano-info)]">
                <Syringe aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
              </span>
              <h2 className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">پیگیری مراقبت و واکسیناسیون کودک</h2>
            </div>
            <span className="rounded-full bg-[var(--mano-surface)]/80 px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-primary)] dark:bg-[var(--mano-primary-soft)]">
              برنامه کشوری واکسن
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'vaccines' })}
            className="group flex min-h-[46px] w-full min-w-0 items-center justify-between gap-3 rounded-[14px] bg-[var(--mano-surface)]/80 px-3.5 py-2 text-right transition-colors hover:bg-[var(--mano-surface)]"
          >
            <span data-testid="profile-vaccine-next-summary" className="min-w-0 text-xs font-semibold leading-6 text-[var(--mano-ink)] [overflow-wrap:anywhere]">
              {activeBirthEpochMs == null
                ? 'تاریخ تولد کودک را در فرم همین صفحه برای زمان‌بندی واکسن‌ها ثبت کنید.'
                : vaccineSummary.nextUpcoming?.definition.titleFa
                  ? `موعد بعدی: ${vaccineSummary.nextUpcoming.definition.titleFa}`
                  : 'در جدول فعلی نوبت آینده‌ای نمایش داده نمی‌شود.'}
            </span>
            <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)] transition-transform group-hover:-translate-x-0.5" />
          </button>
        </section>

        {/* 24-Hour Fever & Medication Timeline */}
        <div data-testid="profile-fever-timeline-section" className="min-w-0 bg-[var(--mano-surface-soft)]/35">
          <FeverDoseTimelineCard compact embedded />
        </div>

        {/* Pharmacy & Clinic Visit Summary Card */}
        <section
          aria-label="گزارش آماده تحویل به داروخانه و مطب"
          data-testid="profile-clinic-summary-section"
          className="mano-sheet-section min-w-0"
        >
          <DisclosureSection
            titleFa="کارت آماده تحویل به داروخانه و مطب (چاپ / PDF)"
            subtitleFa="خلاصه وضعیت کودک، حساسیت‌ها و دوزهای ۲۴ ساعت اخیر برای ارائه به پزشک یا داروساز"
            icon={<ClipboardList aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />}
          >
            <div className="space-y-3 pt-2">
              <button
                type="button"
                data-testid="my-child-open-visit-sheet-btn"
                onClick={() => navigate({ name: 'visit-sheet' })}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-extrabold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)] sm:w-auto"
              >
                <FileText aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>باز کردن برگه یکپارچه ویزیت پزشک و PDF جامع</span>
              </button>
              <PharmacyClinicSummaryCard compact embedded />
            </div>
          </DisclosureSection>
        </section>

        {/* Parent Quick Notes */}
        <section
          aria-label="یادداشت والدین"
          data-testid="child-parent-notes-card"
          className="mano-sheet-section mano-sheet-band-sage space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-surface)] text-[var(--mano-success)]">
                <NotebookPen aria-hidden="true" className="h-5 w-5 shrink-0" />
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--mano-surface)] px-4 text-xs font-bold text-[var(--mano-success)] transition-colors hover:opacity-90"
            >
              <Plus aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{noteComposerOpen ? 'بستن' : 'ثبت جدید'}</span>
            </button>
          </div>

          {noteComposerOpen ? (
            <form onSubmit={handleSaveQuickNote} className="space-y-2.5 border-t border-[var(--mano-hairline)] pt-3">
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
                <Save aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>ذخیره یادداشت در پرونده</span>
              </button>
            </form>
          ) : null}

          <div className="border-t border-[var(--mano-hairline)] pt-2.5">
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

        {/* Profile Editor Form */}
        <form
          onSubmit={handleSaveProfile}
          data-testid="child-profile-form"
          className="mano-sheet-section mano-sheet-band-warm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[var(--mano-plum)]">
                <ClipboardList aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span>فرم کامل پرونده پزشکی کودک</span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
                سن دقیق، وزن، حساسیت‌های دارویی و سابقه بیماری‌های قبلی برای ایمنی دارو و گزارش پزشک
              </p>
            </div>
            <span className="text-xs text-[var(--mano-muted)]">{childProfile.updatedAtLabelFa}</span>
          </div>

          {/* Section 1: Identity, Age & Weight */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="child-alias" className="block text-xs font-bold text-[var(--mano-ink)]">
                نام یا لقب کودک (مثلاً مهراد)
              </label>
              <input
                ref={aliasInputRef}
                id="child-alias"
                data-testid="child-alias-input"
                type="text"
                value={aliasFa}
                onChange={(e) => setAliasFa(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="child-sex" className="block text-xs font-bold text-[var(--mano-ink)]">
                جنسیت بیولوژیک (برای استاندارد WHO)
              </label>
              <select
                id="child-sex"
                data-testid="child-sex-select"
                value={sex}
                onChange={(e) => setSex(e.target.value as 'boy' | 'girl' | 'unset')}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm"
              >
                <option value="unset">انتخاب‌نشده</option>
                <option value="girl">دختر</option>
                <option value="boy">پسر</option>
              </select>
            </div>

            <div>
              <label htmlFor="child-weight" className="block text-xs font-bold text-[var(--mano-ink)]">
                وزن دقیق فعلی (کیلوگرم)
              </label>
              <input
                id="child-weight"
                data-testid="child-weight-input"
                type="text"
                inputMode="decimal"
                value={weightKgText}
                onChange={(e) => {
                  setWeightKgText(e.target.value);
                  setWeightError(null);
                }}
                placeholder="مثلاً ۱۱٫۵ (۱٫۵ تا ۶۰ کیلوگرم)"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="child-birthdate" className="block text-xs font-bold text-[var(--mano-ink)]">
                تاریخ تولد (شمسی یا میلادی · اختیاری)
              </label>
              <input
                id="child-birthdate"
                data-testid="child-birthdate-input"
                type="text"
                value={birthDateInputFa}
                onChange={(e) => {
                  setBirthDateInputFa(e.target.value);
                  setAgeError(null);
                }}
                placeholder="مثلاً ۱۴۰۳/۰۵/۱۲ یا 2024-08-02"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="child-age-months" className="block text-xs font-bold text-[var(--mano-ink)]">
                سن دقیق به ماه (۰ تا ۱۴۴ ماه)
              </label>
              <input
                id="child-age-months"
                data-testid="child-age-months-input"
                type="text"
                inputMode="decimal"
                value={ageMonthsStr}
                onChange={(e) => {
                  setAgeMonthsStr(e.target.value);
                  setAgeError(null);
                }}
                placeholder="مثلاً ۱۸ یا ۲٫۵"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="child-age-band" className="block text-xs font-bold text-[var(--mano-ink)]">
                رده سنی محاسبه‌شده
              </label>
              <select
                id="child-age-band"
                value={derivedBand ?? ''}
                disabled
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm"
              >
                <option value="">سن ثبت نشده یا نیازمند اصلاح است</option>
                {AGE_BANDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.labelFa}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(!hasBirthDate || clearBirthDate) ? (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--mano-muted)]">انتخاب سریع سن دقیق (به ماه):</div>
              <div className="flex flex-wrap gap-1.5">
                {EXACT_AGE_MONTH_PRESETS.map((months) => {
                  const selected = parsedAge === months;
                  return (
                    <button
                      key={months}
                      type="button"
                      data-testid={`child-age-preset-${months}`}
                      onClick={() => {
                        setAgeMonthsStr(String(months));
                        setBirthDateInputFa('');
                        setAgeError(null);
                      }}
                      className={`min-h-[44px] rounded-full border px-3 text-xs font-bold transition-colors ${
                        selected
                          ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)] hover:border-[var(--mano-primary)]'
                      }`}
                    >
                      {toPersianDigits(months)} ماهه
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {hasBirthDate ? (
            <div className="space-y-2 border-t border-[var(--mano-hairline)] pt-3 text-xs leading-6">
              <p>تاریخ تولد در پرونده واکسیناسیون ثبت شده است. با نگه‌داشتن آن، سن از تاریخ تولد محاسبه می‌شود و سن عددی جداگانه ذخیره نمی‌شود.</p>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  data-testid="child-clear-birthdate"
                  checked={clearBirthDate}
                  onChange={(e) => {
                    setClearBirthDate(e.target.checked);
                    if (e.target.checked) setBirthDateInputFa('');
                    setAgeError(null);
                  }}
                  className="mt-1 h-5 w-5 accent-[var(--mano-primary)]"
                />
                <span>حذف تاریخ تولد ثبت‌شده و استفاده از سن عددی را تأیید می‌کنم؛ زمان‌بندی واکسن تا ثبت دوباره تاریخ تولد غیرفعال می‌شود.</span>
              </label>
            </div>
          ) : null}

          {ageError ? <SeverityAlert severity="caution" title="سن ذخیره نشد" body={ageError} testId="child-age-error" /> : null}
          {weightError ? <SeverityAlert severity="caution" title="وزن معتبر نیست" body={weightError} testId="child-weight-error" /> : null}

          {/* Section 2: Drug & Food Allergies */}
          <div className="space-y-2.5 border-t border-[var(--mano-hairline)] pt-4">
            <label htmlFor="child-allergies" className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-danger)]">
              <ShieldAlert aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>حساسیت‌های دارویی، غذایی یا فاویسم (G6PD)</span>
            </label>
            <input
              id="child-allergies"
              data-testid="child-allergies-input"
              type="text"
              value={allergiesFa}
              onChange={(e) => setAllergiesFa(e.target.value)}
              placeholder="مثلاً پنی‌سیلین، ایبوپروفن، پروتئین شیر گاو یا فاقد حساسیت دارویی"
              className="min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm"
            />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="انتخاب سریع حساسیت‌ها">
              {ALLERGY_QUICK_CHIPS_FA.map((tag) => {
                const selected = splitTagsFa(allergiesFa).includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAllergiesFa((prev) => toggleProfileTagFa(prev, tag, NO_ALLERGY_LABEL_FA))}
                    className={`min-h-[44px] rounded-full border px-3 text-xs font-bold transition-colors ${
                      selected
                        ? 'border-[var(--mano-danger)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)] hover:border-[var(--mano-danger)]/50'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Past Medical History */}
          <div className="space-y-2.5 border-t border-[var(--mano-hairline)] pt-4">
            <label htmlFor="child-past-history" className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-plum)]">
              <Stethoscope aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>سابقه بیماری‌های قبلی، بستری یا شرایط زمینه‌ای</span>
            </label>
            <textarea
              id="child-past-history"
              data-testid="child-past-history-input"
              rows={2}
              value={pastMedicalHistoryFa}
              onChange={(e) => setPastMedicalHistoryFa(e.target.value)}
              placeholder="مثلاً تشنج تب‌دار در ۱۴ ماهگی، سابقه خس‌خس تنفسی، فاویسم، بستری قبلی یا بدون سابقه بیماری خاص"
              className="w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-sm leading-6"
            />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="انتخاب سریع سوابق بیماری">
              {PAST_HISTORY_QUICK_CHIPS_FA.map((tag) => {
                const selected = splitTagsFa(pastMedicalHistoryFa).includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setPastMedicalHistoryFa((prev) => toggleProfileTagFa(prev, tag, NO_HISTORY_LABEL_FA))
                    }
                    className={`min-h-[44px] rounded-full border px-3 text-xs font-bold transition-colors ${
                      selected
                        ? 'border-[var(--mano-plum)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)] hover:border-[var(--mano-plum)]/50'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 4: Current Medications */}
          <div className="border-t border-[var(--mano-hairline)] pt-4">
            <label htmlFor="child-current-meds" className="flex items-center gap-1.5 text-xs font-bold text-[var(--mano-ink)]">
              <Pill aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
              <span>داروها و مکمل‌های مصرفی فعلی (اختیاری)</span>
            </label>
            <input
              id="child-current-meds"
              data-testid="child-current-meds-input"
              type="text"
              value={currentMedsFa}
              onChange={(e) => setCurrentMedsFa(e.target.value)}
              placeholder="مثلاً قطره آهن سیدرال، ویتامین D۳ یا اسپری سالبوتامول"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm"
            />
          </div>

          <button
            type="submit"
            data-testid="child-profile-save-btn"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-6 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
          >
            <Save className="h-4 w-4" />
            <span>ذخیره مشخصات کودک</span>
          </button>
        </form>

        {/* Secondary Sections in Clean Progressive Disclosures */}
        <DisclosureSection
          titleFa="مطالب و داروهای نشان‌شده"
          badgeFa={`${toPersianDigits(bookmarkedSlugs.length)} مورد`}
          icon={<Bookmark aria-hidden="true" className="h-4 w-4" />}
          defaultOpen={bookmarkedSlugs.length > 0}
        >
          {bookmarkedSlugs.length === 0 ? (
            <p className="text-xs text-[var(--mano-muted)]">
              هنوز مقاله‌ای را نشان نکرده‌اید. از کتابخانه مقالات یا دارونامه می‌توانید موارد مهم را ذخیره کنید.
            </p>
          ) : (
            <div className="mano-list-divided">
              {bookmarkedSlugs.map((slug) => {
                const art = getArticleBySlug(slug);
                const med = getMedicationBySlug(slug);
                const label = art?.titleFa || med?.nameFa || slug;
                return (
                  <div
                    key={slug}
                    className="flex items-center justify-between gap-2 py-2.5"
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
                      {art ? <BookOpen className="h-4 w-4 shrink-0" /> : <Pill className="h-4 w-4 shrink-0" />}
                      <span>{label}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(slug)}
                      aria-label="حذف نشان"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-xs text-[var(--mano-danger)] hover:bg-[var(--mano-danger-soft)]"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </DisclosureSection>

        <DisclosureSection
          titleFa="پیش‌نویس‌های ویزیت، تغذیه و اسکن شربت"
          badgeFa={`${toPersianDigits(savedVisitDrafts.length + nutritionPlans.length + savedSyrupScans.length)} ثبت`}
          icon={<FileText aria-hidden="true" className="h-4 w-4" />}
          tone="sage"
        >
          <div className="mano-split-grid">
            <div className="space-y-3 py-2 lg:pe-5">
              <h3 className="font-display-fa flex items-center gap-2 text-sm font-extrabold">
                <FileText className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
                <span>پیش‌نویس‌های ویزیت پزشک ({toPersianDigits(savedVisitDrafts.length)})</span>
              </h3>
              {savedVisitDrafts.length === 0 ? (
                <p className="text-xs text-[var(--mano-muted)]">
                  هنوز خلاصه ویزیتی ذخیره نشده است. از بالای بخش علائم یا داروها می‌توانید خلاصه ویزیت بسازید.
                </p>
              ) : (
                <div className="mano-list-divided">
                  {savedVisitDrafts.map((d) => (
                    <div key={d.id} className="py-2.5 text-xs leading-5">
                      <div className="flex items-center justify-between font-bold">
                        <span>{d.titleFa}</span>
                        <button
                          type="button"
                          onClick={() => deleteVisitDraft(d.id)}
                          aria-label="حذف پیش‌نویس"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--mano-danger)] hover:bg-[var(--mano-danger-soft)]"
                        >
                          <Trash2 className="h-4 w-4 shrink-0" />
                        </button>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-[var(--mano-muted)]">{d.draftTextFa}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 py-2 lg:ps-5">
              <h3 className="font-display-fa flex items-center gap-2 text-sm font-extrabold">
                <Utensils className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
                <span>تاریخچه تغذیه و اسکن شربت</span>
              </h3>
              <div className="mano-list-divided text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <span>برنامه‌های غذایی ذخیره‌شده:</span>
                  <strong className="tabular-nums">{toPersianDigits(nutritionPlans.length)} مورد</strong>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span>بطری‌های شربت اسکن‌شده و تاییدشده:</span>
                  <strong className="tabular-nums">{toPersianDigits(savedSyrupScans.length)} مورد</strong>
                </div>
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
          </div>
        </DisclosureSection>

        <LabRangeWorksheet embedded />

        <DisclosureSection
          titleFa="حساب آنلاین و همگام‌سازی"
          subtitleFa="ورود یا ثبت‌نام حساب آنلاین (مستقل از داده‌های محلی همین دستگاه)"
          icon={<UserCheck aria-hidden="true" className="h-4 w-4" />}
        >
          <OnlineAccountPanel embedded />
        </DisclosureSection>

        <DisclosureSection
          titleFa="پشتیبان رمزدار و بازیابی فایل"
          subtitleFa="دریافت یا بازیابی فایل رمزگذاری‌شده روی دستگاه بدون ارسال به سرور"
          icon={<LockKeyhole aria-hidden="true" className="h-4 w-4" />}
        >
          <LocalBackupPanel embedded />
        </DisclosureSection>

        <DisclosureSection
          titleFa="حریم خصوصی و مدیریت داده‌های این مرورگر"
          subtitleFa="مشاهده وضعیت ذخیره‌سازی محلی یا پاک‌سازی کامل داده‌های همین دستگاه"
          icon={<Database aria-hidden="true" className="h-4 w-4" />}
          tone="warm"
        >
          <div className="space-y-4">
            <SeverityAlert
              severity="info"
              title="سوابق و پیش‌نویس‌ها در مرورگر همین دستگاه ذخیره می‌شوند"
              body="این پرونده به‌صورت محلی روی همین دستگاه نگهداری می‌شود و مستقل از حساب آنلاین است. ورود یا خروج از حساب، ثبت‌های محلی را بدون درخواست شما منتقل یا پاک نمی‌کند. روی دستگاه مشترک، پس از پایان کار از دکمه پاک‌سازی داده‌های محلی استفاده کنید."
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--mano-hairline)] pt-3">
              <div className="flex items-center gap-2.5 text-xs">
                <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--mano-danger)]" />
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
            </div>
          </div>
        </DisclosureSection>
      </div>

      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
      <G6pdQuickCheckModal
        open={g6pdModalOpen}
        shieldEnabled={g6pdShieldEnabled}
        currentMedsFa={childProfile.currentMedsFa ?? ''}
        treatmentMedNamesFa={treatmentMedNamesFa}
        onToggleShield={handleToggleG6pdShield}
        onClose={() => setG6pdModalOpen(false)}
      />
      <G6pdHouseholdAuditModal
        open={householdAuditOpen}
        auditStates={householdAuditStates}
        readiness={homeReadinessSummary}
        onSetItemState={handleSetHouseholdAuditItem}
        onResetAudit={handleResetHouseholdAudit}
        onClose={() => setHouseholdAuditOpen(false)}
      />
    </div>
  );
};
