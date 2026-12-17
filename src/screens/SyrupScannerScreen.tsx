import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Camera,
  ChevronDown,
  ChevronUp,
  Edit3,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  ShieldAlert,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  LIQUID_FORMULATION_LIST,
  type LiquidFormulation,
} from '../domain/liquidDoseVisualizerEngine.ts';
import {
  defaultDenominatorMl,
  defaultNumeratorMg,
  reconcileEditableSyrup,
  reconcileFromAiPayload,
} from '../domain/syrupConcentrationMatcher.ts';
import type { SavedSyrupScan, SyrupDosageForm, SyrupIngredientKey, SyrupScanConfidence } from '../domain/models.ts';
import type { GatewayResponseMeta } from '../domain/aiGatewayContracts.ts';
import { buildChildContextSummaryFa } from '../domain/promptBuilders.ts';
import {
  ApiClientError,
  isRequestCancelledError,
  requestSyrupScan,
} from '../api/geminiClient.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { parseClinicalDecimal } from '../domain/clinicalNumberInput.ts';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { GatewayMetaBanner } from '../components/GatewayMetaBanner.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { DisclosureSection } from '../components/DisclosureSection.tsx';

const INGREDIENT_OPTIONS: ReadonlyArray<{ key: SyrupIngredientKey; labelFa: string }> = [
  { key: 'ACETAMINOPHEN', labelFa: 'استامینوفن' },
  { key: 'IBUPROFEN', labelFa: 'ایبوپروفن' },
  { key: 'CETIRIZINE', labelFa: 'ستیریزین' },
  { key: 'UNKNOWN', labelFa: 'نامشخص' },
];

const DOSAGE_FORM_OPTIONS: ReadonlyArray<{ key: SyrupDosageForm; labelFa: string }> = [
  { key: 'DROPS', labelFa: 'قطره' },
  { key: 'SYRUP', labelFa: 'شربت' },
  { key: 'SUSPENSION', labelFa: 'سوسپانسیون' },
  { key: 'UNKNOWN', labelFa: 'نامشخص' },
];

function dosageFormLabelFa(form: SyrupDosageForm): string {
  return DOSAGE_FORM_OPTIONS.find((item) => item.key === form)?.labelFa ?? 'نامشخص';
}

export const SyrupScannerScreen: React.FC = () => {
  const { childProfile, vaccineBirthDateEpochMs } = useMano();
  const contextKey = JSON.stringify([childProfile.id, childProfile.birthDateEpochMs, childProfile.birthDateOrAgeFa, childProfile.ageMonthsExact, childProfile.weightKgText, vaccineBirthDateEpochMs]);
  return <SyrupScannerForProfile key={contextKey} />;
};

