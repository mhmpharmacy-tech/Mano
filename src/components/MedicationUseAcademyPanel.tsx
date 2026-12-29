import {EquipmentSequence} from './EquipmentSequence.tsx';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Circle,
  Droplets,
  Ear,
  Eye,
  FlaskConical,
  Pause,
  Pill,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sun,
  Syringe,
  Timer,
  Trash2,
  Wind,
} from 'lucide-react';
import {
  MEDICATION_ACADEMY_GROUPS,
  MEDICATION_ACADEMY_GUIDES,
  OPENED_BOTTLE_DAY_OFFSETS,
  OPENED_BOTTLE_PRESETS_BY_CATEGORY,
  OPENED_BOTTLE_SHELF_LIFE_DAYS,
  createOpenedBottleTracker,
  evaluateOpenedBottleTracker,
  formatCountdownMmSsFa,
  loadAcademyChecklists,
  loadOpenedBottleTrackers,
  mapInitialGuideToAcademyId,
  saveAcademyChecklists,
  saveOpenedBottleTrackers,
  type MedicationAcademyAccent,
  type MedicationAcademyGroupId,
  type MedicationAcademyGuide,
  type MedicationAcademyGuideId,
  type MedicationTimerPreset,
  type OpenedBottleCategory,
  type OpenedBottleTrackerItem,
} from '../domain/medicationUseAcademy.ts';
import { toPersianDigits } from '../domain/suspensionDiscardTracker.ts';
import { useSafetyClock } from '../hooks/useSafetyClock.ts';
import { SuspensionDiscardTrackerCard } from './SuspensionDiscardTrackerCard.tsx';

function GuideIcon({ id, className = 'h-5 w-5 shrink-0' }: { id: MedicationAcademyGuideId; className?: string }) {
  switch (id) {
    case 'inhaler_spacer':
      return <Wind className={className} aria-hidden="true" />;
    case 'nasal_spray':
      return <Droplets className={className} aria-hidden="true" />;
    case 'antibiotic_suspension':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'eye_drops':
      return <Eye className={className} aria-hidden="true" />;
    case 'ear_drops':
      return <Ear className={className} aria-hidden="true" />;
    case 'multivitamin_drops':
      return <Pill className={className} aria-hidden="true" />;
    case 'vitamin_ad_d3':
      return <Sun className={className} aria-hidden="true" />;
    case 'oral_syringe_dropper':
      return <Syringe className={className} aria-hidden="true" />;
  }
}

function accentBadgeClasses(accent: MedicationAcademyAccent): string {
  switch (accent) {
    case 'info':
      return 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]';
    case 'gold':
      return 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';
    case 'danger':
      return 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]';
    case 'plum':
      return 'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]';
    case 'teal':
    default:
      return 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]';
  }
}

