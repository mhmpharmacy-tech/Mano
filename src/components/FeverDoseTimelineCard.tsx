import React, { useId, useRef, useState } from 'react';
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
import { RecordedFeverChart } from './RecordedFeverChart.tsx';

interface FeverDoseTimelineCardProps {
  shieldEnabled?: boolean;
  compact?: boolean;
  embedded?: boolean;
}

export const FeverDoseTimelineCard: React.FC<FeverDoseTimelineCardProps> = ({ compact = false, embedded = false, shieldEnabled }) => {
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
  const [showAllEvents, setShowAllEvents] = useState(false);
  const feedId = useId();
  const displayEvents = compact && !showAllEvents ? events.slice(0, 4) : events;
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
    { status: acetStatus, latinName: 'Acetaminophen', barClass: 'bg-[var(--mano-primary)]', countClass: 'text-[var(--mano-primary)]' },
    { status: ibuStatus, latinName: 'Ibuprofen', barClass: 'bg-[var(--mano-info)]', countClass: 'text-[var(--mano-info)]' },
  ];

  const fieldClass =
    'mt-1.5 min-h-[46px] w-full rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3.5 text-sm text-[var(--mano-ink)] transition-colors focus:border-[var(--mano-primary)] focus:bg-[var(--mano-surface)] dark:bg-[var(--mano-surface-soft)]';

  return (
    <section
      data-testid="fever-dose-timeline-card" data-reference-timeline
      className={embedded ? "min-w-0 p-4 sm:p-5" : compact ? "mano-flow-section min-w-0 p-3 sm:p-5" : "mano-card min-w-0 p-5"}
    >
      <div className="space-y-3">
        <div>
          <h2 className="font-display-fa text-base font-bold text-[var(--mano-ink)]">
            خط زمانی ۲۴ ساعته تب و داروها
          </h2>
          <p className="mt-0.5 text-xs leading-5 text-[var(--mano-muted)]">
            ثبت ساعت دقیق دما و نوبت تب‌بر برای پیشگیری از تداخل و تکرار زودتر از موعد
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={openTemperatureForm}
            data-testid="timeline-add-temp-btn"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] bg-[var(--mano-primary)] px-4 py-3 text-xs font-bold text-[var(--mano-on-primary)] transition-colors hover:bg-[var(--mano-primary-hover)]"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>ثبت دما</span>
          </button>

          <button
            type="button"
            onClick={openDoseForm}
            data-testid="timeline-add-dose-btn"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] px-4 py-3 text-xs font-bold text-[var(--mano-info-ink)] transition-colors hover:border-[var(--mano-info)] dark:text-[var(--mano-info)]"
          >
            <Pill className="h-4 w-4 shrink-0 text-[var(--mano-info)]" />
            <span>ثبت نوبت دارو</span>
          </button>

          {events.length > 0 ? (
            <button
              type="button"
              onClick={handleCopySummary}
              className="col-span-2 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[14px] border border-[var(--mano-border)] px-4 py-2.5 text-xs font-semibold text-[var(--mano-muted)] hover:border-[var(--mano-primary)] hover:text-[var(--mano-primary)]"
            >
              <Copy className="h-4 w-4 shrink-0" />
              <span>کپی گزارش پزشک</span>
            </button>
          ) : null}
        </div>
      </div>

      <RecordedFeverChart snapshot={timelineSnapshot} />
      {shieldEnabled !== undefined && (
        <div className="orbit-chart-facts">
          <span>پایش فاویسم (G6PD) · {shieldEnabled ? 'فعال' : 'غیرفعال'}</span>
          <span>حساسیت دارویی · {childProfile.allergiesFa.trim() || 'ثبت نشده'}</span>
        </div>
      )}

      {/* Dual Visual Safety-Interval Tracks (Emerald Acetaminophen & Lagoon Ibuprofen) */}
      <div className={`mt-4 grid grid-cols-1 gap-2.5 ${compact ? 'lg:grid-cols-2' : 'md:grid-cols-2'}`}>
        {trackMeta.map(({ status: st, latinName, barClass, countClass }) => {
          const pct = st.maxDoses24h > 0 ? Math.min(100, Math.round((st.dosesLast24h / st.maxDoses24h) * 100)) : 0;
          const activeBarClass = st.severity === 'danger' ? 'bg-[var(--mano-danger)]' : barClass;
          return (
            <div
              key={st.medicationKey}
              className={`rounded-[16px] border p-3 text-xs leading-5 ${
                st.severity === 'danger'
                  ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)]'
                  : st.severity === 'success'
                    ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-ink)] dark:text-[var(--mano-success-ink)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold">{st.medFamilyLabelFa}</span>
                <span className="text-xs font-semibold text-[var(--mano-muted)]">{latinName}</span>
              </div>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--mano-primary-soft)] dark:bg-[var(--mano-surface)]">
                <div
                  className={`h-full rounded-full transition-all ${activeBarClass}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className={`font-bold tabular-nums ${st.severity === 'danger' ? 'text-[var(--mano-danger)]' : countClass}`}>
                  {toPersianDigits(st.dosesLast24h)} از {toPersianDigits(st.maxDoses24h)} نوبت (۲۴س)
                </span>
                <span className="min-w-0 break-words text-[var(--mano-muted)]">{st.statusMessageFa}</span>
              </div>

              {st.dosesLast24h > 0 ? <p className="mt-2 break-words text-xs leading-5 text-[var(--mano-muted)]" data-testid={`recorded-mass-${st.medicationKey}`}>{formatRecordedMassFa(st.recordedMass)}</p> : null}
              {st.dosesLast24h > 0 ? <p className="mt-1 break-words text-xs leading-5 text-[var(--mano-muted)]" data-testid={`recorded-weight-mass-${st.medicationKey}`}>{formatRecordedWeightMassFa(st.recordedWeightMass)}</p> : null}

              {st.nextSafeDoseTimeLabelFa ? (
                <div
                  data-testid={`next-safe-dose-${st.medicationKey}`}
                  className="mt-2 flex items-center justify-between gap-2 rounded-[10px] border border-[var(--mano-danger-border)] bg-[var(--mano-surface)]/85 px-2.5 py-1.5 text-xs font-extrabold text-[var(--mano-danger)]"
                >
                  <span>پایان حداقل فاصله زمانی (نه مجوز مصرف):</span>
                  <span className="tabular-nums">ساعت {toPersianDigits(st.nextSafeDoseTimeLabelFa)}</span>
                </div>
              ) : st.dosesLast24h > 0 ? (
                <div
                  data-testid={`next-safe-dose-${st.medicationKey}`}
                  className="mt-2 flex flex-wrap items-center gap-2 rounded-[10px] border border-[var(--mano-border)] bg-[var(--mano-surface)]/75 px-2.5 py-1 text-xs font-bold text-[var(--mano-muted)]"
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
          className="mt-3 space-y-1 rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-xs font-bold leading-5 text-[var(--mano-danger)]"
        >
          {acetStatus.duplicateCaregiverWarningFa ? <p>{acetStatus.duplicateCaregiverWarningFa}</p> : null}
          {ibuStatus.duplicateCaregiverWarningFa ? <p>{ibuStatus.duplicateCaregiverWarningFa}</p> : null}
        </div>
      ) : null}

      <p className="mt-3 text-xs leading-6 text-[var(--mano-muted)]">این جدول فقط زمان و تعداد نوبت‌های ثبت‌شده را بررسی می‌کند؛ مقدار کل، غلظت، وزن و تداخلات تأیید نشده‌اند. نبود ثبت به معنی عدم مصرف نیست.</p>

      <p data-testid="clinical-rule-review-notice" className="text-xs leading-6 text-[var(--mano-muted)]">{clinicalRuleReviewStatus().noticeFa}</p>
      {/* Chronological Event Feed */}
      <div className="mt-4">
        {displayEvents.length === 0 ? (
          <div className="rounded-[14px] border border-dashed border-[var(--mano-border)] bg-[var(--mano-bg)]/80 p-4 text-center text-xs leading-5 text-[var(--mano-muted)] dark:bg-[var(--mano-surface-soft)]/50">
            هنوز دما یا دارویی در ۲۴ ساعت گذشته ثبت نشده است. با دکمه‌های بالا اولین نوبت را ثبت کنید.
          </div>
        ) : (
          <ul id={feedId} className="divide-y divide-[var(--mano-border)]">
            {displayEvents.map((ev) => (
              <li key={ev.key} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      ev.kind === 'temp'
                        ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                        : 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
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
                        <div className="font-bold tabular-nums text-[var(--mano-ink)]">
                          {formatTempC(ev.temp.tempCelsius)} · {ev.temp.siteFa}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[var(--mano-muted)]">
                          <Clock className="h-3 w-3" />
                          <span className="tabular-nums">{ev.temp.timeLabelFa}</span>
                          <span>·</span>
                          <span>{ev.temp.caregiverFa}</span>
                          {ev.temp.noteFa ? <span>· {ev.temp.noteFa}</span> : null}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="font-bold text-[var(--mano-ink)]">
                          {ev.dose.medicationNameFa} ·{' '}
                          <span className="tabular-nums text-[var(--mano-primary)]">
                            {ev.dose.volumeMlText}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[var(--mano-muted)]">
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
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--mano-muted)] hover:bg-[var(--mano-danger-soft)] hover:text-[var(--mano-danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {compact && events.length > 4 ? (
          <button
            type="button"
            aria-controls={feedId}
            aria-expanded={showAllEvents}
            onClick={() => setShowAllEvents(previous => !previous)}
            data-testid="timeline-expand-history"
            className="mano-btn-outline mt-2 min-h-[44px] text-xs"
          >
            {showAllEvents ? 'نمایش چهار ثبت اخیر' : `نمایش هر ${toPersianDigits(String(events.length))} ثبت در ۲۴ ساعت`}
          </button>
        ) : null}
      </div>

      {!compact ? (
        <div className="mt-5 border-t border-[var(--mano-hairline)] pt-5">
          <PharmacyClinicSummaryCard embedded />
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
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[var(--mano-overlay)]/72 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 outline-none sm:p-6"
        >
          <form onSubmit={handleSaveTemp} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 ref={tempTitleRef} tabIndex={-1} className="font-display-fa min-w-0 break-words text-base font-bold text-[var(--mano-ink)] outline-none">ثبت دمای جدید</h3>
              <button
                type="button"
                onClick={() => setTempModalOpen(false)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {tempError ? <p role="alert" className="rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-xs leading-6 text-[var(--mano-danger)]">{tempError}</p> : null}

            <div>
              <label htmlFor="timeline-temp-input" className="block text-xs font-bold text-[var(--mano-ink)]">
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
              <label htmlFor="timeline-temp-site-select" className="block text-xs font-bold text-[var(--mano-ink)]">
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
              <label htmlFor="timeline-temp-time-input" className="block text-xs font-bold text-[var(--mano-ink)]">زمان واقعی اندازه‌گیری</label>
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
              <p className="block text-xs font-bold text-[var(--mano-ink)]">
                ثبت‌کننده و یادداشت (اختیاری)
              </p>
              <div className="mt-1.5 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
                <input
                  type="text"
                  aria-label="ثبت‌کننده دما (اختیاری)"
                  value={tempCaregiver}
                  onChange={(e) => setTempCaregiver(e.target.value)}
                  placeholder="مادر / پدر"
                  className="min-h-[46px] rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3.5 text-sm text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]"
                />
                <input
                  type="text"
                  aria-label="یادداشت دما (اختیاری)"
                  value={tempNote}
                  onChange={(e) => setTempNote(e.target.value)}
                  placeholder="حال عمومی..."
                  className="min-h-[46px] rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3.5 text-sm text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]"
                />
              </div>
            </div>

            <button
              type="submit"
              data-testid="timeline-temp-save-btn"
              disabled={!validTemperature}
              className="min-h-[48px] w-full rounded-[14px] bg-[var(--mano-primary)] px-4 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)] disabled:opacity-50"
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
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[var(--mano-overlay)]/72 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 outline-none sm:p-6"
        >
          <form onSubmit={handleSaveDose} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 ref={doseTitleRef} tabIndex={-1} className="font-display-fa min-w-0 break-words text-base font-bold text-[var(--mano-ink)] outline-none">ثبت مصرف واقعی دارو</h3>
              <button
                type="button"
                onClick={() => setDoseModalOpen(false)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p id="mano-dose-entry-description" className="text-xs leading-6 text-[var(--mano-muted)]">
              فقط مقداری را ثبت کنید که واقعاً مصرف شده است. این فرم پیشنهاد یا تأیید دوز نیست؛ مقدار، غلظت و زمان را از مصرف واقعی ثبت کنید.
            </p>
            {doseError ? <p role="alert" className="rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-xs leading-6 text-[var(--mano-danger)]">{doseError}</p> : null}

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
                    ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                    : 'border-[var(--mano-border)] text-[var(--mano-muted)]'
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
                    ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                    : 'border-[var(--mano-border)] text-[var(--mano-muted)]'
                }`}
              >
                خانواده ایبوپروفن
              </button>
            </div>

            <div>
              <label htmlFor="timeline-dose-form-input" className="block text-xs font-bold text-[var(--mano-ink)]">شکل و غلظت واقعی روی برچسب دارو</label>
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
              <label htmlFor="timeline-dose-amount-input" className="block text-xs font-bold text-[var(--mano-ink)]">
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
              <label htmlFor="timeline-dose-unit-select" className="block text-xs font-bold text-[var(--mano-ink)]">واحد مقدار مصرف‌شده</label>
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
              <fieldset className="space-y-2 border-t border-[var(--mano-border)] pt-3">
                <legend className="font-bold text-xs">غلظت ثبت‌شده روی برچسب (اختیاری)</legend>
                <p className="text-xs leading-5 text-[var(--mano-muted)]">اگر مطمئن نیستید، این قسمت را خالی بگذارید. ثبت مصرف حفظ می‌شود اما مقدار میلی‌گرم نامعلوم خواهد بود. برای محاسبه، شکل دارو را دقیقاً «قطره»، «شربت» یا «سوسپانسیون» وارد کنید؛ در صورت نوشتن غلظت در متن، باید با اعداد زیر یکسان باشد.</p>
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
                <p className="text-xs leading-5 text-[var(--mano-muted)]">وزن فعلی پرونده به گذشته تعمیم داده نمی‌شود. فقط وزن اندازه‌گیری‌شده مرتبط با این نوبت را وارد کنید؛ محدوده محاسباتی ابزار ۳ تا ۴۰ کیلوگرم است. وزن خارج از محدوده برای محاسبه وزنی استفاده نمی‌شود.</p>
                {labelConfirmed && !parseReportedLiquidLabel({ medication: doseMedSlug, strengthMg: labelMg, perMl: labelMl, confirmed: labelConfirmed }) ? <p role="status" className="text-xs font-bold text-[var(--mano-danger)]">اطلاعات غلظت ناقص یا نامعتبر است؛ مقدار قابل محاسبه نیست.</p> : null}
              </fieldset>
            ) : null}

            <div>
              <label htmlFor="timeline-dose-time-input" className="block text-xs font-bold text-[var(--mano-ink)]">زمان واقعی مصرف دارو</label>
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
              <label htmlFor="timeline-dose-caregiver-input" className="block text-xs font-bold text-[var(--mano-ink)]">ثبت‌کننده / مراقب (برای جلوگیری از دوز تکراری)</label>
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
              <label htmlFor="timeline-dose-note-input" className="block text-xs font-bold text-[var(--mano-ink)]">یادداشت (اختیاری)</label>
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
              <div className="rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-xs font-bold leading-5 text-[var(--mano-danger)]">
                {doseMedSlug === 'acetaminophen'
                  ? acetStatus.duplicateCaregiverWarningFa
                  : ibuStatus.duplicateCaregiverWarningFa}
              </div>
            ) : null}

            <button
              type="submit"
              data-testid="timeline-dose-save-btn"
              disabled={!validDose}
              className="min-h-[48px] w-full rounded-[14px] bg-[var(--mano-primary)] px-4 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)] disabled:opacity-50"
            >
              ثبت نوبت در جدول ایمنی
            </button>
          </form>
        </AccessibleDialog>
      ) : null}
    </section>
  );
};