const SyrupScannerForProfile: React.FC = () => {
  const { childProfile, vaccineBirthDateEpochMs, savedSyrupScans, saveSyrupScan, navigate } =
    useMano();

  // Start in focused idle state rather than pre-filling a sample drug (avoids library/guide feel)
  const [hasActiveReview, setHasActiveReview] = useState(false);
  const [showManualFallback, setShowManualFallback] = useState(false);
  const [zoomPreview, setZoomPreview] = useState(false);

  const [drugNameFa, setDrugNameFa] = useState('');
  const [ingredientKey, setIngredientKey] = useState<SyrupIngredientKey>('UNKNOWN');
  const [dosageForm, setDosageForm] = useState<SyrupDosageForm>('UNKNOWN');
  const [mgAmountText, setMgAmountText] = useState('');
  const [perMlAmountText, setPerMlAmountText] = useState('');
  const [confidence, setConfidence] = useState<SyrupScanConfidence>('LOW');
  const [aiSafetyNote, setAiSafetyNote] = useState('');
  const [presetOverride, setPresetOverride] = useState<LiquidFormulation | null>(null);
  // Mandatory parent verification checkbox — resets to false whenever any field changes!
  const [parentVerified, setParentVerified] = useState(false);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [gatewayMeta, setGatewayMeta] = useState<GatewayResponseMeta | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const reconciled = useMemo(() => {
    const mg = parseClinicalDecimal(mgAmountText);
    const perMl = parseClinicalDecimal(perMlAmountText);
    return reconcileEditableSyrup({
      drugNameFa,
      ingredientKey,
      dosageForm,
      mgAmount: mg ?? 0,
      perMlAmount: perMl ?? 0,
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

  const openFilePicker = (useCamera: boolean) => {
    const input = fileInputRef.current;
    if (!input) return;
    if (useCamera) {
      input.setAttribute('capture', 'environment');
    } else {
      input.removeAttribute('capture');
    }
    input.value = '';
    input.click();
  };

  const resetScanner = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setScanning(false);
    setHasActiveReview(false);
    setPreviewUrl(null);
    setZoomPreview(false);
    setScanError(null);
    setGatewayMeta(null);
    setPolicyError(null);
    setPresetOverride(null);
    setDrugNameFa('');
    setIngredientKey('UNKNOWN');
    setDosageForm('UNKNOWN');
    setMgAmountText('');
    setPerMlAmountText('');
    setConfidence('LOW');
    setAiSafetyNote('');
    setParentVerified(false);
  };

  const startManualEntry = (keepPhoto: boolean) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setScanning(false);
    setHasActiveReview(true);
    setShowManualFallback(false);
    if (!keepPhoto) {
      setPreviewUrl(null);
      setZoomPreview(false);
    }
    setPresetOverride(null);
    setDrugNameFa('');
    setIngredientKey('UNKNOWN');
    setDosageForm('UNKNOWN');
    setMgAmountText('');
    setPerMlAmountText('');
    setConfidence('LOW');
    setAiSafetyNote('نام دارو و عدد mg در mL را مستقیماً از روی برچسب بطری وارد و تأیید کنید.');
    setParentVerified(false);
  };

  const applyPreset = (f: LiquidFormulation) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setScanning(false);
    setHasActiveReview(true);
    setShowManualFallback(false);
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
    setAiSafetyNote('فرآورده استاندارد انتخاب شد؛ پیش از مصرف، برچسب بطری واقعی کودک را تطبیق دهید.');
    setParentVerified(false);
  };

  const loadSavedBottle = (scan: SavedSyrupScan) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setScanning(false);
    const matched = LIQUID_FORMULATION_LIST.find((f) => f.id === scan.matchedFormulationIdRaw) ?? null;
    setHasActiveReview(true);
    setPreviewUrl(null);
    setZoomPreview(false);
    setScanError(null);
    setPresetOverride(matched);
    setDrugNameFa(scan.detectedDrugNameFa);
    setIngredientKey(scan.ingredientKey);
    setDosageForm(scan.dosageForm);
    setMgAmountText(scan.mgAmount > 0 ? String(scan.mgAmount) : '');
    setPerMlAmountText(scan.perMlAmount > 0 ? String(scan.perMlAmount) : '');
    setConfidence(scan.confidence);
    setAiSafetyNote(scan.safetyNoteFa);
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
    setZoomPreview(false);
    setShowManualFallback(false);
    // Clear the previous bottle immediately, even if the new file cannot be read.
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setDrugNameFa('');
    setIngredientKey('UNKNOWN');
    setDosageForm('UNKNOWN');
    setMgAmountText('');
    setPerMlAmountText('');
    setPresetOverride(null);
    setConfidence('LOW');
    setAiSafetyNote('');
    setPreviewUrl(null);
    setScanning(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (abortRef.current !== controller || controller.signal.aborted) return;
      if (!dataUrl) {
        abortRef.current = null;
        setScanning(false);
        setScanError('خواندن فایل تصویر ممکن نبود؛ برچسب را دستی وارد کنید.');
        return;
      }

      setPreviewUrl(dataUrl);
      setHasActiveReview(true);
      setScanning(true);
      try {
        const result = await requestSyrupScan({
          imageBase64: dataUrl,
          mimeType: file.type || 'image/jpeg',
          childContextSummaryFa: buildChildContextSummaryFa(childProfile),
          signal: controller.signal,
        });
        if (abortRef.current !== controller || controller.signal.aborted) return;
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
        if (abortRef.current !== controller) return;
        if (isRequestCancelledError(err)) {
          setScanError('تحلیل تصویر توسط کاربر لغو شد.');
        } else {
          setScanError(
            err instanceof ApiClientError || err instanceof Error
              ? err.message
              : 'خواندن خودکار تصویر در مرورگر در دسترس نیست. عکس برچسب کنار فرم نمایش داده می‌شود تا عدد mg و mL را دقیق وارد کنید.',
          );
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setScanning(false);
        }
      }
    };
    reader.onerror = () => {
      if (abortRef.current !== controller) return;
      abortRef.current = null;
      setScanning(false);
      setScanError('خواندن فایل تصویر ممکن نبود؛ برچسب را دستی وارد کنید.');
    };
    reader.readAsDataURL(file);
  };

  const handleOpenCalculator = () => {
    if (scanning || !parentVerified || !reconciled.matchedFormulation) return;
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


  return (
    <div data-testid="syrup-scanner-screen">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        aria-label="انتخاب یا عکاسی از برچسب بطری دارو"
        className="sr-only"
      />

      <div className="mano-sheet">
        <ManoPageHeader
          variant="sheet"
          accentTone="sky"
          eyebrowFa="تطبیق تصویری و دستی برچسب"
          titleFa="اسکنر برچسب شربت و قطره"
          descriptionFa="از بخش mg و mL بطری عکس بگیرید و غلظت آن را پیش از محاسبهٔ دوز با چشم خودتان تطبیق دهید. در نسخهٔ مرورگر عکس فقط روی دستگاه شما نمایش داده می‌شود و به سرور ارسال نمی‌شود."
          onBackHome={() => navigate({ name: 'home' })}
        />

        {/* Step 1: Focused Camera-First Capture */}
        <section className="mano-sheet-section mano-sheet-band-sage space-y-4">
          <div className="relative rounded-2xl border border-dashed border-[var(--mano-info-border)] bg-[var(--mano-surface)]/80 p-5 text-center dark:bg-[var(--mano-surface-soft)]/70">
            <div className="mx-auto flex max-w-md flex-col items-center gap-2.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--mano-info-soft)] text-[var(--mano-info)]">
                <Camera className="h-6 w-6 shrink-0" />
              </div>
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                ۱. انتخاب روش بررسی برچسب دارو
              </h2>
              <p className="text-xs leading-6 text-[var(--mano-muted)]">
                روی عدد <span dir="ltr" className="font-bold">mg / mL</span> بطری فوکوس کنید تا عکس آن را دقیقاً کنار فرم تطبیق ببینید. استخراج خودکار با دوربین در اپلیکیشن اندروید فعال است.
              </p>
              <div className="mt-1 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  data-testid="scanner-camera-capture-btn"
                  onClick={() => openFilePicker(true)}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
                >
                  <Camera className="h-4 w-4 shrink-0" />
                  <span>عکس با دوربین</span>
                </button>
                <button
                  type="button"
                  data-testid="scanner-pick-photo-btn"
                  onClick={() => openFilePicker(false)}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--mano-info-border)] bg-[var(--mano-surface)] px-4 text-xs font-bold text-[var(--mano-info)] hover:bg-[var(--mano-info-soft)]"
                >
                  <ImageIcon className="h-4 w-4 shrink-0" />
                  <span>انتخاب از گالری</span>
                </button>
                <button type="button" data-testid="scanner-manual-btn" onClick={() => startManualEntry(false)} className="mano-btn-outline min-h-[48px] min-w-0 text-xs whitespace-normal">
                  <Edit3 aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>ورود دستی عدد mg و mL</span>
                </button>
              </div>
            </div>

            {scanning ? (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[var(--mano-info)]">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  <span>در حال آماده‌سازی تصویر برچسب...</span>
                </span>
                <button
                  type="button"
                  onClick={handleCancelScan}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-3.5 text-xs font-bold text-[var(--mano-danger)]"
                >
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>لغو اسکن تصویر</span>
                </button>
              </div>
            ) : null}
          </div>

          {/* Collapsible secondary fallback */}
          <div className="border-t border-[var(--mano-hairline)] pt-2">
            <button
              type="button"
              data-testid="scanner-manual-fallback-toggle"
              aria-expanded={showManualFallback}
              aria-controls={showManualFallback ? "scanner-preset-options" : undefined}
              onClick={() => setShowManualFallback((prev) => !prev)}
              className="flex min-h-[48px] w-full items-center justify-between px-2 py-2 text-xs font-bold text-[var(--mano-muted)]"
            >
              <span>انتخاب از غلظت‌های ثبت‌شده در جدول</span>
              {showManualFallback ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
            </button>

            {showManualFallback ? (
              <div id="scanner-preset-options" className="space-y-3 border-t border-[var(--mano-hairline)] pt-3">
                <p className="text-xs leading-6 text-[var(--mano-muted)]">انتخاب یک مورد از جدول، جای بررسی برچسب واقعی را نمی‌گیرد.</p>
                <div className="text-xs font-bold text-[var(--mano-muted)]">
                  انتخاب سریع غلظت‌های کالیبرهٔ تب‌بر و آلرژی:
                </div>
                <div className="flex flex-wrap gap-2">
                  {LIQUID_FORMULATION_LIST.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      data-testid={`scanner-preset-${f.id}`}
                      aria-pressed={presetOverride?.id === f.id}
                      onClick={() => applyPreset(f)}
                      className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold ${
                        presetOverride?.id === f.id
                          ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
                      }`}
                    >
                      {f.shortLabelFa}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {scanError || gatewayMeta ? (
          <div className="mano-sheet-section space-y-3">
            {scanError ? <SeverityAlert severity="caution" title="وضعیت بررسی تصویر در مرورگر" body={scanError} /> : null}
            {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}
          </div>
        ) : null}

        {/* Step 2 & 3: Active Label Review + Side-by-Side Photo + Mandatory Parent Verification */}
        {!hasActiveReview ? (
          <div className="mano-sheet-section">
            <SeverityAlert
              severity="info"
              title="آمادهٔ بررسی برچسب بطری"
              body="پس از گرفتن عکس برچسب یا انتخاب ورود دستی، می‌توانید غلظت بطری را با مقادیر کالیبره تطبیق دهید و پس از تأیید مستقیم به محاسبه‌گر سرنگ بروید."
            />
          </div>
        ) : (
          <section className="mano-split-grid">
            {/* Editable Fields + Local Photo Reference */}
            <div className="mano-sheet-section space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                  ۲. تطبیق و ویرایش مقادیر برچسب
                </h2>
                <button
                  type="button"
                  onClick={resetScanner}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-xs font-bold text-[var(--mano-muted)]"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>اسکن جدید</span>
                </button>
              </div>

              {previewUrl ? (
                <div className="space-y-2 rounded-2xl bg-[var(--mano-surface-soft)] p-3">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--mano-muted)]">
                    <span>تصویر محلی بطری (فقط روی دستگاه شما)</span>
                    <button
                      type="button"
                      onClick={() => setZoomPreview((z) => !z)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold text-[var(--mano-ink)]"
                    >
                      {zoomPreview ? <ZoomOut className="h-4 w-4 shrink-0" /> : <ZoomIn className="h-4 w-4 shrink-0" />}
                      <span>{zoomPreview ? 'نمای عادی' : 'بزرگ‌نمایی'}</span>
                    </button>
                  </div>
                  <div className="overflow-auto rounded-xl bg-[var(--mano-surface)]">
                    <img
                      src={previewUrl}
                      alt="پیش‌نمایش برچسب شربت برای مقایسه چشمی"
                      className={`w-full object-contain transition-transform ${zoomPreview ? 'max-h-96 scale-125 origin-top' : 'max-h-52'}`}
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <label htmlFor="scanner-drug-name-input" className="block text-xs font-bold text-[var(--mano-ink)]">
                  نام دارو روی بطری
                </label>
                <input
                  id="scanner-drug-name-input"
                  type="text"
                  value={drugNameFa}
                  placeholder="مثلاً قطره استامینوفن یا شربت ایبوپروفن"
                  onChange={(e) => {
                    setDrugNameFa(e.target.value);
                    setPresetOverride(null);
                    setParentVerified(false);
                  }}
                  className="mano-input mt-1"
                />
              </div>

              <div className="space-y-2">
                <div id="scanner-ingredient-label" className="text-sm font-bold text-[var(--mano-ink)]">مادهٔ مؤثره:</div>
                <div role="group" aria-labelledby="scanner-ingredient-label" className="flex flex-wrap gap-2">
                  {INGREDIENT_OPTIONS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={ingredientKey === item.key}
                      onClick={() => {
                        setIngredientKey(item.key);
                        setPresetOverride(null);
                        setParentVerified(false);
                      }}
                      className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold ${
                        ingredientKey === item.key
                          ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                      }`}
                    >
                      {item.labelFa}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div id="scanner-form-label" className="text-sm font-bold text-[var(--mano-ink)]">شکل دارویی:</div>
                <div role="group" aria-labelledby="scanner-form-label" className="flex flex-wrap gap-2">
                  {DOSAGE_FORM_OPTIONS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={dosageForm === item.key}
                      onClick={() => {
                        setDosageForm(item.key);
                        setPresetOverride(null);
                        setParentVerified(false);
                      }}
                      className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold ${
                        dosageForm === item.key
                          ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                      }`}
                    >
                      {item.labelFa}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-[var(--mano-hairline)] pt-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="scanner-mg-input" className="block text-xs font-bold">
                    مقدار ماده مؤثره (mg)
                  </label>
                  <input
                    id="scanner-mg-input"
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    placeholder="مثلاً 120"
                    value={mgAmountText}
                    onChange={(e) => {
                      setMgAmountText(e.target.value);
                      setPresetOverride(null);
                      setParentVerified(false);
                    }}
                    className="mano-input mt-1 tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="scanner-perml-input" className="block text-xs font-bold">
                    در هر حجم (mL)
                  </label>
                  <input
                    id="scanner-perml-input"
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    placeholder="مثلاً 5"
                    value={perMlAmountText}
                    onChange={(e) => {
                      setPerMlAmountText(e.target.value);
                      setPresetOverride(null);
                      setParentVerified(false);
                    }}
                    className="mano-input mt-1 tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Step 3: Verification, Mix-Up Warnings & Forward CTA */}
            <div className="mano-sheet-section mano-sheet-band-warm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                  {reconciled.drugNameFa}
                </h2>
                <span className="min-w-0 break-words rounded-xl border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] px-3 py-2 tabular-nums text-lg font-extrabold text-[var(--mano-info-ink)]" dir="auto">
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
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-4 text-sm font-bold leading-7 text-[var(--mano-gold-ink)]">
                <input
                  type="checkbox"
                  data-testid="scanner-parent-verify-checkbox"
                  checked={parentVerified}
                  onChange={(e) => setParentVerified(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--mano-primary)]"
                />
                <span>
                  من والد کودک با نگاه مستقیم به بطری و جعبه دارو تأیید می‌کنم که نام ماده مؤثره، شکل دارویی و غلظت ({reconciled.concentrationDisplayFa}) دقیقاً با برچسب واقعی مطابقت دارد.
                </span>
              </label>

              {reconciled.matchedFormulation ? (
                <SeverityAlert severity="info" title="تطبیق غلظت انجام شد" body="نمایش حجم فقط پس از تأیید سن، وزن و برچسب در محاسبه‌گر آموزشی انجام می‌شود." />
              ) : (
                <SeverityAlert
                  severity="caution"
                  title="تطبیق قطعی با جدول کالیبره نشد"
                  body="مادهٔ مؤثره، شکل دارویی (قطره یا شربت) و عدد mg/mL را از روی بطری تکمیل کنید یا با داروساز مشورت کنید."
                />
              )}

              <button
                type="button"
                data-testid="scanner-forward-calculator-btn"
                disabled={scanning || !parentVerified || !reconciled.matchedFormulation}
                onClick={handleOpenCalculator}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--mano-primary)] px-4 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Calculator className="h-4 w-4 shrink-0" />
                <span>تأیید و انتقال به محاسبه‌گر سرنگ</span>
              </button>
            </div>
          </section>
        )}

        {savedSyrupScans.length > 0 ? (
          <DisclosureSection
            titleFa="آخرین بطری‌های تأییدشدهٔ کودک"
            badgeFa={String(savedSyrupScans.slice(0, 5).length)}
            tone="warm"
          >
            <div className="mano-list-divided">
              {savedSyrupScans.slice(0, 5).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="break-words font-bold text-[var(--mano-ink)]">{s.detectedDrugNameFa}</div>
                    <div className="tabular-nums text-xs text-[var(--mano-muted)]">
                      {s.mgAmount} mg / {s.perMlAmount} mL • {dosageFormLabelFa(s.dosageForm)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadSavedBottle(s)}
                    className="min-h-[44px] shrink-0 rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3.5 text-xs font-bold text-[var(--mano-ink)]"
                  >
                    بازبینی
                  </button>
                </div>
              ))}
            </div>
          </DisclosureSection>
        ) : null}

        <div className="mano-sheet-section flex items-center gap-2 text-xs text-[var(--mano-muted)]">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--mano-gold)]" />
          <span>هیچ تصویر اسکن‌شده‌ای جایگزین خواندن مستقیم برچسب دارو توسط والد یا داروساز نیست.</span>
        </div>

        <SourceBadge embedded sourceIds={['aap_med_safety', 'applied12_medication']} />
      </div>
    </div>
  );
};
