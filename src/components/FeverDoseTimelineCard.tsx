import React, { useRef, useState } from 'react';
import { Clock, Copy, Pill, Plus, Thermometer, Trash2, X } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import {
  buildDoctorTimelineReportFa,
  formatTempC,
  formatRecordedMassFa,
  formatRecordedWeightMassFa,
  mergedChronologicalEvents,
} from '../domain/feverDoseTimelineEngine.ts';
import {
  TIMELINE_DOSE_UNITS,
  TIMELINE_TEMPERATURE_SITES,
  formatTimelineDateTimeInput,
  validateTimelineDose,
  parseReportedLiquidLabel,
  validateTimelineTemperature,
} from '../domain/timelineEntryInput.ts';
import { clinicalRuleReviewStatus } from '../domain/clinicalRuleReview.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { AccessibleDialog } from './AccessibleDialog.tsx';
import { PharmacyClinicSummaryCard } from './PharmacyClinicSummaryCard.tsx';

interface FeverDoseTimelineCardProps {
  compact?: boolean;
}

export const FeverDoseTimelineCard: React.FC<FeverDoseTimelineCardProps> = ({ compact = false }) => {
  const {
    timelineSnapshot,
    childProfile,
    addTempLog,
    deleteTempLog,
    addDoseLog,
    deleteDoseLog,
    notify,
  } = useMano();

  const [tempModalOpen, setTempModalOpen] = useState(false);
  const [doseModalOpen, setDoseModalOpen] = useState(false);
  const tempTitleRef = useRef<HTMLHeadingElement>(null);
  const doseTitleRef = useRef<HTMLHeadingElement>(null);
  const [tempError, setTempError] = useState<string | null>(null);
  const [doseError, setDoseError] = useState<string | null>(null);

  const [tempInput, setTempInput] = useState('');
  const [tempSite, setTempSite] = useState('');
  const [tempTime, setTempTime] = useState('');
  const [tempCaregiver, setTempCaregiver] = useState('');
  const [tempNote, setTempNote] = useState('');

  const [doseMedSlug, setDoseMedSlug] = useState<'' | 'acetaminophen' | 'ibuprofen'>('');
  const [doseForm, setDoseForm] = useState('');
  const [doseMl, setDoseMl] = useState('');
  const [doseUnit, setDoseUnit] = useState('');
  const [labelMg, setLabelMg] = useState('');
  const [labelMl, setLabelMl] = useState('');
  const [labelConfirmed, setLabelConfirmed] = useState(false);
  const [weightAtDose, setWeightAtDose] = useState('');
  const clearLabelEvidence = () => { setLabelMg(''); setLabelMl(''); setLabelConfirmed(false); setWeightAtDose(''); };
  const [doseTime, setDoseTime] = useState('');
  const [doseCaregiver, setDoseCaregiver] = useState('');
  const [doseNote, setDoseNote] = useState('');
  const [entryNowMs, setEntryNowMs] = useState(() => Date.now());

  const events = mergedChronologicalEvents(timelineSnapshot);
  const displayEvents = compact ? events.slice(0, 4) : events;
  const validTemperature = validateTimelineTemperature(tempInput, tempSite, tempTime, entryNowMs);
  const validDose = validateTimelineDose({ medication: doseMedSlug, formulation: doseForm, amount: doseMl, unit: doseUnit, dateTime: doseTime }, entryNowMs);

  const openTemperatureForm = () => {
    setEntryNowMs(Date.now());
    setTempInput(''); setTempSite(''); setTempTime(''); setTempCaregiver(''); setTempNote('');
    setTempError(null);
    setTempModalOpen(true);
  };
  const openDoseForm = () => {
    setEntryNowMs(Date.now());
    setDoseMedSlug(''); setDoseForm(''); setDoseMl(''); setDoseUnit(''); setDoseTime(''); setDoseCaregiver(''); setDoseNote('');
    clearLabelEvidence();
    setDoseError(null);
    setDoseModalOpen(true);
  };

  const handleSaveTemp = (e: React.FormEvent) => {
    e.preventDefault();
    const validated = validateTimelineTemperature(tempInput, tempSite, tempTime);
    if (!validated) {
      setTempError('دمای اندازه‌گیری‌شده، روش اندازه‌گیری و زمان واقعی معتبر و غیرآینده را وارد کنید.');
      tempTitleRef.current?.focus();
      return;
    }
    addTempLog({
      tempCelsius: validated.temperatureCelsius,
      measuredAtMs: validated.measuredAtMs,
      siteFa: tempSite,
      caregiverFa: tempCaregiver.trim() || 'ثبت‌کننده مشخص نشده',
      noteFa: tempNote,
    });
    setTempModalOpen(false);
    setTempNote('');
  };

  const handleSaveDose = (e: React.FormEvent) => {
    e.preventDefault();
    const validated = validateTimelineDose({ medication: doseMedSlug, formulation: doseForm, amount: doseMl, unit: doseUnit, dateTime: doseTime });
    if (!validated) {
      setDoseError('داروی مصرف‌شده، شکل و غلظت، مقدار مثبت با واحد و زمان واقعی غیرآینده را کامل کنید.');
      doseTitleRef.current?.focus();
      return;
    }
    addDoseLog({
      medicationSlug: doseMedSlug,
      administeredAtMs: validated.administeredAtMs,
      medicationNameFa: doseMedSlug === 'acetaminophen' ? 'استامینوفن کودکان' : 'ایبوپروفن کودکان',
      dosageFormFa: doseForm.trim(),
      reportedLiquidLabel: doseUnit === 'mL' ? parseReportedLiquidLabel({ medication: doseMedSlug, strengthMg: labelMg, perMl: labelMl, confirmed: labelConfirmed, weightAtDoseKg: weightAtDose }) : null,
      volumeMlText: validated.amountText,
      caregiverFa: doseCaregiver.trim(),
      noteFa: doseNote,
    });
    setDoseModalOpen(false);
    setDoseCaregiver('');
    setDoseNote('');
  };

  const handleCopySummary = async () => {
    const text = buildDoctorTimelineReportFa(timelineSnapshot, childProfile);
    try {
      await navigator.clipboard.writeText(text);
      notify('گزارش ۲۴ ساعته تب و دارو برای ارائه به پزشک کپی شد.', 'success');
    } catch {
      notify('امکان کپی خودکار نبود؛ می‌توانید موارد لیست را مطالعه کنید.', 'caution' as 'info');
    }
  };

  const acetStatus = timelineSnapshot.acetaminophenStatus;
  const ibuStatus = timelineSnapshot.ibuprofenStatus;

  const trackMeta = [
    { status: acetStatus, latinName: 'Acetaminophen', barClass: 'bg-[#0F5C58] dark:bg-[#66DFD1]', countClass: 'text-[#0F5C58] dark:text-[#66DFD1]' },
    { status: ibuStatus, latinName: 'Ibuprofen', barClass: 'bg-[#165E7D] dark:bg-[#75C9EE]', countClass: 'text-[#165E7D] dark:text-[#75C9EE]' },
  ];

  const fieldClass =
    'mt-1.5 min-h-[46px] w-full rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] px-3.5 text-sm text-[#122B2A] transition-colors focus:border-[#0F5C58] focus:bg-white dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE] dark:focus:border-[#66DFD1]';

  return (
    <section
      data-testid="fever-dose-timeline-card"
      className={compact ? "mano-flow-section min-w-0 p-3 sm:p-5" : "min-w-0 rounded-[22px] border border-[#E5E0D5] bg-[#FFFFFF] p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:bg-[#122226]"}
    >
      <div className="space-y-3">
        <div>
          <h2 className="font-display-fa text-base font-bold text-[#122B2A] dark:text-[#F6F4EE]">
            خط زمانی ۲۴ ساعته تب و داروها
          </h2>
          <p className="mt-0.5 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
            ثبت ساعت دقیق دما و نوبت تب‌بر برای پیشگیری از تداخل و تکرار زودتر از موعد
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openTemperatureForm}
            data-testid="timeline-add-temp-btn"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[#0F5C58] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618] dark:hover:bg-[#4CC9B8]"
          >
            <Plus className="h-4 w-4" />
            <span>ثبت دما</span>
          </button>

          <button
            type="button"
            onClick={openDoseForm}
            data-testid="timeline-add-dose-btn"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-[#BCDCE9] bg-[#E1F1F7] px-3.5 text-xs font-bold text-[#124C66] transition-colors hover:border-[#165E7D] dark:border-[#28536B] dark:bg-[#142E3D] dark:text-[#75C9EE]"
          >
            <Pill className="h-4 w-4 text-[#165E7D] dark:text-[#75C9EE]" />
            <span>ثبت نوبت دارو</span>
          </button>

          {events.length > 0 ? (
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border border-[#E5E0D5] px-3 text-xs font-semibold text-[#476260] hover:border-[#0F5C58] hover:text-[#0F5C58] dark:border-[#264148] dark:text-[#A4BEB9]"
            >
              <Copy className="h-4 w-4" />
              <span>کپی گزارش پزشک</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Dual Visual Safety-Interval Tracks (Emerald Acetaminophen & Lagoon Ibuprofen) */}
      <div className={`mt-4 grid grid-cols-1 gap-2.5 ${compact ? '' : 'md:grid-cols-2'}`}>
        {trackMeta.map(({ status: st, latinName, barClass, countClass }) => {
          const pct = st.maxDoses24h > 0 ? Math.min(100, Math.round((st.dosesLast24h / st.maxDoses24h) * 100)) : 0;
          const activeBarClass = st.severity === 'danger' ? 'bg-[#B84231] dark:bg-[#F49586]' : barClass;
          return (
            <div
              key={st.medicationKey}
              className={`rounded-[16px] border p-3 text-xs leading-5 ${
                st.severity === 'danger'
                  ? 'border-[#F2C9BE] bg-[#FCECE7] text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#FCECE7]'
                  : st.severity === 'success'
                    ? 'border-[#C4E0C7] bg-[#E7F3E8] text-[#122B2A] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#E7F3E8]'
                    : 'border-[#E5E0D5] bg-[#FBF9F4] text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold">{st.medFamilyLabelFa}</span>
                <span className="text-[11px] font-semibold text-[#476260] dark:text-[#A4BEB9]">{latinName}</span>
              </div>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E1F3F0] dark:bg-[#122226]">
                <div
                  className={`h-full rounded-full transition-all ${activeBarClass}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                <span className={`font-bold tabular-nums ${st.severity === 'danger' ? 'text-[#B84231] dark:text-[#F49586]' : countClass}`}>
                  {toPersianDigits(st.dosesLast24h)} از {toPersianDigits(st.maxDoses24h)} نوبت (۲۴س)
                </span>
                <span className="min-w-0 break-words text-[#476260] dark:text-[#A4BEB9]">{st.statusMessageFa}</span>
              </div>

              {st.dosesLast24h > 0 ? <p className="mt-2 break-words text-[11px] leading-5 text-[#476260] dark:text-[#A4BEB9]" data-testid={`recorded-mass-${st.medicationKey}`}>{formatRecordedMassFa(st.recordedMass)}</p> : null}
              {st.dosesLast24h > 0 ? <p className="mt-1 break-words text-[11px] leading-5 text-[#476260] dark:text-[#A4BEB9]" data-testid={`recorded-weight-mass-${st.medicationKey}`}>{formatRecordedWeightMassFa(st.recordedWeightMass)}</p> : null}

              {st.nextSafeDoseTimeLabelFa ? (
                <div
                  data-testid={`next-safe-dose-${st.medicationKey}`}
                  className="mt-2 flex items-center justify-between gap-2 rounded-[10px] border border-[#F2C9BE] bg-white/85 px-2.5 py-1.5 text-[11px] font-extrabold text-[#B84231] dark:border-[#6B3934] dark:bg-[#122226] dark:text-[#F49586]"
                >
                  <span>پایان حداقل فاصله زمانی (نه مجوز مصرف):</span>
                  <span className="tabular-nums">ساعت {toPersianDigits(st.nextSafeDoseTimeLabelFa)}</span>
                </div>
              ) : st.dosesLast24h > 0 ? (
                <div
                  data-testid={`next-safe-dose-${st.medicationKey}`}
                  className="mt-2 flex flex-wrap items-center gap-2 rounded-[10px] border border-[#E5E0D5] bg-white/75 px-2.5 py-1 text-[11px] font-bold text-[#476260] dark:border-[#264148] dark:bg-[#122226] dark:text-[#A4BEB9]"
                >
                  <span>{st.severity === 'danger' ? 'پیش از نوبت دیگر هماهنگ کنید' : 'فقط فاصله زمانی بررسی شده؛ ایمنی دوز تأیید نشده'}</span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {(acetStatus.duplicateCaregiverWarningFa || ibuStatus.duplicateCaregiverWarningFa) ? (
        <div
          data-testid="duplicate-caregiver-guard"
          role="status"
          className="mt-3 space-y-1 rounded-[14px] border border-[#F2C9BE] bg-[#FCECE7] p-3 text-xs font-bold leading-5 text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]"
        >
          {acetStatus.duplicateCaregiverWarningFa ? <p>{acetStatus.duplicateCaregiverWarningFa}</p> : null}
          {ibuStatus.duplicateCaregiverWarningFa ? <p>{ibuStatus.duplicateCaregiverWarningFa}</p> : null}
        </div>
      ) : null}

      <p className="mt-3 text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">این جدول فقط زمان و تعداد نوبت‌های ثبت‌شده را بررسی می‌کند؛ مقدار کل، غلظت، وزن و تداخلات تأیید نشده‌اند. نبود ثبت به معنی عدم مصرف نیست.</p>

      <p data-testid="clinical-rule-review-notice" className="text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">{clinicalRuleReviewStatus().noticeFa}</p>
      {/* Chronological Event Feed */}
      <div className="mt-4">
        {displayEvents.length === 0 ? (
          <div className="rounded-[14px] border border-dashed border-[#E5E0D5] bg-[#FBF9F4]/80 p-4 text-center text-xs leading-5 text-[#476260] dark:border-[#264148] dark:bg-[#192F34]/50 dark:text-[#A4BEB9]">
            هنوز دما یا دارویی در ۲۴ ساعت گذشته ثبت نشده است. با دکمه‌های بالا اولین نوبت را ثبت کنید.
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E0D5] dark:divide-[#264148]">
            {displayEvents.map((ev) => (
              <li key={ev.key} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      ev.kind === 'temp'
                        ? 'border-[#EAD19E] bg-[#FBF1DC] text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]'
                        : 'border-[#BCE2DC] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#265553] dark:bg-[#143232] dark:text-[#66DFD1]'
                    }`}
                  >
                    {ev.kind === 'temp' ? (
                      <Thermometer className="h-4 w-4" />
                    ) : (
                      <Pill className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    {ev.kind === 'temp' ? (
                      <>
                        <div className="font-bold tabular-nums text-[#122B2A] dark:text-[#F6F4EE]">
                          {formatTempC(ev.temp.tempCelsius)} · {ev.temp.siteFa}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[#476260] dark:text-[#A4BEB9]">
                          <Clock className="h-3 w-3" />
                          <span className="tabular-nums">{ev.temp.timeLabelFa}</span>
                          <span>·</span>
                          <span>{ev.temp.caregiverFa}</span>
                          {ev.temp.noteFa ? <span>· {ev.temp.noteFa}</span> : null}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                          {ev.dose.medicationNameFa} ·{' '}
                          <span className="tabular-nums text-[#0F5C58] dark:text-[#66DFD1]">
                            {ev.dose.volumeMlText}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[#476260] dark:text-[#A4BEB9]">
                          <Clock className="h-3 w-3" />
                          <span className="tabular-nums">{ev.dose.givenAtLabelFa}</span>
                          <span>·</span>
                          <span>{ev.dose.dosageFormFa}</span>
                          {ev.dose.caregiverFa ? <span>· توسط {ev.dose.caregiverFa}</span> : null}
                          {ev.dose.noteFa ? <span>· {ev.dose.noteFa}</span> : null}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    ev.kind === 'temp' ? deleteTempLog(ev.temp.id) : deleteDoseLog(ev.dose.id)
                  }
                  aria-label="حذف ثبت"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#476260] hover:bg-[#FCECE7] hover:text-[#B84231] dark:text-[#A4BEB9] dark:hover:bg-[#3A201E] dark:hover:text-[#F49586]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!compact ? (
        <div className="mt-4">
          <PharmacyClinicSummaryCard />
        </div>
      ) : null}

      {/* Add Temp Modal */}
      {tempModalOpen ? (
        <AccessibleDialog
          id="mano-temperature-entry-dialog"
          label="ثبت دمای جدید کودک"
          initialFocusRef={tempTitleRef}
          fallbackFocusId="mano-main-content"
          onClose={() => setTempModalOpen(false)}
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1618]/72 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-[20px] border border-[#E5E0D5] bg-white p-5 outline-none dark:border-[#264148] dark:bg-[#122226] sm:p-6"
        >
          <form onSubmit={handleSaveTemp} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 ref={tempTitleRef} tabIndex={-1} className="font-display-fa min-w-0 break-words text-base font-bold text-[#122B2A] outline-none dark:text-[#F6F4EE]">ثبت دمای جدید</h3>
              <button
                type="button"
                onClick={() => setTempModalOpen(false)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#476260] hover:bg-[#F1F7F5] dark:text-[#A4BEB9] dark:hover:bg-[#192F34]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {tempError ? <p role="alert" className="rounded-xl border border-[#F2C9BE] bg-[#FCECE7] p-3 text-xs leading-6 text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">{tempError}</p> : null}

            <div>
              <label htmlFor="timeline-temp-input" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                عدد دماسنج (°C)
              </label>
              <input
                id="timeline-temp-input"
                data-testid="timeline-temp-input"
                type="text"
                inputMode="decimal"
                value={tempInput}
                onChange={(e) => setTempInput(e.target.value)}
                placeholder="مثلاً 38.4"
                className={`${fieldClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="timeline-temp-site-select" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                روش و محل اندازه‌گیری
              </label>
              <select
                id="timeline-temp-site-select"
                data-testid="timeline-temp-site-select"
                value={tempSite}
                onChange={(e) => setTempSite(e.target.value)}
                className={fieldClass}
              >
                <option value="" disabled>روش واقعی اندازه‌گیری را انتخاب کنید</option>
                {TIMELINE_TEMPERATURE_SITES.map((site) => <option key={site} value={site}>{site}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="timeline-temp-time-input" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">زمان واقعی اندازه‌گیری</label>
              <input
                id="timeline-temp-time-input"
                data-testid="timeline-temp-time-input"
                type="datetime-local"
                value={tempTime}
                max={formatTimelineDateTimeInput(entryNowMs)}
                onChange={(e) => { setEntryNowMs(Date.now()); setTempTime(e.target.value); }}
                className={fieldClass}
              />
            </div>

            <div>
              <p className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                ثبت‌کننده و یادداشت (اختیاری)
              </p>
              <div className="mt-1.5 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
                <input
                  type="text"
                  aria-label="ثبت‌کننده دما (اختیاری)"
                  value={tempCaregiver}
                  onChange={(e) => setTempCaregiver(e.target.value)}
                  placeholder="مادر / پدر"
                  className="min-h-[46px] rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] px-3.5 text-sm text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
                />
                <input
                  type="text"
                  aria-label="یادداشت دما (اختیاری)"
                  value={tempNote}
                  onChange={(e) => setTempNote(e.target.value)}
                  placeholder="حال عمومی..."
                  className="min-h-[46px] rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] px-3.5 text-sm text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
                />
              </div>
            </div>

            <button
              type="submit"
              data-testid="timeline-temp-save-btn"
              disabled={!validTemperature}
              className="min-h-[48px] w-full rounded-[14px] bg-[#0F5C58] px-4 text-sm font-bold text-white hover:bg-[#0B4643] disabled:opacity-50 dark:bg-[#66DFD1] dark:text-[#0B1618] dark:hover:bg-[#4CC9B8]"
            >
              ذخیره دما در جدول ۲۴ ساعته
            </button>
          </form>
        </AccessibleDialog>
      ) : null}

      {/* Add Dose Modal */}
      {doseModalOpen ? (
        <AccessibleDialog
          id="mano-dose-entry-dialog"
          label="ثبت نوبت داروی تب‌بر"
          describedBy="mano-dose-entry-description"
          initialFocusRef={doseTitleRef}
          fallbackFocusId="mano-main-content"
          onClose={() => setDoseModalOpen(false)}
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1618]/72 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-[20px] border border-[#E5E0D5] bg-white p-5 outline-none dark:border-[#264148] dark:bg-[#122226] sm:p-6"
        >
          <form onSubmit={handleSaveDose} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 ref={doseTitleRef} tabIndex={-1} className="font-display-fa min-w-0 break-words text-base font-bold text-[#122B2A] outline-none dark:text-[#F6F4EE]">ثبت مصرف واقعی دارو</h3>
              <button
                type="button"
                onClick={() => setDoseModalOpen(false)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#476260] hover:bg-[#F1F7F5] dark:text-[#A4BEB9] dark:hover:bg-[#192F34]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p id="mano-dose-entry-description" className="text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">
              فقط مقداری را ثبت کنید که واقعاً مصرف شده است. این فرم پیشنهاد یا تأیید دوز نیست؛ مقدار، غلظت و زمان را از مصرف واقعی ثبت کنید.
            </p>
            {doseError ? <p role="alert" className="rounded-xl border border-[#F2C9BE] bg-[#FCECE7] p-3 text-xs leading-6 text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">{doseError}</p> : null}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="timeline-dose-acetaminophen-btn"
                aria-pressed={doseMedSlug === 'acetaminophen'}
                onClick={() => {
                  setDoseMedSlug('acetaminophen');
                  setDoseForm(''); clearLabelEvidence();
                }}
                className={`min-h-[46px] rounded-[14px] border text-xs font-bold transition-colors ${
                  doseMedSlug === 'acetaminophen'
                    ? 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#143232] dark:text-[#66DFD1]'
                    : 'border-[#E5E0D5] text-[#476260] dark:border-[#264148] dark:text-[#A4BEB9]'
                }`}
              >
                خانواده استامینوفن
              </button>
              <button
                type="button"
                data-testid="timeline-dose-ibuprofen-btn"
                aria-pressed={doseMedSlug === 'ibuprofen'}
                onClick={() => {
                  setDoseMedSlug('ibuprofen');
                  setDoseForm(''); clearLabelEvidence();
                }}
                className={`min-h-[46px] rounded-[14px] border text-xs font-bold transition-colors ${
                  doseMedSlug === 'ibuprofen'
                    ? 'border-[#165E7D] bg-[#E1F1F7] text-[#165E7D] dark:border-[#75C9EE] dark:bg-[#142E3D] dark:text-[#75C9EE]'
                    : 'border-[#E5E0D5] text-[#476260] dark:border-[#264148] dark:text-[#A4BEB9]'
                }`}
              >
                خانواده ایبوپروفن
              </button>
            </div>

            <div>
              <label htmlFor="timeline-dose-form-input" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">شکل و غلظت واقعی روی برچسب دارو</label>
              <input
                id="timeline-dose-form-input"
                data-testid="timeline-dose-form-input"
                type="text"
                value={doseForm}
                onChange={(e) => { setDoseForm(e.target.value); setLabelConfirmed(false); }}
                placeholder="عیناً مطابق برچسب داروی مصرف‌شده"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="timeline-dose-amount-input" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                حجم یا مقدار مصرف‌شده
              </label>
              <input
                id="timeline-dose-amount-input"
                data-testid="timeline-dose-amount-input"
                type="text"
                inputMode="decimal"
                value={doseMl}
                onChange={(e) => setDoseMl(e.target.value)}
                placeholder="عدد مقدار واقعاً مصرف‌شده"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="timeline-dose-unit-select" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">واحد مقدار مصرف‌شده</label>
              <select
                id="timeline-dose-unit-select"
                data-testid="timeline-dose-unit-select"
                value={doseUnit}
                onChange={(e) => { setDoseUnit(e.target.value); clearLabelEvidence(); }}
                className={fieldClass}
              >
                <option value="" disabled>واحد واقعی را انتخاب کنید</option>
                {TIMELINE_DOSE_UNITS.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </div>

            {doseUnit === 'mL' && doseMedSlug !== '' ? (
              <fieldset className="space-y-2 border-t border-[#E5E0D5] pt-3 dark:border-[#264148]">
                <legend className="font-bold text-xs">غلظت ثبت‌شده روی برچسب (اختیاری)</legend>
                <p className="text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">اگر مطمئن نیستید، این قسمت را خالی بگذارید. ثبت مصرف حفظ می‌شود اما مقدار میلی‌گرم نامعلوم خواهد بود. برای محاسبه، شکل دارو را دقیقاً «قطره»، «شربت» یا «سوسپانسیون» وارد کنید؛ در صورت نوشتن غلظت در متن، باید با اعداد زیر یکسان باشد.</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="text-xs font-bold">مقدار ماده مؤثره (mg)
                    <input data-testid="timeline-label-mg" inputMode="decimal" value={labelMg} onChange={e => { setLabelMg(e.target.value); setLabelConfirmed(false); }} className={fieldClass} />
                  </label>
                  <label className="text-xs font-bold">در حجم درج‌شده (mL)
                    <input data-testid="timeline-label-ml" inputMode="decimal" value={labelMl} onChange={e => { setLabelMl(e.target.value); setLabelConfirmed(false); }} className={fieldClass} />
                  </label>
                </div>
                <label className="flex items-start gap-2 text-xs leading-6">
                  <input type="checkbox" data-testid="timeline-label-confirm" checked={labelConfirmed} onChange={e => setLabelConfirmed(e.target.checked)} className="mt-1 h-5 w-5 shrink-0" />
                  <span>برچسب همین فرآورده را خوانده‌ام؛ فقط ماده مؤثره انتخاب‌شده را دارد و اعداد بالا عیناً از برچسب وارد شده‌اند. این تأیید خانواده است، نه تأیید داروساز.</span>
                </label>
                <label className="block text-xs font-bold">وزن اندازه‌گیری‌شده مربوط به همین نوبت (kg، اختیاری)
                  <input data-testid="timeline-weight-at-dose" inputMode="decimal" value={weightAtDose} onChange={e => setWeightAtDose(e.target.value)} className={fieldClass} />
                </label>
                <p className="text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">وزن فعلی پرونده به گذشته تعمیم داده نمی‌شود. فقط وزن اندازه‌گیری‌شده مرتبط با این نوبت را وارد کنید؛ محدوده محاسباتی ابزار ۳ تا ۴۰ کیلوگرم است. وزن خارج از محدوده برای محاسبه وزنی استفاده نمی‌شود.</p>
                {labelConfirmed && !parseReportedLiquidLabel({ medication: doseMedSlug, strengthMg: labelMg, perMl: labelMl, confirmed: labelConfirmed }) ? <p role="status" className="text-xs font-bold text-[#B84231] dark:text-[#F49586]">اطلاعات غلظت ناقص یا نامعتبر است؛ مقدار قابل محاسبه نیست.</p> : null}
              </fieldset>
            ) : null}

            <div>
              <label htmlFor="timeline-dose-time-input" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">زمان واقعی مصرف دارو</label>
              <input
                id="timeline-dose-time-input"
                data-testid="timeline-dose-time-input"
                type="datetime-local"
                value={doseTime}
                max={formatTimelineDateTimeInput(entryNowMs)}
                onChange={(e) => { setEntryNowMs(Date.now()); setDoseTime(e.target.value); setWeightAtDose(''); }}
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="timeline-dose-caregiver-input" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">ثبت‌کننده / مراقب (برای جلوگیری از دوز تکراری)</label>
              <input
                id="timeline-dose-caregiver-input"
                type="text"
                value={doseCaregiver}
                onChange={(e) => setDoseCaregiver(e.target.value)}
                placeholder="مثلاً مادر، پدر یا پرستار"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="timeline-dose-note-input" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">یادداشت (اختیاری)</label>
              <input
                id="timeline-dose-note-input"
                type="text"
                value={doseNote}
                onChange={(e) => setDoseNote(e.target.value)}
                placeholder="پس از غذا / سرنگ مدرج..."
                className={fieldClass}
              />
            </div>

            {((doseMedSlug === 'acetaminophen' && acetStatus.duplicateCaregiverWarningFa) ||
              (doseMedSlug === 'ibuprofen' && ibuStatus.duplicateCaregiverWarningFa)) ? (
              <div className="rounded-xl border border-[#F2C9BE] bg-[#FCECE7] p-3 text-xs font-bold leading-5 text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">
                {doseMedSlug === 'acetaminophen'
                  ? acetStatus.duplicateCaregiverWarningFa
                  : ibuStatus.duplicateCaregiverWarningFa}
              </div>
            ) : null}

            <button
              type="submit"
              data-testid="timeline-dose-save-btn"
              disabled={!validDose}
              className="min-h-[48px] w-full rounded-[14px] bg-[#0F5C58] px-4 text-sm font-bold text-white hover:bg-[#0B4643] disabled:opacity-50 dark:bg-[#66DFD1] dark:text-[#0B1618] dark:hover:bg-[#4CC9B8]"
            >
              ثبت نوبت در جدول ایمنی
            </button>
          </form>
        </AccessibleDialog>
      ) : null}
    </section>
  );
};
