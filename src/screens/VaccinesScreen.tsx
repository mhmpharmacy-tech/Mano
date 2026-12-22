import { privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useMemo, useState } from 'react';
import { Bell, Calendar, CheckCircle2, Clock, RotateCcw, Syringe } from 'lucide-react';
import type { VaccineFilter } from '../domain/models.ts';
import {
  formatPersianDate,
  parseFlexibleDateToEpochMs,
} from '../domain/vaccinationScheduleEngine.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { AtlasDisclosure } from '../components/AtlasDisclosure.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';

const FILTER_OPTIONS: { id: VaccineFilter; labelFa: string }[] = [
  { id: 'ALL', labelFa: 'همه نوبت‌ها' },
  { id: 'ACTIONABLE', labelFa: 'نیازمند اقدام / نزدیک' },
  { id: 'OVERDUE', labelFa: 'عقب‌افتاده' },
  { id: 'ADMINISTERED', labelFa: 'تزریق‌شده' },
];

export const VaccinesScreen: React.FC = () => {
  const {
    vaccineBirthDateEpochMs,
    setVaccineBirthDateEpochMs,
    vaccineSummary,
    vaccineReminders,
    setVaccineReminders,
    markVaccineAdministered,
    clearVaccineRecord,
    toggleVaccineDeferred,
    navigate,
    notify,
  } = useMano();

  const [birthDateInput, setBirthDateInput] = useState(() =>
    vaccineBirthDateEpochMs ? formatPersianDate(vaccineBirthDateEpochMs) : '',
  );
  const [filter, setFilter] = useState<VaccineFilter>('ALL');

  const handleApplyBirthDate = (e: React.FormEvent) => {
    e.preventDefault();
    const epochMs = parseFlexibleDateToEpochMs(birthDateInput);
    if (!epochMs) {
      notify('فرمت تاریخ معتبر نیست. مثال شمسی: ۱۴۰۳/۰۵/۱۲ یا میلادی: 2024-08-03', 'danger');
      return;
    }
    setVaccineBirthDateEpochMs(epochMs);
  };

  const filteredItems = useMemo(() => {
    return vaccineSummary.items.filter((item) => {
      if (filter === 'ADMINISTERED') return item.status === 'ADMINISTERED';
      if (filter === 'OVERDUE') return item.status === 'OVERDUE';
      if (filter === 'ACTIONABLE') return item.status === 'OVERDUE' || item.status === 'DUE_SOON';
      return true;
    });
  }, [vaccineSummary.items, filter]);

  return (
    <div className="mano-sheet" data-testid="vaccines-screen">
      <ManoPageHeader
        variant="sheet"
        accentTone="olive"
        eyebrowFa="برنامه ایمن‌سازی کشوری"
        titleFa="جدول واکسیناسیون کشوری کودکان"
        descriptionFa="محاسبه خودکار موعد نوبت‌ها بر اساس تاریخ تولد شمسی یا میلادی و ثبت تاریخ تزریق"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {privateCareEnabled && (
        <aside className="mano-sheet-section mano-sheet-band-warm flex flex-wrap items-center justify-between gap-3 text-sm" data-testid="local-tracking-separation">
          <p>این ابزار از ثبت محلی همین دستگاه استفاده می‌کند و به پرونده حساب آنلاین متصل نیست.</p>
          <button type="button" className="mano-btn-outline" onClick={() => navigate({ name: 'my-child' })}>
            ثبت خصوصی در پرونده فرزند انتخاب‌شده
          </button>
        </aside>
      )}

      {/* Birth Date Input & Summary KPIs */}
      <section className="mano-split-grid">
        <form
          onSubmit={handleApplyBirthDate}
          className="mano-sheet-section mano-sheet-band-sage space-y-3"
        >
          <label htmlFor="vaccine-birthdate-input" className="font-display-fa flex items-center gap-2 text-sm font-extrabold">
            <Calendar className="h-4 w-4 shrink-0 text-[var(--mano-success)]" />
            <span>تاریخ تولد کودک (شمسی یا میلادی)</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="vaccine-birthdate-input"
              data-testid="vaccine-birthdate-input"
              type="text"
              value={birthDateInput}
              onChange={(e) => setBirthDateInput(e.target.value)}
              placeholder="مثال: 1403/06/15"
              className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm tabular-nums"
            />
            <button
              type="submit"
              data-testid="vaccine-birthdate-apply-btn"
              className="min-h-[44px] rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
            >
              تنظیم تاریخ
            </button>
          </div>
          {vaccineBirthDateEpochMs ? (
            <p className="text-xs text-[var(--mano-success)]">
              تاریخ تولد فعال: {formatPersianDate(vaccineBirthDateEpochMs)}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--mano-hairline)] pt-3 text-xs">
            <label className="flex items-center gap-2 font-bold">
              <input
                type="checkbox"
                checked={vaccineReminders.enabled}
                onChange={(e) =>
                  setVaccineReminders({ ...vaccineReminders, enabled: e.target.checked })
                }
                className="h-4 w-4 accent-[var(--mano-primary)]"
              />
              <Bell className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
              <span>یادآوری پیش از موعد</span>
            </label>
            <select
              value={vaccineReminders.leadDaysBefore}
              onChange={(e) =>
                setVaccineReminders({ ...vaccineReminders, leadDaysBefore: Number(e.target.value) })
              }
              aria-label="تعداد روز یادآور پیش از موعد"
              className="rounded-lg border border-[var(--mano-border)] bg-[var(--mano-surface)] px-2 py-1 text-xs"
            >
              <option value={1}>۱ روز قبل</option>
              <option value={3}>۳ روز قبل</option>
              <option value={7}>۷ روز قبل</option>
            </select>
          </div>
        </form>

        <div className="mano-sheet-band-warm grid grid-cols-2 divide-x divide-x-reverse divide-y divide-[var(--mano-hairline)] sm:grid-cols-4 sm:divide-y-0">
          <div className="space-y-1 p-4">
            <div className="text-xs text-[var(--mano-muted)]">تزریق‌شده</div>
            <div className="font-display-fa tabular-nums text-2xl font-extrabold text-[var(--mano-success)]">
              {toPersianDigits(vaccineSummary.administeredCoreCount)} / {toPersianDigits(vaccineSummary.totalCoreCount)}
            </div>
          </div>
          <div className="space-y-1 p-4">
            <div className="text-xs text-[var(--mano-muted)]">نزدیک موعد</div>
            <div className="font-display-fa tabular-nums text-2xl font-extrabold text-[var(--mano-gold-ink)]">
              {toPersianDigits(vaccineSummary.dueSoonCount)}
            </div>
          </div>
          <div className="space-y-1 p-4">
            <div className="text-xs text-[var(--mano-muted)]">عقب‌افتاده</div>
            <div className="font-display-fa tabular-nums text-2xl font-extrabold text-[var(--mano-danger)]">
              {toPersianDigits(vaccineSummary.overdueCount)}
            </div>
          </div>
          <div className="space-y-1 p-4">
            <div className="text-xs text-[var(--mano-muted)]">نوبت بعدی</div>
            <div className="text-xs font-extrabold leading-5 text-[var(--mano-ink)]">
              {vaccineSummary.nextUpcoming ? vaccineSummary.nextUpcoming.definition.titleFa : 'نوبت بعدی مشخص نشده'}
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="mano-sheet-section flex flex-wrap gap-2 py-3">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={filter === opt.id}
            onClick={() => setFilter(opt.id)}
            className={`min-h-[48px] rounded-full border px-3.5 text-xs font-bold transition-colors ${
              filter === opt.id
                ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
            }`}
          >
            {opt.labelFa}
          </button>
        ))}
      </div>

      {/* Connected Vaccine List */}
      <div className="mano-list-divided">
        {filteredItems.length === 0 && <p role="status" className="mano-sheet-section text-sm leading-7 text-[var(--mano-muted)]">در این فیلتر نوبتی برای نمایش وجود ندارد. برای بررسی همه نوبت‌ها، فیلتر «همه نوبت‌ها» را انتخاب کنید.</p>}
        {filteredItems.map((item) => {
          const badgeColors =
            item.status === 'ADMINISTERED'
              ? 'text-[var(--mano-success)]'
              : item.status === 'OVERDUE'
                ? 'text-[var(--mano-danger)]'
                : item.status === 'DUE_SOON'
                  ? 'text-[var(--mano-gold-ink)]'
                  : 'text-[var(--mano-muted)]';

          const statusText =
            item.status === 'ADMINISTERED'
              ? item.administeredDateEpochMs
                ? `تزریق شده (${formatPersianDate(item.administeredDateEpochMs)})`
                : 'تزریق شده'
              : item.status === 'OVERDUE'
                ? 'نوبت گذشته — پیگیری با مرکز بهداشت'
                : item.status === 'DUE_SOON'
                  ? 'نزدیک موعد تزریق'
                  : item.status === 'DEFERRED'
                    ? 'تعویق موقت با نظر پزشک'
                    : 'پیش رو';

          const rowToneClass =
            item.status === 'OVERDUE'
              ? 'mano-sheet-band-coral'
              : item.status === 'DUE_SOON'
                ? 'mano-sheet-band-warm'
                : '';

          return (
            <article
              key={item.definition.id}
              data-testid={`vaccine-card-${item.definition.id}`}
              className={`mano-sheet-section space-y-3 ${rowToneClass}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 break-words">
                  <div className="text-xs font-semibold text-[var(--mano-muted)]">
                    {item.definition.milestoneLabelFa}
                    {item.effectiveDueDateEpochMs
                      ? ` · موعد: ${formatPersianDate(item.effectiveDueDateEpochMs)}`
                      : ''}
                  </div>
                  <h2 className="font-display-fa mt-1 text-base font-extrabold text-[var(--mano-ink)]">
                    {item.definition.titleFa}
                  </h2>
                </div>
                <div className={`flex items-center gap-1.5 text-xs font-bold ${badgeColors}`}>
                  {item.status === 'ADMINISTERED' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <Clock className="h-4 w-4 shrink-0" />
                  )}
                  <span>{statusText}</span>
                </div>
              </div>

              <div className="space-y-1 text-xs leading-6">
                <div className="flex items-center gap-1.5 font-bold">
                  <Syringe className="h-4 w-4 shrink-0 text-[var(--mano-success)]" />
                  <span>واکسن‌های شامل‌شده: {item.definition.vaccinesIncludedFa}</span>
                </div>
                <div className="text-[var(--mano-muted)]">
                  روش تجویز: {item.definition.administrationMethodFa}
                </div>
                <AtlasDisclosure tone="guidance" title="مراقبت پس از واکسن"><p className="text-[var(--mano-muted)]">{item.definition.careNotesFa}</p></AtlasDisclosure>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {item.status !== 'ADMINISTERED' ? (
                  <button
                    type="button"
                    data-testid={`vaccine-mark-${item.definition.id}`}
                    onClick={() => markVaccineAdministered(item.definition.id, Date.now())}
                    className="mano-btn-primary min-h-[48px] text-xs whitespace-normal"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>ثبت تزریق امروز</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => clearVaccineRecord(item.definition.id)}
                    className="mano-btn-outline min-h-[48px] text-xs whitespace-normal"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" />
                    <span>بازگردانی وضعیت</span>
                  </button>
                )}

                {item.status !== 'ADMINISTERED' ? (
                  <button
                    type="button"
                    onClick={() => toggleVaccineDeferred(item.definition.id)}
                    className="min-h-[44px] inline-flex items-center rounded-[12px] border border-[var(--mano-border)] px-3 text-xs font-semibold text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
                  >
                    {item.record?.isDeferred ? 'رفع تعویق' : 'تعویق موقت با نظر پزشک'}
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      <SourceBadge embedded sourceIds={['cdc_milestones']} />
    </div>
  );
};
