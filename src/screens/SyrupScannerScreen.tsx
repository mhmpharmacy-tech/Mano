import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Camera,
  Loader2,
  ScanLine,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  LIQUID_FORMULATION_LIST,
  initialAgeMonthsFromProfile,
  type LiquidFormulation,
} from '../domain/liquidDoseVisualizerEngine.ts';
import {
  defaultDenominatorMl,
  defaultNumeratorMg,
  reconcileEditableSyrup,
  reconcileFromAiPayload,
} from '../domain/syrupConcentrationMatcher.ts';
import type { SyrupDosageForm, SyrupIngredientKey, SyrupScanConfidence } from '../domain/models.ts';
import type { GatewayResponseMeta } from '../domain/aiGatewayContracts.ts';
import { buildChildContextSummaryFa } from '../domain/promptBuilders.ts';
import {
  ApiClientError,
  isRequestCancelledError,
  requestSyrupScan,
} from '../api/geminiClient.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { VisualSyringeCanvas } from '../components/VisualSyringeCanvas.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { GatewayMetaBanner } from '../components/GatewayMetaBanner.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';

export const SyrupScannerScreen: React.FC = () => {
  const { childProfile, vaccineBirthDateEpochMs, savedSyrupScans, saveSyrupScan, navigate } =
    useMano();

  const [drugNameFa, setDrugNameFa] = useState('شربت استامینوفن کودکان');
  const [ingredientKey, setIngredientKey] = useState<SyrupIngredientKey>('ACETAMINOPHEN');
  const [dosageForm, setDosageForm] = useState<SyrupDosageForm>('SYRUP');
  const [mgAmountText, setMgAmountText] = useState('120');
  const [perMlAmountText, setPerMlAmountText] = useState('5');
  const [confidence, setConfidence] = useState<SyrupScanConfidence>('HIGH');
  const [aiSafetyNote, setAiSafetyNote] = useState('');
  const [presetOverride, setPresetOverride] = useState<LiquidFormulation | null>(
    LIQUID_FORMULATION_LIST[1],
  );
  // Mandatory parent verification checkbox — resets to false whenever any field changes!
  const [parentVerified, setParentVerified] = useState(false);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [gatewayMeta, setGatewayMeta] = useState<GatewayResponseMeta | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const reconciled = useMemo(() => {
    const mg = Number.parseFloat(mgAmountText);
    const perMl = Number.parseFloat(perMlAmountText);
    return reconcileEditableSyrup({
      drugNameFa,
      ingredientKey,
      dosageForm,
      mgAmount: Number.isFinite(mg) ? mg : 0,
      perMlAmount: Number.isFinite(perMl) ? perMl : 0,
      confidence,
      aiSafetyNoteFa: aiSafetyNote,
      presetOverride,
      isPediatricFeverOrAllergyLiquid: true,
      childProfile,
      birthDateEpochMs: vaccineBirthDateEpochMs,
    });
  }, [
    drugNameFa,
    ingredientKey,
    dosageForm,
    mgAmountText,
    perMlAmountText,
    confidence,
    aiSafetyNote,
    presetOverride,
    childProfile,
    vaccineBirthDateEpochMs,
  ]);

  const applyPreset = (f: LiquidFormulation) => {
    setPresetOverride(f);
    setDrugNameFa(f.titleFa);
    setIngredientKey(
      f.key.startsWith('IBUPROFEN')
        ? 'IBUPROFEN'
        : f.key.startsWith('CETIRIZINE')
          ? 'CETIRIZINE'
          : 'ACETAMINOPHEN',
    );
    setDosageForm(
      f.key === 'ACETAMINOPHEN_DROPS_100'
        ? 'DROPS'
        : f.key === 'IBUPROFEN_SYRUP_100_5' || f.key === 'ACETAMINOPHEN_SYRUP_160_5'
          ? 'SUSPENSION'
          : 'SYRUP',
    );
    setMgAmountText(String(defaultNumeratorMg(f)));
    setPerMlAmountText(String(defaultDenominatorMl(f)));
    setConfidence('HIGH');
    setAiSafetyNote('');
    setParentVerified(false);
  };

  const handleCancelScan = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setScanning(false);
    setScanError('تحلیل تصویر برچسب توسط کاربر لغو شد.');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);
    setPolicyError(null);
    setGatewayMeta(null);
    setParentVerified(false);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setPreviewUrl(dataUrl);
      setScanning(true);
      try {
        const result = await requestSyrupScan({
          imageBase64: dataUrl,
          mimeType: file.type || 'image/jpeg',
          childContextSummaryFa: buildChildContextSummaryFa(childProfile),
          signal: controller.signal,
        });
        const rec = reconcileFromAiPayload(result.data, childProfile, vaccineBirthDateEpochMs);
        setPresetOverride(rec.matchedFormulation);
        setDrugNameFa(rec.drugNameFa);
        setIngredientKey(rec.ingredientKey);
        setDosageForm(rec.dosageForm);
        setMgAmountText(rec.mgAmount > 0 ? String(rec.mgAmount) : '');
        setPerMlAmountText(rec.perMlAmount > 0 ? String(rec.perMlAmount) : '');
        setConfidence(rec.confidence);
        setAiSafetyNote(rec.safetyNoteFa);
        setGatewayMeta(result.meta);
        setPolicyError(result.policyError ?? null);
        setParentVerified(false);
      } catch (err) {
        if (isRequestCancelledError(err)) {
          setScanError('تحلیل تصویر توسط کاربر لغو شد.');
        } else {
          setScanError(
            err instanceof ApiClientError || err instanceof Error
              ? err.message
              : 'تحلیل تصویر برچسب با خطا مواجه شد. می‌توانید غلظت بطری را به‌صورت دستی در پایین انتخاب کنید.',
          );
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setScanning(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenCalculator = () => {
    if (!parentVerified || !reconciled.matchedFormulation) return;
    saveSyrupScan({
      id: `scan_${Date.now()}`,
      detectedDrugNameFa: reconciled.drugNameFa,
      ingredientKey: reconciled.ingredientKey,
      dosageForm: reconciled.dosageForm,
      mgAmount: reconciled.mgAmount,
      perMlAmount: reconciled.perMlAmount,
      matchedFormulationIdRaw: reconciled.matchedFormulationIdRaw,
      confidence: reconciled.confidence,
      safetyNoteFa: reconciled.safetyNoteFa,
      parentVerified: true,
      createdAtMs: Date.now(),
      createdAtLabelFa: 'هم‌اکنون',
    });
    navigate({ name: 'fever-dose', prefillFormulationId: reconciled.matchedFormulation.id });
  };

  const ageMonths = initialAgeMonthsFromProfile(childProfile, vaccineBirthDateEpochMs);

  return (
    <div className="space-y-6" data-testid="syrup-scanner-screen">
      <ManoPageHeader
        accentTone="sky"
        eyebrowFa="دستیار خواندن برچسب بطری"
        titleFa="اسکنر هوشمند برچسب شربت و تطبیق غلظت"
        descriptionFa="خواندن غلظت میلی‌گرم بر میلی‌لیتر از تصویر بطری یا انتخاب کالیبره‌شده با تأیید اجباری والد"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {/* Image Upload & Calibrated Quick Presets */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-xs lg:col-span-6">
          <h2 className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-info)]">
            <Camera className="h-4 w-4" />
            <span>۱. بارگذاری تصویر برچسب دارو یا انتخاب سریع فرمولاسیون</span>
          </h2>

          <label className="flex min-h-[110px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/50 p-4 text-center transition-colors hover:border-[var(--mano-info)]">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="sr-only"
            />
            {scanning ? (
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--mano-info)]">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>در حال خواندن غلظت روی برچسب...</span>
              </div>
            ) : (
              <>
                <ScanLine className="h-7 w-7 text-[var(--mano-info)]" />
                <span className="mt-2 text-xs font-bold text-[var(--mano-ink)]">
                  انتخاب عکس برچسب شربت یا قطره (تحلیل با هوش مصنوعی)
                </span>
                <span className="mt-0.5 text-[11px] text-[var(--mano-muted)]">
                  یا در پایین از دکمه‌های فرمولاسیون استاندارد استفاده کنید
                </span>
              </>
            )}
          </label>

          {scanning ? (
            <button
              type="button"
              onClick={handleCancelScan}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-3.5 text-xs font-bold text-[var(--mano-danger)]"
            >
              <XCircle className="h-4 w-4" />
              <span>لغو اسکن تصویر</span>
            </button>
          ) : null}

          {previewUrl ? (
            <img
              src={previewUrl}
              alt="پیش‌نمایش برچسب شربت"
              className="max-h-48 w-full rounded-2xl border border-[var(--mano-border)] object-contain"
            />
          ) : null}

          {scanError ? <SeverityAlert severity="caution" title="نتیجه اسکن تصویر" body={scanError} /> : null}
          {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}

          <div>
            <div className="mb-2 text-xs font-bold text-[var(--mano-ink)]">
              فرمولاسیون‌های استاندارد رایج (برای تطبیق فوری):
            </div>
            <div className="flex flex-wrap gap-2">
              {LIQUID_FORMULATION_LIST.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`scanner-preset-${f.id}`}
                  onClick={() => applyPreset(f)}
                  className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold ${
                    presetOverride?.id === f.id
                      ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                  }`}
                >
                  {f.shortLabelFa}
                </button>
              ))}
            </div>
          </div>

          {/* Editable Verification Fields — editing any resets parentVerified */}
          <div className="grid grid-cols-1 gap-3 pt-2 border-t border-[var(--mano-border)] sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold">مقدار ماده مؤثره (mg)</label>
              <input
                type="number"
                value={mgAmountText}
                onChange={(e) => {
                  setMgAmountText(e.target.value);
                  setPresetOverride(null);
                  setParentVerified(false);
                }}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">در هر حجم (mL)</label>
              <input
                type="number"
                value={perMlAmountText}
                onChange={(e) => {
                  setPerMlAmountText(e.target.value);
                  setPresetOverride(null);
                  setParentVerified(false);
                }}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Verification & Preview Column */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                {reconciled.drugNameFa}
              </h2>
              <span className="tabular-nums text-xs font-extrabold text-[var(--mano-info)]">
                {reconciled.concentrationDisplayFa}
              </span>
            </div>

            {reconciled.mixUpWarningFa ? (
              <SeverityAlert
                severity={reconciled.warningSeverity}
                title="هشدار ایمنی غلظت"
                body={reconciled.mixUpWarningFa}
              />
            ) : null}

            {/* Mandatory Unchecked Verification Checkbox */}
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-4 text-xs font-bold leading-5 text-[var(--mano-gold-ink)]">
              <input
                type="checkbox"
                data-testid="scanner-parent-verify-checkbox"
                checked={parentVerified}
                onChange={(e) => setParentVerified(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--mano-primary)]"
              />
              <span>
                من والد کودک با نگاه مستقیم به بطری و جعبه دارو تأیید می‌کنم که نام ماده مؤثره و غلظت ({reconciled.concentrationDisplayFa}) دقیقاً با برچسب واقعی مطابقت دارد.
              </span>
            </label>

            {reconciled.matchedFormulation ? (
              <VisualSyringeCanvas
                formulation={reconciled.matchedFormulation}
                result={reconciled.dosePreview}
                showExactValues={
                  parentVerified &&
                  ageMonths !== null &&
                  Boolean(reconciled.dosePreview && !reconciled.dosePreview.isBlocked)
                }
              />
            ) : (
              <SeverityAlert
                severity="caution"
                title="تطبیق قطعی با جدول کالیبره نشد"
                body="اطمینان حاصل کنید مقدار mg، حجم mL و شکل دارویی (قطره یا شربت) با یکی از فرمولاسیون‌های استاندارد مطابقت دارد یا با داروساز مشورت کنید."
              />
            )}

            <button
              type="button"
              data-testid="scanner-forward-calculator-btn"
              disabled={!parentVerified || !reconciled.matchedFormulation}
              onClick={handleOpenCalculator}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--mano-primary)] px-4 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Calculator className="h-4 w-4" />
              <span>انتقال به محاسبه‌گر دوز و ثبت نوبت</span>
            </button>
          </div>

          {savedSyrupScans.length > 0 ? (
            <section className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4 space-y-2 shadow-xs">
              <h3 className="text-xs font-extrabold text-[var(--mano-muted)]">
                آخرین بطری‌های بررسی‌شده
              </h3>
              {savedSyrupScans.slice(0, 3).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs py-1">
                  <span className="font-bold">{s.detectedDrugNameFa}</span>
                  <span className="tabular-nums text-[var(--mano-muted)]">
                    {s.mgAmount}mg / {s.perMlAmount}mL
                  </span>
                </div>
              ))}
            </section>
          ) : null}
        </div>
      </section>

      <div className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-3 text-xs text-[var(--mano-muted)] flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--mano-gold)]" />
        <span>هیچ تصویر اسکن‌شده‌ای جایگزین خواندن مستقیم برچسب دارو توسط والد یا داروساز نیست.</span>
      </div>

      <SourceBadge sourceIds={['aap_med_safety', 'applied12_medication']} />
    </div>
  );
};
