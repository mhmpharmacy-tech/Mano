import { MedicationUseEducation } from '../components/MedicationUseEducation.tsx';
import { PrivateCareScreen, privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useState } from 'react';
import { CheckCircle2, Copy, History, Plus, Printer, QrCode, Trash2 } from 'lucide-react';
import type { CareCardEntry, ConsultationUrgencyLevel } from '../domain/models.ts';
import { AGE_BANDS } from '../domain/models.ts';
import { currentTimeFa } from '../domain/treatmentPlan.ts';
import { formatTempC } from '../domain/feverDoseTimelineEngine.ts';
import { openSafePrintableClinicalSheet } from '../domain/printExport.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { PharmacyClinicSummaryCard } from '../components/PharmacyClinicSummaryCard.tsx';
import { CareFollowUpCard, type CareFollowUpDraftPayload } from '../components/CareFollowUpCard.tsx';
import { DisclosureSection } from '../components/DisclosureSection.tsx';

const LOCAL_CARE_SUMMARY_NOTICE_FA = 'این کارت‌ها خلاصه اطلاعات ثبت‌شده در همین دستگاه هستند؛ دستور صادرشده یا تأییدشده داروساز نیستند.';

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
    const text = [card.titleFa, card.subtitleFa, ...card.summaryLinesFa, card.footerNoteFa, LOCAL_CARE_SUMMARY_NOTICE_FA].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify('متن کارت مراقبت کپی شد.', 'success');
    } catch {
      notify('امکان کپی خودکار در این مرورگر فعال نبود.', 'info');
    }
  };

  const handlePrintCard = (card: CareCardEntry) => {
    const tableRows = card.summaryLinesFa
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const colonIdx = line.indexOf(':');
        if (colonIdx > 0 && colonIdx < 36) {
          return [line.slice(0, colonIdx).trim(), line.slice(colonIdx + 1).trim()];
        }
        return ['جزئیات ثبت‌شده', line];
      });
    const ok = openSafePrintableClinicalSheet({
      titleFa: card.titleFa,
      subtitleFa: card.subtitleFa,
      badgeFa: card.badgeFa,
      // The saved summary already contains the child's identity at card creation.
      // Never add the currently selected child's identity to a historical card.
      generatedAtFa: card.createdAtLabelFa,
      metaPairs: [
        { labelFa: 'نوع کارت', valueFa: card.badgeFa },
        { labelFa: 'تاریخ تنظیم', valueFa: card.createdAtLabelFa },
      ],
      tables:
        tableRows.length > 0
          ? [
              {
                headingFa: 'اقلام و خلاصه کارت مراقبت کودک',
                captionFa: 'چاپ استاندارد راست‌چین A4 جهت ارائه به پزشک، داروساز یا مراقب دوم',
                columnsFa: ['عنوان', 'مقدار / توضیح ثبت‌شده'],
                rowsFa: tableRows,
                boldColumns: [0],
              },
            ]
          : [],
      sections:
        tableRows.length === 0
          ? [{ headingFa: 'اقلام و خلاصه کارت مراقبت', linesFa: card.summaryLinesFa }]
          : [],
      disclaimerFa: [card.footerNoteFa, LOCAL_CARE_SUMMARY_NOTICE_FA].filter(Boolean).join(' '),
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
          : 'در صف محلی (پیگیری خانواده؛ ارسال نشده)',
    });
    handleSaveFollowUp(draft, true);
    notify('گزارش پیگیری در همین دستگاه ثبت شد؛ برای داروساز ارسال نشده است.', 'success');
  };

  return (
    <div className="mano-sheet" data-testid="care-cards-screen">
      <ManoPageHeader
        titleFa="کارت‌های مراقبت و تحویل کودک"
        descriptionFa="ساخت خلاصه یک‌صفحه‌ای و قابل چاپ از آخرین تب، دوز دارو و حساسیت کودک برای مراقب دوم، داروخانه یا مطب"
        accentTone="sky"
        variant="sheet"
        className="mano-page-intro no-print"
        onBackHome={() => navigate({ name: 'home' })}
      />

      <div className="mano-sheet-section mano-sheet-band-info space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[var(--mano-ink)]">
            برای تهیه برگه کامل A4 شامل فاویسم، حساسیت‌ها، تب/دارو، رشد WHO، آزمایش‌ها و یادداشت‌ها:
          </div>
          <button
            type="button"
            data-testid="care-cards-open-visit-sheet-btn"
            onClick={() => navigate({ name: 'visit-sheet' })}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-extrabold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
          >
            <Printer className="h-4 w-4 shrink-0" />
            <span>باز کردن برگه ویزیت و PDF جامع</span>
          </button>
        </div>
        <PharmacyClinicSummaryCard embedded />
      </div>

      <p className="mano-sheet-section text-sm leading-7 text-[var(--mano-muted)]" data-testid="local-care-summary-notice">{LOCAL_CARE_SUMMARY_NOTICE_FA}</p>

      {/* Connected 2-column hairline layout on tablets & desktop */}
      <div className="mano-split-grid">
        <div className="mano-list-divided">
          <div className="mano-sheet-section">
            <CareFollowUpCard
              embedded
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
          </div>

          {/* Card Builder */}
          <form
            onSubmit={handleGenerateCard}
            className="mano-sheet-section mano-sheet-band-sage no-print space-y-4"
          >
            <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-info)]">
              <QrCode className="h-5 w-5 shrink-0" />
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
                  aria-pressed={cardType === opt.id}
                  onClick={() => setCardType(opt.id)}
                  className={`mano-tactile min-h-[48px] rounded-xl border px-3.5 text-xs font-bold ${
                    cardType === opt.id
                      ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)] shadow-[var(--mano-shadow-card)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] hover:text-[var(--mano-ink)]'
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
                  className="mano-input mt-1"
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
                  className="mano-input mt-1"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mano-btn-primary"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>ساخت و ذخیره کارت</span>
            </button>
          </form>
        </div>

        {/* Second Column: Saved Care Cards + Collapsible Follow-Up History */}
        <div className="mano-list-divided">
          <section className="mano-sheet-section space-y-4">
            <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
              کارت‌های مراقبت ذخیره‌شده
            </h2>

            {careCards.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--mano-muted)]">
                هنوز کارتی ساخته نشده است. با دکمه «ساخت و ذخیره کارت» اولین کارت خلاصه مراقبت را بسازید.
              </div>
            ) : (
              <div className="mano-list-divided">
                {careCards.map((card) => (
                  <article
                    key={card.id}
                    className="space-y-3 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--mano-hairline)] pb-3">
                      <div>
                        <div className="text-xs font-bold text-[var(--mano-info)]">
                          {card.badgeFa} · {card.createdAtLabelFa}
                        </div>
                        <h3 className="font-display-fa mt-0.5 text-base font-extrabold text-[var(--mano-ink)]">
                          {card.titleFa}
                        </h3>
                        <p className="text-xs text-[var(--mano-muted)]">{card.subtitleFa}</p>
                      </div>

                      <div className="no-print flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(card)}
                          className="mano-btn-outline min-h-[44px] px-3 text-xs"
                        >
                          <Copy className="h-4 w-4 shrink-0" />
                          <span>کپی</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`care-card-print-${card.id}`}
                          onClick={() => handlePrintCard(card)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--mano-info)] bg-[var(--mano-info-soft)] px-3 text-xs font-bold text-[var(--mano-info-ink)] hover:bg-[var(--mano-info-soft-hover)]"
                        >
                          <Printer className="h-4 w-4 shrink-0" />
                          <span>خروجی PDF استاندارد</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCareCard(card.id)}
                          aria-label="حذف کارت"
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--mano-danger-border)] text-[var(--mano-danger)]"
                        >
                          <Trash2 className="h-4 w-4 shrink-0" />
                        </button>
                      </div>
                    </div>

                    <ul className="space-y-1.5 text-xs leading-6 text-[var(--mano-ink)]">
                      {card.summaryLinesFa.map((line, idx) => (
                        <li key={idx}>• {line}</li>
                      ))}
                    </ul>

                    <div className="rounded-xl bg-[var(--mano-surface-soft)] px-3 py-2.5 text-xs font-semibold text-[var(--mano-muted)]">
                      {card.footerNoteFa}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <DisclosureSection
            testId="care-followup-history"
            className="no-print"
            tone="warm"
            icon={<History className="h-4 w-4 shrink-0" />}
            titleFa={`تاریخچه پیگیری‌های منزل (${savedCareFollowUps.length})`}
            subtitleFa="گزارش‌های ذخیره‌شده برای بازبینی داروساز و پزشک"
          >
            {savedCareFollowUps.length === 0 ? (
              <p className="text-xs leading-6 text-[var(--mano-muted)]">
                هنوز گزارش پیگیری ذخیره نشده است. با ثبت پیگیری در بخش کنار، روند بهبود کودک برای بازبینی داروساز و پزشک محفوظ می‌ماند.
              </p>
            ) : (
              <div className="mano-list-divided">
                {savedCareFollowUps.map((rec) => (
                  <article
                    key={rec.id}
                    data-testid={`saved-followup-item-${rec.id}`}
                    className="space-y-2 py-3.5 text-xs first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--mano-ink)]">{rec.headlineFa}</div>
                        <div className="text-xs text-[var(--mano-muted)]">
                          {rec.careCardTitleFa} · {rec.createdAtLabelFa}
                        </div>
                      </div>
                      {rec.sentToPharmacistQueue ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mano-plum-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--mano-plum)]">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>ثبت‌شده در صف محلی؛ ارسال آنلاین تأیید نشده</span>
                        </span>
                      ) : null}
                    </div>
                    {rec.parentNoteFa ? (
                      <p className="text-xs text-[var(--mano-muted)]">یادداشت: {rec.parentNoteFa}</p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openSafePrintableClinicalSheet({
                            titleFa: 'سابقه پیگیری منزل کودک',
                            subtitleFa: rec.careCardTitleFa,
                            badgeFa: rec.headlineFa,
                            // The persisted handoff retains the identity at the time of follow-up.
                            // Never attach the currently selected child's identity to a historical report.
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
                        className="mano-btn-outline min-h-[44px] px-3 text-xs"
                      >
                        <Printer className="h-4 w-4 shrink-0" />
                        <span>چاپ / PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCareFollowUp(rec.id)}
                        aria-label="حذف سابقه پیگیری"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--mano-danger-border)] text-[var(--mano-danger)]"
                      >
                        <Trash2 className="h-4 w-4 shrink-0" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </DisclosureSection>
        </div>
      </div>
      <div className="mano-sheet-section no-print">
        <details className="rounded-xl border border-[var(--mano-border)]" data-testid="care-general-education">
          <summary className="min-h-[48px] cursor-pointer p-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2">راهنمای عمومی مصرف دارو</summary>
          <MedicationUseEducation newTab />
        </details>
      </div>
    </div>
  );
};
