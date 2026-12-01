import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCopy,
  Edit3,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  TREATMENT_DOSAGE_FORMS,
  buildTreatmentCaregiverShareText,
  getTreatmentSlotCounts,
  resolvePlanChildSummary,
  type TreatmentMedicationItem,
} from '../domain/treatmentPlan.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { TreatmentPlanEditorModal } from '../components/TreatmentPlanEditorSheets.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';

export const TreatmentPlanScreen: React.FC = () => {
  const {
    treatmentPlan,
    childProfile,
    toggleTreatmentSlot,
    upsertTreatmentMedication,
    deleteTreatmentMedication,
    resetTreatmentToday,
    navigate,
    notify,
  } = useMano();

  const [editingItem, setEditingItem] = useState<TreatmentMedicationItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  const counts = getTreatmentSlotCounts(treatmentPlan);
  const childSummary = resolvePlanChildSummary(treatmentPlan, childProfile);
  const legacyRows = treatmentPlan.legacyUnreviewedMedications ?? [];

  const handleCopy = async () => {
    const text = buildTreatmentCaregiverShareText(treatmentPlan, childProfile);
    try {
      await navigator.clipboard.writeText(text);
      notify('متن کامل برنامه درمانی برای مراقب یا همسر کپی شد.', 'success');
    } catch {
      notify('امکان کپی خودکار نبود.', 'danger');
    }
  };

  return (
    <div className="space-y-6" data-testid="treatment-plan-screen">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#C4B3F0]/65 bg-gradient-to-l from-[#EFEBF8]/80 via-white to-white p-4 dark:border-[#4B3F6E] dark:from-[#27213B]/70 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <h1 className="font-display-fa text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            یادداشت دارویی و ثبت نوبت‌های امروز
          </h1>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
            ثبت نوبت‌های دارویی امروز برای پیشگیری از فراموشی یا دوباره‌کاری بین والدین
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setEditorOpen(true);
            }}
            data-testid="treatment-add-med-btn"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F5C58] px-3.5 text-xs font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
          >
            <Plus className="h-4 w-4" />
            <span>افزودن دارو</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]"
          >
            <ClipboardCopy className="h-4 w-4" />
            <span>کپی برنامه</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]"
          >
            <Printer className="h-4 w-4" />
            <span>چاپ</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>خانه</span>
          </button>
        </div>
      </div>

      {legacyRows.length > 0 ? (
        <aside data-testid="treatment-legacy-notice" className="rounded-2xl border border-[#EAD19E] bg-[#FBF1DC] p-4 text-xs leading-6 text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F8E3B8]">
          <p className="font-bold">نمونه‌های دارویی قدیمی از برنامه فعال کنار گذاشته شدند.</p>
          <p>این موارد دستور مصرف شما یا نسخه تأییدشده نیستند. اطلاعات قبلی برای بازبینی نگهداری شده و در نوبت‌های امروز محاسبه نمی‌شود.</p>
          <details className="mt-2">
            <summary className="cursor-pointer font-bold">مشاهده اطلاعات قدیمی ({toPersianDigits(legacyRows.length)} مورد)</summary>
            <ul className="mt-2 space-y-2">
              {legacyRows.map((med, index) => (
                <li key={`${med.id}-${index}`} className="rounded-xl border border-current/20 p-3">
                  <p className="font-bold">{med.nameWithStrengthFa}</p>
                  <p>متن قبلی مقدار: {med.doseAmountFa}</p>
                  <p>متن قبلی زمان‌بندی: {med.scheduleLabelFa}</p>
                  {med.foodRelationFa ? <p>متن قبلی درباره غذا: {med.foodRelationFa}</p> : null}
                  {med.counselingNoteFa ? <p>یادداشت قبلی: {med.counselingNoteFa}</p> : null}
                </li>
              ))}
            </ul>
          </details>
        </aside>
      ) : null}

      <section className="rx-paper rounded-[20px] border p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold opacity-80">
              ثبت شخصی مراقب · بدون تأیید پزشک یا داروساز
            </div>
            <h2 className="font-display-fa mt-1 text-lg font-extrabold">{childSummary}</h2>
            <p className="text-xs opacity-80">{treatmentPlan.prescriptionDateFa}</p>
          </div>

          <div className="text-left">
            <div className="text-xs font-semibold opacity-80">پیشرفت نوبت‌های امروز</div>
            <div data-testid="treatment-progress-counter" className="font-display-fa tabular-nums text-2xl font-extrabold">
              {toPersianDigits(counts.completedTodaySlots)} / {toPersianDigits(counts.totalDailySlots)}
            </div>
          </div>
        </div>

        <div className="rx-gold-rule h-px w-full" />

        {/* Controls Strip */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 text-xs">
          <label className="flex items-center gap-2 font-bold">
            <input
              type="checkbox"
              checked={false}
              disabled
              className="h-4 w-4 accent-[#0F5C58]"
            />
            <Bell className="h-4 w-4" />
            <span>یادآور خودکار در دسترس نیست؛ ثبت نوبت‌ها دستی است.</span>
          </label>
          <button
            type="button"
            onClick={resetTreatmentToday}
            className="inline-flex items-center gap-1 font-bold hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>بازنشانی تیک‌های امروز</span>
          </button>
        </div>

        {/* Medications List */}
        <div className="space-y-4">
          {treatmentPlan.medications.length === 0 ? (
            <div data-testid="treatment-empty-state" className="rounded-2xl border border-dashed border-[#E5E0D5] bg-white/75 p-6 text-center dark:border-[#264148] dark:bg-[#192F34]">
              <h3 className="font-display-fa text-base font-extrabold">هنوز دارویی ثبت نکرده‌اید</h3>
              <p className="mt-2 text-sm leading-7 opacity-80">پس از دریافت دستور مکتوب پزشک یا برچسب داروخانه، اطلاعات دارو را خودتان وارد کنید.</p>
              <p className="mt-1 text-xs leading-6 opacity-80">این یادداشت محلی، نسخه یا پیشنهاد درمان نیست.</p>
            </div>
          ) : null}
          {treatmentPlan.medications.map((med) => {
            const formLabel = TREATMENT_DOSAGE_FORMS.find((f) => f.id === med.form)?.labelFa ?? med.form;
            const slots = Array.from({ length: Math.min(6, Math.max(1, med.dailyDoseSlots)) }, (_, i) => i + 1);

            return (
              <article
                key={med.id}
                data-testid={`treatment-med-${med.id}`}
                className="rounded-2xl border border-[#E5E0D5] bg-white/90 p-4 space-y-3 dark:border-[#264148] dark:bg-[#192F34]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold opacity-75">{formLabel} · {med.scheduleLabelFa}</span>
                    <h3 className="font-display-fa text-base font-extrabold">{med.nameWithStrengthFa}</h3>
                    <div className="mt-1 text-sm font-bold text-[#0F5C58] dark:text-[#66DFD1]">
                      مقدار مصرف: {med.doseAmountFa}
                    </div>
                    {med.foodRelationFa ? <div className="text-xs opacity-80">دستور ثبت‌شده درباره غذا: {med.foodRelationFa}</div> : null}
                  </div>

                  <div className="no-print flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(med);
                        setEditorOpen(true);
                      }}
                      aria-label={`ویرایش ${med.nameWithStrengthFa}`}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E5E0D5] dark:border-[#264148]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTreatmentMedication(med.id)}
                      aria-label={`حذف ${med.nameWithStrengthFa}`}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E5E0D5] text-[#B84231] dark:border-[#264148] dark:text-[#F49586]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {med.counselingNoteFa ? (
                  <p className="rounded-xl border border-[#EAD19E]/60 bg-[#FBF1DC] p-3 text-xs leading-5 text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F8E3B8]">
                    {med.counselingNoteFa}
                  </p>
                ) : null}

                {/* Daily Dose Slot Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-bold">ثبت نوبت‌های امروز:</span>
                  {slots.map((slotNum) => {
                    const doneTime = med.completedSlotTimesFa?.[slotNum];
                    return (
                      <button
                        key={slotNum}
                        type="button"
                        data-testid={`treatment-slot-${med.id}-${slotNum}`}
                        onClick={() => toggleTreatmentSlot(med.id, slotNum)}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold tabular-nums transition-colors ${
                          doneTime
                            ? 'border-[#0F5C58] bg-[#0F5C58] text-white dark:border-[#66DFD1] dark:bg-[#66DFD1] dark:text-[#0B1618]'
                            : 'border-[#E5E0D5] bg-white text-[#122B2A] hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#122226] dark:text-[#F6F4EE]'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          نوبت {toPersianDigits(slotNum)}
                          {doneTime ? ` (${doneTime})` : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>

        {treatmentPlan.storageInstructionFa ? (
          <div className="rounded-2xl border border-[#E5E0D5]/70 bg-white/70 p-4 text-xs leading-6 dark:border-[#264148] dark:bg-[#122226]/70">
            <span className="font-bold">شرایط نگهداری ثبت‌شده: </span>
            {treatmentPlan.storageInstructionFa}
          </div>
        ) : null}
      </section>

      <SeverityAlert
        severity="caution"
        title="این کارت جایگزین نسخه پزشک نیست"
        body="همیشه مقدار دارو را پیش از مصرف با دستور مکتوب پزشک یا برچسب داروخانه تطبیق دهید و از سرنگ مدرج mL استفاده کنید."
      />

      {editorOpen ? (
        <TreatmentPlanEditorModal
          initialItem={editingItem}
          onClose={() => setEditorOpen(false)}
          onSave={upsertTreatmentMedication}
        />
      ) : null}
    </div>
  );
};