const GuideTimerRow: React.FC<{
  timer: MedicationTimerPreset;
}> = ({ timer }) => {
  const [remaining, setRemaining] = useState(timer.seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const handle = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(handle);
  }, [running]);

  const done = remaining === 0;
  const pct = Math.round(((timer.seconds - remaining) / Math.max(1, timer.seconds)) * 100);

  return (
    <div
      data-testid={`academy-timer-${timer.id}`}
      className={`space-y-2.5 rounded-[16px] border p-3.5 transition-colors ${
        done
          ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/50'
          : 'border-[var(--mano-border)] bg-white dark:bg-[var(--mano-surface-soft)]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--mano-ink)]">
            <Timer className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" aria-hidden="true" />
            <span>{timer.labelFa}</span>
          </div>
          <p className="text-xs leading-5 text-[var(--mano-muted)]">{timer.descriptionFa}</p>
        </div>
        <div
          aria-live="polite"
          className={`rounded-[12px] border px-3 py-1.5 text-base font-extrabold tabular-nums ${
            done
              ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]'
              : 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
          }`}
        >
          {formatCountdownMmSsFa(remaining)}
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--mano-border)]/70">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            done ? 'bg-[var(--mano-success)]' : 'bg-[var(--mano-primary)]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (done) {
              setRemaining(timer.seconds);
              setRunning(true);
            } else {
              setRunning((v) => !v);
            }
          }}
          data-testid={`academy-timer-toggle-${timer.id}`}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[var(--mano-primary)] px-3 text-xs font-extrabold text-[var(--mano-on-primary)] transition hover:bg-[var(--mano-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"
        >
          {running ? (
            <>
              <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>توقف</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{done ? 'شروع دوباره' : 'شروع شمارش معکوس'}</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setRemaining(timer.seconds);
          }}
          aria-label={`بازنشانی زمان‌سنج ${timer.labelFa}`}
          data-testid={`academy-timer-reset-${timer.id}`}
          className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold text-[var(--mano-ink)] hover:border-[var(--mano-primary)]"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
      {done ? (
        <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--mano-success-ink)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>زمان پیشنهادی به پایان رسید.</span>
        </p>
      ) : null}
    </div>
  );
};

const OpenedBottleDiscardCard: React.FC<{ category: OpenedBottleCategory }> = ({ category }) => {
  const [items, setItems] = useState<OpenedBottleTrackerItem[]>(() => loadOpenedBottleTrackers());
  const [nameInput, setNameInput] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');
  const [daysAgo, setDaysAgo] = useState<number>(0);
  const [shelfLifeDays, setShelfLifeDays] = useState<number>(0);
  const [leafletConfirmed, setLeafletConfirmed] = useState(false);

  const nowMs = useSafetyClock();

  useEffect(() => {
    saveOpenedBottleTrackers(items);
  }, [items]);

  const presets = OPENED_BOTTLE_PRESETS_BY_CATEGORY[category];
  const visibleEvaluations = useMemo(
    () =>
      items
        .filter((item) => item.category === category)
        .map((item) => evaluateOpenedBottleTracker(item, nowMs)),
    [items, category, nowMs],
  );

  const effectiveName = nameInput.trim() || selectedPreset;
  const canSave = effectiveName.length > 0 && shelfLifeDays > 0 && leafletConfirmed;

  const handleAdd = () => {
    if (!canSave) return;
    const created = createOpenedBottleTracker({
      category,
      nameFa: effectiveName,
      daysAgo,
      shelfLifeDays,
      leafletConfirmed,
    });
    if (!created) return;
    setItems((prev) => [created, ...prev]);
    setNameInput('');
    setSelectedPreset('');
    setShelfLifeDays(0);
    setDaysAgo(0);
    setLeafletConfirmed(false);
  };

  return (
    <div
      data-testid={`opened-bottle-tracker-${category}`}
      className="space-y-3 rounded-[16px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/35 p-4"
    >
      <div className="flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-info-border)] bg-white text-[var(--mano-info-ink)]">
          <CalendarClock className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
        <div>
          <h4 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
            ثبت تاریخ باز شدن درپوش و مهلت دورریزی
          </h4>
          <p className="text-xs leading-5 text-[var(--mano-muted)]">
            تاریخ شمسی دورریزی را فقط بر اساس عدد درج‌شده در بروشور همین بسته محاسبه و ذخیره می‌کند.
          </p>
        </div>
      </div>

      {visibleEvaluations.length > 0 ? (
        <div className="space-y-2">
          {visibleEvaluations.map((ev) => {
            const expired = ev.status === 'expired';
            const soon = ev.status === 'expiring_soon';
            return (
              <div
                key={ev.item.id}
                data-testid={`opened-bottle-item-${ev.item.id}`}
                className={`space-y-2 rounded-[14px] border bg-white p-3.5 dark:bg-[var(--mano-surface)] ${
                  expired
                    ? 'border-[var(--mano-danger-border)]'
                    : soon
                      ? 'border-[var(--mano-gold-border)]'
                      : 'border-[var(--mano-success-border)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-[var(--mano-ink)]">{ev.item.nameFa}</div>
                    <div className="text-xs text-[var(--mano-muted)]">
                      باز شدن: {ev.openedJalaliFa} · دورریزی: {ev.discardJalaliFa}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((x) => x.id !== ev.item.id))}
                    aria-label={`حذف ${ev.item.nameFa}`}
                    className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[12px] border border-[var(--mano-border)] text-[var(--mano-muted)] hover:border-[var(--mano-danger-border)] hover:text-[var(--mano-danger)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--mano-border)]/70">
                  <div
                    className={`h-full rounded-full ${
                      expired
                        ? 'bg-[var(--mano-danger)]'
                        : soon
                          ? 'bg-[var(--mano-gold)]'
                          : 'bg-[var(--mano-success)]'
                    }`}
                    style={{ width: `${Math.max(6, Math.round(ev.progressFraction * 100))}%` }}
                  />
                </div>
                <p
                  className={`flex items-center gap-1.5 text-xs font-bold ${
                    expired
                      ? 'text-[var(--mano-danger)]'
                      : soon
                        ? 'text-[var(--mano-gold-ink)]'
                        : 'text-[var(--mano-success-ink)]'
                  }`}
                >
                  {expired ? (
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{ev.statusLabelFa}</span>
                </p>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="space-y-2.5 border-t border-[var(--mano-hairline)] pt-3">
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => {
            const active = nameInput.trim() === '' && selectedPreset === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setSelectedPreset(preset);
                  setNameInput('');
                  setLeafletConfirmed(false);
                }}
                className={`min-h-[44px] rounded-[12px] border px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                    : 'border-[var(--mano-border)] bg-white text-[var(--mano-ink)] dark:bg-[var(--mano-surface)]'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={nameInput}
          onChange={(e) => {
            setNameInput(e.target.value);
            setLeafletConfirmed(false);
          }}
          placeholder="نام دقیق دارو (اختیاری)"
          className="mano-input text-xs"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[var(--mano-ink)]">چه زمانی درپوش باز شد؟</div>
            <div className="flex flex-wrap gap-1.5">
              {OPENED_BOTTLE_DAY_OFFSETS.map((opt) => (
                <button
                  key={opt.daysAgo}
                  type="button"
                  onClick={() => {
                    setDaysAgo(opt.daysAgo);
                    setLeafletConfirmed(false);
                  }}
                  className={`min-h-[44px] rounded-[12px] border px-2.5 py-1 text-xs font-bold ${
                    daysAgo === opt.daysAgo
                      ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                      : 'border-[var(--mano-border)] bg-white text-[var(--mano-ink)] dark:bg-[var(--mano-surface)]'
                  }`}
                >
                  {opt.labelFa}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[var(--mano-ink)]">مهلت پس از باز شدن (طبق بروشور)</div>
            <div className="flex flex-wrap gap-1.5">
              {OPENED_BOTTLE_SHELF_LIFE_DAYS.map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    setShelfLifeDays(days);
                    setLeafletConfirmed(false);
                  }}
                  data-testid={`opened-bottle-days-${category}-${days}`}
                  className={`min-h-[44px] rounded-[12px] border px-2.5 py-1 text-xs font-bold ${
                    shelfLifeDays === days
                      ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                      : 'border-[var(--mano-border)] bg-white text-[var(--mano-ink)] dark:bg-[var(--mano-surface)]'
                  }`}
                >
                  {toPersianDigits(days)} روز
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setLeafletConfirmed((v) => !v)}
          data-testid={`opened-bottle-confirm-${category}`}
          className="flex min-h-[48px] w-full items-center gap-2 rounded-[12px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-3 py-2 text-right text-xs font-bold text-[var(--mano-gold-ink)]"
        >
          {leafletConfirmed ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--mano-success)]" aria-hidden="true" />
          ) : (
            <Circle className="h-5 w-5 shrink-0" aria-hidden="true" />
          )}
          <span>تأیید می‌کنم مهلت پس از باز شدن را از روی بروشور یا برچسب همین بسته تطبیق داده‌ام.</span>
        </button>

        <button
          type="button"
          disabled={!canSave}
          onClick={handleAdd}
          data-testid={`opened-bottle-save-${category}`}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--mano-info)] px-4 text-xs font-extrabold text-white transition disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>ثبت و محاسبه تاریخ دورریزی</span>
        </button>
      </div>
    </div>
  );
};

export const MedicationUseAcademyPanel: React.FC<{
  initialGuideId?: string;
}> = ({ initialGuideId }) => {
  const [groupFilter, setGroupFilter] = useState<MedicationAcademyGroupId>('all');
  const [selectedId, setSelectedId] = useState<MedicationAcademyGuideId>(() =>
    mapInitialGuideToAcademyId(initialGuideId),
  );
  const [checklists, setChecklists] = useState<Record<string, boolean[]>>(() => loadAcademyChecklists());

  const [previousInitialGuideId, setPreviousInitialGuideId] = useState(initialGuideId);
  if (initialGuideId !== previousInitialGuideId) {
    setPreviousInitialGuideId(initialGuideId);
    if (initialGuideId) {
      setSelectedId(mapInitialGuideToAcademyId(initialGuideId));
      setGroupFilter('all');
    }
  }

  useEffect(() => {
    saveAcademyChecklists(checklists);
  }, [checklists]);

  const visibleGuides = useMemo(
    () =>
      groupFilter === 'all'
        ? MEDICATION_ACADEMY_GUIDES
        : MEDICATION_ACADEMY_GUIDES.filter((g) => g.group === groupFilter),
    [groupFilter],
  );

  const activeGuide: MedicationAcademyGuide =
    visibleGuides.find((g) => g.id === selectedId) ?? visibleGuides[0] ?? MEDICATION_ACADEMY_GUIDES[0];

  const stepStates = activeGuide.checklistStepsFa.map((_, idx) => Boolean(checklists[activeGuide.id]?.[idx]));
  const doneCount = stepStates.filter(Boolean).length;
  const totalCount = activeGuide.checklistStepsFa.length;
  const progressPct = Math.round((doneCount / Math.max(1, totalCount)) * 100);

  const toggleStep = (idx: number) => {
    setChecklists((prev) => {
      const next = activeGuide.checklistStepsFa.map((_, i) =>
        i === idx ? !prev[activeGuide.id]?.[i] : Boolean(prev[activeGuide.id]?.[i]),
      );
      return { ...prev, [activeGuide.id]: next };
    });
  };

  const resetChecklist = () => {
    setChecklists((prev) => ({
      ...prev,
      [activeGuide.id]: activeGuide.checklistStepsFa.map(() => false),
    }));
  };

  return (
    <section
      dir="rtl"
      data-testid="medication-use-academy"
      className="mano-sheet-section space-y-4"
      aria-label="آکادمی تعاملی آموزش مصرف دارو"
    >
      <div className="space-y-1">
        <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
          آکادمی تعاملی آموزش مصرف دارو (اسپری، سوسپانسیون، قطره چشمی/گوشی و ویتامین‌ها)
        </h2>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">
          دسته‌بندی مجزا با چک‌لیست تعاملی، زمان‌سنج واقعی و ثبت تاریخ دورریزی. این ابزار صرفاً آموزشی است و دوز دارو را تعیین نمی‌کند؛ همیشه برچسب و دستور داروساز ملاک است.
        </p>
      </div>

      {/* Distinct Category Chips */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر دسته‌های آموزش مصرف دارو">
        {MEDICATION_ACADEMY_GROUPS.map((group) => {
          const active = groupFilter === group.id;
          return (
            <button
              key={group.id}
              type="button"
              aria-pressed={active}
              data-testid={`academy-group-chip-${group.id}`}
              onClick={() => setGroupFilter(group.id)}
              className={`min-h-[48px] rounded-[14px] border px-3.5 py-2 text-xs font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                active
                  ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                  : 'border-[var(--mano-border)] bg-white text-[var(--mano-ink)] hover:border-[var(--mano-primary-border)] dark:bg-[var(--mano-surface-soft)]'
              }`}
            >
              {group.labelFa}
            </button>
          );
        })}
      </div>

      {/* Guide Selector Cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4" role="tablist" aria-label="انتخاب راهنمای مصرف">
        {visibleGuides.map((guide) => {
          const selected = guide.id === activeGuide.id;
          return (
            <button
              key={guide.id}
              type="button"
              role="tab"
              aria-selected={selected}
              data-testid={`academy-guide-tab-${guide.id}`}
              onClick={() => setSelectedId(guide.id)}
              className={`flex min-h-[76px] items-center gap-3 rounded-[16px] border p-3 text-right transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                selected
                  ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)]/55 shadow-sm'
                  : 'border-[var(--mano-border)] bg-white hover:border-[var(--mano-primary-border)] dark:bg-[var(--mano-surface-soft)]'
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border bg-white ${accentBadgeClasses(guide.accent)}`}
              >
                <GuideIcon id={guide.id} className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-extrabold text-[var(--mano-ink)]">
                  {guide.shortTitleFa}
                </span>
                <span className="mt-0.5 block text-[11px] font-semibold text-[var(--mano-muted)]">
                  {guide.badgeFa}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Interactive Guide Detail */}
      <div
        role="tabpanel"
        aria-label={activeGuide.titleFa}
        data-testid={`academy-panel-${activeGuide.id}`}
        className="space-y-4 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border bg-white ${accentBadgeClasses(activeGuide.accent)}`}
            >
              <GuideIcon id={activeGuide.id} className="h-6 w-6" />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${accentBadgeClasses(activeGuide.accent)}`}>
                  {activeGuide.badgeFa}
                </span>
                <span className="text-xs text-[var(--mano-muted)]">{activeGuide.routeHintFa}</span>
              </div>
              <h3 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
                {activeGuide.titleFa}
              </h3>
              <p className="text-xs leading-6 text-[var(--mano-muted)]">{activeGuide.subtitleFa}</p>
            </div>
          </div>
        </div>

        <div className="rounded-[14px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/70 px-3.5 py-2.5 text-xs leading-6 text-[var(--mano-gold-ink)]">
          <strong>تطبیق با بروشور و داروساز: </strong>
          {activeGuide.leafletNoteFa}
        </div>

        {activeGuide.id==='inhaler_spacer' ? <SpacerSequence steps={activeGuide.checklistStepsFa}/> : <EquipmentSequence key={activeGuide.id} id={activeGuide.id} title={activeGuide.shortTitleFa} steps={activeGuide.checklistStepsFa} />}
        {/* Interactive Checklist */}
        <div className="space-y-2.5 rounded-[16px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)]/55 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-[var(--mano-primary)]">
              چک‌لیست تعاملی اجرا ({toPersianDigits(doneCount)} از {toPersianDigits(totalCount)})
            </div>
            <button
              type="button"
              onClick={resetChecklist}
              data-testid={`academy-checklist-reset-${activeGuide.id}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--mano-border)] bg-white px-2.5 text-xs font-bold text-[var(--mano-muted)] hover:text-[var(--mano-ink)] dark:bg-[var(--mano-surface)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>بازنشانی چک‌لیست</span>
            </button>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--mano-border)]/70">
            <div
              className="h-full rounded-full bg-[var(--mano-success)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="space-y-1.5">
            {activeGuide.checklistStepsFa.map((step, idx) => {
              const checked = stepStates[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  data-testid={`academy-step-${activeGuide.id}-${idx}`}
                  onClick={() => toggleStep(idx)}
                  className={`flex min-h-[48px] w-full items-start gap-2.5 rounded-[12px] border px-3 py-2.5 text-right text-xs leading-6 transition ${
                    checked
                      ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/60 font-semibold text-[var(--mano-success-ink)]'
                      : 'border-[var(--mano-border)] bg-white text-[var(--mano-ink)] hover:border-[var(--mano-primary-border)] dark:bg-[var(--mano-surface)]'
                  }`}
                >
                  {checked ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--mano-success)]" aria-hidden="true" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--mano-muted)]" aria-hidden="true" />
                  )}
                  <span>
                    {toPersianDigits(idx + 1)}. {step}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Real Countdown Timers */}
        {activeGuide.timers.length > 0 ? (
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-ink)]">
              <Timer className="h-4 w-4 text-[var(--mano-primary)]" aria-hidden="true" />
              <span>زمان‌سنج‌های کمکی اجرا</span>
            </h4>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {activeGuide.timers.map((timer) => (
                <GuideTimerRow key={`${timer.id}:${timer.seconds}`} timer={timer} />
              ))}
            </div>
          </div>
        ) : null}

        {/* Discard-Date Trackers */}
        {activeGuide.trackerMode === 'suspension' ? <SuspensionDiscardTrackerCard embedded /> : null}
        {activeGuide.trackerMode === 'opened_bottle' && activeGuide.openedBottleCategory ? (
          <OpenedBottleDiscardCard category={activeGuide.openedBottleCategory} />
        ) : null}

        {/* Safety & Storage */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-1.5 rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/50 p-3.5 text-xs leading-6 text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
            <div className="flex items-center gap-1.5 font-extrabold">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>هشدارهای ایمنی</span>
            </div>
            <ul className="list-disc space-y-1 pr-4">
              {activeGuide.cautionsFa.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1.5 rounded-[14px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/40 p-3.5 text-xs leading-6 text-[var(--mano-ink)]">
            <div className="flex items-center gap-1.5 font-extrabold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
              <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>نگهداری و پایداری</span>
            </div>
            <p>{activeGuide.storageSummaryFa}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

// Sequence reference: Alder Hey, Care of a Child with Asthma, PIAG 78, p. 4.
// https://www.alderhey.nhs.uk/wp-content/uploads/2023/06/Care-of-a-Child-with-Asthma-or-a-Wheezy-Episode-PIAG-78.pdf
function SpacerSequence({steps}:{steps:readonly string[]}) {
  const [step,setStep]=useState(0);
  return <details className="rounded-2xl border p-3">
    <summary className="min-h-11 cursor-pointer font-bold">نمایش مرحله‌ای دمیار و ماسک</summary>
    <svg viewBox="0 0 300 110" className="mx-auto w-full max-w-sm" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3">
      <g className="motion-safe:transition-transform motion-safe:duration-500" style={{transform:step>=2?'translateX(0px)':'translateX(-22px)'}}>
        <path d="M105 46H72V19H49V72H105Z" fill="var(--mano-primary-soft)"/>
        <rect x="52" y={step===3?13:6} width="17" height="12" rx="3" fill="currentColor"/>
      </g>
      <rect x="99" y="33" width="106" height="52" rx="15" fill="var(--mano-primary-soft)"/>
      <path d="M205 48Q226 47 243 23Q256 20 256 35V85Q254 96 244 93Q225 70 205 70Z" fill="var(--mano-info-soft)"/>
      {step>=2 && <path d="M262 29V89" stroke="var(--mano-primary)" strokeWidth="5" strokeLinecap="round"/>}
      {step===3 && <g className="mano-spacer-flow" stroke="none" fill="var(--mano-primary)">
        {[0,1,2,3,4].map(i=><circle key={i} cx={120+i*14} cy={58+(i%3-1)*9} r="4"/>)}
      </g>}
    </svg>
    <p className="text-xs">طرح آموزشی وسیله · حرکت تصویر زمان‌سنج نیست</p>
    <p key={step} aria-live="polite" className="py-2 text-sm leading-7">{toPersianDigits(step+1)} از {toPersianDigits(steps.length)} · {steps[step]}</p>
    <div className="flex justify-between gap-2">
      <button type="button" className="mano-btn-outline min-h-11" disabled={!step} onClick={()=>setStep(step-1)}>قبلی</button>
      <button type="button" className="mano-btn-primary min-h-11" onClick={()=>setStep((step+1)%steps.length)}>{step===steps.length-1?'از ابتدا':'مرحله بعد'}</button>
    </div>
  </details>;
}
