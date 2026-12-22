import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BriefcaseMedical,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CABINET_GROUP_PRESETS,
  type CabinetIngredientGroup,
  type HomeCabinetItem,
  PAO_OPTIONS_DAYS,
  auditHomeMedicineCabinet,
  createHomeCabinetItem,
  loadHomeMedicineCabinet,
  saveHomeMedicineCabinet,
} from '../domain/homeMedicineCabinet.ts';
import {
  auditCabinetForG6pd,
  loadG6pdShieldEnabled,
} from '../domain/g6pdActiveShield.ts';
import { toPersianDigits } from '../domain/suspensionDiscardTracker.ts';

const JALALI_YEAR_OPTIONS = [1405, 1406, 1407, 1408, 1409];
const JALALI_MONTH_QUICK_OPTIONS = [
  { m: 1, label: 'فروردین' },
  { m: 3, label: 'خرداد' },
  { m: 6, label: 'شهریور' },
  { m: 9, label: 'آذر' },
  { m: 12, label: 'اسفند' },
];

export const HomeMedicineCabinetCard: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [items, setItems] = useState<HomeCabinetItem[]>(() => loadHomeMedicineCabinet());
  const [showForm, setShowForm] = useState<boolean>(() => loadHomeMedicineCabinet().length === 0);
  const [group, setGroup] = useState<CabinetIngredientGroup>('acetaminophen');
  const [customName, setCustomName] = useState<string>('');
  const [expiryYear, setExpiryYear] = useState<number>(1406);
  const [expiryMonth, setExpiryMonth] = useState<number>(6);
  const [isOpened, setIsOpened] = useState<boolean>(true);
  const [paoDays, setPaoDays] = useState<number>(60);
  const [labelConfirmed, setLabelConfirmed] = useState<boolean>(false);
  const [g6pdEnabled, setG6pdEnabled] = useState<boolean>(() => loadG6pdShieldEnabled());

  useEffect(() => {
    saveHomeMedicineCabinet(items);
  }, [items]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handler = () => setG6pdEnabled(loadG6pdShieldEnabled());
    window.addEventListener('mano-g6pd-shield-changed', handler);
    return () => window.removeEventListener('mano-g6pd-shield-changed', handler);
  }, []);

  const selectedPreset = useMemo(
    () => CABINET_GROUP_PRESETS.find((p) => p.group === group) ?? CABINET_GROUP_PRESETS[0],
    [group],
  );
  const effectiveName = customName.trim() || selectedPreset.exampleNameFa;

  const audit = useMemo(() => auditHomeMedicineCabinet(items), [items]);
  const g6pdFlags = useMemo(
    () => auditCabinetForG6pd(items, g6pdEnabled),
    [items, g6pdEnabled],
  );

  const handleSave = () => {
    const created = createHomeCabinetItem({
      productNameFa: effectiveName,
      ingredientGroup: group,
      expiryJalaliYear: expiryYear,
      expiryJalaliMonth: expiryMonth,
      isOpened,
      openedAtEpochMs: isOpened ? Date.now() : null,
      paoDaysAfterOpening: isOpened ? paoDays : null,
      labelConfirmed,
    });
    if (!created) return;
    setItems((prev) => [created, ...prev]);
    setCustomName('');
    setLabelConfirmed(false);
    setShowForm(false);
  };

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <section
      data-testid="home-medicine-cabinet-card"
      className={embedded ? 'space-y-4' : 'mano-card space-y-4 p-5'}
    >
      <button
        type="button"
        onClick={() => setShowForm((v) => !v)}
        data-testid="home-cabinet-toggle"
        className="flex min-h-[48px] w-full items-center justify-between gap-3 text-right"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]">
            <BriefcaseMedical className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              کمد داروی خانگی کودک و ممیز هم‌پوشانی
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              ثبت انقضای جعبه، مهلت پس از بازشدن درِ بطری و کشف خودکار هم‌پوشانی مواد مؤثره
            </p>
          </div>
        </div>
        {showForm ? (
          <ChevronUp className="h-5 w-5 shrink-0 text-[var(--mano-success-ink)]" />
        ) : (
          <ChevronDown className="h-5 w-5 shrink-0 text-[var(--mano-success-ink)]" />
        )}
      </button>

      {g6pdFlags.length > 0 ? (
        <div className="space-y-2">
          {g6pdFlags.map((flag) => (
            <div
              key={`g6pd_${flag.itemId}`}
              data-testid={`cabinet-g6pd-flag-${flag.itemId}`}
              className={`flex items-start gap-2.5 rounded-[14px] border p-3.5 text-xs ${
                flag.severity === 'critical'
                  ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                  : 'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum-ink)]'
              }`}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-0.5">
                <div className="font-extrabold">{flag.titleFa}</div>
                <p className="leading-5 text-[var(--mano-ink)]">{flag.bodyFa}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {audit.overlaps.length > 0 ? (
        <div className="space-y-2">
          {audit.overlaps.map((overlap) => (
            <div
              key={overlap.id}
              data-testid={`cabinet-overlap-${overlap.id}`}
              className={`flex items-start gap-2.5 rounded-[14px] border p-3.5 text-xs ${
                overlap.severity === 'critical'
                  ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                  : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
              }`}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-0.5">
                <div className="font-extrabold">{overlap.titleFa}</div>
                <p className="leading-5 text-[var(--mano-ink)]">{overlap.bodyFa}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {audit.evaluations.length > 0 ? (
        <div className={embedded ? 'mano-list-divided border-t border-[var(--mano-hairline)]' : 'grid grid-cols-1 gap-2.5 md:grid-cols-2'}>
          {audit.evaluations.map((ev) => {
            const isExpired = ev.status === 'expired';
            const isSoon = ev.status === 'expiring_soon';
            return (
              <div
                key={ev.item.id}
                data-testid={`cabinet-item-${ev.item.id}`}
                className={
                  embedded
                    ? 'space-y-2 py-3'
                    : `space-y-2 rounded-[14px] border bg-[var(--mano-bg)]/65 p-3.5 ${
                        isExpired
                          ? 'border-[var(--mano-danger-border)]'
                          : isSoon
                            ? 'border-[var(--mano-gold-border)]'
                            : 'border-[var(--mano-success-border)]'
                      }`
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                      {ev.item.productNameFa}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        ev.iranianStandardDosingMatch
                          ? 'text-[var(--mano-success-ink)]'
                          : 'text-[var(--mano-muted)]'
                      }`}
                    >
                      {ev.dosingBadgeFa}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-[10px] px-2.5 py-1 text-xs font-extrabold ${
                      isExpired
                        ? 'bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                        : isSoon
                          ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                          : 'bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]'
                    }`}
                  >
                    {ev.statusBadgeFa}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-xs leading-5 ${
                      isExpired ? 'font-bold text-[var(--mano-danger)]' : 'text-[var(--mano-muted)]'
                    }`}
                  >
                    {ev.reasonFa}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleDelete(ev.item.id)}
                    aria-label="حذف دارو از کمد خانگی"
                    data-testid={`delete-cabinet-item-${ev.item.id}`}
                    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-border)] text-[var(--mano-muted)] hover:border-[var(--mano-danger-border)] hover:bg-[var(--mano-danger-soft)] hover:text-[var(--mano-danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {showForm ? (
        <div className={embedded ? 'space-y-3 border-t border-[var(--mano-hairline)] pt-4' : 'space-y-3 rounded-[16px] border border-[var(--mano-border)] bg-[var(--mano-bg)]/60 p-4'}>
          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--mano-ink)]">۱) دسته ماده مؤثره دارو</div>
            <div className="flex flex-wrap gap-1.5">
              {CABINET_GROUP_PRESETS.map((preset) => (
                <button
                  key={preset.group}
                  type="button"
                  onClick={() => setGroup(preset.group)}
                  data-testid={`cabinet-group-${preset.group}`}
                  className={`min-h-[44px] rounded-[14px] border px-3 py-1.5 text-xs font-bold transition ${
                    group === preset.group
                      ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                  }`}
                >
                  {preset.labelFa}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              data-testid="cabinet-product-name-input"
              placeholder={selectedPreset.exampleNameFa}
              className="mano-input text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--mano-ink)]">
                ۲) سال و ماه شمسی انقضای چاپ‌شده روی جعبه
              </div>
              <div className="flex flex-wrap gap-1.5">
                {JALALI_YEAR_OPTIONS.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setExpiryYear(yr)}
                    data-testid={`cabinet-year-${yr}`}
                    className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold ${
                      expiryYear === yr
                        ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                    }`}
                  >
                    {toPersianDigits(yr)}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {JALALI_MONTH_QUICK_OPTIONS.map((opt) => (
                  <button
                    key={opt.m}
                    type="button"
                    onClick={() => setExpiryMonth(opt.m)}
                    data-testid={`cabinet-month-${opt.m}`}
                    className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold ${
                      expiryMonth === opt.m
                        ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--mano-ink)]">
                ۳) وضعیت بازشدن درِ بطری و مهلت بروشور (PAO)
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsOpened(true)}
                  data-testid="cabinet-opened-yes"
                  className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold ${
                    isOpened
                      ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                  }`}
                >
                  درِ بطری باز شده
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpened(false)}
                  data-testid="cabinet-opened-no"
                  className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold ${
                    !isOpened
                      ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                  }`}
                >
                  پلمپ (باز نشده)
                </button>
              </div>
              {isOpened ? (
                <div className="flex flex-wrap gap-1.5">
                  {PAO_OPTIONS_DAYS.map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setPaoDays(days)}
                      data-testid={`cabinet-pao-${days}`}
                      className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold ${
                        paoDays === days
                          ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                      }`}
                    >
                      {toPersianDigits(days)} روز
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLabelConfirmed((v) => !v)}
            data-testid="cabinet-label-confirm-checkbox"
            className="flex min-h-[48px] w-full items-center gap-2.5 rounded-[12px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-3 py-2 text-right text-xs font-bold text-[var(--mano-gold-ink)]"
          >
            {labelConfirmed ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--mano-success)]" />
            ) : (
              <Circle className="h-5 w-5 shrink-0 text-[var(--mano-gold-ink)]" />
            )}
            <span>
              تأیید می‌کنم تاریخ انقضا و مدت نگهداری پس از بازشدن را از روی جعبه/بروشور بسته ایرانی خوانده‌ام.
            </span>
          </button>

          <button
            type="button"
            disabled={!effectiveName || !labelConfirmed}
            onClick={handleSave}
            data-testid="save-cabinet-item-button"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--mano-success)] px-4 text-xs font-extrabold text-white transition disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            <span>افزودن به کمد داروی خانگی</span>
          </button>
        </div>
      ) : null}
    </section>
  );
};
