import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
            اسکنر هوشمند برچسب شربت و تطبیق غلظت
          </h1>
          <p className="mt-1 text-xs text-[#52675D] dark:text-[#B2C2BC]">
            خواندن غلظت میلی‌گرم بر میلی‌لیتر از تصویر بطری یا انتخاب کالیبره‌شده با تأیید اجباری والد
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E3DFD3] px-3 text-xs font-bold dark:border-[#2A4244]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      {/* Image Upload & Calibrated Quick Presets */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-[18px] border border-[#E3DFD3] bg-white p-5 lg:col-span-6 dark:border-[#2A4244] dark:bg-[#172728]">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#426B59] dark:text-[#A7E1DF]">
            <Camera className="h-4 w-4" />
            <span>۱. بارگذاری تصویر برچسب دارو یا انتخاب سریع فرمولاسیون</span>
          </h2>

          <label className="flex min-h-[110px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E3DFD3] bg-[#EDF4EF] p-4 text-center hover:border-[#426B59] dark:border-[#2A4244] dark:bg-[#1F3436]">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="sr-only"
            />
            {scanning ? (
              <div className="flex items-center gap-2 text-xs font-bold text-[#426B59] dark:text-[#A7E1DF]">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>در حال خواندن غلظت روی برچسب...</span>
              </div>
            ) : (
              <>
                <ScanLine className="h-7 w-7 text-[#426B59] dark:text-[#A7E1DF]" />
                <span className="mt-2 text-xs font-bold text-[#243D35] dark:text-[#F8F7F2]">
                  انتخاب عکس برچسب شربت یا قطره (تحلیل با هوش مصنوعی)
                </span>
                <span className="mt-0.5 text-[11px] text-[#52675D] dark:text-[#B2C2BC]">
                  یا در پایین از دکمه‌های فرمولاسیون استاندارد استفاده کنید
                </span>
              </>
            )}
          </label>

          {scanning ? (
            <button
              type="button"
              onClick={handleCancelScan}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#EABAC0] bg-[#FDECEE] px-3.5 text-xs font-bold text-[#B93838] dark:border-[#72443B] dark:bg-[#4A1D22] dark:text-[#F28B95]"
            >
              <XCircle className="h-4 w-4" />
              <span>لغو اسکن تصویر</span>
            </button>
          ) : null}

          {previewUrl ? (
            <img
              src={previewUrl}
              alt="پیش‌نمایش برچسب شربت"
              className="max-h-48 w-full rounded-2xl border border-[#E3DFD3] object-contain dark:border-[#2A4244]"
            />
          ) : null}

          {scanError ? <SeverityAlert severity="caution" title="نتیجه اسکن تصویر" body={scanError} /> : null}
          {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}

          <div>
            <div className="mb-2 text-xs font-bold text-[#243D35] dark:text-[#F8F7F2]">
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
                      ? 'border-[#426B59] bg-[#DCE8DF] text-[#426B59] dark:border-[#A7E1DF] dark:bg-[#1F3436] dark:text-[#A7E1DF]'
                      : 'border-[#E3DFD3] bg-[#EDF4EF] text-[#52675D] dark:border-[#2A4244] dark:bg-[#1F3436]'
                  }`}
                >
                  {f.shortLabelFa}
                </button>
              ))}
            </div>
          </div>

          {/* Editable Verification Fields — editing any resets parentVerified */}
          <div className="grid grid-cols-1 gap-3 pt-2 border-t border-[#E3DFD3] sm:grid-cols-2 dark:border-[#2A4244]">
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
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E3DFD3] bg-[#EDF4EF] px-3 text-sm tabular-nums dark:border-[#2A4244] dark:bg-[#1F3436]"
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
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E3DFD3] bg-[#EDF4EF] px-3 text-sm tabular-nums dark:border-[#2A4244] dark:bg-[#1F3436]"
              />
            </div>
          </div>
        </div>

        {/* Verification & Preview Column */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-[18px] border border-[#E3DFD3] bg-white p-5 space-y-4 dark:border-[#2A4244] dark:bg-[#172728]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
                {reconciled.drugNameFa}
              </h2>
              <span className="tabular-nums text-xs font-extrabold text-[#426B59] dark:text-[#A7E1DF]">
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
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#EEDBBE] bg-[#FDF5E6] p-4 text-xs font-bold leading-5 text-[#6A4008] dark:border-[#5A4929] dark:bg-[#332917] dark:text-[#F4DFB8]">
              <input
                type="checkbox"
                data-testid="scanner-parent-verify-checkbox"
                checked={parentVerified}
                onChange={(e) => setParentVerified(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#426B59]"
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
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#426B59] px-4 text-sm font-bold text-white hover:bg-[#335547] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
            >
              <Calculator className="h-4 w-4" />
              <span>انتقال به محاسبه‌گر دوز و ثبت نوبت</span>
            </button>
          </div>

          {savedSyrupScans.length > 0 ? (
            <section className="rounded-[18px] border border-[#E3DFD3] bg-white p-4 space-y-2 dark:border-[#2A4244] dark:bg-[#172728]">
              <h3 className="text-xs font-extrabold text-[#52675D] dark:text-[#B2C2BC]">
                آخرین بطری‌های بررسی‌شده
              </h3>
              {savedSyrupScans.slice(0, 3).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs py-1">
                  <span className="font-bold">{s.detectedDrugNameFa}</span>
                  <span className="tabular-nums text-[#52675D] dark:text-[#B2C2BC]">
                    {s.mgAmount}mg / {s.perMlAmount}mL
                  </span>
                </div>
              ))}
            </section>
          ) : null}
        </div>
      </section>

      <div className="rounded-2xl border border-[#E3DFD3] bg-[#EDF4EF] p-3 text-xs text-[#52675D] flex items-center gap-2 dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#B2C2BC]">
        <ShieldAlert className="h-4 w-4 shrink-0 text-[#A36B19]" />
        <span>هیچ تصویر اسکن‌شده‌ای جایگزین خواندن مستقیم برچسب دارو توسط والد یا داروساز نیست.</span>
      </div>

      <SourceBadge sourceIds={['aap_med_safety', 'applied12_medication']} />
    </div>
  );
};
