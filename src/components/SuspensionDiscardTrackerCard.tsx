import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ALLOWED_SHELF_LIFE_DAYS,
  COMMON_SUSPENSION_PRESETS_FA,
  MIXED_DAY_OFFSET_OPTIONS,
  RECONSTITUTION_CHECKLIST_STEPS_FA,
  type SuspensionStorageMode,
  type TrackedSuspensionBottle,
  createTrackedSuspensionBottle,
  epochFromDaysAgo,
  evaluateSuspensionBottle,
  loadTrackedSuspensions,
  saveTrackedSuspensions,
  toPersianDigits,
} from '../domain/suspensionDiscardTracker.ts';
import { useSafetyClock } from '../hooks/useSafetyClock.ts';

export const SuspensionDiscardTrackerCard: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [bottles, setBottles] = useState<TrackedSuspensionBottle[]>(() => loadTrackedSuspensions());
  const [showForm, setShowForm] = useState<boolean>(() => loadTrackedSuspensions().length === 0);
  const [selectedDrug, setSelectedDrug] = useState<string>('');
  const [customDrugName, setCustomDrugName] = useState<string>('');
  const [daysAgo, setDaysAgo] = useState<number>(-1);
  const [shelfLifeDays, setShelfLifeDays] = useState<number>(0);
  const [storageMode, setStorageMode] = useState<SuspensionStorageMode | ''>('');
  const [leafletConfirmed, setLeafletConfirmed] = useState<boolean>(false);
  const [checklist, setChecklist] = useState<boolean[]>([false, false, false]);

  useEffect(() => {
    saveTrackedSuspensions(bottles);
  }, [bottles]);

  const effectiveDrugName = customDrugName.trim() || selectedDrug;
  const checklistAllDone = checklist.every(Boolean);
  const canSave = effectiveDrugName.length > 0 && daysAgo >= 0 && shelfLifeDays > 0 && storageMode !== '' && leafletConfirmed;

  const now = useSafetyClock();
  const evaluations = useMemo(() => {
    return bottles.map((bottle) => evaluateSuspensionBottle(bottle, now));
  }, [bottles, now]);

  const handleSave = () => {
    if (!canSave || storageMode === '') return;
    const created = createTrackedSuspensionBottle({
      drugNameFa: effectiveDrugName,
      mixedAtEpochMs: epochFromDaysAgo(daysAgo),
      shelfLifeDays,
      storageMode,
      leafletConfirmed,
      checklistCompleted: checklistAllDone,
    });
    if (!created) return;
    setBottles((prev) => [created, ...prev]);
    setCustomDrugName('');
    setSelectedDrug('');
    setDaysAgo(-1);
    setShelfLifeDays(0);
    setStorageMode('');
    setLeafletConfirmed(false);
    setChecklist([false, false, false]);
    setShowForm(false);
  };

  const handleDelete = (id: string) => {
    setBottles((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleChecklist = (idx: number) => {
    setChecklist((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  return (
    <div
      data-testid="suspension-discard-tracker-card"
      className={
        embedded
          ? 'space-y-3 rounded-[16px] bg-[var(--mano-info-soft)]/45 p-4'
          : 'space-y-3 rounded-[18px] border border-[var(--mano-info-border)] bg-[var(--mano-bg)]/80 p-4 dark:bg-[var(--mano-surface-soft)]/70'
      }
    >
      <button
        type="button"
        onClick={() => setShowForm((v) => !v)}
        data-testid="suspension-tracker-toggle"
        className="flex min-h-[48px] w-full items-center justify-between gap-3 text-right"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]">
            <CalendarClock className="h-4.5 w-4.5" />
          </span>
          <div>
            <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
              ثبت تاریخ آماده‌سازی و محاسبه مهلت دورریزی سوسپانسیون
            </h3>
            <p className="text-xs text-[var(--mano-muted)]">
              محاسبه دقیق تاریخ شمسی دورریزی فقط بر اساس عدد درج‌شده روی بروشور بسته ایرانی شما
            </p>
          </div>
        </div>
        {showForm ? (
          <ChevronUp className="h-5 w-5 shrink-0 text-[var(--mano-info-ink)]" />
        ) : (
          <ChevronDown className="h-5 w-5 shrink-0 text-[var(--mano-info-ink)]" />
        )}
      </button>

      {evaluations.length > 0 ? (
        <div className="space-y-2.5">
          {evaluations.map((evalItem) => {
            const isExpired = evalItem.status === 'expired';
            const isWarning =
              evalItem.status === 'expiring_today' || evalItem.status === 'expiring_soon';

            const borderClass = isExpired
              ? 'border-[var(--mano-danger-border)]'
              : isWarning
                ? 'border-[var(--mano-gold-border)]'
                : 'border-[var(--mano-success-border)]';
            const badgeClass = isExpired
              ? 'bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
              : isWarning
                ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                : 'bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]';
            const barClass = isExpired
              ? 'bg-[var(--mano-danger)]'
              : isWarning
                ? 'bg-[var(--mano-gold)]'
                : 'bg-[var(--mano-success)]';

            return (
              <div
                key={evalItem.bottle.id}
                data-testid={`tracked-suspension-item-${evalItem.bottle.id}`}
                className={`space-y-2.5 rounded-[14px] border bg-[var(--mano-surface)] p-3.5 ${borderClass}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                      {evalItem.bottle.drugNameFa}
                    </div>
                    <div className="text-xs text-[var(--mano-muted)]">
                      {evalItem.storageBadgeFa}
                    </div>
                  </div>
                  <span className={`rounded-[10px] px-2.5 py-1 text-xs font-extrabold ${badgeClass}`}>
                    {evalItem.statusBadgeFa}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-[10px] bg-[var(--mano-bg)] px-2.5 py-1 text-[var(--mano-ink)]">
                    آماده‌سازی: {evalItem.mixedJalaliFa}
                  </span>
                  <span className={`rounded-[10px] px-2.5 py-1 font-extrabold ${badgeClass}`}>
                    تاریخ دورریزی: {evalItem.discardJalaliFa}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--mano-border)]">
                  <div
                    className={`h-full rounded-full transition-all ${barClass}`}
                    style={{ width: `${Math.max(6, Math.round(evalItem.progressFraction * 100))}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-1.5 text-xs font-bold ${
                      isExpired
                        ? 'text-[var(--mano-danger)]'
                        : isWarning
                          ? 'text-[var(--mano-gold-ink)]'
                          : 'text-[var(--mano-success-ink)]'
                    }`}
                  >
                    {isExpired ? (
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                    ) : (
                      <CalendarClock className="h-4 w-4 shrink-0" />
                    )}
                    <span>{evalItem.countdownLabelFa}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(evalItem.bottle.id)}
                    aria-label="حذف یا ثبت دورریزی شیشه"
                    data-testid={`delete-tracked-suspension-${evalItem.bottle.id}`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border border-[var(--mano-border)] text-[var(--mano-muted)] hover:border-[var(--mano-danger-border)] hover:bg-[var(--mano-danger-soft)] hover:text-[var(--mano-danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <p
                  className={`text-xs leading-5 ${
                    isExpired ? 'font-semibold text-[var(--mano-danger)]' : 'text-[var(--mano-muted)]'
                  }`}
                >
                  {evalItem.guidanceFa}
                </p>
              </div>
            );
          })}
        </div>
      ) : null}

      {showForm ? (
        <div className={embedded ? 'space-y-3 border-t border-[var(--mano-hairline)] pt-3' : 'space-y-3 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3.5'}>
          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--mano-ink)]">
              ۱) انتخاب یا نوشتن نام سوسپانسیون
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_SUSPENSION_PRESETS_FA.map((preset) => {
                const active = customDrugName.trim() === '' && selectedDrug === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setSelectedDrug(preset);
                      setCustomDrugName('');
                      setLeafletConfirmed(false);
                    }}
                    className={`min-h-[44px] rounded-[14px] border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={customDrugName}
              onChange={(e) => { setCustomDrugName(e.target.value); setLeafletConfirmed(false); }}
              data-testid="suspension-custom-name-input"
              placeholder="نام دلخواه دارو (اختیاری) — مثلاً: کوآموکسی‌کلاو ۳۱۲ فارابی"
              className="mano-input text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--mano-ink)]">
                ۲) چه روزی آب به پودر اضافه شد؟
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MIXED_DAY_OFFSET_OPTIONS.map((opt) => (
                  <button
                    key={opt.daysAgo}
                    type="button"
                    onClick={() => { setDaysAgo(opt.daysAgo); setLeafletConfirmed(false); }}
                    data-testid={`suspension-days-ago-${opt.daysAgo}`}
                    className={`min-h-[44px] rounded-[14px] border px-3 py-1.5 text-xs font-bold transition ${
                      daysAgo === opt.daysAgo
                        ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
                    }`}
                  >
                    {opt.labelFa}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--mano-ink)]">
                ۳) مهلت مصرف درج‌شده روی بروشور بسته ایرانی شما:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALLOWED_SHELF_LIFE_DAYS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => { setShelfLifeDays(days); setLeafletConfirmed(false); }}
                    data-testid={`suspension-shelf-days-${days}`}
                    className={`min-h-[44px] rounded-[14px] border px-3 py-1.5 text-xs font-bold transition ${
                      shelfLifeDays === days
                        ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
                    }`}
                  >
                    {toPersianDigits(days)} روز
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--mano-ink)]">
              ۴) شرایط نگهداری درج‌شده روی جعبه
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => { setStorageMode('fridge'); setLeafletConfirmed(false); }}
                data-testid="suspension-storage-fridge"
                className={`min-h-[44px] rounded-[14px] border px-3 py-1.5 text-xs font-bold transition ${
                  storageMode === 'fridge'
                    ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
                }`}
              >
                یخچال (طبق بروشور)
              </button>
              <button
                type="button"
                onClick={() => { setStorageMode('room'); setLeafletConfirmed(false); }}
                data-testid="suspension-storage-room"
                className={`min-h-[44px] rounded-[14px] border px-3 py-1.5 text-xs font-bold transition ${
                  storageMode === 'room'
                    ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
                }`}
              >
                دمای اتاق (طبق بروشور)
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[var(--mano-ink)]">
              ۵) چک‌لیست ایمن آماده‌سازی (پیشنهادی)
            </div>
            {RECONSTITUTION_CHECKLIST_STEPS_FA.map((step, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => toggleChecklist(idx)}
                data-testid={`suspension-checklist-step-${idx}`}
                className="flex min-h-[44px] w-full items-center gap-2 rounded-[10px] px-2 py-1.5 text-right text-xs text-[var(--mano-ink)] hover:bg-[var(--mano-bg)]"
              >
                {checklist[idx] ? (
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[var(--mano-success)]" />
                ) : (
                  <Circle className="h-4.5 w-4.5 shrink-0 text-[var(--mano-muted)]" />
                )}
                <span>{step}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setLeafletConfirmed((v) => !v)}
            data-testid="suspension-leaflet-confirm-checkbox"
            className="flex min-h-[48px] w-full items-center gap-2.5 rounded-[12px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-3 py-2 text-right text-xs font-bold text-[var(--mano-gold-ink)]"
          >
            {leafletConfirmed ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--mano-success)]" />
            ) : (
              <Circle className="h-5 w-5 shrink-0 text-[var(--mano-gold-ink)]" />
            )}
            <span>
              تأیید می‌کنم نام دقیق، تاریخ آماده‌سازی، مدت و شرایط نگهداری را برای همین بسته با دستور داروساز یا بروشور تطبیق داده‌ام.
            </span>
          </button>

          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            data-testid="save-tracked-suspension-button"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--mano-info)] px-4 text-xs font-extrabold text-white transition disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            <span>ثبت شیشه و محاسبه تاریخ دورریزی</span>
          </button>
        </div>
      ) : null}
    </div>
  );
};
