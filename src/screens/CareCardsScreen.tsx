import { PrivateCareScreen, privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Copy, History, Plus, Printer, QrCode, Trash2 } from 'lucide-react';
import type { CareCardEntry, ConsultationUrgencyLevel } from '../domain/models.ts';
import { AGE_BANDS } from '../domain/models.ts';
import { currentTimeFa } from '../domain/treatmentPlan.ts';
import { formatTempC } from '../domain/feverDoseTimelineEngine.ts';
import { openSafePrintableClinicalSheet } from '../domain/printExport.ts';
import { useMano } from '../state/ManoStore.tsx';
import { PharmacyClinicSummaryCard } from '../components/PharmacyClinicSummaryCard.tsx';
import { CareFollowUpCard, type CareFollowUpDraftPayload } from '../components/CareFollowUpCard.tsx';

export const CareCardsScreen: React.FC = () => privateCareEnabled ? <PrivateCareScreen surface="cards"/> : <LegacyCareCardsScreen/>;
const LegacyCareCardsScreen: React.FC = () => {
  const {
    childProfile,
    timelineSnapshot,
    treatmentPlan,
    careCards,
    savedCareFollowUps,
    addCareCard,
    deleteCareCard,
    saveCareFollowUp,
    deleteCareFollowUp,
    addPharmacistConsultation,
    notify,
    navigate,
  } = useMano();

  const [cardType, setCardType] = useState<CareCardEntry['cardType']>('CAREGIVER_HANDOFF');
  const [customTitle, setCustomTitle] = useState('');
  const [customNotes, setCustomNotes] = useState('');

  const ageLabel = AGE_BANDS.find((b) => b.id === childProfile.ageBand)?.labelFa ?? 'کودک';

  const handleGenerateCard = (e: React.FormEvent) => {
    e.preventDefault();
    const lines: string[] = [];
    lines.push(`نام/لقب کودک: ${childProfile.aliasFa} · رده سنی: ${ageLabel}`);
    if (childProfile.weightKgText) lines.push(`وزن ثبت‌شده: ${childProfile.weightKgText} کیلوگرم`);
    if (childProfile.allergiesFa) lines.push(`حساسیت شناخته‌شده: ${childProfile.allergiesFa}`);
    const latestTemp = timelineSnapshot.tempPoints[timelineSnapshot.tempPoints.length - 1];
    if (latestTemp) {
      lines.push(
        `آخرین تب ثبت‌شده: ${formatTempC(latestTemp.tempCelsius)} در ساعت ${latestTemp.timeLabelFa}`,
      );
    }
    const latestDose = timelineSnapshot.dosePoints[timelineSnapshot.dosePoints.length - 1];
    if (latestDose) {
      lines.push(
        `آخرین تب‌بر: ${latestDose.medicationNameFa} (${latestDose.volumeMlText}) در ساعت ${latestDose.givenAtLabelFa}`,
      );
    }
    if (treatmentPlan.medications.length > 0) {
      lines.push(
        `داروهای برنامه درمانی امروز: ${treatmentPlan.medications.map((m) => m.nameWithStrengthFa).join('، ')}`,
      );
    }
    if (customNotes.trim()) lines.push(`یادداشت والد: ${customNotes.trim()}`);

    const defaults: Record<CareCardEntry['cardType'], { title: string; subtitle: string; badge: string; footer: string }> = {
      CAREGIVER_HANDOFF: {
        title: 'کارت تحویل مراقبت به مراقب دوم / مادربزرگ',
        subtitle: 'خلاصه شفاف ساعت آخرین دارو، تب و حساسیت‌های کودک',
        badge: 'تحویل مراقب',
        footer: 'پیش از هر دوز جدید، سرنگ مدرج mL و زمان آخرین مصرف بررسی شود.',
      },
      CLINIC_SUMMARY: {
        title: 'کارت خلاصه ویزیت پزشک اطفال',
        subtitle: 'مرور سریع وضعیت ۲۴ ساعته کودک برای مطب یا اورژانس',
        badge: 'ویزیت پزشک',
        footer: 'تنظیم‌شده از گزارش ثبت‌شده در اپلیکیشن مانو کید.',
      },
      PHARMACY_INVITE: {
        title: 'کارت همراه مراجعه به داروخانه',
        subtitle: 'مشخصات وزن، سن، حساسیت و اقلام برنامه درمانی کودک',
        badge: 'داروخانه',
        footer: 'برای تطبیق غلظت بطری شربت یا قطره با داروساز هم‌اندیشی کنید.',
      },
      PHARMACY_PROTOCOL: {
        title: 'پروتکل پیگیری دارویی',
        subtitle: 'دستورالعمل خلاصه مراقبت خانگی',
        badge: 'پروتکل',
        footer: 'در صورت تداوم یا تشدید علائم با پزشک مشورت کنید.',
      },
    };

    const meta = defaults[cardType];
    addCareCard({
      id: `card_${Date.now()}`,
      titleFa: customTitle.trim() || meta.title,
      subtitleFa: meta.subtitle,
      cardType,
      badgeFa: meta.badge,
      summaryLinesFa: lines,
      footerNoteFa: meta.footer,
      createdAtLabelFa: `امروز ${currentTimeFa()}`,
    });

    setCustomTitle('');
    setCustomNotes('');
  };

  const handleCopy = async (card: CareCardEntry) => {
    const text = [card.titleFa, card.subtitleFa, ...card.summaryLinesFa, card.footerNoteFa].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify('متن کارت مراقبت کپی شد.', 'success');
    } catch {
      notify('امکان کپی خودکار در این مرورگر فعال نبود.', 'info');
    }
  };

  const handlePrintCard = (card: CareCardEntry) => {
    const ok = openSafePrintableClinicalSheet({
      titleFa: card.titleFa,
      subtitleFa: card.subtitleFa,
      badgeFa: card.badgeFa,
      childSummaryFa: `کودک: ${childProfile.aliasFa} · رده سنی: ${ageLabel}`,
      generatedAtFa: card.createdAtLabelFa,
      sections: [
        {
          headingFa: 'اقلام و خلاصه کارت مراقبت',
          linesFa: card.summaryLinesFa,
        },
      ],
      disclaimerFa: card.footerNoteFa,
    });
    if (!ok) {
      notify('پنجره چاپ توسط مرورگر مسدود شد؛ لطفاً دسترسی Pop-up را بررسی کنید.', 'info');
    }
  };

  const handleSaveFollowUp = (draft: CareFollowUpDraftPayload, sentToPharmacistQueue = false) => {
    saveCareFollowUp({
      id: `followup_${Date.now()}`,
      careCardTitleFa: careCards[0]?.titleFa ?? 'کارت مراقبت فعال',
      symptomTrend: draft.symptomTrend,
      adherence: draft.adherence,
      actionLevel: draft.actionLevel,
      headlineFa: draft.headlineFa,
      adverseFlagsFa: draft.adverseFlagIds,
      parentNoteFa: draft.parentNoteFa,
      handoffSummaryFa: draft.handoffTextFa,
      sentToPharmacistQueue,
      createdAtMs: Date.now(),
      createdAtLabelFa: `امروز ${currentTimeFa()}`,
    });
  };

  const handleSendFollowUpToQueue = (draft: CareFollowUpDraftPayload) => {
    const urgencyLevel: ConsultationUrgencyLevel =
      draft.actionLevel === 'URGENT_ESCALATION'
        ? 'EMERGENCY_BYPASS'
        : draft.actionLevel === 'PHARMACIST_REVIEW'
          ? 'NEEDS_PHYSICIAN_TODAY'
          : 'ROUTINE_PHARMACIST';

    addPharmacistConsultation({
      id: `consult_followup_${Date.now()}`,
      createdAtMs: Date.now(),
      createdAtLabelFa: `امروز ${currentTimeFa()}`,
      childAgeBand: childProfile.ageBand,
      weightKgText: childProfile.weightKgText || 'ثبت‌نشده',
      topicFa: `پیگیری کارت مراقبت · ${draft.headlineFa}`,
      questionTextFa: draft.handoffTextFa,
      symptomsSelectedFa: draft.adverseFlagIds,
      urgencyLevel,
      statusFa:
        urgencyLevel === 'EMERGENCY_BYPASS'
          ? 'فوری — نیازمند ارزیابی اورژانس و بازبینی اولویت‌دار'
          : 'در صف بازبینی داروساز (پیگیری خانواده)',
    });
    handleSaveFollowUp(draft, true);
    notify('گزارش پیگیری خانواده به صف بازبینی داروساز ارسال و در تاریخچه پرونده ذخیره شد.', 'success');
  };

  return (
    <div className="space-y-6" data-testid="care-cards-screen">
      <div className="mano-page-intro no-print flex flex-wrap items-center justify-between gap-3 bg-gradient-to-l from-[var(--mano-info-soft)]/80 via-transparent to-transparent p-4 dark:from-[var(--mano-info-soft)]/70 dark:via-transparent dark:to-transparent">
        <div>
          <h1 className="font-display-fa text-xl font-extrabold text-[var(--mano-ink)]">
            کارت‌های مراقبت و تحویل کودک
          </h1>
          <p className="mt-1 text-xs text-[var(--mano-muted)]">
            ساخت خلاصه یک‌صفحه‌ای و قابل چاپ از آخرین تب، دوز دارو و حساسیت کودک برای مراقب دوم، داروخانه یا مطب
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold hover:bg-[var(--mano-surface-soft)] dark:bg-[var(--mano-surface-soft)]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      <PharmacyClinicSummaryCard />

      {/* Responsive 2-column grid on tablets & desktop */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <CareFollowUpCard
            context={{
              childAliasFa: childProfile.aliasFa,
              childAgeLabelFa: ageLabel,
              childWeightKgText: childProfile.weightKgText,
              activeCareCardTitleFa: careCards[0]?.titleFa ?? '',
              latestTempSummaryFa:
                timelineSnapshot.tempPoints.length > 0
                  ? `${formatTempC(timelineSnapshot.tempPoints[timelineSnapshot.tempPoints.length - 1].tempCelsius)} (${timelineSnapshot.tempPoints[timelineSnapshot.tempPoints.length - 1].timeLabelFa})`
                  : '',
              latestDoseSummaryFa:
                timelineSnapshot.dosePoints.length > 0
                  ? `${timelineSnapshot.dosePoints[timelineSnapshot.dosePoints.length - 1].medicationNameFa} (${timelineSnapshot.dosePoints[timelineSnapshot.dosePoints.length - 1].volumeMlText})`
                  : '',
            }}
            onCopySuccess={(msg) => notify(msg, 'success')}
            onAskPharmacist={() => navigate({ name: 'ask-pharmacist', initialTopic: 'otc' })}
            onSaveFollowUp={(draft) => handleSaveFollowUp(draft, false)}
            onSendToPharmacistQueue={handleSendFollowUpToQueue}
          />

          {/* Card Builder */}
          <form
            onSubmit={handleGenerateCard}
            className="no-print space-y-4 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-xs"
          >
            <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-info)]">
              <QrCode className="h-5 w-5" />
              <span>ساخت کارت مراقبت خودکار از پرونده فعلی</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'CAREGIVER_HANDOFF', label: 'کارت تحویل به مراقب دوم' },
                  { id: 'CLINIC_SUMMARY', label: 'خلاصه ویزیت پزشک' },
                  { id: 'PHARMACY_INVITE', label: 'کارت مراجعه به داروخانه' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCardType(opt.id)}
                  className={`min-h-[48px] rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                    cardType === opt.id
                      ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="card-title-input" className="block text-xs font-bold">
                  عنوان دلخواه کارت (اختیاری)
                </label>
                <input
                  id="card-title-input"
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="مثلاً کارت مراقبت شبانه"
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="card-note-input" className="block text-xs font-bold">
                  یادداشت تکمیلی (اختیاری)
                </label>
                <input
                  id="card-note-input"
                  type="text"
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="مثلاً نوبت بعدی قطره ساعت ۱۸ است"
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-5 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
            >
              <Plus className="h-4 w-4" />
              <span>ساخت و ذخیره کارت</span>
            </button>
          </form>
        </div>

        {/* Right Column: Saved Care Cards + Persistent Follow-Up History */}
        <div className="space-y-6 lg:col-span-5">
          {/* Saved Cards */}
          <section className="space-y-4">
            {careCards.length === 0 ? (
              <div className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-8 text-center text-xs text-[var(--mano-muted)]">
                هنوز کارتی ساخته نشده است. با دکمه «ساخت و ذخیره کارت» اولین کارت خلاصه مراقبت را بسازید.
              </div>
            ) : (
              careCards.map((card) => (
                <article
                  key={card.id}
                  className="space-y-3 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--mano-border)] pb-3">
                    <div>
                      <div className="text-xs font-bold text-[var(--mano-info)]">
                        {card.badgeFa} · {card.createdAtLabelFa}
                      </div>
                      <h2 className="font-display-fa mt-0.5 text-base font-extrabold text-[var(--mano-ink)]">
                        {card.titleFa}
                      </h2>
                      <p className="text-xs text-[var(--mano-muted)]">{card.subtitleFa}</p>
                    </div>

                    <div className="no-print flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(card)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--mano-border)] px-3 text-xs font-bold hover:bg-[var(--mano-surface-soft)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>کپی</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`care-card-print-${card.id}`}
                        onClick={() => handlePrintCard(card)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--mano-info)] bg-[var(--mano-info-soft)] px-3 text-xs font-bold text-[var(--mano-info-ink)] hover:bg-[var(--mano-info-soft-hover)]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>چاپ / PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCareCard(card.id)}
                        aria-label="حذف کارت"
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--mano-danger-border)] text-[var(--mano-danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-xs leading-6 text-[var(--mano-ink)]">
                    {card.summaryLinesFa.map((line, idx) => (
                      <li key={idx}>• {line}</li>
                    ))}
                  </ul>

                  <div className="rounded-2xl bg-[var(--mano-surface-soft)] p-3 text-[11px] font-semibold text-[var(--mano-muted)]">
                    {card.footerNoteFa}
                  </div>
                </article>
              ))
            )}
          </section>

          {/* Persistent Care Follow-Up History */}
          <section
            data-testid="care-followup-history"
            className="no-print space-y-3 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-xs"
          >
            <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-ink)]">
              <History className="h-4 w-4 text-[var(--mano-primary)]" />
              <span>تاریخچه پیگیری‌های منزل ({savedCareFollowUps.length})</span>
            </div>

            {savedCareFollowUps.length === 0 ? (
              <p className="rounded-xl bg-[var(--mano-surface-soft)] p-3 text-xs text-[var(--mano-muted)]">
                هنوز گزارش پیگیری ذخیره نشده است. با ثبت پیگیری در بخش کنار، روند بهبود کودک برای بازبینی داروساز و پزشک محفوظ می‌ماند.
              </p>
            ) : (
              <div className="space-y-2.5">
                {savedCareFollowUps.map((rec) => (
                  <article
                    key={rec.id}
                    data-testid={`saved-followup-item-${rec.id}`}
                    className="space-y-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-bg)] p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--mano-ink)]">{rec.headlineFa}</div>
                        <div className="text-[11px] text-[var(--mano-muted)]">
                          {rec.careCardTitleFa} · {rec.createdAtLabelFa}
                        </div>
                      </div>
                      {rec.sentToPharmacistQueue ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mano-plum-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--mano-plum)]">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>ارسال‌شده به صف داروساز</span>
                        </span>
                      ) : null}
                    </div>
                    {rec.parentNoteFa ? (
                      <p className="text-[11px] text-[var(--mano-muted)]">یادداشت: {rec.parentNoteFa}</p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openSafePrintableClinicalSheet({
                            titleFa: 'سابقه پیگیری منزل کودک',
                            subtitleFa: rec.careCardTitleFa,
                            badgeFa: rec.headlineFa,
                            childSummaryFa: `کودک: ${childProfile.aliasFa}`,
                            generatedAtFa: rec.createdAtLabelFa,
                            sections: [
                              {
                                headingFa: 'خلاصه ثبت‌شده پیگیری منزل',
                                linesFa: rec.handoffSummaryFa.split('\n'),
                              },
                            ],
                            disclaimerFa: 'گزارش پیگیری ثبت‌شده در پرونده مانو کید — غیرتشخیصی.',
                          })
                        }
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-[11px] font-bold hover:bg-[var(--mano-surface-soft)] dark:bg-[var(--mano-surface-soft)]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>چاپ / PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCareFollowUp(rec.id)}
                        aria-label="حذف سابقه پیگیری"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--mano-danger-border)] text-[var(--mano-danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
